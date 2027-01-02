import { ARENA_W, ROAD_BOTTOM_Y, ROAD_TOP_Y, type DungeonHitMeta, type PartySize, type WorldEnemy, type WorldEvent } from './dungeonWorld.js';
import { DUNGEON_ZONES } from './gameData.js';
import { getSkillDef } from './skills.js';
import type { DungeonZoneId, SkillCrowdControl, StarterClassId } from './types.js';

/**
 * Messages of a matched party's shared dungeon (docs/18-party-combat.md §2), ten a second each way.
 * Arrays instead of named fields: the server's monthly traffic is small.
 */
export const PARTY_SEND_MS = 100;

/** A player's number in the party, 0 to 3. The same on every screen, and kept until the party ends. */
export type Seat = 0 | 1 | 2 | 3;
export type SeatState = 'fighting' | 'down' | 'away';

const CC_TYPES: ReadonlyArray<SkillCrowdControl['type']> = ['stun', 'slow', 'freeze', 'launch'];
const SEAT_STATES: readonly SeatState[] = ['fighting', 'down', 'away'];
const MAX_HITS = 40;
const MAX_CCS = 24;
const MAX_MOVES = 12;
const MAX_CASTS = 4;
const MAX_ATTACKS = 3;
const MAX_DAMAGE = 10_000_000;
const MAX_CC_SEC = 8;

const round1 = (n: number) => Math.round(n * 10) / 10;

// ---------- player → server ----------

export interface PartyHit extends DungeonHitMeta {
  id: string;
  damage: number;
  heavy: boolean;
  crit: boolean;
  fromX: number;
}

/**
 * A hit's flags, in one number: an older server reads only the first two and leaves the rest. The enemies' answer to
 * a blow (docs: enemyReaction) needs the others.
 */
const HIT_BITS = { heavy: 1, crit: 2, ultimate: 4, dot: 8, multi: 16, finisher: 32 } as const;
const hitBits = (h: PartyHit) => (Object.keys(HIT_BITS) as Array<keyof typeof HIT_BITS>).reduce((bits, key) => bits | (h[key] ? HIT_BITS[key] : 0), 0);

export interface PartyCast {
  skillId: string;
  x: number;
  y: number;
  facing: 1 | -1;
}

/** What one player did since their last message. */
export interface PartyAct {
  /** Counts up; echoed so the player knows which of their hits the world already includes. */
  seq: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  /** 0 to 1. */
  hp: number;
  down: boolean;
  hits: PartyHit[];
  ccs: Array<{ id: string; cc: SkillCrowdControl }>;
  moves: Array<{ id: string; x: number; y: number }>;
  casts: PartyCast[];
  /** Basic attacks. */
  attacks: number;
  /** A healer's healing, as a share of max HP, for everyone else. */
  heal: number;
  /** The last OwedKill that was paid out here. */
  paid: number;
  /** While down: how long until getting up, so the server keeps counting from there if the connection drops. */
  reviveMs?: number;
}

