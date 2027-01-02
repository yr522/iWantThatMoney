import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AIRBORNE_SEC,
  ARENA_MAX_X,
  KNOCKDOWN_PENDING_PUSH_SHARE,
  KNOCKDOWN_SETTLE_SEC,
  ARENA_MIN_X,
  BOSS_KNOCKBACK_MULT,
  BOSS_WINDUP_SEC,
  GETUP_ARMOR_SEC,
  GETUP_SEC,
  KNOCKBACK_SPEED,
  LYING_SEC,
  NORMAL_WINDUP_SEC,
  PARRY_STUN_SEC,
  POISE_DAMAGE,
  POISE_MAX,
  POISE_REGEN_DELAY,
  POISE_REGEN_RATE,
  PracticeEnemyMotion,
  SEPARATION_RADIUS,
  type EnemyHitInput,
  type EnemyMotionActor,
  type EnemyStepResult,
} from '../src/game/practiceEnemyMotion';

const Z = 1.35;
const DT = 1 / 60;
const make = () => new PracticeEnemyMotion({ zStretch: Z, minX: ARENA_MIN_X, maxX: ARENA_MAX_X, minY: 300, maxY: 560, random: () => 0 });
const actor = (over: Partial<EnemyMotionActor> = {}): EnemyMotionActor => ({ id: 'a', x: 500, y: 430, isBoss: false, bodyRadius: 16, canAct: true, ...over });
const hit = (over: Partial<EnemyHitInput> = {}): EnemyHitInput => ({ isBoss: false, tier: 'light', dirX: 1, dirZ: 0, ...over });
/** the player far off: nobody walks or strikes */
const FAR = { x: 5000, y: 430 };

/** Runs frames, carrying the bodies to where the rules put them. */
function run(m: PracticeEnemyMotion, bodies: EnemyMotionActor[], sec: number, player = FAR, attack = false, frozen: (id: string) => boolean = () => false) {
  const all: EnemyStepResult[] = [];
  for (let t = 0; t < sec - 1e-9; t += DT) {
    const res = m.step(DT, bodies, player, attack, frozen);
    for (const mv of res.moves) {
      const b = bodies.find((it) => it.id === mv.id)!;
      b.x = mv.x;
      b.y = mv.y;
    }
    all.push(res);
  }
  return all;
}

/** Puts an enemy into its windup: the player stands in reach and attacks are on. */
function windUp(m: PracticeEnemyMotion, b: EnemyMotionActor) {
  const player = { x: b.x + 60, y: b.y };
  for (let i = 0; i < 200 && m.getState(b.id)?.phase !== 'windup'; i++) m.step(DT, [b], player, true);
  assert.equal(m.getState(b.id)?.phase, 'windup');
  return player;
}

describe('practice enemy knockback', () => {
  it('pushes by the tier speed and dies off with drag', () => {
    const m = make();
    const b = actor({ x: 500, canAct: false });
    m.step(DT, [b], FAR, false); // knows the body
    m.onHit('a', hit({ tier: 'heavy' }));
    assert.equal(m.getState('a')!.vx, KNOCKBACK_SPEED.heavy);
    run(m, [b], 1.2);
    const travelled = b.x - 500;
    // integral of v0 e^{-kt} is v0 / k
    assert.ok(travelled > 0.8 * (KNOCKBACK_SPEED.heavy / 7) && travelled < 1.05 * (KNOCKBACK_SPEED.heavy / 7), `travelled ${travelled}`);
    assert.equal(m.getState('a')!.vx, 0);
  });

  it('turns z-stretched depth back into combat y', () => {
    const m = make();
    const b = actor({ x: 500, y: 430, canAct: false });
    m.onHit('a', hit({ tier: 'medium', dirX: 0, dirZ: 1 }));
    const [res] = run(m, [b], DT);
    const dy = res.moves[0].y - 430;
    assert.ok(Math.abs(dy - (KNOCKBACK_SPEED.medium * (1 - Math.exp(-7 * DT))) / 7 / Z) < 1e-6, `dy ${dy}`);
  });

  it('stops at the walls of the room', () => {
    const m = make();
    const b = actor({ x: ARENA_MAX_X - 5, y: 555, canAct: false });
    m.onHit('a', hit({ tier: 'finisher', dirX: 0.8, dirZ: 0.6 }));
    run(m, [b], 1);
    assert.equal(b.x, ARENA_MAX_X);
    assert.equal(b.y, 560);
  });

  it('a boss gives a quarter', () => {
    const m = make();
    m.onHit('boss', hit({ isBoss: true, tier: 'heavy' }));
    assert.equal(m.getState('boss')!.vx, KNOCKBACK_SPEED.heavy * BOSS_KNOCKBACK_MULT);
  });
});

