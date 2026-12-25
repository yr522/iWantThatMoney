import assert from 'node:assert/strict';
import { it } from 'node:test';
import { SaveQueue, timeAwaySince, type SaveStatus, type Unsaved } from '../src/network/saveQueue.ts';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Timers are coarse on some systems, so wait for the outcome instead of a fixed time. */
async function until(ok: () => boolean) {
  for (let i = 0; i < 200 && !ok(); i++) await wait(5);
  assert.ok(ok(), ok.toString());
}
const offline = new Error('offline');
const invalid = new Error('invalid');

/** A server with the real rules: same saveId is a repeat, otherwise the version must match. */
function setup(restored?: Unsaved<number>, at = 1) {
  const server = { version: at, lastSaveId: '', value: 0, applied: [] as number[], fail: 'no' as 'no' | 'before' | 'after', sends: 0 };
  const log = { status: [] as SaveStatus[], stored: null as Unsaved<number> | null };
  const queue = new SaveQueue<number>({
    version: restored?.version ?? at,
    restored,
    delayMs: 5,
    retryMs: [5],
    isTransient: (e) => e === offline,
    isRejected: (e) => e === invalid,
    persist: (u) => (log.stored = u && structuredClone(u)),
    onStatus: (s) => log.status.push(s),
    async send({ saveId, version, data }) {
      server.sends++;
      await wait(1);
      if (server.fail === 'before') throw offline;
      if (data < 0) throw invalid;
      if (saveId !== server.lastSaveId) {
        if (version !== server.version) throw new Error('conflict');
        Object.assign(server, { version: version + 1, lastSaveId: saveId, value: data });
        server.applied.push(data);
      }
      if (server.fail === 'after') throw offline;
      return server.version;
    },
  });
  return { server, queue, log };
}

it('combines quick changes and ends with the newest', async () => {
  const { server, queue, log } = setup();
  for (let i = 1; i <= 50; i++) queue.schedule(i);
  await until(() => server.applied.length > 0);
  assert.deepEqual(server.applied, [50]);
  for (let i = 51; i <= 60; i++) { queue.schedule(i); await wait(15); }
  await queue.flush();
  assert.equal(server.value, 60);
  assert.ok(server.applied.length > 2, 'steady changes must not postpone saving forever');
  assert.equal(log.stored, null);
});

it('repeats a save with a lost answer without applying it twice', async () => {
  const { server, queue, log } = setup();
  server.fail = 'after';
  queue.schedule(1);
  await until(() => log.status.includes('waiting'));
  queue.schedule(2);
  assert.ok(log.stored?.sending && log.stored.latest === 2);
  server.fail = 'no';
  await until(() => log.status.at(-1) === 'saved' && !log.stored);
  assert.deepEqual(server.applied, [1, 2]);
});

it('continues after a refresh from what was stored on the device', async () => {
  for (const fail of ['before', 'after'] as const) {
    const first = setup();
    first.server.fail = fail;
    first.queue.schedule(1);
    await until(() => first.log.status.includes('waiting'));
    first.queue.schedule(2);
    const stored = structuredClone(first.log.stored!);
    first.queue.stop(new Error('closed'));
    const second = setup(stored);
    Object.assign(second.server, { version: first.server.version, lastSaveId: first.server.lastSaveId, value: first.server.value });
    await second.queue.flush();
    assert.equal(second.server.value, 2);
    assert.equal(second.server.version, 3);
  }
});

it('stops on a conflict and keeps the unsent progress', async () => {
  const { server, queue, log } = setup();
  server.version = 9;
  queue.schedule(7);
  await assert.rejects(queue.flush(), /conflict/);
  assert.equal(log.status.at(-1), 'stopped');
  assert.equal(log.stored?.sending?.data, 7);
  const { sends } = server;
  queue.schedule(8);
  await wait(20);
  assert.equal(server.sends, sends);
});

it('a refused state does not block the next one', async () => {
  const { server, queue, log } = setup();
  queue.schedule(-1);
  await until(() => log.status.at(-1) === 'rejected');
  assert.equal(log.stored?.latest, -1);
  let ran = false;
  await assert.rejects(queue.exclusive(async () => { ran = true; return { version: 1, result: 0 }; }), /invalid/);
  assert.equal(ran, false, 'items must not move while progress is missing on the server');
  queue.schedule(3);
  const flushed = queue.flush();
  assert.deepEqual([log.stored?.sending?.data, log.stored?.latest], [3, undefined], 'refused progress is never replayed after newer progress');
  await flushed;
  await until(() => log.status.at(-1) === 'saved');
  assert.deepEqual(server.applied, [3]);
});

