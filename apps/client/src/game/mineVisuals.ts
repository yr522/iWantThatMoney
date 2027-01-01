/**
 * Procedural pixel-art textures for the solaris_mine field (2.5D world sprites only — never used for UI).
 * Pure factory: every call returns fresh CanvasTextures that the CALLER owns and must dispose().
 */
import * as THREE from 'three';
import { createFarmFieldTexture } from './farmVisuals';
import { LIFE_MATERIAL_IDS, type LifeMaterialId, type LoggingTreeTier, type OreVeinTier } from '@moratorium/shared';

type Ctx = CanvasRenderingContext2D;
type Pt = readonly [number, number];

const OUTLINE = '#17141c';

/** Small deterministic PRNG so every client draws identical rock. */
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

/** Removes anti-aliased fringes so silhouettes are hard pixel edges (also keeps alpha-mask picking tight). */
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

function poly(ctx: Ctx, pts: readonly Pt[], fill: string, stroke?: string) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

// ───────────────────────── Field textures ─────────────────────────

/** Textures addressed by `procedural:<key>` ids in field maps. Returns null for unknown keys. */
export function createProceduralFieldTexture(key: string): THREE.CanvasTexture | null {
  return /^(farm|soil|crop)_/.test(key) ? createFarmFieldTexture(key) : null;
}

// ───────────────────────── Ore veins ─────────────────────────

const VEIN_STYLE: Record<OreVeinTier, { seam: string; hi: string; glow: string }> = {
  copper_vein: { seam: '#d98a54', hi: '#ffd2a0', glow: 'rgba(217,138,84,0.5)' },
  salt_vein: { seam: '#e8eef5', hi: '#ffffff', glow: 'rgba(235,244,255,0.5)' },
  iron_vein: { seam: '#8fa3b8', hi: '#e4f0ff', glow: 'rgba(143,163,184,0.5)' },
  quartz_vein: { seam: '#e8b84b', hi: '#e6b8ff', glow: 'rgba(200,140,242,0.5)' },
};

function drawVein(tier: OreVeinTier, seed: number): THREE.CanvasTexture | null {
  const style = VEIN_STYLE[tier];
  const canvas = pixelArt(96, 96, 2, (ctx, w, h) => {
    const rnd = mulberry32(seed);
    const cx = w / 2;
    const sil: Pt[] = [[6, 44], [9, 26], [18, 14], [28, 8], [38, 6], [48, 11], [55, 22], [60, 34], [57, 46], [4, 46]];
    // ground shadow-free silhouette, three shaded facets
    poly(ctx, sil, '#3a3c4c', OUTLINE);
    poly(ctx, [[9, 26], [18, 14], [28, 8], [30, 24], [14, 34]], '#4d5066');
    poly(ctx, [[28, 8], [38, 6], [48, 11], [55, 22], [40, 26], [30, 24]], '#434659');
    poly(ctx, [[14, 34], [30, 24], [40, 26], [60, 34], [57, 46], [4, 46], [6, 44]], '#2f3140');
    poly(ctx, sil, 'rgba(0,0,0,0)', OUTLINE);
    // glowing seams
    ctx.strokeStyle = style.seam;
    ctx.lineWidth = 2;
    const seams = tier === 'copper_vein' ? 2 : 3;
    for (let i = 0; i < seams; i++) {
      let x = 14 + rnd() * 30;
      let y = 14 + rnd() * 10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rnd() - 0.4) * 7;
        y += 4 + rnd() * 4;
        ctx.lineTo(Math.min(54, Math.max(8, x)), Math.min(42, y));
      }
      ctx.stroke();
    }
    // glint nuggets
    ctx.fillStyle = style.hi;
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(Math.floor(14 + rnd() * 34), Math.floor(14 + rnd() * 26), 2, 2);
    }
    if (tier === 'salt_vein') {
      // cubic halite crystals: a lit top face, a pale front and a shaded side, each block outlined
      const cubes: [number, number, number][] = [[18, 26, 7], [33, 16, 8], [44, 30, 6], [26, 36, 5]];
      for (const [x, y, s] of cubes) {
        const d = Math.round(s * 0.45);
        poly(ctx, [[x, y], [x + s, y], [x + s + d, y - d], [x + d, y - d]], '#ffffff', OUTLINE);
        poly(ctx, [[x, y], [x + s, y], [x + s, y + s], [x, y + s]], '#e9eef6', OUTLINE);
        poly(ctx, [[x + s, y], [x + s + d, y - d], [x + s + d, y + s - d], [x + s, y + s]], '#c9cfdc', OUTLINE);
        ctx.fillStyle = '#f6dfe6';
        ctx.fillRect(x + 1, y + s - 2, s - 2, 1);
      }
    }
    if (tier === 'quartz_vein') {
      // violet crystal spikes on top
      poly(ctx, [[30, 8], [34, -0], [38, 8]], '#b678e6', OUTLINE);
      poly(ctx, [[22, 12], [24, 4], [28, 11]], '#e8b84b', OUTLINE);
    }
    void cx;
    void h;
  });
  return canvas ? toTexture(canvas) : null;
}