describe('practice enemy knockback under hitstop', () => {
  it('waits out the hold and goes on the first free frame', () => {
    const m = make();
    const b = actor({ x: 500, canAct: false });
    let held = true;
    m.onHit('a', hit({ tier: 'medium', frozen: true }));
    assert.equal(m.getState('a')!.vx, 0);
    run(m, [b], 0.1, FAR, false, () => held);
    assert.equal(b.x, 500);
    held = false;
    run(m, [b], DT, FAR, false, () => held);
    assert.ok(b.x > 500);
  });

  it('a held body is not drifted apart, and a free one takes the whole drift', () => {
    const m = make();
    const one = actor({ id: 'one', x: 500, y: 430, canAct: false });
    const two = actor({ id: 'two', x: 510, y: 430, canAct: false });
    run(m, [one, two], 0.2, FAR, false, () => true);
    assert.equal(one.x, 500);
    assert.equal(two.x, 510);
    run(m, [one, two], 0.2, FAR, false, (id) => id === 'one');
    assert.equal(one.x, 500);
    assert.ok(two.x > 510);
  });

  it('a launched body hangs in the air while held, and its pose waits', () => {
    const m = make();
    const b = actor();
    m.onHit('a', hit({ tier: 'finisher', heavy: true, isUltimate: true }));
    run(m, [b], KNOCKDOWN_SETTLE_SEC + AIRBORNE_SEC * 0.5);
    assert.equal(m.getState('a')!.phase, 'airborne');
    const before = { ...m.getState('a')! };
    run(m, [b], 0.2, FAR, false, () => true);
    const s = m.getState('a')!;
    assert.equal(s.phase, 'airborne');
    assert.equal(s.phaseLeft, before.phaseLeft);
    assert.equal(s.liftY, before.liftY);
    assert.equal(s.fallAngle, before.fallAngle);
  });

  it('a held body starts no blow, and its clocks wait', () => {
    const m = make();
    const b = actor();
    const player = { x: b.x + 60, y: b.y };
    const cd = (m.step(DT, [b], FAR, false), m.getState('a')!.attackCd);
    run(m, [b], 2, player, true, () => true);
    const s = m.getState('a')!;
    assert.notEqual(s.phase, 'windup');
    assert.equal(s.attackCd, cd);
    assert.equal(m.telegraphs().length, 0);
    run(m, [b], 1, player, true);
    assert.equal(m.getState('a')!.phase, 'windup');
  });

  it('keeps the strongest push of a volley instead of adding them up', () => {
    const m = make();
    const b = actor();
    // few enough not to break its poise (a broken one only takes a micro shove)
    for (let i = 0; i < 3; i++) m.onHit('a', hit({ tier: 'light', frozen: true }));
    m.onHit('a', hit({ tier: 'medium', frozen: true }));
    m.onHit('a', hit({ tier: 'light', frozen: true }));
    assert.equal(m.getState('a')!.pendingVx, KNOCKBACK_SPEED.medium);
    run(m, [b], DT);
    const s = m.getState('a')!;
    assert.ok(s.vx <= KNOCKBACK_SPEED.medium && s.vx > KNOCKBACK_SPEED.medium * 0.8);
    assert.equal(s.pendingVx, 0);
    // a weaker push after it does not add either
    m.onHit('a', hit({ tier: 'light' }));
    assert.ok(m.getState('a')!.vx <= KNOCKBACK_SPEED.medium);
  });
});

