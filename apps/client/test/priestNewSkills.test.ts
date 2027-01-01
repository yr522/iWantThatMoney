import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CrowdControl, isTargetInHitbox25D } from '@moratorium/shared';
import { PRIEST_SCALE_MAX, PRIEST_SCALE_RULES, PriestScale } from '../src/game/priest/priestScale.ts';
import { PRIEST_HOLY_GROUND_SKILL as GROUND, PRIEST_LIGHT_STEP_SKILL as STEP, PRIEST_SOUL_JUDGMENT_SKILL as JUDGMENT, remakePracticeSlotSkill, SOUL_JUDGMENT_SEC } from '../src/game/remakeSkills.ts';
import { castSkill, SkillRuntime, type SkillHost, type SkillTarget, type SkillVfxEvent } from '../src/game/skillRuntime.ts';

function setup() {
  const me = { x: 500, y: 430 };
  const place = { x: 700, y: 430 };
  const hits: Array<{ at: number; id: string; dmg: number }> = [];
  const events: SkillVfxEvent[] = [];
  const clock = { now: 0 };
  const targets: SkillTarget[] = [
    { id: 'in', x: 760, y: 430, isBoss: false, bodyRadius: 16 },
    { id: 'out', x: 960, y: 430, isBoss: false, bodyRadius: 16 },
  ];
  const cc = new CrowdControl();
  const rt = new SkillRuntime(cc);
  const host = {
    atk: 1000,
    maxHp: 1000,
    arenaW: 1120,
    tuning: { dashDist: 165, dashMargin: 60, dashCrescent: 90, dashRangeMult: 1, burstRingMult: 1, meleeCrescent: 80 },
    player: () => ({ ...me, facing: 1 as const, place }),
    setPlayerX: () => {},
    addInvuln: () => {},
    setShield: () => {},
    healPlayer: () => {},
    targets: () => targets,
    hitInRadius: () => [],
    hitInHitbox25D: (x, y, f, box, dmg) => {
      const hit = targets.filter((t) => isTargetInHitbox25D({ x, y }, f, box, t, t.bodyRadius));
      for (const t of hit) hits.push({ at: clock.now, id: t.id, dmg });
      return hit;
    },
    damageTarget: () => {},
    moveTarget: () => {},
    spawnProjectile: () => {},
    fx: { ring: () => {}, spark: () => {}, crescent: () => {}, afterimage: () => {}, shake: () => {}, text: () => {}, castVfx: (ev: SkillVfxEvent) => (events.push(ev), true) },
  } as unknown as SkillHost;
  const run = (sec: number) => {
    for (let t = 0; t < sec; t += 0.01) {
      clock.now += 0.01;
      rt.tick(0.01, host);
    }
  };
  return { me, place, hits, events, rt, host, run, cc };
}

describe('영혼의 심판 (C)', () => {
  it('strikes whoever is inside as the hand grabs the ground, as the fist comes down and when the cross lands', () => {
    const { hits, rt, host, run } = setup();
    castSkill(JUDGMENT, host, rt);
    run(4.5);
    assert.deepEqual(hits.map((h) => h.id), ['in', 'in', 'in']);
    [SOUL_JUDGMENT_SEC.grab, SOUL_JUDGMENT_SEC.fist, SOUL_JUDGMENT_SEC.cross].forEach((at, i) => assert.ok(Math.abs(hits[i].at - at) < 0.03));
    assert.equal(hits.reduce((sum, h) => sum + h.dmg, 0), Math.round(1000 * JUDGMENT.powerMultiplier));
  });

  it('is as strong as the state it was cast in, and leaves the scale alone', () => {
    const { hits, rt, host, run } = setup();
    const scale = (rt.priestScale = new PriestScale());
    for (let i = 0; i < PRIEST_SCALE_MAX; i++) scale.cast('spirit');
    castSkill(JUDGMENT, host, rt);
    assert.equal(scale.view.state, 'spirit');
    run(4.5);
    assert.equal(hits.reduce((sum, h) => sum + h.dmg, 0), Math.round(1000 * JUDGMENT.powerMultiplier * PRIEST_SCALE_RULES.spiritDamageMult));
  });
});

describe('빛의 성역 (R)', () => {
  const self = (s: ReturnType<typeof setup>) => Object.assign(s.place, s.me);

  it('raises damage only while the player stands in it, and only as long as it lasts', () => {
    const s = setup();
    self(s);
    castSkill(GROUND, s.host, s.rt);
    const { atkMult, radius, sec } = GROUND.fx!.zone!;
    assert.equal(s.rt.playerAtkMult(s.me.x, s.me.y), atkMult);
    assert.equal(s.rt.playerAtkMult(s.me.x + radius + 5, s.me.y), 1);
    s.run(sec + 0.1);
    assert.equal(s.rt.playerAtkMult(s.me.x, s.me.y), 1);
    assert.equal(s.hits.length, 0);
  });

  it('tells its effect where the player stands', () => {
    const s = setup();
    self(s);
    castSkill(GROUND, s.host, s.rt);
    const ev = s.events[0];
    assert.ok(ev.kind === 'zone' && ev.standing);
    s.me.x += 40;
    assert.deepEqual(ev.standing(), { x: 40, y: 0 });
    s.me.x += GROUND.fx!.zone!.radius;
    assert.equal(ev.standing(), null);
  });

  it('tips the scale toward 성스러움', () => {
    const { rt, host } = setup();
    rt.priestScale = new PriestScale();
    castSkill(GROUND, host, rt);
    assert.equal(rt.priestScale.view.value, 1);
  });

  it('every practice key of the priest has a skill in its place', () => {
    assert.equal(remakePracticeSlotSkill('healer', 2), JUDGMENT);
    assert.equal(remakePracticeSlotSkill('healer', 5), GROUND);
  });
});

describe('빛의 발걸음 (Space)', () => {
  it('only moves: nobody is hurt or stunned, and the light stays where the priest stood', () => {
    const { me, hits, events, rt, host, run, cc } = setup();
    const moved: number[] = [];
    host.setPlayerX = (x) => void moved.push(x);
    let hurt = 0;
    host.damageTarget = () => void hurt++;
    me.x = 700; // an enemy within arm's reach
    castSkill(STEP, host, rt);
    assert.equal(cc.canAct('in'), true);
    run(1);
    assert.equal(hits.length + hurt, 0);
    assert.deepEqual(moved, [560]);
    assert.deepEqual(events.map((e) => [e.kind, e.x]), [['scatter', 700]]);
  });

  it('is the Space skill of the priest and tips the scale toward the holy side', () => {
    assert.equal(remakePracticeSlotSkill('healer', 3), STEP);
    const { rt, host } = setup();
    rt.priestScale = new PriestScale();
    castSkill(STEP, host, rt);
    assert.equal(rt.priestScale.view.value, 1);
  });
});
