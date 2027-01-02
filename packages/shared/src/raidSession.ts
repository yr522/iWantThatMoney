import { RaidWorld, type RaidTarget, type RaidWorldEvent } from './raidWorld.js';
import type { RaidAct } from './raidWire.js';

/**
 * One party's run through the forest trail (docs/41-forest-raid.md): takes in what everyone does, moves the enemies and
 * counts who did how much. The server runs it for everybody online; the demo and the trail's own page run it themselves.
 * Players work out their own damage and whether a blow reached them, as in the automatic dungeon.
 */

/** Someone who fell gets up again after this long while another one still stands. */
export const RAID_REVIVE_SEC = 10;
export const RAID_REVIVE_HP = 0.5;
/** After everyone fell, the part starts over this much later. */
export const RAID_WIPE_SEC = 3;
/** Nobody waits longer than this for the others' game to load. */
export const RAID_LOAD_WAIT_SEC = 25;
/** Connected but silent for this long (another tab, a sleeping computer): enemies leave them alone. */
const SILENT_SEC = 3;

/** `loading`: not here yet. `away`: silent or without a connection. */
export type RaidSeatState = 'loading' | 'fighting' | 'down' | 'away';
export const RAID_SEAT_STATES: readonly RaidSeatState[] = ['loading', 'fighting', 'down', 'away'];

export interface RaidSeat {
  seat: number;
  x: number;
  y: number;
  face: 1 | -1;
  anim: number;
  /** how high the feet are */
  up: number;
  hp: number;
  state: RaidSeatState;
  /** the last message of theirs that counts here already */
  seq: number;
  /** goes up each time they get up again; a fall belongs to one life */
  life: number;
  /** until they get up, while down */
  wait: number;
}

interface Seat extends RaidSeat {
  silent: number;
  dealt: number;
  down: boolean;
}

/** What a player did, for the others' screens. `fx`: an effect, already checked. */
export type RaidSeatEvent =
  | { type: 'heal'; seat: number; to: number; amount: number }
  | { type: 'cc'; seat: number; id: number; cc: RaidAct['ccs'][number]['cc'] }
  | { type: 'cut'; seat: number; skillId: string }
  | { type: 'fx'; seat: number; fx: unknown };
export type RaidEvent = RaidWorldEvent | RaidSeatEvent;

export interface RaidResult {
  sec: number;
  /** how many were there at the end */
  size: number;
  dealt: Array<{ seat: number; damage: number }>;
  /** whoever did the most damage */
  mvp: number;
}

export class RaidSession {
  readonly world: RaidWorld;
  started = false;
  result: RaidResult | null = null;
  private readonly seats = new Map<number, Seat>();
  private events: RaidEvent[] = [];
  private loading = 0;
  /** how long it has been going on */
  sec = 0;
  private wipe = 0;

  constructor(seats: readonly number[], random?: () => number) {
    for (const seat of seats) {
      this.seats.set(seat, {
        seat, x: 0, y: 0, face: 1, anim: 0, up: 0, hp: 1, state: 'loading', seq: 0, life: 0, wait: 0, silent: 0, dealt: 0, down: false,
      });
    }
    this.world = new RaidWorld(seats.length, random);
  }

  get players(): RaidSeat[] {
    return [...this.seats.values()];
  }

  /** until the part starts over, while nobody stands */
  get wipeIn(): number {
    return this.wipe;
  }

  takeEvents(): RaidEvent[] {
    return [...this.events.splice(0), ...this.world.takeEvents()];
  }