describe('practice enemy attack cancel', () => {
  it('a light blow does not cancel a windup, even a critical one', () => {
    const m = make();
    const b = actor();
    windUp(m, b);
    const res = m.onHit('a', hit({ tier: 'heavy', isCrit: true })); // a crit raised the tier, not the blow's weight
    assert.equal(res.canceledAttack, false);
    assert.equal(m.getState('a')!.phase, 'windup');
    assert.equal(m.onHit('a', hit({ tier: 'dot', isDot: true })).canceledAttack, false);
  });

  it('a heavy blow cancels it and stuns', () => {
    const m = make();
    const b = actor();
    windUp(m, b);
    const res = m.onHit('a', hit({ tier: 'heavy', heavy: true }));
    assert.equal(res.canceledAttack, true);
    assert.equal(res.knockedDown, false);
    const s = m.getState('a')!;
    assert.equal(s.phase, 'hitstun');
    assert.equal(s.windupAt, null);
    assert.equal(m.telegraphs().length, 0);
  });

  it('the heavy last cut of a combo cancels it too', () => {
    const m = make();
    const b = actor();
    windUp(m, b);
    assert.equal(m.onHit('a', hit({ tier: 'medium', isFinisherHeavy: true })).canceledAttack, true);
  });

  it('a boss ignores an ordinary heavy blow but not an ultimate', () => {
    const m = make();
    const boss = actor({ id: 'boss', isBoss: true });
    windUp(m, boss);
    const res = m.onHit('boss', hit({ isBoss: true, tier: 'heavy', heavy: true, isCrit: true }));
    assert.equal(res.canceledAttack, false);
    assert.equal(res.knockedDown, false);
    assert.equal(m.getState('boss')!.phase, 'windup');
    assert.equal(m.onHit('boss', hit({ isBoss: true, tier: 'finisher', heavy: true, isUltimate: true })).canceledAttack, true);
    assert.notEqual(m.getState('boss')!.phase, 'windup');
  });

  it("a boss shrugs off an ultimate's light setup beats; only its heavy blow breaks the wind-up", () => {
    const m = make();
    const boss = actor({ id: 'boss', isBoss: true });
    windUp(m, boss);
    for (let i = 0; i < 5; i++) assert.equal(m.onHit('boss', hit({ isBoss: true, tier: 'light', isUltimate: true })).canceledAttack, false);
    assert.equal(m.getState('boss')!.phase, 'windup');
    assert.equal(m.onHit('boss', hit({ isBoss: true, tier: 'finisher', heavy: true, isUltimate: true })).canceledAttack, true);
    assert.notEqual(m.getState('boss')!.phase, 'windup');
  });

  it('a boss is never knocked down', () => {
    const m = make();
    const boss = actor({ id: 'boss', isBoss: true, canAct: false });
    for (let i = 0; i < 5; i++) {
      const res = m.onHit('boss', hit({ isBoss: true, tier: 'finisher', heavy: true, isUltimate: true }));
      assert.equal(res.knockedDown, false);
      assert.ok(!res.knockdownArmed);
    }
    assert.equal(m.triggerKnockdown('boss', true, 1), false);
    run(m, [boss], KNOCKDOWN_SETTLE_SEC + 0.1);
    assert.equal(m.isDowned('boss'), false);
  });

  it('a blow falls where it was aimed and strikes the player standing there', () => {
    const m = make();
    const b = actor();
    const player = windUp(m, b);
    const all = run(m, [b], NORMAL_WINDUP_SEC + 0.05, player, true);
    const strikes = all.flatMap((r) => r.strikes);
    assert.deepEqual(strikes, [{ id: 'a', hit: true }]);
    assert.equal(m.getState('a')!.phase, 'recover');
  });

  it('turning attacks off mid-windup calls the blow off at once', () => {
    const m = make();
    const b = actor();
    const player = windUp(m, b);
    assert.equal(m.telegraphs().length, 1);
    const [res] = run(m, [b], DT, player, false);
    assert.notEqual(m.getState('a')!.phase, 'windup');
    assert.equal(m.getState('a')!.windupAt, null);
    assert.equal(m.telegraphs().length, 0);
    assert.equal(res.strikes.length, 0);
    // and no blow falls later either
    assert.equal(run(m, [b], NORMAL_WINDUP_SEC + 0.2, player, false).flatMap((r) => r.strikes).length, 0);
  });

  it('a boss winds up longer', () => {
    const m = make();
    const boss = actor({ id: 'boss', isBoss: true });
    const player = windUp(m, boss);
    assert.equal(run(m, [boss], NORMAL_WINDUP_SEC + 0.02, player, true).flatMap((r) => r.strikes).length, 0);
    assert.equal(run(m, [boss], BOSS_WINDUP_SEC - NORMAL_WINDUP_SEC + 0.05, player, true).flatMap((r) => r.strikes).length, 1);
  });
});

