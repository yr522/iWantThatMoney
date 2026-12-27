/**
 * Procedural pixel-art textures for the solaris_farm field (2.5D world sprites only — never used for UI).
 * Pure factory: every call returns a fresh CanvasTexture that the CALLER owns and must dispose().
 *
 * Keys are listed at `createFarmFieldTexture`.
 */
import * as THREE from 'three';
import { FARM_CROPS, isFarmCropId } from '@moratorium/shared';

type Ctx = CanvasRenderingContext2D;

const OUTLINE = '#17141c';
const NEUTRAL_CROP = '#6fae4f';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return ctx ? { canvas, ctx } : null;
}

function toTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function crispAlpha(ctx: Ctx, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0;
  ctx.putImageData(img, 0, 0);
}

/** Draws on a small logical grid and upscales with nearest-neighbour for chunky pixels. */
function pixelArt(w: number, h: number, scale: number, draw: (ctx: Ctx, w: number, h: number) => void): HTMLCanvasElement | null {
  const small = makeCanvas(w / scale, h / scale);
  const big = makeCanvas(w, h);
  if (!small || !big) return null;
  draw(small.ctx, w / scale, h / scale);
  crispAlpha(small.ctx, w / scale, h / scale);
  big.ctx.imageSmoothingEnabled = false;
  big.ctx.drawImage(small.canvas, 0, 0, w, h);
  return big.canvas;
}

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Moves a #rrggbb colour toward black (amount < 0) or white (amount > 0). */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// ───────────────────────── Field textures ─────────────────────────

function drawFarmFloor(): THREE.CanvasTexture | null {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const { ctx } = c;
  const rnd = mulberry32(0x7a31);
  ctx.fillStyle = '#7fb65a';
  ctx.fillRect(0, 0, 128, 128);
  for (let ty = 0; ty < 16; ty++) {
    for (let tx = 0; tx < 16; tx++) {
      const g = Math.floor(rnd() * 20);
      ctx.fillStyle = `rgb(${112 + g},${176 + g},${86 + (g >> 1)})`;
      ctx.fillRect(tx * 8, ty * 8, 8, 8);
    }
  }
  // grass tufts and tiny flowers, kept inside the tile so it repeats seamlessly
  for (let i = 0; i < 46; i++) {
    const x = 2 + Math.floor(rnd() * 122);
    const y = 2 + Math.floor(rnd() * 122);
    ctx.fillStyle = rnd() > 0.5 ? '#5f9a43' : '#9bd070';
    ctx.fillRect(x, y, 1, 3);
    ctx.fillRect(x + 2, y + 1, 1, 2);
  }
  const petals = ['#fff3b8', '#f7c6d9', '#ffffff'];
  for (let i = 0; i < 7; i++) {
    const x = 3 + Math.floor(rnd() * 120);
    const y = 3 + Math.floor(rnd() * 120);
    ctx.fillStyle = petals[i % petals.length];
    ctx.fillRect(x, y, 2, 2);
    ctx.fillStyle = '#e6a93a';
    ctx.fillRect(x, y, 1, 1);
  }
  return toTexture(c.canvas, true);
}

function drawFarmWall(): THREE.CanvasTexture | null {
  const canvas = pixelArt(512, 128, 2, (ctx, w, h) => {
    const rnd = mulberry32(0x51c9);
    // sky gradient band
    for (let y = 0; y < h; y++) {
      const t = y / h;
      ctx.fillStyle = `rgb(${Math.round(150 + t * 70)},${Math.round(204 + t * 34)},${Math.round(244 - t * 20)})`;
      ctx.fillRect(0, y, w, 1);
    }
    // soft clouds
    for (let i = 0; i < 6; i++) {
      const cx = Math.floor(rnd() * w);
      const cy = 6 + Math.floor(rnd() * 22);
      for (let k = 0; k < 4; k++) rect(ctx, 'rgba(255,255,255,0.8)', cx + k * 6 - 6, cy + (k % 2) * -2, 12, 4);
    }
    // far hills
    for (let x = 0; x < w; x++) {
      const hy = h * 0.52 + Math.sin(x * 0.045) * 6 + Math.sin(x * 0.11) * 3;
      rect(ctx, '#8fc572', x, Math.floor(hy), 1, h);
    }
    for (let x = 0; x < w; x++) {
      const hy = h * 0.66 + Math.sin(x * 0.07 + 1.3) * 5;
      rect(ctx, '#6fae4f', x, Math.floor(hy), 1, h);
    }
    // wooden fence along the bottom edge
    const fenceY = h - 26;
    rect(ctx, OUTLINE, 0, fenceY + 6, w, 1);
    rect(ctx, '#b88a56', 0, fenceY + 7, w, 3);
    rect(ctx, OUTLINE, 0, fenceY + 15, w, 1);
    rect(ctx, '#b88a56', 0, fenceY + 16, w, 3);
    for (let x = 4; x < w; x += 22) {
      rect(ctx, OUTLINE, x - 1, fenceY, 8, 26);
      rect(ctx, '#d2a56e', x, fenceY + 1, 6, 24);
      rect(ctx, '#8a6238', x + 4, fenceY + 1, 2, 24);
    }
  });
  return canvas ? toTexture(canvas) : null;
}

