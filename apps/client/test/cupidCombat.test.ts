import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CrowdControl,
  getSkillDef,
  isTargetInHitbox25D,
  STARTER_CLASSES,
  type ClassSkillDef,
  type SkillMarkApply,
} from '@moratorium/shared';
import { castSkill, SkillRuntime, type SkillHost, type SkillProjectileOpts, type SkillTarget } from '../src/game/skillRuntime.ts';

const cupid = (id: string): ClassSkillDef => {
  const def = getSkillDef('archer', id);
  assert.ok(def, id);
  return def;
};

interface MockTarget extends SkillTarget {
  hp: number;
}

function makeHost(opts: { atk?: number; targets?: MockTarget[]; player?: { x: number; y: number; facing: 1 | -1 } } = {}) {
  const state = {
    player: { x: 300, y: 430, facing: 1 as 1 | -1, ...opts.player },
    targets: opts.targets ?? [],
    damage: [] as Array<{ id: string; dmg: number; via: 'radius' | 'hitbox' | 'direct'; bonusCritPct: number }>,
    shots: [] as Array<{ x: number; y: number; vx: number; dmg: number; opts?: SkillProjectileOpts }>,
    moves: [] as Array<{ id: string; x: number; y: number }>,
    invuln: 0,
    texts: [] as string[],
  };
  let rtRef: SkillRuntime | null = null;
  const live = () => state.targets.filter((t) => t.hp > 0);
  const hurt = (t: MockTarget, dmg: number, via: 'radius' | 'hitbox' | 'direct') => {
    t.hp -= dmg;
    state.damage.push({ id: t.id, dmg, via, bonusCritPct: rtRef?.bonusCritPct ?? 0 });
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
    moveTarget: (id, x, y) => {
      const t = live().find((v) => v.id === id);
      if (t) {
        t.x = x;
        t.y = y;
      }
      state.moves.push({ id, x, y });
    },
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
    },
  };
  return { host, state, bind: (rt: SkillRuntime) => { rtRef = rt; } };
}

const dummy = (id: string, x: number, y: number, more: Partial<MockTarget> = {}): MockTarget => ({
  id,
  x,
  y,
  isBoss: false,
  bodyRadius: 16,
  hp: 1e9,
  ...more,
});

const KNOT_SPEC: SkillMarkApply = { id: 'red_knot', delta: 1, max: 3, durationSec: 8 };

