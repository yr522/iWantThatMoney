import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  aimedGroundPoint,
  CrowdControl,
  getSkillDef,
  isTargetInAimedHitbox25D,
  isTargetInHitbox25D,
  STARTER_CLASSES,
  type GroundAim,
  type SkillHitbox25D,
} from '@moratorium/shared';
import { castSkill, SkillRuntime, type SkillHost, type SkillProjectileOpts, type SkillTarget, type SkillVfxEvent } from '../src/game/skillRuntime.ts';
import { ARCHER_RELEASE_SEC, basicAttackDef } from '../src/game/basicAttack.ts';
import { getRemakeSkillDef, MAGE_POTION_TOSS_SKILL, MAGE_ROSE_CATHEDRAL_SKILL, MAGE_GIANT_BALL_SKILL, MAGE_STAR_SCRAWL_SKILL, STAR_SCRAWL_POUR_SEC, remakePracticeSlotSkill } from '../src/game/remakeSkills.ts';
import { isAimedSkill, skillAimArea } from '../src/game/skillAimArea.ts';

const ORIGIN = { x: 500, y: 430 };
const UP: GroundAim = { x: 0, y: -1 };
const DIAGONAL: GroundAim = { x: -Math.SQRT1_2, y: Math.SQRT1_2 };

function makeHost(aim: GroundAim, targets: SkillTarget[], place?: { x: number; y: number }) {
  const hits: string[] = [];
  const shots: Array<{ x: number; vx: number; opts?: SkillProjectileOpts }> = [];
  const state = { aim };
  const host: SkillHost = {
    atk: 100,
    maxHp: 1000,
    arenaW: 1120,
    tuning: { dashDist: 165, dashMargin: 80, dashCrescent: 120, dashRangeMult: 0.9, burstRingMult: 0.78, meleeCrescent: 118 },
    player: () => ({ ...ORIGIN, facing: 1, aim: state.aim, place }),
    setPlayerX: () => {},
    addInvuln: () => {},
    setShield: () => {},
    healPlayer: () => {},
    targets: () => targets,
    hitInRadius: (cx, cy, r) => {
      const hit = targets.filter((t) => Math.hypot(t.x - cx, (t.y - cy) * 1.35) <= r + (t.bodyRadius ?? 0));
      hits.push(...hit.map((t) => t.id));
      return hit;
    },
    hitInHitbox25D: (ox, oy, f, box, _dmg, _heavy, a) => {
      const origin = { x: ox, y: oy };
      const hit = targets.filter((t) => (a ? isTargetInAimedHitbox25D(origin, a, box, t, t.bodyRadius) : isTargetInHitbox25D(origin, f, box, t, t.bodyRadius)));
      hits.push(...hit.map((t) => t.id));
      return hit;
    },
    damageTarget: (id) => hits.push(id),
    moveTarget: (id, x, y) => {
      const t = targets.find((v) => v.id === id);
      if (t) Object.assign(t, { x, y });
    },
    spawnProjectile: (x, _y, vx, _vy, _dmg, _color, opts) => shots.push({ x, vx, opts }),
    fx: { ring: () => {}, spark: () => {}, crescent: () => {}, afterimage: () => {}, text: () => {}, shake: () => {} },
  };
  return { host, hits, shots, state };
}

const at = (id: string, aim: GroundAim, along: number, side = 0): SkillTarget => ({ id, isBoss: false, bodyRadius: 0, ...aimedGroundPoint(ORIGIN, aim, along, side) });

const skill = (classId: 'archer' | 'mage' | 'knight' | 'healer', id: string) => {
  const def = getSkillDef(classId, id);
  assert.ok(def, id);
  return def;
};