describe('practice enemy knockdown', () => {
  it('falls once its poise is spent, after the blows stop', () => {
    const m = make();
    const b = actor({ canAct: false });
    const hits = Math.ceil(POISE_MAX / POISE_DAMAGE.medium);
    let res;
    for (let i = 0; i < hits; i++) res = m.onHit('a', hit({ tier: 'medium' }));
    assert.equal(res!.knockedDown, false);
    assert.equal(res!.knockdownArmed, true);
    assert.equal(m.getState('a')!.phase, 'hitstun');
    run(m, [b], KNOCKDOWN_SETTLE_SEC + DT);
    assert.equal(m.getState('a')!.phase, 'airborne');
  });

  it('poise comes back only after the delay, counting just the time past it', () => {
    const m = make();
    const b = actor({ canAct: false });
    m.onHit('a', hit({ tier: 'medium' }));
    const hurt = POISE_MAX - POISE_DAMAGE.medium;
    // most of the delay: nothing back yet
    m.step(POISE_REGEN_DELAY - 0.1, [b], FAR, false);
    assert.equal(m.getState('a')!.poise, hurt);
    // a frame of 0.3 s crosses the line by 0.2 s: only that counts
    m.step(0.3, [b], FAR, false);
    assert.ok(Math.abs(m.getState('a')!.poise - (hurt + POISE_REGEN_RATE * 0.2)) < 1e-9, `poise ${m.getState('a')!.poise}`);
    // after that, whole frames count
    m.step(0.1, [b], FAR, false);
    assert.ok(Math.abs(m.getState('a')!.poise - (hurt + POISE_REGEN_RATE * 0.3)) < 1e-9);
  });

  it('a many-hit cast spends half the poise', () => {
    const m = make();
    m.onHit('a', hit({ tier: 'medium', multiHit: true }));
    assert.equal(m.getState('a')!.poise, POISE_MAX - POISE_DAMAGE.medium / 2);
  });

  it('falls to a heavy critical hit, a heavy ultimate blow, or a launch', () => {
    for (const input of [hit({ tier: 'heavy', heavy: true, isCrit: true }), hit({ tier: 'finisher', heavy: true, isUltimate: true }), hit({ tier: 'medium', launch: true })]) {
      const m = make();
      assert.equal(m.onHit('a', input).knockdownArmed, true);
      assert.equal(m.getState('a')!.knockdownPending, true);
      run(m, [actor({ canAct: false })], KNOCKDOWN_SETTLE_SEC + DT);
      assert.equal(m.getState('a')!.phase, 'airborne');
    }
    const m = make();
    assert.equal(m.triggerKnockdown('a', false, -1), true);
    assert.equal(m.getState('a')!.fallDir, -1);
    // an ultimate tick of damage over time does not
    assert.equal(make().onHit('a', hit({ tier: 'dot', isDot: true, isUltimate: true })).knockedDown, false);
  });

  it('flies, lands once, lies, gets up, and is armoured for a while', () => {
    const m = make();
    const b = actor();
    const ult = hit({ tier: 'finisher', heavy: true, isUltimate: true });
    m.onHit('a', { ...ult, dirX: 1 });
    run(m, [b], KNOCKDOWN_SETTLE_SEC);
    assert.equal(m.getState('a')!.phase, 'airborne');
    const flight = run(m, [b], AIRBORNE_SEC * 0.5);
    assert.ok(m.getState('a')!.liftY > 0.8);
    assert.ok(m.getState('a')!.fallAngle < 0); // falls the way it was struck
    const rest = run(m, [b], AIRBORNE_SEC * 0.5 + 0.05);
    assert.equal(m.getState('a')!.phase, 'lying');
    assert.deepEqual([...flight, ...rest].flatMap((r) => r.landed), ['a']);
    const lying = run(m, [b], LYING_SEC);
    assert.equal(lying.flatMap((r) => r.landed).length, 0);
    assert.equal(m.getState('a')!.phase, 'getup');
    run(m, [b], GETUP_SEC + 0.02);
    const s = m.getState('a')!;
    assert.equal(m.isDowned('a'), false);
    assert.equal(s.fallAngle, 0);
    assert.equal(s.liftY, 0);
    assert.equal(s.poise, POISE_MAX);
    assert.ok(s.getupArmor > GETUP_ARMOR_SEC - 0.15 && s.getupArmor <= GETUP_ARMOR_SEC);
    // armour: not down again at once
    assert.ok(!m.onHit('a', ult).knockdownArmed);
    assert.equal(m.getState('a')!.knockdownPending, false);
    assert.equal(m.triggerKnockdown('a', false, 1), false);
    run(m, [b], GETUP_ARMOR_SEC);
    assert.equal(m.onHit('a', ult).knockdownArmed, true);
  });

  it('a blow on the ground only bounces it', () => {
    const m = make();
    const b = actor();
    m.onHit('a', hit({ tier: 'finisher', heavy: true, isUltimate: true }));
    run(m, [b], KNOCKDOWN_SETTLE_SEC + AIRBORNE_SEC + 0.3);
    assert.equal(m.isLying('a'), true);
    const before = { ...m.getState('a')! };
    const res = m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    assert.deepEqual(res, { canceledAttack: false, knockedDown: false, otg: true });
    const s = m.getState('a')!;
    assert.equal(s.phaseLeft, before.phaseLeft);
    assert.equal(s.poise, before.poise);
    // no new push: only what is left of the launch
    assert.equal(s.vx, before.vx);
    assert.equal(s.pendingVx, before.pendingVx);
    assert.ok(s.otgBounce > 0);
  });
});