export function encodeAct(a: PartyAct): object {
  return {
    type: 'party_act',
    n: a.seq,
    p: [Math.round(a.x), Math.round(a.y), a.facing, +a.moving, Math.ceil(a.hp * 100), +a.down],
    h: a.hits.length ? a.hits.map((h) => [+h.id, h.damage, hitBits(h), Math.round(h.fromX)]) : undefined,
    c: a.ccs.length ? a.ccs.map(({ id, cc }) => [+id, CC_TYPES.indexOf(cc.type), cc.sec, cc.slowMult ?? 0.5]) : undefined,
    m: a.moves.length ? a.moves.map((m) => [+m.id, Math.round(m.x), Math.round(m.y)]) : undefined,
    s: a.casts.length ? a.casts.map((c) => [c.skillId, Math.round(c.x), Math.round(c.y), c.facing]) : undefined,
    a: a.attacks || undefined,
    g: a.heal ? Math.round(a.heal * 1000) / 1000 : undefined,
    k: a.paid || undefined,
    r: a.down && a.reviveMs !== undefined ? Math.max(0, Math.round(a.reviveMs)) : undefined,
  };
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const isNumbers = (v: unknown, length: number): v is number[] =>
  Array.isArray(v) && v.length === length && v.every((n) => typeof n === 'number' && Number.isFinite(n));
const rows = (v: unknown, length: number, max: number): number[][] =>
  Array.isArray(v) ? v.slice(0, max).filter((r): r is number[] => isNumbers(r, length)) : [];
const inArenaX = (x: number) => clamp(x, 0, ARENA_W);
const onRoad = (y: number) => clamp(y, ROAD_TOP_Y, ROAD_BOTTOM_Y);
const side = (f: unknown): 1 | -1 => (f === -1 ? -1 : 1);

/** Reads a player's message; null when it is not one. Untrusted: everything is checked and bounded. */
export function decodeAct(raw: Record<string, unknown>, classId: StarterClassId): PartyAct | null {
  if (!Number.isSafeInteger(raw.n) || !isNumbers(raw.p, 6)) return null;
  const [x, y, facing, moving, hp, down] = raw.p;
  const heal = typeof raw.g === 'number' && Number.isFinite(raw.g) && classId === 'healer' ? clamp(raw.g, 0, 1) : 0;
  const casts: PartyCast[] = [];
  for (const c of Array.isArray(raw.s) ? raw.s.slice(0, MAX_CASTS) : []) {
    if (!Array.isArray(c) || typeof c[0] !== 'string' || !getSkillDef(classId, c[0]) || !isNumbers(c.slice(1), 3)) continue;
    casts.push({ skillId: c[0], x: inArenaX(c[1]), y: onRoad(c[2]), facing: side(c[3]) });
  }
  return {
    seq: raw.n as number,
    x: inArenaX(x),
    y: onRoad(y),
    facing: side(facing),
    moving: moving === 1,
    hp: clamp(hp, 0, 100) / 100,
    down: down === 1,
    hits: rows(raw.h, 4, MAX_HITS).map(([id, damage, bits, fromX]) => {
      const hit: PartyHit = { id: String(id), damage: Math.round(clamp(damage, 0, MAX_DAMAGE)), heavy: (bits & HIT_BITS.heavy) > 0, crit: (bits & HIT_BITS.crit) > 0, fromX };
      if (bits & HIT_BITS.ultimate) hit.ultimate = true;
      if (bits & HIT_BITS.dot) hit.dot = true;
      if (bits & HIT_BITS.multi) hit.multi = true;
      if (bits & HIT_BITS.finisher) hit.finisher = true;
      return hit;
    }),
    ccs: rows(raw.c, 4, MAX_CCS).flatMap(([id, type, sec, slowMult]) =>
      CC_TYPES[type] ? [{ id: String(id), cc: { type: CC_TYPES[type], sec: clamp(sec, 0, MAX_CC_SEC), slowMult: clamp(slowMult, 0, 1) } }] : [],
    ),
    moves: rows(raw.m, 3, MAX_MOVES).map(([id, mx, my]) => ({ id: String(id), x: mx, y: my })),
    casts,
    attacks: typeof raw.a === 'number' ? clamp(Math.floor(raw.a) || 0, 0, MAX_ATTACKS) : 0,
    heal,
    paid: Number.isSafeInteger(raw.k) ? (raw.k as number) : 0,
    // Bounded by the caller, who knows how long anyone stays down.
    reviveMs: down === 1 && typeof raw.r === 'number' && Number.isFinite(raw.r) ? Math.max(0, raw.r) : undefined,
  };
}

// ---------- server → player ----------

/**
 * A kill this player is owed the reward of. Told apart from what the screen shows and repeated until the player confirms
 * its number, so a reward is neither lost nor paid twice when the connection drops (docs/27-background-hunt.md §3-3).
 */
export interface OwedKill {
  /** Counts up per player. */
  n: number;
  /** Server clock in ms, as in PartyWorldState. */
  t: number;
  x: number;
  y: number;
  isBoss: boolean;
  size: PartySize;
  rewardScale: number;
}

export const encodeOwedKills = (kills: readonly OwedKill[]): string =>
  JSON.stringify({ type: 'party_kills', k: kills.map((k) => [k.n, k.t, Math.round(k.x), Math.round(k.y), +k.isBoss, k.size, round1(k.rewardScale)]) });

export const decodeOwedKills = (raw: Record<string, unknown>): OwedKill[] =>
  (raw.k as number[][]).map(([n, t, x, y, boss, size, rewardScale]) => ({ n, t, x, y, isBoss: boss === 1, size: size as PartySize, rewardScale }));

// ---------- kills made while the player was away (docs/27-background-hunt.md §3-7) ----------

/** Kills in a row that pay the same. */
export interface AutoKillBucket {
  isBoss: boolean;
  size: PartySize;
  rewardScale: number;
  count: number;
}

/**
 * The kills `fromN` to `toN` of one player's numbering (the same as OwedKill.n), in the order they happened. Kept in
 * order so that whatever part was already paid can be cut off exactly; rows only grow when the kind of kill changes.
 */
export interface AutoKillSummary {
  huntId: string;
  /** Where they were made: a summary may be paid after its hunt is over, or while another one runs. */
  zoneId: DungeonZoneId;
  fromN: number;
  toN: number;
  buckets: AutoKillBucket[];
}

/** Why the server ended a hunt without the player asking, for a game that was not connected at that moment. */
export type HuntEndReason = 'time_limit';

/** A character's hunt as the server stores it (`characters.active_hunt`); null when there is none. */
export interface ActiveHuntRecord {
  huntId: string;
  zoneId: DungeonZoneId;
  /** Server clock, ms since 1970. The 12-hour limit counts from here. */
  startedAt: number;
  /** Every kill of this hunt up to this number is in a saved character. */
  paidKillN: number;
  /**
   * Kills not in a saved character yet, of this hunt and of earlier ones, oldest first (at most KILL_SUMMARIES_MAX).
   * A kill leaves only with the save that includes its reward (docs/27-background-hunt.md §3-7).
   */
  unpaidSummaries?: AutoKillSummary[];
  /** The hunt is over; only `unpaidSummaries` are still to be paid. */
  endedAt?: number;
  /** Set when the server ended it by itself; told once to the next game that connects. */
  endedReason?: HuntEndReason;
}

/** How long a hunt has left, as the server tells the game when it starts or resumes. */
export interface HuntClock {
  huntId: string;
  startedAt: number;
  remainingMs: number;
}

/** The last kill of a server-numbered hunt whose reward a character state includes. */
export interface HuntPaidMark {
  huntId: string;
  n: number;
}

/** Summaries kept for one character. Only reached when saves keep failing while the connection keeps dropping. */
export const KILL_SUMMARIES_MAX = 16;
/** Marks a character state carries: one for every hunt that can still have unpaid kills. */
export const HUNT_PAID_MARKS_MAX = KILL_SUMMARIES_MAX;

export const killSummaryCount = (s: AutoKillSummary | null | undefined): number => (s ? s.toN - s.fromN + 1 : 0);
export const killSummariesCount = (list: readonly AutoKillSummary[] | null | undefined): number =>
  (list ?? []).reduce((n, s) => n + killSummaryCount(s), 0);

/**
 * Adds kill number `n` of `huntId` to `list` (changed in place, and returned): to the last summary when it comes right
 * after it, otherwise as a new one. Beyond KILL_SUMMARIES_MAX the oldest goes.
 */
export function addAutoKill(
  list: AutoKillSummary[], huntId: string, zoneId: DungeonZoneId, n: number, kill: Pick<AutoKillBucket, 'isBoss' | 'size' | 'rewardScale'>,
): AutoKillSummary[] {
  let s = list[list.length - 1];
  if (!s || s.huntId !== huntId || s.toN + 1 !== n) {
    s = { huntId, zoneId, fromN: n, toN: n - 1, buckets: [] };
    list.push(s);
    if (list.length > KILL_SUMMARIES_MAX) list.shift();
  }
  const rewardScale = round1(kill.rewardScale);
  const last = s.buckets[s.buckets.length - 1];
  if (last && last.isBoss === kill.isBoss && last.size === kill.size && last.rewardScale === rewardScale) last.count++;
  else s.buckets.push({ isBoss: kill.isBoss, size: kill.size, rewardScale, count: 1 });
  s.toN = n;
  return list;
}

/** What is left after every kill up to `paidN` was paid. Never changes `summary`. */
export function trimKillSummary(summary: AutoKillSummary | null | undefined, paidN: number): AutoKillSummary | undefined {
  if (!summary || paidN >= summary.toN) return undefined;
  if (paidN < summary.fromN) return summary;
  let drop = paidN - summary.fromN + 1;
  const buckets: AutoKillBucket[] = [];
  for (const b of summary.buckets) {
    if (drop >= b.count) {
      drop -= b.count;
      continue;
    }
    buckets.push({ ...b, count: b.count - drop });
    drop = 0;
  }
  return { ...summary, fromN: paidN + 1, buckets };
}

/** `list` after every kill of `huntId` up to `paidN` was paid; other hunts' summaries stay. Never changes `list`. */
export function trimKillSummaries(list: readonly AutoKillSummary[] | null | undefined, huntId: string, paidN: number): AutoKillSummary[] {
  return (list ?? []).flatMap((s) => {
    const left = s.huntId === huntId ? trimKillSummary(s, paidN) : s;
    return left ? [left] : [];
  });
}

/** `list` without what `marks` say was paid. */
export const trimKillSummariesBy = (list: readonly AutoKillSummary[] | null | undefined, marks: readonly HuntPaidMark[] | null | undefined): AutoKillSummary[] =>
  (marks ?? []).reduce<AutoKillSummary[]>((left, m) => trimKillSummaries(left, m.huntId, m.n), [...(list ?? [])]);

/** The last kill of `huntId` that `marks` say was paid; 0 for none. */
export const paidUpTo = (marks: readonly HuntPaidMark[] | null | undefined, huntId: string): number =>
  (Array.isArray(marks) ? marks : []).find((m) => m.huntId === huntId)?.n ?? 0;

/** `marks` with the kills of `huntId` paid up to `n`: the newest hunt last, the oldest dropped beyond the limit. */
export function addPaidMark(marks: readonly HuntPaidMark[] | null | undefined, huntId: string, n: number): HuntPaidMark[] {
  // A state stored on the device by an older build may hold something else here.
  const before = Array.isArray(marks) ? marks : [];
  if (n <= paidUpTo(before, huntId)) return [...before];
  return [...before.filter((m) => m.huntId !== huntId), { huntId, n }].slice(-HUNT_PAID_MARKS_MAX);
}

export const encodeAutoKillSummary = (s: AutoKillSummary) =>
  ({ h: s.huntId, z: s.zoneId, f: s.fromN, t: s.toN, b: s.buckets.map((b) => [+b.isBoss, b.size, b.rewardScale, b.count]) });
export const encodeKillSummaries = (list: readonly AutoKillSummary[] | null | undefined) => (list ?? []).map(encodeAutoKillSummary);

/** Reads a list of summaries; whatever is not a consistent one is left out. */
export const decodeKillSummaries = (raw: unknown): AutoKillSummary[] =>
  (Array.isArray(raw) ? raw.slice(0, KILL_SUMMARIES_MAX * 2) : []).flatMap((s) => {
    const summary = decodeAutoKillSummary(s);
    return summary ? [summary] : [];
  });

/** Reads a summary from the server or the database; null when it is not a consistent one. */
export function decodeAutoKillSummary(raw: unknown): AutoKillSummary | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  // Either the compact wire form or the stored object.
  const huntId = r.h ?? r.huntId;
  const zoneId = r.z ?? r.zoneId;
  const fromN = r.f ?? r.fromN;
  const toN = r.t ?? r.toN;
  const rows = r.b ?? r.buckets;
  if (typeof huntId !== 'string' || !Number.isSafeInteger(fromN) || !Number.isSafeInteger(toN) || !Array.isArray(rows)) return null;
  if (typeof zoneId !== 'string' || !Object.hasOwn(DUNGEON_ZONES, zoneId)) return null;
  const buckets: AutoKillBucket[] = [];
  for (const row of rows) {
    const [boss, size, rewardScale, count] = Array.isArray(row) ? row : [row?.isBoss ? 1 : 0, row?.size, row?.rewardScale, row?.count];
    if (![1, 2, 3, 4].includes(size) || typeof rewardScale !== 'number' || !Number.isFinite(rewardScale) || rewardScale <= 0) return null;
    if (!Number.isSafeInteger(count) || count <= 0) return null;
    buckets.push({ isBoss: boss === 1 || boss === true, size, rewardScale, count });
  }
  const total = buckets.reduce((n, b) => n + b.count, 0);
  if ((fromN as number) < 1 || total !== (toN as number) - (fromN as number) + 1) return null;
  return { huntId, zoneId: zoneId as DungeonZoneId, fromN: fromN as number, toN: toN as number, buckets };
}

