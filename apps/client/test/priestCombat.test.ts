import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import {
  CrowdControl,
  getSkillDef,
  isTargetInHitbox25D,
  STARTER_CLASSES,
  type ClassSkillDef,
} from '@moratorium/shared';
import { PRIEST_SPIRIT_REND_SKILL, remakePracticeSlotSkill, SPIRIT_REND_HIT_SEC } from '../src/game/remakeSkills.ts';
import { createSpiritHand, digitPoint, DIGIT_COUNT } from '../src/game/vfx/spiritHand.ts';
import { castSkill, SkillRuntime, type SkillHost, type SkillProjectileOpts, type SkillTarget } from '../src/game/skillRuntime.ts';

const priest = (id: string): ClassSkillDef => {
  const def = getSkillDef('healer', id);
  assert.ok(def, id);
  return def;
};

interface MockTarget extends SkillTarget {
  hp: number;
}

function makeHost(opts: { atk?: number; maxHp?: number; targets?: MockTarget[]; player?: { x: number; y: number; facing: 1 | -1 } } = {}) {
  const state = {
    player: { x: 300, y: 430, facing: 1 as 1 | -1, ...opts.player },
    targets: opts.targets ?? [],
    damage: [] as Array<{ id: string; dmg: number; via: 'radius' | 'hitbox' | 'direct' }>,
    shots: [] as Array<{ x: number; y: number; vx: number; dmg: number; opts?: SkillProjectileOpts }>,
    heals: [] as number[],
    shield: 0,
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
    maxHp: opts.maxHp ?? 1000,
    arenaW: 1120,
    tuning: { dashDist: 165, dashMargin: 80, dashCrescent: 120, dashRangeMult: 0.9, burstRingMult: 0.78, meleeCrescent: 118 },
    player: () => ({ ...state.player }),
    setPlayerX: (x) => {
      state.player.x = x;
    },
    addInvuln: (sec) => {
      state.invuln = Math.max(state.invuln, sec);
    },
    setShield: (sec) => {
      state.shield = sec;
    },
    healPlayer: (amt) => {
      state.heals.push(amt);
    },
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
    },
  };
  return { host, state };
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

