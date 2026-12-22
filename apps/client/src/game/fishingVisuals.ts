/**
 * Procedural pixel-art textures for the solaris_fishing field (2.5D world sprites only — never used for UI).
 * Pure factory: every call returns fresh CanvasTextures that the CALLER owns and must dispose().
 */
import * as THREE from 'three';

type Ctx = CanvasRenderingContext2D;

const OUTLINE = '#17141c';

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return ctx ? { canvas, ctx } : null;
}

function toTexture(canvas: HTMLCanvasElement, repeatX = false, repeatY = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (repeatX) tex.wrapS = THREE.RepeatWrapping;
  if (repeatY) tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function crispAlpha(ctx: Ctx, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0;
  ctx.putImageData(img, 0, 0);
}

function pixelArt(w: number, h: number, scale: number, draw: (ctx: Ctx, lw: number, lh: number) => void): HTMLCanvasElement | null {
  const lw = Math.floor(w / scale);
  const lh = Math.floor(h / scale);
  const small = makeCanvas(lw, lh);
  const big = makeCanvas(w, h);
  if (!small || !big) return null;
  draw(small.ctx, lw, lh);
  crispAlpha(small.ctx, lw, lh);
  big.ctx.imageSmoothingEnabled = false;
  big.ctx.drawImage(small.canvas, 0, 0, w, h);
  return big.canvas;
}

/** Vertical pixel-art waterfall streaks; tiles in both directions and is scrolled downward at runtime. */
export function createWaterfallTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(64, 128, 2, (ctx, w, h) => {
    ctx.fillStyle = '#4f9fcb';
    ctx.fillRect(0, 0, w, h);
    // Column-wise streaks with staggered lengths so the scroll never shows a seam
    for (let x = 0; x < w; x++) {
      const seed = (x * 37 + 11) % 17;
      const shade = seed < 4 ? '#3b84b2' : seed > 13 ? '#6fbde3' : null;
      if (shade) {
        ctx.fillStyle = shade;
        ctx.fillRect(x, 0, 1, h);
      }
      for (let k = 0; k < 3; k++) {
        const y0 = (x * 23 + k * 41) % h;
        const len = 4 + ((x * 7 + k * 5) % 9);
        ctx.fillStyle = k === 0 ? '#e8f9ff' : '#a6e4f7';
        for (let y = 0; y < len; y++) ctx.fillRect(x, (y0 + y) % h, 1, 1);
      }
    }
  });
  return canvas ? toTexture(canvas, true, true) : null;
}

/** White pixel foam puffs on transparent background, tiling horizontally (waterfall splash line). */
export function createFoamTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(128, 32, 2, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const blobs: readonly [number, number, number][] = [
      [4, 9, 4], [12, 7, 5], [21, 10, 4], [29, 8, 5], [38, 9, 4], [46, 7, 5], [55, 10, 4], [62, 8, 3],
      [8, 12, 3], [25, 12, 3], [42, 12, 3], [58, 12, 3],
    ];
    for (const [cx, cy, r] of blobs) {
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          const d = Math.hypot(x, y);
          if (d > r) continue;
          ctx.fillStyle = d > r - 1.2 ? '#bfeaf7' : '#f4fbff';
          // Wrap horizontally so the texture tiles seamlessly
          ctx.fillRect((((cx + x) % w) + w) % w, cy + y, 1, 1);
        }
      }
    }
  });
  return canvas ? toTexture(canvas, true, false) : null;
}

/** Red-and-white pixel fishing bobber (찌). */
export function createBobberTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(24, 24, 2, (ctx) => {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(5, 1, 2, 2);
    ctx.fillRect(4, 3, 4, 8);
    ctx.fillRect(5, 11, 2, 1);
    ctx.fillStyle = '#d93636';
    ctx.fillRect(5, 3, 2, 4);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(5, 3, 1, 2);
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(5, 7, 2, 3);
  });
  return canvas ? toTexture(canvas) : null;
}

/** Crisp pixel water splash / ripple ring. */
export function createSplashRingTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(64, 64, 2, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d >= 11 && d <= 14) {
          ctx.fillStyle = d >= 12.2 && d <= 13.2 ? '#e8f9ff' : '#7ad3f0';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });
  return canvas ? toTexture(canvas) : null;
}
