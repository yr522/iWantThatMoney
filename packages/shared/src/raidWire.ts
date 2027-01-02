import { RAID_ARENA_W, raidEnemyStats, RAID_STAGES, type RaidShape } from './forestRaid.js';
import { PARTY_MAX } from './party.js';
import { RAID_SEAT_STATES, type RaidEvent, type RaidResult, type RaidSeat, type RaidSession } from './raidSession.js';
import { RAID_LOOKS, RAID_PHASES, RAID_POSES, type RaidAttack, type RaidFoe, type RaidHitMeta, type RaidPhase } from './raidWorld.js';
import type { SkillCrowdControl } from './types.js';

/**
 * Messages of the forest trail, ten a second each way (docs/41-forest-raid.md). Arrays instead of names, and only the
 * enemies that changed: the server's monthly traffic is small.
 */
export const RAID_SEND_MS = 100;

const CC_TYPES: ReadonlyArray<SkillCrowdControl['type']> = ['stun', 'slow', 'freeze', 'launch'];
const SHAPES: ReadonlyArray<RaidShape['kind']> = ['circle', 'ring', 'lane', 'fan'];
const MAX = { hits: 60, ccs: 24, moves: 24, holds: 24, heals: 8, fx: 14 };
const MAX_CC_SEC = 8;
const MAX_UP = 200;
export const RAID_ANIMS = 5;

/** What one player did since their last message. */
export interface RaidAct {
  /** Counts up; echoed, so the player knows which of their hits are already in what they are told. */
  seq: number;
  x: number;
  y: number;
  face: 1 | -1;
  /** 0 standing, 1 walking, 2 striking, 3 sliding, 4 leaping */
  anim: number;
  up: number;
  /** 0 to 1 */
  hp: number;
  down: boolean;
  /** the life this is about, see RaidSeat */
  life: number;
  /** `meta`: how it landed, for the enemy's answer; left out by older games */
  hits: Array<{ id: number; damage: number; meta?: RaidHitMeta }>;
  ccs: Array<{ id: number; cc: SkillCrowdControl }>;
  moves: Array<{ id: number; x: number; y: number }>;
  /** enemies a charm leads right now */
  holds: number[];
  heals: Array<{ seat: number; amount: number }>;
  /** an ultimate whose picture everyone sees */
  cut?: string;
  /** effects for the others' screens, and what became of them */
  fx: unknown[];
}

const r0 = Math.round;
const r2 = (n: number) => Math.round(n * 100) / 100;
const some = <T>(list: T[]) => (list.length ? list : undefined);

/**
 * A hit row stays `[id, damage]`, the only shape an older server takes, so every blow costs what it should on any server.
 * How a blow landed goes in a list of its own, `hr`: `[index into h, flags, dirX × 10, dirZ × 10]`, only for blows that have it.
 */
const HIT_FLAGS = ['heavy', 'crit', 'ultimate', 'dot', 'multi', 'finisher'] as const;
const HIT_DIR = 10;
function encodeHitMeta(meta: RaidHitMeta, index: number): number[] {
  const flags = HIT_FLAGS.reduce((bits, key, i) => bits | (meta[key] ? 1 << i : 0), 0);
  const dir = (v: number | undefined) => (Number.isFinite(v) ? clamp(Math.round(v! * HIT_DIR), -HIT_DIR, HIT_DIR) : 0);
  return [index, flags, dir(meta.dirX), dir(meta.dirZ)];
}
function decodeHitMeta(flags: number, dx: number, dz: number): RaidHitMeta {
  const meta: RaidHitMeta = { dirX: clamp(Math.round(dx), -HIT_DIR, HIT_DIR) / HIT_DIR, dirZ: clamp(Math.round(dz), -HIT_DIR, HIT_DIR) / HIT_DIR };
  const bits = Number.isInteger(flags) ? flags : 0;
  HIT_FLAGS.forEach((key, i) => {
    if (bits & (1 << i)) meta[key] = true;
  });
  return meta;
}

