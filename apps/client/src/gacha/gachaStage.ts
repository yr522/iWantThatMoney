import type { ItemRarity } from '@moratorium/shared';
import { markFrame } from '../game/frameRate';
import { RING_SOCKETS, type GachaResult } from './gachaRules';
import { GachaLights, lightOf } from './gachaLights';
import {
  LAUNCH_DEG, REVEAL_SPEED, SOCKET_STEP, angleDelta, clickTravel, planSpin, pullAngle,
  revealBeat, socketAtTop, spinAngle, type SpinPlan,
} from './gachaWheel';

/** Lengths are shares of the picture's width, measured from the middle of the ring. Made by scripts/gacha-layers.mjs. */
export interface MachineShape {
  orbit: number;
  socket: number;
  inner: number;
  outer: number;
  lens: { x: number; y: number; r: number };
  slot: { x: number; y: number };
  top: number;
  bottom: number;
}

export interface MachineArt {
  shape: MachineShape;
  frame: CanvasImageSource;
  ring: CanvasImageSource;
  /** Parts of the frame that hang over the ring. */
  front?: CanvasImageSource;
  /** Colour of the orb and of the machine's own light. */
  light: string;
}

export type GachaPhase = 'descend' | 'insert' | 'swallow' | 'turn' | 'spin' | 'reveal' | 'center' | 'done';

export interface GachaStageOptions {
  canvas: HTMLCanvasElement;
  art: MachineArt;
  result: GachaResult;
  reducedMotion?: boolean;
  onPhase?: (phase: GachaPhase) => void;
}

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const DESCEND_S = 1.25;
const SWEEP_S = 0.49;
const CHARGE_S = 1.58;
const hasAccent = (rarity: ItemRarity) => rarity === 'rare' || rarity === 'epic';

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;
const easeIn = (t: number) => clamp01(t) ** 3;
const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

export class GachaStage {
  phase: GachaPhase = 'descend';
  private readonly g: CanvasRenderingContext2D;
  private readonly art: MachineArt;
  private readonly result: GachaResult;
  private readonly calm: boolean;
  private readonly fx: GachaLights;
  private readonly particles: GachaLights['particles'];
  private readonly resize: ResizeObserver;

  private W = 1;
  private H = 1;
  private S = 1;
  private mx = 0;
  private my = 0;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private t = 0;

  private angle = 0;
  private speed = 0;
  private spin: SpinPlan | null = null;
  private direction: 1 | -1 = 1;
  private step = 0;
  private stepFrom = 0;
  private stepLit = false;
  private readonly lit: ({ rarity: ItemRarity; at: number } | null)[] = Array.from({ length: RING_SOCKETS }, () => null);
  private centerAt = -1;
  private disposed = false;
  private impactAt = 0;
  private recoilAt = -1;
  private recoil = 0;
  private grip = 0;
  private beat = revealBeat('common', true);

  private orb = { x: 0, y: 0 };
  private hover = { x: 0, y: 0 };
  private swallowFrom = { x: 0, y: 0 };
  private pointer: { id: number; mode: 'orb' | 'ring'; lastAngle: number; turned: number; moved: number; x: number; y: number } | null = null;

