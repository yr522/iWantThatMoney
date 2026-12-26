/**
 * Draws the ranch animals as pixel art and writes one sheet per kind to assets/game-source/maps/solaris_ranch/.
 * Run `npm run draw:ranch-animals`, then `npm run images -- solaris_ranch`.
 *
 * A sheet has one row per coat and these columns: stand, four walking frames, head down, lying, happy. Everything faces
 * right. Every kind has a grown sheet (`animal_<kind>.png`) and a young one (`animal_<kind>_baby.png`).
 * Sizes and columns are read by the client from `RANCH_SPRITES` and `RANCH_BABY_SPRITES` (apps/client/src/game/ranchSprites.ts).
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/game-source/maps/solaris_ranch');

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** A small picture built from shaded parts. Later parts lie in front; where they overlap the edge gets a darker line. */
class Sprite {
  constructor(w, h) {
    Object.assign(this, { w, h, part: new Int16Array(w * h), tone: new Float32Array(w * h), ramps: [null] });
  }

  /** `inside(x, y)` returns null outside, else the surface direction [nx, ny] (-1..1), lit from the upper left. */
  stamp(ramp, inside, { shade = 0 } = {}) {
    const id = this.ramps.push(ramp) - 1;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const n = inside(x + 0.5, y + 0.5);
        if (!n) continue;
        const nz = Math.sqrt(Math.max(0, 1 - n[0] ** 2 - n[1] ** 2));
        this.part[y * this.w + x] = id;
        this.tone[y * this.w + x] = Math.max(0, Math.min(0.999, 0.46 - n[0] * 0.2 - n[1] * 0.44 + nz * 0.14 - shade));
      }
    }
    return id;
  }

  oval(ramp, cx, cy, rx, ry, o = {}) {
    const [c, s] = [Math.cos(o.turn ?? 0), Math.sin(o.turn ?? 0)];
    return this.stamp(ramp, (x, y) => {
      const [dx, dy] = [x - cx, y - cy];
      const [a, b] = [(dx * c + dy * s) / rx, (-dx * s + dy * c) / ry];
      if (a * a + b * b > 1) return null;
      return [a * c - b * s, a * s + b * c];
    }, o);
  }

  /** A tapered stick from one point to another. */
  limb(ramp, x0, y0, x1, y1, r0, r1, o = {}) {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const len2 = dx * dx + dy * dy || 1;
    return this.stamp(ramp, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const r = r0 + (r1 - r0) * t;
      const [nx, ny] = [(x - x0 - dx * t) / r, (y - y0 - dy * t) / r];
      return nx * nx + ny * ny > 1 ? null : [nx * 0.85, ny * 0.85];
    }, o);
  }

  /** Recolours pixels of one part. */
  patch(id, ramp, where) {
    const to = this.ramps.push(ramp) - 1;
    for (let i = 0; i < this.part.length; i++) if (this.part[i] === id && where((i % this.w) + 0.5, Math.floor(i / this.w) + 0.5)) this.part[i] = to;
    (this.joined ??= []).push([id, to]);
  }

  dot(color, ...points) {
    const id = this.ramps.push([color]) - 1;
    (this.flat ??= new Set()).add(id);
    for (const [x, y] of points) this.part[Math.floor(y) * this.w + Math.floor(x)] = id;
  }

  pixels(outline) {
    const { w, h, part, tone, ramps } = this;
    const same = (a, b) => a === b || this.joined?.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    const out = Buffer.alloc(w * h * 4);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : part[y * w + x]);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const id = part[y * w + x];
        const near = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
        let color;
        if (!id) {
          if (!near.some((n) => n && !this.flat?.has(n))) continue;
          color = outline;
        } else {
          const ramp = ramps[id];
          let step = Math.floor(tone[y * w + x] * ramp.length);
          // The part in front keeps a dark rim against what is behind it, below and to the right of it.
          if (ramp.length > 1 && [near[1], near[3]].some((n) => n && n < id && !same(n, id) && !this.flat?.has(n))) step = 0;
          color = ramp[step];
        }
        out.set([...hex(color), 255], (y * w + x) * 4);
      }
    }
    return out;
  }
}

