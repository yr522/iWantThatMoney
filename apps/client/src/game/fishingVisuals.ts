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

/** Seamless repeating pixel-art water surface texture for the 3D octagonal lake. */
export function createLakeWaterTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(128, 128, 2, (ctx, w, h) => {
    ctx.fillStyle = '#255a7d';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = ((x * 17 + y * 31) ^ (x * 7 - y * 13)) & 15;
        if (n < 3) {
          ctx.fillStyle = '#2d6a91';
          ctx.fillRect(x, y, 1, 1);
        } else if (n === 15) {
          ctx.fillStyle = '#1e4a69';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    // Crisp horizontal pixel wave highlights
    ctx.fillStyle = '#7ec8e3';
    const ripples: readonly [number, number, number][] = [
      [8, 10, 8], [38, 16, 10], [20, 28, 7], [48, 34, 9],
      [6, 46, 9], [32, 54, 8], [52, 8, 6], [14, 60, 6],
    ];
    for (const [rx, ry, len] of ripples) ctx.fillRect(rx, ry, len, 1);
    ctx.fillStyle = '#c4eefc';
    ctx.fillRect(40, 15, 4, 1);
    ctx.fillRect(22, 27, 3, 1);
    ctx.fillRect(34, 53, 4, 1);
  });
  return canvas ? toTexture(canvas, true, true) : null;
}

/** Sloped pixel-art embankment wall texture (grass lip -> earth -> wet mud/stone). */
export function createLakeBankTexture(): THREE.CanvasTexture | null {
  const canvas = pixelArt(64, 64, 2, (ctx, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = (x * 13 + y * 29) & 7;
        if (y < 6) {
          ctx.fillStyle = y < 3 ? '#588a42' : '#446e33';
        } else if (y < 21) {
          ctx.fillStyle = n === 0 ? '#755b3e' : n === 5 ? '#9c7e5b' : '#8a6c4c';
        } else {
          ctx.fillStyle = n < 2 ? '#3b3028' : '#4d3f34';
        }
        ctx.fillRect(x, y, 1, 1);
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
