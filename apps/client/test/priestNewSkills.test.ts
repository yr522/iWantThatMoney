import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CrowdControl, isTargetInHitbox25D } from '@moratorium/shared';
import { PRIEST_SCALE_MAX, PRIEST_SCALE_RULES, PriestScale } from '../src/game/priest/priestScale.ts';
import { PRIEST_HOLY_GROUND_SKILL as GROUND, PRIEST_LIGHT_STEP_SKILL as STEP, PRIEST_PRAYER_SKILL as PRAYER, PRIEST_SOUL_JUDGMENT_SKILL as JUDGMENT, remakePracticeSlotSkill, SOUL_JUDGMENT_SEC } from '../src/game/remakeSkills.ts';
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

  it('takes the charge of the scale and leaves it in the middle', () => {
    const { hits, rt, host, run } = setup();
    const scale = (rt.priestScale = new PriestScale());
    for (let i = 0; i < PRIEST_SCALE_MAX; i++) scale.cast('spirit');
    castSkill(JUDGMENT, host, rt);
    assert.deepEqual([scale.view.state, scale.view.value], [null, 0]);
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

  /** the priest, a friend inside, one outside and one in full health */
  const withParty = (s: ReturnType<typeof setup>, atk: number) => {
    const got: Record<string, number[]> = { priest: [], near: [], far: [], full: [] };
    const member = (id: string, x: number, hp: number) => ({ id, hp, maxHp: 9999, at: () => ({ x, y: 430 }), heal: (n: number) => void got[id].push(n) });
    const party = [member('priest', 500, 1), member('near', 600, 1), member('far', 800, 1), member('full', 450, 9999)];
    Object.assign(s.host, { atk, party: () => party });
    return got;
  };

  it('heals whoever of the party is inside every second, more in all than 성서의 기도 does at once', () => {
    const s = setup();
    self(s);
    const got = withParty(s, 101);
    castSkill(GROUND, s.host, s.rt);
    s.run(0.9);
    assert.deepEqual(got.priest, []);
    s.run(GROUND.fx!.zone!.sec + 1);
    const six = Array(6).fill(Math.ceil(101 * 0.15));
    assert.deepEqual(got, { priest: six, near: six, far: [], full: [] });
    assert.ok(six.reduce((a, b) => a + b, 0) > Math.ceil(101 * PRAYER.powerMultiplier));
  });

  it('heals more in the 성스러움 state', () => {
    const s = setup();
    self(s);
    const got = withParty(s, 1000);
    s.rt.priestScale = new PriestScale();
    for (let i = 0; i < PRIEST_SCALE_MAX; i++) s.rt.priestScale.cast('holy');
    castSkill(GROUND, s.host, s.rt);
    s.run(1.1);
    assert.deepEqual(got.priest, [Math.ceil(1000 * 0.15 * PRIEST_SCALE_RULES.holyHealMult)]);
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

  it('is the Space skill of the priest and neither tips the scale nor uses up its charge', () => {
    assert.equal(remakePracticeSlotSkill('healer', 3), STEP);
    const { rt, host } = setup();
    rt.priestScale = new PriestScale();
    castSkill(STEP, host, rt);
    assert.equal(rt.priestScale.view.value, 0);
    for (let i = 0; i < PRIEST_SCALE_MAX; i++) rt.priestScale.cast('holy');
    castSkill(STEP, host, rt);
    assert.equal(rt.priestScale.view.state, 'holy');
  });
});
