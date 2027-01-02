import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  AIRBORNE_LIFT, AIRBORNE_SEC, BOSS_KNOCKBACK_MULT, DUNGEON_ZONES, DungeonWorld, EnemyReactions, FALL_ANGLE_RAD, GETUP_SEC, KNOCKBACK_DRAG, KNOCKBACK_SPEED,
  KNOCKDOWN_REEL_LEAN, KNOCKDOWN_SETTLE_SEC, LYING_SEC,
  RaidReader, RaidSession, RaidTeller, RaidWorld, decodeAct, decodeRaidAct, decodeWorld, encodeAct, encodeRaidAct, encodeWorld, raidCentre, raidPx,
  type PartyAct, type PartyWorldState, type RaidAct, type RaidEvent, type RaidPose, type WorldEnemy, type WorldEvent,
} from '@moratorium/shared';

const seeded = (seed = 7) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const at = (x: number, z = 0) => raidPx(x, raidCentre(x) + z);
const act = (x: number, y: number, more: Partial<RaidAct> = {}): RaidAct =>
  ({ seq: 1, x, y, face: 1, anim: 0, up: 0, hp: 1, down: false, life: 0, hits: [], ccs: [], moves: [], holds: [], heals: [], fx: [], ...more });
const DT = 0.02;
/** How far a push of `speed` slides in `sec`. */
const slide = (speed: number, sec: number) => (speed * (1 - Math.exp(-KNOCKBACK_DRAG * sec))) / KNOCKBACK_DRAG;

/** A forest enemy winding up a blow at the player. */
function windingFoe(seed = 1) {
  const session = new RaidSession([0], seeded(seed));
  const near = at(6);
  let id = -1;
  for (let t = 0; t < 8 && id < 0; t += 0.05) {
    session.hear(0, act(near.x, near.y));
    session.step(0.05);
    id = session.world.attacks.find((a) => Math.floor(a.by / 10) === 0)?.by ?? -1;
  }
  assert.ok(id >= 0, 'something winds up');
  session.takeEvents();
  return { session, world: session.world, id };
}

/** The boss of the clearing, winding up a blow. */
function windingBoss() {
  const session = new RaidSession([0], seeded(5));
  session.world.restart(3);
  const spot = at(95);
  for (let t = 0; t < 10 && !session.world.attacks.some((a) => a.by === 30); t += 0.05) {
    session.hear(0, act(spot.x, spot.y, { life: session.players[0].life }));
    session.step(0.05);
  }
  assert.ok(session.world.attacks.some((a) => a.by === 30), 'the boss winds up');
  session.takeEvents();
  return { session, world: session.world };
}

const poseOf = (world: RaidWorld, id: number): RaidPose | undefined => world.foes.find((f) => f.id === id)?.pose;

