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

function drawMineRockTall(): THREE.CanvasTexture | null {
  const c = makeCanvas(96, 96);
  if (!c) return null;
  const { ctx } = c;
  // Dark outline silhouette
  const drawPoly = (pts: [number, number][], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  };
  drawPoly([[6, 96], [10, 56], [26, 22], [48, 8], [72, 24], [86, 58], [92, 96]], '#181a24');
  drawPoly([[10, 96], [14, 58], [28, 26], [48, 12], [68, 28], [82, 60], [88, 96]], '#2b3042');
  drawPoly([[16, 96], [20, 62], [32, 32], [48, 18], [58, 36], [56, 96]], '#3a4159');
  drawPoly([[32, 32], [48, 18], [56, 30], [42, 42]], '#525b78');
  drawPoly([[58, 96], [62, 52], [74, 44], [82, 66], [85, 96]], '#222636');
  return toTexture(c.canvas);
}

function drawMineRockCluster(): THREE.CanvasTexture | null {
  const c = makeCanvas(96, 64);
  if (!c) return null;
  const { ctx } = c;
  const drawPoly = (pts: [number, number][], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  };
  // Back-left mound
  drawPoly([[4, 64], [10, 34], [28, 14], [48, 22], [58, 64]], '#181a24');
  drawPoly([[8, 64], [14, 36], [28, 18], [44, 26], [54, 64]], '#2e3447');
  drawPoly([[16, 38], [28, 18], [38, 26], [26, 42]], '#47506b');
  // Front-right boulder
  drawPoly([[38, 64], [46, 32], [68, 18], [86, 36], [92, 64]], '#181a24');
  drawPoly([[42, 64], [50, 34], [68, 22], [82, 38], [88, 64]], '#383f56');
  drawPoly([[50, 34], [68, 22], [76, 32], [60, 40]], '#555e7d');
  // Small foreground pebble
  drawPoly([[22, 64], [28, 46], [46, 44], [52, 64]], '#181a24');
  drawPoly([[26, 64], [30, 48], [44, 48], [48, 64]], '#414963');
  return toTexture(c.canvas);
}

/** Textures addressed by `procedural:<key>` ids in field maps. Returns null for unknown keys. */
export function createProceduralFieldTexture(key: string): THREE.CanvasTexture | null {
  if (key.startsWith('farm_') || key.startsWith('soil_') || key.startsWith('crop_')) return createFarmFieldTexture(key);
  switch (key) {
    case 'mine_floor': return drawMineFloor();
    case 'mine_wall': return drawMineWall();
    case 'mine_exit_arch': return drawExitArch();
    case 'mine_pillar': return drawPillar();
    case 'mine_rock_tall': return drawMineRockTall();
    case 'mine_rock_cluster': return drawMineRockCluster();
    case 'lumber_floor': return drawLumberFloor();
    case 'lumber_road': return drawLumberRoad();
    case 'lumber_border_tree': return drawLumberBorderTree();
    case 'lumber_wall': return drawLumberWall();
    case 'lumber_exit_gate': return drawLumberGate();
    case 'lumber_stump': return drawLumberStump();
    default: return null;
  }
}

// ───────────────────────── Lumber field textures ─────────────────────────

function drawLumberFloor(): THREE.CanvasTexture | null {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const { ctx } = c;
  const rnd = mulberry32(0x1b3a);
  ctx.fillStyle = '#6f9f4c';
  ctx.fillRect(0, 0, 128, 128);
  for (let ty = 0; ty < 16; ty++) {
    for (let tx = 0; tx < 16; tx++) {
      const g = Math.floor(rnd() * 22);
      ctx.fillStyle = `rgb(${96 + g},${150 + g},${70 + (g >> 1)})`;
      ctx.fillRect(tx * 8, ty * 8, 8, 8);
    }
  }
  // flecks: clover, grass tufts, pebbles, tiny flowers
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * 126);
    const y = Math.floor(rnd() * 126);
    const r = rnd();
    ctx.fillStyle = r < 0.45 ? '#4f8038' : r < 0.7 ? '#a9d27a' : r < 0.88 ? '#cfc7b0' : '#fff2a8';
    ctx.fillRect(x, y, r < 0.45 ? 2 : 1, r < 0.45 ? 2 : 1);
  }
  return toTexture(c.canvas, true);
}

function drawLumberRoad(): THREE.CanvasTexture | null {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const { ctx } = c;
  const rnd = mulberry32(0x4a2d);
  // Soft grassy edge -> sandy-earth center path (vertical N-S tile)
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 4) {
      const dist = Math.abs(x - 64) / 64;
      const d = Math.floor(rnd() * 14);
      if (dist > 0.86) {
        ctx.fillStyle = `rgb(${98 + d},${148 + d},${72 + (d >> 1)})`;
      } else if (dist > 0.74) {
        ctx.fillStyle = `rgb(${144 + d},${132 + d},78)`;
      } else {
        ctx.fillStyle = `rgb(${176 + d},${142 + d},${92 + (d >> 1)})`;
      }
      ctx.fillRect(x, y, 4, 2);
    }
  }
  for (let i = 0; i < 60; i++) {
    const x = 18 + Math.floor(rnd() * 92);
    const y = Math.floor(rnd() * 126);
    ctx.fillStyle = rnd() < 0.5 ? '#8e6d42' : '#c9b489';
    ctx.fillRect(x, y, 2, 2);
  }
  return toTexture(c.canvas, true);
}

