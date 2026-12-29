import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FIELD_MAPS, GATHER_NODES, GATHER_TIMING_MULT, PET_GATHER_COOLDOWN_SHARE, PET_GATHER_DAMAGE, PET_GATHER_INTERVAL_SEC, PET_GATHER_OWNER_ACTIVE_SEC,
  gatherPowerForLifeLevel,
} from '@moratorium/shared';
import { createGatherFields, pickGatherWinner, type GatherFieldId } from '../src/private/gatherFields.js';

const FIELD: GatherFieldId = 'solaris_mine';
const cfg = FIELD_MAPS[FIELD].mining!;

function seeded(seed = 7) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function setup() {
  const fields = createGatherFields({ rng: seeded() });
  const nodes = fields.getSnapshot(1, FIELD, 0);
  assert.ok(nodes.length > 0);
  const node = nodes[0];
  const near = { x: node.xWorld, z: node.zWorld };
  return { fields, node, near };
}

/** Hits until the node breaks; each hit is one cooldown apart. */
function hitUntilBroken(fields: ReturnType<typeof createGatherFields>, nodeId: string, near: { x: number; z: number }, who: string, grade: string, startMs: number) {
  let t = startMs;
  for (let i = 0; i < 200; i++, t += 2000) {
    const r = fields.hitNode(1, FIELD, who, who, 1, near, nodeId, grade, t);
    assert.ok(r.ok, JSON.stringify(r));
    if (r.broken) return { r, t };
  }
  throw new Error('never broke');
}

test('a channel grows its nodes once and everyone gets the same set', () => {
  const fields = createGatherFields({ rng: seeded() });
  const a = fields.getSnapshot(1, FIELD, 0);
  const b = fields.getSnapshot(1, FIELD, 5);
  assert.deepEqual(a, b);
  assert.ok(a.length <= cfg.maxNodes);
  assert.notDeepEqual(fields.getSnapshot(2, FIELD, 0).map((n) => n.id).join() === '', true);
});

test('damage comes from the licence level and the grade the server was told', () => {
  const { fields, node, near } = setup();
  const r = fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'perfect', 1000);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.ok(Math.abs(r.hit.damage - Math.min(node.hp, gatherPowerForLifeLevel(1) * GATHER_TIMING_MULT.perfect)) < 1e-9);
  assert.equal(r.hit.hp, node.hp - r.hit.damage);
});

test('an unknown grade counts as ok', () => {
  const { fields, node, near } = setup();
  const r = fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'god', 1000);
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.hit.grade, 'ok');
});