describe('enemy reactions in the forest trail', () => {
  it('pushes along the blow with the exponential drag, and a boss a quarter as far', () => {
    const world = new RaidWorld(1, seeded());
    const f = world.foes[0];
    const x0 = f.x;
    const y0 = f.y;
    world.hit(f.id, 1, { dirX: 1, dirZ: 0 });
    for (let i = 0; i < 5; i++) world.step(0.03, []);
    assert.ok(Math.abs(f.x - x0 - slide(KNOCKBACK_SPEED.light, 0.15)) < 0.5, `${f.x - x0}`);
    assert.equal(f.y, y0);
    assert.equal(f.pose, 'stun');

    const boss = new RaidWorld(1, seeded());
    boss.restart(3);
    const b = boss.foes[0];
    const bx = b.x;
    boss.hit(b.id, 1, { heavy: true, dirX: 1, dirZ: 0 });
    // someone stands right there, so it neither walks home nor comes closer
    boss.step(0.15, [{ seat: 0, x: bx, y: b.y }]);
    assert.ok(Math.abs(b.x - bx - slide(KNOCKBACK_SPEED.heavy * BOSS_KNOCKBACK_MULT, 0.15)) < 0.5, `${b.x - bx}`);
    assert.notEqual(b.pose, 'stun', 'an ordinary blow never stuns the boss');
  });

  it('without how a blow landed (an older game), only costs health', () => {
    const world = new RaidWorld(1, seeded());
    const f = world.foes[0];
    const x0 = f.x;
    world.hit(f.id, 3);
    world.step(0.1, []);
    assert.equal(f.x, x0);
    assert.equal(f.hp, f.maxHp - 3);
    assert.ok(!['stun', 'reel', 'air'].includes(f.pose));
  });

  it('breaks a wind-up with a heavy blow, but not with a lucky critical hit', () => {
    const lucky = windingFoe();
    lucky.world.hit(lucky.id, 1, { crit: true, dirX: 1 });
    assert.ok(lucky.world.attacks.some((a) => a.by === lucky.id), 'still coming');
    assert.ok(!lucky.session.takeEvents().some((e) => e.type === 'cancel'));

    const heavy = windingFoe();
    heavy.world.hit(heavy.id, 1, { heavy: true, dirX: 1 });
    const events = heavy.session.takeEvents();
    assert.ok(events.some((e) => e.type === 'cancel' && e.by === heavy.id));
    assert.ok(events.some((e) => e.type === 'off' && e.by === heavy.id));
    assert.ok(!heavy.world.attacks.some((a) => a.by === heavy.id));
    heavy.world.step(DT, []);
    assert.equal(poseOf(heavy.world, heavy.id), 'stun');
  });

  it('lets the boss keep its wind-up and its feet against heavy blows; only an ultimate breaks it', () => {
    const { session, world } = windingBoss();
    for (let i = 0; i < 6; i++) world.hit(30, 1, { heavy: true, crit: true, dirX: 1 });
    assert.ok(world.attacks.some((a) => a.by === 30));
    assert.ok(!session.takeEvents().some((e) => e.type === 'cancel'));
    const seen = new Set<RaidPose>();
    for (let t = 0; t < 2; t += DT) {
      world.hit(30, 1, { heavy: true, crit: true, dirX: 1 });
      world.step(DT, []);
      seen.add(world.foes[0].pose);
    }
    assert.ok(!seen.has('air') && !seen.has('down') && !seen.has('reel'), [...seen].join());

    const again = windingBoss();
    again.world.hit(30, 1, { ultimate: true, dirX: 1 });
    assert.ok(again.world.attacks.some((a) => a.by === 30), 'a light ultimate beat does not break it');
    again.world.hit(30, 1, { ultimate: true, heavy: true, dirX: 1 });
    assert.ok(!again.world.attacks.some((a) => a.by === 30));
    assert.ok(again.session.takeEvents().some((e) => e.type === 'cancel' && e.by === 30));
    again.world.step(DT, []);
    assert.equal(again.world.foes[0].pose, 'stun');
  });

  it('floors once the blows stop: reels while they go on, then one launch, lying, getting up', () => {
    const world = new RaidWorld(1, seeded());
    const f = world.foes[0];
    const hp0 = f.hp;
    world.hit(f.id, 5, { heavy: true, crit: true, dirX: 1 });
    let dealt = 5;
    const poses: RaidPose[] = [];
    const record = () => {
      if (poses[poses.length - 1] !== f.pose) poses.push(f.pose);
    };
    // the combo goes on: every blow starts the wait again, and it stays in reach
    const x0 = f.x;
    for (let t = 0; t < 1.2; t += DT) {
      if (Math.round(t / DT) % 10 === 0) {
        world.hit(f.id, 2, { dirX: 1 });
        dealt += 2;
      }
      world.step(DT, []);
      record();
    }
    assert.deepEqual(poses, ['reel']);
    assert.ok(f.x - x0 < slide(KNOCKBACK_SPEED.heavy, 2), 'only a share of each push while it reels');
    let lifted = 0;
    let fall = 0;
    let landed = 0;
    for (let t = 0; t < KNOCKDOWN_SETTLE_SEC + AIRBORNE_SEC + LYING_SEC + GETUP_SEC + 0.3; t += DT) {
      world.step(DT, []);
      const was = poses[poses.length - 1];
      record();
      if (f.pose === 'down' && was !== 'down') landed++;
      lifted = Math.max(lifted, f.lift ?? 0);
      fall = Math.max(fall, Math.abs(f.fall ?? 0));
    }
    assert.deepEqual(poses.slice(0, 5), ['reel', 'air', 'down', 'getup', poses[4]]);
    assert.ok(!['reel', 'air', 'down', 'getup', 'stun'].includes(poses[4]));
    assert.equal(landed, 1);
    assert.ok(lifted > 0.5 && lifted <= 0.96, `${lifted}`);
    assert.ok(Math.abs(fall - FALL_ANGLE_RAD) < 1e-6);
    assert.equal(f.fall, 0);
    assert.equal(f.lift, 0);
    assert.equal(f.hp, hp0 - dealt, 'every blow costs what it always did');
  });

  it('takes full damage on the ground, and is not thrown on while in the air', () => {
    const world = new RaidWorld(1, seeded());
    const f = world.foes[0];
    world.hit(f.id, 1, { heavy: true, crit: true, dirX: 1 });
    for (let t = 0; t < KNOCKDOWN_SETTLE_SEC + 0.05; t += DT) world.step(DT, []);
    assert.equal(f.pose, 'air');
    const airX = f.x;
    const before = f.hp;
    world.hit(f.id, 10, { heavy: true, dirX: -1 });
    assert.equal(f.hp, before - 10);
    world.step(DT, []);
    assert.ok(f.x >= airX, 'the launch goes on its way');
    for (let t = 0; t < AIRBORNE_SEC; t += DT) world.step(DT, []);
    assert.equal(f.pose, 'down');
    world.hit(f.id, 10, { heavy: true, crit: true, dirX: 1 });
    assert.equal(f.hp, before - 20, 'no less on the ground');
  });

  it('neither drains poise nor floors with the light beats of an ultimate', () => {
    const world = new RaidWorld(1, seeded());
    const f = world.foes[0];
    for (let i = 0; i < 20; i++) {
      world.hit(f.id, 1, { ultimate: true, dirX: 1 });
      world.step(DT, []);
      assert.notEqual(f.pose, 'reel');
    }
    const plain = new RaidWorld(1, seeded());
    const g = plain.foes[0];
    let hits = 0;
    while (g.pose !== 'reel' && hits < 20) {
      plain.hit(g.id, 1, { dirX: 1 });
      plain.step(DT, []);
      hits++;
    }
    assert.equal(hits, 8, 'light blows break its poise on the eighth');
    world.hit(f.id, 1, { ultimate: true, heavy: true, dirX: 1 });
    world.step(DT, []);
    assert.equal(f.pose, 'reel', "the ultimate's heavy blow floors it");
  });

  it('does not walk or strike while stunned, reeling or down', () => {
    const { session, world, id } = windingFoe(2);
    world.hit(id, 1, { heavy: true, crit: true, dirX: 1 });
    const near = at(6);
    for (let t = 0; t < KNOCKDOWN_SETTLE_SEC + AIRBORNE_SEC + LYING_SEC; t += DT) {
      const f = world.foes.find((it) => it.id === id)!;
      session.hear(0, act(near.x, near.y));
      session.step(DT);
      assert.ok(f.pose !== 'walk' && f.pose !== 'wind', f.pose);
      assert.ok(!world.attacks.some((a) => a.by === id), 'no blow');
    }
  });

  it('is not moved, stunned, broken or floored by a blow that cost nothing', () => {
    const { session, world, id } = windingFoe();
    const f = world.foes.find((it) => it.id === id)!;
    const hp = f.hp;
    for (const damage of [0, -5]) for (let i = 0; i < 12; i++) world.hit(id, damage, { ultimate: true, heavy: true, crit: true, dirX: 1 });
    assert.ok(world.attacks.some((a) => a.by === id), 'still winding up');
    assert.ok(!session.takeEvents().some((e) => e.type === 'cancel'));
    assert.equal(f.hp, hp);
    // no answer at all: nothing kept for it, so no push, no stun, no poise lost
    const reactions = (world as unknown as { reactions: { canAct(id: string): boolean; phase(id: string): string } }).reactions;
    assert.equal(reactions.phase(String(id)), 'free');
    assert.ok(reactions.canAct(String(id)));
    // poise is whole: the eighth light blow still breaks it, as if nothing had come before
    let hits = 0;
    while (f.pose !== 'reel' && hits < 20) {
      world.hit(id, 1, { dirX: 1 });
      world.step(DT, []);
      hits++;
    }
    assert.equal(hits, 8);
    // a launch is its own thing, with or without damage
    const other = new RaidWorld(1, seeded());
    const g = other.foes[0];
    other.hit(g.id, 0, { heavy: true, dirX: 1 });
    other.applyCc(g.id, { type: 'launch', sec: 0.5 }, g.x - 50);
    other.step(DT, []);
    assert.equal(g.pose, 'air');
  });

  it('reels away from the blow, from the front and from behind alike', () => {
    for (const dirX of [1, -1]) {
      const world = new RaidWorld(1, seeded());
      const f = world.foes[0];
      world.hit(f.id, 1, { heavy: true, crit: true, dirX });
      world.step(DT, []);
      assert.equal(f.pose, 'reel');
      assert.ok(Math.abs(Math.abs(f.reel ?? 0) - KNOCKDOWN_REEL_LEAN) < 1e-9);
      // signed like the fall it leads to: struck toward +x it leans to -, as the automatic dungeon does
      assert.equal(Math.sign(f.reel ?? 0), -dirX);
      for (let t = 0; t < KNOCKDOWN_SETTLE_SEC + 0.05; t += DT) world.step(DT, []);
      assert.equal(f.pose, 'air');
      assert.equal(f.reel, 0);
      assert.equal(Math.sign(f.fall ?? 0), -dirX, 'falls the way it reeled');
    }
  });

  it('is thrown over by a launch, away from whoever cast it', () => {
    const world = new RaidWorld(1, seeded());
    const f = world.foes[0];
    world.applyCc(f.id, { type: 'launch', sec: 0.5 }, f.x - 50);
    world.step(DT, []);
    assert.equal(f.pose, 'air');
    assert.ok((f.fall ?? 0) < 0, 'falls away to +x: leans that way');
  });
});

