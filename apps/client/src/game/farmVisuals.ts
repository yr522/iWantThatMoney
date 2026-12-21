/**
 * Procedural pixel-art textures for the solaris_farm field (2.5D world sprites only — never used for UI).
 * Pure factory: every call returns a fresh CanvasTexture that the CALLER owns and must dispose().
 *
 * Keys: `farm_floor`, `farm_wall`, `farm_exit_gate`, `soil_untilled`, `soil_tilled`, and crop sprites
 * `crop_growing | crop_needs_water | crop_withered | crop_ready`, optionally with a crop id (`crop_ready:sun_wheat`)
 * so the sprite is tinted with that crop's colour (a bare key uses a neutral green).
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

// ───────────────────────── Soil tiles (ground plane) ─────────────────────────

function drawSoil(tilled: boolean): THREE.CanvasTexture | null {
  const canvas = pixelArt(64, 64, 2, (ctx, w, h) => {
    const rnd = mulberry32(tilled ? 0x2b91 : 0x6c04);
    const base = tilled ? '#6b4528' : '#9a7a4e';
    rect(ctx, shade(base, -0.45), 0, 0, w, h);
    rect(ctx, base, 1, 1, w - 2, h - 2);
    if (tilled) {
      // furrows
      for (let y = 4; y < h - 3; y += 6) {
        rect(ctx, '#4d2f18', 3, y, w - 6, 2);
        rect(ctx, '#85603b', 3, y + 2, w - 6, 1);
      }
    } else {
      // dry, patchy ground with weeds and pebbles
      for (let i = 0; i < 22; i++) {
        const x = 2 + Math.floor(rnd() * (w - 5));
        const y = 2 + Math.floor(rnd() * (h - 5));
        rect(ctx, rnd() > 0.5 ? '#b09468' : '#82663f', x, y, 2, 1);
      }
      for (let i = 0; i < 5; i++) {
        const x = 3 + Math.floor(rnd() * (w - 8));
        const y = 3 + Math.floor(rnd() * (h - 8));
        rect(ctx, '#5f9a43', x, y, 1, 3);
        rect(ctx, '#7fbf5c', x + 1, y + 1, 1, 2);
      }
    }
  });
  return canvas ? toTexture(canvas) : null;
}

// ───────────────────────── Crop sprites (upright billboards) ─────────────────────────

type CropKind = 'crop_growing' | 'crop_needs_water' | 'crop_withered' | 'crop_ready';

function drawCrop(kind: CropKind, tint: string): THREE.CanvasTexture | null {
  const canvas = pixelArt(64, 80, 2, (ctx, w, h) => {
    const cx = w >> 1;
    const ground = h - 4;
    rect(ctx, 'rgba(60,36,18,0.55)', cx - 11, ground, 22, 3);
    const stem = kind === 'crop_withered' ? '#8a7a4a' : kind === 'crop_needs_water' ? '#7aa04a' : '#4f9a46';
    const leaf = kind === 'crop_withered' ? '#b59f66' : kind === 'crop_needs_water' ? '#9bbd5c' : '#7fcf62';
    const leafDark = shade(leaf, -0.3);
    const droop = kind === 'crop_withered' ? 5 : kind === 'crop_needs_water' ? 3 : 0;

    // stem
    rect(ctx, OUTLINE, cx - 2, ground - 22, 4, 22);
    rect(ctx, stem, cx - 1, ground - 22, 2, 22);

    // leaves (sag when thirsty or dead)
    for (const side of [-1, 1]) {
      const lx = cx + side * 5;
      const ly = ground - 14 + droop;
      rect(ctx, OUTLINE, lx - 4 + (side > 0 ? 0 : 0), ly - 1, 10, 7);
      rect(ctx, leaf, lx - 3, ly, 8, 5);
      rect(ctx, leafDark, lx - 3, ly + 3, 8, 2);
    }
    rect(ctx, OUTLINE, cx - 4, ground - 27 + droop, 9, 7);
    rect(ctx, leaf, cx - 3, ground - 26 + droop, 7, 5);

    if (kind === 'crop_ready') {
      // ripe produce in the crop's own colour, bright highlight, and a sparkle
      const hi = shade(tint, 0.45);
      const lo = shade(tint, -0.35);
      for (const [px, py] of [[cx - 9, ground - 20], [cx + 3, ground - 22], [cx - 3, ground - 32]] as const) {
        rect(ctx, OUTLINE, px - 1, py - 1, 9, 9);
        rect(ctx, tint, px, py, 7, 7);
        rect(ctx, lo, px, py + 5, 7, 2);
        rect(ctx, hi, px + 1, py + 1, 2, 2);
      }
      rect(ctx, '#fff8c8', cx + 12, ground - 36, 1, 5);
      rect(ctx, '#fff8c8', cx + 10, ground - 34, 5, 1);
    } else if (kind === 'crop_growing') {
      // a hint of the crop's colour in the buds
      rect(ctx, tint, cx - 1, ground - 30, 3, 3);
      rect(ctx, shade(tint, 0.4), cx - 1, ground - 30, 1, 1);
    } else if (kind === 'crop_needs_water') {
      // water-drop marker above the plant
      rect(ctx, OUTLINE, cx - 4, ground - 46, 9, 11);
      rect(ctx, '#e8f3ff', cx - 3, ground - 45, 7, 9);
      rect(ctx, '#4a9ee8', cx - 2, ground - 42, 5, 5);
      rect(ctx, '#4a9ee8', cx - 1, ground - 44, 3, 2);
      rect(ctx, '#ffffff', cx - 1, ground - 41, 1, 2);
    } else {
      // withered: cracked pale marker
      rect(ctx, '#6b5a36', cx - 7, ground - 3, 14, 2);
      rect(ctx, '#d8cfae', cx - 5, ground - 31, 1, 4);
    }
  });
  return canvas ? toTexture(canvas) : null;
}

const CROP_KINDS: readonly string[] = ['crop_growing', 'crop_needs_water', 'crop_withered', 'crop_ready'];

export function createFarmFieldTexture(key: string): THREE.CanvasTexture | null {
  const [base, cropId] = key.split(':');
  switch (base) {
    case 'farm_floor': return drawFarmFloor();
    case 'farm_wall': return drawFarmWall();
    case 'farm_exit_gate': return drawFarmGate();
    case 'soil_untilled': return drawSoil(false);
    case 'soil_tilled': return drawSoil(true);
    default:
      if (CROP_KINDS.includes(base)) {
        const tint = cropId && isFarmCropId(cropId) ? FARM_CROPS[cropId].color : NEUTRAL_CROP;
        return drawCrop(base as CropKind, tint);
      }
      return null;
  }
}