describe('Skills with free aim', () => {
  it('a box aimed right or left hits the same as the unaimed one', () => {
    const box: SkillHitbox25D = { shape: 'box', rangeX: 260, minX: -24, halfZ: 85 };
    for (const f of [1, -1] as const) {
      for (let dx = -300; dx <= 300; dx += 37) {
        for (let dy = -120; dy <= 120; dy += 23) {
          const t = { x: ORIGIN.x + dx, y: ORIGIN.y + dy };
          assert.equal(isTargetInAimedHitbox25D(ORIGIN, { x: f, y: 0 }, box, t, 16), isTargetInHitbox25D(ORIGIN, f, box, t, 16), `${f} ${dx} ${dy}`);
        }
      }
    }
  });

  it('a box follows the aim, and the later hits keep the direction of the cast', () => {
    const { host, hits, state } = makeHost(UP, [at('front', UP, 180), at('behind', UP, -180), at('right', { x: 1, y: 0 }, 180)]);
    const rt = new SkillRuntime(new CrowdControl());
    const def = skill('mage', 'mage_w');
    castSkill(def, host, rt);
    state.aim = { x: 1, y: 0 };
    for (let i = 0; i < 20; i++) rt.tick(0.05, host);
    assert.equal(hits.length, def.fx?.multiHit?.hits);
    assert.deepEqual([...new Set(hits)], ['front']);
  });

  it('an arrow leaves along the aim at its full speed', () => {
    const { host, shots } = makeHost(DIAGONAL, []);
    const def = skill('archer', 'archer_w');
    castSkill(def, host, new SkillRuntime(new CrowdControl()));
    assert.equal(shots.length, 1);
    const { vx, opts } = shots[0];
    assert.ok(vx < 0 && opts!.groundVy! > 0);
    assert.ok(Math.abs(Math.hypot(vx, opts!.groundVy! * 1.35) - def.fx!.projectiles!.speed) < 1e-6);
    assert.ok(opts!.groundY! > ORIGIN.y);
  });

  it('빛의 사슬 pulls an enemy in along the aim', () => {
    const enemy = at('e', UP, 200);
    const { host, hits } = makeHost(UP, [enemy]);
    const def = skill('knight', 'knight_b');
    castSkill(def, host, new SkillRuntime(new CrowdControl()));
    assert.deepEqual(hits, ['e']);
    const near = aimedGroundPoint(ORIGIN, UP, 70);
    assert.ok(Math.hypot(enemy.x - near.x, enemy.y - near.y) < 1e-6);
  });

  it('a placed skill is a circle around the picked point, not a box from the caster', () => {
    const place = aimedGroundPoint(ORIGIN, UP, 260);
    for (const [classId, id] of [['mage', 'mage_b'], ['mage', 'mage_c'], ['mage', 'mage_e'], ['healer', 'healer_w'], ['healer', 'healer_e']] as const) {
      const def = skill(classId, id);
      assert.equal(def.aimMode, 'place', id);
      const radius = def.fx?.zone?.radius ?? def.placeRadius!;
      const around = Array.from({ length: 16 }, (_, i) => ({ x: Math.cos((i / 8) * Math.PI), y: Math.sin((i / 8) * Math.PI) }));
      const inside = around.map((d, i) => ({ id: `in${i}`, isBoss: true, bodyRadius: 0, ...aimedGroundPoint(place, d, radius - 2) }));
      const outside = around.map((d, i) => ({ id: `out${i}`, isBoss: true, bodyRadius: 0, ...aimedGroundPoint(place, d, radius + 2) }));
      const { host, hits } = makeHost(UP, [...inside, ...outside], place);
      const rt = new SkillRuntime(new CrowdControl());
      castSkill(def, host, rt);
      for (let i = 0; i < 20; i++) rt.tick(0.05, host);
      assert.deepEqual([...new Set(hits)].sort(), inside.map((t) => t.id).sort(), id);
    }
  });

  it('a repeating basic attack leaves the next-skill boost for the skill', () => {
    const { host } = makeHost(UP, []);
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(skill('archer', 'archer_a'), host, rt);
    castSkill(skill('archer', 'archer_q'), host, rt, { keepPrimed: true });
    assert.ok(rt.takePrimedBoost());
    castSkill(skill('archer', 'archer_a'), host, rt);
    castSkill(skill('archer', 'archer_q'), host, rt);
    assert.equal(rt.takePrimedBoost(), null);
  });

  it('witch and cupid basic attacks are one shot worth the whole volley, with one mark stack', () => {
    for (const [classId, id, mark] of [['mage', 'mage_q', 'fragrance'], ['archer', 'archer_q', 'red_knot']] as const) {
      const volley = skill(classId, id);
      const { host } = makeHost(UP, []);
      const shots: Array<{ dmg: number; opts?: SkillProjectileOpts }> = [];
      host.spawnProjectile = (_x, _y, _vx, _vy, dmg, _color, opts) => shots.push({ dmg, opts });
      const rt = new SkillRuntime(new CrowdControl());
      castSkill(basicAttackDef(classId), host, rt, { keepPrimed: true });
      for (let i = 0; i < 20; i++) rt.tick(0.05, host);
      assert.deepEqual(shots.map((s) => s.dmg), [Math.round(host.atk * volley.powerMultiplier)], id);
      const enemy: SkillTarget = { id: 'e', isBoss: false, ...ORIGIN };
      rt.marks.add('e', { id: mark, delta: 1, max: 3, durationSec: 8 });
      shots[0].opts!.onHit!(enemy);
      assert.equal(rt.marks.get('e', mark), 2, id);
    }
  });

  it('draws the archer bow first and lets the arrow go from where the archer stands by then', () => {
    const def = basicAttackDef('archer');
    const { host, shots } = makeHost({ x: 1, y: 0 }, []);
    const shown: SkillVfxEvent[] = [];
    host.fx.castVfx = (ev) => {
      shown.push(ev);
      return true;
    };
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(def, host, rt, { keepPrimed: true });
    assert.deepEqual(shown.map((e) => e.kind), ['cast']);
    rt.tick(ARCHER_RELEASE_SEC - 0.01, host);
    assert.equal(shots.length, 0);
    const before = host.player();
    host.player = () => ({ ...before, x: before.x + 40 });
    const launch = shown[0];
    assert.ok(launch.kind === 'cast');
    assert.deepEqual(launch.follow!(), { x: 40, y: 0 });
    rt.tick(0.02, host);
    assert.equal(shots.length, 1);
    const flight = shown[1];
    assert.ok(flight.kind === 'projectile');
    assert.equal(flight.x, before.x + 40 + 30);
    // whoever falls with the bow drawn does not shoot
    castSkill(def, host, rt, { keepPrimed: true });
    rt.clear();
    rt.tick(1, host);
    assert.equal(shots.length, 1);
  });

  it('holds both priest basic hits until landing without delaying the scripture skill', () => {
    const def = basicAttackDef('healer');
    const { host, hits } = makeHost({ x: 1, y: 0 }, [{ ...ORIGIN, id: 'dummy', isBoss: false, x: ORIGIN.x + 120 }]);
    const rt = new SkillRuntime(new CrowdControl());
    host.fx.castVfx = ev => {
      assert.equal(ev.vfxId, 'priest_cross');
      return true;
    };
    castSkill(def, host, rt, { keepPrimed: true });
    rt.tick(0.49, host);
    assert.deepEqual(hits, []);
    rt.tick(0.02, host);
    assert.deepEqual(hits, ['dummy']);
    rt.tick(0.14, host);
    assert.deepEqual(hits, ['dummy', 'dummy']);
    assert.equal(rt.pendingCount, 0);
    assert.equal(skill('healer', 'healer_q').fx?.vfxId, 'priest_verse');
    castSkill(def, host, rt, { keepPrimed: true });
    rt.clear();
    rt.tick(1, host);
    assert.equal(hits.length, 2);
  });

  it('mage basic attack fires Magic Ball with cancel-on-hit and expire-at-max-range VFX lifecycle', () => {
    const def = basicAttackDef('mage');
    assert.equal(def.name, '매직 볼');
    assert.equal(def.fx?.vfxId, 'mage_magic_ball');
    assert.equal(def.fx?.projectiles?.count, 1);
    assert.equal(def.fx?.projectiles?.pierce, false);

    const { host, shots } = makeHost({ x: 1, y: 0 }, []);
    const vfxEvents: Array<{ kind: string; vfxId?: string; vfxTag?: string }> = [];
    const cancelled: string[] = [];
    host.fx.castVfx = (ev) => {
      vfxEvents.push(ev as { kind: string; vfxId?: string; vfxTag?: string });
      return true;
    };
    host.fx.cancelVfx = (tag) => cancelled.push(tag);

    const rt = new SkillRuntime(new CrowdControl());
    castSkill(def, host, rt, { keepPrimed: true });
    assert.equal(shots.length, 1);
    const shot = shots[0];
    assert.ok(shot.opts?.vfxTag);
    assert.equal(vfxEvents[0]?.kind, 'projectile');
    assert.equal(vfxEvents[0]?.vfxId, 'mage_magic_ball');

    // Hit cancels the in-flight orb and emits impact
    shot.opts!.onHit!({ id: 'dummy', isBoss: false, x: ORIGIN.x + 150, y: ORIGIN.y });
    assert.deepEqual(cancelled, [shot.opts!.vfxTag]);
    assert.equal(vfxEvents[1]?.kind, 'impact');
    assert.equal(vfxEvents[1]?.vfxId, 'mage_magic_ball');

    // Max-range miss triggers expire burst
    shot.opts!.onExpire!(ORIGIN.x + 400, ORIGIN.y - 54, ORIGIN.y);
    assert.equal(vfxEvents[2]?.kind, 'expire');
    assert.equal(vfxEvents[2]?.vfxId, 'mage_magic_ball');
  });

  it('mage Q potion toss lobs a flask, then bursts smoke + puddle in matching color variants on impact', () => {
    assert.equal(remakePracticeSlotSkill('mage', 0)?.id, MAGE_POTION_TOSS_SKILL.id);
    assert.equal(getRemakeSkillDef('mage', 'mage_potion_toss')?.id, MAGE_POTION_TOSS_SKILL.id);
    assert.equal(isAimedSkill(MAGE_POTION_TOSS_SKILL), true);

    const targetPos = { x: ORIGIN.x + 200, y: ORIGIN.y };
    const inside: SkillTarget = { id: 'in', isBoss: false, bodyRadius: 16, x: targetPos.x + 40, y: targetPos.y };
    const outside: SkillTarget = { id: 'out', isBoss: false, bodyRadius: 16, x: targetPos.x + 200, y: targetPos.y };
    const { host, hits } = makeHost({ x: 1, y: 0 }, [inside, outside], targetPos);
    const vfxEvents: Array<{ kind: string; vfxId?: string; variant?: number; flightSec?: number }> = [];
    host.fx.castVfx = (ev) => {
      vfxEvents.push(ev as { kind: string; vfxId?: string; variant?: number; flightSec?: number });
      return true;
    };

    const rt = new SkillRuntime(new CrowdControl());
    castSkill(MAGE_POTION_TOSS_SKILL, host, rt);

    // Immediately on cast: lob VFX starts, no impact damage yet
    assert.equal(vfxEvents.length, 1);
    assert.equal(vfxEvents[0]?.kind, 'lob');
    assert.equal(vfxEvents[0]?.vfxId, 'mage_potion_toss');
    assert.equal(hits.length, 0);
    const firstVariant = vfxEvents[0]?.variant;
    assert.ok(firstVariant === 0 || firstVariant === 1 || firstVariant === 2);

    // Advance past flightSec -> impact + puddle zone trigger with the SAME color variant & deal AoE damage
    const flightSec = vfxEvents[0]?.flightSec ?? 0.4;
    rt.tick(flightSec + 0.02, host);
    assert.equal(vfxEvents[1]?.kind, 'impact');
    assert.equal(vfxEvents[1]?.vfxId, 'mage_potion_toss');
    assert.equal(vfxEvents[1]?.variant, firstVariant);
    assert.equal(vfxEvents[2]?.kind, 'zone');
    assert.equal(vfxEvents[2]?.vfxId, 'mage_potion_toss');
    assert.equal(vfxEvents[2]?.variant, firstVariant);
    assert.deepEqual([...new Set(hits)], ['in']);
    assert.equal(rt.zones.length, 1);

    // Next throw picks a different color variant
    castSkill(MAGE_POTION_TOSS_SKILL, host, rt);
    const secondVariant = vfxEvents[3]?.variant;
    assert.ok(secondVariant === 0 || secondVariant === 1 || secondVariant === 2);
    assert.notEqual(secondVariant, firstVariant);
  });

  it('mage E draws its star first, then pours six hits down the aim', () => {
    assert.equal(remakePracticeSlotSkill('mage', 1)?.id, MAGE_STAR_SCRAWL_SKILL.id);
    assert.equal(isAimedSkill(MAGE_STAR_SCRAWL_SKILL), true);
    const ahead: SkillTarget = { id: 'in', isBoss: false, bodyRadius: 16, x: ORIGIN.x + 200, y: ORIGIN.y };
    const behind: SkillTarget = { id: 'out', isBoss: false, bodyRadius: 16, x: ORIGIN.x - 120, y: ORIGIN.y };
    const { host, hits } = makeHost({ x: 1, y: 0 }, [ahead, behind]);
    const rt = new SkillRuntime(new CrowdControl());
    castSkill(MAGE_STAR_SCRAWL_SKILL, host, rt);
    rt.tick(STAR_SCRAWL_POUR_SEC - 0.02, host);
    assert.equal(hits.length, 0);
    for (let i = 0; i < 70; i++) rt.tick(0.01, host);
    assert.deepEqual(hits, Array(6).fill('in'));
  });

  it('mage E goes on while its key is held, four seconds at most, and ends when it is let go', () => {
    const ahead: SkillTarget = { id: 'in', isBoss: false, bodyRadius: 16, x: ORIGIN.x + 200, y: ORIGIN.y };
    const count = (letGoAt: number) => {
      const { host, hits } = makeHost({ x: 1, y: 0 }, [ahead]);
      const rt = new SkillRuntime(new CrowdControl());
      castSkill(MAGE_STAR_SCRAWL_SKILL, host, rt, { held: true });
      for (let t = 0; t < 8; t += 0.01) {
        if (t >= letGoAt) rt.releaseHold();
        rt.tick(0.01, host);
      }
      assert.equal(rt.pendingCount, 0);
      return hits.length;
    };
    assert.equal(count(0.1), 6);
    assert.equal(count(99), 6 + 17);
    // 1 s into the pour: 0.5 s of its own six hits, then one every 0.2 s
    assert.equal(count(STAR_SCRAWL_POUR_SEC + 1.05), 6 + 2);
  });

  it('mage F sends one slow orb that nothing stops for three seconds, then bursts', () => {
    assert.equal(remakePracticeSlotSkill('mage', 4)?.id, MAGE_GIANT_BALL_SKILL.id);
    assert.equal(isAimedSkill(MAGE_GIANT_BALL_SKILL), true);
    const near: SkillTarget = { id: 'near', isBoss: false, bodyRadius: 16, x: ORIGIN.x + 300, y: ORIGIN.y };
    const far: SkillTarget = { id: 'far', isBoss: false, bodyRadius: 16, x: ORIGIN.x + 600, y: ORIGIN.y };
    const { host, hits, shots } = makeHost({ x: 1, y: 0 }, [near, far]);
    castSkill(MAGE_GIANT_BALL_SKILL, host, new SkillRuntime(new CrowdControl()));
    assert.equal(shots.length, 1);
    const { opts } = shots[0];
    assert.ok(Math.abs((opts?.life ?? 0) - 3) < 1e-6);
    assert.equal(opts?.pierce, true);
    assert.equal(opts?.rehitSec, 0.5);
    opts?.onEnd?.(ORIGIN.x + 300, ORIGIN.y - 54, ORIGIN.y);
    assert.deepEqual(hits, ['near']);
  });

  it('mage C ultimate builds its window at the picked point, then strikes four times and eight times harder', () => {
    assert.equal(remakePracticeSlotSkill('mage', 2)?.id, MAGE_ROSE_CATHEDRAL_SKILL.id);
    assert.equal(MAGE_ROSE_CATHEDRAL_SKILL.kind, 'zone');
    assert.equal(MAGE_ROSE_CATHEDRAL_SKILL.slotType, 'ultimate');
    assert.equal(isAimedSkill(MAGE_ROSE_CATHEDRAL_SKILL), true);

    const place = { x: ORIGIN.x + 180, y: ORIGIN.y };
    const inside: SkillTarget = { id: 'in', isBoss: false, bodyRadius: 16, x: place.x + 80, y: place.y };
    const outside: SkillTarget = { id: 'out', isBoss: false, bodyRadius: 16, x: place.x + 260, y: place.y };
    const { host, hits } = makeHost({ x: 1, y: 0 }, [inside, outside], place);
    const vfxEvents: Array<{ kind: string; vfxId?: string; x?: number; y?: number }> = [];
    host.fx.castVfx = (ev) => {
      vfxEvents.push(ev as { kind: string; vfxId?: string; x?: number; y?: number });
      return true;
    };

    const rt = new SkillRuntime(new CrowdControl());
    castSkill(MAGE_ROSE_CATHEDRAL_SKILL, host, rt);
    assert.equal(vfxEvents.length, 1);
    assert.equal(vfxEvents[0]?.kind, 'zone');
    assert.equal(vfxEvents[0]?.vfxId, 'mage_rose_cathedral');
    assert.equal(vfxEvents[0]?.x, place.x);
    assert.equal(rt.zones.length, 1);

    const run = (sec: number) => {
      for (let t = 0; t < sec - 1e-6; t += 0.05) rt.tick(0.05, host);
    };
    run(0.6);
    assert.deepEqual(hits, [], 'nothing is hit while the window lights up');
    run(1.4);
    assert.deepEqual(hits, ['in', 'in', 'in', 'in']);
    run(5);
    assert.equal(hits.length, 12);
    assert.equal(rt.zones.length, 0);
    const total = (MAGE_ROSE_CATHEDRAL_SKILL.fx?.zone?.strikes ?? []).reduce((sum, s) => sum + s.mult, 0);
    assert.ok(Math.abs(total - MAGE_ROSE_CATHEDRAL_SKILL.powerMultiplier) < 1e-9);
  });

  it('the area shown while aiming holds exactly the enemies the skill hits', () => {
    const shotRadius = 40;
    let checked = 0;
    for (const { skills } of Object.values(STARTER_CLASSES)) {
      for (const def of skills) {
        // each class's first skill is the locked-on basic attack
        if (def === skills[0] || !isAimedSkill(def)) continue;
        for (let a = 0; a < 12; a++) {
          const aim = { x: Math.cos((a / 12) * Math.PI * 2 + 0.1), y: Math.sin((a / 12) * Math.PI * 2 + 0.1) };
          const targets: SkillTarget[] = [];
          for (let i = 0; i < 80; i++) {
            targets.push({ id: `t${i}`, isBoss: true, bodyRadius: i % 2 ? 36 : 16, x: ORIGIN.x + ((i * 97) % 960) - 480, y: ORIGIN.y + ((i * 53) % 420) - 210 });
          }
          const place = def.aimMode === 'place' ? aimedGroundPoint(ORIGIN, aim, 60 + a * 15) : undefined;
          const area = skillAimArea(def, { caster: ORIGIN, aim, place, shotRadius });
          assert.ok(area, def.name);
          const shown = targets.filter((t) => area.hits({ ...t, bodyRadius: t.bodyRadius ?? 0 })).map((t) => t.id);
          const { host, hits, shots } = makeHost(aim, targets, place);
          const rt = new SkillRuntime(new CrowdControl());
          castSkill(def, host, rt);
          for (let i = 0; i < 40; i++) rt.tick(0.05, host);
          for (const { x, vx, opts } of shots) {
            for (let t = 0; t <= opts!.life!; t += 0.001) {
              for (const e of targets) {
                if (Math.hypot(e.x - x - vx * t, (e.y - opts!.groundY! - opts!.groundVy! * t) * 1.35) <= shotRadius + (e.bodyRadius ?? 0)) hits.push(e.id);
              }
            }
          }
          assert.deepEqual([...new Set(hits)].sort(), shown.sort(), `${def.name} ${a}`);
          checked += shown.length;
        }
      }
    }
    assert.ok(checked > 100);
  });
});