  hear(seat: number, act: RaidAct) {
    const s = this.seats.get(seat);
    if (!s) return;
    s.silent = 0;
    s.seq = act.seq;
    Object.assign(s, { x: act.x, y: act.y, face: act.face, anim: act.anim, up: act.up });
    if (s.state === 'loading' || s.state === 'away') s.state = s.down ? 'down' : 'fighting';
    // a message from before they got up says nothing about this life
    const fallen = s.down;
    if (act.life === s.life && !s.down) {
      s.hp = act.hp;
      if (act.down) {
        s.down = true;
        s.hp = 0;
        s.state = 'down';
        s.wait = RAID_REVIVE_SEC;
      }
    }
    if (!this.started || this.result) return;
    if (!fallen) {
      // what they still did before falling counts
      for (const h of act.hits) s.dealt += this.world.hit(h.id, h.damage, h.meta);
      for (const { id, cc } of act.ccs) {
        this.world.applyCc(id, cc, act.x);
        this.events.push({ type: 'cc', seat, id, cc });
      }
      for (const id of act.holds) this.world.hold(id, 0.35);
      for (const m of act.moves) this.world.move(m.id, m.x, m.y);
      for (const h of act.heals) if (h.seat !== seat && this.seats.has(h.seat)) this.events.push({ type: 'heal', seat, to: h.seat, amount: h.amount });
      if (act.cut) this.events.push({ type: 'cut', seat, skillId: act.cut });
    }
    for (const fx of act.fx) this.events.push({ type: 'fx', seat, fx });
    this.finish();
  }

  /** The connection is gone; they may come back. */
  lose(seat: number) {
    const s = this.seats.get(seat);
    if (s && s.state !== 'loading') s.state = 'away';
  }

  /** They are back, or their game has started over: what it knows begins with this. */
  greet(seat: number) {
    const s = this.seats.get(seat);
    if (s) s.seq = 0;
  }

  leave(seat: number) {
    if (!this.seats.delete(seat) || this.seats.size === 0) return;
    if (!this.result) this.world.resize(this.seats.size);
  }

  /** Skips what nobody has to watch; only for someone playing by themselves. */
  skipFilm() {
    if (this.seats.size === 1) this.world.elapsed = Math.max(this.world.elapsed, 99);
  }

  step(dt: number) {
    const all = [...this.seats.values()];
    for (const s of all) {
      s.silent += dt;
      if (s.silent > SILENT_SEC && (s.state === 'fighting' || s.state === 'down')) s.state = 'away';
    }
    if (!this.started) {
      const here = all.filter((s) => s.state !== 'loading').length;
      if (here > 0) this.loading += dt;
      this.started = here === all.length || this.loading >= RAID_LOAD_WAIT_SEC;
      if (!this.started) return;
    }
    const standing = all.filter((s) => s.state === 'fighting');
    const fallen = all.filter((s) => s.down);
    if (this.result) {
      // it is over: nobody stays down, nothing starts again, and the boss goes whoever is looking
      for (const s of fallen) this.raise(s, RAID_REVIVE_HP);
      this.wipe = 0;
      this.world.step(dt, standing.map(({ seat, x, y }): RaidTarget => ({ seat, x, y })));
      return;
    }
    // nobody is looking: it waits for them
    if (!standing.length && !all.some((s) => s.state === 'down')) return;
    this.sec += dt;
    if (standing.length) {
      this.wipe = 0;
      for (const s of fallen) {
        s.wait -= dt;
        if (s.wait <= 0) this.raise(s, RAID_REVIVE_HP);
      }
    } else {
      this.wipe = this.wipe > 0 ? this.wipe - dt : RAID_WIPE_SEC;
      if (this.wipe <= 0) {
        this.wipe = 0;
        this.world.restart();
        for (const s of this.seats.values()) this.raise(s, 1);
      }
    }
    this.world.step(dt, standing.map(({ seat, x, y }): RaidTarget => ({ seat, x, y })));
    this.finish();
  }

  private raise(s: Seat, hp: number) {
    s.life += 1;
    s.down = false;
    s.hp = hp;
    s.wait = 0;
    if (s.state === 'down') s.state = 'fighting';
  }

  private finish() {
    if (this.result || this.world.index !== 3 || this.world.phase !== 'fight' || this.world.foes.length) return;
    const dealt = [...this.seats.values()].map(({ seat, dealt: damage }) => ({ seat, damage })).sort((a, b) => b.damage - a.damage || a.seat - b.seat);
    this.result = { sec: Math.round(this.sec), size: this.seats.size, dealt, mvp: dealt[0].seat };
  }
}
