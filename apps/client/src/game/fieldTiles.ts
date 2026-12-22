/**
 * Pixel-art ground and wall tiles for layout fields, and the painter that bakes one floor's ground into a canvas.
 * Every tile is a 96 x 96 pattern that repeats every 4 m. To swap one for a drawn PNG later, replace its entry here.
 */
import * as THREE from 'three';
import { CELL_SOLID, CELL_WALK, CELL_WATER, type CompiledFloor } from '@moratorium/shared';

export const TILE_PX = 96;
export const PX_PER_M = 24;
export const TILE_M = TILE_PX / PX_PER_M;

type Rgb = [number, number, number];
type Pattern = Uint8ClampedArray;

const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export function hash2(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Value noise that repeats every TILE_PX pixels when `cell` divides it. */
function wrapNoise(x: number, y: number, cell: number, seed: number): number {
  const n = TILE_PX / cell;
  const fx = x / cell;
  const fy = y / cell;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const sx = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
  const sy = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
  const at = (a: number, b: number) => hash2(((a % n) + n) % n, ((b % n) + n) % n, seed);
  const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
  const low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
  return top + (low - top) * sy;
}

const fbm = (x: number, y: number, seed: number) =>
  wrapNoise(x, y, 24, seed) * 0.5 + wrapNoise(x, y, 12, seed + 1) * 0.3 + wrapNoise(x, y, 4, seed + 2) * 0.2;

function put(p: Pattern, x: number, y: number, c: Rgb) {
  const i = ((((y | 0) % TILE_PX) + TILE_PX) % TILE_PX * TILE_PX + ((((x | 0) % TILE_PX) + TILE_PX) % TILE_PX)) * 4;
  p[i] = c[0];
  p[i + 1] = c[1];
  p[i + 2] = c[2];
  p[i + 3] = 255;
}

/** Patches of a few flat shades, dark to light. */
function patches(shades: string[], seed: number, contrast = 1.5): Pattern {
  const p = new Uint8ClampedArray(TILE_PX * TILE_PX * 4);
  const c = shades.map(hex);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const v = (fbm(x, y, seed) - 0.5) * contrast + 0.5 + (hash2(x, y, seed + 9) - 0.5) * 0.12;
      put(p, x, y, c[Math.max(0, Math.min(c.length - 1, Math.floor(v * c.length)))]);
    }
  }
  return p;
}

/** Rounded stones with lit tops and dark gaps. */
function stones(shades: string[], gap: string, size: number, seed: number, flat = 1): Pattern {
  const p = new Uint8ClampedArray(TILE_PX * TILE_PX * 4);
  const c = shades.map(hex);
  const g = hex(gap);
  const n = TILE_PX / size;
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      let d1 = 9e9;
      let d2 = 9e9;
      let id = 0;
      let dy1 = 0;
      const cx = Math.floor(x / size);
      const cy = Math.floor((y * flat) / size);
      const rowsN = Math.round(n * flat);
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const gx = cx + i;
          const gy = cy + j;
          const wx = ((gx % n) + n) % n;
          const wy = ((gy % rowsN) + rowsN) % rowsN;
          const px = (gx + 0.2 + hash2(wx, wy, seed) * 0.6) * size;
          const py = (gy + 0.2 + hash2(wx, wy, seed + 1) * 0.6) * size;
          const d = Math.hypot(x - px, y * flat - py);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            id = hash2(wx, wy, seed + 2);
            dy1 = y * flat - py;
          } else if (d < d2) d2 = d;
        }
      }
      const edge = d2 - d1;
      if (edge < size * 0.12) put(p, x, y, g);
      else {
        const lit = dy1 < -size * 0.16 ? 1 : dy1 > size * 0.22 ? -1 : 0;
        const k = Math.floor(id * (c.length - 2)) + 1 + lit;
        put(p, x, y, c[Math.max(0, Math.min(c.length - 1, k))]);
      }
    }
  }
  return p;
}

