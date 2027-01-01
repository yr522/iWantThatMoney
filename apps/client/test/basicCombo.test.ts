import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isTargetInAimedHitbox25D } from '@moratorium/shared';
import { ARCHER_DOUBLE_SEC, BASIC_COMBO_HITS, BASIC_COMBO_RESET_SEC, BASIC_COMBO_WAIT_SEC, BasicCombo, basicAttackDef, basicFinisherDef, CROSS_SWING, crossSwingDef } from '../src/game/basicAttack.ts';
import { KNIGHT_COMBO } from '../src/game/knight/knightSkills.ts';
import { newSeeker, SEEKER, steerSeeker } from '../src/game/seekerShot.ts';
import { CrowdControl, isTargetInAimedHitbox25D, isTargetInHitbox25D } from '@moratorium/shared';
import { PriestScale } from '../src/game/priest/priestScale.ts';
import { castSkill, SkillRuntime, type SkillHost, type SkillVfxEvent } from '../src/game/skillRuntime.ts';

const DT = 1 / 60;

function makeHost() {
  const shots: { dmg: number; at: number }[] = [];
  const shown: SkillVfxEvent[] = [];
  const blows: { dmg: number; at: number }[] = [];
  const clock = { t: 0 };
  const host: SkillHost = {
    atk: 100, maxHp: 1000, arenaW: 1120,
    tuning: { dashDist: 165, dashMargin: 60, dashCrescent: 90, dashRangeMult: 1, burstRingMult: 1, meleeCrescent: 80 },
    player: () => ({ x: 500, y: 430, facing: 1, aim: { x: 1, y: 0 } }),
    setPlayerX: () => {}, addInvuln: () => {}, setShield: () => {}, healPlayer: () => {},
    targets: () => [], hitInRadius: () => [],
    hitInHitbox25D: (_x, _y, _f, _box, dmg) => { blows.push({ dmg, at: clock.t }); return []; },
    damageTarget: () => {}, moveTarget: () => {},
    spawnProjectile: (_x, _y, _vx, _vy, dmg) => { shots.push({ dmg, at: clock.t }); },
    fx: { ring: () => {}, spark: () => {}, crescent: () => {}, afterimage: () => {}, text: () => {}, shake: () => {}, castVfx: (ev) => { shown.push(ev); return true; }, cancelVfx: () => {} },
  };
  const rt = new SkillRuntime(new CrowdControl());
  const run = (sec: number) => { for (let t = 0; t < sec; t += DT) { clock.t += DT; rt.tick(DT, host); } };
  return { host, rt, shots, shown, blows, run };
}

describe('Basic combos', () => {
  it('ends on the third for the witch and the fourth for cupid, and starts over', () => {
    for (const [hits, want] of [[BASIC_COMBO_HITS.mage!, '001001'], [BASIC_COMBO_HITS.archer!, '00010001']] as const) {
      const combo = new BasicCombo(hits);
      let got = '';
      for (let i = 0; i < want.length; i++) { got += combo.next() ? '1' : '0'; combo.tick(0.4); }
      assert.equal(got, want);
    }
    assert.deepEqual([basicFinisherDef('healer'), basicFinisherDef('knight')], [null, null]);
  });

  it('beats like the knight: cupid the same, the witch a touch slower, all with the same pause at the end', () => {
    const [quick, , heavy] = KNIGHT_COMBO.map((s) => s.cooldownSec);
    const { archer, mage } = BASIC_COMBO_WAIT_SEC;
    assert.deepEqual(archer, { quick, last: heavy });
    assert.ok(mage!.quick > quick && mage!.quick < quick + 0.1 && mage!.last === heavy);
    assert.ok(mage!.quick < BASIC_COMBO_RESET_SEC);
  });

  it('lapses after a pause', () => {
    const combo = new BasicCombo(3);
    combo.next();
    combo.next();
    combo.tick(BASIC_COMBO_RESET_SEC + 0.01);
    assert.deepEqual([combo.next(), combo.next(), combo.next()], [false, false, true]);
  });

  it('sends two whole arrows, one right after the other', () => {
    const one = makeHost();
    castSkill(basicAttackDef('archer'), one.host, one.rt, { keepPrimed: true });
    one.run(0.5);
    const two = makeHost();
    castSkill(basicFinisherDef('archer')!, two.host, two.rt, { keepPrimed: true });
    two.run(0.5);
    assert.deepEqual(two.shots.map((s) => s.dmg), [one.shots[0].dmg, one.shots[0].dmg]);
    assert.ok(two.shots[1].at - two.shots[0].at <= ARCHER_DOUBLE_SEC + DT);
    assert.equal(two.shots[0].at, one.shots[0].at);
  });
});