describe('practice enemy deferred knockdown', () => {
  it("an ultimate's light setup beats do not arm a fall", () => {
    const m = make();
    const b = actor({ canAct: false });
    // the rising cuts of Sunrise: ultimate, not heavy
    for (let i = 0; i < 5; i++) {
      const res = m.onHit('a', hit({ tier: 'light', isUltimate: true, multiHit: true }));
      assert.ok(!res.knockdownArmed);
    }
    assert.equal(m.getState('a')!.knockdownPending, false);
    run(m, [b], KNOCKDOWN_SETTLE_SEC + 0.1);
    assert.equal(m.isDowned('a'), false);
  });

  it("critical setup beats spend no poise, so only Sunrise's heavy blow floors it", () => {
    const m = make();
    const b = actor({ canAct: false });
    // a critical setup beat is a heavy tier hit: five of them would spend all poise many times over
    for (let i = 0; i < 5; i++) {
      const res = m.onHit('a', hit({ tier: i === 2 ? 'heavy' : 'medium', isUltimate: true, isCrit: i === 2 }));
      assert.ok(!res.knockdownArmed);
      assert.ok(!res.knockedDown);
    }
    const s = m.getState('a')!;
    assert.equal(s.knockdownPending, false);
    assert.equal(s.poise, POISE_MAX);
    assert.equal(m.onHit('a', hit({ tier: 'finisher', heavy: true, isUltimate: true })).knockdownArmed, true);
    run(m, [b], KNOCKDOWN_SETTLE_SEC + 0.1);
    assert.equal(m.isDowned('a'), true);
  });

  it('arms instead of flying at once, reels in place, and cancels a windup', () => {
    const m = make();
    const b = actor();
    windUp(m, b);
    const res = m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    assert.equal(res.canceledAttack, true);
    assert.equal(res.knockedDown, false);
    assert.equal(res.knockdownArmed, true);
    const s = m.getState('a')!;
    assert.equal(s.phase, 'hitstun');
    assert.ok(s.phaseLeft > KNOCKDOWN_SETTLE_SEC);
    assert.equal(s.knockdownPending, true);
    assert.equal(s.knockdownDelay, KNOCKDOWN_SETTLE_SEC);
    assert.equal(s.windupAt, null);
    // only the micro shove, not the full push
    assert.equal(s.vx, KNOCKBACK_SPEED.heavy * KNOCKDOWN_PENDING_PUSH_SHARE);
  });

  it('every new blow starts the wait again, with only a micro shove', () => {
    const m = make();
    const b = actor({ canAct: false });
    m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    run(m, [b], 0.2);
    assert.ok(m.getState('a')!.knockdownDelay < KNOCKDOWN_SETTLE_SEC - 0.15);
    const x = b.x;
    m.onHit('a', hit({ tier: 'finisher', dirX: -1 }));
    const s = m.getState('a')!;
    assert.equal(s.knockdownDelay, KNOCKDOWN_SETTLE_SEC);
    assert.equal(s.knockdownDirX, -1);
    assert.equal(s.knockdownPush, KNOCKBACK_SPEED.finisher);
    assert.ok(s.phaseLeft > KNOCKDOWN_SETTLE_SEC);
    assert.ok(Math.abs(s.vx) <= KNOCKBACK_SPEED.finisher * KNOCKDOWN_PENDING_PUSH_SHARE + 1e-9);
    // a long combo keeps it standing in reach
    for (let i = 0; i < 6; i++) {
      run(m, [b], 0.2);
      assert.equal(m.isDowned('a'), false);
      m.onHit('a', hit({ tier: 'medium', dirX: -1 }));
    }
    assert.ok(Math.abs(b.x - x) < KNOCKBACK_SPEED.finisher / 7, `drifted ${b.x - x}`);
  });

  it('a damage tick does not restart the wait', () => {
    const m = make();
    const b = actor({ canAct: false });
    m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    run(m, [b], 0.1);
    const delay = m.getState('a')!.knockdownDelay;
    const res = m.onHit('a', hit({ tier: 'dot', isDot: true }));
    assert.ok(!res.knockdownArmed);
    assert.equal(m.getState('a')!.knockdownDelay, delay);
  });

  it('once the blows stop it flies with one clean, full launch', () => {
    const m = make();
    const b = actor({ canAct: false });
    m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true, dirX: 0.6, dirZ: 0.8 }));
    m.onHit('a', hit({ tier: 'light', dirX: 0.6, dirZ: 0.8 }));
    run(m, [b], KNOCKDOWN_SETTLE_SEC - 0.05);
    assert.equal(m.getState('a')!.phase, 'hitstun');
    // the frame it falls
    let fell = false;
    for (let i = 0; i < 10 && !fell; i++) {
      run(m, [b], DT);
      fell = m.getState('a')!.phase === 'airborne';
    }
    assert.ok(fell);
    const s = m.getState('a')!;
    assert.equal(s.knockdownPending, false);
    assert.equal(s.knockdownPush, 0);
    // the strongest push that kept it waiting, along the last blow
    assert.ok(Math.abs(s.vx - KNOCKBACK_SPEED.heavy * 0.6) < 1e-6);
    assert.ok(Math.abs(s.vz - KNOCKBACK_SPEED.heavy * 0.8) < 1e-6);
  });

  it('a body in the air is not blasted on by the blows that follow', () => {
    const m = make();
    const b = actor({ canAct: false });
    m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    run(m, [b], KNOCKDOWN_SETTLE_SEC + DT);
    assert.equal(m.getState('a')!.phase, 'airborne');
    run(m, [b], 0.15);
    const vx = m.getState('a')!.vx;
    for (let i = 0; i < 5; i++) m.onHit('a', hit({ tier: 'finisher', heavy: true, isUltimate: true }));
    const s = m.getState('a')!;
    assert.equal(s.vx, vx);
    assert.equal(s.pendingVx, 0);
    assert.equal(s.knockdownPending, false);
  });

  it('a hitstop holds the wait too', () => {
    const m = make();
    const b = actor({ canAct: false });
    m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    run(m, [b], 1, FAR, false, () => true);
    const s = m.getState('a')!;
    assert.equal(s.knockdownDelay, KNOCKDOWN_SETTLE_SEC);
    assert.equal(s.phase, 'hitstun');
    run(m, [b], KNOCKDOWN_SETTLE_SEC + DT);
    assert.equal(m.getState('a')!.phase, 'airborne');
  });

  it('a parry keeps an armed fall, and the reel lasts until it goes', () => {
    const m = make();
    const b = actor({ canAct: false });
    m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    m.onParried('a');
    const s = m.getState('a')!;
    assert.equal(s.knockdownPending, true);
    assert.ok(s.phaseLeft >= s.knockdownDelay);
    run(m, [b], KNOCKDOWN_SETTLE_SEC + DT);
    assert.equal(m.getState('a')!.phase, 'airborne');
  });
});