function drawLumberBorderTree(): THREE.CanvasTexture | null {
  const c = makeCanvas(96, 144);
  if (!c) return null;
  const { ctx } = c;
  // Dark trunk
  ctx.fillStyle = '#080c0a';
  ctx.fillRect(36, 98, 24, 46);
  ctx.fillStyle = '#1b1410';
  ctx.fillRect(39, 100, 18, 44);
  // Layered dark-forest pine boughs (blend seamlessly into #080c0a void)
  const tiers: [number, number, number, string, string][] = [
    [48, 70, 44, '#080c0a', '#132018'],
    [48, 46, 36, '#080c0a', '#192a20'],
    [48, 24, 26, '#080c0a', '#213629'],
  ];
  for (const [cx, topY, halfW, outline, fill] of tiers) {
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.moveTo(cx, topY - 12);
    ctx.lineTo(cx + halfW, topY + 40);
    ctx.lineTo(cx - halfW, topY + 40);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, topY - 8);
    ctx.lineTo(cx + halfW - 5, topY + 36);
    ctx.lineTo(cx - halfW + 5, topY + 36);
    ctx.closePath();
    ctx.fill();
  }
  return toTexture(c.canvas);
}

function drawLumberWall(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const { ctx } = c;
  // Keeps the exact same world-height transition (y = 2.4m..4.7m) on a 26m-tall backdrop so the top sky never cuts off
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#bfe4fc');
  grad.addColorStop(0.67, '#bfe4fc');
  grad.addColorStop(0.82, '#7ec3f5');
  grad.addColorStop(0.86, '#4ea2e0');
  grad.addColorStop(0.89, '#1c3e52');
  grad.addColorStop(0.91, '#080c0a');
  grad.addColorStop(1.0, '#080c0a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  return toTexture(c.canvas);
}

function drawLumberGate(): THREE.CanvasTexture | null {
  const canvas = pixelArt(128, 160, 2, (ctx, w, h) => {
    for (const px of [8, w - 18]) {
      poly(ctx, [[px, h], [px, 14], [px + 10, 14], [px + 10, h]], '#8a5a30', OUTLINE);
      ctx.fillStyle = '#b5834c';
      ctx.fillRect(px + 2, 16, 2, h - 20);
      ctx.fillStyle = '#5e3b1e';
      ctx.fillRect(px + 7, 16, 2, h - 20);
    }
    poly(ctx, [[4, 20], [w - 4, 20], [w - 6, 8], [6, 8]], '#9a6a38', OUTLINE);
    ctx.fillStyle = '#c99a5e';
    ctx.fillRect(8, 10, w - 16, 2);
    // hanging signboard
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(w / 2 - 12, 20, 1, 8);
    ctx.fillRect(w / 2 + 11, 20, 1, 8);
    poly(ctx, [[w / 2 - 20, 28], [w / 2 + 20, 28], [w / 2 + 20, 48], [w / 2 - 20, 48]], '#d9b87a', OUTLINE);
    ctx.fillStyle = '#7a4e26';
    ctx.fillRect(w / 2 - 14, 34, 28, 3);
    ctx.fillRect(w / 2 - 10, 40, 20, 3);
    // leafy vine along the beam
    ctx.fillStyle = '#4f8f46';
    for (let x = 10; x < w - 10; x += 8) ctx.fillRect(x, 20 + ((x >> 3) % 2) * 2, 4, 3);
    ctx.fillStyle = '#7fbf5c';
    for (let x = 14; x < w - 10; x += 16) ctx.fillRect(x, 21, 2, 2);
  });
  return canvas ? toTexture(canvas) : null;
}

function drawLumberStump(): THREE.CanvasTexture | null {
  const canvas = pixelArt(64, 160, 2, (ctx) => {
    // lantern post (right)
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(21, 15, 4, 63);
    ctx.fillRect(16, 12, 14, 3);
    ctx.fillRect(17, 15, 12, 12);
    ctx.fillStyle = '#7b4e2b';
    ctx.fillRect(22, 28, 2, 50);
    ctx.fillStyle = '#ffcf6a';
    ctx.fillRect(19, 16, 8, 9);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(21, 18, 4, 4);
    // stacked log pile (left)
    const logs: [number, number][] = [[1, 66], [10, 66], [5, 56]];
    for (const [lx, ly] of logs) {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(lx, ly, 11, 12);
      ctx.fillStyle = '#9a6a3c';
      ctx.fillRect(lx + 1, ly + 1, 9, 10);
      ctx.fillStyle = '#e0b97a';
      ctx.fillRect(lx + 2, ly + 2, 6, 7);
      ctx.fillStyle = '#b98b52';
      ctx.fillRect(lx + 4, ly + 4, 3, 4);
    }
    // moss
    ctx.fillStyle = '#5f9a47';
    ctx.fillRect(1, 65, 6, 2);
    ctx.fillRect(5, 55, 5, 2);
    ctx.fillStyle = '#8fc86a';
    ctx.fillRect(2, 65, 2, 1);
  });
  return canvas ? toTexture(canvas) : null;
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
