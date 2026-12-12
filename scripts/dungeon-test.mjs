import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { applyQuestEvent, createQuestState, DUNGEON_ZONES } from '../packages/shared/dist/index.js';

const now = Date.UTC(2026, 11, 13, 1);
let state = createQuestState(now);
for (const [kills, daily, weekly] of [[0, 0, 0], [2, 1, 2], [0, 1, 2], [14, 1, 15]]) {
  state = applyQuestEvent(state, 'dungeon_clear', kills, now);
  assert.equal(state.progress.dq_dungeon.current, daily);
  assert.equal(state.progress.wq_dungeon.current, weekly);
}

const sim = fileURLToPath(new URL('./potion-sim.mjs', import.meta.url));
function run(...args) {
  const text = execFileSync(process.execPath, [sim, ...args], { encoding: 'utf8' });
  assert.doesNotMatch(text, /NaN|Infinity|undefined/);
  return text;
}
for (const party of ['1', '2', '3', '4']) {
  const { rows } = JSON.parse(run('--json', '--party', party, '--stage', '2'));
  assert.deepEqual(rows.map(r => r.zone).sort(), Object.keys(DUNGEON_ZONES).sort());
  for (const row of rows) {
    for (const key of ['cycleSec', 'income', 'lootIncome', 'dmgPerCycle']) {
      assert.ok(Number.isFinite(row[key]) && row[key] > 0, row.zone + ' ' + key);
    }
    assert.ok(row.income > row.lootIncome);
  }
}
for (const flag of ['--solve', '--flat']) assert.match(run(flag), /zone0_meadow/);
console.log('PASS dungeon quests and economy (all zones, 1–4 players, flat and solve)');