export interface SeatView {
  seat: Seat;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  hp: number;
  state: SeatState;
  /** The last PartyAct of this player that the world includes. */
  seq: number;
}

/** What a player did, for the others' screens. */
export type SeatEvent =
  | { type: 'hit'; seat: Seat; id: string; damage: number; crit: boolean }
  | ({ type: 'cast'; seat: Seat } & PartyCast)
  | { type: 'attack'; seat: Seat }
  | { type: 'heal'; seat: Seat; share: number };

/** `seats`: who was fighting and is rewarded. */
export type PartyEvent = SeatEvent | Exclude<WorldEvent, { type: 'kill' }> | (Extract<WorldEvent, { type: 'kill' }> & { seats: Seat[] });

/** The whole shared world at one moment, plus what happened since the previous one. */
export interface PartyWorldState {
  /** Server clock in ms. */
  t: number;
  scrollX: number;
  stage: number;
  bossCountdown: number;
  advancing: boolean;
  size: PartySize;
  speed: 1 | 2;
  enemies: WorldEnemy[];
  seats: SeatView[];
  events: PartyEvent[];
}

export function encodeWorld(w: PartyWorldState): string {
  return JSON.stringify({
    type: 'party_world',
    t: w.t,
    w: [Math.round(w.scrollX), w.stage, w.bossCountdown, +w.advancing, w.size, w.speed],
    e: w.enemies.map((e) => {
      const bits = +(e.facing === 1) + 2 * +e.enraged + 4 * +e.frozen + 8 * +e.staggered;
      const row = [+e.id, e.mob, Math.round(e.x), Math.round(e.y), e.hp, e.maxHp, bits, Math.round(e.lift)];
      if (e.telegraph) row.push(Math.round(e.telegraph.x), Math.round(e.telegraph.y), e.telegraph.radius, Math.round(e.telegraph.left * 100) / 100);
      return row;
    }),
    // leaning over or falling: a list of its own, so the rows an older page reads stay as they were
    f: leans(w.enemies),
    p: w.seats.map((s) => [s.seat, Math.round(s.x), Math.round(s.y), s.facing, +s.moving, Math.ceil(s.hp * 100), SEAT_STATES.indexOf(s.state), s.seq]),
    v: w.events.length ? w.events.map(encodeEvent) : undefined,
  });
}