describe('forest trail wire', () => {
  const limits = { damage: 1000, heal: 0, classId: 'knight' };
  it('keeps every hit row `[id, damage]` and tells how they landed in a list of its own', () => {
    const sent = JSON.parse(JSON.stringify(encodeRaidAct(act(0, 0, {
      hits: [{ id: 1, damage: 7 }, { id: 2, damage: 9, meta: { heavy: true, crit: true, ultimate: true, multi: true, finisher: true, dirX: 0.6, dirZ: -0.8 } }, { id: 3, damage: 1, meta: { dot: true, dirX: 1, dirZ: 0 } }],
    }))));
    // what an older server reads: every row of two, so it takes all the damage
    assert.deepEqual(sent.h, [[1, 7], [2, 9], [3, 1]]);
    assert.deepEqual(sent.hr.map((r: number[]) => r[0]), [1, 2], 'only blows that have it');
    const { hits } = decodeRaidAct(sent, limits)!;
    assert.deepEqual(hits[0], { id: 1, damage: 7 });
    assert.deepEqual(hits[1], { id: 2, damage: 9, meta: { heavy: true, crit: true, ultimate: true, multi: true, finisher: true, dirX: 0.6, dirZ: -0.8 } });
    assert.deepEqual(hits[2], { id: 3, damage: 1, meta: { dot: true, dirX: 1, dirZ: 0 } });
    // an older game sends no `hr`: the same blows, without how they landed
    delete sent.hr;
    assert.deepEqual(decodeRaidAct(sent, limits)!.hits, [{ id: 1, damage: 7 }, { id: 2, damage: 9 }, { id: 3, damage: 1 }]);
    // a game that sends nothing of it at all
    assert.equal(JSON.parse(JSON.stringify(encodeRaidAct(act(0, 0, { hits: [{ id: 1, damage: 7 }] })))).hr, undefined);
  });

  it('reads only good hit rows, and never gives a bad one another blow’s meta', () => {
    const raw = decodeRaidAct({
      n: 1, p: [0, 0, 1, 0, 0, 100, 0, 0],
      h: [[1, 5], [2, 5, 1, 0, 0], 'x', [3, 5], null, [4, 'a']],
      hr: [[0, 1, 99, -99], [1, 1, 0, 0], [3, 4, 10, 0], [9, 1, 0, 0], [-1, 1, 0, 0], [0.5, 1, 0, 0], [2, 1], null, 'y', [3, 1, NaN, 0]],
    }, limits)!;
    assert.deepEqual(raw.hits.map((h) => h.id), [1, 3], 'rows of anything but two numbers are nothing');
    assert.deepEqual([raw.hits[0].meta!.heavy, raw.hits[0].meta!.dirX, raw.hits[0].meta!.dirZ], [true, 1, -1]);
    assert.deepEqual(raw.hits[1].meta, { ultimate: true, dirX: 1, dirZ: 0 });
    for (const hr of [undefined, null, 5, 'x', [[]], {}]) assert.deepEqual(decodeRaidAct({ n: 1, p: [0, 0, 1, 0, 0, 100, 0, 0], h: [[1, 5]], hr }, limits)!.hits, [{ id: 1, damage: 5 }]);
  });

  it('drops a broken world message instead of throwing', () => {
    const { session } = windingFoe();
    const good = JSON.parse(new RaidTeller().message(session));
    const reader = () => new RaidReader();
    for (const broken of [
      { ...good, w: undefined }, { ...good, w: [1, 0] }, { ...good, w: [1, 0, 0, 0, 0, 0, 0, 0, null] }, { ...good, p: undefined },
    ]) assert.equal(reader().read(broken), null);
    for (const odd of [
      { ...good, v: [null] }, { ...good, v: [[]] }, { ...good, v: ['t', 1] }, { ...good, v: [['t', 1, 2]] }, { ...good, v: [['c', 0]] }, { ...good, v: {} },
      { ...good, v: [['t', 1, 0, 0, 1, 1, 5, 2, 10, 20]] }, { ...good, p: [null, [0, 1], 'x'] }, { ...good, e: [null, [1, 2]] }, { ...good, q: [null, [1]] },
    ]) {
      const state = reader().read(odd);
      assert.ok(state, JSON.stringify(odd.v ?? odd.p));
      assert.ok(state.events.every((e) => e !== null));
    }
    // a seat row of an older server, without `life` and `wait`
    const seat = [0, 100, 400, 1, 0, 0, 100, 0, 3];
    assert.deepEqual(reader().read({ ...good, p: [seat] })!.seats.map((s) => [s.seq, s.life, s.wait]), [[3, 0, 0]]);
  });

  it('tells lift, lean, the new poses and broken wind-ups, in rows an older page still reads', () => {
    const { session, world, id } = windingFoe();
    const reader = new RaidReader();
    const teller = new RaidTeller();
    reader.read(JSON.parse(teller.message(session)));
    world.hit(id, 1, { heavy: true, crit: true, dirX: -1 });
    const events: RaidEvent[] = [];
    let most = 0;
    for (let t = 0; t < KNOCKDOWN_SETTLE_SEC + AIRBORNE_SEC + 0.3; t += 0.1) {
      session.step(0.1);
      const text = JSON.parse(teller.message(session));
      for (const row of text.e ?? []) assert.equal(row.length, 6);
      const state = reader.read(text)!;
      events.push(...state.events);
      const own = world.foes.find((f) => f.id === id)!;
      const told = state.foes.find((f) => f.id === id)!;
      assert.equal(told.pose, own.pose);
      assert.ok(Math.abs((told.lift ?? 0) - (own.lift ?? 0)) <= 0.005 && Math.abs((told.fall ?? 0) - (own.fall ?? 0)) <= 0.005);
      assert.ok(Math.abs((told.reel ?? 0) - (own.reel ?? 0)) <= 0.005, 'and the reel, signed');
      most = Math.max(most, told.fall ?? 0);
    }
    assert.ok(events.some((e) => e.type === 'cancel' && e.by === id));
    assert.ok(Math.abs(most - FALL_ANGLE_RAD) < 0.01, 'struck toward -x, it falls over that way');
  });
});

