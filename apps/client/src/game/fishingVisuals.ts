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

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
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

/** Elliptical pixel-art lake with sandy shore rim, layered water depths, and subtle wave highlights. */
export function createLakeTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(256, 192, 2, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w * 0.46;
    const ry = h * 0.45;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        // Deterministic organic shore wobble
        const wobble = Math.sin(x * 0.25 + y * 0.17) * 0.025 + Math.cos(x * 0.14 - y * 0.29) * 0.02;
        const d = Math.hypot(dx, dy) + wobble;
        if (d > 1.04) continue;
        if (d > 0.96) {
          ctx.fillStyle = (x + y) % 5 === 0 ? '#7d684c' : '#9c835e';
        } else if (d > 0.9) {
          ctx.fillStyle = '#538aa6';
        } else if (d > 0.72) {
          ctx.fillStyle = '#367496';
        } else if (d > 0.45) {
          ctx.fillStyle = '#295d80';
        } else {
          ctx.fillStyle = '#1f4a69';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Crisp pixel wave highlights
    ctx.fillStyle = '#8ad1eb';
    const ripples: readonly [number, number, number][] = [
      [34, 34, 9], [74, 28, 7], [52, 46, 11], [86, 54, 8],
      [28, 60, 7], [64, 68, 10], [44, 24, 6], [78, 40, 6],
    ];
    for (const [rx0, ry0, len] of ripples) {
      ctx.fillRect(rx0, ry0, len, 1);
    }
    ctx.fillStyle = '#c5eefc';
    ctx.fillRect(54, 45, 5, 1);
    ctx.fillRect(36, 33, 4, 1);
    ctx.fillRect(67, 67, 4, 1);
  });
  return canvas ? toTexture(canvas) : null;
}

/** Red-and-white pixel fishing bobber (찌). */
export function createBobberTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(24, 24, 2, (ctx) => {
    // Outline
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(5, 1, 2, 2);
    ctx.fillRect(4, 3, 4, 8);
    ctx.fillRect(5, 11, 2, 1);
    // Red top
    ctx.fillStyle = '#d93636';
    ctx.fillRect(5, 3, 2, 4);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(5, 3, 1, 2);
    // White bottom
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
