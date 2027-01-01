/**
 * The pale bar behind an HP bar that shows what was just lost. After the first loss it waits a moment, then drains
 * smoothly to the current HP. Losses that come while it drains do not start the wait again, so a flurry of blows
 * never stalls it. A rise (a refill, a correction from the server) and reduced motion are shown at once.
 */
export const HP_TRAIL_HOLD_SEC = 0.12;
/** seconds for the gap to shrink by 1/e: about 0.35 s to close */
const HP_TRAIL_TAU_SEC = 0.1;
/** a gap smaller than this (share of the bar) has been caught up */
const HP_TRAIL_EPS = 0.002;
/** a long frame (a tab in the background) moves it no further than this */
const MAX_STEP_SEC = 0.1;

let reducedMotion: MediaQueryList | null | undefined;

export function prefersReducedMotion(): boolean {
  if (reducedMotion === undefined) {
    reducedMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  }
  return !!reducedMotion?.matches;
}

export class HpTrail {
  private value: number;
  private hold = 0;
  private draining = false;

  constructor(start = 1) {
    this.value = start;
  }

  get shown(): number {
    return this.value;
  }

  /** Moves toward `target` (share of the bar) over `dt` seconds and returns where the pale bar is now. */
  step(target: number, dt: number, instant = prefersReducedMotion()): number {
    if (instant || target >= this.value) return this.snap(target);
    if (!this.draining) {
      this.draining = true;
      this.hold = HP_TRAIL_HOLD_SEC;
    }
    let left = Math.min(MAX_STEP_SEC, Math.max(0, dt));
    if (this.hold > 0) {
      const waited = Math.min(this.hold, left);
      this.hold -= waited;
      left -= waited;
    }
    if (left > 0) {
      const gap = (this.value - target) * Math.exp(-left / HP_TRAIL_TAU_SEC);
      if (gap < HP_TRAIL_EPS) return this.snap(target);
      this.value = target + gap;
    }
    return this.value;
  }

  snap(target: number): number {
    this.value = target;
    this.hold = 0;
    this.draining = false;
    return target;
  }
}

/**
 * An `HpTrail` for a bar outside a frame loop (a React HUD): it runs its own animation frames only while the pale
 * bar is moving. `render` writes the share of the bar to the element.
 */
export class HpTrailBar {
  private readonly trail: HpTrail;
  private target: number;
  private raf = 0;
  private last = 0;

  constructor(private readonly render: (share: number) => void, start = 1) {
    this.trail = new HpTrail(start);
    this.target = start;
    render(start);
  }

  set(target: number) {
    this.target = target;
    const now = this.trail.step(target, 0);
    this.render(now);
    if (now !== target && this.raf === 0 && typeof requestAnimationFrame === 'function') {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private readonly tick = (time: number) => {
    const dt = (time - this.last) / 1000;
    this.last = time;
    const now = this.trail.step(this.target, dt);
    this.render(now);
    this.raf = now === this.target ? 0 : requestAnimationFrame(this.tick);
  };

  dispose() {
    if (this.raf !== 0) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
