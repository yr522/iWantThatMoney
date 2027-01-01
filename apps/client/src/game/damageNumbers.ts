/**
 * Damage and status popups over a 3D fight, as a fixed pool of DOM nodes. Each frame only `transform` and `opacity`
 * change, so the browser never lays the page out again for them.
 */
import { tierRank, type HitFeelTier } from './combatFeel';

export const DAMAGE_NUMBER_POOL = 44;
/** Hits on one body this close together are fanned out instead of stacked. */
const STACK_SEC = 0.25;
/** sideways and upward spread of the n-th number in a burst, css px */
const FAN_X = [0, -24, 24, -44, 44, -14, 14, -34, 34];
const FAN_Y = [0, -12, -18, -26, -30, -36, -40, -46, -50];

export interface WorldPoint {
  x: number;
  y: number;
  z: number;
}

export type Projector = (wx: number, wy: number, wz: number) => { x: number; y: number; visible: boolean };

interface Popup {
  el: HTMLDivElement;
  active: boolean;
  shown: boolean;
  /** when it was started, to find the oldest */
  seq: number;
  wx: number;
  wy: number;
  wz: number;
  age: number;
  life: number;
  hold: number;
  pop: readonly [from: number, peak: number, end: number];
  /** screen px: where the burst fan put it, and how it flies after the hold */
  baseX: number;
  baseY: number;
  vx: number;
  rise: number;
  shake: number;
  opacity: number;
}

interface Look {
  size: number;
  color: string;
  shadow: string;
  opacity: number;
  pop: readonly [number, number, number];
  hold: number;
  life: number;
  rise: number;
  shake: number;
}

const OUTLINE = '0 0 1px #120E1A,1px 1px 0 #120E1A,-1px 1px 0 #120E1A,1px -1px 0 #120E1A,-1px -1px 0 #120E1A';
const SOFT_POP = [0.65, 1.45, 1] as const;
const BIG_POP = [0.6, 1.85, 1.15] as const;

function lookOf(tier: HitFeelTier, isCrit: boolean, accent: string): Look {
  if (tier === 'dot') {
    return { size: 11, color: '#F5F0FF', shadow: '0 1px 2px rgba(18,14,26,.85)', opacity: 0.78, pop: [0.8, 1.1, 1], hold: 0, life: 0.6, rise: 26, shake: 0 };
  }
  if (tier === 'finisher') {
    return { size: 24, color: '#FEF08A', shadow: `${OUTLINE},0 2px 6px #000,0 0 10px ${accent},0 0 16px #F59E0B`, opacity: 1, pop: BIG_POP, hold: 0.14, life: 1.05, rise: 46, shake: 2.2 };
  }
  if (tier === 'heavy' || isCrit) {
    return { size: 21, color: isCrit ? '#FDE68A' : '#FDBA74', shadow: `${OUTLINE},0 2px 5px #000,0 0 8px ${accent},0 0 12px #EA580C`, opacity: 1, pop: BIG_POP, hold: 0.12, life: 0.95, rise: 42, shake: 1.6 };
  }
  return { size: 15, color: '#FFFFFF', shadow: `${OUTLINE},0 2px 3px rgba(0,0,0,.75)`, opacity: 1, pop: SOFT_POP, hold: tier === 'medium' ? 0.06 : 0.04, life: 0.78, rise: 36, shake: 0 };
}

const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t);
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/** scale along the pop: up to the peak quickly, then settling with a little bounce */
function popScale(age: number, [from, peak, end]: readonly [number, number, number]): number {
  const up = 0.06;
  const settle = 0.12;
  if (age < up) return from + (peak - from) * easeOutQuad(age / up);
  if (age < up + settle) return peak + (end - peak) * easeOutBack((age - up) / settle);
  return end;
}

export class DamageNumberManager {
  private readonly pool: Popup[] = [];
  private readonly bursts = new Map<string, { at: number; count: number }>();
  private seq = 0;
  private clock = 0;
  private disposed = false;

  constructor(private readonly parent: HTMLElement) {}

  spawnDamage(at: WorldPoint, dmg: number, opts: { tier: HitFeelTier; isCrit?: boolean; targetId?: string; dirX?: number; accentColor?: string }) {
    const isCrit = !!opts.isCrit;
    const { tier } = opts;
    const look = lookOf(tier, isCrit, opts.accentColor ?? '#F59E0B');
    const big = tier === 'finisher' || tier === 'heavy' || isCrit;
    const suffix = isCrit ? '✦' : big ? '!' : '';
    const n = this.burstIndex(opts.targetId);
    const dir = Math.sign(opts.dirX ?? 0);
    // thrown a little the way the blow went, and fanned out when many land together
    const vx = dir * (big ? 22 : 16) + (Math.random() - 0.5) * 14;
    this.start(at, `${dmg}${suffix}`, look, FAN_X[n % FAN_X.length] + (tierRank(tier) === 0 ? (Math.random() - 0.5) * 10 : 0), FAN_Y[n % FAN_Y.length], vx);
  }

