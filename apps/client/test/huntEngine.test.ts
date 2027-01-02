import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addAutoKill, addPaidMark, adjustPotionStock, applyHuntGain, createEmptyGear, decodeAutoKillSummary, getSkillBar, DungeonWorld, DUNGEON_ZONES, encodeAutoKillSummary,
  HUNT_PAID_MARKS_MAX, KILL_SUMMARIES_MAX, KILLS_PER_BOSS, killSummariesCount, MAX_HUNT_DURATION_MS, MAX_HUNT_DURATION_SEC, paidUpTo, REVIVE_SEC, trimKillSummariesBy, trimKillSummary,
  WIPE_KILLS_TO_BOSS,
  type AutoKillSummary, type CharacterProfile, type OwedKill, type StarterClassId,
} from '@moratorium/shared';

// The engine needs no page, but its sounds look for the browser's storage once.
Object.assign(globalThis, { window: globalThis, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, removeEventListener() {} });
const { HuntEngine } = await import('../src/hunt/huntEngine.ts');

const hero = (classId: StarterClassId, level: number, more: Partial<CharacterProfile> = {}) =>
  ({
    id: 'me', nickname: '나', title: '', classId, level, exp: 0, maxExp: 100, gold: 0, residualLight: 0, starShards: 0, honorPoints: 0, enhanceStones: 0,
    inventory: [], equippedGear: createEmptyGear(), potionStock: {}, potionSchemaVersion: 1, appearance: {}, ...more,
  }) as unknown as CharacterProfile;

function start(profile: CharacterProfile, zone: keyof typeof DUNGEON_ZONES = 'zone0_meadow', party = false) {
  const state = { profile, sent: [] as any[], lost: 0, limits: 0, now: 0 };
  const engine = new HuntEngine(
    zone,
    {
      profile: () => state.profile,
      gain: (gain) => {
        const result = applyHuntGain(state.profile, gain);
        state.profile = result.profile;
        return result;
      },
      usePotion: (id) => (state.profile = adjustPotionStock(state.profile, id, -1)),
      buyPotions: (id, qty, cost) => (state.profile = { ...adjustPotionStock(state.profile, id, qty), gold: state.profile.gold - cost }),
      send: (message) => (state.sent.push(message), true),
      onPartyLost: () => state.lost++,
      onTimeLimit: () => state.limits++,
    },
    party ? { seat: 0, members: [{ id: 'b', seat: 1, nickname: '친구', classId: 'knight', appearance: {} as any, art: {} }] } : undefined,
  );
  const run = (sec: number, stepMs = 50) => {
    engine.advance(state.now);
    for (const end = state.now + sec * 1000; state.now < end; ) engine.advance((state.now += stepMs));
  };
  return { engine, state, run };
}

