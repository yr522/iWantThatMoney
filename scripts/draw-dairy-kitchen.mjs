/**
 * Draws the kitchen of the dairy bench as pixel art into assets/game-source/maps/solaris_ranch/dairy_*.png.
 * Run `npm run draw:dairy-kitchen`, then `npm run images -- solaris_ranch/dairy`. Where each picture stands in the
 * 3D scene is in apps/client/src/game/dairyScene.ts. The room, the stove, the pot, the jars and the milk are 3D shapes: here are
 * only the skins of walls and floor (40 dots a metre) and what stays flat, like the fire and the tools.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Sprite, hex } from './pixel-sprite.mjs';

const sharp = createRequire(import.meta.url)('sharp');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/game-source/maps/solaris_ranch');

const INK = '#2b1a14';
const WOOD = ['#4a2716', '#6b3a1e', '#8c5029', '#ad6b38', '#cf8d50', '#e6b076'];
const DARK_WOOD = ['#2c1810', '#3f2416', '#55321d', '#6e4326', '#875634'];
const PLASTER = ['#b78f5f', '#cfa974', '#e0bf8b', '#ebcf9e', '#f3ddb3'];
const STONE = ['#4f4744', '#6b615c', '#877b73', '#a3968a', '#bfb2a2', '#d8ccba'];
const COPPER = ['#5b2413', '#8a3d1d', '#b85c2c', '#dc8746', '#f6b878', '#ffe2b4'];
const IRON = ['#1d1b20', '#2e2c33', '#45434c', '#625f69', '#8b8892'];
const CLAY = ['#6e2f1b', '#944526', '#b96338', '#d68553', '#eeaa7a'];
const CREAM = ['#b59f79', '#d8c6a0', '#ece0c2', '#f8f1de', '#fffdf4'];
const BLUE = ['#22426e', '#2f619c', '#4386c6', '#6fb0e4'];
const LEAF = ['#1f4527', '#2f6633', '#478a3f', '#6cae50', '#9bcf6c'];

const hash = (x, y, s = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const noise = (x, y, s = 0) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy].map((t) => t * t * (3 - 2 * t));
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(mix(hash(ix, iy, s), hash(ix + 1, iy, s), fx), mix(hash(ix, iy + 1, s), hash(ix + 1, iy + 1, s), fx), fy);
};

/** A plank or beam with grain along its length, a lit edge and a dark one. */
function plank(s, ramp, x, y, w, h, seed = 0) {
  const along = w >= h;
  return s.fill(ramp, x, y, w, h, (px, py) => {
    const [a, b, thick] = along ? [px - x, py - y, h] : [py - y, px - x, w];
    if (b < 1) return 0.92;
    if (b >= thick - 1) return 0.05;
    const grain = noise(a / 11, b / 1.6, seed) * 0.4 + hash(Math.floor(a / 5), b, seed) * 0.14;
    const knot = Math.hypot((a - (w + h) * (0.25 + 0.5 * hash(seed, 3))) / 3, b - thick / 2) < 1.3 ? 0.3 : 0;
    return 0.72 - (b / thick) * 0.24 - grain * 0.55 + 0.1 - knot;
  });
}

/** Courses of rounded blocks over a rectangle. `where` leaves dots out. */
function masonry(s, ramp, x0, y0, w, h, bw, bh, seed, { where = () => true, dim = 0 } = {}) {
  s.fill(ramp, x0, y0, w, h, (x, y) => {
    if (!where(x, y)) return null;
    const row = Math.floor((y - y0) / bh);
    const shift = (row % 2) * bw * 0.5 + hash(row, 1, seed) * bw * 0.3;
    const col = Math.floor((x - x0 + shift) / bw);
    const [bx, by] = [(x - x0 + shift) - col * bw, (y - y0) - row * bh];
    const corner = (bx < 1.5 || bx > bw - 2.5) && (by < 1.5 || by > bh - 2.5);
    if (bx < 1 || by < 1 || corner) return 0.02;
    const own = 0.4 + hash(col, row, seed) * 0.26;
    const lit = by < 2.2 || bx < 2.2 ? 0.2 : by > bh - 2.4 || bx > bw - 2.4 ? -0.2 : 0;
    return own + lit + (noise(x / 3.2, y / 2.6, seed) - 0.5) * 0.24 - dim;
  });
}