describe('enemy reactions, the rules', () => {
  it('gives the new flight only the part of a step after the wait ran out', () => {
    const r = new EnemyReactions();
    r.hit('a', false, { heavy: true, crit: true, dirX: 1, dirZ: 0 }, false);
    const before = KNOCKDOWN_SETTLE_SEC - 0.01;
    r.step('a', before);
    assert.equal(r.phase('a'), 'reel');
    // a long frame crossing the end of the wait by 0.04 s
    r.step('a', 0.05);
    assert.equal(r.phase('a'), 'air');
    const expected = Math.sin(Math.PI * ((0.05 - 0.01) / AIRBORNE_SEC)) * AIRBORNE_LIFT;
    assert.ok(Math.abs(r.look('a').lift - expected) < 1e-9, `${r.look('a').lift} vs ${expected}`);
    // a frame that ends exactly on the wait starts the flight on the floor
    const s = new EnemyReactions();
    s.hit('a', false, { heavy: true, crit: true, dirX: 1, dirZ: 0 }, false);
    s.step('a', KNOCKDOWN_SETTLE_SEC);
    assert.equal(s.phase('a'), 'air');
    assert.equal(s.look('a').lift, 0);
  });
});

// ---------- the automatic dungeon ----------

const zone = DUNGEON_ZONES.zone0_meadow;
const enemy = (more: Partial<WorldEnemy> = {}): WorldEnemy => ({
  id: '1', mob: 0, isBoss: false, x: 500, y: 420, hp: 100000, maxHp: 100000, facing: -1, enraged: false, frozen: false, staggered: false, lift: 0, telegraph: null, ...more,
});
const single = (more: Partial<WorldEnemy> = {}) => {
  const world = new DungeonWorld(zone, 1, { stage: 1, bossCountdown: 10, enemies: [enemy(more)] });
  return { world, en: () => world.enemies[0] };
};
const events = (world: DungeonWorld, type: WorldEvent['type']) => world.takeEvents().filter((e) => e.type === type);
const count = (happened: WorldEvent[], type: WorldEvent['type']) => happened.filter((e) => e.type === type).length;

