import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CrowdControl, isTargetInAimedHitbox25D, isTargetInHitbox25D } from '@moratorium/shared';
import { DawnGauge } from '../src/game/knight/dawnGauge.ts';
import { KnightKit } from '../src/game/knight/knightKit.ts';
import {
  KNIGHT_COMBO,
  KNIGHT_COMBO_RESET_SEC,
  KNIGHT_FIRST_LIGHT,
  KNIGHT_GAUGE_GAIN,
  KNIGHT_HORIZON,
  KNIGHT_PARRY,
  KNIGHT_PARRY_WINDOW_SEC,
  KNIGHT_SLIDE,
  KNIGHT_SLIDE_SEC,
  KNIGHT_SUNRISE,
  HORIZON_BURSTS,
  SUNRISE,
  sunriseBeatAt,
} from '../src/game/knight/knightSkills.ts';
import { practiceSlotSkills } from '../src/game/remakeSkills.ts';
import { isAimedSkill } from '../src/game/skillAimArea.ts';
import { SkillRuntime, type SkillHost, type SkillTarget } from '../src/game/skillRuntime.ts';

const enemy = (id: string, x: number, y = 430): SkillTarget => ({ id, x, y, isBoss: false, bodyRadius: 16 });

function setup(targets: SkillTarget[] = [enemy('near', 590)]) {
  const damage: Array<{ id: string; dmg: number }> = [];
  const crowd = new CrowdControl();
  const rt = new SkillRuntime(crowd);
  const log = { refreshed: 0, hastened: 0, invuln: 0 };
  const kit = new KnightKit({ hitStop: () => {}, refreshHorizon: () => (log.refreshed += 1), hastenParry: (sec) => (log.hastened += sec) });
  const host: SkillHost = {
    atk: 100,
    maxHp: 1000,
    arenaW: 1120,
    tuning: { dashDist: 165, dashMargin: 60, dashCrescent: 90, dashRangeMult: 1, burstRingMult: 1, meleeCrescent: 80 },
    player: () => ({ x: 500, y: 430, facing: 1, aim: { x: 1, y: 0 } }),
    setPlayerX: () => {},
    addInvuln: (sec) => (log.invuln = Math.max(log.invuln, sec)),
    setShield: () => {},
    healPlayer: () => {},
    targets: () => targets,
    hitInRadius: () => [],
    hitInHitbox25D: (ox, oy, f, box, dmg, _heavy, aim) => {
      const at = { x: ox, y: oy };
      const hit = targets.filter((t) => (aim ? isTargetInAimedHitbox25D(at, aim, box, t, t.bodyRadius) : isTargetInHitbox25D(at, f, box, t, t.bodyRadius)));
      for (const t of hit) damage.push({ id: t.id, dmg });
      return hit;
    },
    damageTarget: (id, dmg) => damage.push({ id, dmg }),
    moveTarget: () => {},
    spawnProjectile: () => {},
    fx: { ring: () => {}, spark: () => {}, crescent: () => {}, afterimage: () => {}, text: () => {}, shake: () => {} },
  };
  const run = (sec: number) => {
    for (let left = sec; left > 1e-9; left -= 0.01) kit.tick(Math.min(0.01, left), host);
  };
  const total = () => damage.reduce((sum, d) => sum + d.dmg, 0);
  return { kit, host, rt, crowd, damage, log, run, total };
}

describe('Knight dawn gauge', () => {
  it('goes from nothing to 월야 to 여명 and reports each stage once', () => {
    const g = new DawnGauge();
    assert.equal(g.stage, 0);
    assert.equal(g.add(49), null);
    assert.equal(g.add(1), 1);
    assert.equal(g.add(30), null);
    assert.equal(g.add(500), 2);
    assert.equal(g.value, 100);
    assert.equal(g.add(10), null);
  });

  it('spends the stage that is ready and keeps what lies above 월야', () => {
    const g = new DawnGauge();
    g.add(40);
    assert.equal(g.spend(), 0);
    assert.equal(g.value, 40);
    g.add(30);
    assert.equal(g.spend(), 1);
    assert.equal(g.value, 20);
    g.fill();
    assert.equal(g.spend(), 2);
    assert.equal(g.value, 0);
  });
});

