import { ARENA_W, ROAD_BOTTOM_Y, ROAD_TOP_Y, type PartySize, type WorldEnemy, type WorldEvent } from './dungeonWorld.js';
import { getSkillDef } from './skills.js';
import type { SkillCrowdControl, StarterClassId } from './types.js';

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

export interface PartyHit {
  id: string;
  damage: number;
  heavy: boolean;
  crit: boolean;
  fromX: number;
}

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
}

export function encodeAct(a: PartyAct): object {
  return {
    type: 'party_act',
    n: a.seq,
    p: [Math.round(a.x), Math.round(a.y), a.facing, +a.moving, Math.ceil(a.hp * 100), +a.down],
    h: a.hits.length ? a.hits.map((h) => [+h.id, h.damage, +h.heavy + 2 * +h.crit, Math.round(h.fromX)]) : undefined,
    c: a.ccs.length ? a.ccs.map(({ id, cc }) => [+id, CC_TYPES.indexOf(cc.type), cc.sec, cc.slowMult ?? 0.5]) : undefined,
    m: a.moves.length ? a.moves.map((m) => [+m.id, Math.round(m.x), Math.round(m.y)]) : undefined,
    s: a.casts.length ? a.casts.map((c) => [c.skillId, Math.round(c.x), Math.round(c.y), c.facing]) : undefined,
    a: a.attacks || undefined,
    g: a.heal ? Math.round(a.heal * 1000) / 1000 : undefined,
    k: a.paid || undefined,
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
    hits: rows(raw.h, 4, MAX_HITS).map(([id, damage, bits, fromX]) => ({
      id: String(id), damage: Math.round(clamp(damage, 0, MAX_DAMAGE)), heavy: (bits & 1) > 0, crit: (bits & 2) > 0, fromX,
    })),
    ccs: rows(raw.c, 4, MAX_CCS).flatMap(([id, type, sec, slowMult]) =>
      CC_TYPES[type] ? [{ id: String(id), cc: { type: CC_TYPES[type], sec: clamp(sec, 0, MAX_CC_SEC), slowMult: clamp(slowMult, 0, 1) } }] : [],
    ),
    moves: rows(raw.m, 3, MAX_MOVES).map(([id, mx, my]) => ({ id: String(id), x: mx, y: my })),
    casts,
    attacks: typeof raw.a === 'number' ? clamp(Math.floor(raw.a) || 0, 0, MAX_ATTACKS) : 0,
    heal,
    paid: Number.isSafeInteger(raw.k) ? (raw.k as number) : 0,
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
    case 'strike': return ['t', Math.round(e.x), Math.round(e.y), e.radius, e.atk, Math.round(e.fromX)];
    case 'kill': return ['k', Math.round(e.x), Math.round(e.y), +e.isBoss, e.size, round1(e.rewardScale), ...e.seats];
  }
}

function decodeEvent(row: Array<string | number>): PartyEvent | null {
  const [type, ...v] = row as [string, ...number[]];
  const seat = v[0] as Seat;
  switch (type) {
    case 'h': return { type: 'hit', seat, id: String(v[1]), damage: v[2], crit: v[3] === 1 };
    case 's': return { type: 'cast', seat, skillId: String(v[1]), x: v[2], y: v[3], facing: side(v[4]) };
    case 'a': return { type: 'attack', seat };
    case 'g': return { type: 'heal', seat, share: v[1] };
    case 'b': return { type: 'boss' };
    case 'w': return { type: 'retreat', boss: v[0] === 1 };
    case 'r': return { type: 'enraged', x: v[0], y: v[1] };
    case 't': return { type: 'strike', x: v[0], y: v[1], radius: v[2], atk: v[3], fromX: v[4] };
    case 'k': return { type: 'kill', x: v[0], y: v[1], isBoss: v[2] === 1, size: v[3] as PartySize, rewardScale: v[4], seats: v.slice(5) as Seat[] };
    // A newer server may know more events than this page.
    default: return null;
  }
}

/** Reads the server's message. */
export function decodeWorld(raw: Record<string, unknown>): PartyWorldState {
  const [scrollX, stage, bossCountdown, advancing, size, speed] = raw.w as number[];
  return {
    t: raw.t as number,
    scrollX,
    stage,
    bossCountdown,
    advancing: advancing === 1,
    size: size as PartySize,
    speed: speed === 2 ? 2 : 1,
    enemies: (raw.e as number[][]).map(([id, mob, x, y, hp, maxHp, bits, lift, tx, ty, radius, left]) => ({
      id: String(id), mob, isBoss: mob < 0, x, y, hp, maxHp, lift,
      facing: bits & 1 ? 1 : -1, enraged: (bits & 2) > 0, frozen: (bits & 4) > 0, staggered: (bits & 8) > 0,
      telegraph: left === undefined ? null : { x: tx, y: ty, radius, left },
    })),
    seats: (raw.p as number[][]).map(([seat, x, y, facing, moving, hp, state, seq]) => ({
      seat: seat as Seat, x, y, facing: side(facing), moving: moving === 1, hp: hp / 100, state: SEAT_STATES[state] ?? 'away', seq,
    })),
    events: ((raw.v as Array<Array<string | number>> | undefined) ?? []).map(decodeEvent).filter((e) => e !== null),
  };
}