describe('유도 마법구', () => {
  const fly = (enemies: { id: string; x: number; y: number; bodyRadius: number }[]) => {
    const orb = { x: 0, groundY: 430, vx: 440, groundVy: 0 };
    const state = newSeeker();
    for (let t = 0; t < 370 / 440; t += DT) {
      if (!steerSeeker(orb, state, enemies, DT)) return { ...orb, end: 'out', state };
      orb.x += orb.vx * DT;
      orb.groundY += orb.groundVy * DT;
      const hit = enemies.find((e) => Math.hypot(e.x - orb.x, (e.y - orb.groundY) * 1.35) <= 10 + e.bodyRadius);
      if (hit) return { ...orb, end: hit.id, state };
    }
    return { ...orb, end: 'range', state };
  };
  const foe = (x: number, side: number, id = 'foe') => ({ id, x, y: 430 + side / 1.35, bodyRadius: 16 });

  it('bends into an enemy beside its way, near or far', () => {
    for (const x of [90, 150, 250, 330]) for (const side of [-90, -50, 50, 90]) assert.equal(fly([foe(x, side)]).end, 'foe', `${x} ${side}`);
  });

  it('goes straight past whoever is out of its sight or behind it', () => {
    const far = fly([foe(200, SEEKER.sight + 40)]);
    assert.deepEqual([far.end, far.groundVy], ['range', 0]);
    assert.equal(fly([foe(-40, 10)]).end, 'range');
  });

  it('gives up after a short way', () => {
    const orb = { x: 0, groundY: 430, vx: 440, groundVy: 0 };
    const state = newSeeker();
    const runner = foe(100, 0);
    let frames = 0;
    while (steerSeeker(orb, state, [runner], DT)) {
      orb.x += orb.vx * DT;
      runner.x = orb.x + 100;
      frames += 1;
    }
    assert.ok(Math.abs(orb.x - SEEKER.chase) < 10 && frames > 20);
  });
});

describe('십자가 휘두르기', () => {
  it('strikes a fan in front and nobody beside or behind', () => {
    const box = crossSwingDef().hitbox!;
    const from = { x: 500, y: 430 };
    const hit = (deg: number, away: number, aim = { x: 1, y: 0 }) =>
      isTargetInAimedHitbox25D(from, aim, box, { x: 500 + Math.cos((deg * Math.PI) / 180) * away, y: 430 + (Math.sin((deg * Math.PI) / 180) * away) / 1.35 }, 16);
    assert.deepEqual([0, 60, -60, 100, 180].map((d) => hit(d, 100)), [true, true, true, false, false]);
    assert.deepEqual([CROSS_SWING.reach + 15, CROSS_SWING.reach + 17].map((r) => hit(0, r)), [true, false]);
    // turned with the aim
    assert.deepEqual([hit(90, 100, { x: 0, y: 1 }), hit(0, 100, { x: 0, y: 1 })], [true, false]);
  });

  it('deals what the falling cross does, in one blow, and leaves the scale alone', () => {
    const { host, rt, blows, run } = makeHost();
    rt.priestScale = new PriestScale({ entered: () => {}, spent: () => {} });
    castSkill(basicAttackDef('healer'), host, rt, { keepPrimed: true });
    run(1);
    const total = blows.reduce((sum, b) => sum + b.dmg, 0);
    blows.length = 0;
    castSkill(crossSwingDef(), host, rt, { keepPrimed: true });
    run(1);
    assert.deepEqual(blows.map((b) => b.dmg), [total]);
    assert.deepEqual([rt.priestScale.view.value, rt.priestScale.view.state], [0, null]);
  });
});