describe('hunt engine', () => {
  it('fights and pays without anyone watching', () => {
    const { engine, state, run } = start(hero('knight', 10));
    run(300);
    assert.ok(engine.totals.kills > 10, String(engine.totals.kills));
    assert.ok(state.profile.gold > 0 && state.profile.residualLight === engine.totals.light);
    assert.equal(state.profile.gold, Math.floor(engine.totals.gold));
    assert.equal(Math.round(engine.activeSec), 300);
  });

  it('comes to about the same however often it is called', () => {
    const kills = [16, 50, 250].map((ms) => {
      const { engine, run } = start(hero('mage', 12));
      run(600, ms);
      return engine.totals.kills;
    });
    assert.ok(Math.max(...kills) - Math.min(...kills) <= Math.max(...kills) * 0.12, kills.join());
  });

  it('gets up again after 30 seconds, alone too, and goes on where it was', () => {
    const { engine, run } = start(hero('mage', 1), 'zone5_iris');
    while (engine.reviveIn === null) run(0.5);
    const { bossCountdown, enemies } = (engine as any).world as DungeonWorld;
    assert.equal(enemies.length, 0, 'the enemies left');
    run(REVIVE_SEC - 1);
    assert.ok(engine.reviveIn! > 0 && engine.hp === 0);
    run(1);
    assert.deepEqual([engine.reviveIn, engine.hp], [null, engine.maxHp]);
    assert.equal((engine as any).world.bossCountdown, bossCountdown);
    run(6);
    assert.ok((engine as any).world.enemies.length > 0, 'and new ones come');
  });

  it('turns AUTO on when the player leaves, whatever was open', () => {
    const { engine, run } = start(hero('knight', 10));
    engine.setAutoHunt(false);
    engine.setInputLocked(true);
    run(60);
    assert.equal(engine.totals.kills, 0);
    engine.leaveAlone();
    run(120);
    assert.ok(engine.autoHunt && engine.totals.kills > 0);
  });

  it('waits while the server is out of reach', () => {
    const { engine, run } = start(hero('knight', 10));
    run(10);
    engine.offline = true;
    run(60);
    assert.equal(Math.round(engine.activeSec), 10);
    engine.offline = false;
    run(10);
    assert.equal(Math.round(engine.activeSec), 20);
  });

  it('is paid what the party still owed after it fell apart', () => {
    const { engine } = start(hero('knight', 10), 'zone0_meadow', true);
    engine.setMembers(0, []);
    engine.receiveKills([{ n: 1, t: 0, x: 500, y: 430, isBoss: false, size: 2, rewardScale: 1 }]);
    assert.equal(engine.totals.kills, 1);
  });

  it('does not count time without news from the party, and nothing can be done meanwhile', async () => {
    const { engine, state, run } = start(hero('knight', 10, { potionStock: { hp_minor: 5 } }), 'zone0_meadow', true);
    run(20);
    assert.ok(engine.activeSec < 2, String(engine.activeSec));
    assert.ok((state.profile.daylightBlessingSecUsed ?? 0) < 2);
    engine.hp = 10;
    engine.triggerPotion('hp');
    assert.equal(engine.hp, 10);
  });

  it('takes no potion while a hunt alone waits for the server', () => {
    const { engine, state, run } = start(hero('knight', 10, { potionStock: { hp_minor: 5 } }));
    run(1);
    engine.offline = true;
    engine.hp = 10;
    engine.triggerPotion('hp');
    assert.deepEqual([engine.hp, state.profile.potionStock!.hp_minor], [10, 5]);
    engine.offline = false;
    engine.triggerPotion('hp');
    assert.ok(engine.hp > 10);
  });

  it('starts afresh after a hunt that ended while down', () => {
    const { engine, state, run } = start(hero('mage', 1), 'zone5_iris');
    while (engine.reviveIn === null) run(0.5);
    engine.stop();
    const next = start(state.profile, 'zone5_iris').engine;
    assert.deepEqual([next.reviveIn, next.hp, next.snapshot().stage ?? 1], [null, next.maxHp, 1]);
  });

  it('follows a level gained in the middle of the hunt', () => {
    const { engine, state, run } = start(hero('knight', 10));
    run(1);
    const before = engine.maxHp;
    state.profile = { ...state.profile, level: 15 };
    run(1);
    assert.ok(engine.maxHp > before);
  });

  it('gets up in time also while a question is open', () => {
    const { engine, run } = start(hero('mage', 1), 'zone5_iris');
    while (engine.reviveIn === null) run(0.5);
    engine.setInputLocked(true);
    run(REVIVE_SEC + 0.1);
    assert.equal(engine.reviveIn, null);
  });

  it('notes the blessing used up to the end', () => {
    const { engine, state, run } = start(hero('knight', 10));
    engine.setAutoHunt(false);
    run(7);
    engine.stop();
    assert.ok(Math.abs(state.profile.daylightBlessingSecUsed! - 7) < 0.2, String(state.profile.daylightBlessingSecUsed));
  });

  it('earns nothing any more once stopped', () => {
    const { engine, state, run } = start(hero('knight', 10));
    run(60);
    engine.stop();
    const { profile } = state;
    run(60);
    assert.equal(state.profile, profile);
  });

  it('is paid once for each kill of the party, also when told twice or after leaving', () => {
    const { engine, state } = start(hero('knight', 10), 'zone0_meadow', true);
    const kill = (n: number): OwedKill => ({ n, t: 0, x: 500, y: 430, isBoss: false, size: 2, rewardScale: 1 });
    engine.receiveKills([kill(1), kill(2)]);
    engine.receiveKills([kill(1), kill(2), kill(3)]);
    engine.stop();
    assert.equal(engine.totals.kills, 3);
    engine.receiveKills([kill(3), kill(4)]);
    assert.equal(engine.totals.kills, 4, 'what the server still owed when the hunt ended');
    assert.ok(state.profile.exp > 0 || state.profile.level > 10);
  });
});