export const encodeRaidAct = (a: RaidAct): object => ({
  type: 'raid_act',
  n: a.seq,
  p: [r0(a.x), r0(a.y), a.face, a.anim, r0(a.up), Math.ceil(a.hp * 100), +a.down, a.life],
  h: some(a.hits.map((h) => [h.id, h.damage])),
  hr: some(a.hits.flatMap((h, i) => (h.meta ? [encodeHitMeta(h.meta, i)] : []))),
  c: some(a.ccs.map(({ id, cc }) => [id, CC_TYPES.indexOf(cc.type), cc.sec, cc.slowMult ?? 0.5])),
  m: some(a.moves.map((m) => [m.id, r0(m.x), r0(m.y)])),
  o: some(a.holds),
  g: some(a.heals.map((h) => [h.seat, h.amount])),
  u: a.cut,
  f: some(a.fx),
});

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const rows = (v: unknown, length: number | readonly number[], max: number): number[][] =>
  Array.isArray(v)
    ? v.slice(0, max).filter((r): r is number[] => Array.isArray(r) && (typeof length === 'number' ? r.length === length : length.includes(r.length)) && r.every(isNum))
    : [];
const side = (v: unknown): 1 | -1 => (v === -1 ? -1 : 1);
const isRow = (r: unknown, length: number): r is number[] => Array.isArray(r) && r.length >= length && r.slice(0, length).every(isNum);

/** `h` as `[id, damage]`; an `hr` entry points at its blow by the place it has in `h`, so a bad row never moves another's meta. */
function decodeHits(h: unknown, hr: unknown, maxDamage: number): RaidAct['hits'] {
  if (!Array.isArray(h)) return [];
  const meta = new Map<number, RaidHitMeta>();
  if (Array.isArray(hr)) {
    for (const r of hr.slice(0, MAX.hits)) {
      if (!Array.isArray(r) || r.length !== 4 || !r.every(isNum)) continue;
      const [index, flags, dx, dz] = r as number[];
      if (Number.isInteger(index) && index >= 0 && index < Math.min(h.length, MAX.hits)) meta.set(index, decodeHitMeta(flags, dx, dz));
    }
  }
  const out: RaidAct['hits'] = [];
  h.slice(0, MAX.hits).forEach((r, i) => {
    if (!Array.isArray(r) || r.length !== 2 || !r.every(isNum)) return;
    const [id, damage] = r as number[];
    const m = meta.get(i);
    out.push({ id, damage: r0(clamp(damage, 0, maxDamage)), ...(m && { meta: m }) });
  });
  return out;
}

/** What of a player the server holds against what they say they did. */
export interface RaidLimits {
  /** the hardest single blow, and the most health a heal gives */
  damage: number;
  heal: number;
  classId: string;
}

/** Reads a player's message; null when it is not one. Nothing in it is trusted: everything is checked and bounded. */
export function decodeRaidAct(raw: Record<string, unknown>, limits: RaidLimits): RaidAct | null {
  const p = rows([raw.p], 8, 1)[0];
  if (!p || !Number.isSafeInteger(raw.n) || (raw.n as number) < 0) return null;
  const [x, y, face, anim, up, hp, down, life] = p;
  const cut = typeof raw.u === 'string' && /^[a-z_]{3,32}$/.test(raw.u) ? raw.u : undefined;
  return {
    seq: raw.n as number,
    x: clamp(x, 0, RAID_ARENA_W),
    y: clamp(y, 0, 1000),
    face: side(face),
    anim: Number.isInteger(anim) && anim >= 0 && anim < RAID_ANIMS ? anim : 0,
    up: clamp(up, 0, MAX_UP),
    hp: clamp(hp, 0, 100) / 100,
    down: down === 1,
    life: Number.isSafeInteger(life) ? life : 0,
    hits: decodeHits(raw.h, raw.hr, limits.damage),
    ccs: rows(raw.c, 4, MAX.ccs).flatMap(([id, type, sec, slowMult]) =>
      CC_TYPES[type] ? [{ id, cc: { type: CC_TYPES[type], sec: clamp(sec, 0, MAX_CC_SEC), slowMult: clamp(slowMult, 0, 1) } }] : [],
    ),
    moves: rows(raw.m, 3, MAX.moves).map(([id, mx, my]) => ({ id, x: mx, y: my })),
    // only cupid charms
    holds: limits.classId === 'archer' && Array.isArray(raw.o) ? raw.o.slice(0, MAX.holds).filter(isNum) : [],
    heals: limits.classId === 'healer' ? rows(raw.g, 2, MAX.heals).filter(([to]) => Number.isInteger(to) && to >= 0 && to < PARTY_MAX).map(([to, amount]) => ({ seat: to, amount: r0(clamp(amount, 0, limits.heal)) })) : [],
    ...(cut && { cut }),
    fx: (Array.isArray(raw.f) ? raw.f.slice(0, MAX.fx) : []).flatMap((f) => {
      const fx = cleanFx(f);
      return fx ? [fx] : [];
    }),
  };
}