function encodeEvent(e: PartyEvent): Array<string | number> {
  switch (e.type) {
    case 'hit': return ['h', e.seat, +e.id, e.damage, +e.crit];
    case 'cast': return ['s', e.seat, e.skillId, Math.round(e.x), Math.round(e.y), e.facing];
    case 'attack': return ['a', e.seat];
    case 'heal': return ['g', e.seat, e.share];
    case 'boss': return ['b'];
    case 'retreat': return ['w', +e.boss];
    case 'enraged': return ['r', Math.round(e.x), Math.round(e.y)];
    case 'cancel': return ['x', Math.round(e.x), Math.round(e.y)];
    case 'landed': return ['l', Math.round(e.x), Math.round(e.y)];
    case 'strike': return ['t', Math.round(e.x), Math.round(e.y), e.radius, e.atk, Math.round(e.fromX)];
    case 'kill': return ['k', Math.round(e.x), Math.round(e.y), +e.isBoss, e.size, round1(e.rewardScale), ...e.seats];
  }
}

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

function decodeEvent(row: unknown): PartyEvent | null {
  if (!Array.isArray(row) || row.length === 0) return null;
  const [type, ...v] = row as [unknown, ...number[]];
  const seat = v[0] as Seat;
  // the numbers at these places must be there; a short or broken row is passed over
  const has = (...at: number[]) => at.every((i) => isNum(v[i]));
  switch (type) {
    case 'h': return has(0, 2) ? { type: 'hit', seat, id: String(v[1]), damage: v[2], crit: v[3] === 1 } : null;
    case 's': return has(0, 2, 3) ? { type: 'cast', seat, skillId: String(v[1]), x: v[2], y: v[3], facing: side(v[4]) } : null;
    case 'a': return has(0) ? { type: 'attack', seat } : null;
    case 'g': return has(0, 1) ? { type: 'heal', seat, share: v[1] } : null;
    case 'b': return { type: 'boss' };
    case 'w': return { type: 'retreat', boss: v[0] === 1 };
    case 'r': return has(0, 1) ? { type: 'enraged', x: v[0], y: v[1] } : null;
    case 'x': return has(0, 1) ? { type: 'cancel', x: v[0], y: v[1] } : null;
    case 'l': return has(0, 1) ? { type: 'landed', x: v[0], y: v[1] } : null;
    case 't': return has(0, 1, 2, 3, 4) ? { type: 'strike', x: v[0], y: v[1], radius: v[2], atk: v[3], fromX: v[4] } : null;
    case 'k':
      return has(0, 1, 2, 3, 4) ? { type: 'kill', x: v[0], y: v[1], isBoss: v[2] === 1, size: v[3] as PartySize, rewardScale: v[4], seats: v.slice(5).filter(isNum) as Seat[] } : null;
    // A newer server may know more events than this page.
    default: return null;
  }
}