it('an exclusive action runs on saved progress, survives lost answers and drops outdated changes', async () => {
  const { server, queue } = setup();
  queue.schedule(5);
  let tries = 0;
  const result = await queue.exclusive(async (version) => {
    tries++;
    if (tries === 1) {
      assert.equal(server.value, 5);
      assert.equal(version, server.version);
      server.version++;
      server.value = 50;
      queue.schedule(6);
      throw offline;
    }
    await wait(15);
    return { version: server.version, result: 'done' };
  });
  assert.deepEqual([result, tries], ['done', 2]);
  await wait(20);
  assert.equal(server.value, 50, 'a change made from the old character must not be saved');
  queue.schedule(51);
  await queue.flush();
  assert.equal(server.value, 51);
});

it('an exclusive action needs a connection first, and a refusal keeps saving', async () => {
  const { server, queue } = setup();
  server.fail = 'before';
  queue.schedule(1);
  let ran = false;
  await assert.rejects(queue.exclusive(async () => { ran = true; return { version: 1, result: 0 }; }), /offline/);
  assert.equal(ran, false);
  server.fail = 'no';
  await assert.rejects(queue.exclusive(async () => { queue.schedule(2); throw new Error('no gold'); }), /no gold/);
  await until(() => server.value === 2);
});

it('stays stopped when an exclusive action answers after another tab took over', async () => {
  const { queue, log } = setup();
  const action = queue.exclusive(async (version) => {
    queue.stop(new Error('replaced'));
    return { version: version + 1, result: 'late' };
  });
  await assert.rejects(action, /replaced/);
  assert.deepEqual(log.status, ['stopped']);
});

it('rejects a second concurrent exclusive action even while flush is still running', async () => {
  const { server, queue } = setup();
  queue.schedule(1);
  let secondRan = false;
  const first = queue.exclusive(async (version) => {
    await wait(15);
    server.version = version + 1;
    return { version: version + 1, result: 'first' };
  });
  const second = queue.exclusive(async (version) => {
    secondRan = true;
    return { version: version + 1, result: 'second' };
  });
  await assert.rejects(second, /busy/);
  assert.equal(await first, 'first');
  assert.equal(secondRan, false);
});

it('saves at its pace during a hunt, not after every change', async () => {
  const { server, queue } = setup();
  queue.setPace(60);
  let value = 0;
  const hunting = setInterval(() => queue.schedule(++value), 5);
  await wait(400);
  clearInterval(hunting);
  assert.ok(server.sends >= 2 && server.sends <= 7, String(server.sends));
  await queue.flush();
  assert.equal(server.value, value, 'the last change is not lost');
});

it('runs a save whose time has come even if the browser holds back its timer', async () => {
  const { server, queue } = setup();
  queue.setPace(40);
  queue.schedule(1);
  queue.saveIfDue();
  assert.equal(server.sends, 0, 'not yet');
  for (const end = Date.now() + 45; Date.now() < end; ); // no timer can run meanwhile
  queue.saveIfDue();
  assert.equal(server.sends, 1);
  queue.saveIfDue();
  await until(() => server.applied.length > 0);
  await wait(60);
  assert.deepEqual(server.applied, [1]);
});

it('time away is counted once when the last visit could not be saved', async () => {
  const HOUR = 3_600_000;
  const now = 10 * HOUR;
  // The server last heard from the character 3 h ago; the unsaved progress of 6 minutes ago already includes those hours.
  assert.equal(timeAwaySince(3 * 3600, now - HOUR / 10, now), 360);
  assert.equal(timeAwaySince(3 * 3600, undefined, now), 3 * 3600, 'notes of older versions');
  assert.equal(timeAwaySince(60, now - HOUR, now), 60, 'saved after the note was written');
  assert.equal(timeAwaySince(60, now + HOUR, now), 0, 'the clock was set back');

  // Another failed try to send it must not make old progress look new.
  const { queue, server, log } = setup({ version: 1, latest: 5, at: 1234 });
  server.fail = 'before';
  await assert.rejects(queue.flush());
  assert.equal(log.stored?.at, 1234);
  const before = Date.now();
  queue.schedule(6);
  assert.ok((log.stored?.at ?? 0) >= before, 'new progress has a new time');
  server.fail = 'no';
  await until(() => server.value === 6);
});

it('clears lastJson when exclusive changes version, and keeps queued progress when version is unchanged', async () => {
  const { server, queue } = setup();
  queue.schedule(10);
  await queue.flush();
  assert.equal(server.value, 10);

  // Version changed: post-exclusive schedule with the same value (10) must NOT be skipped by stale lastJson.
  await queue.exclusive(async (version) => {
    server.version = version + 1;
    server.value = 99;
    return { version: server.version, result: 'changed' };
  });
  queue.schedule(10);
  await queue.flush();
  assert.equal(server.value, 10);

  // Version unchanged (idempotent action): progress scheduled while held is preserved and flushed.
  await queue.exclusive(async (version) => {
    queue.schedule(42);
    return { version, result: 'noop' };
  });
  await queue.flush();
  assert.equal(server.value, 42);
});