function drawFarmGate(): THREE.CanvasTexture | null {
  const canvas = pixelArt(128, 160, 2, (ctx, w, h) => {
    for (const px of [8, w - 18]) {
      rect(ctx, OUTLINE, px - 1, 13, 12, h - 12);
      rect(ctx, '#9a6a38', px, 14, 10, h - 14);
      rect(ctx, '#c99a5e', px + 2, 16, 2, h - 20);
      rect(ctx, '#5e3b1e', px + 7, 16, 2, h - 20);
    }
    rect(ctx, OUTLINE, 3, 7, w - 6, 15);
    rect(ctx, '#a97a44', 4, 8, w - 8, 13);
    rect(ctx, '#d7b27a', 8, 10, w - 16, 2);
    // hanging signboard with a sprout
    rect(ctx, OUTLINE, w / 2 - 12, 21, 1, 8);
    rect(ctx, OUTLINE, w / 2 + 11, 21, 1, 8);
    rect(ctx, OUTLINE, w / 2 - 21, 28, 42, 22);
    rect(ctx, '#ead7a5', w / 2 - 20, 29, 40, 20);
    rect(ctx, '#4f8f46', w / 2 - 3, 40, 6, 6);
    rect(ctx, '#7fbf5c', w / 2 - 8, 35, 6, 5);
    rect(ctx, '#7fbf5c', w / 2 + 2, 33, 6, 5);
    rect(ctx, '#7a4e26', w / 2 - 1, 44, 2, 4);
    // lantern glow keeps the gate readable on the bright field
    rect(ctx, '#ffcf6a', w / 2 - 28, 22, 3, 5);
    rect(ctx, '#ffcf6a', w / 2 + 25, 22, 3, 5);
  });
  return canvas ? toTexture(canvas) : null;
}

// ───────────────────────── Soil tiles (ground texture of the 3D mounds) ─────────────────────────

/** Soil stages: 0 = dry ground with weeds, 1..4 = more furrows turned and moist, 5 = five deep furrows. Keys `soil_untilled`, `soil_till_1..4`, `soil_tilled`. */
export const SOIL_STAGE_KEYS = ['soil_untilled', 'soil_till_1', 'soil_till_2', 'soil_till_3', 'soil_till_4', 'soil_tilled'] as const;