const lerp = (a, b, t) => a + (b - a) * t;
/** Foot positions of a four-beat walk: `swing` along the way, `lift` off the ground. */
function stride(frame, offset, reach, height) {
  if (frame === null) return { swing: 0, lift: 0 };
  const t = (frame / 4 + offset) % 1;
  return t < 0.5 ? { swing: lerp(reach, -reach, t * 2), lift: 0 } : { swing: lerp(-reach, reach, t * 2 - 1), lift: Math.sin((t * 2 - 1) * Math.PI) * height || height * 0.35 };
}
const POSES = [
  { frame: null }, { frame: 0 }, { frame: 1 }, { frame: 2 }, { frame: 3 }, { frame: null, down: true }, { frame: null, lying: true }, { frame: null, happy: true },
];
const EYE = '#1c1618';
const BLUSH = '#f4a0ac';
/** Eyes closed in a smile: a little arch. */
const smile = (s, x, y) => s.dot(EYE, [x - 1, y + 1], [x, y], [x + 1, y + 1]);
const blush = (s, x, y, wide = true) => s.dot(BLUSH, ...(wide ? [[x, y], [x + 1, y]] : [[x, y]]));

// ───────────── Sheep ─────────────
const SHEEP = [
  { wool: ['#a79c92', '#cfc4b6', '#e8dfd0', '#f7f1e4', '#fffdf6'], face: ['#4a3d3b', '#5f504b', '#76655c'] },
  { wool: ['#a08a72', '#c9b08f', '#e2cda9', '#f2e2c4', '#fbf2dd'], face: ['#d9b48d', '#eccaa3', '#f8dfbd'] },
  { wool: ['#4b4650', '#645e69', '#7f7882', '#9a929a', '#b5adb2'], face: ['#2d2930', '#3b363f', '#4d4751'] },
];
function sheep(coat, { frame, down, lying, happy }) {
  const s = new Sprite(56, 44);
  const bob = frame === 1 || frame === 3 || happy ? -1 : 0;
  const by = (lying ? 29 : 21) + bob;
  const legs = [[17, 0.5, true], [36, 0, true], [20, 0, false], [39, 0.5, false]];
  if (!lying) {
    for (const [x, off, far] of legs) {
      const { swing, lift } = stride(frame, off, 4, 3);
      s.limb(coat.face, x, by + 7, x + swing, 40.5 - lift, 2.6, 2, { shade: far ? 0.3 : 0 });
    }
  }
  s.oval(coat.wool, 8.5, by - 1, 3.4, 3.2);
  // Fleece: curls around the rim, then the round body over their inner halves.
  const curls = lying ? 11 : 12;
  for (let i = 0; i < curls; i++) {
    const a = (i / curls) * Math.PI * 2 + 0.2;
    s.oval(coat.wool, 26 + Math.cos(a) * 14.5, by + Math.sin(a) * 8.6, 5.2, 4.8, { shade: Math.sin(a) > 0.3 ? 0.12 : 0 });
  }
  s.oval(coat.wool, 26, by - 0.5, 14.5, 8.6);
  for (const [x, y] of [[19, -4], [28, -5], [35, -1], [23, 2], [14, 1], [31, 4]]) s.oval(coat.wool, x, by + y, 4.1, 3.3, { shade: y > 0 ? 0.1 : -0.02 });
  const [hx, hy] = down ? [45, by + 11] : lying ? [45, by - 3] : [45, by - 7];
  s.oval(coat.face, hx - 4.6, hy + 0.4, 3.6, 1.8, { turn: 0.5, shade: 0.1 });
  s.oval(coat.face, hx, hy + 1, 5.4, 4.6, { turn: down ? 0.9 : 0.35 });
  s.oval(coat.face, hx + 3, hy + (down ? 4 : 2.6), 3.3, 2.9);
  for (const [x, y, r] of [[-3, -4, 3.4], [0.8, -4.6, 3.3], [-5.4, -1.4, 3]]) s.oval(coat.wool, hx + x, hy + y, r, r * 0.9);
  const [ex, ey] = down ? [hx + 1, hy + 2] : [hx + 1.6, hy];
  if (lying) s.dot('#1c1618', [ex, ey + 0.6], [ex + 1, ey + 0.6]);
  else if (happy) {
    smile(s, ex, ey - 0.5);
    blush(s, ex - 1, ey + 2);
  } else {
    s.dot('#1c1618', [ex, ey], [ex, ey + 1]);
    s.dot('#ffffff', [ex + 1, ey]);
  }
  s.dot('#e79a9a', [hx + 5, hy + (down ? 5 : 2)]);
  return s.pixels('#3a2f33');
}

