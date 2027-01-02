import {
  encodeAct,
  type OwedKill,
  type CombatWorld,
  type DungeonHitMeta,
  type PartyAct,
  type PartyEvent,
  type PartySize,
  type PartyWorldState,
  type Seat,
  type SeatView,
  type SkillCrowdControl,
  type WorldEnemy,
  type WorldStart,
} from '@moratorium/shared';

/** The shown moment lies this far behind the newest news, so there is almost always a next state to move toward. */
const SHOW_DELAY_MS = 150;
/** After a gap longer than this, old strikes and effects are skipped. Rewards come separately (OwedKill). */
const STALE_MS = 1000;
const BUFFER_MAX = 50;

type Own = Pick<PartyAct, 'x' | 'y' | 'facing' | 'moving' | 'hp' | 'down' | 'reviveMs'>;
type Deeds = Pick<PartyAct, 'hits' | 'ccs' | 'moves' | 'casts' | 'attacks' | 'heal'>;

const nothing = (): Deeds => ({ hits: [], ccs: [], moves: [], casts: [], attacks: 0, heal: 0 });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Goes on across runs: the server echoes it, and an echo of an earlier run must not confirm newer hits. */
let seq = 0;

/**
 * A matched party's dungeon, which the server runs (docs/18-party-combat.md). Shows it smoothly between the
 * server's states and collects what this player does. Own hits count at once and are confirmed later.
 */
export class SharedWorld implements CombatWorld {
  enemies: WorldEnemy[] = [];
  seats: SeatView[] = [];
  scrollX = 0;
  stage = 1;
  bossCountdown = 10;
  size: PartySize = 1;
  speed: 1 | 2 = 1;
  /** False until the server's first state. */
  ready = false;
  /** Seconds of play without news. */
  silentSec = 0;

  /** [0] is the state being shown, the rest lie ahead of it. */
  private states: PartyWorldState[] = [];
  private walking = true;
  /** This device's clock minus the server's, by the quickest message. */
  private clock = Infinity;
  private unconfirmed: Array<{ seq: number; id: string; damage: number }> = [];
  private deeds = nothing();
  /** Told by the server but not shown yet. */
  private kills: OwedKill[] = [];
  private lastKill = 0;
  /** Everything up to here was handed out by `dueKills`. */
  private paid = 0;

  constructor(
    private readonly seat: Seat,
    private readonly send: (message: object) => boolean,
  ) {}

  get advancing(): boolean {
    return this.walking || this.enemies.length === 0;
  }

  receive(state: PartyWorldState) {
    const now = performance.now();
    const last = this.states[this.states.length - 1];
    if (last && state.t <= last.t) return;
    // Slowly forgets the quickest delivery, in case the connection got slower for good.
    this.clock = Math.min(this.clock + 0.5, now - state.t);
    this.silentSec = 0;
    if (!last) this.events.push(...state.events);
    this.states.push(state);
    if (this.states.length > BUFFER_MAX) this.next();
    this.ready = true;
  }

  private events: PartyEvent[] = [];

  private next(skip = false) {
    this.states.shift();
    if (!skip) this.events.push(...this.states[0].events);
  }

  receiveKills(kills: OwedKill[]) {
    for (const kill of kills) {
      // The server repeats them until it hears that they were paid.
      if (kill.n <= this.lastKill) continue;
      this.lastKill = kill.n;
      this.kills.push(kill);
    }
  }

  /** Kills to be rewarded now, each once: at the moment they are shown, or `all` of them. */
  dueKills(all = false): OwedKill[] {
    const shown = performance.now() - this.clock - SHOW_DELAY_MS;
    const count = all ? this.kills.length : this.kills.findIndex((k) => k.t > shown);
    const due = this.kills.splice(0, count < 0 ? this.kills.length : count);
    if (due.length) this.paid = Math.max(this.paid, due[due.length - 1].n);
    return due;
  }

  /** The newest kill the server told of, paid or not. */
  get lastKillN(): number {
    return this.lastKill;
  }

  /** Every kill up to here was handed out. */
  get paidN(): number {
    return this.paid;
  }

