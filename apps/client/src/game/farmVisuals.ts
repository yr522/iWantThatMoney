/**
 * Procedural pixel-art textures for the solaris_farm field (2.5D world sprites only — never used for UI).
 * Pure factory: every call returns a fresh CanvasTexture that the CALLER owns and must dispose().
 *
 * Keys are listed at `createFarmFieldTexture`.
 */
import * as THREE from 'three';

type Ctx = CanvasRenderingContext2D;

const OUTLINE = '#17141c';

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

export const SOIL_STAGE_KEYS = ['soil_untilled', 'soil_till_1', 'soil_till_2', 'soil_till_3', 'soil_till_4', 'soil_tilled'] as const;

function mixHex(a: string, b: string, t: number): string {
  const [na, nb] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  const ch = (shift: number) => Math.round(((na >> shift) & 255) * (1 - t) + ((nb >> shift) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

/** Shared by the mesh and the painted highlights, measured from the back left. */
export function soilRidge(u: number, v: number) {
  return 0.5 - 0.5 * Math.cos(6 * Math.PI * u + 0.21 * Math.sin(v * 11 + u * 8));
}

function drawSoil(stage: number): THREE.CanvasTexture | null {
  const c = makeCanvas(96, 96);
  if (!c) return null;
  const { ctx } = c;
  const rnd = mulberry32(0x6c04);
  const t = stage / (SOIL_STAGE_KEYS.length - 1);
  const valley = mixHex('#a48156', '#693929', t);
  const crest = mixHex('#a48156', '#b87546', t);
  const tones = Array.from({ length: 21 }, (_, i) => mixHex(valley, crest, i / 20));
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      const ridge = soilRidge((x + 0.5) / 96, y / 96);
      const tone = Math.round(18 * ridge + rnd() * 2);
      rect(ctx, tones[tone], x, y, 1, 1);
    }
  }
  // Broken clods with a dark contact edge, then small specks of damp soil.
  for (let i = 0; i < 780; i++) {
    const x = Math.floor(rnd() * 96), y = Math.floor(rnd() * 96);
    const w = i < 135 ? 2 + Math.floor(rnd() * 4) : 1;
    const lit = soilRidge(x / 96, y / 96) > 0.73 && stage > 0;
    rect(ctx, 'rgba(54,23,18,0.35)', x, y, w, w > 1 ? 2 : 1);
    rect(ctx, lit ? 'rgba(255,206,141,0.56)' : 'rgba(255,213,155,0.28)', x, y - 1, Math.ceil(w * 0.65), 1);
  }
  for (let i = 0; i < 15 - stage * 3; i++) {
    const x = 4 + Math.floor(rnd() * 87), y = 5 + Math.floor(rnd() * 86);
    rect(ctx, '#594338', x - 1, y + 1, 6, 2);
    rect(ctx, '#897563', x, y, 4, 2);
    rect(ctx, '#c4ab88', x + 1, y - 1, 2, 2);
    if (stage > 2) continue;
    const gx = (x + 37) % 88 + 3;
    rect(ctx, '#555029', gx - 2, y + 2, 5, 1);
    for (const dx of [-1, 0, 1]) {
      rect(ctx, '#586232', gx + dx, y, 1, 2);
      rect(ctx, dx ? '#8d9b48' : '#c1bc60', gx + dx * 2, y - 2, 1, 3);
    }
  }
  return toTexture(c.canvas);
}

function drawFenceWood(): THREE.CanvasTexture | null {
  const c = makeCanvas(96, 16);
  if (!c) return null;
  const { ctx } = c;
  const rnd = mulberry32(532);
  rect(ctx, '#b57340', 0, 0, 96, 16);
  for (let x = 0; x < 96; x++) {
    const knot = Math.exp(-(((x - 31) / 9) ** 2));
    for (let y = 2; y < 16; y += 3) {
      const line = y + Math.round(Math.sin(x / 15 + y) + Math.sign(y - 7) * knot * 2);
      rect(ctx, rnd() < 0.32 ? '#ac663a' : '#92512e', x, line, 1, 1);
      if (rnd() < 0.65) rect(ctx, '#d18c50', x, line - 1, 1, 1);
    }
  }
  rect(ctx, '#733d27', 27, 6, 9, 2);
  rect(ctx, '#e6ab67', 28, 8, 6, 1);
  rect(ctx, '#edb671', 0, 0, 96, 1);
  rect(ctx, '#683820', 0, 15, 96, 1);
  return toTexture(c.canvas);
}

// ───────────────────────── Crop sprites (upright billboards, a whole clump per tile) ─────────────────────────

type CropKind = 'crop_growing' | 'crop_needs_water' | 'crop_withered' | 'crop_ready';
export const CROP_SPRITE = { w: 128, h: 112 } as const;

type Palette = readonly [string, string, string, string, string];
const wheat: Palette = ['#514021', '#986022', '#dc9428', '#ffce50', '#fff19b'];
const carrot: Palette = ['#692f23', '#a7411d', '#ed7021', '#ffa435', '#ffe390'];
const berry: Palette = ['#202958', '#3945a4', '#517dfa', '#80dcff', '#e4ffff'];
const bark: Palette = ['#412638', '#6a3d38', '#995747', '#cf8b58', '#edbe81'];
const leaves: Palette = ['#233e26', '#306337', '#539539', '#8cc94b', '#d2ed77'];
const coolLeaves: Palette = ['#142e40', '#1f5352', '#298373', '#55b687', '#a0e3a5'];
const dry: Palette = ['#4a3026', '#734732', '#966437', '#ba8b53', '#d5b075'];
const thirsty: Palette = ['#414627', '#65662d', '#89953b', '#b4b755', '#e4d377'];

/** Sample a quadratic arc directly on the logical grid, with no anti-aliased edges. */
function shoot(ctx: Ctx, p: Palette, x: number, y: number, dx: number, dy: number, bend: number, width = 1) {
  const steps = Math.ceil(Math.abs(dx) + Math.abs(dy) + Math.abs(bend) * 2);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(x + dx * t * (0.55 + 0.45 * t));
      const py = Math.round(y + dy * t - 4 * bend * t * (1 - t));
      const r = Math.round((width - 1) * Math.sin(Math.PI * t));
      if (!pass) rect(ctx, p[0], px - r - 1, py - 1, r * 2 + 3, 3);
      else {
        rect(ctx, p[t < 0.35 ? 1 : 2], px - r, py, r * 2 + 1, 1);
        rect(ctx, p[t > 0.72 ? 4 : 3], px - r, py, 1, 1);
      }
    }
  }
}