  /** Heals, crowd control, warnings: anything that is not a blow's damage. */
  spawnStatus(at: WorldPoint, text: string, color: string, size: number) {
    this.start(at, text, { size, color, shadow: '0 2px 4px #000,0 0 3px #15101F', opacity: 1, pop: [0.8, 1.12, 1], hold: 0.02, life: 0.72, rise: 38, shake: 0 }, 0, 0, 0);
  }

  private burstIndex(targetId?: string): number {
    if (!targetId) return 0;
    const b = this.bursts.get(targetId);
    if (b && this.clock - b.at < STACK_SEC) {
      b.at = this.clock;
      return ++b.count;
    }
    this.bursts.set(targetId, { at: this.clock, count: 0 });
    return 0;
  }

  private take(): Popup {
    const free = this.pool.find((p) => !p.active);
    if (free) return free;
    if (this.pool.length < DAMAGE_NUMBER_POOL) {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;left:0;top:0;font-weight:900;white-space:nowrap;pointer-events:none;will-change:transform,opacity;visibility:hidden;font-variant-numeric:tabular-nums;';
      this.parent.appendChild(el);
      const p: Popup = { el, active: false, shown: false, seq: 0, wx: 0, wy: 0, wz: 0, age: 0, life: 1, hold: 0, pop: SOFT_POP, baseX: 0, baseY: 0, vx: 0, rise: 0, shake: 0, opacity: 1 };
      this.pool.push(p);
      return p;
    }
    return this.pool.reduce((a, b) => (b.seq < a.seq ? b : a));
  }

  private start(at: WorldPoint, text: string, look: Look, baseX: number, baseY: number, vx: number) {
    if (this.disposed) return;
    const p = this.take();
    Object.assign(p, {
      active: true,
      seq: ++this.seq,
      wx: at.x,
      wy: at.y,
      wz: at.z,
      age: 0,
      life: look.life,
      hold: look.hold,
      pop: look.pop,
      baseX,
      baseY,
      vx,
      rise: look.rise,
      shake: look.shake,
      opacity: look.opacity,
    });
    const s = p.el.style;
    p.el.textContent = text;
    s.fontSize = `${look.size}px`;
    s.color = look.color;
    s.textShadow = look.shadow;
    // a later one on the same spot is drawn over the earlier
    s.zIndex = String(this.seq);
  }

  update(dt: number) {
    this.clock += dt;
    for (const p of this.pool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) this.hide(p);
    }
    if (this.bursts.size > 32) for (const [id, b] of this.bursts) if (this.clock - b.at >= STACK_SEC) this.bursts.delete(id);
  }

  render(project: Projector) {
    for (const p of this.pool) {
      if (!p.active) continue;
      const sp = project(p.wx, p.wy, p.wz);
      if (!sp.visible) {
        if (p.shown) {
          p.el.style.visibility = 'hidden';
          p.shown = false;
        }
        continue;
      }
      if (!p.shown) {
        p.el.style.visibility = 'visible';
        p.shown = true;
      }
      const flying = Math.max(0, p.age - p.hold);
      const span = Math.max(0.05, p.life - p.hold);
      const u = Math.min(1, flying / span);
      // up on an arc that slows near the top, a little to the side
      const x = sp.x + p.baseX + p.vx * flying + (p.age < p.hold ? Math.sin(p.age * 95) * p.shake : 0);
      const y = sp.y + p.baseY - p.rise * (2 * u - u * u);
      const scale = popScale(p.age, p.pop);
      const fade = Math.min(1, (p.life - p.age) / 0.22);
      p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${scale.toFixed(3)})`;
      p.el.style.opacity = (p.opacity * Math.max(0, fade)).toFixed(3);
    }
  }

  private hide(p: Popup) {
    p.active = false;
    if (p.shown) p.el.style.visibility = 'hidden';
    p.shown = false;
  }

  clear() {
    for (const p of this.pool) if (p.active) this.hide(p);
    this.bursts.clear();
    this.seq = 0;
  }

  dispose() {
    this.disposed = true;
    for (const p of this.pool) p.el.remove();
    this.pool.length = 0;
    this.bursts.clear();
  }
}