describe('enemy reactions in the automatic dungeon', () => {
  it('pushes away from the attacker with the drag, and a boss a quarter as far', () => {
    const { world, en } = single();
    world.hit('1', 1, false, false, 400);
    world.step(0.1, []);
    assert.ok(Math.abs(en().x - 500 - slide(KNOCKBACK_SPEED.light, 0.1)) < 0.5, `${en().x}`);
    const boss = single({ mob: -1, isBoss: true });
    boss.world.hit('1', 1, true, false, 600);
    boss.world.step(0.1, []);
    assert.ok(Math.abs(500 - boss.en().x - slide(KNOCKBACK_SPEED.heavy * BOSS_KNOCKBACK_MULT, 0.1)) < 0.5, `${boss.en().x}`);
  });

  it('breaks a wind-up with a heavy blow or an ultimate, not with a critical hit', () => {
    const telegraph = { x: 440, y: 420, radius: 60, left: 0.85 };
    const lucky = single({ telegraph });
    lucky.world.hit('1', 1, false, true, 400);
    assert.ok(lucky.en().telegraph);
    assert.equal(events(lucky.world, 'cancel').length, 0);
    for (const [heavy, meta] of [[true, undefined], [false, { ultimate: true }]] as const) {
      const broken = single({ telegraph: { ...telegraph } });
      broken.world.hit('1', 1, heavy, false, 400, meta);
      assert.equal(broken.en().telegraph, null);
      assert.equal(events(broken.world, 'cancel').length, 1);
    }
  });

  it('falls in three parts after the blows settle, and strikes nobody meanwhile', () => {
    const { world, en } = single({ x: 470 });
    const player = [{ x: 420, y: 420 }];
    world.hit('1', 10, true, true, 400);
    for (let t = 0; t < 0.6; t += DT) {
      if (Math.round(t / DT) % 10 === 0) world.hit('1', 10, false, false, 400);
      world.step(DT, player);
      assert.ok((en().reel ?? 0) < 0, 'reels with the blow, toward +x');
      assert.equal(en().lift, 0);
    }
    let lifted = 0;
    let landed = 0;
    let lowest = 0;
    for (let t = 0; t < KNOCKDOWN_SETTLE_SEC + AIRBORNE_SEC + LYING_SEC + GETUP_SEC; t += DT) {
      landed += count(world.step(DT, player), 'landed');
      lifted = Math.max(lifted, en().lift);
      lowest = Math.min(lowest, en().fall ?? 0);
      assert.equal(en().telegraph, null);
    }
    assert.equal(landed, 1);
    assert.ok(lifted > 30 && lifted <= 0.96 * 45, `${lifted}`);
    assert.ok(Math.abs(lowest + FALL_ANGLE_RAD) < 1e-6);
    assert.equal(en().fall, 0);
    assert.equal(en().hp, 100000 - 10 * 4, 'no more and no less than ever');
    // on its feet again: it goes for the player as before
    for (let t = 0; t < 3 && !en().telegraph; t += DT) world.step(DT, player);
    assert.ok(en().telegraph);
  });

  it('is not moved, stunned, broken or floored by a blow that cost nothing, and is never healed by one', () => {
    const telegraph = { x: 440, y: 420, radius: 60, left: 0.85 };
    for (const more of [{}, { mob: -1, isBoss: true }]) {
      const { world, en } = single({ telegraph: { ...telegraph }, ...more });
      for (const damage of [0, -50, NaN]) for (let i = 0; i < 12; i++) world.hit('1', damage, true, true, 400, { ultimate: true });
      assert.equal(en().hp, 100000);
      assert.ok(en().telegraph, 'still winding up');
      assert.equal(events(world, 'cancel').length, 0);
      world.step(DT, []);
      assert.equal(en().x, 500);
      assert.equal(en().reel ?? 0, 0);
      assert.equal(en().lift, 0);
    }
  });

  it('leaves the boss on its feet', () => {
    const { world, en } = single({ mob: -1, isBoss: true });
    let landed = 0;
    for (let t = 0; t < 2; t += DT) {
      world.hit('1', 1, true, true, 400);
      landed += count(world.step(DT, []), 'landed');
      assert.equal(en().lift, 0);
      assert.equal(en().fall ?? 0, 0);
    }
    assert.equal(landed, 0);
  });
});

