/**
 * The draw machine: an orb comes down, the player puts it in the slot and turns the ring, the ten sockets light
 * up one by one and the big one in the middle last. Drawn on its own 2D canvas laid over the game, so it needs no
 * third WebGL context on phones. The outcome is decided before the stage starts; nothing here changes it.
 */
import type { ItemRarity } from '@moratorium/shared';
import { markFrame } from '../game/frameRate';
import { RING_SOCKETS, rarityColor, rarityRank, type GachaResult } from './gachaRules';
import { CRUISE_SPEED, LAUNCH_DEG, REVEAL_SPEED, RISE_SECONDS, SOCKET_STEP, angleDelta, cruiseTurn, planStop, ratchet, revealBeat, socketAtTop, stopAngle, type StopPlan } from './gachaWheel';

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

/** `cruise`, `reveal` and `ready` wait for a tap: stop the ring, open the next socket, open the lens. `spin` is the run-out. */
export type GachaPhase = 'descend' | 'insert' | 'swallow' | 'turn' | 'cruise' | 'spin' | 'reveal' | 'ready' | 'center' | 'done';

export interface GachaStageOptions {
  canvas: HTMLCanvasElement;
  art: MachineArt;
  result: GachaResult;
  reducedMotion?: boolean;
  onPhase?: (phase: GachaPhase) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  /** Falls at this speed-up, px/s². */
  fall: number;
  star: boolean;
}

/** A ring of light running out from a socket. */
interface Wave {
  socket: number;
  at: number;
  life: number;
  reach: number;
  color: string;
}

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const ART_PX = 1100;
const MAX_PARTICLES = 320;
const DESCEND_S = 1.7;
const SWALLOW_S = 1.0;
const CHARGE_S = 1.9;
const AFTERGLOW_S = 1.7;
const STREAM_STEPS = 28;
/** Tapping fast through the ring must not run on into the lens. */
const READY_GUARD_S = 0.4;
/** Full speed for players who asked for less motion. */
const CALM_CRUISE = 480;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;
const easeIn = (t: number) => clamp01(t) ** 3;
/** Light leaves fast at first and lingers at the end: how much is left. */
const fade = (t: number) => (1 - clamp01(t)) ** 2;
const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

function picture(size: number, draw: (g: CanvasRenderingContext2D, size: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  return c;
}

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Soft round light. */
const makeGlow = (color: string) =>
  picture(256, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, rgba(color, 1));
    r.addColorStop(0.18, rgba(color, 0.62));
    r.addColorStop(0.45, rgba(color, 0.18));
    r.addColorStop(1, rgba(color, 0));
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });

/** Light falling from the sky: a wide cone and a brighter narrow one, stretched to the slot when drawn. */
const makeShaft = (color: string) =>
  picture(256, (g, s) => {
    const down = g.createLinearGradient(0, 0, 0, s);
    down.addColorStop(0, rgba(color, 0.32));
    down.addColorStop(1, rgba(color, 0));
    g.fillStyle = down;
    for (const k of [1, 0.45]) {
      g.beginPath();
      g.moveTo(s * (0.5 - 0.15 * k), 0);
      g.lineTo(s * (0.5 + 0.15 * k), 0);
      g.lineTo(s * (0.5 + 0.5 * k), s);
      g.lineTo(s * (0.5 - 0.5 * k), s);
      g.fill();
    }
  });

/** Lit glass that fills a socket: bright heart, coloured body, darker edge, a reflection on top. */
const makeGem = (color: string) =>
  picture(320, (g, s) => {
    const c = s / 2;
    g.beginPath();
    g.arc(c, c, c - 1, 0, TAU);
    g.clip();
    const body = g.createRadialGradient(c, c * 1.12, 0, c, c, c);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.2, rgba(color, 1));
    body.addColorStop(0.72, rgba(color, 0.92));
    body.addColorStop(1, rgba(color, 0.45));
    g.fillStyle = body;
    g.fillRect(0, 0, s, s);
    const edge = g.createRadialGradient(c, c, c * 0.6, c, c, c);
    edge.addColorStop(0, 'rgba(10,8,24,0)');
    edge.addColorStop(1, 'rgba(10,8,24,.6)');
    g.fillStyle = edge;
    g.fillRect(0, 0, s, s);
    const shine = g.createLinearGradient(0, s * 0.08, 0, s * 0.42);
    shine.addColorStop(0, 'rgba(255,255,255,.75)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = shine;
    g.beginPath();
    g.ellipse(c, s * 0.25, s * 0.31, s * 0.16, 0, 0, TAU);
    g.fill();
  });