/** Courses of cut blocks or planks. `shift` staggers every other row. */
function courses(shades: string[], gap: string, bw: number, bh: number, shift: number, seed: number, grain = false): Pattern {
  const p = new Uint8ClampedArray(TILE_PX * TILE_PX * 4);
  const c = shades.map(hex);
  const g = hex(gap);
  for (let y = 0; y < TILE_PX; y++) {
    const row = Math.floor(y / bh);
    const yy = y % bh;
    for (let x = 0; x < TILE_PX; x++) {
      const sx = (x + (row % 2 ? shift : 0)) % TILE_PX;
      const col = Math.floor(sx / bw);
      const xx = sx % bw;
      if (yy === bh - 1 || xx === bw - 1) {
        put(p, x, y, g);
        continue;
      }
      let k = 1 + Math.floor(hash2(col, row, seed) * (c.length - 2));
      if (yy === 0 || xx === 0) k++;
      else if (yy === bh - 2) k--;
      else if (grain ? hash2(Math.floor(x / 7), y, seed + 4) < 0.2 : hash2(x, y, seed + 4) < 0.07) k--;
      put(p, x, y, c[Math.max(0, Math.min(c.length - 1, k))]);
    }
  }
  return p;
}

type Stamp = (p: Pattern, x: number, y: number, r: number) => void;

function scatter(p: Pattern, count: number, seed: number, stamp: Stamp): Pattern {
  for (let i = 0; i < count; i++) stamp(p, Math.floor(hash2(i, 1, seed) * TILE_PX), Math.floor(hash2(i, 2, seed) * TILE_PX), hash2(i, 3, seed));
  return p;
}

const tuft = (dark: string, light: string): Stamp => (p, x, y, r) => {
  const h = 3 + Math.floor(r * 3);
  for (let k = 0; k < h; k++) {
    put(p, x, y - k, hex(k < 2 ? dark : light));
    if (k < h - 1) {
      put(p, x - 2, y - k, hex(dark));
      put(p, x + 2, y - k + 1, hex(k ? light : dark));
    }
  }
};
const pebble = (dark: string, mid: string, light: string): Stamp => (p, x, y, r) => {
  const w = 2 + Math.floor(r * 3);
  for (let k = 0; k < w; k++) {
    put(p, x + k, y - 1, hex(light));
    put(p, x + k, y, hex(mid));
    put(p, x + k, y + 1, hex(dark));
  }
};
const flower = (...petals: string[]): Stamp => (p, x, y, r) => {
  const c = hex(petals[Math.floor(r * petals.length)]);
  put(p, x - 1, y, c);
  put(p, x + 1, y, c);
  put(p, x, y - 1, c);
  put(p, x, y + 1, c);
  put(p, x, y, hex('#fff3b8'));
};
const fleck = (...cs: string[]): Stamp => (p, x, y, r) => {
  const c = hex(cs[Math.floor(r * cs.length)]);
  put(p, x, y, c);
  put(p, x + 1, y, c);
  if (r > 0.5) put(p, x, y + 1, c);
};
const crack = (c: string): Stamp => (p, x, y, r) => {
  for (let k = 0; k < 7 + r * 9; k++) {
    put(p, x, y, hex(c));
    x += Math.floor(hash2(x, y, k) * 3) - 1;
    y += hash2(y, x, k) < 0.6 ? 1 : 0;
  }
};
const shard = (dark: string, light: string): Stamp => (p, x, y, r) => {
  const h = 3 + Math.floor(r * 4);
  for (let k = 0; k < h; k++) {
    put(p, x, y - k, hex(light));
    put(p, x + 1, y - k, hex(dark));
  }
};

const GRASS = ['#35592f', '#3f6a35', '#4b7a3b', '#588944', '#669850'];

