/**
 * The page's copy of the ranch. The server says only what changed; hunger, meals, growth and deaths in between follow
 * from the shared rules, so every page shows the same ranch without being told anything all the time.
 */
import {
  advanceRanch, emptyRanch, ranchClock,
  type RanchGone, type RanchHold, type RanchMessage, type RanchSack, type RanchWorld,
} from '@moratorium/shared';

const REWORK_MS = 200;

export class RanchMirror {
  /** False until the ranch was told once. */
  ready = false;
  readonly holds = new Map<string, RanchHold>();
  readonly sacks = new Map<string, RanchSack>();
  /** Why animals that are no longer there left. The scene takes entries out as it shows them. */
  readonly gone = new Map<string, RanchGone>();
  private world_: RanchWorld = emptyRanch(0);
  /** Server time minus this page's own clock. */
  private offset = 0;
  private readonly listeners = new Set<(m: RanchMessage) => void>();

  constructor(private readonly ownClock: () => number = () => performance.now()) {}

  /** The server's clock. It stands still for the ranch itself while it is paused; see `at`. */
  now(): number {
    return this.ownClock() + this.offset;
  }

  /** The moment to show the ranch at. */
  at(): number {
    return ranchClock(this.world_, this.now());
  }

  world(): RanchWorld {
    const at = this.at();
    // The result is a starting point as good as what the server sent, so work never piles up.
    if (at - this.world_.at >= REWORK_MS) this.world_ = advanceRanch(this.world_, at).world;
    return this.world_;
  }

  listen(on: (m: RanchMessage) => void): () => void {
    this.listeners.add(on);
    return () => this.listeners.delete(on);
  }

  /** The ranch was left. Until it is told again, nothing old may be shown. */
  clear() {
    this.ready = false;
    this.world_ = emptyRanch(0);
    this.holds.clear();
    this.sacks.clear();
    this.gone.clear();
  }

  apply(m: RanchMessage) {
    if ('now' in m) {
      const offset = m.now - this.ownClock();
      // A message can only be late, never early: the quickest one is closest to the server's clock.
      this.offset = m.type === 'ranch_state' ? offset : Math.max(this.offset, offset);
    }
    if (m.type === 'ranch_state') {
      this.ready = true;
      this.world_ = m.world;
      this.holds.clear();
      for (const h of m.holds) this.holds.set(h.animalId, h);
      this.sacks.clear();
      for (const s of m.sacks) this.sacks.set(s.by, s);
    } else if (!this.ready && (m.type === 'ranch_change' || m.type === 'ranch_anchor' || m.type === 'ranch_hold' || m.type === 'ranch_sack')) {
      return; // Belongs to a ranch this page has not been told about.
    } else if (m.type === 'ranch_change') {
      const changed = new Map(m.animals.map((a) => [a.id, a]));
      const gone = new Set(m.gone.map((g) => g.id));
      for (const g of m.gone) this.gone.set(g.id, g.why);
      const kept = this.world_.animals.filter((a) => !gone.has(a.id)).map((a) => {
        const next = changed.get(a.id);
        changed.delete(a.id);
        return next ?? a;
      });
      this.world_ = { at: m.at, pausedAt: m.pausedAt, food: m.food, animals: [...kept, ...changed.values()] };
    } else if (m.type === 'ranch_anchor') {
      this.world_ = { ...this.world_, animals: this.world_.animals.map((a) => (m.anchors[a.id] ? { ...a, anchor: m.anchors[a.id] } : a)) };
    } else if (m.type === 'ranch_hold') {
      for (const [id, h] of this.holds) if (h.by === m.hold.by) this.holds.delete(id);
      this.holds.set(m.hold.animalId, m.hold);
    } else if (m.type === 'ranch_sack') {
      if (m.sack) this.sacks.set(m.by, m.sack);
      else this.sacks.delete(m.by);
    }
    for (const on of this.listeners) on(m);
  }
}
