/**
 * Draws the ranch animals as pixel art and writes one sheet per kind to assets/game-source/maps/solaris_ranch/.
 * Run `npm run draw:ranch-animals`, then `npm run images -- solaris_ranch`.
 *
 * A sheet has one row per coat and these columns: stand, four walking frames, head down, lying. Everything faces right.
 * Sizes and columns are read by the client from `RANCH_SPRITES` (apps/client/src/game/ranchSprites.ts).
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
  { frame: null }, { frame: 0 }, { frame: 1 }, { frame: 2 }, { frame: 3 }, { frame: null, down: true }, { frame: null, lying: true },
];

// ───────────── Sheep ─────────────
const SHEEP = [
  { wool: ['#a79c92', '#cfc4b6', '#e8dfd0', '#f7f1e4', '#fffdf6'], face: ['#4a3d3b', '#5f504b', '#76655c'] },
  { wool: ['#a08a72', '#c9b08f', '#e2cda9', '#f2e2c4', '#fbf2dd'], face: ['#d9b48d', '#eccaa3', '#f8dfbd'] },
  { wool: ['#4b4650', '#645e69', '#7f7882', '#9a929a', '#b5adb2'], face: ['#2d2930', '#3b363f', '#4d4751'] },
];
function sheep(coat, { frame, down, lying }) {
  const s = new Sprite(56, 44);
  const bob = frame === 1 || frame === 3 ? -1 : 0;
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
  else {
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
function cow(coat, { frame, down, lying }) {
  const s = new Sprite(76, 56);
  const bob = frame === 1 || frame === 3 ? -1 : 0;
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
  const wag = frame === null ? 0 : [1.5, 0, -1.5, 0][frame];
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
  else {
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
function rabbit(coat, { frame, down, lying }) {
  const s = new Sprite(34, 32);
  // One hop: gather, push off, fly, land.
  const hop = frame === null ? { y: 0, long: 0, ear: 0 } : [{ y: 0, long: -0.6, ear: 0 }, { y: -2, long: 1.4, ear: 0.5 }, { y: -4.5, long: 2, ear: 1 }, { y: -1.5, long: 0.6, ear: 0.4 }][frame];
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
  else {
    s.dot('#1c1618', [ex, ey], [ex, ey + 1]);
    s.dot('#ffffff', [ex + 1, ey]);
  }
  s.dot('#e38a90', [hx + 5, hy + (down ? 2 : 0.8)]);
  return s.pixels('#3b2f31');
}

for (const [name, coats, draw, w, h] of [['rabbit', RABBIT, rabbit, 34, 32], ['sheep', SHEEP, sheep, 56, 44], ['cow', COW, cow, 76, 56]]) {
  const layers = coats.flatMap((coat, row) => POSES.map((pose, col) => ({ input: draw(coat, pose), raw: { width: w, height: h, channels: 4 }, left: col * w, top: row * h })));
  await sharp({ create: { width: w * POSES.length, height: h * coats.length, channels: 4, background: '#00000000' } }).composite(layers).png().toFile(path.join(OUT, `animal_${name}.png`));
}