/** Ground tiles. Those marked crisp keep straight borders; the rest blend raggedly into their neighbours. */
const GROUND: Record<string, { make: () => Pattern; crisp?: boolean }> = {
  dirt: { make: () => scatter(scatter(patches(['#3d2e25', '#4a382c', '#574233', '#644d3b'], 11), 26, 12, pebble('#2c211b', '#6e5644', '#8a6f58')), 7, 13, crack('#33261e')) },
  gravel: { make: () => stones(['#3a3634', '#4c4744', '#5f5955', '#746d67', '#8a827a'], '#2b2725', 8, 21) },
  plank: { crisp: true, make: () => scatter(courses(['#4d3421', '#64452b', '#7a5636', '#8f6841', '#a57b4e'], '#2d1e13', 48, 12, 24, 31, true), 14, 32, fleck('#2d1e13', '#b98d5b')) },
  rail: { make: () => stones(['#35302d', '#443e3a', '#564f4a', '#69615a'], '#27221f', 8, 41) },
  crystal_floor: { make: () => scatter(scatter(patches(['#1b2440', '#222d50', '#2a3761', '#334373', '#3d5088'], 51), 16, 52, shard('#4a7bd0', '#a7f0ff')), 8, 53, shard('#7c4fc9', '#e3b7ff')) },
  ruin_tile: { crisp: true, make: () => scatter(courses(['#8a7550', '#a08a60', '#b49c6e', '#c7ae7d', '#dcc592'], '#54452d', 32, 32, 0, 61), 9, 62, crack('#6b5836')) },
  puddle: { make: () => patches(['#1d3545', '#234254', '#2b5166', '#3a6a82', '#6ba3b8'], 71, 1.2) },
  grass: { make: () => scatter(patches(GRASS, 81), 70, 82, tuft('#335a2d', '#7fb35c')) },
  moss: { make: () => scatter(patches(['#22423a', '#2a5145', '#34614f', '#40735a', '#55896a'], 91), 40, 92, fleck('#79b58a', '#1c372f')) },
  dirt_road: { make: () => scatter(scatter(patches(['#7c6040', '#8d6f4b', '#9d7e56', '#ae8f64'], 101, 1.2), 30, 102, pebble('#6b5236', '#b49a72', '#cdb58c')), 5, 103, crack('#745a3c')) },
  leaf_litter: { make: () => scatter(patches(['#4a3a26', '#57452c', '#665234', '#75603d'], 111), 190, 112, fleck('#c9772f', '#a4531f', '#d9a441', '#6e7d38', '#8a3f22')) },
  root: { make: () => courses(['#33261f', '#443329', '#564134', '#6a5141', '#806451'], '#231914', 96, 16, 40, 121, true) },
  sand: { make: () => scatter(patches(['#c4a878', '#d0b586', '#dbc295', '#e6cfa5'], 131, 1.1), 24, 132, fleck('#f4e4c2', '#ae9365')) },
  pebble: { make: () => stones(['#6d6f70', '#828586', '#989b9a', '#aeb1ad', '#c5c7c0'], '#5a5247', 12, 141) },
  flower_grass: { make: () => scatter(scatter(patches(GRASS.slice(1).concat('#76a85a'), 151), 60, 152, tuft('#3c6a33', '#8fc468')), 34, 153, flower('#ffffff', '#ffd2e0', '#ffc94d', '#b7a4f5')) },
  cave_floor: { make: () => scatter(patches(['#1d2a3a', '#253548', '#2e4157', '#394f67'], 161), 14, 162, pebble('#172230', '#466080', '#6b89a8')) },
  cobble: { crisp: true, make: () => stones(['#6a5f55', '#80746a', '#968a7e', '#aca093', '#c2b7a8'], '#4b4239', 16, 171) },
  field_soil: { make: () => courses(['#4a3021', '#5a3b29', '#6b4731', '#7c543b'], '#3a2519', 96, 12, 0, 181) },
  cellar_stone: { crisp: true, make: () => courses(['#4b4741', '#5b564f', '#6b655d', '#7b756c', '#8c867c'], '#35312c', 48, 24, 24, 191) },
};

export interface WallStyle {
  /** Height in metres where nothing needs to be seen behind it. */
  height: number;
  /** Straight, unweathered edges for built walls. */
  crisp?: boolean;
  /** Plants that grow on top. */
  scatter?: 'tree' | 'giant' | 'hedge' | 'rock' | 'crystal';
  face: () => Pattern;
  top: () => Pattern;
}

const forestTop = () => scatter(patches(['#1c3a24', '#23472b', '#2b5532', '#35633a'], 201), 80, 202, tuft('#1a3521', '#4c8547'));