function herbs(s, x, y, len, seed) {
  s.limb(DARK_WOOD, x, y, x, y + 5, 0.8, 0.8);
  for (let i = 0; i < 16; i++) {
    const a = (hash(i, seed) - 0.5) * 1.3;
    const l = len * (0.5 + hash(i, seed, 2) * 0.5);
    s.oval(LEAF, x + Math.sin(a) * l * 0.55, y + 5 + Math.cos(a) * l * 0.8, 2.4, 3.8, { turn: -a, shade: hash(i, seed, 4) * 0.3 });
  }
  s.fill(CLAY, x - 2.5, y + 5, 5, 2, () => 0.6);
}

function plaster() {
  const s = new Sprite(320, 220);
  s.fill(PLASTER, 0, 0, 320, 220, (x, y) => 0.68 + (noise(x / 26, y / 20, 1) - 0.5) * 0.46 + (noise(x / 5, y / 4, 2) - 0.5) * 0.14);
  // Patches where it fell off the stones.
  for (const [cx, cy, rx, ry, n] of [[52, 84, 26, 15, 1], [214, 150, 24, 14, 4]]) {
    masonry(s, STONE, cx - rx, cy - ry, rx * 2, ry * 2, 15, 8, 20 + n, { where: (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry) < 0.72 + noise(x / 5, y / 5, n) * 0.3 });
  }
  return s;
}
function stone() {
  const s = new Sprite(320, 160);
  masonry(s, STONE, 0, 0, 320, 160, 22, 10, 7);
  return s;
}
/** Floor boards running away from the player. */
function floor() {
  const s = new Sprite(256, 256);
  for (let i = 0; i < 16; i++) {
    const cutAt = 40 + Math.floor(hash(i, 5) * 170);
    plank(s, WOOD, i * 16, 0, 16, cutAt, 200 + i);
    plank(s, WOOD, i * 16, cutAt, 16, 256 - cutAt, 240 + i);
  }
  return s;
}
/** Grain along x, for beams, shelves and tubs. */
function beam() {
  const s = new Sprite(192, 48);
  for (let i = 0; i < 3; i++) plank(s, WOOD, 0, i * 16, 192, 16, 300 + i);
  return s;
}
/** What the window looks out on: morning over the ranch. */
function view() {
  const s = new Sprite(80, 96);
  s.fill(['#6bb0dc', '#8ecbea', '#b4e0f3', '#dcf3fb'], 0, 0, 80, 96, (x, y) => 0.1 + (y / 96) * 0.95 + (noise(x / 9, y / 3, 41) > 0.68 ? 0.4 : 0));
  s.fill(LEAF, 0, 50, 80, 46, (x, y) => (y > 64 + Math.sin(x / 9) * 4 ? 0.62 + (noise(x / 5, y / 2, 42) - 0.5) * 0.4 : null));
  s.fill(LEAF, 0, 50, 80, 46, (x, y) => (y > 74 - Math.sin(x / 13 + 1) * 5 ? 0.86 + (noise(x / 5, y / 2, 43) - 0.5) * 0.35 : null));
  for (const [x, y] of [[20, 78], [46, 73], [55, 80]]) {
    s.oval(CREAM, x, y, 4, 2.6);
    s.oval(DARK_WOOD, x + 4, y - 0.6, 1.4, 1.3);
  }
  return s;
}
function herbBundle() {
  const s = new Sprite(30, 40);
  herbs(s, 15, 1, 24, 71);
  return s;
}
function garlic() {
  const s = new Sprite(20, 44);
  s.limb(WOOD, 10, 1, 10, 6, 0.8, 0.8);
  for (let i = 0; i < 7; i++) {
    const x = 10 + (i % 2 ? 3.4 : -3.4);
    s.oval(CREAM, x, 9 + i * 4.4, 4.4, 4);
    s.dot('#b99ab0', [x - 1, 7 + i * 4.4]);
  }
  return s;
}
function daisies() {
  const s = new Sprite(40, 28);
  for (let i = 0; i < 20; i++) s.oval(LEAF, 20 + (hash(i, 61) - 0.5) * 28, 25 - hash(i, 62) * 15, 3.8, 3, { shade: hash(i, 63) * 0.3 });
  for (let i = 0; i < 9; i++) {
    const [x, y] = [6 + i * 3.5, 6 + hash(i, 64) * 13];
    s.dot('#f7f1ff', [x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]);
    s.dot('#f0b93a', [x, y]);
  }
  return s;
}
/** Hung under the mantel. */
function ladle() {
  const s = new Sprite(16, 44);
  s.limb(IRON, 8, 1, 8, 4, 1, 1);
  s.limb(COPPER, 8, 4, 8, 33, 1.1, 1.1);
  s.oval(COPPER, 8, 36, 6.4, 5.4);
  s.oval(COPPER, 8, 36, 4, 3.2, { shade: 0.3 });
  return s;
}

