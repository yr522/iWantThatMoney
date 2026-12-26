import type { ItemRarity } from '@moratorium/shared';
import { rarityColor } from './gachaRules';
import { SOCKET_STEP } from './gachaWheel';

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const MAX_PARTICLES = 128;
type Point = { x: number; y: number };

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  fall: number;
  star: boolean;
}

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

const makeGem = (color: string) =>
  picture(256, (g, s) => {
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

const makeRays = (color: string, points: number) =>
  picture(points === 4 ? 96 : 384, (g, s) => {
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

export const lightOf = (rarity: ItemRarity) => (rarity === 'epic' ? '#ffa726' : rarityColor(rarity));

const RAY_POINTS: Record<ItemRarity, number> = { common: 0, uncommon: 0, rare: 8, epic: 16 };

/** The lit socket as a still picture for the result cards. CSS conic gradients and masks stall their first frame. */
export function drawBead(canvas: HTMLCanvasElement, rarity: ItemRarity) {
  const size = 168;
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const color = lightOf(rarity);
  const inset = size * 0.08;
  g.drawImage(makeGem(color), inset, inset, size - inset * 2, size - inset * 2);
  if (!RAY_POINTS[rarity]) return;
  g.globalCompositeOperation = 'lighter';
  g.drawImage(makeRays(color, RAY_POINTS[rarity]), 0, 0, size, size);
}

// Reuse the costly ring exposure across repeat draws.
const smears = new WeakMap<CanvasImageSource, HTMLCanvasElement>();

export class GachaLights {
  readonly particles: Particle[] = [];
  readonly shaft: HTMLCanvasElement;
  readonly blurRing: HTMLCanvasElement;
  private readonly glows = new Map<string, HTMLCanvasElement>();
  private readonly gems = new Map<string, HTMLCanvasElement>();
  private readonly stars = new Map<string, HTMLCanvasElement>();
  private readonly rays = new Map<ItemRarity, HTMLCanvasElement>();

  constructor(private readonly g: CanvasRenderingContext2D, ring: CanvasImageSource, light: string) {
    this.blurRing = smears.get(ring) ?? this.smearRing(ring);
    smears.set(ring, this.blurRing);
    this.shaft = picture(256, (ctx, s) => {
      const fade = ctx.createLinearGradient(0, 0, 0, s);
      fade.addColorStop(0, rgba(light, 0.32));
      fade.addColorStop(1, rgba(light, 0));
      ctx.fillStyle = fade;
      for (const k of [1, 0.45]) {
        ctx.beginPath();
        ctx.moveTo(s * (0.5 - 0.15 * k), 0);
        ctx.lineTo(s * (0.5 + 0.15 * k), 0);
        ctx.lineTo(s * (0.5 + 0.5 * k), s);
        ctx.lineTo(s * (0.5 - 0.5 * k), s);
        ctx.fill();
      }
    });
    // Warm the small textures before any timed beats.
    this.glow(light);
    this.gem(light);
    this.star(light);
    this.glow('#ffffff');
    this.star('#ffffff');
    for (const rarity of ['common', 'uncommon', 'rare', 'epic'] as const) {
      const color = lightOf(rarity);
      this.gem(color);
      this.glow(color);
      if (RAY_POINTS[rarity]) {
        this.star(color);
        this.ray(rarity);
      }
    }
  }

  glow(color: string) {
    let c = this.glows.get(color);
    if (!c) this.glows.set(color, (c = makeGlow(color)));
    return c;
  }

  gem(color: string) {
    let c = this.gems.get(color);
    if (!c) this.gems.set(color, (c = makeGem(color)));
    return c;
  }

  star(color: string) {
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
  private smearRing(ring: CanvasImageSource): HTMLCanvasElement {
    return picture(550, (g, s) => {
      const copies = 30;
      for (let i = 0; i < copies; i++) {
        g.save();
        g.globalAlpha = 1 / (i + 1);
        g.translate(s / 2, s / 2);
        g.rotate((i / (copies - 1) - 0.5) * SOCKET_STEP * 0.9 * RAD);
        g.drawImage(ring, -s / 2, -s / 2, s, s);
        g.restore();
      }
    });
  }

  stamp(img: CanvasImageSource, x: number, y: number, size: number, alpha: number, turn = 0) {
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

  ring(x: number, y: number, radius: number, color: string, width: number, alpha: number) {
    if (alpha <= 0 || radius <= 0) return;
    const g = this.g;
    g.beginPath();
    g.arc(x, y, radius, 0, TAU);
    g.globalAlpha = alpha * 0.32;
    g.strokeStyle = color;
    g.lineWidth = width * 3.5;
    g.stroke();
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }

  // Keep the brightest part on the glass, even when the outer wave has travelled far.
  bloom(p: Point, size: number, rarity: ItemRarity, age: number, center: boolean, intensity = 1) {
    const epic = rarity === 'epic';
    const color = lightOf(rarity);
    const u = Math.min(1, age / (center ? 0.82 : epic ? 0.62 : 0.4));
    const tail = (1 - u) ** 2;
    const reach = center ? 2.1 : epic ? 1.85 : 1.28;
    if (u < 1) {
      this.ring(p.x, p.y, size * (0.44 + (reach - 0.44) * (1 - tail)), color, size * 0.026, 0.88 * tail);
      this.stamp(this.glow(color), p.x, p.y, size * reach * 2.3, tail * 0.58);
      this.stamp(this.star('#ffffff'), p.x, p.y, size * (1 + tail * 2.2), tail);
    }
    const turn = age * 0.25;
    this.stamp(this.ray(rarity), p.x, p.y, size * (reach * 1.55 + tail * 1.5), (0.65 + tail * 0.3) * intensity, turn);
    if (epic) {
      this.stamp(this.ray(rarity), p.x, p.y, size * (1.85 + tail), 0.49 * intensity, -turn);
      this.ring(p.x, p.y, size * (0.535 + 0.27 * tail), '#ffe19a', size * 0.014, 0.68 * intensity);
    }
  }

  // A short section of a quadratic path, with both ends moving into the lens.
  stream(from: Point, to: Point, direction: number, t: number, size: number) {
    if (t <= 0 || t >= 1) return;
    const head = Math.min(1, t * 1.38);
    const tail = Math.max(0, t * 1.38 - 0.38);
    const dx = to.x - from.x, dy = to.y - from.y;
    const bend = direction * 1.18;
    const x = from.x + dx * head - dy * bend * head * (1 - head);
    const y = from.y + dy * head + dx * bend * head * (1 - head);
    const startX = from.x + dx * tail - dy * bend * tail * (1 - tail);
    const startY = from.y + dy * tail + dx * bend * tail * (1 - tail);
    const mid = (head - tail) / 2;
    const alpha = Math.sin(t * Math.PI);
    const g = this.g;
    g.beginPath();
    g.moveTo(startX, startY);
    g.quadraticCurveTo(startX + mid * (dx - dy * bend * (1 - 2 * tail)),
      startY + mid * (dy + dx * bend * (1 - 2 * tail)), x, y);
    g.lineWidth = size * 0.016;
    g.lineCap = 'round';
    g.strokeStyle = '#ffffff';
    g.globalAlpha = alpha * 0.63;
    g.stroke();
    this.stamp(this.glow('#ffffff'), x, y, size * 0.48, alpha * 0.64);
    this.stamp(this.star('#ffffff'), x, y, size * 0.45, alpha);
  }

  trail(dt: number, perSecond: number, orb: Point, r: number, color: string) {
    if (this.particles.length >= MAX_PARTICLES || Math.random() > dt * perSecond) return;

    this.particles.push({
      x: orb.x + (Math.random() - 0.5) * r * 1.4, y: orb.y + (Math.random() - 0.5) * r,
      vx: (Math.random() - 0.5) * r, vy: -Math.random() * r * 1.5,
      age: 0, life: 0.22 + Math.random() * 0.32, size: r * (0.15 + Math.random() * 0.2), color, fall: 0, star: false,
    });
  }

  burst(S: number, x: number, y: number, color: string, count: number, power: number) {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const a = Math.random() * TAU;
      const v = (0.2 + Math.random() * 0.8) * power * S * 0.8;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.4 + Math.random() * 0.8 * Math.max(0.6, power),
        size: S * (0.006 + Math.random() * 0.012), color: Math.random() < 0.3 ? '#ffffff' : color, fall: 0, star: false,
      });
    }
  }

  /** Stars thrown up out of a socket that fall back down. */
  fountain(S: number, x: number, y: number, color: string, count: number, power: number) {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const v = (0.35 + Math.random() * 0.65) * power * S;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.7 + Math.random() * 0.7,
        size: S * (0.015 + Math.random() * 0.02), color: Math.random() < 0.25 ? '#ffffff' : color, fall: S * 1.9, star: true,
      });
    }
  }

  twinkle(p: Point, r: number, color: string) {
    if (this.particles.length >= MAX_PARTICLES / 2) return;
    const a = Math.random() * TAU;
    const far = r * (0.7 + Math.random() * 0.8);
    this.particles.push({
      x: p.x + Math.cos(a) * far, y: p.y + Math.sin(a) * far, vx: Math.cos(a) * r * 0.4, vy: Math.sin(a) * r * 0.4 - r * 0.5,
      age: 0, life: 0.6 + Math.random() * 0.6, size: r * (0.16 + Math.random() * 0.2), color, fall: 0, star: true,
    });
  }

  advance(dt: number) {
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

  draw() {
    this.g.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const left = 1 - p.age / p.life;
      if (p.star) {
        const blink = 0.65 + 0.35 * Math.sin(p.age * 7 + p.size * 9);
        this.stamp(this.glow(p.color), p.x, p.y, p.size * 3.6, left * 0.6);
        this.stamp(this.star(p.color), p.x, p.y, p.size * 6 * blink * (0.4 + left * 0.6), Math.min(1, left * 2));
      } else this.stamp(this.glow(p.color), p.x, p.y, p.size * 5 * (0.5 + left * 0.5), left);
    }
  }
}