describe('Exorcist Priest (healer) 1:1 alternation & 0% DR kit', () => {
  it('has 6 skills and strictly 0% damage reduction', () => {
    const cls = STARTER_CLASSES.healer;
    assert.equal(cls.name, '봉인 사제');
    assert.equal(cls.skills.length, 6);
    for (const sk of cls.skills) {
      assert.equal(sk.fx?.zone?.dmgTakenMult, undefined);
    }
  });

  it('cycles Z → X (×2.21 + brand) → Z (×1.75 + brand ×0.45 burst)', () => {
    const tg = dummy('m1', 460, 430);
    const { host, state } = makeHost({ targets: [tg] });
    const rt = new SkillRuntime(new CrowdControl());

    // Z (성서의 구절): targeted instant strike (0 projectiles), base ×1.4 (140), grants [악령 개방]
    castSkill(priest('healer_q'), host, rt);
    rt.tick(0.15, host);
    assert.equal(state.shots.length, 0, 'targeted instant strike, not projectile');
    assert.equal(state.damage.filter((d) => d.via === 'hitbox').reduce((s, d) => s + d.dmg, 0), 140);
    assert.equal(rt.isSpiritOpen, true);
    assert.equal(rt.isPenance, false);

    // X (악령의 손아귀): consumes [악령 개방] → ×2.21 (221), grants spirit_brand & [참회]
    state.damage.length = 0;
    castSkill(priest('healer_w'), host, rt);
    rt.tick(0.12, host);
    rt.tick(0.12, host);
    assert.equal(state.damage.reduce((s, d) => s + d.dmg, 0), 221);
    assert.equal(rt.isSpiritOpen, false);
    assert.equal(rt.isPenance, true);
    assert.equal(rt.marks.get('m1', 'spirit_brand'), 1);

    // Next Z (성서의 구절): consumes [참회] → ×1.75 (175) + detonates spirit_brand (+45)
    state.damage.length = 0;
    castSkill(priest('healer_q'), host, rt);
    rt.tick(0.15, host);
    assert.equal(state.shots.length, 0, 'targeted instant strike');
    assert.equal(state.damage.filter((d) => d.via === 'hitbox').reduce((s, d) => s + d.dmg, 0), 175);
    assert.equal(rt.marks.get('m1', 'spirit_brand'), 0, 'brand consumed on first hit');
    assert.equal(state.damage.filter((d) => d.via === 'direct').reduce((s, d) => s + d.dmg, 0), 45, '1-shot ×0.45');
    assert.equal(rt.isPenance, false);
    assert.equal(rt.isSpiritOpen, true);
  });

  it('성서의 기도 (B) heals 34% normally and 40% under [참회]', () => {
    const { host, state } = makeHost({ maxHp: 1000 });
    const rt = new SkillRuntime(new CrowdControl());

    castSkill(priest('healer_b'), host, rt);
    assert.equal(state.heals[0], 340);
    assert.equal(rt.isSpiritOpen, true);

    rt.grantPenance();
    castSkill(priest('healer_b'), host, rt);
    assert.equal(state.heals[1], 400);
    assert.equal(rt.isPenance, false);
  });

  it('붕대 결박 (A) strikes, stuns, retreats 140px with i-frames, and grants [참회]', () => {
    const tg = dummy('m1', 420, 430);
    const crowd = new CrowdControl();
    const { host, state } = makeHost({ targets: [tg] });
    const rt = new SkillRuntime(crowd);

    rt.grantSpiritOpen();
    castSkill(priest('healer_a'), host, rt);
    assert.equal(state.damage.reduce((s, d) => s + d.dmg, 0), Math.round(125 * 1.3));
    assert.equal(crowd.canAct('m1'), false, 'stunned');
    assert.equal(state.player.x, 160, 'retreated 140px');
    assert.equal(state.invuln, 0.25);
    assert.equal(rt.isPenance, true);
  });

  it('금서의 봉인식 (C) hits 4× ignoring Z, grants 4s shield, and does not touch alternation buffs', () => {
    const farZ = dummy('z_far', 520, 9999);
    const { host, state } = makeHost({ targets: [farZ] });
    const rt = new SkillRuntime(new CrowdControl());

    rt.grantSpiritOpen();
    castSkill(priest('healer_e'), host, rt);
    rt.tick(0.14, host);
    rt.tick(0.14, host);
    rt.tick(0.14, host);
    assert.equal(state.damage.reduce((s, d) => s + d.dmg, 0), 290);
    assert.equal(state.shield, 4);
    assert.equal(rt.isSpiritOpen, true, 'hybrid ignores alternation');
    assert.equal(rt.isPenance, false);
  });

  it('침묵의 성역 (D) grants +8% ATK, 0% DR, and bursts ×1.8 (×2.25 with 참회) on expiry', () => {
    const tg = dummy('m1', 350, 430);
    const { host, state } = makeHost({ targets: [tg] });
    const rt = new SkillRuntime(new CrowdControl());

    rt.grantPenance();
    castSkill(priest('healer_c'), host, rt);
    assert.equal(rt.playerAtkMult(300, 430), 1.08);
    assert.equal(rt.playerDamageTakenMult(300, 430), 1);

    rt.tick(5.1, host);
    assert.equal(state.damage.reduce((s, d) => s + d.dmg, 0), 225, '×1.8 × 1.25 = ×2.25');
    assert.equal(rt.zones.length, 0);
  });

  it('사령 할퀴기 (practice Q) rakes once, close by, when the hand comes past', () => {
    assert.equal(remakePracticeSlotSkill('healer', 0), PRIEST_SPIRIT_REND_SKILL);
    const { host, state } = makeHost({ targets: [dummy('near', 400, 430), dummy('far', 480, 430), dummy('behind', 250, 430)] });
    const rt = new SkillRuntime(new CrowdControl());

    rt.grantSpiritOpen();
    castSkill(PRIEST_SPIRIT_REND_SKILL, host, rt);
    rt.tick(SPIRIT_REND_HIT_SEC - 0.05, host);
    assert.equal(state.damage.length, 0, 'the hand is still raised');
    rt.tick(0.1, host);
    rt.tick(1, host);
    assert.deepEqual(state.damage.map((d) => [d.id, d.dmg]), [['near', 169]], '×1.3 × 1.3 with 개방');
    assert.equal(rt.isSpiritOpen, false);
    assert.equal(rt.isPenance, true);
  });
});

describe('Spirit hand model', () => {
  const parts = () => createSpiritHand({ clock: { value: 0 }, fade: { value: 1 }, bite: { value: 0 } }).group.children as THREE.Mesh[];

  it('is one hollow skin: its only open edge is at the wrist', () => {
    const geo = parts()[0].geometry;
    const index = geo.index!.array, pos = geo.attributes.position;
    const edges = new Map<string, number>();
    for (let i = 0; i < index.length; i += 3) for (let e = 0; e < 3; e++) {
      const a = index[i + e], b = index[i + ((e + 1) % 3)];
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
    const open = [...edges].filter(([, n]) => n === 1).flatMap(([key]) => key.split('_').map(Number));
    assert.ok(open.length > 0);
    assert.ok(open.every((v) => pos.getX(v) < 4));
  });

  it('has four digits that close toward the palm', () => {
    assert.equal(DIGIT_COUNT, 4);
    for (let d = 0; d < DIGIT_COUNT; d++) {
      const straight = digitPoint(d, new THREE.Vector3(), 0, new THREE.Vector3());
      const closed = digitPoint(d, new THREE.Vector3(0.4, 0.8, 0.6), 0, new THREE.Vector3());
      assert.ok(closed.y < straight.y - 15, `digit ${d}`);
    }
  });
});