export function createOreVeinTextures(): Record<OreVeinTier, THREE.CanvasTexture> {
  const out = {} as Record<OreVeinTier, THREE.CanvasTexture>;
  (['copper_vein', 'salt_vein', 'iron_vein', 'quartz_vein'] as OreVeinTier[]).forEach((tier, i) => {
    out[tier] = drawVein(tier, 0x51ed + i * 97) ?? toTexture(document.createElement('canvas'));
  });
  return out;
}

// ───────────────────────── Logging trees ─────────────────────────

function drawTree(tier: LoggingTreeTier, seed: number): THREE.CanvasTexture | null {
  const canvas = pixelArt(96, 128, 2, (ctx, w, h) => {
    const rnd = mulberry32(seed);
    const cx = w / 2;
    const trunkTop = tier === 'pine_tree' ? 36 : 28;
    const trunkColor = tier === 'sunwood_tree' ? '#a8662c' : tier === 'oak_tree' ? '#6d4a2b' : '#7c5632';
    poly(ctx, [[cx - 5, h], [cx - 4, trunkTop], [cx + 4, trunkTop], [cx + 5, h]], trunkColor, OUTLINE);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(cx - 3, trunkTop + 2, 2, h - trunkTop - 4);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(cx + 2, trunkTop + 2, 2, h - trunkTop - 4);
    if (tier === 'pine_tree') {
      // three stacked boughs, widest first so upper ones overlap
      const boughs: [number, number, number][] = [[44, 28, 44], [34, 16, 32], [24, 4, 20]];
      for (const [bw, top, bottom] of boughs) {
        const hw = bw / 2;
        poly(ctx, [[cx - hw, bottom], [cx, top], [cx + hw, bottom]], '#2f6b3b', OUTLINE);
        poly(ctx, [[cx - hw + 3, bottom - 2], [cx, top + 3], [cx - 1, bottom - 2]], '#4d9a52');
      }
      ctx.fillStyle = '#8ccf7a';
      for (let i = 0; i < 6; i++) ctx.fillRect(Math.floor(cx - 10 + rnd() * 12), Math.floor(12 + rnd() * 28), 2, 1);
    } else {
      const base = tier === 'oak_tree' ? ['#3f7d3f', '#5ea254', '#8ccf6c'] : ['#c7912f', '#e3b54b', '#ffe49a'];
      const blobs: [number, number, number][] = [
        [cx, 20, 16], [cx - 14, 26, 11], [cx + 14, 26, 11], [cx - 8, 11, 10], [cx + 9, 12, 10],
      ];
      for (const [bx, by, br] of blobs) {
        ctx.fillStyle = OUTLINE;
        ctx.beginPath();
        ctx.arc(bx, by, br + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [bx, by, br] of blobs) {
        ctx.fillStyle = base[0];
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = base[1];
      for (const [bx, by, br] of blobs) {
        ctx.beginPath();
        ctx.arc(bx - 2, by - 3, br * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = base[2];
      for (let i = 0; i < 10; i++) ctx.fillRect(Math.floor(cx - 18 + rnd() * 36), Math.floor(4 + rnd() * 28), 2, 2);
      if (tier === 'sunwood_tree') {
        ctx.fillStyle = '#fff6c0';
        for (let i = 0; i < 6; i++) ctx.fillRect(Math.floor(cx - 20 + rnd() * 40), Math.floor(2 + rnd() * 32), 1, 1);
      }
    }
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - 8, h - 2, 4, 2);
    ctx.fillRect(cx + 4, h - 2, 4, 2);
  });
  return canvas ? toTexture(canvas) : null;
}

export function createLoggingTreeTextures(): Record<LoggingTreeTier, THREE.CanvasTexture> {
  const out = {} as Record<LoggingTreeTier, THREE.CanvasTexture>;
  (['pine_tree', 'oak_tree', 'sunwood_tree'] as LoggingTreeTier[]).forEach((tier, i) => {
    out[tier] = drawTree(tier, 0x7a1e + i * 131) ?? toTexture(document.createElement('canvas'));
  });
  return out;
}

// ───────────────────────── Drops & VFX ─────────────────────────

type DropKey = LifeMaterialId | 'enhance_stone';

function drawDrop(key: DropKey): THREE.CanvasTexture | null {
  const canvas = pixelArt(40, 40, 2, (ctx) => {
    switch (key) {
      case 'copper_ore':
        poly(ctx, [[3, 13], [6, 6], [13, 3], [17, 9], [16, 16], [7, 17]], '#d98a54', OUTLINE);
        poly(ctx, [[6, 6], [13, 3], [11, 9]], '#ffd2a0');
        ctx.fillStyle = '#8a4a26';
        ctx.fillRect(9, 12, 5, 3);
        break;
      case 'iron_ore':
        poly(ctx, [[3, 12], [7, 5], [14, 4], [17, 10], [15, 16], [6, 16]], '#8fa3b8', OUTLINE);
        poly(ctx, [[7, 5], [14, 4], [11, 9]], '#e4f0ff');
        ctx.fillStyle = '#52647a';
        ctx.fillRect(8, 11, 6, 3);
        break;
      case 'amber_quartz':
        poly(ctx, [[10, 2], [16, 7], [15, 16], [10, 18], [5, 16], [4, 7]], '#e8b84b', OUTLINE);
        poly(ctx, [[10, 2], [16, 7], [10, 9], [4, 7]], '#fff0a8');
        ctx.fillStyle = '#b8801c';
        ctx.fillRect(9, 11, 2, 5);
        break;
      case 'salt':
        // a clean cubic halite chunk: bright top, pale front, cool shaded side, a soft pink tint at the base
        poly(ctx, [[4, 8], [12, 8], [16, 4], [8, 4]], '#ffffff', OUTLINE);
        poly(ctx, [[4, 8], [12, 8], [12, 17], [4, 17]], '#eef2f7', OUTLINE);
        poly(ctx, [[12, 8], [16, 4], [16, 13], [12, 17]], '#c9d0de', OUTLINE);
        ctx.fillStyle = '#f6dce4';
        ctx.fillRect(5, 14, 6, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(5, 9, 2, 2);
        break;
      case 'sun_crystal':
        poly(ctx, [[10, 1], [17, 10], [10, 19], [3, 10]], '#c97cf2', OUTLINE);
        poly(ctx, [[10, 1], [17, 10], [10, 10]], '#f0c8ff');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(9, 5, 2, 2);
        break;
      case 'pine_log':
      case 'oak_log': {
        const bark = key === 'pine_log' ? '#b6834d' : '#8a5b36';
        poly(ctx, [[2, 7], [15, 7], [17, 10], [15, 14], [2, 14], [1, 10]], bark, OUTLINE);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(3, 12, 12, 1);
        poly(ctx, [[14, 6], [18, 8], [18, 13], [14, 15], [12, 10]], '#e6c38a', OUTLINE);
        ctx.fillStyle = '#b98b52';
        ctx.fillRect(15, 10, 2, 2);
        break;
      }
      case 'amber_sap':
        poly(ctx, [[10, 2], [15, 9], [14, 15], [10, 18], [6, 15], [5, 9]], '#e3a43b', OUTLINE);
        poly(ctx, [[10, 3], [13, 8], [9, 9]], '#ffe39a');
        ctx.fillStyle = '#a8701a';
        ctx.fillRect(9, 13, 3, 3);
        break;
      case 'acorn':
        // a chestnut nut narrowing to a point, under a darker scaled cap and a little stem
        poly(ctx, [[5, 9], [15, 9], [15, 13], [12, 17], [10, 18], [8, 17], [5, 13]], '#a8662e', OUTLINE);
        ctx.fillStyle = '#e0a060';
        ctx.fillRect(7, 11, 2, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(12, 12, 2, 3);
        poly(ctx, [[3, 10], [4, 6], [7, 4], [13, 4], [16, 6], [17, 10]], '#5e381e', OUTLINE);
        ctx.fillStyle = '#7a4c2a';
        ctx.fillRect(6, 6, 8, 1);
        ctx.fillStyle = '#3c2414';
        ctx.fillRect(5, 8, 10, 1);
        ctx.fillStyle = '#6b3a1e';
        ctx.fillRect(10, 1, 2, 3);
        break;
      case 'sun_heartwood':
        poly(ctx, [[3, 8], [10, 3], [17, 8], [16, 15], [10, 18], [4, 15]], '#d96b52', OUTLINE);
        poly(ctx, [[10, 3], [17, 8], [10, 10], [3, 8]], '#f6a58e');
        ctx.fillStyle = '#8f3a2a';
        ctx.fillRect(8, 12, 4, 3);
        ctx.fillStyle = '#ffe9b0';
        ctx.fillRect(9, 6, 2, 2);
        break;
      default:
        poly(ctx, [[4, 10], [8, 4], [14, 4], [17, 10], [13, 16], [7, 16]], '#7fd6c2', OUTLINE);
        poly(ctx, [[8, 4], [14, 4], [11, 9]], '#d6fff3');
        ctx.fillStyle = '#2e8f7c';
        ctx.fillRect(9, 11, 3, 3);
    }
  });
  return canvas ? toTexture(canvas) : null;
}

export function createMineDropTextures(): Record<DropKey, THREE.CanvasTexture> {
  const keys: DropKey[] = [...LIFE_MATERIAL_IDS, 'enhance_stone'];
  const out = {} as Record<DropKey, THREE.CanvasTexture>;
  for (const k of keys) out[k] = drawDrop(k) ?? toTexture(document.createElement('canvas'));
  return out;
}

export function createPickaxeArcTexture(): THREE.CanvasTexture {
  const canvas = pixelArt(64, 64, 2, (ctx, w, h) => {
    const g = ctx.createLinearGradient(2, 2, w - 2, h - 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(255,214,110,0.95)');
    g.addColorStop(1, 'rgba(255,170,60,0.6)');
    ctx.strokeStyle = g;
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.62, w * 0.46, Math.PI * 1.02, Math.PI * 1.62);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.62, w * 0.5, Math.PI * 1.1, Math.PI * 1.55);
    ctx.stroke();
  });
  return toTexture(canvas ?? document.createElement('canvas'));
}

export function createAxeArcTexture(): THREE.CanvasTexture {
  const canvas = pixelArt(64, 64, 2, (ctx, w, h) => {
    const g = ctx.createLinearGradient(2, 2, w - 2, h - 2);
    g.addColorStop(0, 'rgba(240,248,255,0.95)');
    g.addColorStop(0.5, 'rgba(196,154,108,0.95)');
    g.addColorStop(1, 'rgba(127,168,91,0.6)');
    ctx.strokeStyle = g;
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.62, w * 0.46, Math.PI * 1.02, Math.PI * 1.62);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.62, w * 0.5, Math.PI * 1.1, Math.PI * 1.55);
    ctx.stroke();
    void h;
  });
  return toTexture(canvas ?? document.createElement('canvas'));
}