/** Effects can ask for work that grows with these, so each has its own limit. */
const FX_LIMITS: Record<string, number> = { hits: 30, stacks: 5, sec: 12, life: 6, flightSec: 4, intervalSec: 3, tickSec: 5, radius: 700, radiusZ: 700, arcHeight: 400, targetHeight: 400, variant: 12, rangeX: 900, halfZ: 500, inner: 700, length: 900 };
const FX_MAX = 9000;

/** An effect as one player's game tells it to the others: flat numbers and short words, nothing that could hurt a page. */
function cleanFx(raw: unknown, depth = 0): Record<string, unknown> | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const entries = Object.entries(raw);
  if (entries.length > 24) return null;
  const out: Record<string, unknown> = {};
  for (const [key, v] of entries) {
    if (!/^[a-zA-Z][a-zA-Z0-9]{0,15}$/.test(key)) return null;
    if (isNum(v)) {
      const max = FX_LIMITS[key] ?? (key === 'color' ? 0xffffff : FX_MAX);
      out[key] = clamp(Math.round(v * 1000) / 1000, key in FX_LIMITS ? 0 : -max, max);
    } else if (typeof v === 'boolean') out[key] = v;
    else if (typeof v === 'string') {
      if (!/^[\w:.#-]{0,48}$/.test(v)) return null;
      out[key] = v;
    } else if (v === null) continue;
    else {
      const inner = depth < 1 ? cleanFx(v, depth + 1) : null;
      if (!inner) return null;
      out[key] = inner;
    }
  }
  return out;
}

// ---------- what everyone is told ----------

/** The run at one moment, as a game keeps it. */
export interface RaidState {
  started: boolean;
  index: number;
  phase: RaidPhase;
  elapsed: number;
  size: number;
  gathered: number;
  tries: number;
  wipeIn: number;
  /** how long it has been going on */
  sec: number;
  /** every living enemy */
  foes: RaidFoe[];
  seats: RaidSeat[];
  events: RaidEvent[];
  result: RaidResult | null;
  /** everything there is, not only what changed: whatever was known before is over */
  full: boolean;
}

const encodeShape = (s: RaidShape): number[] => {
  const head = [SHAPES.indexOf(s.kind), r0(s.x), r0(s.y)];
  if (s.kind === 'circle') return [...head, r0(s.r)];
  if (s.kind === 'ring') return [...head, r0(s.r), r0(s.inner)];
  return [...head, r2(s.ax), r2(s.ay), r0(s.kind === 'lane' ? s.length : s.r), r2(s.half)];
};
function decodeShape([kind, x, y, a, b, c, d]: number[]): RaidShape {
  const k = SHAPES[kind];
  if (k === 'circle') return { kind: k, x, y, r: a };
  if (k === 'ring') return { kind: k, x, y, r: a, inner: b };
  return k === 'lane' ? { kind: k, x, y, ax: a, ay: b, length: c, half: d } : { kind: 'fan', x, y, ax: a, ay: b, r: c, half: d };
}
const encodeAttack = (a: RaidAttack) => [a.n, a.by, RAID_LOOKS.indexOf(a.look), r2(a.left), r2(a.of), a.atk, ...encodeShape(a.shape)];
const decodeAttack = ([n, by, look, left, of, atk, ...shape]: number[]): RaidAttack => ({ n, by, look: RAID_LOOKS[look] ?? 'swing', left, of, atk, shape: decodeShape(shape) });

function encodeEvent(e: RaidEvent): unknown[] {
  switch (e.type) {
    case 'tell': return ['t', ...encodeAttack(e.attack)];
    case 'strike': return ['s', ...encodeAttack(e.attack)];
    case 'off': return ['o', e.by];
    case 'cancel': return ['x', e.by];
    case 'fell': return ['k', e.id];
    case 'enraged': return ['r', e.id];
    case 'heal': return ['g', e.seat, e.to, e.amount];
    case 'cc': return ['c', e.seat, e.id, CC_TYPES.indexOf(e.cc.type), e.cc.sec, e.cc.slowMult ?? 0.5];
    case 'cut': return ['u', e.seat, e.skillId];
    case 'fx': return ['f', e.seat, e.fx];
  }
}

/** numbers of an attack row: n, by, look, left, of, atk, then the shape (kind, x, y and its sizes) */
const SHAPE_LEN: Readonly<Record<RaidShape['kind'], number>> = { circle: 4, ring: 5, lane: 7, fan: 7 };
const attackLen = (n: number[]) => {
  const kind = isNum(n[6]) ? SHAPES[n[6]] : undefined;
  return kind ? 6 + SHAPE_LEN[kind] : Infinity;
};

function decodeEvent(row: unknown): RaidEvent | null {
  if (!Array.isArray(row) || row.length === 0) return null;
  const [type, ...v] = row as unknown[];
  const n = v as number[];
  const has = (count: number) => isRow(v, count);
  switch (type) {
    case 't': return has(attackLen(n)) ? { type: 'tell', attack: decodeAttack(n) } : null;
    case 's': return has(attackLen(n)) ? { type: 'strike', attack: decodeAttack(n) } : null;
    case 'o': return has(1) ? { type: 'off', by: n[0] } : null;
    case 'x': return has(1) ? { type: 'cancel', by: n[0] } : null;
    case 'k': return has(1) ? { type: 'fell', id: n[0] } : null;
    case 'r': return has(1) ? { type: 'enraged', id: n[0] } : null;
    case 'g': return has(3) ? { type: 'heal', seat: n[0], to: n[1], amount: n[2] } : null;
    case 'c': return has(5) ? { type: 'cc', seat: n[0], id: n[1], cc: { type: CC_TYPES[n[2]] ?? 'stun', sec: n[3], slowMult: n[4] } } : null;
    case 'u': return has(1) ? { type: 'cut', seat: n[0], skillId: String(v[1]) } : null;
    case 'f': return has(1) ? { type: 'fx', seat: n[0], fx: v[1] } : null;
    // a newer server may know more than this page
    default: return null;
  }
}

/** Tells a whole party about its run, leaving out the enemies that did not change. */
export class RaidTeller {
  private told = new Map<number, string>();
  private tries = 0;
  private full = true;

  /** The next message says everything, for someone who just came (back). */
  all() {
    this.full = true;
  }

  message(session: RaidSession): string {
    const { world } = session;
    if (world.tries !== this.tries) this.full = true;
    this.tries = world.tries;
    const { full } = this;
    this.full = false;
    if (full) this.told.clear();
    const events = session.takeEvents();
    // those still on their way were announced before this player could hear it
    if (full) for (const attack of world.attacks) if (!events.some((e) => e.type === 'tell' && e.attack.n === attack.n)) events.push({ type: 'tell', attack });
    const foes: number[][] = [];
    const looks: number[][] = [];
    const now = new Map<number, string>();
    for (const f of world.foes) {
      const row = [f.id, r0(f.x), r0(f.y), f.hp, +(f.face === 1) + 2 * +f.enraged, RAID_POSES.indexOf(f.pose)];
      // lift and lean in their own list: an older page reads the rows of six it knows and leaves the rest
      const look = [f.id, r2(f.lift ?? 0), r2(f.fall ?? 0), r2(f.reel ?? 0)];
      const text = `${row.join()}|${look.slice(1).join()}`;
      now.set(f.id, text);
      if (this.told.get(f.id) === text) continue;
      foes.push(row);
      if (look[1] !== 0 || look[2] !== 0 || look[3] !== 0) looks.push(look);
    }
    this.told = now;
    return JSON.stringify({
      type: 'raid_world',
      w: [+session.started, world.index, RAID_PHASES.indexOf(world.phase), r2(Math.min(world.elapsed, 999)), world.size, world.gathered, world.tries, r2(session.wipeIn), r0(session.sec)],
      e: some(foes),
      q: some(looks),
      p: session.players.map((s) => [s.seat, r0(s.x), r0(s.y), s.face, s.anim, r0(s.up), Math.ceil(s.hp * 100), RAID_SEAT_STATES.indexOf(s.state), s.seq, s.life, Math.ceil(s.wait)]),
      v: some(events.map(encodeEvent)),
      a: full ? 1 : undefined,
    });
  }
}

export const encodeRaidResult = (r: RaidResult) => ({ t: r.sec, z: r.size, m: r.mvp, d: r.dealt.map((d) => [d.seat, d.damage]) });
export function decodeRaidResult(raw: unknown): RaidResult | null {
  const r = raw as { t?: unknown; z?: unknown; m?: unknown; d?: unknown } | null;
  if (!r || !isNum(r.t) || !isNum(r.z) || !isNum(r.m)) return null;
  return { sec: r.t, size: clamp(r0(r.z), 1, PARTY_MAX), mvp: r.m, dealt: rows(r.d, 2, PARTY_MAX).map(([seat, damage]) => ({ seat, damage })) };
}

/** Puts one message after another together again. */
export class RaidReader {
  private foes = new Map<number, RaidFoe>();

  read(raw: Record<string, unknown>): RaidState | null {
    // a broken message is left out whole, rather than throwing in the middle of a fight
    if (!isRow(raw.w, 9) || !Array.isArray(raw.p)) return null;
    const [started, index, phase, elapsed, size, gathered, tries, wipeIn, sec] = raw.w;
    if (!RAID_STAGES[index] || !RAID_PHASES[phase]) return null;
    const full = raw.a === 1;
    if (full) this.foes.clear();
    const lean = (v: number | undefined) => clamp(v ?? 0, -Math.PI, Math.PI);
    const looks = new Map(rows(raw.q, [3, 4], 64).map(([id, lift, fall, reel]) => [id, { lift: clamp(lift, 0, 5), fall: lean(fall), reel: lean(reel) }]));
    for (const [id, x, y, hp, bits, pose] of rows(raw.e, 6, 64)) {
      const kind = RAID_STAGES[Math.floor(id / 10)]?.spawns[id % 10]?.[0];
      const look = looks.get(id) ?? { lift: 0, fall: 0, reel: 0 };
      if (kind) this.foes.set(id, { id, kind, x, y, hp, maxHp: 1, face: bits & 1 ? 1 : -1, enraged: (bits & 2) > 0, pose: RAID_POSES[pose] ?? 'still', ...look });
    }
    const events = (Array.isArray(raw.v) ? raw.v : []).map(decodeEvent).filter((e) => e !== null);
    for (const e of events) if (e.type === 'fell') this.foes.delete(e.id);
    return {
      started: started === 1, index, phase: RAID_PHASES[phase], elapsed, size, gathered, tries, wipeIn, sec, full, events, result: null,
      foes: [...this.foes.values()].map((f) => ({ ...f, maxHp: raidEnemyStats(f.kind, size).hp })),
      // a seat row of an older server may end before `life` and `wait`
      seats: raw.p.filter((r): r is number[] => isRow(r, 9)).map(([seat, x, y, face, anim, up, hp, state, seq, life, wait]) => ({
        seat, x, y, face: side(face), anim, up, hp: hp / 100, state: RAID_SEAT_STATES[state] ?? 'away', seq, life: isNum(life) ? life : 0, wait: isNum(wait) ? wait : 0,
      })),
    };
  }
}

/** The same, for a run on this very device. */
export function raidStateOf(session: RaidSession, full: boolean): RaidState {
  const { world } = session;
  return {
    started: session.started, index: world.index, phase: world.phase, elapsed: world.elapsed, size: world.size, gathered: world.gathered,
    tries: world.tries, wipeIn: session.wipeIn, sec: session.sec, foes: world.foes, seats: session.players, events: session.takeEvents(), result: session.result, full,
  };
}