export const WALLS: Record<string, WallStyle> = {
  rock_brown: { height: 4.6, scatter: 'rock', face: () => scatter(stones(['#2e231d', '#3d2f26', '#4e3c30', '#604b3c', '#75604e'], '#1e1612', 24, 211, 1.5), 6, 212, crack('#1e1612')), top: () => patches(['#120e0c', '#1a1411', '#231b17'], 213) },
  rock_blue: { height: 5, scatter: 'crystal', face: () => scatter(stones(['#1c2440', '#263154', '#32406a', '#405182', '#53689e'], '#121829', 24, 221, 1.5), 9, 222, shard('#4a7bd0', '#a7f0ff')), top: () => patches(['#0b0f1c', '#101628', '#172036'], 223) },
  ruin_brick: { height: 4.2, crisp: true, face: () => scatter(courses(['#6f5a3a', '#87704a', '#9d855b', '#b39a6d', '#c9b184'], '#43361f', 32, 16, 16, 231), 8, 232, crack('#54452d')), top: () => patches(['#1f180e', '#2a2114', '#362b1b'], 233) },
  forest: { height: 0.9, scatter: 'tree', face: () => scatter(patches(['#2a2118', '#372b1f', '#28442a', '#33563a'], 241), 60, 242, tuft('#1a3521', '#4c8547')), top: forestTop },
  mossy_rock: { height: 2.8, scatter: 'rock', face: () => scatter(stones(['#39413a', '#4a534a', '#5d675b', '#727d6e', '#8b9686'], '#262c26', 24, 251, 1.5), 90, 252, fleck('#4d7a42', '#639152')), top: () => scatter(patches(['#2c4a2e', '#365a36', '#426a3f', '#507b49'], 253), 40, 254, tuft('#28452a', '#6a9a57')) },
  giant_root: { height: 3.6, scatter: 'giant', face: () => { const a = courses(['#2b201a', '#3b2c23', '#4d3a2e', '#60493a', '#775d4a'], '#1a130f', 96, 16, 40, 261, true); const b = new Uint8ClampedArray(a.length); for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) for (let k = 0; k < 4; k++) b[(y * TILE_PX + x) * 4 + k] = a[(x * TILE_PX + y) * 4 + k]; return b; }, top: () => scatter(patches(['#1a2b27', '#213832', '#2a463d', '#355548'], 262), 30, 263, fleck('#6fd8b0', '#3b7a66')) },
  cave_blue: { height: 4.8, scatter: 'rock', face: () => stones(['#16243a', '#1f314b', '#2a405f', '#385476', '#4b6c90'], '#0e1827', 24, 271, 1.5), top: () => patches(['#090f19', '#0d1624', '#132032'], 272) },
  hedge: { height: 1.5, crisp: true, scatter: 'hedge', face: () => scatter(patches(['#254c28', '#2e5d30', '#3a7039', '#488444', '#5a9a50'], 281, 2), 24, 282, flower('#ffffff', '#ffd2e0')), top: () => scatter(patches(['#3a7039', '#488444', '#5a9a50', '#6eae60'], 283, 1.8), 40, 284, fleck('#8fcb7a', '#2e5d30')) },
  stone_wall: { height: 2.2, crisp: true, face: () => stones(['#5b534b', '#71685e', '#887e72', '#a09587', '#b9ae9f'], '#3f3831', 16, 291), top: () => stones(['#71685e', '#887e72', '#a09587', '#b9ae9f'], '#4a4239', 16, 292) },
  cellar_brick: { height: 3.6, crisp: true, face: () => scatter(courses(['#4a2f26', '#5f3c30', '#74493b', '#895847', '#9f6a57'], '#2c1c16', 24, 12, 12, 301), 50, 302, fleck('#2c1c16', '#b07c67')), top: () => patches(['#140d0a', '#1c1310', '#251a15'], 303) },
};

export const wallStyle = (key: string): WallStyle => WALLS[key] ?? WALLS.rock_brown;

function patternCanvas(p: Pattern): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = TILE_PX;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p), TILE_PX, TILE_PX), 0, 0);
  return c;
}

export function pixelTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const wallTexture = (key: string, part: 'face' | 'top') => pixelTexture(patternCanvas(wallStyle(key)[part]()), true);

/** Rails follow the drawn path instead of the grid, so curves stay curves. */
function drawRails(ctx: CanvasRenderingContext2D, f: CompiledFloor) {
  const tracks = [...f.def.carve, ...(f.def.paint ?? [])].filter((s) => s.t === 'path' && s.tile === 'rail');
  for (const s of tracks) {
    if (s.t !== 'path') continue;
    const pts = s.pts.map(([x, z]) => [(x + f.cols / 2) * PX_PER_M, (z + f.rows / 2) * PX_PER_M] as const);
    const line = () => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };
    ctx.lineJoin = 'round';
    ctx.setLineDash([6, 11]);
    ctx.lineWidth = 34;
    ctx.strokeStyle = '#2a1b12';
    line();
    ctx.lineWidth = 32;
    ctx.strokeStyle = '#5e4129';
    line();
    ctx.setLineDash([]);
    // Two rails: a wide stroke with its middle painted back would hide the sleepers, so each side is offset instead.
    for (const side of [-1, 1]) {
      for (const [w, colour, dy] of [[5, '#1c1a1b', 1], [3, '#8d8a88', 0], [1, '#d8d2c8', -1]] as const) {
        ctx.lineWidth = w;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          const a = pts[Math.max(0, i - 1)];
          const b = pts[Math.min(pts.length - 1, i + 1)];
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const ox = (-(b[1] - a[1]) / len) * 10 * side;
          const oy = ((b[0] - a[0]) / len) * 10 * side + dy;
          if (i) ctx.lineTo(x + ox, y + oy);
          else ctx.moveTo(x + ox, y + oy);
        });
        ctx.stroke();
      }
    }
  }
}

