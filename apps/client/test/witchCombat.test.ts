import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AUTO_SKILL_POWER_BONUS,
  boostForAutoHunt,
  CrowdControl,
  getSkillDef,
  isTargetInHitbox25D,
  SkillMarkTracker,
  STARTER_CLASSES,
  type ClassSkillDef,
  type SkillHitbox25D,
  type SkillMarkApply,
} from '@moratorium/shared';
import { castSkill, SkillRuntime, type SkillHost, type SkillProjectileOpts, type SkillTarget } from '../src/game/skillRuntime.ts';

const witch = (id: string): ClassSkillDef => {
  const def = getSkillDef('mage', id);
  assert.ok(def, id);
  return def;
};

// ---------------------------------------------------------------- 2.5D hitboxes

describe('isTargetInHitbox25D', () => {
  const o = { x: 500, y: 420 };
  const box: SkillHitbox25D = { shape: 'box', rangeX: 260, minX: -24, halfZ: 85 };

  it('box: forward reach, rear grace and depth', () => {
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 760, y: 420 }), true, 'X edge');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 761, y: 420 }), false, 'past X');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 476, y: 420 }), true, 'rear grace -24');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 475, y: 420 }), false, 'behind grace');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 505 }), true, 'Z edge');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 506 }), false, 'past Z');
    assert.equal(isTargetInHitbox25D(o, 1, { shape: 'box', rangeX: 100, halfZ: 10 }, { x: 477, y: 420 }), true, 'default minX is -24');
  });

  it('box: facing left mirrors X', () => {
    assert.equal(isTargetInHitbox25D(o, -1, box, { x: 240, y: 420 }), true);
    assert.equal(isTargetInHitbox25D(o, -1, box, { x: 760, y: 420 }), false);
    assert.equal(isTargetInHitbox25D(o, -1, box, { x: 524, y: 420 }), true, 'rear grace is behind (to the right)');
  });

  it('bodyRadius widens X by r and Z by r × 0.7', () => {
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 790, y: 420 }, 36), true);
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 797, y: 420 }, 36), false);
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 420 + 85 + 25 }, 36), true);
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 420 + 85 + 26 }, 36), false);
  });

  it("lane: halfZ 'ignore' hits the full depth", () => {
    const lane: SkillHitbox25D = { shape: 'lane', rangeX: 300, minX: -40, halfZ: 'ignore' };
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 700, y: 9999 }), true);
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 460, y: -500 }), true, 'rear -40');
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 459, y: 420 }), false);
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 801, y: 420 }), false);
  });

  it('ellipse: forward-offset centre, normalised ellipse', () => {
    const ell: SkillHitbox25D = { shape: 'ellipse', offsetX: 130, rangeX: 130, halfZ: 96 };
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 630, y: 420 }), true, 'centre');
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 760, y: 420 }), true, 'X rim');
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 630, y: 516 }), true, 'Z rim');
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 740, y: 500 }), false, 'outside the diagonal');
    assert.equal(isTargetInHitbox25D(o, -1, ell, { x: 370, y: 420 }), true, 'mirrored centre');
    assert.equal(isTargetInHitbox25D(o, 1, { ...ell, halfZ: 'ignore' }, { x: 760, y: 5000 }), true, 'ellipse ignoring Z');
  });
});

// ---------------------------------------------------------------- marks