function mixHex(a: string, b: string, t: number): string {
  const [na, nb] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  const ch = (shift: number) => Math.round(((na >> shift) & 255) * (1 - t) + ((nb >> shift) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

function drawSoil(stage: number): THREE.CanvasTexture | null {
  const canvas = pixelArt(64, 64, 2, (ctx, w, h) => {
    const rnd = mulberry32(0x6c04 + stage * 977);
    const t = stage / 5;
    const base = mixHex('#9a7a4e', '#6b4528', t);
    rect(ctx, shade(base, -0.45), 0, 0, w, h);
    rect(ctx, base, 1, 1, w - 2, h - 2);
    // dry patches fade as the soil is turned
    for (let i = 0, n = Math.round(22 * (1 - t)); i < n; i++) {
      rect(ctx, rnd() > 0.5 ? '#b09468' : '#82663f', 2 + Math.floor(rnd() * (w - 5)), 2 + Math.floor(rnd() * (h - 5)), 2, 1);
    }
    // turned, moist clods grow with the stage
    for (let i = 0, n = Math.round(16 * t); i < n; i++) {
      const x = 2 + Math.floor(rnd() * (w - 6));
      const y = 2 + Math.floor(rnd() * (h - 5));
      rect(ctx, '#5a3a20', x, y, 3, 1);
      rect(ctx, '#7a5532', x + 1, y + 1, 2, 1);
    }
    // furrows: one more per stage, each deep and moist
    for (let i = 0; i < stage; i++) {
      const y = 3 + i * 6;
      rect(ctx, '#4d2f18', 3, y, w - 6, 2);
      rect(ctx, '#85603b', 3, y + 2, w - 6, 1);
      if (stage === 5) rect(ctx, '#3a2210', 5, y, w - 10, 1);
    }
    if (stage <= 4) {
      for (let i = 0, n = Math.round(7 * (1 - stage / 4)); i < n; i++) {
        const x = 3 + Math.floor(rnd() * (w - 8));
        const y = 3 + Math.floor(rnd() * (h - 8));
        rect(ctx, '#5f9a43', x, y, 1, 3);
        rect(ctx, '#7fbf5c', x + 1, y + 1, 1, 2);
      }
      for (let i = 0, n = stage <= 1 ? 4 : 1; i < n; i++) {
        rect(ctx, '#a8a39a', 3 + Math.floor(rnd() * (w - 8)), 3 + Math.floor(rnd() * (h - 8)), 2, 1);
      }
    }
  });
  return canvas ? toTexture(canvas) : null;
}

// ───────────────────────── Crop sprites (upright billboards, a whole clump per tile) ─────────────────────────

type CropKind = 'crop_growing' | 'crop_needs_water' | 'crop_withered' | 'crop_ready';
type Mood = 'fresh' | 'thirsty' | 'dead' | 'ripe';

/** Sprite size in pixels (drawn at half size and doubled): wide enough to read as a patch across a 1.32 m tile. */
export const CROP_SPRITE = { w: 96, h: 80 } as const;

const LEAF: Record<Mood, string> = { fresh: '#6fcf55', thirsty: '#a9bf5f', dead: '#b59f66', ripe: '#6fcf55' };
const STEM: Record<Mood, string> = { fresh: '#3f8f3f', thirsty: '#7aa04a', dead: '#8a7a4a', ripe: '#3f8f3f' };

function plantWheat(ctx: Ctx, x: number, gy: number, g: number, mood: Mood, tint: string) {
  const H = Math.round(6 + 17 * g);
  const lean = mood === 'dead' ? 3 : mood === 'thirsty' ? 2 : 0;
  rect(ctx, OUTLINE, x - 1, gy - H - 1, 3, H + 1);
  rect(ctx, STEM[mood], x, gy - H, 1, H);
  const leaf = LEAF[mood];
  for (let i = 0; i < Math.min(5, 2 + Math.round(g * 3)); i++) {
    const side = i % 2 ? 1 : -1;
    const ly = gy - 2 - i * 3;
    rect(ctx, OUTLINE, x + side * 2 - (side < 0 ? 2 : 0), ly - 1, 4, 3);
    rect(ctx, leaf, x + side * 2 - (side < 0 ? 1 : 0), ly, 3, 1);
    rect(ctx, shade(leaf, -0.3), x + side * 3 - (side < 0 ? 1 : 0), ly + 1, 1, 1);
  }
  if (g >= 0.65 || mood === 'ripe') {
    const head = mood === 'dead' ? '#c9b377' : mood === 'ripe' ? tint : '#b9d46a';
    const hx = x - 1 + lean;
    const hy = gy - H - 4 + lean;
    rect(ctx, OUTLINE, hx - 1, hy - 1, 5, 7);
    rect(ctx, head, hx, hy, 3, 5);
    rect(ctx, shade(head, 0.45), hx, hy, 1, 2);
    rect(ctx, shade(head, -0.3), hx + 2, hy + 2, 1, 3);
  }
}

function plantCarrot(ctx: Ctx, x: number, gy: number, g: number, mood: Mood, tint: string) {
  const H = Math.round(4 + 9 * g);
  const leaf = LEAF[mood];
  const sag = mood === 'dead' ? 3 : mood === 'thirsty' ? 2 : 0;
  for (const dx of [-3, 0, 3]) {
    const top = gy - H + (dx === 0 ? 0 : 2) + sag;
    rect(ctx, OUTLINE, x + dx - 1, top - 1, 3, gy - top + 1);
    rect(ctx, STEM[mood], x + dx, top + 1, 1, gy - top - 1);
    rect(ctx, OUTLINE, x + dx - 2 + (dx > 0 ? 1 : 0), top - 2, 4, 3);
    rect(ctx, leaf, x + dx - 1 + (dx > 0 ? 1 : 0), top - 1, 2, 2);
    rect(ctx, shade(leaf, 0.35), x + dx - 1 + (dx > 0 ? 1 : 0), top - 1, 1, 1);
  }
  if (mood === 'ripe') {
    rect(ctx, OUTLINE, x - 3, gy - 3, 7, 5);
    rect(ctx, tint, x - 2, gy - 2, 5, 3);
    rect(ctx, shade(tint, 0.45), x - 2, gy - 2, 2, 1);
    rect(ctx, shade(tint, -0.3), x, gy, 3, 1);
  }
}

function plantBerry(ctx: Ctx, x: number, gy: number, g: number, mood: Mood, tint: string) {
  const R = Math.round(3 + 5 * g);
  const leaf = LEAF[mood];
  for (let row = 0; row < R; row++) {
    const half = Math.max(1, Math.round(R * 0.8 - Math.abs(row - R * 0.45) * 0.9));
    rect(ctx, OUTLINE, x - half - 1, gy - row - 3, half * 2 + 3, 1);
    rect(ctx, row % 2 ? shade(leaf, -0.2) : leaf, x - half, gy - row - 3, half * 2 + 1, 1);
  }
  rect(ctx, STEM[mood], x, gy - 2, 1, 2);
  if (mood === 'ripe') {
    for (const [dx, dy] of [[-2, 2], [1, 4], [-1, 6], [2, 1]] as const) {
      rect(ctx, OUTLINE, x + dx - 1, gy - dy - 3, 3, 3);
      rect(ctx, tint, x + dx, gy - dy - 2, 2, 2);
      rect(ctx, shade(tint, 0.5), x + dx, gy - dy - 2, 1, 1);
    }
  } else if (mood === 'fresh' && g > 0.6) {
    rect(ctx, tint, x + 1, gy - R - 1, 1, 1);
  }
}

const PLANTERS = { sun_wheat: plantWheat, amber_carrot: plantCarrot, moon_berry: plantBerry } as const;
/** Back row first, so the front plants overlap the ones behind. */
const CLUMP: readonly (readonly [number, number])[] = [[11, 31], [37, 31], [17, 34], [31, 34], [24, 36]];

function drawCrop(kind: CropKind, cropId: string, stage: number): THREE.CanvasTexture | null {
  const known = isFarmCropId(cropId);
  const tint = known ? FARM_CROPS[cropId].color : NEUTRAL_CROP;
  const plant = known ? PLANTERS[cropId] : plantWheat;
  const mood: Mood = kind === 'crop_withered' ? 'dead' : kind === 'crop_needs_water' ? 'thirsty' : kind === 'crop_ready' ? 'ripe' : 'fresh';
  const g = kind === 'crop_ready' ? 1 : kind === 'crop_withered' ? 0.8 : [0.4, 0.68, 0.9][Math.max(0, Math.min(2, stage))];
  const count = kind === 'crop_ready' ? 5 : kind === 'crop_withered' ? 4 : Math.min(5, 3 + stage);
  const canvas = pixelArt(CROP_SPRITE.w, CROP_SPRITE.h, 2, (ctx, w) => {
    const spots = CLUMP.slice(0, count).sort((a, b) => a[1] - b[1]);
    for (const [x, gy] of spots) rect(ctx, 'rgba(60,36,18,0.45)', x - 4, gy, 9, 2);
    spots.forEach(([x, gy], i) => plant(ctx, x, gy, g * (0.9 + ((i * 7) % 3) * 0.05), mood, tint));
    const cx = w >> 1;
    if (kind === 'crop_needs_water') {
      rect(ctx, OUTLINE, cx - 3, 1, 7, 9);
      rect(ctx, '#e8f3ff', cx - 2, 2, 5, 7);
      rect(ctx, '#4a9ee8', cx - 1, 5, 3, 3);
      rect(ctx, '#4a9ee8', cx, 3, 1, 2);
      rect(ctx, '#ffffff', cx, 6, 1, 1);
    } else if (kind === 'crop_ready') {
      rect(ctx, '#fff8c8', cx + 14, 3, 1, 5);
      rect(ctx, '#fff8c8', cx + 12, 5, 5, 1);
    } else if (kind === 'crop_withered') {
      rect(ctx, '#6b5a36', cx - 8, 37, 16, 1);
    }
  });
  return canvas ? toTexture(canvas) : null;
}

const CROP_KINDS: readonly string[] = ['crop_growing', 'crop_needs_water', 'crop_withered', 'crop_ready'];

/**
 * Keys: `farm_floor`, `farm_wall`, `farm_exit_gate`, `soil_untilled | soil_till_1..4 | soil_tilled`, and clump sprites
 * `crop_growing:<cropId>:<stage>`, `crop_needs_water:<cropId>:<stage>`, `crop_ready:<cropId>`, `crop_withered:<cropId>`.
 */
export function createFarmFieldTexture(key: string): THREE.CanvasTexture | null {
  const [base, cropId, stage] = key.split(':');
  switch (base) {
    case 'farm_floor': return drawFarmFloor();
    case 'farm_wall': return drawFarmWall();
    case 'farm_exit_gate': return drawFarmGate();
    default: {
      const soil = SOIL_STAGE_KEYS.indexOf(base as (typeof SOIL_STAGE_KEYS)[number]);
      if (soil >= 0) return drawSoil(soil);
      if (CROP_KINDS.includes(base)) return drawCrop(base as CropKind, cropId ?? '', Number(stage) || 0);
      return null;
    }
  }
}