describe('party wire', () => {
  const state = (enemies: WorldEnemy[], events: PartyWorldState['events'] = []): PartyWorldState => ({
    t: 1, scrollX: 0, stage: 1, bossCountdown: 10, advancing: false, size: 2, speed: 1, enemies, seats: [], events,
  });

  it('tells lean and the new events without changing the rows an older page reads', () => {
    const raw = JSON.parse(encodeWorld(state(
      [enemy({ fall: -1.48, lift: 3.6 }), enemy({ id: '2', reel: 0.22, telegraph: { x: 1, y: 2, radius: 60, left: 0.5 } }), enemy({ id: '3' })],
      [{ type: 'cancel', x: 10, y: 400 }, { type: 'landed', x: 11, y: 401 }],
    )));
    assert.deepEqual(raw.e.map((r: number[]) => r.length), [8, 12, 8]);
    const back = decodeWorld(raw)!;
    assert.deepEqual(back.enemies.map((e) => [e.fall, e.reel, e.lift]), [[-1.48, 0, 4], [0, 0.22, 0], [0, 0, 0]]);
    assert.deepEqual(back.events, [{ type: 'cancel', x: 10, y: 400 }, { type: 'landed', x: 11, y: 401 }]);
    // an older server says nothing of it
    delete raw.f;
    assert.deepEqual(decodeWorld(raw)!.enemies.map((e) => e.fall), [0, 0, 0]);
    // and an unknown event is passed over
    assert.deepEqual(decodeWorld({ ...raw, v: [['?', 1], ['x', 1, 2]] })!.events, [{ type: 'cancel', x: 1, y: 2 }]);
  });

  it('drops a broken message, and the broken rows of a good one, instead of throwing', () => {
    const raw = JSON.parse(encodeWorld({ ...state([enemy(), enemy({ id: '2' })], [{ type: 'cancel', x: 10, y: 400 }]), seats: [
      { seat: 0, x: 100, y: 400, facing: 1, moving: false, hp: 1, state: 'fighting', seq: 3 },
    ] } as PartyWorldState));
    for (const broken of [{ ...raw, w: undefined }, { ...raw, w: [1, 2] }, { ...raw, w: [0, 1, 10, 0, 2, null] }, { ...raw, e: undefined }, { ...raw, p: 'x' }]) {
      assert.equal(decodeWorld(broken), null);
    }
    const odd = decodeWorld({
      ...raw,
      e: [null, [1, 2], raw.e[0], 'x', [...raw.e[1].slice(0, 7), 'a']],
      p: [null, [0, 1], raw.p[0]],
      v: [null, [], ['x'], ['t', 1, 2], ['k', 1], ['h', 0], ['x', 1, 2]],
      f: [null, [1]],
    })!;
    assert.deepEqual(odd.enemies.map((e) => e.id), ['1']);
    assert.deepEqual(odd.seats.map((s) => s.seq), [3]);
    assert.deepEqual(odd.events, [{ type: 'cancel', x: 1, y: 2 }]);
  });

  it('carries how a hit landed in the flags an older server already reads', () => {
    const a: PartyAct = {
      seq: 1, x: 0, y: 400, facing: 1, moving: false, hp: 1, down: false, ccs: [], moves: [], casts: [], attacks: 0, heal: 0, paid: 0,
      hits: [{ id: '4', damage: 9, heavy: true, crit: false, fromX: 3, ultimate: true, dot: true, multi: true, finisher: true }, { id: '5', damage: 2, heavy: false, crit: true, fromX: 3 }],
    };
    const raw = JSON.parse(JSON.stringify(encodeAct(a)));
    assert.deepEqual(raw.h.map((r: number[]) => r.length), [4, 4]);
    assert.equal(raw.h[0][2] & 3, 1, 'heavy, as ever');
    const { hits } = decodeAct(raw, 'knight')!;
    assert.deepEqual(hits, [
      { id: '4', damage: 9, heavy: true, crit: false, fromX: 3, ultimate: true, dot: true, multi: true, finisher: true },
      { id: '5', damage: 2, heavy: false, crit: true, fromX: 3 },
    ]);
  });
});