describe('SkillMarkTracker', () => {
  const frag: SkillMarkApply = { id: 'fragrance', delta: 1, max: 3, durationSec: 8 };

  it('caps at max and expires after its duration', () => {
    const m = new SkillMarkTracker();
    assert.equal(m.add('a', frag), 1);
    assert.equal(m.add('a', frag), 2);
    assert.equal(m.add('a', frag), 3);
    assert.equal(m.add('a', frag), 3, 'max 3');
    m.tick(7.9);
    assert.equal(m.get('a', 'fragrance'), 3);
    m.tick(0.2);
    assert.equal(m.get('a', 'fragrance'), 0, 'expired');
    assert.deepEqual(m.entries(), []);
  });

  it('refreshes the duration on each application', () => {
    const m = new SkillMarkTracker();
    m.add('a', frag);
    m.tick(6);
    m.add('a', frag);
    m.tick(6);
    assert.equal(m.get('a', 'fragrance'), 2);
  });

  it('capBelow: the pool alone stops at 2, and never refreshes or lowers higher stacks', () => {
    const m = new SkillMarkTracker();
    const pool = { ...frag, capBelow: 2 };
    for (let i = 0; i < 5; i++) m.add('a', pool);
    assert.equal(m.get('a', 'fragrance'), 2);
    m.add('a', frag);
    assert.equal(m.add('a', pool), 3, 'stays at 3');
  });

  it('consume returns the stacks and removes the mark; forget / clear', () => {
    const m = new SkillMarkTracker();
    m.add('a', frag);
    m.add('a', frag);
    m.add('b', frag);
    assert.equal(m.consume('a', 'fragrance'), 2);
    assert.equal(m.get('a', 'fragrance'), 0);
    assert.equal(m.consume('a', 'fragrance'), 0);
    assert.deepEqual(m.entries().map((e) => [e.targetId, e.stacks]), [['b', 1]]);
    m.forget('b');
    assert.equal(m.size, 0);
    m.add('c', frag);
    m.clear();
    assert.equal(m.size, 0);
  });
});

// ---------------------------------------------------------------- headless Witch combat (no VFX attached)

interface MockTarget extends SkillTarget {
  hp: number;
}

function makeHost(opts: { atk?: number; targets?: MockTarget[]; player?: { x: number; y: number; facing: 1 | -1 } } = {}) {
  const state = {
    player: { x: 300, y: 430, facing: 1 as 1 | -1, ...opts.player },
    targets: opts.targets ?? [],
    damage: [] as Array<{ id: string; dmg: number; via: 'radius' | 'hitbox' | 'direct' }>,
    shots: [] as Array<{ x: number; y: number; vx: number; dmg: number; opts?: SkillProjectileOpts }>,
    invuln: 0,
    texts: [] as string[],
  };
  const live = () => state.targets.filter((t) => t.hp > 0);
  const hurt = (t: MockTarget, dmg: number, via: 'radius' | 'hitbox' | 'direct') => {
    t.hp -= dmg;
    state.damage.push({ id: t.id, dmg, via });
  };
  const host: SkillHost = {
    atk: opts.atk ?? 100,
    maxHp: 1000,
    arenaW: 1120,
    tuning: { dashDist: 165, dashMargin: 80, dashCrescent: 120, dashRangeMult: 0.9, burstRingMult: 0.78, meleeCrescent: 118 },
    player: () => ({ ...state.player }),
    setPlayerX: (x) => {
      state.player.x = x;
    },
    addInvuln: (sec) => {
      state.invuln = Math.max(state.invuln, sec);
    },
    setShield: () => {},
    healPlayer: () => {},
    targets: () => live().map((t) => ({ ...t })),
    hitInRadius: (cx, cy, r, dmg) => {
      const hit = live().filter((t) => Math.hypot(t.x - cx, (t.y - cy) * 1.35) <= r);
      hit.forEach((t) => hurt(t, dmg, 'radius'));
      return hit.filter((t) => t.hp > 0);
    },
    hitInHitbox25D: (ox, oy, f, box, dmg) => {
      const hit = live().filter((t) => isTargetInHitbox25D({ x: ox, y: oy }, f, box, t, t.bodyRadius ?? 0));
      hit.forEach((t) => hurt(t, dmg, 'hitbox'));
      return hit.filter((t) => t.hp > 0);
    },
    damageTarget: (id, dmg) => {
      const t = live().find((x) => x.id === id);
      if (t) hurt(t, dmg, 'direct');
    },
    moveTarget: () => {},
    spawnProjectile: (x, y, vx, _vy, dmg, _color, o) => {
      state.shots.push({ x, y, vx, dmg, opts: o });
    },
    fx: {
      ring: () => {},
      spark: () => {},
      crescent: () => {},
      afterimage: () => {},
      text: (_x, _y, s) => {
        state.texts.push(s);
      },
      shake: () => {},
      // castVfx deliberately absent: combat must not depend on it
    },
  };
  return { host, state };
}