// ───────────── Cow ─────────────
const COW = [
  { hide: ['#a99c94', '#cfc3b8', '#e9e0d4', '#f8f3e9', '#fffefa'], spot: ['#2b2529', '#3b3439', '#4f464b', '#665b5e', '#7c7070'] },
  { hide: ['#a99c94', '#cfc3b8', '#e9e0d4', '#f8f3e9', '#fffefa'], spot: ['#6a3a20', '#87502b', '#a56a3a', '#bf854e', '#d39d66'] },
  { hide: ['#7a4425', '#9a5b30', '#b87440', '#cf9058', '#e1aa74'], spot: ['#b99a74', '#d8bb91', '#ebd3ab', '#f6e5c6', '#fdf3de'] },
];
const PINK = ['#b96f70', '#d98f8c', '#f0b0a8', '#f9c9bf'];
const HORN = ['#a98d62', '#d3b985', '#efdcb0'];
const HOOF = ['#2c2424', '#43383a'];
function cow(coat, { frame, down, lying, happy }) {
  const s = new Sprite(76, 56);
  const bob = frame === 1 || frame === 3 || happy ? -1 : 0;
  const by = (lying ? 38 : 26) + bob;
  if (!lying) {
    for (const [x, off, far] of [[17, 0.5, true], [47, 0, true], [21, 0, false], [51, 0.5, false]]) {
      const { swing, lift } = stride(frame, off, 5, 3.5);
      const knee = [x + swing * 0.55 + (lift > 1 ? 1.5 : 0), by + 15];
      s.limb(coat.hide, x, by + 6, knee[0], knee[1], 4.2, 2.9, { shade: far ? 0.32 : 0.05 });
      s.limb(coat.hide, knee[0], knee[1], x + swing, 50 - lift, 2.8, 2.5, { shade: far ? 0.32 : 0.05 });
      s.limb(HOOF, x + swing, 51 - lift, x + swing + 0.8, 52.4 - lift, 2.8, 2.8, { shade: far ? 0.2 : 0 });
    }
  } else {
    s.limb(coat.hide, 20, 50, 31, 51.5, 3.4, 2.4);
    s.limb(coat.hide, 46, 50, 57, 51.5, 3.2, 2.4);
    s.limb(HOOF, 32.5, 52, 34, 52, 2.3, 2.3);
    s.limb(HOOF, 58.5, 52, 60, 52, 2.3, 2.3);
  }
  // Tail with its tuft.
  const wag = happy ? 2.5 : frame === null ? 0 : [1.5, 0, -1.5, 0][frame];
  s.limb(coat.hide, 11, by - 7, 6.5 + wag * 0.5, by + 5, 1.7, 1.3, { shade: 0.1 });
  s.oval(coat.spot, 6.2 + wag, by + 8, 2.3, 3.6);
  if (!lying) s.oval(PINK, 27, by + 10.5, 5.6, 4);
  const body = s.stamp(coat.hide, (x, y) => {
    // A barrel: flat along the back, round at both ends.
    const dx = Math.max(0, Math.abs(x - 33) - 11) / 12.5 * Math.sign(x - 33);
    const dy = (y - by) / (11 + (x > 38 ? 0.8 : 0));
    return dx * dx + dy * dy > 1 ? null : [dx, dy];
  });
  s.patch(body, coat.spot, (x, y) => {
    const wob = Math.sin(x * 0.9) * 0.8 + Math.sin(y * 1.1 + 1) * 0.8;
    const y0 = y - by;
    return [[17, -3, 7, 8], [36, -8, 8.5, 6.5], [44, 6, 6, 5], [27, 8, 4.5, 3]].some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y0 - cy) / ry) ** 2 < 1 + wob * 0.16);
  });
  const [hx, hy] = down ? [61, by + 14] : lying ? [60, by - 8] : [60, by - 9];
  s.limb(coat.hide, 49, by - 3, hx - 2, hy + 1, 7.6, 5, { shade: 0.04 });
  s.limb(HORN, hx - 1.5, hy - 5, hx - 0.5, hy - 9, 1.5, 1, { shade: 0.25 });
  s.oval(coat.spot, hx - 6.5, hy - 2.4, 4.4, 2, { turn: down ? 0.7 : 0.35 });
  const head = s.oval(coat.hide, hx, hy, 6.4, 6, { turn: 0.3 });
  s.patch(head, coat.spot, (x, y) => x < hx + 0.5 - (y - hy) * 0.35);
  s.oval(PINK, hx + 4.4, hy + (down ? 5.2 : 3.8), 4.8, 3.6, { turn: down ? 0.6 : 0.15 });
  s.limb(HORN, hx + 1.4, hy - 5, hx + 3, hy - 9.4, 1.6, 1);
  if (lying) s.dot('#1c1618', [hx + 1, hy + 0.4], [hx + 2, hy + 0.4], [hx + 3, hy + 0.4]);
  else if (happy) {
    smile(s, hx + 2, hy - 1.6);
    blush(s, hx + 1, hy + 1.2);
  } else {
    s.dot('#1c1618', [hx + 2, hy - 1.4], [hx + 2, hy - 0.4], [hx + 1, hy - 0.4], [hx + 1, hy - 1.4]);
    s.dot('#ffffff', [hx + 2, hy - 1.4]);
  }
  s.dot('#8a4a4e', [hx + 6.4, hy + (down ? 5 : 3)], [hx + 3.4, hy + (down ? 6.4 : 5.6)], [hx + 4.4, hy + (down ? 7 : 5.9)]);
  return s.pixels('#33282b');
}

