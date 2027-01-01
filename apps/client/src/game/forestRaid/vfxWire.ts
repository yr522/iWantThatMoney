import { GROUND_DEPTH_RATIO } from '@moratorium/shared';
import type { SkillVfxEvent } from '../skillRuntime';

/** Effects on their way to the others' screens and back: what hangs on the caster's game is left out and made anew there. */

type Ev<K extends SkillVfxEvent['kind']> = Extract<SkillVfxEvent, { kind: K }>;
type Plain = Record<string, unknown>;
const tidy = (v: unknown): unknown => {
  if (typeof v === 'number') return Math.round(v * 100) / 100;
  if (typeof v !== 'object' || v === null) return v;
  return Object.fromEntries(Object.entries(v).filter(([, it]) => it !== undefined && typeof it !== 'function').map(([key, it]) => [key, tidy(it)]));
};

export class VfxOut {
  private list: unknown[] = [];
  private live: Array<{ n: number; held?: () => boolean; decoy?: Ev<'zone'>['decoy']; told: string; left: number }> = [];
  private readonly steered = new Map<string, Plain>();
  private no = 0;

  add(ev: SkillVfxEvent) {
    const out = tidy(ev) as Plain;
    const cast = ev.kind === 'cast' ? ev : null;
    const zone = ev.kind === 'zone' ? ev : null;
    if (cast?.follow) out.along = true;
    if (zone?.standing) out.stand = true;
    if (cast?.stillHeld || zone?.decoy) {
      out.live = ++this.no;
      this.live.push({ n: this.no, held: cast?.stillHeld, decoy: zone?.decoy, told: '', left: zone ? zone.sec + 1 : 12 });
    }
    this.list.push(out);
  }

  cancel(tag: string) {
    this.steered.delete(tag);
    this.list.push({ kind: 'cancel', vfxTag: tag });
  }

  steer(tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number) {
    this.steered.set(tag, tidy({ kind: 'at', vfxTag: tag, x, y, groundY, vx, groundVy }) as Plain);
  }

  /** What to tell now, at most `max`; the rest waits. `sec`: since the last time. */
  take(max: number, sec: number): unknown[] {
    for (const l of this.live) {
      l.left -= sec;
      if (l.held && !l.held()) {
        this.list.push({ kind: 'let', live: l.n });
        l.left = 0;
      } else if (l.decoy) {
        const { blows, end } = l.decoy();
        const now = `${blows} ${end}`;
        if (now !== l.told) this.list.push({ kind: 'decoy', live: l.n, blows, ...(end && { end }) });
        l.told = now;
        if (end) l.left = 0;
      }
    }
    this.live = this.live.filter((l) => l.left > 0);
    this.list.push(...this.steered.values());
    this.steered.clear();
    return this.list.splice(0, max);
  }

  clear() {
    this.list = [];
    this.live = [];
    this.steered.clear();
  }
}

interface Shower {
  show(ev: SkillVfxEvent): void;
  cancel(tag: string): void;
  sync(tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number): void;
}
type Where = () => { x: number; y: number };
type Shot = Record<'x' | 'y' | 'groundY' | 'vx' | 'groundVy', number>;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** What an effect of each kind cannot do without. */
const NEEDS: Record<SkillVfxEvent['kind'], readonly string[]> = {
  cast: ['hits', 'intervalSec', 'color'],
  projectile: ['groundY', 'vx', 'life'],
  lob: ['toX', 'toY', 'flightSec', 'arcHeight', 'radius'],
  impact: [],
  expire: [],
  bloom: ['stacks'],
  zone: ['radius', 'radiusZ', 'sec'],
  scatter: ['radius', 'toX'],
};

/** The effects of one other player. */
export class VfxIn {
  private readonly live = new Map<number, { held: boolean; decoy: ReturnType<NonNullable<Ev<'zone'>['decoy']>> }>();
  private readonly shots = new Map<string, { now: Shot; to: Shot }>();

  /** `nearest`: whoever stands closest to this spot; a heal's light goes along with them. */
  constructor(private readonly seat: number, private readonly shower: Shower, private readonly caster: Where, private readonly nearest: (x: number, y: number) => Where) {}

  hear(raw: unknown) {
    const fx = raw as Plain;
    const tag = typeof fx.vfxTag === 'string' ? `s${this.seat}:${fx.vfxTag}` : undefined;
    if (fx.kind === 'cancel') {
      if (!tag) return;
      this.shots.delete(tag);
      this.shower.cancel(tag);
    } else if (fx.kind === 'at') {
      if (!tag || ![fx.x, fx.y, fx.groundY, fx.vx, fx.groundVy].every(isNum)) return;
      const to = fx as unknown as Shot;
      const shot = this.shots.get(tag);
      if (shot) shot.to = to;
      else this.shots.set(tag, { now: { ...to }, to });
    } else if (fx.kind === 'let') {
      const l = this.live.get(Number(fx.live));
      if (l) l.held = false;
    } else if (fx.kind === 'decoy') {
      const l = this.live.get(Number(fx.live));
      if (!l) return;
      l.decoy.blows = isNum(fx.blows) ? fx.blows : 0;
      l.decoy.end = fx.end === 'broken' || fx.end === 'over' ? fx.end : null;
    } else this.cast(fx, tag);
  }

  private cast(fx: Plain, tag: string | undefined) {
    const needs = NEEDS[fx.kind as SkillVfxEvent['kind']];
    if (!needs || ![fx.x, fx.y, ...needs.map((key) => fx[key])].every(isNum)) return;
    if (fx.kind === 'cast' && typeof (fx.hitbox as Plain | undefined)?.rangeX !== 'number') return;
    const { live, along, stand, ...ev } = fx;
    const x = fx.x as number;
    const y = fx.y as number;
    if (tag) ev.vfxTag = tag;
    if (along) {
      const who = fx.vfxId === 'priest_heal_light' ? this.nearest(x, y) : this.caster;
      ev.follow = () => {
        const at = who();
        return { x: at.x - x, y: (at.y - y) * GROUND_DEPTH_RATIO };
      };
    }
    if (stand) {
      ev.standing = () => {
        const at = this.caster();
        const p = { x: at.x - x, y: (at.y - y) * GROUND_DEPTH_RATIO };
        return Math.hypot(p.x, p.y) <= (fx.radius as number) ? p : null;
      };
    }
    if (isNum(live)) {
      const state = { held: true, decoy: { blows: 0, end: null } as ReturnType<NonNullable<Ev<'zone'>['decoy']>> };
      if (this.live.size > 24) this.live.delete(this.live.keys().next().value!);
      this.live.set(live, state);
      if (fx.kind === 'cast') ev.stillHeld = () => state.held;
      else ev.decoy = () => state.decoy;
    }
    this.shower.show(ev as unknown as SkillVfxEvent);
  }

  step(dt: number) {
    const part = Math.min(1, dt * 14);
    for (const [tag, { now, to }] of this.shots) {
      for (const key of Object.keys(now) as Array<keyof Shot>) if (isNum(now[key])) now[key] += (to[key] - now[key]) * part;
      this.shower.sync(tag, now.x, now.y, now.groundY, now.vx, now.groundVy);
    }
    if (this.shots.size > 12) this.shots.delete(this.shots.keys().next().value!);
  }

  clear() {
    this.live.clear();
    this.shots.clear();
  }
}