/** Paints a whole floor: tiles with ragged seams, shade along walls and wet rims along water. */
export function bakeGround(f: CompiledFloor): HTMLCanvasElement {
  const W = f.cols * PX_PER_M;
  const H = f.rows * PX_PER_M;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const out = img.data;
  const patterns = f.tiles.map((t) => (GROUND[t] ?? GROUND.dirt).make());
  const crisp = f.tiles.map((t) => GROUND[t]?.crisp ?? false);
  const wobble = new Float32Array(TILE_PX * TILE_PX * 2);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      wobble[(y * TILE_PX + x) * 2] = (fbm(x, y, 7) - 0.5) * 40;
      wobble[(y * TILE_PX + x) * 2 + 1] = (fbm(x, y, 17) - 0.5) * 40;
    }
  }
  // Tiles of blocked cells copy a walkable neighbour, so rounded wall corners never reveal a stray ground.
  const tile = Uint8Array.from(f.tile);
  for (let r = 0; r < f.rows; r++) {
    for (let c = 0; c < f.cols; c++) {
      if (f.kind[r * f.cols + c] === CELL_WALK) continue;
      for (const [dc, dr] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const cc = c + dc;
        const rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= f.cols || rr >= f.rows || f.kind[rr * f.cols + cc] !== CELL_WALK) continue;
        tile[r * f.cols + c] = f.tile[rr * f.cols + cc];
        break;
      }
    }
  }
  // Share of wall / water around every grid corner, blended across the cell for soft contact shade.
  const share = (kind: number) => {
    const s = new Float32Array((f.cols + 1) * (f.rows + 1));
    for (let r = 0; r <= f.rows; r++) {
      for (let c = 0; c <= f.cols; c++) {
        let n = 0;
        for (const [dc, dr] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
          const cc = c + dc;
          const rr = r + dr;
          if (cc < 0 || rr < 0 || cc >= f.cols || rr >= f.rows ? kind === CELL_SOLID : f.kind[rr * f.cols + cc] === kind) n++;
        }
        s[r * (f.cols + 1) + c] = Math.min(1, n / 2);
      }
    }
    return s;
  };
  const wallShare = share(CELL_SOLID);
  const waterShare = share(CELL_WATER);
  for (let y = 0; y < H; y++) {
    const r = (y / PX_PER_M) | 0;
    const ty = y % TILE_PX;
    const fy = (y % PX_PER_M) / PX_PER_M;
    for (let x = 0; x < W; x++) {
      const c = (x / PX_PER_M) | 0;
      const tx = x % TILE_PX;
      const cell = r * f.cols + c;
      let t = tile[cell];
      if (!crisp[t]) {
        const w = (ty * TILE_PX + tx) * 2;
        const cc = Math.max(0, Math.min(f.cols - 1, ((x + wobble[w]) / PX_PER_M) | 0));
        const rr = Math.max(0, Math.min(f.rows - 1, ((y + wobble[w + 1]) / PX_PER_M) | 0));
        const other = tile[rr * f.cols + cc];
        if (!crisp[other]) t = other;
      }
      const p = patterns[t];
      const s = (ty * TILE_PX + tx) * 4;
      const fx = (x % PX_PER_M) / PX_PER_M;
      const k = r * (f.cols + 1) + c;
      const mix = (m: Float32Array) =>
        (m[k] * (1 - fx) + m[k + 1] * fx) * (1 - fy) + (m[k + f.cols + 1] * (1 - fx) + m[k + f.cols + 2] * fx) * fy;
      const wall = mix(wallShare);
      // Stepped, not smooth: the shade reads as pixel art too.
      const shade = 1 - Math.floor(Math.max(wall, 0) * 5) * 0.09 - Math.floor(mix(waterShare) * 4) * 0.06;
      const o = (y * W + x) * 4;
      out[o] = p[s] * shade;
      out[o + 1] = p[s + 1] * shade;
      out[o + 2] = p[s + 2] * shade;
      out[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  drawRails(ctx, f);
  return canvas;
}
