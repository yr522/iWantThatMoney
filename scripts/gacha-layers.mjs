/**
 * Cuts a painted draw machine into the two layers the scene animates: node scripts/gacha-layers.mjs [name]
 *   assets/gacha-drafts/<name>.png  →  apps/client/src/gacha/art/<name>-frame.webp, <name>-ring.webp, machines.json
 * The painting's ten sockets are never quite evenly spaced, so the ring is bent until they are exactly 36° apart
 * at one distance; otherwise the lights would miss the glass while it turns.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = `${ROOT}apps/client/src/gacha/art/`;
const SIZE = 1100;
const SOCKETS = 10;

/** `inner`/`outer`: where the turning ring is cut, px in the painting. `slot`: middle of the coin slot.
 *  `from`: which painted socket each place copies, when the frame covers part of one. `front`: frame bits drawn over the ring. */
const MACHINES = {
  sun: { key: 'magenta', inner: 280, outer: 450, slot: [626, 72], line: '#8a6424' },
  moon: {
    key: 'green', inner: 272, outer: 471, slot: [626, 88], line: '#c9ccd8',
    from: [2, 1, 2, 3, 4, 3, 6, 7, 8, 9],
    front: ['610,120 626,181 642,120', '560,120 532,173 600,130', '692,120 721,173 652,130', '606,1110 626,1066 646,1110'],
  },
  window: { key: 'green', inner: 240, outer: 428, slot: [627, 122], line: '#7a5626' },
  garden: { key: 'blue', inner: 288, outer: 463, slot: [627, 88], line: '#b9765a' },
  seal: { key: 'green', inner: 254, outer: 456, slot: [626, 86], line: '#a98336' },
};

const KEY_RGB = { magenta: [255, 0, 255], green: [0, 255, 0], blue: [0, 0, 255] };
const keyness = {
  magenta: (r, g, b) => Math.min(r, b) - g,
  green: (r, g, b) => g - Math.max(r, b),
  blue: (r, g, b) => b - Math.max(r, g),
};
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const smooth = (n) => { const x = clamp01(n); return x * x * (3 - 2 * x); };

/** Removes the flat backdrop, keeps soft edges and takes its colour out of them. */
function cutBackdrop(rgb, count, key) {
  const [kr, kg, kb] = KEY_RGB[key];
  const out = Buffer.alloc(count * 4);
  for (let i = 0; i < count; i++) {
    let [r, g, b] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    const a = 1 - clamp01((keyness[key](r, g, b) - 44) / 150);
    if (a > 0 && a < 1) [r, g, b] = [[r, kr], [g, kg], [b, kb]].map(([c, k]) => Math.min(255, Math.max(0, (c - (1 - a) * k) / a)));
    const spill = keyness[key](r, g, b);
    if (spill > 14) {
      if (key === 'green') g -= spill - 14;
      else if (key === 'blue') b -= spill - 14;
      else { r -= spill - 14; b -= spill - 14; }
    }
    out.set([r, g, b, a * 255], i * 4);
  }
  return out;
}

/** The dark glass bowls: middle and radius of every round blob of near-black, colourless pixels. */
function findGlass(rgb, W, H) {
  const dark = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const c = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    const max = Math.max(...c);
    dark[i] = max < 72 && max - Math.min(...c) < 34 ? 1 : 0;
  }
  const blobs = [];
  for (let s = 0; s < W * H; s++) {
    if (dark[s] !== 1) continue;
    const stack = [s];
    dark[s] = 2;
    let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    while (stack.length) {
      const p = stack.pop();
      const x = p % W, y = (p / W) | 0;
      n++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < W * H && dark[q] === 1) { dark[q] = 2; stack.push(q); }
    }
    if (n > 5000) blobs.push({ n, x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: (x1 - x0 + y1 - y0) / 4, round: Math.abs(x1 - x0 - y1 + y0) < 18 });
  }
  return blobs.filter((b) => b.round);
}