/** The top of the stove from above: 13 × 3.5 m at 48 dots a metre. The pot stands on the iron ring, 1.9 m from the back. */
function top() {
  const [W, H] = [624, 168];
  const [cx, cy] = [312, 91];
  const s = new Sprite(W, H);
  s.fill(STONE, 0, 0, W, H, (x, y) => {
    const row = Math.floor((y + 14) / 46);
    const sx = x + (row % 2) * 41 + 12;
    const [bx, by] = [sx % 82, (y + 14) % 46];
    if (bx < 1 || by < 1) return 0.1;
    const own = 0.6 + (hash(Math.floor(sx / 82), row, 3) - 0.5) * 0.16;
    return own + (bx < 3 || by < 3 ? 0.14 : bx > 79 || by > 43 ? -0.12 : 0) + (noise(x / 12, y / 10, 4) - 0.5) * 0.24 + (hash(x >> 1, y >> 1, 5) > 0.965 ? -0.16 : 0);
  });
  // Soot around the fire, then the ring and the embers under the pot.
  s.fill(STONE, cx - 90, cy - 78, 180, 150, (x, y) => {
    const d = Math.hypot(x - cx, y - cy) / 68;
    return d < 0.96 + (noise(x / 6, y / 6, 15) - 0.5) * 0.34 ? 0.16 + d * 0.26 + (noise(x / 4, y / 4, 16) - 0.5) * 0.14 : null;
  });
  s.fill(IRON, cx - 58, cy - 58, 116, 116, (x, y) => {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    return d > 57 || d < 47 ? null : 0.45 - ((x - cx) + (y - cy)) / 170 + (d > 55 ? -0.2 : 0);
  });
  s.fill(['#1a0d0b', '#3a130c', '#8c2c10', '#e2661d', '#ffbf4d'], cx - 47, cy - 47, 94, 94, (x, y) => (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 47 ? noise(x / 4, y / 4, 21) ** 1.4 : null));
  // A striped cloth under the milk jug on the left.
  const cloth = (x, y) => [(x - 192) * 0.985 + (y - 98) * 0.17, (y - 98) * 0.985 - (x - 192) * 0.17];
  s.fill(BLUE, 130, 44, 124, 108, (x, y) => {
    const [u, v] = cloth(x, y);
    return Math.abs(u) < 44 && Math.abs(v) < 35 && (Math.abs(u) > 38 || Math.abs(v) > 29) ? 0.6 + (noise(u / 7, v / 7, 5) - 0.5) * 0.5 : null;
  });
  s.fill(CREAM, 130, 44, 124, 108, (x, y) => {
    const [u, v] = cloth(x, y);
    const line = Math.abs(Math.abs(u) - 33) < 1 || Math.abs(Math.abs(v) - 24) < 1;
    return Math.abs(u) < 38 && Math.abs(v) < 29 && !line ? 0.66 + (noise(u / 9, v / 6, 6) - 0.5) * 0.4 + ((x + y) & 1 ? 0.03 : 0) : null;
  });
  // A board on the right.
  for (let i = 0; i < 4; i++) plank(s, WOOD, 388, 66 + i * 17, 96, 17, 80 + i);
  s.fill(WOOD, 388, 134, 96, 3, () => 0.02);
  s.oval(DARK_WOOD, 475, 100, 3, 3);
  // Sprigs and crumbs of salt.
  for (const [x, y, t] of [[400, 122, 0.4], [408, 126, -0.3], [246, 146, 0.8], [252, 143, 0.1], [128, 62, -0.5]]) s.oval(LEAF, x, y, 5, 2.2, { turn: t });
  for (let i = 0; i < 26; i++) s.dot('#fffdf4', [418 + hash(i, 91) * 30, 116 + hash(i, 92) * 14]);
  return s;
}