describe('practice enemy parry and crowd control', () => {
  it('a parry ends the blow and stuns', () => {
    const m = make();
    const b = actor();
    windUp(m, b);
    m.onParried('a');
    const s = m.getState('a')!;
    assert.equal(s.phase, 'hitstun');
    assert.equal(s.phaseLeft, PARRY_STUN_SEC.normal);
    assert.equal(s.windupAt, null);
    assert.equal(m.telegraphs().length, 0);

    const boss = actor({ id: 'boss', isBoss: true });
    windUp(m, boss);
    m.onParried('boss');
    assert.equal(m.getState('boss')!.phaseLeft, PARRY_STUN_SEC.boss);
  });

  it('cannot walk or keep winding up while it cannot act', () => {
    const m = make();
    const b = actor();
    windUp(m, b);
    b.canAct = false;
    const player = { x: b.x + 300, y: b.y };
    const x = b.x;
    run(m, [b], 0.5, player, true);
    assert.equal(m.getState('a')!.phase, 'idle');
    assert.equal(b.x, x);
    b.canAct = true;
    run(m, [b], 0.5, player, false);
    assert.ok(b.x > x);
  });

  it('bodies walking into each other drift apart', () => {
    const m = make();
    const one = actor({ id: 'one', x: 500, y: 430 });
    const two = actor({ id: 'two', x: 505, y: 430 });
    run(m, [one, two], 1);
    assert.ok(Math.hypot(two.x - one.x, (two.y - one.y) * Z) > SEPARATION_RADIUS - 2);
  });

  it('chases to a stop short of the player', () => {
    const m = make();
    const b = actor({ x: 300 });
    const player = { x: 700, y: 430 };
    run(m, [b], 5, player, false);
    assert.ok(Math.abs(player.x - b.x - 88) < 1, `stopped at ${player.x - b.x}`);
  });

  it('a parry works after the blow fell too, while it recovers', () => {
    const m = make();
    const b = actor();
    const player = windUp(m, b);
    run(m, [b], NORMAL_WINDUP_SEC + 0.05, player, true);
    assert.equal(m.getState('a')!.phase, 'recover');
    m.onParried('a');
    const s = m.getState('a')!;
    assert.equal(s.phase, 'hitstun');
    assert.equal(s.phaseLeft, PARRY_STUN_SEC.normal);
  });

  it('bodies standing on the very same spot part without NaN', () => {
    const m = make();
    const one = actor({ id: 'one', x: 500, y: 430, canAct: false });
    const two = actor({ id: 'two', x: 500, y: 430, canAct: false });
    const [res] = run(m, [one, two], DT);
    for (const mv of res.moves) assert.ok(Number.isFinite(mv.x) && Number.isFinite(mv.y), `${mv.id} at ${mv.x},${mv.y}`);
    assert.ok(two.x > one.x);
    run(m, [one, two], 1);
    assert.ok(Math.hypot(two.x - one.x, (two.y - one.y) * Z) > SEPARATION_RADIUS - 2);
  });

  it('forgets everything on reset', () => {
    const m = make();
    m.onHit('a', hit({ tier: 'heavy', heavy: true, isCrit: true }));
    m.reset();
    assert.equal(m.getState('a'), undefined);
  });
});
