import { randomUUID } from 'node:crypto';
import {
  RAID_SEND_MS, RaidSession, RaidTeller, decodeRaidAct, encodeRaidResult, paidUpTo,
  type HuntPaidMark, type PlazaPlayerSnapshot,
} from '@moratorium/shared';
import type { FighterStats } from './hunt.js';

/** How long a lost connection (a reload, a tunnel) keeps its place. */
export const RAID_REJOIN_MS = 60_000;
/** No run goes on longer than this. */
export const RAID_MAX_MS = 60 * 60_000;
/** After the end everyone may still look at the result, and someone who just lost the connection may come and get it. */
const RAID_LINGER_MS = 10 * 60_000;
/** Nothing moves any more this long after the end, so nothing is told. */
const RAID_QUIET_MS = 8_000;
/** No skill of any class comes near this many times the attack in a single blow. */
const MAX_BLOW = 40;

interface Member {
  seat: number;
  playId: string;
  accountId: string;
  info: PlazaPlayerSnapshot;
  stats: FighterStats;
  away?: NodeJS.Timeout;
  /** their saved character has the reward */
  paid?: boolean;
}

interface Run {
  id: string;
  session: RaidSession;
  teller: RaidTeller;
  members: Map<string, Member>;
  timer: NodeJS.Timeout;
  limit: NodeJS.Timeout;
  endedAt?: number;
  /** Everyone who was there when the boss fell, for the result; also those who have left since. */
  cast?: Map<string, Member>;
}

interface Deps {
  rejoinMs?: number;
  maxMs?: number;
  connected: (characterId: string) => { playId: string; accountId: string; info: PlazaPlayerSnapshot; stats: FighterStats } | undefined;
  send: (characterId: string, payload: unknown) => void;
  sendRaw: (characterId: string, data: string) => void;
  /** They left the plaza for it. */
  onEnter: (characterId: string) => void;
  /** It ended without them asking. */
  onEnded: (characterId: string) => void;
}

/**
 * 수동 던전 (docs/41-forest-raid.md): every party in the forest trail right now, also parties of one. Waiting rooms are
 * the automatic dungeon's (party.ts). A run lives in memory only and is not one of the 12-hour hunts: nothing of it is
 * stored, a restart ends it. Each player's game adds the reward to its own character once, when it is told the result.
 */