test('hits from too far, on a missing node or too soon are refused', () => {
  const { fields, node, near } = setup();
  const far = { x: node.xWorld + cfg.interactRangeWorld + 5, z: node.zWorld };
  assert.deepEqual(fields.hitNode(1, FIELD, 'p1', 'A', 1, far, node.id, 'ok', 1000), { ok: false, reason: 'range' });
  assert.deepEqual(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, 'nope', 'ok', 1000), { ok: false, reason: 'no_node' });
  assert.ok(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', 1000).ok);
  const cooldownMs = GATHER_NODES[node.tier].swingIntervalSec * 0.65 * 1000;
  assert.deepEqual(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', 1000 + cooldownMs - 5), { ok: false, reason: 'cooldown' });
  assert.ok(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', 1000 + cooldownMs + 5).ok);
  // Another player has a cooldown of their own.
  assert.ok(fields.hitNode(1, FIELD, 'p2', 'B', 1, near, node.id, 'ok', 1001).ok);
});

test('the player who dealt the most damage wins the loot', () => {
  const { fields, node, near } = setup();
  // B hits first with ok, A follows with perfect hits and wins by damage.
  assert.ok(fields.hitNode(1, FIELD, 'B', 'Bee', 1, near, node.id, 'ok', 0).ok);
  const { r } = hitUntilBroken(fields, node.id, near, 'A', 'perfect', 10);
  assert.ok(r.ok && r.broken);
  if (r.ok && r.broken) {
    assert.equal(r.broken.winnerId, 'A');
    assert.ok(r.broken.drops.length > 0);
    assert.equal(r.broken.lifeExp, GATHER_NODES[node.tier].lifeExp);
  }
});

test('a tie in damage goes to whoever hit first', () => {
  const fields = createGatherFields({ rng: seeded(3) });
  const [node] = fields.getSnapshot(1, FIELD, 0);
  const near = { x: node.xWorld, z: node.zWorld };
  // Alternate equal hits: whoever struck first is ahead or level at the end, so the first hitter takes it.
  let t = 0;
  let broken = null as null | { winnerId: string | null };
  const order = ['first', 'second'];
  for (let i = 0; i < 400 && !broken; i++, t += 2000) {
    const r = fields.hitNode(1, FIELD, order[i % 2], order[i % 2], 1, near, node.id, 'ok', t);
    if (r.ok && r.broken) broken = r.broken;
  }
  assert.ok(broken);
  assert.equal(broken!.winnerId, 'first');
});

test('float noise in summed damage does not decide a tie: the earlier first hit wins', () => {
  const late = { damage: 17.55, firstHitAt: 500, lifeLevel: 1, name: 'late' };
  const early = { damage: 17.549999999999997, firstHitAt: 100, lifeLevel: 1, name: 'early' };
  assert.equal(pickGatherWinner([['late', late], ['early', early]])?.[0], 'early');
  assert.equal(pickGatherWinner([['early', early], ['late', late]])?.[0], 'early');
  assert.equal(pickGatherWinner([['early', early], ['more', { ...late, damage: 17.56 }]])?.[0], 'more');
  assert.equal(pickGatherWinner([['early', early], ['late', late]], (id) => id === 'late')?.[0], 'late');
});

test('someone who left cannot win; the loot goes to the next one present', () => {
  const { fields, node, near } = setup();
  assert.ok(fields.hitNode(1, FIELD, 'gone', 'Gone', 1, near, node.id, 'perfect', 0).ok);
  let t = 1000;
  for (let i = 0; i < 300; i++, t += 2000) {
    const r = fields.hitNode(1, FIELD, 'here', 'Here', 1, near, node.id, 'ok', t, (id) => id === 'here');
    assert.ok(r.ok);
    if (r.ok && r.broken) {
      assert.equal(r.broken.winnerId, 'here');
      return;
    }
  }
  assert.fail('never broke');
});

test('a broken node is told once and grows back after the respawn time, in the same channel only', () => {
  const { fields, node, near } = setup();
  const { r, t } = hitUntilBroken(fields, node.id, near, 'A', 'perfect', 0);
  assert.ok(r.ok && r.broken);
  assert.equal(fields.getSnapshot(1, FIELD, t).some((n) => n.id === node.id), false);
  assert.deepEqual(fields.hitNode(1, FIELD, 'A', 'A', 1, near, node.id, 'ok', t + 5000), { ok: false, reason: 'no_node' });
  assert.deepEqual(fields.tickRespawns(t + cfg.respawnSec * 1000 - 1), []);
  const born = fields.tickRespawns(t + cfg.respawnSec * 1000 + 1);
  assert.equal(born.length, 1);
  assert.equal(born[0].channel, 1);
  assert.equal(born[0].fieldId, FIELD);
  assert.equal(fields.getSnapshot(1, FIELD, t).some((n) => n.id === born[0].node.id), true);
  // Nothing more is due, and another channel is untouched.
  assert.deepEqual(fields.tickRespawns(t + cfg.respawnSec * 1000 + 2), []);
});

test('a pet headbutt deals PET_GATHER_DAMAGE, credited to its owner, only on the node they are gathering', () => {
  const { fields, node, near } = setup();
  // No own hit yet: the pet has nothing to help with.
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, 0), { ok: false, reason: 'not_gathering' });
  const own = fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', 0);
  assert.ok(own.ok);
  const r = fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, 300);
  assert.ok(r.ok, JSON.stringify(r));
  if (!r.ok || !own.ok) return;
  assert.equal(r.hit.damage, PET_GATHER_DAMAGE);
  assert.equal(r.hit.petAssist, true);
  assert.equal(r.hit.playerId, 'p1');
  assert.equal(r.hit.hp, own.hit.hp - PET_GATHER_DAMAGE);
  // Someone else who never hit this node gets no pet help on it.
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p2', 'B', 1, near, node.id, 300), { ok: false, reason: 'not_gathering' });
  // Long after the owner stopped swinging, neither.
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, PET_GATHER_OWNER_ACTIVE_SEC * 1000 + 1), { ok: false, reason: 'not_gathering' });
});

test('pet headbutts wait out their cooldown, need the owner in reach and stop on another node', () => {
  const { fields, node, near } = setup();
  const other = fields.getSnapshot(1, FIELD, 0).find((n) => n.id !== node.id)!;
  assert.ok(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', 0).ok);
  assert.ok(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, 100).ok);
  const gap = PET_GATHER_INTERVAL_SEC * PET_GATHER_COOLDOWN_SHARE * 1000;
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, 100 + gap - 1), { ok: false, reason: 'cooldown' });
  assert.ok(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, 100 + gap).ok);
  const far = { x: node.xWorld + cfg.interactRangeWorld + 2, z: node.zWorld };
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, far, node.id, 5000), { ok: false, reason: 'range' });
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, 'nope', 5000), { ok: false, reason: 'no_node' });
  // The owner moved on to another node: the old one gets no more help.
  const nearOther = { x: other.xWorld, z: other.zWorld };
  assert.ok(fields.hitNode(1, FIELD, 'p1', 'A', 1, nearOther, other.id, 'ok', 6000).ok);
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, 6100), { ok: false, reason: 'not_gathering' });
  assert.ok(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, nearOther, other.id, 6100).ok);
});