/** Long thin rays for the good ones. More points = higher grade, so the colour is not the only sign. */
const makeRays = (color: string, points: number) =>
  picture(512, (g, s) => {
    g.translate(s / 2, s / 2);
    for (let i = 0; i < points; i++) {
      const long = i % 2 === 0 ? 0.49 : 0.32;
      g.save();
      g.rotate((i / points) * TAU);
      const ray = g.createLinearGradient(0, 0, 0, -s * long);
      ray.addColorStop(0, rgba('#ffffff', 0.95));
      ray.addColorStop(0.25, rgba(color, 0.7));
      ray.addColorStop(1, rgba(color, 0));
      g.fillStyle = ray;
      g.beginPath();
      g.moveTo(-s * 0.016, 0);
      g.lineTo(0, -s * long);
      g.lineTo(s * 0.016, 0);
      g.fill();
      g.restore();
    }
  });

/** Light adds up on the screen, and the epic yellow would turn to lemon, so its light starts from a deeper gold. */
const lightOf = (rarity: ItemRarity) => (rarity === 'epic' ? '#ffa726' : rarityColor(rarity));

const RAY_POINTS: Record<ItemRarity, number> = { common: 0, uncommon: 0, rare: 8, epic: 16 };

export class GachaStage {
  phase: GachaPhase = 'descend';
  private readonly g: CanvasRenderingContext2D;
  private readonly art: MachineArt;
  private readonly result: GachaResult;
  private readonly calm: boolean;
  private readonly blurRing: HTMLCanvasElement;
  private readonly shaft: HTMLCanvasElement;
  private readonly glows = new Map<string, HTMLCanvasElement>();
  private readonly gems = new Map<string, HTMLCanvasElement>();
  private readonly stars = new Map<string, HTMLCanvasElement>();
  private readonly rays = new Map<ItemRarity, HTMLCanvasElement>();
  private readonly particles: Particle[] = [];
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
  private spin: StopPlan | null = null;
  private launchFrom = 0;
  /** A tap that came while the machine was still busy. */
  private tapped = false;
  /** The last socket is open and the next waits for a tap. */
  private waiting = false;
  private direction: 1 | -1 = 1;
  private step = 0;
  private stepFrom = 0;
  private stepLit = false;
  private readonly waves: Wave[] = [];
  /** Socket index → what it shows and since when. */
  private readonly lit: ({ rarity: ItemRarity; at: number } | null)[] = Array.from({ length: RING_SOCKETS }, () => null);
  private centerAt = -1;
  private flash = 0;
  private flashColor = '#ffffff';
  private shake = 0;
  /** 0–1: how firmly the orb is held. The light closes in on it. */
  private grip = 0;

  private orb = { x: 0, y: 0 };
  private hover = { x: 0, y: 0 };
  private swallowFrom = { x: 0, y: 0 };
  private pointer: { id: number; mode: 'orb' | 'ring'; lastAngle: number; turned: number; moved: number; x: number; y: number } | null = null;