describe('12-hour limit', () => {
  it('stops at the time the server gave, sleep included, and says so once', () => {
    const { engine, state, run } = start(hero('knight', 10));
    engine.setClock({ huntId: 'run', startedAt: 0, remainingMs: 70_000 });
    run(60);
    assert.equal(state.limits, 0);
    const kills = engine.totals.kills;
    assert.ok(kills > 0);
    // The computer slept: not fought, but the time still passed.
    engine.advance((state.now += 20_000));
    assert.equal(state.limits, 1);
    run(60);
    assert.deepEqual([state.limits, engine.totals.kills], [1, kills], 'nothing more is earned');
  });

  it('has the full 12 hours without a word from the server', () => {
    const { engine } = start(hero('knight', 10));
    assert.equal(engine.remainingSec, MAX_HUNT_DURATION_SEC);
  });
});

describe('kills made while away', () => {
  const summary = (huntId: string, fromN: number, mobs: number, bosses = 0): AutoKillSummary => ({
    huntId, zoneId: 'zone0_meadow', fromN, toN: fromN + mobs + bosses - 1,
    buckets: [{ isBoss: false, size: 2, rewardScale: 1, count: mobs }, ...(bosses ? [{ isBoss: true, size: 2 as const, rewardScale: 1, count: bosses }] : [])],
  });

  it('pays each kill with its own loot roll, in one go, and only once', () => {
    const { engine, state } = start(hero('knight', 10, { autoDismantleBelowRare: true }));
    engine.setClock({ huntId: 'run', startedAt: 0, remainingMs: 1e7 });
    assert.equal(engine.applyKillSummary(summary('run', 1, 400, 40)), 440);
    assert.deepEqual([engine.totals.kills, engine.totals.bossKills], [440, 40]);
    assert.ok(state.profile.gold > 0 && state.profile.exp + state.profile.level > 10);
    assert.ok(state.profile.inventory!.every((i) => i.rarity !== 'common' && i.rarity !== 'uncommon'), 'auto-dismantle as in the fight');
    assert.ok(engine.totals.stones > 0, 'loot was rolled');
    assert.equal(engine.paidKillN, 440);
    engine.applyKillSummary(summary('run', 1, 400, 40));
    assert.equal(engine.totals.kills, 440, 'told again: nothing more');
    engine.applyKillSummary(summary('run', 401, 50));
    assert.equal(engine.totals.kills, 450, 'only what was not paid yet');
  });

  it('skips kills the party already told of, which are paid when shown', () => {
    const { engine } = start(hero('knight', 10), 'zone0_meadow', true);
    engine.setClock({ huntId: 'run', startedAt: 0, remainingMs: 1e7 });
    const kill = (n: number): OwedKill => ({ n, t: 0, x: 500, y: 430, isBoss: false, size: 2, rewardScale: 1 });
    engine.receiveKills([kill(1), kill(2)]);
    engine.applyKillSummary(summary('run', 1, 5));
    assert.equal(engine.totals.kills, 3);
    engine.stop();
    assert.equal(engine.totals.kills, 5, 'each kill once');
  });

  it('pays a summary of another run in full', () => {
    const { engine } = start(hero('knight', 10));
    engine.setClock({ huntId: 'now', startedAt: 0, remainingMs: 1e7 });
    engine.applyKillSummary(summary('before', 3, 7));
    assert.equal(engine.totals.kills, 7);
  });

  it('cuts off exactly what was paid', () => {
    const s = summary('run', 1, 4, 1);
    assert.deepEqual(trimKillSummary(s, 2), { huntId: 'run', zoneId: 'zone0_meadow', fromN: 3, toN: 5, buckets: [{ isBoss: false, size: 2, rewardScale: 1, count: 2 }, { isBoss: true, size: 2, rewardScale: 1, count: 1 }] });
    assert.equal(trimKillSummary(s, 5), undefined);
    assert.deepEqual(decodeAutoKillSummary(encodeAutoKillSummary(s)), s);
    assert.equal(decodeAutoKillSummary({ ...encodeAutoKillSummary(s), t: 9 }), null, 'counts must add up');
    assert.equal(decodeAutoKillSummary({ ...encodeAutoKillSummary(s), z: 'nowhere' }), null, 'a zone that exists');
  });

  it('syncs cumulative activeSec from server clock on resume and reconnect without ticking backwards', () => {
    const { engine } = start(hero('knight', 10));
    engine.setClock({ huntId: 'resumed', startedAt: 0, remainingMs: MAX_HUNT_DURATION_MS - 125_000 });
    assert.equal(Math.floor(engine.activeSec), 125);
    assert.equal(engine.snapshot().elapsedSec, 125);

    engine.activeSec = 140;
    engine.setClock({ huntId: 'resumed', startedAt: 0, remainingMs: MAX_HUNT_DURATION_MS - 130_000 });
    assert.equal(engine.activeSec, 140, 'same hunt never ticks backwards');

    engine.setClock({ huntId: 'resumed', startedAt: 0, remainingMs: MAX_HUNT_DURATION_MS - 200_000 });
    assert.equal(Math.floor(engine.activeSec), 200, 'reconnect advances past offline gap');
  });

  it('keeps a gap apart and every hunt on its own until a mark pays it', () => {
    const kill = { isBoss: false, size: 2 as const, rewardScale: 1 };
    const list: AutoKillSummary[] = [];
    for (const n of [1, 2, 3, 6, 7]) addAutoKill(list, 'run', 'zone0_meadow', n, kill);
    addAutoKill(list, 'next', 'zone1_forest', 1, kill);
    assert.deepEqual(list.map((s) => [s.huntId, s.fromN, s.toN]), [['run', 1, 3], ['run', 6, 7], ['next', 1, 1]]);
    assert.equal(killSummariesCount(list), 6);
    const left = trimKillSummariesBy(list, [{ huntId: 'run', n: 6 }]);
    assert.deepEqual(left.map((s) => [s.huntId, s.fromN, s.toN]), [['run', 7, 7], ['next', 1, 1]], 'other hunts stay');
    assert.equal(list.length, 3, 'never changes what it was given');
    for (let n = 10; n < 10 + KILL_SUMMARIES_MAX * 2; n += 2) addAutoKill(list, 'run', 'zone0_meadow', n, kill);
    assert.equal(list.length, KILL_SUMMARIES_MAX, 'bounded');
  });

  it('marks paid kills per hunt, newest last and bounded', () => {
    let marks = addPaidMark(undefined, 'a', 3);
    marks = addPaidMark(marks, 'b', 1);
    marks = addPaidMark(marks, 'a', 2);
    assert.deepEqual(marks, [{ huntId: 'a', n: 3 }, { huntId: 'b', n: 1 }], 'never goes back');
    marks = addPaidMark(marks, 'a', 5);
    assert.deepEqual(marks.map((m) => m.huntId), ['b', 'a']);
    assert.deepEqual([paidUpTo(marks, 'a'), paidUpTo(marks, 'c'), paidUpTo({ huntId: 'a', n: 9 } as never, 'a')], [5, 0, 0]);
    for (let i = 0; i < HUNT_PAID_MARKS_MAX + 3; i++) marks = addPaidMark(marks, `h${i}`, 1);
    assert.equal(marks.length, HUNT_PAID_MARKS_MAX);
  });
});