const FLAME = ['#b3260f', '#e8501a', '#ff8a24', '#ffc244', '#fff0a6'];
/** Eight pictures that loop. */
function flames() {
  const [w, h, frames] = [72, 60, 8];
  const out = Buffer.alloc(w * frames * h * 4);
  for (let f = 0; f < frames; f++) {
    const p = (f / frames) * Math.PI * 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const up = (h - y) / h;
      let heat = 0;
      [[14, 0.62, 9], [27, 0.86, 11], [40, 1, 12], [53, 0.8, 10], [62, 0.5, 7]].forEach(([cx, tall, wide], k) => {
        const t = tall * (0.84 + 0.13 * Math.sin(p + k * 2.1) + 0.07 * Math.sin(p * 2 + k * 1.3));
        const v = up / t;
        if (v > 1) return;
        const sway = Math.sin(p + v * 4.6 + k * 1.7) * 4.6 * v;
        const half = wide * Math.sqrt(1 - v) * (0.72 + 0.5 * Math.sin(Math.min(1, v * 1.7) * Math.PI * 0.8));
        heat = Math.max(heat, (1 - Math.abs(x - cx - sway) / half) * (1.12 - v * 0.72));
      });
      // Loose sparks above.
      for (let k = 0; k < 5; k++) {
        const life = (f / frames + hash(k, 3)) % 1;
        if (Math.abs(x - 14 - hash(k, 1) * 46 - Math.sin(life * 6 + k) * 3) < 1 && Math.abs(y - (26 - life * 26)) < 1) heat = Math.max(heat, 0.7 - life * 0.4);
      }
      if (heat <= 0.06) continue;
      const c = FLAME[Math.min(4, Math.floor(heat * 5.4))];
      out.set([...hex(c), 255], (y * w * frames + f * w + x) * 4);
    }
  }
  return { w: w * frames, h, raw: out };
}