  constructor(private readonly options: GachaStageOptions) {
    this.g = options.canvas.getContext('2d')!;
    this.art = options.art;
    this.result = options.result;
    this.calm = options.reducedMotion ?? false;
    this.fx = new GachaLights(this.g, this.art.ring, this.art.light);
    this.particles = this.fx.particles;
    this.resize = new ResizeObserver(() => this.layout());
    this.resize.observe(options.canvas);
    this.layout();
    const c = options.canvas;
    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp);
    c.addEventListener('pointercancel', this.onCancel);
    c.addEventListener('lostpointercapture', this.onCancel);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    options.onPhase?.('descend');
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.release();
    this.particles.length = 0;
    cancelAnimationFrame(this.raf);
    this.resize.disconnect();
    const c = this.options.canvas;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('pointercancel', this.onCancel);
    c.removeEventListener('lostpointercapture', this.onCancel);
  }

  /** For the keyboard and for players who don't want to drag: does whatever the machine is waiting for. */
  act() {
    if (this.disposed) return;
    if (this.phase === 'insert') this.swallow();
    else if (this.phase === 'turn') this.launch(1);
  }

  skip() {
    if (this.disposed || this.phase === 'done') return;
    this.release();
    this.angle = this.spin ? this.spin.from + this.spin.turn : 0;
    for (let i = 0; i < RING_SOCKETS; i++) {
      const socket = socketAtTop(this.angle + this.direction * (i + 1) * SOCKET_STEP);
      this.lit[socket] ??= { rarity: this.result.ring[i], at: this.clock };
    }
    if (this.centerAt < 0) this.centerAt = this.clock;
    this.enter('done');
    if (!this.disposed) this.draw();
  }

  private release() {
    const id = this.pointer?.id;
    this.pointer = null;
    const canvas = this.options.canvas;
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  // ---- flow ----

  private enter(phase: GachaPhase) {
    this.phase = phase;
    this.t = 0;
    if (phase === 'done') {
      this.particles.length = 0;
      this.speed = this.recoil = 0;
      cancelAnimationFrame(this.raf);
    }
    this.options.onPhase?.(phase);
  }

  private swallow() {
    this.swallowFrom = { ...this.orb };
    const slot = this.slot();
    const distance = Math.hypot(slot.x - this.orb.x, slot.y - this.orb.y);
    this.impactAt = 0.09 + 0.19 * clamp01(distance / (this.S * 0.21));
    this.release();
    this.enter('swallow');
  }

  private launch(direction: 1 | -1) {
    this.release();
    this.direction = direction;
    this.spin = planSpin(this.angle, direction, REVEAL_SPEED, this.calm ? 0.72 : 1.65, this.calm ? 1 : 4);
    this.buzz(12);
    this.enter('spin');
  }

  private buzz(ms: number) {
    if (!this.calm) navigator.vibrate?.(ms);
  }

  private strike(power: number, ms: number) {
    if (this.calm) return;
    this.recoilAt = this.clock;
    this.recoil = power;
    this.buzz(ms);
  }

  private advance(dt: number) {
    this.t += dt;
    const before = this.angle;
    this.fx.advance(dt);
    if (this.phase === 'descend') {
      const duration = this.calm ? 0.5 : DESCEND_S;
      const k = easeOut(this.t / duration);
      this.orb.x = this.hover.x;
      this.orb.y = this.calm ? this.hover.y : lerp(-this.S * 0.08, this.hover.y, k);
      if (this.t >= duration) this.enter('insert');
    } else if (this.phase === 'insert') {
      const held = this.pointer?.mode === 'orb';
      this.grip = lerp(this.grip, held ? 1 : 0, 1 - Math.exp(-dt * 22));
      if (!held) {
        const bob = this.calm ? 0 : Math.sin(this.clock * 2.4) * this.S * 0.008;
        const ease = 1 - Math.exp(-dt * 11);
        this.orb.x = lerp(this.orb.x, this.hover.x, ease);
        this.orb.y = lerp(this.orb.y, this.hover.y + bob, ease);
      }
    } else if (this.phase === 'swallow') {
      const slot = this.slot();
      const k = easeInOut(this.t / this.impactAt);
      this.orb.x = lerp(this.swallowFrom.x, slot.x, k);
      this.orb.y = lerp(this.swallowFrom.y, slot.y, k);
      if (!this.calm && this.t - dt < this.impactAt && this.t >= this.impactAt) {
        this.strike(0.7, 18);
        this.fx.burst(this.S, slot.x, slot.y, this.art.light, 18, 0.5);
      }
      if (this.t >= this.impactAt + (this.calm ? 0.12 : SWEEP_S)) this.enter('turn');
    } else if (this.phase === 'turn' && !this.pointer) {
      this.angle *= Math.exp(-dt * 21);
    } else if (this.phase === 'spin' && this.spin) {
      this.angle = spinAngle(this.spin, this.t);
      if (this.t >= this.spin.seconds) {
        const late = this.t - this.spin.seconds;
        this.stepFrom = this.spin.from + this.spin.turn;
        this.beat = revealBeat(this.result.ring[0], true);
        this.enter('reveal');
        this.t = late;
      }
    }
    if (this.phase === 'reveal' && !this.disposed) this.reveal();
    else if (this.phase === 'center') this.center();
    if (!this.calm) this.sparks(dt);
    if (dt > 0) this.speed = this.phase === 'spin' || this.phase === 'reveal' ? Math.abs(this.angle - before) / dt : 0;
  }

  private reveal() {
    const { hold, turn, after, lit } = this.beat;
    const end = this.stepFrom + this.direction * SOCKET_STEP;
    const u = (this.t - hold) / turn;
    const travel = clickTravel(u, this.step === 0);
    this.angle = lerp(this.stepFrom, end, this.calm ? Math.min(1, travel) : travel);
    if (!this.stepLit && u >= lit) {
      this.stepLit = true;
      const rarity = this.result.ring[this.step];
      const socket = socketAtTop(end);
      this.lit[socket] = { rarity, at: this.clock };
      if (!this.calm && hasAccent(rarity)) {
        const epic = rarity === 'epic';
        const p = this.socketAt(socket);
        this.strike(epic ? 0.84 : 0.38, epic ? 24 : 12);
        this.fx.fountain(this.S, p.x, p.y, lightOf(rarity), epic ? 22 : 9, epic ? 1.2 : 0.85);
      }
    }
    const duration = hold + turn + after;
    if (this.t < duration) return;
    this.angle = this.stepFrom = end;
    this.t -= duration;
    this.stepLit = false;
    this.step++;
    if (this.step >= RING_SOCKETS) this.enter('center');
    else this.beat = revealBeat(this.result.ring[this.step], false);
  }

  private sparks(dt: number) {
    if (this.phase === 'descend' || this.phase === 'insert') {
      const rate = this.phase === 'descend' || this.pointer ? 48 : 9;
      this.fx.trail(dt, rate, this.orb, this.orbRadius(), this.art.light);
    }
    if (this.phase !== 'reveal') return;
    for (let i = 0; i < RING_SOCKETS; i++) {
      const lit = this.lit[i];
      if (!lit || !hasAccent(lit.rarity) || Math.random() > dt * (lit.rarity === 'epic' ? 6 : 2)) continue;
      this.fx.twinkle(this.socketAt(i), this.art.shape.socket * this.S, lightOf(lit.rarity));
    }
  }

  private center() {
    const epic = this.result.center === 'epic';
    if (this.centerAt < 0) {
      if (this.t < (this.calm ? 0.72 : CHARGE_S)) return;
      this.centerAt = this.clock;
      if (this.calm || !hasAccent(this.result.center)) return;
      const lens = this.lens();
      const color = lightOf(this.result.center);
      this.fx.burst(this.S, lens.x, lens.y, color, epic ? 64 : 36, epic ? 1.45 : 1.1);
      this.fx.fountain(this.S, lens.x, lens.y, color, epic ? 24 : 12, 1.45);
      this.strike(epic ? 1 : 0.64, epic ? 32 : 20);
    } else if (this.clock - this.centerAt > (this.calm ? 0.55 : epic ? 1.52 : 1.16)) {
      this.enter('done');
    }
  }

  // ---- hands ----

  private at(e: PointerEvent) {
    const box = this.options.canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }

  private readonly onDown = (e: PointerEvent) => {
    if (this.pointer || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = this.at(e);
    const base = { id: e.pointerId, lastAngle: 0, turned: 0, moved: 0, ...p };
    if (this.phase === 'insert') {
      if (Math.hypot(p.x - this.orb.x, p.y - this.orb.y) > Math.max(44, this.orbRadius() * 2.2)) return;
      this.pointer = { ...base, mode: 'orb' };
    } else if (this.phase === 'turn') {
      const r = Math.hypot(p.x - this.mx, p.y - this.my);
      if (r > this.S * 0.5 || r < this.art.shape.lens.r * this.S * 0.8) return;
      this.pointer = { ...base, mode: 'ring', lastAngle: Math.atan2(p.y - this.my, p.x - this.mx) / RAD };
    } else return;
    try {
      this.options.canvas.setPointerCapture(e.pointerId);
    } catch {
      // The finger may already be up.
    }
    e.preventDefault();
  };

  private readonly onMove = (e: PointerEvent) => {
    const hand = this.pointer;
    if (!hand || hand.id !== e.pointerId) return;
    const p = this.at(e);
    hand.moved += Math.hypot(p.x - hand.x, p.y - hand.y);
    if (hand.mode === 'orb') {
      this.orb.x += p.x - hand.x;
      this.orb.y += p.y - hand.y;
      hand.x = p.x;
      hand.y = p.y;
      const slot = this.slot();
      if (Math.hypot(this.orb.x - slot.x, this.orb.y - slot.y) < Math.max(26, this.S * 0.075)) this.swallow();
      return;
    }
    hand.x = p.x;
    hand.y = p.y;
    const now = Math.atan2(p.y - this.my, p.x - this.mx) / RAD;
    const d = angleDelta(hand.lastAngle, now);
    hand.lastAngle = now;
    hand.turned += d;
    this.angle = pullAngle(hand.turned);
    if (Math.abs(hand.turned) >= LAUNCH_DEG) this.launch(hand.turned > 0 ? 1 : -1);
  };

  private readonly onUp = (e: PointerEvent) => {
    const hand = this.pointer;
    if (!hand || hand.id !== e.pointerId) return;
    this.release();
    // A tap on the orb drops it in. The ring wants a real turn, however small.
    if (hand.mode === 'orb' && hand.moved < 10) this.swallow();
    else if (hand.mode === 'ring' && Math.abs(hand.turned) > 2) this.launch(hand.turned > 0 ? 1 : -1);
  };

  private readonly onCancel = (e: PointerEvent) => {
    if (this.pointer?.id === e.pointerId) this.release();
  };

  // ---- places ----

  private layout() {
    const c = this.options.canvas;
    const box = c.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const oldX = this.mx, oldY = this.my, oldS = this.S;
    this.W = box.width;
    this.H = box.height;
    c.width = Math.round(this.W * ratio);
    c.height = Math.round(this.H * ratio);
    this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.S = Math.min(this.W, this.H * 0.8, 900);
    this.mx = this.W / 2;
    this.my = Math.min(this.H * 0.56, this.H - this.S * 0.5 - 8);
    const slot = this.slot();
    this.hover = { x: slot.x, y: Math.max(this.orbRadius() + 6, slot.y - this.S * 0.21) };
    // Turning the phone must not leave the orb or the lights behind.
    const move = (p: { x: number; y: number }) => {
      p.x = this.mx + ((p.x - oldX) / oldS) * this.S;
      p.y = this.my + ((p.y - oldY) / oldS) * this.S;
    };
    if (oldS > 1) {
      move(this.orb);
      move(this.swallowFrom);
      for (const p of this.particles) {
        move(p);
        p.vx *= this.S / oldS;
        p.vy *= this.S / oldS;
        p.fall *= this.S / oldS;
        p.size *= this.S / oldS;
      }
    }
    if (this.phase === 'done' && !this.disposed) this.draw();
  }

  private slot() {
    return { x: this.mx + this.art.shape.slot.x * this.S, y: this.my + this.art.shape.slot.y * this.S };
  }

  private lens() {
    const { x, y, r } = this.art.shape.lens;
    return { x: this.mx + x * this.S, y: this.my + y * this.S, r: r * this.S };
  }

  private orbRadius() {
    return this.S * 0.046;
  }

  private socketAt(i: number) {
    const a = (i * SOCKET_STEP + this.angle) * RAD;
    const r = this.art.shape.orbit * this.S;
    return { x: this.mx + Math.sin(a) * r, y: this.my - Math.cos(a) * r };
  }

  private readonly frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.clock += dt;
    this.advance(dt);
    if (this.disposed) return;
    this.draw();
    markFrame();
  };

  private draw() {
    const { g, W, H, S, art } = this;
    const entered = this.phase === 'descend' ? easeOut(this.t / (this.calm ? 0.5 : 0.9)) : 1;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, W, H);
    const gathering = this.focus();
    g.fillStyle = '#090812';
    g.globalAlpha = (0.74 + 0.14 * gathering) * entered;
    g.fillRect(0, 0, W, H);

    g.save();
    const age = this.clock - this.recoilAt;
    if (age < 0.24 && this.recoil > 0) {
      const kick = this.recoil * S * 0.012 * (1 - age / 0.24) ** 2;
      g.translate(0, Math.cos(age * 42) * kick);
    }

    g.globalCompositeOperation = 'lighter';
    this.fx.stamp(this.fx.glow(art.light), this.mx, this.my, S * 1.7, 0.2 * entered + 0.12 * gathering);
    this.drawShaft(entered);

    g.globalCompositeOperation = 'source-over';
    const rise = this.calm ? 0 : (1 - entered) * S * 0.12;
    g.globalAlpha = entered;
    g.translate(0, rise);
    g.drawImage(art.frame, this.mx - S / 2, this.my - S / 2, S, S);
    // A short click can be fast too. Only the free spin needs exposure blur.
    const racing = this.phase === 'spin' || (this.phase === 'reveal' && this.step === 0);
    const blur = racing ? easeInOut((this.speed - 220) / 520) : 0;
    if (blur < 1) this.fx.stamp(art.ring, this.mx, this.my, S, entered, this.angle * RAD);
    if (blur > 0) this.fx.stamp(this.fx.blurRing, this.mx, this.my, S, blur, this.angle * RAD);
    if (art.front) this.fx.stamp(art.front, this.mx, this.my, S, entered);
    this.drawInvitation();
    this.drawSockets(blur);
    this.drawLens();
    g.translate(0, -rise);

    this.drawOrb();
    this.fx.draw();
    g.restore();
    g.globalAlpha = 1;
  }

  private drawShaft(entered: number) {
    const on = this.phase === 'descend' ? entered : this.phase === 'insert' ? 1 : this.phase === 'swallow' ? 1 - clamp01(this.t / this.impactAt) : 0;
    if (on <= 0) return;
    const { g } = this;
    const bottom = this.slot().y;
    const wide = this.S * (0.2 - this.grip * 0.09);
    g.globalAlpha = on * (this.calm ? 0.85 : 0.85 + Math.sin(this.clock * 1.7) * 0.15);
    g.drawImage(this.fx.shaft, this.hover.x - wide, 0, 2 * wide, bottom);
  }

  private drawInvitation() {
    const { g, S, art, fx } = this;
    const pulse = this.calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.clock * 4);
    g.globalCompositeOperation = 'lighter';
    if (this.phase === 'insert' || this.phase === 'swallow') {
      const s = this.slot();
      if (this.phase === 'insert' || this.t < this.impactAt) {
        const distance = Math.hypot(this.orb.x - s.x, this.orb.y - s.y);
        const near = this.grip * (1 - easeInOut(distance / (0.26 * S)));
        fx.stamp(fx.glow(art.light), s.x, s.y, S * (0.2 + pulse * 0.06 + near * 0.12), 0.55 + pulse * 0.35 + near);
        if (!this.calm) fx.ring(s.x, s.y, S * (0.081 - near * 0.04), art.light, S * 0.004, this.grip * 0.8);
      } else if (!this.calm) {
        const u = (this.t - this.impactAt) / SWEEP_S;
        const k = easeInOut(u);
        fx.stamp(fx.star(art.light), s.x, s.y, S * (0.5 - u * 0.36), 1 - u);
        const r = art.shape.outer - 0.008;
        const start = Math.PI * easeInOut((u - 0.23) / 0.77);
        this.arc(r, -Math.PI / 2 + start, -Math.PI / 2 + Math.PI * k, 1 - k * 0.8, S * 0.006);
        this.arc(r, -Math.PI / 2 - Math.PI * k, -Math.PI / 2 - start, 1 - k * 0.8, S * 0.006);
      }
    } else if (this.phase === 'turn' && this.pointer) {
      const pull = clamp01(Math.abs(this.pointer.turned) / LAUNCH_DEG);
      const a = this.pointer.lastAngle * RAD;
      this.arc(art.shape.outer - 0.009, a - pull, a + pull, 0.28 + 0.68 * pull, S * 0.006);
      fx.stamp(fx.glow(art.light), this.mx, this.my, S * 0.45, pull * 0.6);
    } else if (this.phase === 'turn') {
      const r = art.shape.outer - (art.shape.outer - art.shape.orbit - art.shape.socket) * 0.5;
      g.globalCompositeOperation = 'lighter';
      const turn = this.calm ? 0 : this.clock * 0.9;
      for (let i = 0; i < 2; i++) {
        const a = turn + i * Math.PI;
        this.arc(r, a, a + 1, 0.5 + pulse * 0.4, S * 0.008);
        const x = this.mx + Math.cos(a + 1) * r * S;
        const y = this.my + Math.sin(a + 1) * r * S;
        g.save();
        g.translate(x, y);
        g.rotate(a + 1 + Math.PI / 2);
        g.fillStyle = '#fff';
        g.globalAlpha = 0.95;
        const h = S * 0.021;
        g.beginPath();
        g.moveTo(h * 1.3, 0);
        g.lineTo(-h * 0.6, -h);
        g.lineTo(-h * 0.2, 0);
        g.lineTo(-h * 0.6, h);
        g.fill();
        g.restore();
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  private arc(r: number, from: number, to: number, alpha: number, width: number) {
    const { g } = this;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(this.mx, this.my, r * this.S, from, to);
    g.globalAlpha = alpha * 0.35;
    g.strokeStyle = this.art.light;
    g.lineWidth = width * 3.2;
    g.stroke();
    g.globalAlpha = alpha;
    g.strokeStyle = '#fff';
    g.lineWidth = width;
    g.stroke();
  }

  private drawSockets(blur: number) {
    const { g, S, art } = this;
    const size = art.shape.socket * S * 2;
    if (blur > 0 && !this.calm) {
      g.globalCompositeOperation = 'lighter';
      // Streaks of light race with the glass.
      const wide = (art.shape.outer - art.shape.inner) * 0.36;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + this.angle * RAD * (0.8 + i * 0.03);
        this.arc(art.shape.orbit + ((i % 5) / 2 - 1) * wide, a, a + 0.5 + (i % 3) * 0.3, blur * 0.5, S * 0.0028);
      }
    }
    if (this.phase === 'reveal' && !this.stepLit && !this.calm) {
      const rarity = this.result.ring[this.step];
      if (hasAccent(rarity)) {
        const p = this.socketAt(socketAtTop(this.stepFrom + this.direction * SOCKET_STEP));
        const k = easeInOut(this.t / (this.beat.hold + this.beat.turn * this.beat.lit));
        const color = lightOf(rarity);
        g.globalCompositeOperation = 'lighter';
        this.fx.ring(p.x, p.y, size * (1.1 - k * 0.76), color, size * 0.028, k);
        this.fx.stamp(this.fx.glow(color), p.x, p.y, size * (1.45 - 0.78 * k), k);
        if (rarity === 'epic') this.fx.stamp(this.fx.star(color), p.x, p.y, size * k * 1.55, k, k * Math.PI / 2);
      }
    }
    const focus = this.focus();
    for (let i = 0; i < RING_SOCKETS; i++) {
      const lit = this.lit[i];
      if (!lit) continue;
      const p = this.socketAt(i);
      const age = this.phase === 'done' ? 2 : this.clock - lit.at;
      const color = lightOf(lit.rarity);
      const high = hasAccent(lit.rarity);
      const on = this.calm ? easeOut(age / 0.22) : 0.3 + 0.7 * easeOut(age / 0.105);
      const swell = this.calm || !high ? 0 : (lit.rarity === 'epic' ? 0.34 : 0.17) * (1 - easeOut(age / 0.42));
      g.globalCompositeOperation = 'source-over';
      this.fx.stamp(this.fx.gem(color), p.x, p.y, size * (1 + swell), on * (1 - 0.34 * focus));
      if (!high || this.calm) continue;
      g.globalCompositeOperation = 'lighter';
      this.fx.stamp(this.fx.glow(color), p.x, p.y, size * 2.1, on * (0.48 - 0.3 * focus));
      if (focus < 1) this.fx.bloom(p, size, lit.rarity, age, false, 1 - focus);
    }
    g.globalCompositeOperation = 'source-over';
  }

  private focus() {
    if (this.phase !== 'center' || this.calm) return 0;
    return this.centerAt < 0 ? easeInOut(this.t / 0.86) : 1 - easeInOut((this.clock - this.centerAt) / 0.68);
  }

  private drawLens() {
    if (this.phase !== 'center' && this.centerAt < 0) return;
    const { g, fx } = this;
    const lens = this.lens();
    const size = lens.r * 2;
    const rarity = this.result.center;
    const color = lightOf(rarity);
    if (this.centerAt < 0) {
      const k = clamp01(this.t / (this.calm ? 0.72 : CHARGE_S));
      g.globalCompositeOperation = 'lighter';
      if (!this.calm) {
        // Arrive in pairs. Leave a short still beat after the last stream.
        for (let i = 0; i < RING_SOCKETS; i++) {
          const run = (k - (i % 5) * 0.077) / 0.43;
          fx.stream(this.socketAt(i), lens, this.direction, run, size);
        }
        const close = easeInOut((k - 0.66) / 0.26);
        const tint = easeInOut((k - 0.51) / 0.31);
        fx.ring(lens.x, lens.y, size * (0.49 - 0.41 * close), color, size * 0.016, tint);
        fx.stamp(fx.star('#ffffff'), lens.x, lens.y, size * (1.45 - close), k, k * Math.PI);
        fx.stamp(fx.glow(color), lens.x, lens.y, size * (0.42 + k - close * 1.1), tint);
      } else fx.stamp(fx.glow(color), lens.x, lens.y, size, k * 0.65);
    } else {
      const age = this.phase === 'done' ? 2 : this.clock - this.centerAt;
      const open = easeOut(age / (this.calm ? 0.28 : 0.18));
      g.globalCompositeOperation = 'source-over';
      fx.stamp(fx.gem(color), lens.x, lens.y, size * (this.calm ? 1 : 0.16 + 0.84 * open), open);
      if (this.calm) {
        g.globalCompositeOperation = 'lighter';
        fx.stamp(fx.glow(color), lens.x, lens.y, size, (1 - open) * 0.65);
      } else if (hasAccent(rarity)) {
        g.globalCompositeOperation = 'lighter';
        fx.stamp(fx.glow(color), lens.x, lens.y, size * 2.2, open * 0.4);
        fx.bloom(lens, size, rarity, age, true);
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  private drawOrb() {
    let size = this.orbRadius() * 2;
    let alpha = this.calm && this.phase === 'descend' ? easeOut(this.t / 0.5) : 1;
    if (this.phase === 'swallow') {
      const k = clamp01((this.t / this.impactAt - 0.38) / 0.62);
      size *= 1 - k * 0.75;
      alpha = 1 - easeIn(k);
    } else if (this.phase !== 'descend' && this.phase !== 'insert') return;
    if (alpha <= 0) return;
    const { g } = this;
    const held = 1 + this.grip * 0.22;
    const breath = this.calm ? 1 : 1 + Math.sin(this.clock * 3) * 0.06;
    g.globalCompositeOperation = 'lighter';
    this.fx.stamp(this.fx.glow(this.art.light), this.orb.x, this.orb.y, size * 4.2 * breath * held, alpha * 0.8);
    g.globalCompositeOperation = 'source-over';
    this.fx.stamp(this.fx.gem(this.art.light), this.orb.x, this.orb.y, size * held, alpha);
    // A thin struck rim, so it reads as a coin of light.
    g.globalAlpha = alpha * 0.9;
    g.strokeStyle = '#fffdf2';
    g.lineWidth = size * 0.05;
    g.beginPath();
    g.arc(this.orb.x, this.orb.y, size * held * 0.47, 0, TAU);
    g.stroke();
    g.globalAlpha = alpha * 0.55;
    g.lineWidth = size * 0.025;
    g.beginPath();
    g.arc(this.orb.x, this.orb.y, size * held * 0.34, 0, TAU);
    g.stroke();
  }
}