const dummy = (id: string, x: number, y: number, more: Partial<MockTarget> = {}): MockTarget => ({
  id,
  x,
  y,
  isBoss: false,
  bodyRadius: 0,
  hp: 1e9,
  ...more,
});

const total = (state: { damage: Array<{ id: string; dmg: number }> }, id: string) =>
  state.damage.filter((d) => d.id === id).reduce((s, d) => s + d.dmg, 0);

function run(rt: SkillRuntime, host: SkillHost, sec: number, step = 0.02) {
  for (let t = 0; t < sec - 1e-9; t += step) rt.tick(step, host);
}

describe('Witch skills (headless, no VFX)', () => {
  it('class data: 마녀 with the six approved skills (ids kept)', () => {
    const cls = STARTER_CLASSES.mage;
    assert.equal(cls.id, 'mage');
    assert.equal(cls.name, '마녀');
    assert.deepEqual(cls.skills.map((s) => s.id), ['mage_q', 'mage_w', 'mage_e', 'mage_a', 'mage_b', 'mage_c']);
    assert.deepEqual(cls.skills.map((s) => s.name), ['꽃가루 탄', '나비 떼 습격', '스테인드글라스의 개화', '나비 흩어짐', '고목의 덩굴', '향기 웅덩이']);
    assert.equal(witch('mage_e').slotType, 'ultimate');
  });

  it('꽃가루 탄 splits ×1.8 into two ×0.9 lane shots and marks on hit', () => {
    const { host, state } = makeHost({ atk: 100 });
    const rt = new SkillRuntime(new CrowdControl());
    const q = witch('mage_q');
    castSkill(q, host, rt);
    assert.equal(state.shots.length, 1, 'second shot is staggered');
    run(rt, host, 0.1);
    assert.equal(state.shots.length, 2);
    for (const s of state.shots) {
      assert.equal(s.dmg, 90, '×0.9 each');
      assert.equal(s.opts?.halfZ, 52);
      assert.equal(s.opts?.groundY, 430, 'lane = caster ground Y, not flight height');
      assert.ok(s.y < 430, 'flies above the ground');
      assert.equal(s.x, 330, 'spawns 30 ahead of the caster');
      assert.ok(Math.abs(s.x + s.opts!.life! * s.vx - (300 + 360)) < 1e-6, 'expires at caster + 360 reach, not 30 past it');
      assert.equal(s.opts?.vfxId, undefined, 'no overlay drew it: the Pixi orb stays visible');
    }
    assert.equal(state.shots[0].dmg + state.shots[1].dmg, 180, 'total ×1.8');
    const tg = dummy('m1', 500, 430);
    state.shots[0].opts!.onHit!(tg);
    assert.equal(rt.marks.get('m1', 'fragrance'), 1, '향기 +1');
    state.shots[1].opts!.onHit!(tg);
    assert.equal(rt.marks.get('m1', 'fragrance'), 2);
    assert.ok(state.texts.includes('향기 2'));
  });

  it('legacy projectile skills (no fx.projectiles) keep their two unchanged shots', () => {
    const { host, state } = makeHost({ atk: 100 });
    const rt = new SkillRuntime(new CrowdControl());
    const legacyShot: ClassSkillDef = {
      id: 'legacy_q',
      name: '구 빛의 화살',
      description: 'test',
      mpCost: 14,
      cooldownSec: 2.8,
      powerMultiplier: 1.75,
      range: 340,
      kind: 'projectile',
      color: '#FCE38A',
      slotType: 'normal',
      unlockLevel: 1,
      ai: { when: 'always', priority: 2 },
    };
    castSkill(legacyShot, host, rt);
    assert.deepEqual(state.shots.map((s) => [s.x, s.y, s.dmg, s.vx, s.opts]), [
      [330, 376, 175, 680, undefined],
      [330, 396, 114, 620, undefined],
    ]);
    assert.equal(rt.pendingCount, 0);
  });

  it('향기 웅덩이 ticks 5× ×0.4 (×2.0 total) and caps fragrance at 2', () => {
    const { host, state } = makeHost({ atk: 100, targets: [dummy('m1', 430, 430)] });
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(witch('mage_c'), host, rt);
    run(rt, host, 4.5);
    const ticks = state.damage.filter((d) => d.id === 'm1');
    assert.equal(ticks.length, 5);
    assert.ok(ticks.every((d) => d.dmg === 40));
    assert.equal(total(state, 'm1'), 200);
    assert.equal(rt.marks.get('m1', 'fragrance'), 2);
    assert.equal(rt.zones.length, 0, 'zone expired');
  });

  it('스테인드글라스의 개화 hits the full lane depth in 3 hits and resonates without consuming', () => {
    const { host, state } = makeHost({
      atk: 120,
      targets: [dummy('near', 500, 430), dummy('deep', 500, 430 + 400), dummy('behind', 255, 430), dummy('far', 600, 430), dummy('past', 601, 430)],
    });
    const rt = new SkillRuntime(new CrowdControl());
    for (let i = 0; i < 3; i++) rt.marks.add('near', { id: 'fragrance', delta: 1, max: 3, durationSec: 8 });
    castSkill(witch('mage_e'), host, rt);
    run(rt, host, 0.5);
    const hits = (id: string) => state.damage.filter((d) => d.id === id && d.via === 'hitbox');
    assert.equal(hits('near').length, 3);
    assert.ok(hits('near').every((d) => d.dmg === 140), '×3.5 / 3');
    assert.equal(hits('deep').length, 3, "Z 'ignore'");
    assert.equal(hits('behind').length, 0, 'rear grace is −40');
    assert.equal(hits('far').length, 3, 'X 300 reach');
    assert.equal(hits('past').length, 0);
    const bonus = state.damage.filter((d) => d.id === 'near' && d.via === 'direct');
    assert.deepEqual(bonus.map((d) => d.dmg), [144], 'once per cast: ×0.40 × 3');
    assert.equal(total(state, 'near'), Math.round(120 * 4.7), 'total ×4.70');
    assert.equal(rt.marks.get('near', 'fragrance'), 3, 'resonance keeps the stacks');
    assert.ok(state.texts.includes('공명 개화! ×3'));
    assert.equal(total(state, 'deep'), 420, 'unmarked target: no bonus');
  });

  it('나비 떼 습격 hits X 260 / Z ±85 in 4 hits and consumes fragrance (+×0.65 per stack)', () => {
    const { host, state } = makeHost({
      atk: 100,
      targets: [dummy('marked', 520, 430), dummy('zEdge', 500, 515), dummy('zOut', 500, 516), dummy('xEdge', 560, 430), dummy('xOut', 561, 430)],
    });
    const rt = new SkillRuntime(new CrowdControl());
    for (let i = 0; i < 3; i++) rt.marks.add('marked', { id: 'fragrance', delta: 1, max: 3, durationSec: 8 });
    castSkill(witch('mage_w'), host, rt);
    assert.equal(state.damage.filter((d) => d.id === 'marked' && d.via === 'hitbox').length, 1, 'first pulse now');
    assert.equal(rt.marks.get('marked', 'fragrance'), 0, 'consumed on the first hit');
    run(rt, host, 0.4);
    const hits = (id: string) => state.damage.filter((d) => d.id === id && d.via === 'hitbox');
    assert.equal(hits('marked').length, 4);
    assert.ok(hits('marked').every((d) => d.dmg === 50), '×2.0 / 4');
    assert.equal(total(state, 'marked'), 395, 'total ×3.95 at 3 stacks');
    assert.equal(hits('zEdge').length, 4);
    assert.equal(hits('zOut').length, 0);
    assert.equal(hits('xEdge').length, 4);
    assert.equal(hits('xOut').length, 0);
    assert.ok(state.texts.includes('개화! ×3'));
    assert.equal(rt.pendingCount, 0);
  });

  it('multi-hit pulses stay on the cast ground and follow the conveyor (shiftX)', () => {
    const { host, state } = makeHost({ atk: 100, targets: [dummy('m', 555, 430)] });
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(witch('mage_w'), host, rt);
    state.player.x = 900; // the caster moves away: later pulses don't follow her
    rt.shiftX(-10); // the road moved 10 px left: the pulse moves with it (origin 290, reach 550)
    run(rt, host, 0.4);
    assert.equal(state.damage.filter((d) => d.id === 'm').length, 1, 'after the shift 555 is out of reach');
  });

  it('고목의 덩굴 hits X 280 / Z ±60 twice, stuns once and marks once per cast', () => {
    const crowd = new CrowdControl();
    const { host, state } = makeHost({
      atk: 100,
      targets: [dummy('mob', 560, 490), dummy('boss', 400, 430, { isBoss: true, bodyRadius: 36 }), dummy('zOut', 400, 491)],
    });
    const rt = new SkillRuntime(crowd);
    castSkill(witch('mage_b'), host, rt);
    run(rt, host, 0.32);
    const hits = (id: string) => state.damage.filter((d) => d.id === id && d.via === 'hitbox');
    assert.deepEqual(hits('mob').map((d) => d.dmg), [80, 80], '×1.6 / 2');
    assert.equal(hits('zOut').length, 0);
    assert.equal(rt.marks.get('mob', 'fragrance'), 1);
    assert.equal(rt.marks.get('boss', 'fragrance'), 1);
    assert.equal(crowd.canAct('mob'), false, 'mob stunned');
    assert.equal(crowd.canAct('boss'), true, 'boss resists: 1.0 s × 0.3 is already over');
    crowd.tick(0.6);
    assert.equal(crowd.canAct('mob'), false);
    crowd.tick(0.1);
    // a refresh on the 2nd pulse (t = 0.12) would still hold here
    assert.equal(crowd.canAct('mob'), true);
    assert.equal(state.texts.filter((s) => s === '기절').length, 1);
  });

  it('나비 흩어짐 moves away from the nearest enemy, grants i-frames and marks/slows enemies at the origin', () => {
    const crowd = new CrowdControl();
    const { host, state } = makeHost({
      atk: 100,
      player: { x: 500, y: 430, facing: 1 },
      targets: [dummy('close', 560, 440), dummy('far', 700, 430)],
    });
    const rt = new SkillRuntime(crowd);
    castSkill(witch('mage_a'), host, rt);
    assert.equal(state.player.x, 330, 'moved 170 away from the nearest (right) enemy');
    assert.equal(state.invuln, 0.3);
    assert.equal(rt.marks.get('close', 'fragrance'), 1);
    assert.equal(rt.marks.get('far', 'fragrance'), 0, 'outside the 90 mist');
    assert.equal(crowd.moveMult('close'), 0.5, 'slowed');
    assert.equal(crowd.moveMult('far'), 1);
    crowd.tick(0.81);
    assert.equal(crowd.moveMult('close'), 1, 'slow lasts 0.8 s');
    assert.equal(state.damage.length, 0, 'no damage');
  });

  it('hosts without hitInHitbox25D fall back to hitInRadius', () => {
    const { host, state } = makeHost({ atk: 100, targets: [dummy('m', 430, 430)] });
    delete (host as { hitInHitbox25D?: unknown }).hitInHitbox25D;
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(witch('mage_w'), host, rt);
    run(rt, host, 0.4);
    assert.equal(state.damage.filter((d) => d.via === 'radius').length, 4);
  });

  it('clear() drops marks and pending pulses / shots', () => {
    const { host, state } = makeHost({ atk: 100, targets: [dummy('m', 450, 430)] });
    const rt = new SkillRuntime(new CrowdControl());
    rt.marks.add('m', { id: 'fragrance', delta: 1, max: 3, durationSec: 8 });
    castSkill(witch('mage_w'), host, rt);
    castSkill(witch('mage_q'), host, rt);
    assert.ok(rt.pendingCount > 0);
    rt.clear();
    assert.equal(rt.pendingCount, 0);
    assert.equal(rt.marks.size, 0);
    const before = state.damage.length;
    run(rt, host, 0.5);
    assert.equal(state.damage.length, before);
  });

  it('multi-hit damage sums to exactly ATK × power (remainder on the first hits)', () => {
    const { host, state } = makeHost({ atk: 29, targets: [dummy('m', 450, 430)] });
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(witch('mage_w'), host, rt);
    run(rt, host, 0.4);
    assert.deepEqual(state.damage.filter((d) => d.id === 'm').map((d) => d.dmg), [15, 15, 14, 14]);
    assert.equal(total(state, 'm'), 58, 'round(29 × 2.0), not 4 × round(14.5) = 60');
    const q = makeHost({ atk: 33 });
    const rq = new SkillRuntime(new CrowdControl());
    castSkill(witch('mage_q'), q.host, rq);
    run(rq, q.host, 0.1);
    assert.deepEqual(q.state.shots.map((s) => s.dmg), [30, 29], 'splitTotal: round(33 × 1.8) = 59, not 2 × round(29.5) = 60');
  });

  it('a shot fired before clear() (caster fell) no longer marks or shows impacts', () => {
    const { host, state } = makeHost({ atk: 100 });
    let impacts = 0;
    host.fx.castVfx = (ev) => {
      if (ev.kind === 'impact') impacts++;
      return true;
    };
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(witch('mage_q'), host, rt);
    assert.equal(state.shots[0].opts?.vfxId, 'witch_pollen', 'overlay drew it: the Pixi orb may hide');
    rt.clear();
    state.shots[0].opts!.onHit!(dummy('m1', 500, 430));
    assert.equal(rt.marks.get('m1', 'fragrance'), 0);
    assert.equal(impacts, 0);
    castSkill(witch('mage_q'), host, rt);
    state.shots[1].opts!.onHit!(dummy('m1', 500, 430));
    assert.equal(rt.marks.get('m1', 'fragrance'), 1, 'shots fired after the reset work normally');
    assert.equal(impacts, 1);
  });

  it('나비 흩어짐 picks the nearest enemy by 2.5D ground distance, not X alone', () => {
    const { host, state } = makeHost({
      atk: 100,
      player: { x: 500, y: 430, facing: 1 },
      // right: 60 along X but 200 deep (2.5D ≈ 276); left: 100 along X on the same lane
      targets: [dummy('deepRight', 560, 630), dummy('left', 400, 430)],
    });
    castSkill(witch('mage_a'), host, new SkillRuntime(new CrowdControl()));
    assert.equal(state.player.x, 670, 'dodges right, away from the truly nearest (left) enemy');
  });

  it('auto-hunt boost also scales the bloom bonus', () => {
    const w = boostForAutoHunt(witch('mage_w'));
    assert.ok(Math.abs(w.fx!.markBloom!.bonusMultPerStack - 0.65 * AUTO_SKILL_POWER_BONUS) < 1e-9);
    assert.ok(Math.abs(w.powerMultiplier - 2.0 * AUTO_SKILL_POWER_BONUS) < 1e-9);
    const c = boostForAutoHunt(witch('mage_c'));
    assert.ok(Math.abs(c.fx!.zone!.tickMult! - 0.4 * AUTO_SKILL_POWER_BONUS) < 1e-9);
    assert.equal(c.fx!.zone!.markApply!.capBelow, 2, 'zone fields kept');
    assert.equal(witch('mage_w').fx!.markBloom!.bonusMultPerStack, 0.65, 'source def untouched');
  });
});