// ───────────── Rabbit ─────────────
const RABBIT = [
  { fur: ['#a69a90', '#cdc2b5', '#e8dfd2', '#f8f2e7', '#fffefa'], belly: ['#cdc2b5', '#eae2d6', '#ffffff'] },
  { fur: ['#7d5330', '#9f6e42', '#be8c58', '#d5a873', '#e8c494'], belly: ['#c9ae8c', '#ead5b4', '#fbf0da'] },
  { fur: ['#5c5a63', '#77747e', '#93909a', '#aeabb3', '#c8c5cb'], belly: ['#a9a6ae', '#d0cdd3', '#efedf0'] },
];
function rabbit(coat, { frame, down, lying, happy }) {
  const s = new Sprite(34, 32);
  // One hop: gather, push off, fly, land. Happy, it bounces with its ears up.
  const hop = happy ? { y: -1.5, long: 0, ear: -0.3 } : frame === null ? { y: 0, long: 0, ear: 0 } : [{ y: 0, long: -0.6, ear: 0 }, { y: -2, long: 1.4, ear: 0.5 }, { y: -4.5, long: 2, ear: 1 }, { y: -1.5, long: 0.6, ear: 0.4 }][frame];
  const by = (lying ? 24.5 : 21) + hop.y;
  const x0 = 13;
  const foot = 28.5;
  const [hx, hy] = down ? [23.5 + hop.long, by + 2] : lying ? [23.5, by - 2] : [22.5 + hop.long, by - 5.5];
  // Far ear, far feet.
  const ear = (dx, shade) => {
    const back = lying ? 7 : 2.5 + hop.ear * 4 + (down ? 3 : 0);
    const up = lying ? 2 : 9.5 - hop.ear * 4;
    s.limb(coat.fur, hx - 1 + dx, hy - 3, hx - 1 + dx - back, hy - 3 - up, 1.7, 1.9, { shade });
    if (!shade) s.limb(PINK, hx - 1.2 + dx - back * 0.35, hy - 3 - up * 0.35, hx - 1 + dx - back * 0.92, hy - 3 - up * 0.92, 0.7, 0.8);
  };
  ear(-1.8, 0.24);
  const lift = frame === 2 ? 3.4 : frame === 1 || frame === 3 ? 1 : 0;
  if (!lying) {
    s.limb(coat.fur, x0 + 6 + hop.long, by + 3, x0 + 8 + hop.long * 1.8, foot - lift, 1.8, 1.5, { shade: 0.26 });
    s.limb(coat.fur, x0 - 3 - hop.long, foot - 0.3 - lift, x0 + 1 - hop.long * 2, foot - lift, 1.7, 1.5, { shade: 0.26 });
  }
  s.oval(coat.belly, x0 - 7.6 - hop.long * 0.4, by + (lying ? 0.5 : 1.2), 2.9, 2.8);
  s.oval(coat.fur, x0 + 2, by + 0.4, 8.4 + hop.long, 6 - Math.max(0, hop.long) * 0.4, { turn: lying ? 0 : -0.16 });
  s.oval(coat.belly, x0 + 8.4 + hop.long * 0.7, by + 1.6, 3.2, 3.6);
  s.oval(coat.fur, x0 - 2.4 - hop.long * 0.4, by + 1.8, 5.2, 4.8);
  if (!lying) {
    s.limb(coat.fur, x0 - 2.4 - hop.long, foot, x0 + 2.6 - hop.long * 2.2, foot + 0.3 - lift * 0.9, 1.8, 1.6);
    s.limb(coat.fur, x0 + 8 + hop.long, by + 3.6, x0 + 9.6 + hop.long * 1.7, foot + 0.2 - lift, 1.8, 1.5);
  } else s.limb(coat.fur, x0 + 6, foot, x0 + 11, foot, 1.6, 1.5);
  s.oval(coat.fur, hx, hy, 5.2, 4.6, { turn: down ? 0.5 : 0.15 });
  s.oval(coat.belly, hx + 2.9, hy + (down ? 2.4 : 1.7), 2.6, 2.1);
  ear(0.6, 0);
  const [ex, ey] = down ? [hx + 1.4, hy + 0.2] : [hx + 1.6, hy - 1.2];
  if (lying) s.dot('#1c1618', [ex, ey + 1], [ex + 1, ey + 1]);
  else if (happy) {
    smile(s, ex, ey);
    blush(s, ex - 1, ey + 2.4);
  } else {
    s.dot('#1c1618', [ex, ey], [ex, ey + 1]);
    s.dot('#ffffff', [ex + 1, ey]);
  }
  s.dot('#e38a90', [hx + 5, hy + (down ? 2 : 0.8)]);
  return s.pixels('#3b2f31');
}