describe('Cupid (archer) 2.5D combat & red knot cycle', () => {
  it('has pure DPS kit with 0 party buffs / damage reduction', () => {
    const cls = STARTER_CLASSES.archer;
    assert.equal(cls.name, '큐피드');
    assert.equal(cls.skills.length, 6);
    for (const sk of cls.skills) {
      assert.equal(sk.fx?.zone?.dmgTakenMult, undefined);
      assert.equal(sk.fx?.zone?.atkMult, undefined);
      assert.equal(sk.fx?.zone?.healPctPerSec, undefined);
    }
  });

  it('하트 연사 (Z) alone applies 0 knots; on a knotted target 2nd hit adds +1 and 3rd adds +2 total', () => {
    const tg = dummy('m1', 520, 430);
    const { host, state, bind } = makeHost({ targets: [tg] });
    const rt = new SkillRuntime(new CrowdControl());
    bind(rt);

    // Without prior knot
    castSkill(cupid('archer_q'), host, rt);
    rt.tick(0.08, host);
    rt.tick(0.08, host);
    assert.equal(state.shots.length, 3);
    assert.equal(state.shots.reduce((s, sh) => s + sh.dmg, 0), 180, 'total ×1.8');
    for (const sh of state.shots) sh.opts?.onHit?.(tg);
    assert.equal(rt.marks.get('m1', 'red_knot'), 0, 'Z alone never starts a knot');

    // Apply initial knot via X (붉은 매듭 화살)
    state.shots.length = 0;
    castSkill(cupid('archer_w'), host, rt);
    assert.equal(state.shots.length, 1);
    assert.equal(state.shots[0].dmg, 240, '×2.4');
    assert.equal(state.shots[0].opts?.pierce, true, 'piercing arrow');
    state.shots[0].opts?.onHit?.(tg);
    assert.equal(rt.marks.get('m1', 'red_knot'), 1);

    // Now cast Z again: hit 1 → still 1, hit 2 → 2, hit 3 → 3
    state.shots.length = 0;
    castSkill(cupid('archer_q'), host, rt);
    rt.tick(0.08, host);
    rt.tick(0.08, host);
    state.shots[0].opts?.onHit?.(tg);
    assert.equal(rt.marks.get('m1', 'red_knot'), 1);
    state.shots[1].opts?.onHit?.(tg);
    assert.equal(rt.marks.get('m1', 'red_knot'), 2);
    state.shots[2].opts?.onHit?.(tg);
    assert.equal(rt.marks.get('m1', 'red_knot'), 3);
  });

  it('발레 스텝 (A) grants +15% dmg, +1 extra knot on next skill, and cancels channeling', () => {
    const tg = dummy('m1', 500, 430);
    const { host, state, bind } = makeHost({ targets: [tg] });
    const rt = new SkillRuntime(new CrowdControl());
    bind(rt);

    // Start channeling 피루엣 사격, then cancel with 발레 스텝 before 5th hit
    rt.marks.add('m1', KNOT_SPEC);
    castSkill(cupid('archer_c'), host, rt);
    assert.equal(rt.isChanneling(), true);
    rt.tick(0.21, host); // 1st hit
    castSkill(cupid('archer_a'), host, rt);
    assert.equal(rt.isChanneling(), false, '발레 스텝 cancels channel immediately');
    assert.equal(rt.marks.get('m1', 'red_knot'), 1, 'early cancel preserves knot');
    assert.ok(state.player.x < 300, 'dodged away from nearest');
    assert.equal(state.invuln, 0.28);

    // Next skill: 붉은 매듭 화살 gets ×1.15 dmg (276) and +1 extra knot (+2 total: 1 → 3)
    state.shots.length = 0;
    castSkill(cupid('archer_w'), host, rt);
    assert.equal(state.shots[0].dmg, Math.round(240 * 1.15));
    state.shots[0].opts?.onHit?.(tg);
    assert.equal(rt.marks.get('m1', 'red_knot'), 3, 'base +1 plus 발레 스텝 +1');
  });

  it('리본 휘감기 (B) pulls non-bosses, launches/staggers, and applies +1 knot', () => {
    const mob = dummy('m1', 450, 480, { isBoss: false });
    const boss = dummy('b1', 460, 430, { isBoss: true, bodyRadius: 36 });
    const crowd = new CrowdControl();
    const { host, state, bind } = makeHost({ targets: [mob, boss] });
    const rt = new SkillRuntime(crowd);
    bind(rt);

    castSkill(cupid('archer_b'), host, rt);
    rt.tick(0.13, host);
    const totalMob = state.damage.filter((d) => d.id === 'm1').reduce((s, d) => s + d.dmg, 0);
    assert.equal(totalMob, 150, '2-hit total ×1.5');
    assert.ok(state.moves.some((m) => m.id === 'm1'), 'mob pulled');
    assert.equal(state.moves.some((m) => m.id === 'b1'), false, 'boss never pulled');
    assert.equal(crowd.isStaggered('b1'), true, 'boss staggered');
    assert.equal(rt.marks.get('m1', 'red_knot'), 1);
    assert.equal(rt.marks.get('b1', 'red_knot'), 1);
  });

  it('심장 관통 (C) severs 3 knots for ×4.75 total, +30% crit, and self-only 4s rhythm buff', () => {
    const tg = dummy('b1', 550, 430, { isBoss: true, bodyRadius: 36 });
    const { host, state, bind } = makeHost({ targets: [tg] });
    const rt = new SkillRuntime(new CrowdControl());
    bind(rt);

    rt.marks.add('b1', KNOT_SPEC);
    rt.marks.add('b1', KNOT_SPEC);
    rt.marks.add('b1', KNOT_SPEC);
    assert.equal(rt.marks.get('b1', 'red_knot'), 3);

    castSkill(cupid('archer_e'), host, rt);
    rt.tick(0.13, host);

    const totalDmg = state.damage.reduce((s, d) => s + d.dmg, 0);
    assert.equal(totalDmg, 475, 'base 340 + 3×45 = 475 (×4.75)');
    assert.equal(rt.marks.get('b1', 'red_knot'), 0, 'knots consumed');
    assert.ok(state.damage.some((d) => d.bonusCritPct === 30), '+30% crit bonus at 3 stacks');
    assert.equal(rt.cdHasteMult(), 1.1);
    assert.equal(rt.moveSpeedMult(), 1.12);
    assert.ok(state.texts.includes('매듭 절단! ×3'));

    // Self buff expires after 4s
    rt.tick(4.1, host);
    assert.equal(rt.cdHasteMult(), 1);
    assert.equal(rt.moveSpeedMult(), 1);
  });

  it('피루엣 사격 (D) hits 5 times and severs knots on the 5th hit for ×3.9 total', () => {
    const tg = dummy('m1', 520, 430);
    const { host, state, bind } = makeHost({ targets: [tg] });
    const rt = new SkillRuntime(new CrowdControl());
    bind(rt);

    rt.marks.add('m1', KNOT_SPEC);
    rt.marks.add('m1', KNOT_SPEC);
    rt.marks.add('m1', KNOT_SPEC);

    castSkill(cupid('archer_c'), host, rt);
    for (let i = 0; i < 4; i++) {
      rt.tick(0.2, host);
      assert.equal(rt.marks.get('m1', 'red_knot'), 3, `knot intact after hit ${i + 1}`);
    }
    rt.tick(0.21, host);
    assert.equal(rt.isChanneling(), false);
    assert.equal(rt.marks.get('m1', 'red_knot'), 0, 'severed on 5th hit');
    const totalDmg = state.damage.reduce((s, d) => s + d.dmg, 0);
    assert.equal(totalDmg, 390, 'base 300 + 3×30 = 390 (×3.9)');
    assert.equal(rt.cdHasteMult(), 1.1);
  });
});
