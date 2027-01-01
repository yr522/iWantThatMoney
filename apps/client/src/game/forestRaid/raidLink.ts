import { RaidSession, raidStateOf, type RaidAct, type RaidEvent, type RaidState } from '@moratorium/shared';

/** Where the run is going on: on the server for everyone, or right here. */
export interface RaidLink {
  /** This player's place in the party. */
  readonly seat: number;
  /** How quickly what is drawn follows what is told, per second. */
  readonly follow: number;
  /** Seconds between two messages. */
  readonly pace: number;
  /** What was told since the last time, in order. */
  take(dt: number): RaidState[];
  /** False when it cannot be told right now; the same act then grows until it can. */
  send(act: RaidAct): boolean;
  skipFilm?(): void;
}

/** A run of one, on this device. */
export class LocalRaid implements RaidLink {
  readonly seat = 0;
  readonly follow = 60;
  readonly pace = 0;
  private full = true;

  constructor(readonly session = new RaidSession([0])) {}

  take(dt: number): RaidState[] {
    this.session.step(dt);
    const { full } = this;
    this.full = false;
    return [raidStateOf(this.session, full)];
  }

  send(act: RaidAct): boolean {
    this.session.hear(0, act);
    return true;
  }

  skipFilm() {
    this.session.skipFilm();
  }

  /** Starts a part over, with everyone back in place; `size`: as strong as for so many. */
  jump(index: number, size = this.session.world.size) {
    const { world } = this.session;
    world.restart(index);
    world.resize(size);
    this.session.result = null;
    this.session.sec = 0;
  }
}

/** Five seconds of news. */
const MAX_TOLD = 50;
/** Older than this it was heard while nothing was drawn: effects and pictures of then are not caught up on. */
const STALE_SEC = 0.5;

/** The server's run; the messages wait here until the next picture. */
export class NetRaid implements RaidLink {
  readonly follow = 13;
  readonly pace = 0.1;
  private told: Array<{ state: RaidState; at: number }> = [];

  constructor(readonly seat: number, readonly send: (act: RaidAct) => boolean) {}

  hear(state: RaidState) {
    // a tab in the background draws nothing for a while: only what is true now matters then
    if (state.full) this.told = [];
    this.told.push({ state, at: performance.now() });
    if (this.told.length > MAX_TOLD) this.told.shift();
  }

  take(): RaidState[] {
    const now = performance.now();
    return this.told.splice(0).map(({ state, at }) => {
      const age = (now - at) / 1000;
      if (age < STALE_SEC) return state;
      // blows announced since then have come closer, or landed already
      const events = state.events.flatMap((e): RaidEvent[] => {
        if (e.type === 'fx' || e.type === 'cut') return [];
        return e.type === 'tell' ? [{ ...e, attack: { ...e.attack, left: e.attack.left - age } }] : [e];
      });
      return { ...state, events };
    });
  }
}