// ───────────── Chicken ─────────────
const CHICKEN = [
  { feather: ['#a89f94', '#cfc6b9', '#e9e2d6', '#f8f4ec', '#fffefa'], wing: ['#b9b0a4', '#d9d1c4', '#efe9de'] },
  { feather: ['#6e3f1f', '#8e5630', '#ad6f42', '#c98b5a', '#dfa877'], wing: ['#5a321a', '#7a4828', '#9a6038'] },
  { feather: ['#22232b', '#33343f', '#474857', '#5d5f70', '#767a8c'], wing: ['#1b1c22', '#2b2c35', '#3d3f4b'] },
];
const COMB = ['#9e2027', '#c9343b', '#e45a55'];
const BEAK = ['#b9781a', '#e0a136', '#f6c75e'];
function chicken(coat, { frame, down, lying, happy }) {
  const s = new Sprite(36, 34);
  const bob = frame === 1 || frame === 3 ? -1 : happy ? -1.5 : 0;
  const by = (lying ? 26 : 20) + bob;
  if (!lying) {
    for (const [x, off, far] of [[14, 0.5, true], [18, 0, false]]) {
      const { swing, lift } = stride(frame, off, 3, 2.5);
      s.limb(BEAK, x, by + 6, x + swing, 32 - lift, 0.9, 0.8, { shade: far ? 0.3 : 0 });
      s.limb(BEAK, x + swing - 1, 32.4 - lift, x + swing + 1.6, 32.4 - lift, 0.7, 0.7, { shade: far ? 0.3 : 0 });
    }
  }
  // Tail feathers fanned up behind.
  for (const [dx, dy, turn] of [[-1, -6, -0.9], [-3, -4, -0.6], [-4, -1, -0.3]]) s.oval(coat.feather, 8 + dx, by + dy, 2.2, 4.6, { turn, shade: 0.12 });
  s.oval(coat.feather, 15, by, 9.5, 7.4, { turn: -0.12 });
  const flap = happy ? -2.5 : 0;
  s.oval(coat.wing, 14, by + 0.5 + flap * 0.4, 5.6, 3.6, { turn: -0.25 + flap * 0.12, shade: 0.04 });
  const [hx, hy] = down ? [27, by + 6] : lying ? [24, by - 5] : [24.5, by - 8];
  s.limb(coat.feather, 21, by - 3, hx - 1, hy + 1.5, 3.8, 3, { shade: 0.02 });
  s.oval(COMB, hx - 0.6, hy - 4.3, 1.5, 1.6);
  s.oval(COMB, hx + 1.2, hy - 4.6, 1.4, 1.5);
  s.oval(coat.feather, hx, hy, 4.4, 4.2);
  s.limb(BEAK, hx + 3.6, hy + 0.4, hx + 6.4, hy + (down ? 2.4 : 1.2), 1.4, 0.5);
  s.oval(COMB, hx + 3.4, hy + 3, 0.9, 1.4);
  const [ex, ey] = [hx + 1.6, hy - 0.8];
  if (lying) s.dot(EYE, [ex - 1, ey + 1], [ex, ey + 1]);
  else if (happy) {
    smile(s, ex, ey - 0.5);
    blush(s, ex - 1, ey + 2, false);
  } else {
    s.dot(EYE, [ex, ey], [ex, ey + 1]);
    s.dot('#ffffff', [ex, ey]);
  }
  return s.pixels('#3a2f2b');
}

