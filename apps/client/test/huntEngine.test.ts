import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  adjustPotionStock, applyHuntGain, createEmptyGear, DungeonWorld, DUNGEON_ZONES, KILLS_PER_BOSS, REVIVE_SEC, WIPE_KILLS_TO_BOSS,
  type CharacterProfile, type OwedKill, type StarterClassId,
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
  const state = { profile, sent: [] as any[], lost: 0, now: 0 };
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