test('pet damage counts toward its owner winning the node, and a pet headbutt can break it', () => {
  const { fields, node, near } = setup();
  const power = gatherPowerForLifeLevel(1);
  let hp = node.hp;
  let lastOwn = -Infinity;
  let lastPet = -Infinity;
  // A swings only while a swing cannot break the node, their pet joins in between, and the pet finishes it.
  for (let t = 0; t < 60_000; t += 250) {
    if (hp > power && t - lastOwn >= 2000) {
      const a = fields.hitNode(1, FIELD, 'A', 'A', 1, near, node.id, 'ok', t);
      assert.ok(a.ok && !a.broken);
      if (a.ok) hp = a.hit.hp;
      lastOwn = t;
    }
    if (t - lastPet < 1250 || t - lastOwn > 2900) continue;
    const pet = fields.hitNodeByPet(1, FIELD, 'A', 'A', 1, near, node.id, t);
    assert.ok(pet.ok, JSON.stringify(pet));
    if (!pet.ok) return;
    lastPet = t;
    assert.equal(pet.hit.damage, Math.min(PET_GATHER_DAMAGE, hp));
    hp = pet.hit.hp;
    if (pet.broken) {
      assert.equal(pet.hit.petAssist, true);
      assert.equal(hp, 0);
      assert.equal(pet.broken.winnerId, 'A');
      assert.ok(pet.broken.lifeExp > 0);
      assert.equal(fields.getSnapshot(1, FIELD, t).some((n) => n.id === node.id), false);
      return;
    }
  }
  assert.fail('never broke');
});

test('the owner whose pet helped wins over someone who swung as often', () => {
  const { fields, node, near } = setup();
  for (let t = 0; t < 400_000; t += 2000) {
    for (const [who, at] of [['A', t], ['B', t + 700]] as const) {
      const r = fields.hitNode(1, FIELD, who, who, 1, near, node.id, 'ok', at);
      assert.ok(r.ok);
      if (r.ok && r.broken) return assert.equal(r.broken.winnerId, 'A');
    }
    const pet = fields.hitNodeByPet(1, FIELD, 'A', 'A', 1, near, node.id, t + 1400);
    assert.ok(pet.ok);
    if (pet.ok && pet.broken) return assert.equal(pet.broken.winnerId, 'A');
  }
  assert.fail('never broke');
});

test('clearActiveGather ends pet help at once, before PET_GATHER_OWNER_ACTIVE_SEC, and keeps the swing cooldown', () => {
  const { fields, node, near } = setup();
  assert.ok(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', 0).ok);
  assert.ok(fields.hitNodeByPet(1, FIELD, 'p2', 'B', 1, near, node.id, 0).ok === false);
  fields.clearActiveGather('p1');
  // Well inside the owner-active window, the pet no longer helps.
  assert.ok(300 < PET_GATHER_OWNER_ACTIVE_SEC * 1000);
  assert.deepEqual(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, 300), { ok: false, reason: 'not_gathering' });
  // Clearing is no way round the swing cooldown.
  assert.deepEqual(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', 1), { ok: false, reason: 'cooldown' });
  // Clearing someone who is not gathering is harmless.
  fields.clearActiveGather('nobody');
  // The next own hit starts the help again.
  const later = GATHER_NODES[node.tier].swingIntervalSec * 1000;
  assert.ok(fields.hitNode(1, FIELD, 'p1', 'A', 1, near, node.id, 'ok', later).ok);
  assert.ok(fields.hitNodeByPet(1, FIELD, 'p1', 'A', 1, near, node.id, later + 100).ok);
});

test('felled oak trees drop acorns on the server too, beside the oak log; pine and sunwood never do', () => {
  const LUMBER: GatherFieldId = 'solaris_lumber';
  const seen: Record<string, { breaks: number; acorns: number }> = {};
  for (let seed = 1; seed <= 40; seed++) {
    const fields = createGatherFields({ rng: seeded(seed) });
    let t = 0;
    for (const node of fields.getSnapshot(1, LUMBER, 0)) {
      const near = { x: node.xWorld, z: node.zWorld };
      let broken = null as null | { tier: string; drops: Array<{ kind: string; materialId?: string; amount: number }> };
      for (let i = 0; i < 200 && !broken; i++, t += 2000) {
        const r = fields.hitNode(1, LUMBER, 'p1', 'A', 1, near, node.id, 'perfect', t);
        assert.ok(r.ok, JSON.stringify(r));
        if (r.ok && r.broken) broken = r.broken;
      }
      assert.ok(broken, 'never broke');
      const tally = (seen[broken.tier] ??= { breaks: 0, acorns: 0 });
      tally.breaks++;
      const acorns = broken.drops.filter((d) => d.materialId === 'acorn');
      assert.ok(acorns.every((d) => d.kind === 'life_material' && d.amount === 1));
      tally.acorns += acorns.length;
      assert.equal(broken.drops[0].materialId, GATHER_NODES[broken.tier as keyof typeof GATHER_NODES].primaryMat);
      if (broken.tier !== 'oak_tree') assert.equal(acorns.length, 0, broken.tier);
    }
  }
  const oak = seen.oak_tree;
  assert.ok(oak && oak.breaks >= 30, JSON.stringify(seen));
  const rate = oak.acorns / oak.breaks;
  assert.ok(rate > 0.4 && rate < 0.8, `acorn rate ${rate} over ${oak.breaks}`);
  assert.ok((seen.pine_tree?.breaks ?? 0) > 0, JSON.stringify(seen));
});