describe('Knight combo', () => {
  it('fills the gauge only with the third hit', () => {
    const { kit, host, run, damage } = setup();
    for (const [i, swing] of KNIGHT_COMBO.entries()) {
      assert.equal(kit.swing(host), swing.cooldownSec);
      run(swing.cooldownSec);
      assert.equal(kit.gauge.value, i === 2 ? KNIGHT_GAUGE_GAIN.finisher : 0);
    }
    assert.deepEqual(damage.map((d) => d.dmg), [120, 120, 200]);
  });

  it('gives nothing when the third hit misses', () => {
    const { kit, host, run } = setup([]);
    for (const swing of KNIGHT_COMBO) {
      kit.swing(host);
      run(swing.cooldownSec);
    }
    assert.equal(kit.gauge.value, 0);
  });

  it('remembers which way it began until it ends or is left too long', () => {
    const { kit, host, run } = setup();
    const { player } = host;
    const look = (x: number) => (host.player = () => ({ ...player(), aim: { x, y: 0 } }));
    look(1);
    assert.equal(kit.comboAim, null);
    kit.swing(host);
    look(-1);
    assert.deepEqual(kit.comboAim, { x: 1, y: 0 });
    run(0.5);
    kit.swing(host);
    assert.deepEqual(kit.comboAim, { x: 1, y: 0 });
    run(0.5);
    kit.swing(host);
    assert.equal(kit.comboAim, null);
    run(1);
    kit.swing(host);
    assert.deepEqual(kit.comboAim, { x: -1, y: 0 });
    run(KNIGHT_COMBO_RESET_SEC + 0.05);
    assert.equal(kit.comboAim, null);
  });

  it('starts over after a pause', () => {
    const { kit, host, run, damage } = setup();
    kit.swing(host);
    run(0.5);
    kit.swing(host);
    run(KNIGHT_COMBO_RESET_SEC + 0.05);
    kit.swing(host);
    run(0.5);
    assert.deepEqual(damage.map((d) => d.dmg), [120, 120, 120]);
  });
});

describe('Knight parry', () => {
  it('answers a hit inside the window, once, and fills the gauge', () => {
    const { kit, host, rt, crowd, damage, run } = setup();
    const foe = enemy('near', 590);
    kit.cast(KNIGHT_PARRY, host);
    run(KNIGHT_PARRY_WINDOW_SEC - 0.1);
    assert.equal(kit.tryParry(foe, host, rt), true);
    assert.equal(kit.gauge.value, KNIGHT_GAUGE_GAIN.parry);
    assert.deepEqual(damage, [{ id: 'near', dmg: 240 }]);
    assert.equal(crowd.canAct('near'), false);
    assert.equal(kit.tryParry(foe, host, rt), false);
  });

  it('takes 8 seconds off its own cooldown when it works, once per cast', () => {
    const { kit, host, rt, log, run } = setup();
    const foe = enemy('near', 590);
    kit.cast(KNIGHT_PARRY, host);
    kit.tryParry(foe, host, rt);
    kit.tryParry(foe, host, rt);
    assert.equal(log.hastened, 8);
    kit.cast(KNIGHT_PARRY, host);
    run(KNIGHT_PARRY_WINDOW_SEC + 0.02);
    kit.tryParry(foe, host, rt);
    assert.equal(log.hastened, 8);
  });

  it('does nothing without a hit, and too late is too late', () => {
    const { kit, host, rt, run } = setup();
    kit.cast(KNIGHT_PARRY, host);
    run(KNIGHT_PARRY_WINDOW_SEC + 0.02);
    assert.equal(kit.tryParry(enemy('near', 590), host, rt), false);
    assert.equal(kit.gauge.value, 0);
  });

  it('holds the knight still, but a slide gets out of it', () => {
    const { kit, host } = setup();
    kit.cast(KNIGHT_PARRY, host);
    assert.equal(kit.isRooted, true);
    assert.equal(kit.swing(host), null);
    assert.equal(kit.blockedBy(KNIGHT_FIRST_LIGHT), 'busy');
    assert.equal(kit.blockedBy(KNIGHT_SLIDE), null);
    kit.cast(KNIGHT_SLIDE, host);
    assert.equal(kit.isParrying, false);
  });
});

