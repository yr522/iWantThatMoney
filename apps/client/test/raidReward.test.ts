import assert from 'node:assert/strict';
import test from 'node:test';
import { BAG_MAX_SLOTS, DAYLIGHT_BLESSING_DURATION_SEC, getKstDateKey, RAID_KILLS, RAID_REWARD, RAID_STAGES, createStarterProfile, payRaidReward, type AvatarAppearance, type CharacterProfile } from '@moratorium/shared';

const NOW = Date.parse('2027-01-02T03:00:00Z');
const WEEK = 7 * 24 * 3600 * 1000;

const hero = (): CharacterProfile => createStarterProfile({ id: 'c1', nickname: '테스터', bio: '', classId: 'knight', appearance: {} as AvatarAppearance });

test('a run pays once, however often its result arrives', () => {
  const first = payRaidReward(hero(), 'run-a', 1, 300, NOW)!;
  assert.ok(first.reward.exp > 0 && first.reward.gold > 0);
  assert.equal(first.reward.kills, RAID_KILLS);
  assert.equal(RAID_KILLS, RAID_STAGES.reduce((n, s) => n + s.spawns.length, 0));
  assert.equal(payRaidReward(first.profile, 'run-a', 1, 300, NOW), null);
  assert.ok(payRaidReward(first.profile, 'run-b', 1, 300, NOW));
});

test('the weekly part comes once a week', () => {
  const first = payRaidReward(hero(), 'run-a', 2, 300, NOW)!;
  assert.equal(first.reward.weekly, true);
  assert.ok(first.reward.items.some((i) => i.rarity === RAID_REWARD.gearRarity));
  const second = payRaidReward(first.profile, 'run-b', 2, 300, NOW + 60_000)!;
  assert.equal(second.reward.weekly, false);
  assert.equal(payRaidReward(second.profile, 'run-c', 2, 300, NOW + WEEK)!.reward.weekly, true);
});

test('the daylight blessing counts for as much of the run as was left of it', () => {
  const exp = (left: number) => payRaidReward(
    { ...hero(), daylightBlessingSecUsed: DAYLIGHT_BLESSING_DURATION_SEC - left, daylightBlessingDate: getKstDateKey() }, 'run-a', 1, 300, NOW,
  )!.reward.exp;
  const [none, tenth, all] = [exp(0), exp(30), exp(300)];
  assert.ok(all > none * 1.2);
  assert.ok(Math.abs(tenth - none - (all - none) / 10) < RAID_KILLS, `${none} ${tenth} ${all}`);
});

test('what the result shows is what the character got', () => {
  for (let i = 0; i < 40; i++) {
    const before = hero();
    const { profile, reward } = payRaidReward(before, `run-${i}`, 4, 300, NOW)!;
    assert.equal(profile.gold - before.gold, reward.gold);
    assert.equal(profile.starShards - before.starShards, reward.shards);
    assert.equal((profile.enhanceStones ?? 0) - (before.enhanceStones ?? 0), reward.stones);
    assert.equal(profile.inventory!.length - before.inventory!.length, reward.items.length - reward.dismantled);
  }
});

test('a full bag turns gear into gold and stones', () => {
  const full = hero();
  const sample = payRaidReward(full, 'x', 1, 300, NOW)!.reward.items[0];
  full.inventory = Array.from({ length: BAG_MAX_SLOTS }, (_, i) => ({ ...sample, id: `f${i}` }));
  const { profile, reward } = payRaidReward(full, 'run-a', 1, 300, NOW)!;
  assert.equal(profile.inventory!.length, BAG_MAX_SLOTS);
  assert.equal(reward.dismantled, reward.items.length);
  assert.equal(profile.gold - full.gold, reward.gold);
});