describe('party connection', () => {
  // No news ever arrives here, so the party's silence grows the whole time.
  it('never gives up the party while the connection is lost, only after silence while connected', () => {
    const { engine, state, run } = start(hero('knight', 10), 'zone0_meadow', true);
    engine.connected = false;
    engine.offline = true;
    run(120);
    assert.equal(state.lost, 0, 'the server fights on and keeps the place');
    engine.connected = true;
    engine.offline = false;
    run(30);
    assert.equal(state.lost, 0, 'just back: the silence before does not count');
    run(30);
    assert.equal(state.lost, 1);
  });

  it('goes on with a fall the server counted, and gets up when its time is up', () => {
    const { engine, run } = start(hero('knight', 10), 'zone0_meadow', true);
    engine.syncSelf({ hp: 0, reviveInMs: 10_000 });
    assert.equal(engine.reviveIn, 10);
    run(9);
    assert.ok(engine.reviveIn !== null && engine.reviveIn < 1.5);
    run(1.5);
    assert.equal(engine.reviveIn, null);
    engine.syncSelf({ hp: 0.5, reviveInMs: 0 });
    assert.ok(engine.reviveIn === null && Math.abs(engine.hp - engine.maxHp / 2) <= 1);
  });
});

describe('hunt rewards', () => {
  it('takes apart what does not fit in the bag', () => {
    const item = (id: number) => ({ id: String(id), slot: 'weapon', rarity: 'common', level: 1, name: 'x', enhanceLevel: 0 }) as any;
    const full = hero('knight', 5, { inventory: Array.from({ length: 55 }, (_, i) => item(i)) });
    const gain = { exp: 0, gold: 5, light: 0, shards: 0, stones: 0, items: [item(100), item(101)], kills: 1, bossKills: 0, blessingSec: 2 };
    const { profile, dismantled } = applyHuntGain(full, gain);
    assert.equal(profile.inventory!.length, 56);
    assert.equal(profile.gold, 5 + dismantled.gold);
    assert.ok(dismantled.gold + dismantled.stones > 0);
    assert.equal(full.inventory!.length, 55, 'the old state stays as it was');
  });
});

