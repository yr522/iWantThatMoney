/**
 * Procedural pixel-art textures for the solaris_mine field (2.5D world sprites only — never used for UI).
 * Pure factory: every call returns fresh CanvasTextures that the CALLER owns and must dispose().
 */
import * as THREE from 'three';
import type { LifeMaterialId, OreVeinTier } from '@moratorium/shared';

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

function drawMineFloor(): THREE.CanvasTexture | null {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const { ctx } = c;
  const rnd = mulberry32(0x4d1e);
  ctx.fillStyle = '#2b2f3d';
  ctx.fillRect(0, 0, 128, 128);
  // 4x4 slate tiles, each with its own shade
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const shade = 38 + Math.floor(rnd() * 16);
      ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 16})`;
      ctx.fillRect(tx * 32 + 2, ty * 32 + 2, 30, 30);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(tx * 32 + 2, ty * 32 + 2, 30, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(tx * 32 + 2, ty * 32 + 30, 30, 2);
    }
  }
  // mortar cracks (kept inside tiles so the texture tiles seamlessly)
  ctx.fillStyle = '#14161f';
  for (let i = 0; i < 9; i++) {
    let x = 6 + Math.floor(rnd() * 116);
    let y = 6 + Math.floor(rnd() * 116);
    const len = 4 + Math.floor(rnd() * 8);
    for (let s = 0; s < len; s++) {
      ctx.fillRect(x, y, 1, 1);
      x = Math.max(1, Math.min(126, x + Math.floor(rnd() * 3) - 1));
      y = Math.max(1, Math.min(126, y + (rnd() < 0.6 ? 1 : 0)));
    }
  }
  // flecks
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rnd() * 127);
    const y = Math.floor(rnd() * 127);
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(180,190,220,0.22)' : 'rgba(255,214,150,0.18)';
    ctx.fillRect(x, y, 1, 1);
  }
  return toTexture(c.canvas, true);
}

function drawMineWall(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const { ctx } = c;
  const rnd = mulberry32(0x7a11);
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#12141f');
  sky.addColorStop(1, '#262a3b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);
  // layered rock silhouettes (far → near)
  const layers: { base: number; amp: number; color: string }[] = [
    { base: 110, amp: 46, color: '#1b1e2c' },
    { base: 160, amp: 38, color: '#232738' },
    { base: 204, amp: 28, color: '#2d3144' },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    for (let x = 0; x <= 512; x += 16) {
      ctx.lineTo(x, layer.base - rnd() * layer.amp);
    }
    ctx.lineTo(512, 256);
    ctx.closePath();
    ctx.fill();
  }
  // warm torchlight pools
  for (const tx of [90, 256, 430]) {
    const g = ctx.createRadialGradient(tx, 200, 4, tx, 200, 110);
    g.addColorStop(0, 'rgba(255,170,80,0.42)');
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  }
  // distant crystal specks
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(rnd() * 510);
    const y = 40 + Math.floor(rnd() * 190);
    const hue = rnd() < 0.5 ? '255,214,120' : rnd() < 0.5 ? '190,140,255' : '140,220,255';
    ctx.fillStyle = `rgba(${hue},${(0.5 + rnd() * 0.4).toFixed(2)})`;
    ctx.fillRect(x, y, 2, 2);
    ctx.fillStyle = `rgba(${hue},0.18)`;
    ctx.fillRect(x - 1, y - 1, 4, 4);
  }
  return toTexture(c.canvas);
}

function drawExitArch(): THREE.CanvasTexture | null {
  const canvas = pixelArt(128, 160, 2, (ctx, w, h) => {
    // rock surround
    poly(ctx, [[2, h], [4, 20], [14, 8], [32, 3], [w - 32, 3], [w - 14, 8], [w - 4, 20], [w - 2, h]], '#3a3d4c', OUTLINE);
    // daylight opening
    const open: Pt[] = [[14, h], [14, 30], [20, 20], [32, 14], [w - 32, 14], [w - 20, 20], [w - 14, 30], [w - 14, h]];
    const g = ctx.createLinearGradient(0, 14, 0, h);
    g.addColorStop(0, '#fff6cf');
    g.addColorStop(0.6, '#ffe3a0');
    g.addColorStop(1, '#ffd07a');
    poly(ctx, open, '#ffe3a0');
    ctx.fillStyle = g;
    ctx.beginPath();
    open.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    // timber frame
    ctx.fillStyle = '#7b4e2b';
    ctx.fillRect(10, 26, 6, h - 26);
    ctx.fillRect(w - 16, 26, 6, h - 26);
    ctx.fillRect(10, 12, w - 20, 7);
    ctx.fillStyle = '#a3703f';
    ctx.fillRect(10, 12, w - 20, 2);
    ctx.fillRect(11, 26, 2, h - 26);
    ctx.fillRect(w - 15, 26, 2, h - 26);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(10, 19, w - 20, 1);
    // corner braces
    poly(ctx, [[16, 19], [28, 19], [16, 31]], '#6a4224', OUTLINE);
    poly(ctx, [[w - 16, 19], [w - 28, 19], [w - 16, 31]], '#6a4224', OUTLINE);
    // light shafts
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(w / 2 - 6, 22, 3, h - 30);
    ctx.fillRect(w / 2 + 8, 28, 2, h - 40);
  });
  return canvas ? toTexture(canvas) : null;
}

function drawPillar(): THREE.CanvasTexture | null {
  const c = makeCanvas(64, 160);
  if (!c) return null;
  const { ctx } = c;
  // lantern glow (soft, drawn before crisp parts)
  const glow = ctx.createRadialGradient(32, 56, 2, 32, 56, 30);
  glow.addColorStop(0, 'rgba(255,190,90,0.55)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 20, 64, 70);
  // beam + post
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(5, 4, 54, 14);
  ctx.fillRect(21, 16, 22, 140);
  ctx.fillStyle = '#7b4e2b';
  ctx.fillRect(7, 6, 50, 10);
  ctx.fillRect(23, 16, 18, 138);
  ctx.fillStyle = '#a3703f';
  ctx.fillRect(7, 6, 50, 3);
  ctx.fillRect(25, 16, 4, 138);
  ctx.fillStyle = '#5a3820';
  ctx.fillRect(37, 16, 4, 138);
  // stone footing
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(14, 140, 36, 20);
  ctx.fillStyle = '#4a4e60';
  ctx.fillRect(16, 142, 32, 16);
  ctx.fillStyle = '#6a6f84';
  ctx.fillRect(16, 142, 32, 3);
  // hook + lantern
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(31, 18, 2, 14);
  ctx.fillRect(22, 32, 20, 4);
  ctx.fillRect(22, 36, 20, 30);
  ctx.fillRect(25, 66, 14, 4);
  ctx.fillStyle = '#ffcf6a';
  ctx.fillRect(25, 38, 14, 26);
  ctx.fillStyle = '#fff3b8';
  ctx.fillRect(28, 44, 8, 14);
  ctx.fillStyle = '#c27a2a';
  ctx.fillRect(22, 34, 20, 2);
  return toTexture(c.canvas);
}

/** Textures addressed by `procedural:<key>` ids in field maps. Returns null for unknown keys. */
export function createProceduralFieldTexture(key: string): THREE.CanvasTexture | null {
  switch (key) {
    case 'mine_floor': return drawMineFloor();
    case 'mine_wall': return drawMineWall();
    case 'mine_exit_arch': return drawExitArch();
    case 'mine_pillar': return drawPillar();
    default: return null;
  }
}

// ───────────────────────── Ore veins ─────────────────────────

const VEIN_STYLE: Record<OreVeinTier, { seam: string; hi: string; glow: string }> = {
  copper_vein: { seam: '#d98a54', hi: '#ffd2a0', glow: 'rgba(217,138,84,0.5)' },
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
  (['copper_vein', 'iron_vein', 'quartz_vein'] as OreVeinTier[]).forEach((tier, i) => {
    out[tier] = drawVein(tier, 0x51ed + i * 97) ?? toTexture(document.createElement('canvas'));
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
      case 'sun_crystal':
        poly(ctx, [[10, 1], [17, 10], [10, 19], [3, 10]], '#c97cf2', OUTLINE);
        poly(ctx, [[10, 1], [17, 10], [10, 10]], '#f0c8ff');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(9, 5, 2, 2);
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
  const keys: DropKey[] = ['copper_ore', 'iron_ore', 'amber_quartz', 'sun_crystal', 'enhance_stone'];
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
