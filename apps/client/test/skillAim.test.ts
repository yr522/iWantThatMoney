import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  aimedGroundPoint,
  CrowdControl,
  getSkillDef,
  isTargetInAimedHitbox25D,
  isTargetInHitbox25D,
  type GroundAim,
  type SkillHitbox25D,
} from '@moratorium/shared';
import { castSkill, SkillRuntime, type SkillHost, type SkillProjectileOpts, type SkillTarget } from '../src/game/skillRuntime.ts';

const ORIGIN = { x: 500, y: 430 };
const UP: GroundAim = { x: 0, y: -1 };
const DIAGONAL: GroundAim = { x: -Math.SQRT1_2, y: Math.SQRT1_2 };

function makeHost(aim: GroundAim, targets: SkillTarget[]) {
  const hits: string[] = [];
  const shots: Array<{ x: number; vx: number; opts?: SkillProjectileOpts }> = [];
  const state = { aim };
  const host: SkillHost = {
    atk: 100,
    maxHp: 1000,
    arenaW: 1120,
    tuning: { dashDist: 165, dashMargin: 80, dashCrescent: 120, dashRangeMult: 0.9, burstRingMult: 0.78, meleeCrescent: 118 },
    player: () => ({ ...ORIGIN, facing: 1, aim: state.aim }),
    setPlayerX: () => {},
    addInvuln: () => {},
    setShield: () => {},
    healPlayer: () => {},
    targets: () => targets,
    hitInRadius: () => [],
    hitInHitbox25D: (ox, oy, f, box, _dmg, _heavy, a) => {
      const origin = { x: ox, y: oy };
      const hit = targets.filter((t) => (a ? isTargetInAimedHitbox25D(origin, a, box, t) : isTargetInHitbox25D(origin, f, box, t)));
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

const skill = (classId: 'archer' | 'mage' | 'knight', id: string) => {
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
});