describe('Knight slide', () => {
  it('covers its whole distance over time, whatever the frame rate', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 15]) {
      const { kit, host, log } = setup();
      kit.cast(KNIGHT_SLIDE, host, { x: -1, y: 0 });
      let x = 0;
      let frames = 0;
      for (let step = kit.slideStep(dt); step; step = kit.slideStep(dt)) {
        x += step.x;
        frames += 1;
      }
      assert.ok(Math.abs(x + KNIGHT_SLIDE.fx!.move!.dist) < 0.01, `${x}`);
      assert.ok(frames > 1);
      assert.equal(log.invuln, KNIGHT_SLIDE_SEC);
      assert.equal(kit.gauge.value, KNIGHT_GAUGE_GAIN.skill);
    }
  });
});

describe('Knight horizon and sunrise', () => {
  it('needs 월야, and at 여명 hits harder and farther', () => {
    const { kit, host, run, total } = setup([enemy('near', 590), enemy('far', 860)]);
    assert.equal(kit.blockedBy(KNIGHT_HORIZON), 'gauge');
    kit.gauge.add(60);
    assert.equal(kit.blockedBy(KNIGHT_HORIZON), null);
    kit.cast(kit.current(KNIGHT_HORIZON), host);
    run(0.5);
    assert.equal(total(), 200);
    assert.equal(kit.gauge.value, 10);
    kit.gauge.fill();
    kit.cast(kit.current(KNIGHT_HORIZON), host);
    const seen = HORIZON_BURSTS.map(({ at }, i) => {
      run(at + 0.05 - (i === 0 ? 0 : HORIZON_BURSTS[i - 1].at + 0.05));
      return total() - 200;
    });
    assert.deepEqual(seen, [300, 600, 1000]);
    run(1);
    assert.equal(total(), 200 + 500 * 2);
    assert.equal(kit.gauge.value, 0);
  });

  it('해돋이 strikes five times on the way up and once from the top, then fills the gauge and readies 지평선 가르기', () => {
    const { kit, host, run, total, log, damage } = setup();
    kit.cast(KNIGHT_SUNRISE, host);
    run(SUNRISE.root - 0.05);
    assert.equal(kit.isRooted, true);
    assert.equal(kit.blockedBy(KNIGHT_SLIDE), 'busy');
    run(0.1);
    assert.equal(kit.isRooted, false);
    assert.equal(kit.blockedBy(KNIGHT_SLIDE), null);
    run(SUNRISE.strike - SUNRISE.root - 0.1);
    assert.deepEqual(damage.map((d) => d.dmg), [50, 50, 50, 50, 50]);
    assert.ok(sunriseBeatAt(SUNRISE.beats - 1) < SUNRISE.full);
    assert.equal(kit.gauge.stage, 0);
    run(0.1);
    assert.equal(total(), 250 + 450);
    assert.equal(kit.gauge.stage, 2);
    assert.equal(log.refreshed, 1);
    assert.equal(kit.blockedBy(KNIGHT_HORIZON), null);
  });

  it('sits on the practice keys, and only the directional ones are aimed', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => practiceSlotSkills('knight')[i]?.id), [
      'knight_first_light',
      'knight_horizon',
      'knight_sunrise',
      'knight_slide',
      'knight_parry',
      undefined,
    ]);
    assert.deepEqual([KNIGHT_FIRST_LIGHT, KNIGHT_HORIZON, KNIGHT_PARRY, KNIGHT_SLIDE, KNIGHT_SUNRISE].map(isAimedSkill), [true, true, false, false, false]);
  });
});
