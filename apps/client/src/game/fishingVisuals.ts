/**
 * Procedural textures for the solaris_fishing field and the plaza fountain (world sprites only — never used for UI).
 * Water is painted smooth and filtered linearly with mipmaps; only the bobber keeps the pixel look.
 * Pure factory: every call returns fresh CanvasTextures that the CALLER owns and must dispose().
 */
import * as THREE from 'three';

type Ctx = CanvasRenderingContext2D;

const OUTLINE = '#17141c';
const TAU = Math.PI * 2;

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return ctx ? { canvas, ctx } : null;
}

function toPixelTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Linear filtering with trilinear mipmaps, so soft water stays soft at every distance. */
export function toSmoothTexture(canvas: HTMLCanvasElement, repeatX = false, repeatY = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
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

/** Straight (non-premultiplied) RGBA in 0..1, written per pixel. */
export interface Rgba { r: number; g: number; b: number; a: number }

/** Paints a canvas texel by texel. `shade` gets the texel centre in pixels and writes into `out`. */
export function paintCanvas(w: number, h: number, shade: (x: number, y: number, out: Rgba) => void): HTMLCanvasElement | null {
  const made = makeCanvas(w, h);
  if (!made) return null;
  const img = made.ctx.createImageData(w, h);
  const d = img.data;
  const out: Rgba = { r: 0, g: 0, b: 0, a: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out.r = out.g = out.b = 1;
      out.a = 0;
      shade(x + 0.5, y + 0.5, out);
      const i = (y * w + x) * 4;
      d[i] = Math.round(clamp01(out.r) * 255);
      d[i + 1] = Math.round(clamp01(out.g) * 255);
      d[i + 2] = Math.round(clamp01(out.b) * 255);
      d[i + 3] = Math.round(clamp01(out.a) * 255);
    }
  }
  made.ctx.putImageData(img, 0, 0);
  return made.canvas;
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(e0: number, e1: number, v: number) {
  const t = clamp01((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** Small deterministic generator so every texture looks the same on every client. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Sum of sines whose periods divide `period`, so it tiles exactly. Range about -1..1. */
function periodicWave(t: number, period: number, harmonics: readonly (readonly [number, number, number])[]) {
  let v = 0;
  let total = 0;
  for (const [k, amp, phase] of harmonics) {
    v += Math.sin((t / period) * TAU * k + phase) * amp;
    total += amp;
  }
  return v / total;
}

interface Streak { x: number; y: number; len: number; width: number; strength: number }

/**
 * Accumulates soft vertical streaks into a w×h field. Each streak has a gaussian cross-section and fades in and out
 * along its length; both axes wrap, so the result tiles seamlessly in both directions.
 */
function streakField(w: number, h: number, streaks: readonly Streak[]): Float32Array {
  const field = new Float32Array(w * h);
  for (const s of streaks) {
    const reach = Math.ceil(s.width * 3);
    const rows = Math.ceil(s.len);
    for (let dy = 0; dy < rows; dy++) {
      const t = dy / s.len;
      const along = Math.sin(Math.PI * t) ** 1.6; // soft fade at both ends
      const y = (((Math.floor(s.y) + dy) % h) + h) % h;
      for (let dx = -reach; dx <= reach; dx++) {
        const px = Math.floor(s.x) + dx;
        const off = px + 0.5 - s.x;
        const across = Math.exp(-(off * off) / (s.width * s.width));
        const x = ((px % w) + w) % w;
        field[y * w + x] += across * along * s.strength;
      }
    }
  }
  return field;
}

/** Translucent sky-blue falling water with long soft streaks; tiles both ways and is scrolled downward at runtime. */
export function createWaterfallTexture(): THREE.CanvasTexture | null {
  const w = 256, h = 512;
  const rnd = seeded(9127);
  const streaks: Streak[] = [];
  // Broad faint sheets, medium ribbons, then thin bright threads.
  for (let i = 0; i < 26; i++) streaks.push({ x: rnd() * w, y: rnd() * h, len: h * (0.45 + rnd() * 0.5), width: 7 + rnd() * 9, strength: 0.18 + rnd() * 0.16 });
  for (let i = 0; i < 46; i++) streaks.push({ x: rnd() * w, y: rnd() * h, len: h * (0.22 + rnd() * 0.4), width: 2.2 + rnd() * 3, strength: 0.28 + rnd() * 0.3 });
  for (let i = 0; i < 38; i++) streaks.push({ x: rnd() * w, y: rnd() * h, len: h * (0.12 + rnd() * 0.3), width: 0.8 + rnd() * 1.1, strength: 0.45 + rnd() * 0.4 });
  const field = streakField(w, h, streaks);
  const canvas = paintCanvas(w, h, (x, y, o) => {
    // Body thickness drifts across the sheet; the curve repeats exactly every w pixels.
    const body = 0.5 + 0.5 * periodicWave(x, w, [[1, 1, 0.4], [3, 0.6, 2.1], [7, 0.35, 4.7]]);
    const s = clamp01(field[Math.floor(y) * w + Math.floor(x)]);
    const glint = smooth(0.25, 1, s);
    o.r = (120 + (238 - 120) * glint) / 255;
    o.g = (205 + (250 - 205) * glint) / 255;
    o.b = (245 + (255 - 245) * glint) / 255;
    o.a = 0.25 + 0.3 * body + (0.92 - 0.25 - 0.3 * body) * s * 0.85;
  });
  return canvas ? toSmoothTexture(canvas, true, true) : null;
}

/**
 * Fast highlight layer for a waterfall: thin bright threads on a clear background, drawn over the main sheet at a
 * different scale and speed so the fall never shows one repeating pattern.
 */
export function createWaterfallStreakTexture(): THREE.CanvasTexture | null {
  const w = 256, h = 512;
  const rnd = seeded(4471);
  const streaks: Streak[] = [];
  for (let i = 0; i < 30; i++) streaks.push({ x: rnd() * w, y: rnd() * h, len: h * (0.15 + rnd() * 0.35), width: 1 + rnd() * 1.8, strength: 0.5 + rnd() * 0.5 });
  for (let i = 0; i < 10; i++) streaks.push({ x: rnd() * w, y: rnd() * h, len: h * (0.3 + rnd() * 0.4), width: 4 + rnd() * 4, strength: 0.16 + rnd() * 0.14 });
  const field = streakField(w, h, streaks);
  const canvas = paintCanvas(w, h, (x, y, o) => {
    const s = clamp01(field[Math.floor(y) * w + Math.floor(x)]);
    o.r = 0.95; o.g = 0.99; o.b = 1;
    o.a = s * 0.85;
  });
  return canvas ? toSmoothTexture(canvas, true, true) : null;
}

/**
 * Thin fountain water veil: near-white translucent body (alpha 0.22–0.58) with fine soft threads. The colour is
 * deliberately pale: the veil mesh tints it sky blue with vertex colours and brightens the lip and the landing.
 * Tiles in both directions (S around the basin, T along the fall).
 */
export function createFountainVeilTexture(): THREE.CanvasTexture | null {
  const w = 512, h = 256;
  const rnd = seeded(2604);
  const streaks: Streak[] = [];
  for (let i = 0; i < 70; i++) streaks.push({ x: rnd() * w, y: rnd() * h, len: h * (0.4 + rnd() * 0.55), width: 0.7 + rnd() * 1.2, strength: 0.35 + rnd() * 0.45 });
  for (let i = 0; i < 26; i++) streaks.push({ x: rnd() * w, y: rnd() * h, len: h * (0.5 + rnd() * 0.5), width: 3 + rnd() * 5, strength: 0.12 + rnd() * 0.12 });
  const field = streakField(w, h, streaks);
  const canvas = paintCanvas(w, h, (x, y, o) => {
    const body = 0.5 + 0.5 * periodicWave(x, w, [[2, 1, 0.8], [5, 0.6, 2.4], [11, 0.3, 5.1]]) * (0.8 + 0.2 * periodicWave(y, h, [[1, 1, 1.3]]));
    const base = 0.22 + 0.36 * body;
    const s = clamp01(field[Math.floor(y) * w + Math.floor(x)]);
    o.r = (232 + 23 * s) / 255;
    o.g = (246 + 9 * s) / 255;
    o.b = 1;
    o.a = base + (0.9 - base) * s;
  });
  return canvas ? toSmoothTexture(canvas, true, true) : null;
}

/**
 * Foam and ripple band where the fountain veil lands, for a flat ring of `outer` metres radius whose UVs span the
 * full diameter (RingGeometry). Angular variation lets a slow UV rotation read as churning water.
 */
export function createLandingFoamTexture(landing: number, outer: number): THREE.CanvasTexture | null {
  const size = 256;
  const canvas = paintCanvas(size, size, (x, y, o) => {
    const dx = x - size / 2, dy = y - size / 2;
    const r = (Math.hypot(dx, dy) / (size / 2)) * outer;
    const angle = Math.atan2(dy, dx) + Math.PI;
    const churn = 0.72 + 0.28 * periodicWave(angle, TAU, [[5, 1, 0.2], [9, 0.6, 1.7], [17, 0.3, 3.3]]);
    const off = r - landing;
    // Dense white just outside the landing line, a long soft tail outward, almost nothing inward.
    const foam = off < 0 ? Math.exp(-((off / 0.035) ** 2)) : Math.exp(-((off / 0.09) ** 2)) * 0.85 + Math.exp(-((off / 0.2) ** 2)) * 0.25;
    const ripple = Math.exp(-(((off - 0.19) / 0.025) ** 2)) * 0.22 * churn;
    o.r = 0.94; o.g = 0.985; o.b = 1;
    o.a = clamp01(foam * churn + ripple) * (1 - smooth(outer * 0.92, outer, r)) * 0.9;
  });
  return canvas ? toSmoothTexture(canvas) : null;
}

/** Soft white foam band on a transparent background, tiling horizontally (waterfall splash line). */
export function createFoamTexture(): THREE.CanvasTexture | null {
  const w = 256, h = 64;
  const rnd = seeded(733);
  // Wide overlapping radial puffs that merge into one continuous band.
  const puffs = Array.from({ length: 14 }, (_, i) => ({
    x: (i + 0.15 + rnd() * 0.7) * (w / 14),
    y: h * (0.42 + (rnd() - 0.5) * 0.18),
    rx: 22 + rnd() * 18,
    ry: 11 + rnd() * 7,
  }));
  const canvas = paintCanvas(w, h, (x, y, o) => {
    let a = 0;
    for (const p of puffs) {
      let dx = Math.abs(x - p.x);
      dx = Math.min(dx, w - dx); // horizontal wrap
      const d = Math.hypot(dx / p.rx, (y - p.y) / p.ry);
      a = Math.max(a, 1 - smooth(0.15, 1, d));
    }
    // A faint continuous core keeps the band unbroken between puffs.
    const core = 1 - smooth(0, 0.5, Math.abs(y / h - 0.42));
    a = Math.max(a, core * (0.45 + 0.15 * periodicWave(x, w, [[2, 1, 0.3], [5, 0.5, 1.9]])));
    const edge = 1 - a;
    o.r = 0.96 - edge * 0.14;
    o.g = 0.99 - edge * 0.05;
    o.b = 1;
    o.a = a * 0.95;
  });
  return canvas ? toSmoothTexture(canvas, true, false) : null;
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
  return canvas ? toPixelTexture(canvas) : null;
}

/** Soft translucent ripple ring for splashes. */
export function createSplashRingTexture(): THREE.CanvasTexture | null {
  const size = 128;
  const canvas = paintCanvas(size, size, (x, y, o) => {
    const d = Math.hypot(x - size / 2, y - size / 2) / (size / 2);
    const ring = Math.exp(-(((d - 0.72) / 0.09) ** 2));
    const inner = Math.exp(-(((d - 0.56) / 0.07) ** 2)) * 0.35;
    const a = (ring + inner) * (1 - smooth(0.9, 1, d));
    o.r = 0.9 + 0.1 * ring;
    o.g = 0.97 + 0.03 * ring;
    o.b = 1;
    o.a = a * 0.9;
  });
  return canvas ? toSmoothTexture(canvas) : null;
}

/** Round soft glow dot for spray particles (PointsMaterial.map). */
export function createSoftDropTexture(): THREE.CanvasTexture | null {
  const size = 64;
  const canvas = paintCanvas(size, size, (x, y, o) => {
    const d = Math.hypot(x - size / 2, y - size / 2) / (size / 2);
    o.r = o.g = o.b = 1;
    o.a = (1 - smooth(0, 1, d)) ** 1.5;
  });
  return canvas ? toSmoothTexture(canvas) : null;
}
