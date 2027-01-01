import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ARCHER_CHARM, ArcherCharm, CHARM, type CharmEnemy, type CharmHeart, type CharmWorld } from '../src/game/archer/archerCharm';
import { ARCHER_VOLLEY, ARCHER_VOLLEY_SKILL } from '../src/game/archer/archerVolley';
import { CrowdControl } from '@moratorium/shared';
import { basicAttackDef } from '../src/game/basicAttack';
import { getRemakeSkillDef, remakePracticeSlotSkill } from '../src/game/remakeSkills';
import { castSkill, SkillRuntime, type SkillHost, type SkillVfxEvent } from '../src/game/skillRuntime';

const DT = 1 / 60;

function room(enemies: CharmEnemy[], damage = 120) {
  const log: string[] = [];
  const held = new Set<string>();
  let heart: CharmHeart | null = null;
  let flight = 0;
  const world: CharmWorld = {
    enemies: () => enemies,
    canAct: (id) => !held.has(id),
    pace: () => 1,
    moveTo: (id, x, y) => Object.assign(enemies.find((e) => e.id === id)!, { x, y }),
    damageOf: () => damage,
    charmed: (e) => log.push(`charmed ${e.id}`),
    loosed: (_from, _aim, sec) => {
      flight = sec;
      log.push('loosed');
    },
    landed: (h) => {
      heart = h;
      log.push('landed');
    },
    struck: (_h, by) => log.push(`struck ${by}`),
    ended: (h) => log.push(`ended ${h.end}`),
  };
  const kit = new ArcherCharm();
  const run = (sec: number) => {
    for (let t = 0; t < sec - 1e-9; t += DT) kit.step(DT, world);
  };
  return { kit, world, log, held, run, heart: () => heart!, flight: () => flight };
}
const near = (): CharmEnemy => ({ id: 'near', x: 480, y: 400, bodyRadius: 15 });
const far = (): CharmEnemy => ({ id: 'far', x: 700, y: 400, bodyRadius: 15 });
const ME = { x: 200, y: 400 }, SPOT = { x: 400, y: 400 };

describe('궁수 Q', () => {
  it('draws first, then flies, then the heart stands where it was sent', () => {
    const r = room([]);
    r.kit.cast(ME, SPOT, 1001);
    r.run(CHARM.drawSec - 0.05);
    assert.deepEqual(r.log, []);
    assert.ok(r.kit.drawing);
    r.run(0.1);
    assert.deepEqual(r.log, ['loosed']);
    assert.ok(Math.abs(r.flight() - 200 / CHARM.speed) < 1e-9);
    r.run(0.25);
    assert.deepEqual(r.log, ['loosed', 'landed']);
    assert.equal(r.heart().x, 400);
    assert.equal(r.heart().hp, Math.ceil(1001 * CHARM.hpMult));
  });

  it('shoots nothing when the bow is let go of', () => {
    const r = room([]);
    r.kit.cast(ME, SPOT, 1000);
    r.run(0.2);
    assert.equal(r.kit.letGo(), true);
    r.run(3);
    assert.deepEqual(r.log, []);
    assert.equal(r.kit.letGo(), false);
  });

  it('charms only those inside, who walk up and strike the heart until its time is up', () => {
    const inside = near(), outside = far();
    const r = room([inside, outside]);
    r.kit.cast(ME, SPOT, 1000);
    r.run(1);
    assert.ok(r.kit.holds('near') && !r.kit.holds('far'));
    r.run(3);
    assert.ok(inside.x < 455 && inside.x > SPOT.x, `${inside.x}`);
    assert.equal(outside.x, 700);
    const heart = r.heart();
    assert.ok(heart.blows >= 2);
    assert.equal(heart.hp, heart.maxHp - heart.blows * 120);
    r.run(CHARM.sec);
    assert.equal(r.log.at(-1), 'ended over');
    assert.ok(!r.kit.holds('near'));
  });

  it('breaks when its health is gone, and frees everyone', () => {
    const r = room([near()], 2000);
    r.kit.cast(ME, SPOT, 1000);
    r.run(5);
    assert.equal(r.log.at(-1), 'ended broken');
    assert.equal(r.heart().hp, 0);
    assert.ok(!r.kit.holds('near'));
  });

  it('is not struck by the stunned, and one it landed on makes room', () => {
    const under = { ...near(), ...SPOT };
    const r = room([under]);
    r.held.add('near');
    r.kit.cast(ME, SPOT, 1000);
    r.run(3);
    assert.equal(r.heart().blows, 0);
    assert.equal(under.x, SPOT.x);
    r.held.clear();
    r.run(2);
    assert.ok(r.heart().blows > 0 && under.x > SPOT.x + 40);
  });

  it('puts the old heart away when a new one lands', () => {
    const r = room([]);
    r.kit.cast(ME, SPOT, 1000);
    r.run(1);
    const first = r.heart();
    r.kit.cast(ME, { x: 300, y: 420 }, 1000);
    r.run(1);
    assert.equal(first.end, 'over');
    assert.equal(r.kit.heart, r.heart());
    assert.equal(r.heart().x, 300);
  });
});

describe('궁수 E', () => {
  it('sends five arrows one after another, which share the damage', () => {
    const shots: number[] = [];
    const shown: SkillVfxEvent[] = [];
    const host = {
      atk: 100,
      maxHp: 1000,
      player: () => ({ x: 0, y: 0, facing: 1, moveX: 0, moveY: 0 }),
      targets: () => [],
      aim: () => ({ x: 1, y: 0 }),
      spawnProjectile: (_x: number, _y: number, _vx: number, _vy: number, dmg: number) => shots.push(dmg),
      fx: new Proxy({}, { get: (_t, key) => (key === 'castVfx' ? (ev: SkillVfxEvent) => (shown.push(ev), true) : () => undefined) }),
    } as unknown as SkillHost;
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(ARCHER_VOLLEY_SKILL, host, rt);
    rt.tick(ARCHER_VOLLEY.windupSec - 0.01, host);
    assert.equal(shots.length, 0);
    rt.tick(0.02, host);
    assert.equal(shots.length, 1);
    rt.tick(ARCHER_VOLLEY.staggerSec, host);
    assert.equal(shots.length, 2);
    rt.tick(1, host);
    assert.equal(shots.length, 5);
    assert.ok(Math.abs(shots.reduce((a, b) => a + b) - 100 * ARCHER_VOLLEY_SKILL.powerMultiplier) <= 2, `${shots}`);
    assert.deepEqual(shown.filter((e) => e.kind === 'cast').map((e) => (e.kind === 'cast' ? (e.variant ?? 0) : -1)), [0, 1, 2, 3, 4]);
  });

  it('is told apart from the basic attack', () => {
    assert.notEqual(ARCHER_VOLLEY_SKILL.fx!.vfxId, basicAttackDef('archer').fx!.vfxId);
  });
});

it('궁수 Q and E sit on their keys', () => {
  assert.equal(remakePracticeSlotSkill('archer', 0), ARCHER_CHARM);
  assert.equal(remakePracticeSlotSkill('archer', 1), ARCHER_VOLLEY_SKILL);
  assert.equal(getRemakeSkillDef('archer', 'archer_charm'), ARCHER_CHARM);
  assert.equal(getRemakeSkillDef('archer', 'archer_volley'), ARCHER_VOLLEY_SKILL);
});