  /**
   * Kills up to `n` were paid another way (a summary of the time away), so they are not paid again when told. The
   * server stops telling them with the next message, and forgets them once a save includes them.
   */
  skipTo(n: number) {
    this.lastKill = Math.max(this.lastKill, n);
    this.paid = Math.max(this.paid, n);
  }

  /** Moves the shown moment on and returns what happened in it. */
  step(realDt: number): PartyEvent[] {
    this.silentSec += realDt;
    if (!this.states.length) return [];
    const now = performance.now() - this.clock - SHOW_DELAY_MS;
    while (this.states.length > 1 && this.states[1].t <= now) this.next(now - this.states[1].t > STALE_MS);

    const [a, b = a] = this.states;
    const k = b === a ? 0 : Math.max(0, Math.min(1, (now - a.t) / (b.t - a.t)));
    this.stage = a.stage;
    this.bossCountdown = a.bossCountdown;
    this.walking = a.advancing;
    this.size = a.size;
    this.speed = a.speed;
    this.scrollX = mix(a.scrollX, b.scrollX, k);
    this.seats = a.seats.map((s) => {
      const to = b.seats.find((o) => o.seat === s.seat) ?? s;
      return { ...s, x: mix(s.x, to.x, k), y: mix(s.y, to.y, k) };
    });

    const confirmed = a.seats.find((s) => s.seat === this.seat)?.seq ?? 0;
    this.unconfirmed = this.unconfirmed.filter((h) => h.seq > confirmed);
    const sinceA = (Math.max(0, now - a.t) / 1000) * a.speed;
    this.enemies = a.enemies.flatMap((e) => {
      const to = b.enemies.find((o) => o.id === e.id) ?? e;
      const hp = this.unconfirmed.reduce((left, h) => (h.id === e.id ? left - h.damage : left), e.hp);
      if (hp <= 0) return [];
      const telegraph = e.telegraph && { ...e.telegraph, left: Math.max(0.01, e.telegraph.left - sinceA) };
      return [{
        ...e, hp, telegraph, x: mix(e.x, to.x, k), y: mix(e.y, to.y, k), lift: mix(e.lift, to.lift, k),
        fall: mix(e.fall ?? 0, to.fall ?? 0, k), reel: mix(e.reel ?? 0, to.reel ?? 0, k),
      }];
    });
    return this.events.splice(0);
  }

  setSpeed(speed: 1 | 2) {
    this.send({ type: 'party_speed', speed });
  }

  hit(id: string, damage: number, heavy: boolean, crit: boolean, fromX: number, meta?: DungeonHitMeta) {
    const en = this.enemies.find((e) => e.id === id);
    if (!en) return;
    this.deeds.hits.push({ ...meta, id, damage, heavy, crit, fromX });
    this.unconfirmed.push({ seq: seq + 1, id, damage });
    en.hp = Math.max(0, en.hp - damage);
    // Out of the way at once; its reward comes with the server's word.
    if (en.hp <= 0) this.enemies = this.enemies.filter((e) => e !== en);
  }

  applyCc(id: string, cc: SkillCrowdControl) {
    this.deeds.ccs.push({ id, cc });
  }

  moveEnemy(id: string, x: number, y: number) {
    this.deeds.moves.push({ id, x, y });
  }

  cast(skillId: string, x: number, y: number, facing: 1 | -1) {
    this.deeds.casts.push({ skillId, x, y, facing });
  }

  attack() {
    this.deeds.attacks += 1;
  }

  heal(share: number) {
    this.deeds.heal += share;
  }

  /** Tells the server what this player did since the last time. */
  tell(own: Own) {
    // Kept for the next time when there is no connection.
    if (this.send(encodeAct({ seq: ++seq, ...own, ...this.deeds, paid: this.paid }))) this.deeds = nothing();
  }

  /** The others are gone: rewards still under way, and where to continue alone. */
  finish(): { events: PartyEvent[]; kills: OwedKill[]; start: WorldStart | undefined } {
    const end = this.states[this.states.length - 1]?.t ?? 0;
    while (this.states.length > 1) this.next(end - this.states[1].t > STALE_MS);
    const [last] = this.states;
    return { events: this.events.splice(0), kills: this.dueKills(true), start: last && { stage: last.stage, bossCountdown: last.bossCountdown, enemies: last.enemies } };
  }
}