describe('everyone down', () => {
  it('keeps the way to the boss, but a boss has to be earned again', () => {
    const world = new DungeonWorld(DUNGEON_ZONES.zone0_meadow, 1);
    const fighter = [{ x: 440, y: 430 }];
    const clear = () => {
      while (!world.enemies.length) world.step(0.05, fighter as any);
      for (const e of [...world.enemies]) world.hit(e.id, 1e9, false, false, 0);
    };
    clear();
    const left = world.bossCountdown;
    assert.ok(left < KILLS_PER_BOSS && left > 0);
    world.retreat();
    assert.equal(world.bossCountdown, left);
    while (world.bossCountdown > 0) clear();
    while (!world.enemies.length) world.step(0.05, fighter as any);
    assert.ok(world.enemies[0].isBoss);
    world.retreat();
    assert.deepEqual([world.bossCountdown, world.stage, world.enemies.length], [WIPE_KILLS_TO_BOSS, 1, 0]);
  });
});

describe('ultimates that land later', () => {
  type Seen = { id: string; heavy: boolean; meta?: Record<string, unknown> };
  /** A hunt alone with only these enemies in front of the player, and every hit they take written down. */
  function planted(classId: StarterClassId, ahead: number[]) {
    const { engine } = start(hero(classId, 10));
    engine.setAutoHunt(false);
    engine.advance(0);
    const e = engine as any;
    const enemies = ahead.map((dx) => ({
      id: '0', mob: 0, isBoss: false, x: e.x + dx * e.facing, y: e.y, hp: 1e9, maxHp: 1e9, facing: -e.facing, enraged: false, frozen: false, staggered: false, lift: 0, telegraph: null,
    }));
    const world = new DungeonWorld(DUNGEON_ZONES.zone0_meadow, 1, { stage: 1, bossCountdown: 10, enemies });
    e.world = world;
    const seen: Seen[] = [];
    const hit = world.hit.bind(world);
    world.hit = (id, damage, heavy, crit, fromX, meta) => {
      seen.push({ id, heavy, meta: meta as Record<string, unknown> | undefined });
      hit(id, damage, heavy, crit, fromX, meta);
    };
    const cast = (pick: (s: ReturnType<typeof getSkillBar>[number]) => boolean) => {
      const slot = getSkillBar(classId).findIndex((s) => !!s && pick(s));
      assert.ok(slot >= 0);
      engine.triggerSkill(slot);
      // nothing else is swung or cast after it, by hand or by AUTO: every later hit is the ultimate's
      e.triggerSkill = () => {};
      e.triggerBasicAttack = () => {};
      // the companion's own shots are no part of the ultimate
      e.updateCompanion = () => {};
      return seen.length;
    };
    const run = (ms: number) => {
      for (let t = 20; t <= ms; t += 20) engine.advance(t);
    };
    return { seen, cast, run };
  }

  it('keeps Sunrise an ultimate to its end: five light beats that neither drain poise nor break a boss, then the heavy blow that does', () => {
    const { seen, cast, run } = planted('knight', [30]);
    const atOnce = cast((s) => s.id === 'knight_sunrise');
    assert.equal(atOnce, 0, 'every blow of Sunrise lands later');
    run(4200);
    const first = seen[0]?.id;
    const ult = seen.filter((s) => s.id === first && s.meta?.ultimate);
    assert.deepEqual(ult.map((s) => s.heavy), [false, false, false, false, false, true], JSON.stringify(seen));

    // the same blows, on a boss winding up and on an ordinary enemy
    const zone = DUNGEON_ZONES.zone0_meadow;
    const foe = (more: object) => ({ id: '0', mob: 0, isBoss: false, x: 500, y: 420, hp: 1e9, maxHp: 1e9, facing: -1, enraged: false, frozen: false, staggered: false, lift: 0, telegraph: null, ...more }) as any;
    const replay = (w: DungeonWorld, blows: Seen[]) => {
      for (const b of blows) w.hit(w.enemies[0].id, 1, b.heavy, false, 400, b.meta as any);
    };
    const boss = new DungeonWorld(zone, 1, { stage: 1, bossCountdown: 10, enemies: [foe({ mob: -1, isBoss: true, telegraph: { x: 440, y: 420, radius: 60, left: 5 } })] });
    replay(boss, ult.slice(0, 5));
    assert.ok(boss.enemies[0].telegraph, 'the rising beats do not break the boss');
    replay(boss, ult.slice(5));
    assert.equal(boss.enemies[0].telegraph, null, 'the heavy blow does');
    assert.ok(boss.takeEvents().some((ev) => ev.type === 'cancel'));

    const mob = new DungeonWorld(zone, 1, { stage: 1, bossCountdown: 10, enemies: [foe({})] });
    const id = mob.enemies[0].id;
    const reactions = (mob as any).reactions;
    replay(mob, ult.slice(0, 5));
    mob.step(0.02, []);
    assert.notEqual(reactions.phase(id), 'reel', 'no fall from the setup beats');
    replay(mob, ult.slice(5));
    mob.step(0.02, []);
    assert.equal(reactions.phase(id), 'reel', 'the heavy blow floors it');
  });

  for (const classId of ['mage', 'archer', 'healer'] as const) {
    it(`${classId}: what the ultimate lands later is still told as the ultimate`, () => {
      const { seen, cast, run } = planted(classId, [40, 120, 220, 320]);
      const atOnce = cast((s) => s.slotType === 'ultimate');
      run(3000);
      const later = seen.slice(atOnce);
      assert.ok(later.length > 0, `${classId}: the ultimate lands something later`);
      assert.ok(later.every((s) => s.meta?.ultimate), `${classId}: ${JSON.stringify(later.map((s) => s.meta?.ultimate))}`);
    });
  }
});