// ───────────── The young ones ─────────────
// Rounder, with big heads and short legs. Babies are drawn at their own size and are not scaled.
const CHICK = [
  { down: ['#c9971c', '#e7b92d', '#f6d551', '#fde77f', '#fff3b0'] },
  { down: ['#c8b48a', '#e3d1a7', '#f2e6c6', '#faf3df', '#fffcf2'] },
  { down: ['#8e6440', '#ae7f55', '#c99b6f', '#dcb68b', '#ecd0aa'] },
];
function chick(coat, { frame, down, lying, happy }) {
  const s = new Sprite(24, 24);
  const bob = frame === 1 || frame === 3 ? -1 : happy ? -1.5 : 0;
  const by = (lying ? 18.5 : 15) + bob;
  if (!lying) {
    for (const [x, off, far] of [[9.5, 0.5, true], [12.5, 0, false]]) {
      const { swing, lift } = stride(frame, off, 2, 1.6);
      s.limb(BEAK, x, by + 4, x + swing, 22.4 - lift, 0.7, 0.6, { shade: far ? 0.3 : 0 });
      s.limb(BEAK, x + swing - 0.6, 22.6 - lift, x + swing + 1.2, 22.6 - lift, 0.6, 0.6, { shade: far ? 0.3 : 0 });
    }
  }
  s.oval(coat.down, 4.4, by - 1.6, 1.8, 1.6, { shade: 0.1 });
  s.oval(coat.down, 10.5, by, 6.6, 5.4);
  s.oval(coat.down, 9.6, by + 0.6 + (happy ? -1.2 : 0), 3.4, 2.3, { turn: -0.3 + (happy ? -0.4 : 0), shade: 0.12 });
  const [hx, hy] = down ? [16.4, by + 1.6] : lying ? [15.4, by - 2.6] : [15.6, by - 4.4];
  s.oval(coat.down, hx, hy, 4, 3.8);
  s.limb(BEAK, hx + 3.4, hy + 0.6, hx + 5.2, hy + (down ? 1.8 : 1), 1, 0.4);
  const [ex, ey] = [hx + 1.4, hy - 0.6];
  if (lying) s.dot(EYE, [ex - 1, ey + 1], [ex, ey + 1]);
  else if (happy) {
    smile(s, ex, ey - 0.4);
    blush(s, ex - 1, ey + 1.8, false);
  } else s.dot(EYE, [ex, ey], [ex, ey + 1]);
  return s.pixels('#5c4321');
}

function bunny(coat, { frame, down, lying, happy }) {
  const s = new Sprite(26, 26);
  const hop = happy ? { y: -1.2, long: 0 } : frame === null ? { y: 0, long: 0 } : [{ y: 0, long: -0.4 }, { y: -1.4, long: 1 }, { y: -3, long: 1.4 }, { y: -1, long: 0.4 }][frame];
  const by = (lying ? 20 : 18.5) + hop.y;
  const foot = 24.5;
  const lift = frame === 2 ? 2.4 : frame === 1 || frame === 3 ? 0.8 : 0;
  const [hx, hy] = down ? [17.4 + hop.long, by + 1.5] : lying ? [17, by - 2] : [16.6 + hop.long, by - 4];
  const ear = (dx, shade) => {
    const back = lying ? 3.4 : happy ? 0.8 : 1.6 + (down ? 1.6 : 0) + Math.max(0, hop.long) * 0.8;
    const up = lying ? 1 : happy ? 3.4 : 2.8;
    s.limb(coat.fur, hx - 0.6 + dx, hy - 2.6, hx - 0.6 + dx - back, hy - 2.6 - up, 1.3, 1.5, { shade });
    if (!shade) s.limb(PINK, hx - 0.7 + dx - back * 0.4, hy - 2.6 - up * 0.4, hx - 0.6 + dx - back * 0.85, hy - 2.6 - up * 0.85, 0.5, 0.5);
  };
  ear(-1.4, 0.24);
  if (!lying) s.limb(coat.fur, 14 + hop.long, by + 2.4, 15 + hop.long * 1.6, foot - lift, 1.4, 1.2, { shade: 0.26 });
  s.oval(coat.belly, 4.6 - hop.long * 0.3, by + 0.6, 2.2, 2.1);
  s.oval(coat.fur, 10.6, by + 0.2, 6.4 + hop.long * 0.6, 5.6, { turn: lying ? 0 : -0.1 });
  s.oval(coat.belly, 14.6 + hop.long * 0.5, by + 1.6, 2.4, 2.6);
  if (!lying) {
    s.limb(coat.fur, 7.6 - hop.long, foot, 10.8 - hop.long * 1.6, foot - lift * 0.9, 1.4, 1.3);
    s.limb(coat.fur, 15 + hop.long, by + 3, 16.2 + hop.long * 1.4, foot - lift, 1.4, 1.2);
  }
  s.oval(coat.fur, hx, hy, 5, 4.6, { turn: down ? 0.5 : 0.1 });
  s.oval(coat.belly, hx + 2.6, hy + (down ? 2 : 1.6), 2, 1.7);
  ear(0.5, 0);
  const [ex, ey] = down ? [hx + 1.2, hy] : [hx + 1.4, hy - 1];
  if (lying) s.dot(EYE, [ex, ey + 1], [ex + 1, ey + 1]);
  else if (happy) {
    smile(s, ex, ey);
    blush(s, ex - 1, ey + 2.2, false);
  } else {
    s.dot(EYE, [ex, ey], [ex, ey + 1]);
    s.dot('#ffffff', [ex + 1, ey]);
  }
  s.dot('#e38a90', [hx + 4.4, hy + (down ? 1.8 : 0.8)]);
  return s.pixels('#3b2f31');
}