const r2 = (n: number) => Math.round(n * 100) / 100;
function leans(enemies: readonly WorldEnemy[]): number[][] | undefined {
  const out: number[][] = [];
  for (const e of enemies) {
    const fall = r2(e.fall ?? 0);
    const reel = r2(e.reel ?? 0);
    if (fall !== 0 || reel !== 0) out.push([+e.id, fall, reel]);
  }
  return out.length ? out : undefined;
}

/** an enemy row: 8 numbers, and 4 more while it winds up a blow */
const ENEMY_ROW = [8, 12];
const SEAT_ROW = 8;

/** Reads the server's message; null when it is broken, so a bad one is dropped instead of throwing. */
export function decodeWorld(raw: Record<string, unknown>): PartyWorldState | null {
  if (!isNumbers(raw.w, 6) || !Array.isArray(raw.e) || !Array.isArray(raw.p)) return null;
  const [scrollX, stage, bossCountdown, advancing, size, speed] = raw.w;
  const lean = (v: number) => clamp(v, -Math.PI, Math.PI);
  const leaning = new Map(rows(raw.f, 3, 64).map(([id, fall, reel]) => [String(id), { fall: lean(fall), reel: lean(reel) }]));
  return {
    t: isNum(raw.t) ? raw.t : 0,
    scrollX,
    stage,
    bossCountdown,
    advancing: advancing === 1,
    size: size as PartySize,
    speed: speed === 2 ? 2 : 1,
    enemies: raw.e.filter((r): r is number[] => ENEMY_ROW.some((n) => isNumbers(r, n))).map(([id, mob, x, y, hp, maxHp, bits, lift, tx, ty, radius, left]) => ({
      id: String(id), mob, isBoss: mob < 0, x, y, hp, maxHp, lift, ...(leaning.get(String(id)) ?? { fall: 0, reel: 0 }),
      facing: bits & 1 ? 1 : -1, enraged: (bits & 2) > 0, frozen: (bits & 4) > 0, staggered: (bits & 8) > 0,
      telegraph: left === undefined ? null : { x: tx, y: ty, radius, left },
    })),
    seats: raw.p.filter((r): r is number[] => isNumbers(r, SEAT_ROW)).map(([seat, x, y, facing, moving, hp, state, seq]) => ({
      seat: seat as Seat, x, y, facing: side(facing), moving: moving === 1, hp: hp / 100, state: SEAT_STATES[state] ?? 'away', seq,
    })),
    events: (Array.isArray(raw.v) ? raw.v : []).map(decodeEvent).filter((e) => e !== null),
  };
}