/** Upright, the end that goes into the milk at the bottom. */
function knife() {
  const s = new Sprite(22, 118);
  s.fill(['#6d7480', '#97a1ad', '#c3ccd6', '#e9eff4', '#ffffff'], 6, 40, 11, 76, (x, y) => (x > 16 - Math.max(0, y - 98) * 0.5 ? null : x < 8 ? 0.95 : x > 13 ? 0.18 : 0.62 - (x - 8) * 0.05 + ((x + y) % 17 < 2 ? 0.25 : 0)));
  s.fill(COPPER, 4, 35, 15, 5, (x, y) => 0.9 - (x - 4) * 0.05 - (y - 35) * 0.08);
  s.limb(WOOD, 11.5, 7, 11.5, 34, 4.4, 4);
  for (const y of [13, 21, 29]) s.dot(COPPER[4], [11, y], [12, y]);
  return s;
}
function scoop() {
  const s = new Sprite(54, 28);
  s.limb(WOOD, 34, 11, 50, 7, 2.6, 2.6);
  s.oval(CREAM, 19, 11, 13, 6);
  s.oval(WOOD, 19, 17, 16, 8);
  s.fill(WOOD, 3, 13, 33, 2, () => 0.95);
  return s;
}
/** A gloved hand pointing down: what to touch next. */
function hand() {
  const s = new Sprite(30, 36);
  const glove = ['#c9b189', '#e8d7b4', '#fbf3e0', '#ffffff'];
  s.fill(BLUE, 8, 2, 16, 6, (x) => 0.9 - (x - 8) * 0.04);
  s.oval(glove, 16, 14, 8.6, 7);
  s.limb(glove, 24, 14, 24, 19, 2.6, 2.4);
  s.limb(glove, 20, 16, 20, 22, 2.8, 2.6);
  s.limb(glove, 15.5, 16, 15.5, 23, 2.8, 2.6);
  s.limb(glove, 10, 14, 10, 31, 3, 2.7);
  return s;
}
function puff() {
  const s = new Sprite(20, 20);
  s.oval(['#e8e2da', '#f5f1ea', '#ffffff'], 8, 11, 6, 5.4);
  s.oval(['#e8e2da', '#f5f1ea', '#ffffff'], 13, 9, 5, 5);
  s.joined = [[1, 2]];
  return s;
}
/** What the finish button would hand over now. */
function cheeseIcon() {
  const s = new Sprite(28, 22);
  const rind = ['#a8701f', '#d99f3a', '#efbf5c', '#f9dd92'];
  // The wheel, and the piece drawn out of it.
  const wheel = (x, y) => ((x - 13) / 12) ** 2 + ((y - 7.5) / 5.6) ** 2 <= 1;
  const gap = (x, y) => y > 7 && x > 13 && x - 13 < (y - 6) * 1.7;
  s.fill(rind, 1, 2, 25, 18, (x, y) => (gap(x, y) ? null : wheel(x, y) ? 0.98 - (y - 2) * 0.02 : wheel(x, y - 6) || wheel(x, y - 3) ? 0.5 - (x - 1) * 0.008 : null));
  s.fill(CREAM, 12, 8, 3, 12, (x, y) => (x > 13 || y > 19 ? null : 0.95));
  s.fill(CREAM, 16, 10, 11, 5, (x, y) => (x - 16 <= (y - 9) * 2.4 ? 0.98 : null));
  s.fill(rind, 16, 15, 11, 5, () => 0.55);
  return s;
}
function butterIcon() {
  const s = new Sprite(26, 20);
  const b = ['#c98f22', '#e7b43a', '#f8d463', '#ffe894', '#fff6cb'];
  s.fill(b, 2, 9, 17, 8, (x, y) => 0.6 - (y - 9) * 0.04);
  s.fill(b, 2, 4, 22, 5, (x, y) => (x - 2 >= 9 - y - 1 && x <= 19 + (9 - y) ? 0.92 : null));
  s.fill(b, 19, 4, 5, 13, (x, y) => (y >= 9 - (x - 18) && y < 17 - (x - 18) ? 0.24 : null));
  s.fill(b, 13, 4, 1, 13, (x, y) => (y >= 9 ? 0.1 : null));
  return s;
}

const save = (name, s, outline = INK) => {
  const { w, h, raw } = s.raw ? s : { w: s.w, h: s.h, raw: s.pixels(outline) };
  return sharp(raw, { raw: { width: w, height: h, channels: 4 } }).png().toFile(path.join(OUT, `dairy_${name}.png`));
};
await Promise.all([
  save('plaster', plaster()), save('stone', stone()), save('floor', floor()), save('beam', beam()), save('view', view()), save('top', top()),
  save('herbs', herbBundle()), save('garlic', garlic()), save('daisies', daisies()), save('ladle', ladle()), save('flames', flames()),
  save('knife', knife()), save('scoop', scoop()), save('hand', hand()), save('puff', puff(), '#d9d0c6'), save('cheese', cheeseIcon()), save('butter', butterIcon()),
]);