/** Stepped, top-left lit silhouettes for kernels, roots and fruit. */
function oval(ctx: Ctx, p: Palette, x: number, y: number, rx: number, ry: number) {
  for (let j = -ry; j <= ry; j++) {
    const w = Math.round(rx * Math.sqrt(1 - (j / (ry + 0.25)) ** 2));
    rect(ctx, p[0], x - w - 1, y + j, w * 2 + 3, 1);
    rect(ctx, p[1], x - w, y + j, w * 2 + 1, 1);
    if (j < ry) rect(ctx, p[j < 0 ? 3 : 2], x - w, y + j, Math.max(1, w * 2 - 1), 1);
  }
  rect(ctx, p[4], x - Math.floor(rx / 2), y - Math.ceil(ry / 2), Math.ceil(rx / 2), 1);
}

function drawCrop(kind: CropKind, cropId: string, stage: number): THREE.CanvasTexture | null {
  const dead = kind === 'crop_withered', limp = kind === 'crop_needs_water', ripe = kind === 'crop_ready';
  const sprout = kind === 'crop_growing' && stage === 0;
  const sag = dead ? 1 : limp ? 0.65 : 0;
  const growth = ripe ? 1 : sprout ? 0.32 : dead ? 0.58 : Math.min(0.91, 0.69 + stage * 0.11);
  const tree = cropId === 'moon_berry', root = cropId === 'amber_carrot';
  const green = dead ? dry : limp ? thirsty : tree ? coolLeaves : leaves;
  const canvas = pixelArt(CROP_SPRITE.w, CROP_SPRITE.h, 2, (ctx) => {
    const spots = tree ? [[32, 53]] : [[14, 48], [49, 49], [24, 51], [40, 52], [32, 54]];
    for (const [x, y] of spots) {
      const r = tree ? 11 : 6;
      rect(ctx, '#553526', x - r, y - 1, 2 * r, 2);
      rect(ctx, '#794929', x - r + 2, y - 2, 2 * r - 4, 1);
    }
    spots.forEach(([x, y], i) => {
      const size = growth * [1, 0.93, 0.83, 0.88, 0.73][i];
      if (['tomato','potato','strawberry'].includes(cropId)) {
        const vine = cropId === 'tomato', tuber = cropId === 'potato';
        const h = Math.round((vine ? 39 : 24)*size*(1-sag*.6));
        const skin: Palette = tuber ? ['#723e25','#ac6026','#d79841','#f5bd64','#fff1aa'] :
          ['#771634','#b51f30',vine?'#ed4523':'#ed3157','#ff8151','#ffd58e'];
        shoot(ctx,green,x,y,0,-h,2,2);
        for(const side of [-1,1]){
          for (let j=0;j<3;j++){
            const dy=y-Math.round(h*(.4+j*.25));
            oval(ctx,green,x+side*(3+j),dy,Math.ceil(6*size),Math.ceil(4*size));
          }
          const fx=x+side*4,fy=tuber ? y-2 : y-Math.round(h*(side===1?.45:.75));
          if(ripe || (!dead && !sprout && !tuber)){
            const flower=!ripe&&!vine;
            oval(ctx,ripe?skin:green,fx,fy,ripe?5:3,ripe?4:3);
            if(flower) {rect(ctx,'#fff6de',fx-2,fy-2,5,4);rect(ctx,'#ffc240',fx,fy,2,2)}
            if(ripe&&!vine&&!tuber){
              oval(ctx,skin,fx,fy+3,3,3);
              for(const dx of [-2,0,2]) rect(ctx,'#ffe287',fx+dx,fy+1+(dx===0?2:0),1,1);
            }
            if(ripe&&!tuber) rect(ctx,green[3],fx-2,fy-4,5,2);
          }
        }
      } else if (tree) {
        const wood = dead ? dry : bark;
        const trunk = Math.round(31 * growth * (1 - sag * 0.46));
        shoot(ctx, wood, x, y - 1, -4, -trunk, 2, sprout ? 1 : 3);
        const branches = [[-17, 30], [13, 36], [-3, 42], [21, 23], [-20, 19], [3, 22]];
        for (const [dx, height] of branches) {
          const bx = x + Math.round(dx * size);
          const by = y - Math.round(height * size * (1 - sag * 0.61));
          const start = y - Math.round(trunk * height / 54);
          shoot(ctx, wood, x - 2, start, bx - x + 2, by - start, 2 + sag * 5, sprout ? 1 : 2);
          for (const dir of [-1, 1, 0]) {
            shoot(ctx, green, bx, by, dir * (sprout ? 4 : 7) + 1, (dir ? -3 : -6) + sag * 10, 2, dead ? 1 : 3);
            if (!sprout && !dead && dir) shoot(ctx, green, bx, by, dir * 6, 4 + sag * 4, 1, 2);
          }
          if (ripe) {
            for (const [ox, oy] of [[-3, 3], [3, 4], [0, 8]]) {
              oval(ctx, berry, bx + ox, by + oy, 3, 3);
              rect(ctx, '#acffff', bx + ox - 1, by + oy - 2, 2, 1);
            }
          } else if (!sprout && !sag) oval(ctx, berry, bx, by + 2, 1, 1);
        }
      } else if (root) {
        const radius = ripe ? 6 : sprout ? 0 : dead ? 2 : 3;
        const base = y - radius * 2 - 1;
        if (radius) {
          oval(ctx, dead ? dry : carrot, x, y - radius - 1, radius, radius);
          rect(ctx, dead ? dry[1] : carrot[1], x + 1, y - radius, radius - 1, 1);
          rect(ctx, '#633a23', x - radius, y - 1, radius * 2, 2);
        }
        for (const dir of [-1, 1, -0.5, 0.5, 0]) {
          const dx = Math.round(dir * size * 11);
          const dy = -Math.round((27 - 13 * Math.abs(dir)) * size * (1 - 0.9 * sag));
          shoot(ctx, green, x, base, dx, dy, 3 + sag * 4);
          for (let j = 2; j <= 5; j++) {
            const t = j / 5;
            const px = x + Math.round(dx * t * (0.55 + 0.45 * t));
            const py = base + Math.round(dy * t - 4 * (3 + sag * 4) * t * (1 - t));
            for (const side of [-1, 1]) shoot(ctx, green, px, py, side * (sprout ? 2 : 4), -3 + sag * 7, 1, j % 2 + 1);
          }
        }
      } else {
        for (const dir of [-1, 1, 0]) {
          const outward = (i === 0 && dir < 0) || (i === 1 && dir > 0);
          const dx = dir * (sprout ? 3 : outward ? 5 : 7) + (i % 2 ? 1 : -1);
          const dy = -Math.round((31 - Math.abs(dir) * 6) * size * (1 - sag * 0.75));
          const stem = ripe ? wheat : green;
          shoot(ctx, stem, x, y - 1, dx, dy, sag * 7);
          shoot(ctx, green, x, y - 3, (dir || 1) * size * 12, -size * 14 + sag * 11, 4, 2);
          if (sprout) continue;
          const hx = x + dx, hy = y - 1 + dy;
          const tilt = dir || -1;
          shoot(ctx, stem, hx, hy, tilt * 3, -12 + sag * 18, 2);
          for (let j = 0; j < (dead ? 3 : 5); j++) {
            const kx = hx + Math.round(tilt * j * 0.65);
            const ky = hy + Math.round(j * (-2 + sag * 3));
            for (const side of [-1, 1]) oval(ctx, stem, kx + side * 2, ky + (side > 0 ? 1 : 0), 1, 1);
          }
        }
      }
    });
    if (limp) {
      oval(ctx, berry, 32, 13, 3, 3);
      for (let j = 0; j < 6; j++) rect(ctx, '#80dcff', 32 - (j >> 1), 6 + j, 1 + 2 * (j >> 1), 1);
    } else if (ripe) {
      for (const [x, y] of [[12, 11], [46, 5]]) {
        rect(ctx, '#fff7c9', x, y - 2, 1, 5);
        rect(ctx, '#fff7c9', x - 2, y, 5, 1);
      }
    }
  });
  return canvas ? toTexture(canvas) : null;
}

const CROP_KINDS: readonly string[] = ['crop_growing', 'crop_needs_water', 'crop_withered', 'crop_ready'];

/**
 * Keys: `fence_wood`, `farm_floor`, `farm_wall`, `farm_exit_gate`, `soil_untilled | soil_till_1..4 | soil_tilled`, and clump sprites
 * `crop_growing:<cropId>:<stage>`, `crop_needs_water:<cropId>:<stage>`, `crop_ready:<cropId>`, `crop_withered:<cropId>`.
 */
export function createFarmFieldTexture(key: string): THREE.CanvasTexture | null {
  const [base, cropId, stage] = key.split(':');
  switch (base) {
    case 'fence_wood': return drawFenceWood();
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