export function createRaids({ rejoinMs = RAID_REJOIN_MS, maxMs = RAID_MAX_MS, connected, send, sendRaw, onEnter, onEnded }: Deps) {
  const runOf = new Map<string, Run>();
  const isHere = (id: string, m: Member) => connected(id)?.playId === m.playId;

  /** The run as one of them is told of it. */
  const viewOf = (run: Run, forId: string) => ({
    runId: run.id,
    seats: Object.fromEntries([...(run.cast ?? run.members)].map(([id, m]) => [id, m.seat])),
    members: [...(run.cast ?? run.members)].filter(([id]) => id !== forId).map(([id, m]) => connected(id)?.info ?? m.info),
    ...(run.session.result && { result: encodeRaidResult(run.session.result), paid: run.members.get(forId)?.paid === true }),
  });

  function close(run: Run) {
    clearInterval(run.timer);
    clearTimeout(run.limit);
    for (const m of run.members.values()) clearTimeout(m.away);
  }

  function tick(run: Run, dt: number) {
    const { session } = run;
    session.step(dt);
    const data = run.teller.message(session);
    for (const [id, m] of run.members) if (isHere(id, m)) sendRaw(id, data);
    if (run.endedAt && Date.now() - run.endedAt > RAID_QUIET_MS) clearInterval(run.timer);
  }

  /** At once, so that whoever leaves the next moment has it too. Those who are away may come for it as long as the run is kept. */
  function told(run: Run) {
    run.endedAt = Date.now();
    run.cast = new Map(run.members);
    for (const m of run.members.values()) {
      clearTimeout(m.away);
      m.away = undefined;
    }
    for (const id of run.members.keys()) send(id, { type: 'raid_result', runId: run.id, result: encodeRaidResult(run.session.result!) });
    clearTimeout(run.limit);
    run.limit = setTimeout(() => over(run), RAID_LINGER_MS);
  }

  /** Its time is up. */
  function over(run: Run) {
    for (const id of [...run.members.keys()]) {
      const here = isHere(id, run.members.get(id)!);
      leave(id);
      if (!here) continue;
      send(id, { type: 'raid_over', runId: run.id });
      onEnded(id);
    }
  }

  /** Returns whether they were in one. */
  function leave(id: string): boolean {
    const run = runOf.get(id);
    const member = run?.members.get(id);
    if (!run || !member) return false;
    clearTimeout(member.away);
    run.members.delete(id);
    runOf.delete(id);
    run.session.leave(member.seat);
    if (!run.members.size) close(run);
    else for (const other of run.members.keys()) send(other, { type: 'raid_left', id });
    return true;
  }

  function lost(id: string) {
    const run = runOf.get(id);
    const member = run?.members.get(id);
    if (!run || !member) return;
    run.session.lose(member.seat);
    if (run.endedAt && !member.paid) return;
    // going from tab to tab without coming back does not make it longer
    member.away ??= setTimeout(() => leave(id), rejoinMs);
  }

  return {
    /** `request`: what each of them asked with, echoed so an answer to a cancelled request is recognised. */
    start(ready: ReadonlyArray<{ id: string; request: number | undefined }>) {
      const here = ready.flatMap(({ id, request }) => {
        const player = connected(id);
        return player && !runOf.has(id) ? [{ id, request, player }] : [];
      });
      if (!here.length) return;
      const session = new RaidSession(here.map((_, seat) => seat));
      let last = Date.now();
      const run: Run = {
        id: randomUUID(), session, teller: new RaidTeller(),
        members: new Map(here.map(({ id, player }, seat) => [id, { ...player, seat }])),
        timer: setInterval(() => {
          const now = Date.now();
          // a busy host must not make enemies jump
          tick(run, Math.min(0.25, (now - last) / 1000));
          last = now;
        }, RAID_SEND_MS),
        limit: setTimeout(() => over(run), maxMs),
      };
      for (const { id } of here) {
        runOf.set(id, run);
        onEnter(id);
      }
      for (const { id, request } of here) send(id, { type: 'raid_start', request, ...viewOf(run, id) });
    },
    act(id: string, raw: Record<string, unknown>) {
      const run = runOf.get(id);
      const member = run?.members.get(id);
      if (!run || !member) return;
      const act = decodeRaidAct(raw, { damage: member.stats.atk * MAX_BLOW, heal: member.stats.maxHp, classId: member.info.classId });
      if (!act) return;
      run.session.hear(member.seat, act);
      if (run.session.result && !run.endedAt) told(run);
    },
    inside: (id: string) => runOf.has(id),
    insideTab: (playId: string) => [...runOf].some(([id, run]) => run.members.get(id)?.playId === playId),
    together: (a: string, b: string) => runOf.has(a) && runOf.get(a) === runOf.get(b),
    /** Returns whether there was anyone to tell. */
    toOthers(id: string, payload: unknown, reaches: (memberId: string) => boolean = () => true): boolean {
      const others = [...(runOf.get(id)?.members.keys() ?? [])].filter((other) => other !== id && reaches(other));
      for (const other of others) send(other, payload);
      return others.length > 0;
    },
    leave,
    /** A save was stored that has the reward of these runs in it. */
    paid(id: string, marks: readonly HuntPaidMark[]) {
      const run = runOf.get(id);
      const member = run?.members.get(id);
      if (run?.session.result && member && paidUpTo(marks, run.id) > 0) member.paid = true;
    },
    /** The connection was lost: their place is kept for a while and nobody attacks them. */
    lost,
    /** A character connected: the run it still belongs to, if any. */
    resume(id: string) {
      const run = runOf.get(id);
      const member = run?.members.get(id);
      const player = connected(id);
      if (!run || !member || !player) return undefined;
      clearTimeout(member.away);
      member.away = undefined;
      member.playId = player.playId;
      member.stats = player.stats;
      run.session.greet(member.seat);
      run.teller.all();
      return viewOf(run, id);
    },
    /** `replaced`: another tab takes over play and may come back to the run. `signed_out`: it is over for them. */
    leaveAccount(accountId: string, reason: 'replaced' | 'signed_out', keepPlayId?: string) {
      for (const [id, run] of [...runOf]) {
        const member = run.members.get(id);
        if (member?.accountId !== accountId || member.playId === keepPlayId) continue;
        if (reason === 'replaced' && keepPlayId) {
          member.playId = keepPlayId;
          lost(id);
        } else leave(id);
      }
    },
    close() {
      for (const run of new Set(runOf.values())) close(run);
      runOf.clear();
    },
  };
}