function lamb(coat, { frame, down, lying, happy }) {
  const s = new Sprite(38, 32);
  const bob = frame === 1 || frame === 3 || happy ? -1 : 0;
  const by = (lying ? 22 : 19.5) + bob;
  if (!lying) {
    for (const [x, off, far] of [[12, 0.5, true], [24, 0, true], [14, 0, false], [26, 0.5, false]]) {
      const { swing, lift } = stride(frame, off, 2.6, 2);
      s.limb(coat.face, x, by + 5, x + swing, 30.5 - lift, 1.9, 1.5, { shade: far ? 0.3 : 0 });
    }
  }
  s.oval(coat.wool, 6, by - 0.6, 2.4, 2.3);
  const curls = 10;
  for (let i = 0; i < curls; i++) {
    const a = (i / curls) * Math.PI * 2 + 0.3;
    s.oval(coat.wool, 18 + Math.cos(a) * 9.4, by + Math.sin(a) * 5.6, 3.8, 3.5, { shade: Math.sin(a) > 0.3 ? 0.12 : 0 });
  }
  s.oval(coat.wool, 18, by - 0.4, 9.4, 5.6);
  for (const [x, y] of [[14, -2.6], [20, -3], [23, 0.4], [15, 1.8]]) s.oval(coat.wool, x, by + y, 3, 2.4, { shade: y > 0 ? 0.1 : -0.02 });
  const [hx, hy] = down ? [30.5, by + 5] : lying ? [30, by - 2.6] : [30, by - 5.5];
  s.oval(coat.face, hx - 3.4, hy + 0.3, 2.6, 1.3, { turn: 0.5, shade: 0.1 });
  s.oval(coat.face, hx, hy + 0.6, 4.8, 4.3, { turn: down ? 0.9 : 0.3 });
  s.oval(coat.face, hx + 2.4, hy + (down ? 3 : 2), 2.5, 2.2);
  for (const [x, y, r] of [[-2.2, -3.2, 2.6], [0.8, -3.6, 2.4]]) s.oval(coat.wool, hx + x, hy + y, r, r * 0.9);
  const [ex, ey] = down ? [hx + 0.8, hy + 1.6] : [hx + 1.4, hy];
  if (lying) s.dot(EYE, [ex, ey + 0.6], [ex + 1, ey + 0.6]);
  else if (happy) {
    smile(s, ex, ey - 0.5);
    blush(s, ex - 1, ey + 1.8, false);
  } else {
    s.dot(EYE, [ex, ey], [ex, ey + 1]);
    s.dot('#ffffff', [ex + 1, ey]);
  }
  s.dot('#e79a9a', [hx + 4, hy + (down ? 4 : 1.8)]);
  return s.pixels('#3a2f33');
}

