import type { SkillVfxEvent } from '../skillRuntime';

/**
 * The stage goes dark while an ultimate plays: a veil drawn between the 3D scene and the skill effects, so that the
 * effects (and their bloom) stay at full brightness over a dimmed map. Pure logic here; SolarisVfx3D draws it.
 */

/** Combat px: someone else's ultimate this close darkens this screen too. */
export const ULTIMATE_DIM_RANGE = 1400;
export const ULTIMATE_DIM_FADE_IN = 0.18;
export const ULTIMATE_DIM_FADE_OUT = 0.45;
/** How dark the veil is at full strength, in the middle of the screen and at its rim. */
export const ULTIMATE_DIM_OPACITY = { center: 0.52, edge: 0.64 } as const;

/** At most this many ultimates are followed at once; more would not make it any darker. */
export const MAX_ACTIVE_DIMS = 16;
/**
 * Seconds in which a second trigger with the same key is the same ultimate arriving again (a raid ally's cut-in and
 * its effect come apart), not a new one. Shorter than any ultimate's cooldown.
 */
export const ULTIMATE_DIM_DEDUPE_SEC = 2.5;

/** How long each ultimate darkens the stage, by the skill id (for the cut-in) and the effect that plays it. */
const ULTIMATES = [
  { skillId: 'knight_sunrise', vfxId: 'knight_sunrise', kind: 'cast', sec: 3.7 },
  // capped on purpose: the rose window plays for 7.35 s (ROSE_WINDOW_SEC.shatter 6.85 s + its 0.5 s fade), but a stage dark for over 7 s hides
  // the fight; the veil lifts once the cathedral has risen and the window itself keeps glowing over a lit field
  { skillId: 'mage_rose_cathedral', vfxId: 'mage_rose_cathedral', kind: 'zone', sec: 3.6 },
  // only the drawing of the bow: the arrow itself ('projectile') and its hits ('impact') share the id
  { skillId: 'archer_heart_pierce', vfxId: 'archer_pierce', kind: 'cast', sec: 1.55 },
  { skillId: 'priest_soul_judgment', vfxId: 'priest_soul_judgment', kind: 'zone', sec: 4.1 },
] as const;

/** Seconds this effect darkens the stage for; 0 when it is not the start of an ultimate. */
export function ultimateDimDuration(ev: SkillVfxEvent): number {
  if (!('vfxId' in ev)) return 0;
  for (const u of ULTIMATES) if (u.vfxId === ev.vfxId && u.kind === ev.kind) return u.sec;
  return 0;
}

/** The same by the skill's own id, for when only the cut-in of someone's ultimate arrives. */
export function ultimateDimDurationBySkillId(skillId: string): number {
  for (const u of ULTIMATES) if (u.skillId === skillId) return u.sec;
  return 0;
}

export function isWithinUltimateDimRange(fromX: number, fromY: number, toX: number, toY: number, zStretch = 1.35): boolean {
  return Math.hypot(fromX - toX, (fromY - toY) * zStretch) <= ULTIMATE_DIM_RANGE;
}

interface Entry {
  elapsed: number;
  duration: number;
  key?: string;
}

/** 0 to 1 for one ultimate `e` seconds into its `d`. Shorter than both fades, both shrink alike: it never jumps. */
function envelope(e: number, d: number): number {
  if (e <= 0 || e >= d) return 0;
  const squeeze = Math.min(1, d / (ULTIMATE_DIM_FADE_IN + ULTIMATE_DIM_FADE_OUT));
  const fadeIn = ULTIMATE_DIM_FADE_IN * squeeze;
  const fadeOut = ULTIMATE_DIM_FADE_OUT * squeeze;
  if (e < fadeIn) {
    const u = e / fadeIn;
    return 1 - (1 - u) * (1 - u);
  }
  if (e > d - fadeOut) {
    const k = (d - e) / fadeOut;
    return k * k * (3 - 2 * k);
  }
  return 1;
}

/** How dark the stage is now. Several ultimates at once are as dark as the darkest of them, never darker. */
export class UltimateStageDim {
  private entries: Entry[] = [];
  private current = 0;

  get level(): number {
    return this.current;
  }

  get active(): boolean {
    return this.entries.length > 0;
  }

  /** How many ultimates are followed now. */
  get activeCount(): number {
    return this.entries.length;
  }

  /**
   * Starts from 0 and rises with the next updates. `key` (say, the caster): one with the same key started less than
   * `ULTIMATE_DIM_DEDUPE_SEC` ago is this same ultimate, and it is not started twice.
   */
  trigger(durationSec: number, key?: string) {
    if (!Number.isFinite(durationSec) || durationSec <= 0) return;
    if (key !== undefined && this.entries.some((e) => e.key === key && e.elapsed < ULTIMATE_DIM_DEDUPE_SEC)) return;
    if (this.entries.length >= MAX_ACTIVE_DIMS) {
      // the faintest goes first, then the one about to end: a veil already whole is never swapped for one still rising
      let out = 0;
      let outLevel = envelope(this.entries[0].elapsed, this.entries[0].duration);
      for (let i = 1; i < this.entries.length; i++) {
        const a = this.entries[i];
        const b = this.entries[out];
        const level = envelope(a.elapsed, a.duration);
        if (level < outLevel || (level === outLevel && a.duration - a.elapsed < b.duration - b.elapsed)) {
          out = i;
          outLevel = level;
        }
      }
      this.entries.splice(out, 1);
    }
    this.entries.push({ elapsed: 0, duration: durationSec, key });
  }

  update(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    let level = 0;
    const kept: Entry[] = [];
    for (const entry of this.entries) {
      entry.elapsed += dt;
      if (entry.elapsed >= entry.duration) continue;
      kept.push(entry);
      level = Math.max(level, envelope(entry.elapsed, entry.duration));
    }
    this.entries = kept;
    this.current = Math.min(1, level);
  }

  clear() {
    this.entries = [];
    this.current = 0;
  }
}