  constructor(private readonly options: GachaStageOptions) {
    this.g = options.canvas.getContext('2d')!;
    this.art = options.art;
    this.result = options.result;
    this.calm = options.reducedMotion ?? false;
    this.blurRing = this.smearRing();
    this.shaft = makeShaft(this.art.light);
    this.resize = new ResizeObserver(() => this.layout());
    this.resize.observe(options.canvas);
    this.layout();
    const c = options.canvas;
    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp);
    c.addEventListener('pointercancel', this.onCancel);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    options.onPhase?.('descend');
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.resize.disconnect();
    const c = this.options.canvas;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('pointercancel', this.onCancel);
  }

  /** For the keyboard and for players who don't want to drag: does whatever the machine is waiting for. */
  act() {
    if (this.phase === 'insert') this.swallow();
    else if (this.phase === 'turn') this.launch(1);
    else this.tap();
  }

  /** Straight to the end, with everything lit. */
  skip() {
    if (this.phase === 'done') return;
    this.pointer = null;
    this.enter('done');
  }

  // ---- flow ----

  private enter(phase: GachaPhase) {
    this.phase = phase;
    this.t = 0;
    this.options.onPhase?.(phase);
  }

  private swallow() {
    this.swallowFrom = { ...this.orb };
    this.pointer = null;
    this.enter('swallow');
  }

  private launch(direction: 1 | -1) {
    this.pointer = null;
    this.direction = direction;
    this.launchFrom = this.angle;
    this.tapped = false;
    this.buzz(18);
    this.enter('cruise');
  }

  /** One tap, one thing. During the run-out it does nothing, so a double tap can't open two. */
  private tap() {
    if (this.phase === 'cruise') this.tapped = true;
    else if (this.phase === 'reveal') {
      if (this.waiting) {
        this.waiting = false;
        this.t = 0;
      } else if (this.stepLit) this.tapped = true;
    } else if (this.phase === 'ready' && this.t > READY_GUARD_S) this.enter('center');
  }

  private cruise() {
    const top = this.calm ? CALM_CRUISE : CRUISE_SPEED;
    this.angle = this.launchFrom + this.direction * cruiseTurn(this.t, top);
    if (!this.tapped || this.t < RISE_SECONDS) return;
    this.tapped = false;
    this.spin = planStop(this.angle, this.direction, top, REVEAL_SPEED);
    this.buzz(12);
    this.enter('spin');
  }

  private buzz(ms: number | number[]) {
    if (!this.calm) navigator.vibrate?.(ms);
  }

  private advance(dt: number) {
    this.t += dt;
    const before = this.angle;
    if (this.phase === 'descend') {
      const k = easeOut(this.t / DESCEND_S);
      const sway = Math.sin(this.t * 3.1) * (1 - k) * this.S * 0.05;
      this.orb = { x: this.hover.x + sway, y: lerp(-this.S * 0.15, this.hover.y, k) };
      if (this.t < DESCEND_S) this.trail(dt, 60);
      else this.enter('insert');
    } else if (this.phase === 'insert') {
      this.grip = lerp(this.grip, this.pointer?.mode === 'orb' ? 1 : 0, 1 - Math.exp(-dt * 22));
      if (this.pointer?.mode !== 'orb') {
        const ease = 1 - Math.exp(-dt * 9);
        this.orb.x = lerp(this.orb.x, this.hover.x, ease);
        this.orb.y = lerp(this.orb.y, this.hover.y + Math.sin(this.clock * 2.4) * this.S * 0.008, ease);
      }
      this.trail(dt, 14);
    } else if (this.phase === 'swallow') {
      const slot = this.slot();
      const k = easeInOut(this.t / 0.42);
      this.orb = { x: lerp(this.swallowFrom.x, slot.x, k), y: lerp(this.swallowFrom.y, slot.y, k) };
      if (this.t - dt < 0.42 && this.t >= 0.42) {
        this.shake = 0.6;
        this.buzz(30);
        this.burst(slot.x, slot.y, this.art.light, 26, 0.5);
      }
      if (this.t >= SWALLOW_S) this.enter('turn');
    } else if (this.phase === 'cruise') {
      this.cruise();
    } else if (this.phase === 'spin' && this.spin) {
      this.angle = stopAngle(this.spin, this.t);
      if (this.t >= this.spin.seconds) this.beginReveal(this.t - this.spin.seconds);
    } else if (this.phase === 'reveal') {
      this.reveal();
    } else if (this.phase === 'center') {
      this.center();
    }
    this.twinkle(dt);
    if (dt > 0) this.speed = this.phase === 'cruise' || this.phase === 'spin' || this.phase === 'reveal' ? Math.abs(this.angle - before) / dt : 0;
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.flash = Math.max(0, this.flash - dt * 1.7);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
        continue;
      }
      p.vy += p.fall * dt;
      p.vx *= 1 - 1.6 * dt;
      p.vy *= 1 - 1.6 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /** `late`: time already past the end of the spin, carried over so the ring doesn't hitch. */
  private beginReveal(late: number) {
    this.step = 0;
    this.stepFrom = this.spin!.from + this.spin!.turn;
    this.stepLit = false;
    this.waiting = false;
    this.enter('reveal');
    this.t = late;
    this.reveal();
  }

  private reveal() {
    if (this.waiting) return;
    const rarity = this.result.ring[this.step];
    const beat = revealBeat(rarity, this.step === 0);
    const end = this.stepFrom + this.direction * SOCKET_STEP;
    this.angle = this.stepFrom + this.direction * SOCKET_STEP * ratchet((this.t - beat.hold) / beat.turn);
    if (!this.stepLit && this.t >= beat.hold + beat.turn * beat.lit) {
      this.stepLit = true;
      this.light(socketAtTop(end), rarity);
    }
    if (this.t < beat.hold + beat.turn) return;
    this.angle = end;
    this.stepFrom = end;
    this.stepLit = false;
    this.step++;
    this.t = 0;
    this.waiting = !this.tapped;
    this.tapped = false;
    if (this.step >= RING_SOCKETS) this.enter('ready');
  }

  private light(socket: number, rarity: ItemRarity) {
    this.lit[socket] = { rarity, at: this.clock };
    const { x, y } = this.socketAt(socket);
    const rank = rarityRank(rarity);
    const color = lightOf(rarity);
    this.burst(x, y, color, [5, 9, 20, 44][rank], [0.25, 0.3, 0.45, 0.8][rank]);
    this.shake = Math.max(this.shake, [0.08, 0.1, 0.3, 0.8][rank]);
    this.buzz([6, 8, 24, 60][rank]);
    if (rank < 2) return;
    const epic = rarity === 'epic';
    this.fountain(x, y, color, epic ? 46 : 20, epic ? 1.35 : 0.9);
    for (let i = 0; i < (epic ? 3 : 1); i++) {
      this.waves.push({ socket, at: this.clock + i * 0.16, life: epic ? 0.85 : 0.6, reach: epic ? 4.6 : 3, color });
    }
    if (epic) {
      this.flash = 0.6;
      this.flashColor = color;
    }
  }

  /** Good sockets keep giving off little stars, wherever the ring carries them. */
  private twinkle(dt: number) {
    // Little stars would clutter the beams while the lens gathers.
    if (this.calm || (this.phase === 'center' && this.centerAt < 0)) return;
    const r = this.art.shape.socket * this.S;
    this.lit.forEach((lit, i) => {
      const rank = lit ? rarityRank(lit.rarity) : 0;
      if (!lit || rank < 2 || this.particles.length > MAX_PARTICLES * 0.7 || Math.random() > dt * (rank === 3 ? 13 : 5)) return;
      const p = this.socketAt(i);
      const a = Math.random() * TAU;
      const far = r * (0.7 + Math.random() * 0.8);
      this.particles.push({
        x: p.x + Math.cos(a) * far, y: p.y + Math.sin(a) * far, vx: Math.cos(a) * r * 0.4, vy: Math.sin(a) * r * 0.4 - r * 0.5,
        age: 0, life: 0.6 + Math.random() * 0.6, size: r * (0.16 + Math.random() * 0.2), color: lightOf(lit.rarity), fall: 0, star: true,
      });
    });
  }

  private center() {
    const charge = this.calm ? CHARGE_S * 0.6 : CHARGE_S;
    if (this.centerAt < 0) {
      this.shake = Math.max(this.shake, clamp01(this.t / charge) * 0.4);
      if (this.t < charge) return;
      this.centerAt = this.clock;
      const lens = this.lens();
      const rarity = this.result.center;
      const top = rarity === 'epic';
      this.burst(lens.x, lens.y, lightOf(rarity), top ? 120 : 60, top ? 1.5 : 1);
      this.flash = top ? 1 : 0.75;
      this.flashColor = lightOf(rarity);
      this.shake = top ? 1 : 0.6;
      this.buzz(top ? [60, 40, 120] : 50);
    } else if (this.clock - this.centerAt > AFTERGLOW_S) {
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
    } else {
      this.tap();
      return;
    }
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
    this.angle += d;
    if (Math.abs(hand.turned) >= LAUNCH_DEG) this.launch(hand.turned > 0 ? 1 : -1);
  };

  private readonly onUp = (e: PointerEvent) => {
    const hand = this.pointer;
    if (!hand || hand.id !== e.pointerId) return;
    this.pointer = null;
    // A tap on the orb drops it in. The ring wants a real turn, however small.
    if (hand.mode === 'orb' && hand.moved < 10) this.swallow();
    else if (hand.mode === 'ring' && Math.abs(hand.turned) > 2) this.launch(hand.turned > 0 ? 1 : -1);
  };

  private readonly onCancel = (e: PointerEvent) => {
    if (this.pointer?.id === e.pointerId) this.pointer = null;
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
    this.S = Math.min(this.W * 1.06, this.H * 0.8, 900);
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
      this.particles.forEach(move);
    }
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

  // ---- sparks ----

  private trail(dt: number, perSecond: number) {
    if (this.calm || this.particles.length >= MAX_PARTICLES || Math.random() > dt * perSecond) return;
    const r = this.orbRadius();
    this.particles.push({
      x: this.orb.x + (Math.random() - 0.5) * r * 1.4, y: this.orb.y + (Math.random() - 0.5) * r,
      vx: (Math.random() - 0.5) * r, vy: -Math.random() * r * 1.5,
      age: 0, life: 0.5 + Math.random() * 0.7, size: r * (0.15 + Math.random() * 0.2), color: this.art.light, fall: 0, star: false,
    });
  }

  private burst(x: number, y: number, color: string, count: number, power: number) {
    for (let i = 0; i < (this.calm ? count / 4 : count) && this.particles.length < MAX_PARTICLES; i++) {
      const a = Math.random() * TAU;
      const v = (0.2 + Math.random() * 0.8) * power * this.S * 0.8;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.4 + Math.random() * 0.8 * Math.max(0.6, power),
        size: this.S * (0.006 + Math.random() * 0.012), color: Math.random() < 0.3 ? '#ffffff' : color, fall: 0, star: false,
      });
    }
  }

  /** Stars thrown up out of a socket that fall back down. */
  private fountain(x: number, y: number, color: string, count: number, power: number) {
    const { S } = this;
    for (let i = 0; i < (this.calm ? 0 : count) && this.particles.length < MAX_PARTICLES; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const v = (0.35 + Math.random() * 0.65) * power * S;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.7 + Math.random() * 0.7,
        size: S * (0.015 + Math.random() * 0.02), color: Math.random() < 0.25 ? '#ffffff' : color, fall: S * 1.9, star: true,
      });
    }
  }

  // ---- drawing ----

  private glow(color: string) {
    let c = this.glows.get(color);
    if (!c) this.glows.set(color, (c = makeGlow(color)));
    return c;
  }

  private gem(color: string) {
    let c = this.gems.get(color);
    if (!c) this.gems.set(color, (c = makeGem(color)));
    return c;
  }

  private star(color: string) {
    let c = this.stars.get(color);
    if (!c) this.stars.set(color, (c = makeRays(color, 4)));
    return c;
  }

  private ray(rarity: ItemRarity) {
    let c = this.rays.get(rarity);
    if (!c) this.rays.set(rarity, (c = makeRays(lightOf(rarity), RAY_POINTS[rarity])));
    return c;
  }

  /** The ring averaged over a short arc, shown while it races: one picture instead of many. */
  private smearRing(): HTMLCanvasElement {
    return picture(ART_PX / 2, (g, s) => {
      const copies = 30;
      for (let i = 0; i < copies; i++) {
        g.save();
        g.globalAlpha = 1 / (i + 1);
        g.translate(s / 2, s / 2);
        g.rotate((i / copies) * SOCKET_STEP * 0.9 * RAD);
        g.drawImage(this.art.ring, -s / 2, -s / 2, s, s);
        g.restore();
      }
    });
  }

  private stamp(img: CanvasImageSource, x: number, y: number, size: number, alpha: number, turn = 0) {
    if (alpha <= 0.004 || size <= 0) return;
    const g = this.g;
    g.globalAlpha = Math.min(1, alpha);
    if (turn) {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.drawImage(img, -size / 2, -size / 2, size, size);
      g.restore();
    } else g.drawImage(img, x - size / 2, y - size / 2, size, size);
  }

  private readonly frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.clock += dt;
    this.advance(dt);
    this.draw();
    markFrame();
  };

  private draw() {
    const { g, W, H, S, art } = this;
    const { shape } = art;
    const entered = this.phase === 'descend' ? easeOut(this.t / 1.1) : 1;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, W, H);
    // The dark sheet over the game. The room gets a little darker while the middle gathers light.
    const gathering = this.phase === 'center' && this.centerAt < 0 ? clamp01(this.t / 0.6) : 0;
    g.fillStyle = `rgba(9,8,18,${(0.74 + 0.12 * gathering) * clamp01(this.phase === 'descend' ? this.t / 0.5 : 1)})`;
    g.fillRect(0, 0, W, H);

    g.save();
    if (this.shake > 0 && !this.calm) {
      const k = this.shake * this.shake * S * 0.016;
      g.translate(Math.sin(this.clock * 71) * k, Math.cos(this.clock * 83) * k);
    }

    g.globalCompositeOperation = 'lighter';
    this.stamp(this.glow(art.light), this.mx, this.my, S * 1.7, 0.2 * entered + 0.12 * gathering);
    this.drawShaft(entered);

    g.globalCompositeOperation = 'source-over';
    const rise = (1 - entered) * S * 0.25;
    g.globalAlpha = entered;
    g.translate(0, rise);
    g.drawImage(art.frame, this.mx - S / 2, this.my - S / 2, S, S);
    const blur = clamp01((this.speed - 260) / 420);
    if (blur < 1) this.stamp(art.ring, this.mx, this.my, S, entered, this.angle * RAD);
    if (blur > 0) this.stamp(this.blurRing, this.mx, this.my, S, blur, this.angle * RAD);
    if (art.front) this.stamp(art.front, this.mx, this.my, S, entered);
    this.drawInvitation();
    this.drawSockets(blur);
    this.drawWaves();
    this.drawLens();
    g.translate(0, -rise);

    this.drawOrb();
    g.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const left = 1 - p.age / p.life;
      if (p.star) {
        const blink = 0.65 + 0.35 * Math.sin(p.age * 17 + p.size * 9);
        this.stamp(this.glow(p.color), p.x, p.y, p.size * 3.6, left * 0.6);
        this.stamp(this.star(p.color), p.x, p.y, p.size * 6 * blink * (0.4 + left * 0.6), Math.min(1, left * 2));
      } else this.stamp(this.glow(p.color), p.x, p.y, p.size * 5 * (0.5 + left * 0.5), left);
    }
    g.restore();

    if (this.flash > 0) {
      g.globalCompositeOperation = 'lighter';
      const k = this.flash * this.flash * (this.calm ? 0.35 : 1);
      const c = this.centerAt >= 0 ? this.lens() : { x: this.mx, y: this.my - shape.orbit * S };
      this.stamp(this.glow(this.flashColor), c.x, c.y, Math.max(W, H) * 2.4, k);
      this.stamp(this.glow('#ffffff'), c.x, c.y, S * 1.6, k);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  /** Light from the sky while the orb is on its way. */
  private drawShaft(entered: number) {
    const on = this.phase === 'descend' ? entered : this.phase === 'insert' ? 1 : this.phase === 'swallow' ? 1 - clamp01(this.t / 0.42) : 0;
    if (on <= 0) return;
    const wide = this.S * (0.2 - this.grip * 0.09);
    this.g.globalAlpha = on * (this.calm ? 0.85 : 0.85 + Math.sin(this.clock * 1.7) * 0.15);
    this.g.drawImage(this.shaft, this.hover.x - wide, 0, wide * 2, this.slot().y);
  }

  /** What to touch next: a pulse on the slot, then arrows running round the ring. */
  private drawInvitation() {
    const { g, S, art } = this;
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * 4);
    if (this.phase === 'insert') {
      const s = this.slot();
      g.globalCompositeOperation = 'lighter';
      const near = this.grip * (1 - easeInOut(Math.hypot(this.orb.x - s.x, this.orb.y - s.y) / (0.26 * S)));
      this.stamp(this.glow(art.light), s.x, s.y, S * (0.2 + pulse * 0.06 + near * 0.12), 0.55 + pulse * 0.35 + near);
      if (!this.calm && this.grip > 0.01) this.halo(s.x, s.y, S * (0.081 - near * 0.04), S * 0.004, this.grip * 0.8);
    } else if (this.phase === 'swallow' && this.t > 0.42) {
      // The light runs from the slot down both sides of the ring.
      const u = (this.t - 0.42) / (SWALLOW_S - 0.42);
      const r = (art.shape.inner + art.shape.outer) / 2;
      const front = Math.PI * easeInOut(u);
      const back = Math.PI * easeInOut((u - 0.23) / 0.77);
      g.globalCompositeOperation = 'lighter';
      for (const side of [1, -1]) {
        const [from, to] = side > 0 ? [back, front] : [-front, -back];
        this.arc(r, from - Math.PI / 2, to - Math.PI / 2, 1 - 0.8 * easeInOut(u), S * 0.012);
      }
    } else if (this.phase === 'ready') {
      const lens = this.lens();
      g.globalCompositeOperation = 'lighter';
      this.stamp(this.glow(art.light), lens.x, lens.y, lens.r * (2.2 + pulse * 0.5), 0.3 + pulse * 0.35);
    } else if (this.phase === 'cruise' || (this.phase === 'reveal' && this.waiting)) {
      const s = this.slot();
      g.globalCompositeOperation = 'lighter';
      this.stamp(this.glow(art.light), s.x, s.y, S * (0.16 + pulse * 0.05), 0.25 + pulse * 0.4);
    } else if (this.phase === 'turn' && !this.pointer) {
      const r = art.shape.outer - (art.shape.outer - art.shape.orbit - art.shape.socket) * 0.5;
      g.globalCompositeOperation = 'lighter';
      const turn = this.clock * 0.9;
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
    for (const [w, color, a] of [[width * 3.2, this.art.light, alpha * 0.35], [width, '#ffffff', alpha]] as const) {
      g.globalAlpha = clamp01(a);
      g.strokeStyle = color;
      g.lineWidth = w;
      g.beginPath();
      g.arc(this.mx, this.my, r * this.S, from, to);
      g.stroke();
    }
  }

  /** A thin circle of the machine's own light. */
  private halo(x: number, y: number, radius: number, width: number, alpha: number) {
    const { g } = this;
    g.strokeStyle = this.art.light;
    g.beginPath();
    g.arc(x, y, radius, 0, TAU);
    for (const [w, a] of [[width * 3.5, alpha * 0.32], [width, alpha]] as const) {
      g.lineWidth = w;
      g.globalAlpha = a;
      g.stroke();
    }
  }

  private drawSockets(blur: number) {
    const { g, S, art } = this;
    const size = art.shape.socket * S * 2;
    if (blur > 0) {
      g.globalCompositeOperation = 'lighter';
      // Streaks of light race with the glass.
      const wide = (art.shape.outer - art.shape.inner) * 0.36;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + this.angle * RAD * (0.8 + i * 0.03);
        this.arc(art.shape.orbit + ((i % 5) / 2 - 1) * wide, a, a + 0.5 + (i % 3) * 0.3, blur * 0.5, S * 0.0028);
      }
    }
    // An epic flickers before the ring moves on to it.
    if (this.phase === 'reveal' && !this.stepLit && !this.waiting) {
      const { hold } = revealBeat(this.result.ring[this.step], this.step === 0);
      if (hold > 0.2 && this.t < hold) {
        const p = this.socketAt(socketAtTop(this.stepFrom + this.direction * SOCKET_STEP));
        g.globalCompositeOperation = 'lighter';
        this.stamp(this.glow('#ffffff'), p.x, p.y, size * (1.2 + this.t), (0.4 + 0.4 * Math.sin(this.t * 60)) * (this.t / hold));
      }
    }
    for (let i = 0; i < RING_SOCKETS; i++) {
      const lit = this.lit[i];
      if (!lit) continue;
      const p = this.socketAt(i);
      const age = this.clock - lit.at;
      const on = easeOut(age / 0.25);
      const pop = 1 + 0.35 * (1 - easeOut(age / 0.45));
      // The good ones swell out of their socket and settle back.
      const swell = this.calm ? 1 : 1 + [0, 0, 0.28, 0.5][rarityRank(lit.rarity)] * (1 - easeInOut(age / 0.55));
      const color = lightOf(lit.rarity);
      const rank = rarityRank(lit.rarity);
      const breath = 0.88 + 0.12 * Math.sin(this.clock * 2.6 + i);
      const left = fade(age / (rank === 3 ? 0.62 : 0.4));
      g.globalCompositeOperation = 'source-over';
      this.stamp(this.gem(color), p.x, p.y, size * swell, on);
      g.globalCompositeOperation = 'lighter';
      this.stamp(this.glow(color), p.x, p.y, size * (1.7 + rank * 0.35) * pop, on * (0.35 + rank * 0.14) * breath);
      if (RAY_POINTS[lit.rarity]) this.stamp(this.ray(lit.rarity), p.x, p.y, size * (rank === 3 ? 2.9 : 1.9) * pop * swell * swell, on * (0.65 + 0.3 * left), this.calm ? 0 : age * 0.25);
      if (RAY_POINTS[lit.rarity] && !this.calm) this.stamp(this.star('#ffffff'), p.x, p.y, size * (1 + 2.2 * left) * swell, left);
    }
    g.globalCompositeOperation = 'source-over';
  }

  private drawWaves() {
    const { g } = this;
    g.globalCompositeOperation = 'lighter';
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      const k = (this.clock - w.at) / w.life;
      if (k >= 1) this.waves.splice(i, 1);
      if (k <= 0 || k >= 1) continue;
      const p = this.socketAt(w.socket);
      const r = this.art.shape.socket * this.S;
      const left = fade(k);
      g.strokeStyle = w.color;
      for (const [width, alpha] of [[0.34, 0.28], [0.1, 0.88]] as const) {
        g.globalAlpha = alpha * left;
        g.lineWidth = r * width * (1 - k * 0.35);
        g.beginPath();
        g.arc(p.x, p.y, r * lerp(1, w.reach, easeOut(k)), 0, TAU);
        g.stroke();
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  private drawLens() {
    if (this.phase !== 'center' && this.centerAt < 0) return;
    const { g } = this;
    const lens = this.lens();
    const size = lens.r * 2;
    const rarity = this.result.center;
    const color = lightOf(rarity);
    if (this.centerAt < 0) {
      const k = clamp01(this.t / (this.calm ? CHARGE_S * 0.6 : CHARGE_S));
      // It wavers between the two possible colours, faster and faster, and gives nothing away.
      const other = Math.sin(this.t * this.t * 9) > 0 ? lightOf('epic') : lightOf('rare');
      g.globalCompositeOperation = 'lighter';
      this.stamp(this.glow(other), lens.x, lens.y, size * (0.4 + k * 1.1), 0.25 + k * 0.65);
      this.stamp(this.glow('#ffffff'), lens.x, lens.y, size * easeIn(k) * 1.1, k);
      for (let i = 0; i < RING_SOCKETS; i++) {
        const lit = this.lit[i];
        if (!lit || this.calm) continue;
        // Every other socket sends a heavy beam, the rest a hair-thin one that takes the longer way round.
        // The last are in a little before the lens opens, for a short still beat.
        const main = i % 2 === 0;
        const start = main ? (i / 2) * 0.055 : 0.1 + ((i * 3) % 10) * 0.035;
        this.stream(this.socketAt(i), lens, (k - start) / (main ? 0.7 : 0.52), lightOf(lit.rarity), main);
      }
    } else {
      const age = this.clock - this.centerAt;
      const pop = 1 + 0.5 * (1 - easeOut(age / 0.7));
      const breath = 0.9 + 0.1 * Math.sin(this.clock * 2.2);
      g.globalCompositeOperation = 'source-over';
      this.stamp(this.gem(color), lens.x, lens.y, size, 1);
      g.globalCompositeOperation = 'lighter';
      const turn = this.calm ? 0 : age * 0.25;
      const left = fade(age / 0.82);
      const reach = rarity === 'epic' ? 3.4 : 2.5;
      this.stamp(this.ray(rarity), lens.x, lens.y, size * reach * pop, 0.65 + 0.3 * left, turn);
      if (rarity === 'epic') this.stamp(this.ray(rarity), lens.x, lens.y, size * 2.5 * pop, 0.49, -turn);
      if (!this.calm) this.stamp(this.star('#ffffff'), lens.x, lens.y, size * (1 + 2.2 * left), left);
      this.stamp(this.glow(color), lens.x, lens.y, size * 2.3 * pop, 0.6 * breath);
    }
    g.globalCompositeOperation = 'source-over';
  }

  /** A long ribbon that winds into the lens: thin at the tail, full at the head. Heavy beams and thin ones, nothing between. */
  private stream(from: { x: number; y: number }, lens: { x: number; y: number }, t: number, color: string, main: boolean) {
    if (t <= 0 || t >= 1) return;
    const { g, S } = this;
    const radius = Math.hypot(from.x - lens.x, from.y - lens.y);
    const start = Math.atan2(from.y - lens.y, from.x - lens.x);
    const swirl = this.direction * (main ? 3.3 : 4.6);
    // The tail leaves late, so the ribbon spans most of the way before it is drawn in.
    const head = easeInOut(Math.min(1, t * 2));
    const tail = easeInOut(Math.max(0, t * 2 - 1));
    const width = S * (main ? 0.025 : 0.0036);
    const alpha = easeInOut(t / 0.16) * easeInOut((1 - t) / 0.16);
    const at = (k: number) => {
      const a = start + swirl * k * k;
      return { x: lens.x + Math.cos(a) * radius * (1 - k), y: lens.y + Math.sin(a) * radius * (1 - k) };
    };
    const spine = Array.from({ length: STREAM_STEPS + 1 }, (_, n) => at(lerp(tail, head, n / STREAM_STEPS)));
    for (const [grow, paint, on] of [[2.8, color, 0.2], [1.5, color, 0.5], [0.6, '#ffffff', 0.95]] as const) {
      g.fillStyle = paint;
      g.globalAlpha = alpha * on;
      g.beginPath();
      // Out along one edge and back along the other.
      for (const side of [1, -1]) {
        for (let n = 0; n <= STREAM_STEPS; n++) {
          const i = side > 0 ? n : STREAM_STEPS - n;
          const u = i / STREAM_STEPS;
          const a = spine[Math.max(0, i - 1)];
          const b = spine[Math.min(STREAM_STEPS, i + 1)];
          const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const half = (side * width * grow * u * (1 - u ** 7)) / 2;
          g.lineTo(spine[i].x - ((b.y - a.y) / long) * half, spine[i].y + ((b.x - a.x) / long) * half);
        }
      }
      g.fill();
    }
  }

  private drawOrb() {
    let size = this.orbRadius() * 2;
    let alpha = 1;
    if (this.phase === 'swallow') {
      const k = clamp01((this.t - 0.26) / 0.18);
      size *= 1 - k * 0.75;
      alpha = 1 - easeIn(k);
    } else if (this.phase !== 'descend' && this.phase !== 'insert') return;
    const { g } = this;
    const held = this.pointer?.mode === 'orb' ? 1.15 : 1;
    const breath = 1 + Math.sin(this.clock * 3) * 0.06;
    g.globalCompositeOperation = 'lighter';
    this.stamp(this.glow(this.art.light), this.orb.x, this.orb.y, size * 4.2 * breath * held, alpha * 0.8);
    g.globalCompositeOperation = 'source-over';
    this.stamp(this.gem(this.art.light), this.orb.x, this.orb.y, size * held, alpha);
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