function calf(coat, { frame, down, lying, happy }) {
  const s = new Sprite(48, 38);
  const bob = frame === 1 || frame === 3 || happy ? -1 : 0;
  const by = (lying ? 27 : 23) + bob;
  if (!lying) {
    for (const [x, off, far] of [[12, 0.5, true], [29, 0, true], [15, 0, false], [32, 0.5, false]]) {
      const { swing, lift } = stride(frame, off, 3.2, 2.4);
      s.limb(coat.hide, x, by + 4, x + swing, 34.5 - lift, 2.6, 1.9, { shade: far ? 0.32 : 0.05 });
      s.limb(HOOF, x + swing, 35.2 - lift, x + swing + 0.5, 36.2 - lift, 1.9, 1.9, { shade: far ? 0.2 : 0 });
    }
  } else {
    s.limb(coat.hide, 13, 34, 20, 35, 2.4, 1.8);
    s.limb(coat.hide, 28, 34, 35, 35, 2.3, 1.8);
    s.limb(HOOF, 21, 35.4, 22, 35.4, 1.7, 1.7);
    s.limb(HOOF, 36, 35.4, 37, 35.4, 1.7, 1.7);
  }
  const wag = happy ? 1.8 : frame === null ? 0 : [1, 0, -1, 0][frame];
  s.limb(coat.hide, 8, by - 4, 5 + wag * 0.4, by + 3.6, 1.2, 0.9, { shade: 0.1 });
  s.oval(coat.spot, 4.6 + wag, by + 5, 1.6, 2.4);
  const body = s.stamp(coat.hide, (x, y) => {
    const dx = Math.max(0, Math.abs(x - 21) - 6) / 9 * Math.sign(x - 21);
    const dy = (y - by) / 7.4;
    return dx * dx + dy * dy > 1 ? null : [dx, dy];
  });
  s.patch(body, coat.spot, (x, y) => {
    const y0 = y - by;
    return [[13, -2, 4.6, 5], [25, -4.6, 5, 3.8]].some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y0 - cy) / ry) ** 2 < 1);
  });
  const [hx, hy] = down ? [39.5, by + 6] : lying ? [38, by - 5.5] : [38.5, by - 8];
  s.limb(coat.hide, 30, by - 2, hx - 2, hy + 1, 5, 3.8, { shade: 0.04 });
  s.oval(coat.spot, hx - 5, hy - 1.8, 3.2, 1.6, { turn: down ? 0.7 : 0.35 });
  const head = s.oval(coat.hide, hx, hy, 6, 5.7, { turn: 0.3 });
  s.patch(head, coat.spot, (x, y) => x < hx - 0.5 - (y - hy) * 0.35);
  s.oval(PINK, hx + 3.6, hy + (down ? 4.2 : 3), 3.6, 2.8, { turn: down ? 0.6 : 0.15 });
  const [ex, ey] = [hx + 1.6, hy - 1];
  if (lying) s.dot(EYE, [ex - 1, ey + 0.8], [ex, ey + 0.8], [ex + 1, ey + 0.8]);
  else if (happy) {
    smile(s, ex, ey - 0.6);
    blush(s, ex - 1, ey + 2);
  } else {
    s.dot(EYE, [ex, ey], [ex, ey + 1], [ex - 1, ey], [ex - 1, ey + 1]);
    s.dot('#ffffff', [ex, ey]);
  }
  s.dot('#8a4a4e', [hx + 5.2, hy + (down ? 4 : 2.6)], [hx + 2.8, hy + (down ? 5.4 : 4.4)]);
  return s.pixels('#33282b');
}

const SHEETS = [
  ['chicken', CHICKEN, chicken, 36, 34], ['rabbit', RABBIT, rabbit, 34, 32], ['sheep', SHEEP, sheep, 56, 44], ['cow', COW, cow, 76, 56],
  ['chicken_baby', CHICK, chick, 24, 24], ['rabbit_baby', RABBIT, bunny, 26, 26], ['sheep_baby', SHEEP, lamb, 38, 32], ['cow_baby', COW, calf, 48, 38],
];
for (const [name, coats, draw, w, h] of SHEETS) {
  const layers = coats.flatMap((coat, row) => POSES.map((pose, col) => ({ input: draw(coat, pose), raw: { width: w, height: h, channels: 4 }, left: col * w, top: row * h })));
  await sharp({ create: { width: w * POSES.length, height: h * coats.length, channels: 4, background: '#00000000' } }).composite(layers).png().toFile(path.join(OUT, `animal_${name}.png`));
}