async function cut(name, spec) {
  const { data, info } = await sharp(`${ROOT}assets/gacha-drafts/${name}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const glass = findGlass(data, W, H);
  const sockets = glass.filter((b) => b.r > 50 && b.r < 100);
  if (sockets.length !== SOCKETS) throw new Error(`${name}: 칸이 ${sockets.length}개로 보여요`);
  const cx = sockets.reduce((s, b) => s + b.x, 0) / SOCKETS, cy = sockets.reduce((s, b) => s + b.y, 0) / SOCKETS;
  // The big glass is the round blob nearest the middle; `lens` in the spec covers paintings where it runs into its shadow.
  const lens = spec.lens ?? glass.filter((b) => b.r > 100 && b.r < 230).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
  if (!lens) throw new Error(`${name}: 가운데 유리를 못 찾았어요`);

  const painted = Array.from({ length: SOCKETS });
  for (const b of sockets) {
    const deg = (Math.atan2(b.x - cx, cy - b.y) * 180) / Math.PI;
    const k = ((Math.round(deg / 36) % SOCKETS) + SOCKETS) % SOCKETS;
    painted[k] = { off: ((deg - k * 36 + 540) % 360) - 180, r: Math.hypot(b.x - cx, b.y - cy) };
  }
  const orbit = painted.reduce((s, p) => s + p.r, 0) / SOCKETS;
  const cutout = cutBackdrop(data, W * H, spec.key);

  const from = spec.from ?? painted.map((_, k) => k);
  const ring = Buffer.alloc(W * H * 4);
  const sample = (x, y, ch) => {
    const fx = Math.floor(x), fy = Math.floor(y), u = x - fx, v = y - fy;
    const at = (px, py) => data[(Math.min(H - 1, Math.max(0, py)) * W + Math.min(W - 1, Math.max(0, px))) * 3 + ch];
    return (at(fx, fy) * (1 - u) + at(fx + 1, fy) * u) * (1 - v) + (at(fx, fy + 1) * (1 - u) + at(fx + 1, fy + 1) * u) * v;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
      const alpha = clamp01(spec.outer - r + 0.5) * clamp01(r - spec.inner + 0.5);
      if (alpha <= 0) continue;
      const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      const k = Math.floor(deg / 36), next = (k + 1) % SOCKETS, into = deg - k * 36;
      const o = (y * W + x) * 4;
      const pick = (socket, local, off, dist, ch) => {
        const a = ((from[socket] * 36 + local + off) * Math.PI) / 180;
        return sample(cx + Math.sin(a) * dist, cy - Math.cos(a) * dist, ch);
      };
      const A = painted[from[k]], B = painted[from[next]];
      // Untouched around each socket so it stays round; all the bending happens in the gap between two.
      const bend = smooth((into - 13) / 10);
      const copied = (from[k] + 1) % SOCKETS !== from[next];
      for (let ch = 0; ch < 3; ch++) {
        if (copied) {
          const mix = smooth((into - 16.5) / 3);
          const a = mix < 1 ? pick(k, into, A.off, (r * A.r) / orbit, ch) : 0;
          const b = mix > 0 ? pick(next, into - 36, B.off, (r * B.r) / orbit, ch) : 0;
          ring[o + ch] = a * (1 - mix) + b * mix;
        } else {
          const off = A.off * (1 - bend) + B.off * bend, dist = (r * (A.r * (1 - bend) + B.r * bend)) / orbit;
          ring[o + ch] = pick(k, into, off, dist, ch);
        }
      }
      ring[o + 3] = alpha * 255;
    }
  }

  // Square canvas with the ring's middle exactly in the middle.
  const half = Math.ceil(Math.max(cx, cy, W - cx, H - cy)), full = half * 2, scale = SIZE / full;
  const place = { left: Math.round(half - cx), top: Math.round(half - cy) };
  const raw = { raw: { width: W, height: H, channels: 4 } };
  const board = () => sharp({ create: { width: full, height: full, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
  const save = async (layers, file) => {
    const png = await board().composite(layers).png().toBuffer();
    await sharp(png).resize(SIZE, SIZE, { kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 100, smartSubsample: true, effort: 6 }).toFile(OUT + file);
  };
  const groove = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${full}" height="${full}" fill="none">
    ${[[spec.outer, -1], [spec.inner, 1]].map(([r, s]) => `<circle cx="${half}" cy="${half}" r="${r + s * 1.5}" stroke="#120c0a" stroke-opacity=".62" stroke-width="4"/>
    <circle cx="${half}" cy="${half}" r="${r + s * 5}" stroke="${spec.line}" stroke-width="2.6"/>`).join('')}</svg>`);
  await save([{ input: cutout, ...raw, ...place }], `${name}-frame.webp`);
  await save([{ input: ring, ...raw, ...place }, { input: groove }], `${name}-ring.webp`);
  if (spec.front) {
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${spec.front.map((p) => `<polygon points="${p}"/>`).join('')}</svg>`);
    const bits = await sharp(cutout, raw).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    await save([{ input: bits, ...place }], `${name}-front.webp`);
  }
  // Everything the scene needs to know, as shares of the picture's width measured from its middle.
  const share = (n) => +((n * scale) / SIZE).toFixed(5);
  return {
    orbit: share(orbit), socket: share(sockets.reduce((s, b) => s + b.r, 0) / SOCKETS),
    inner: share(spec.inner), outer: share(spec.outer),
    lens: { x: share(lens.x - cx), y: share(lens.y - cy), r: share(lens.r) },
    slot: { x: share(spec.slot[0] - cx), y: share(spec.slot[1] - cy) },
    top: share(-cy), bottom: share(H - cy),
  };
}

const only = process.argv[2];
const file = `${OUT}machines.json`;
const known = await import('node:fs').then((fs) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}));
await Promise.all(Object.entries(MACHINES).filter(([n]) => !only || n === only).map(async ([name, spec]) => {
  known[name] = await cut(name, spec);
  console.log(name, JSON.stringify(known[name]));
}));
await writeFile(file, `${JSON.stringify(Object.fromEntries(Object.keys(MACHINES).filter((n) => known[n]).map((n) => [n, known[n]])), null, 2)}\n`);
