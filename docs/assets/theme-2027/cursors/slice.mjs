// node slice.mjs <sheet.png> <outDir>
// Cuts the 4x2 cursor sheet into 32px and 64px PNGs with transparent backgrounds.
// Cells 0-3 are arrows (hotspot at the tip, same scale for all four), 4-7 are centered (hotspot = middle).
import sharp from 'sharp';
import fs from 'node:fs';
const [, , sheetPath, outDir] = process.argv;
const NAMES = ['default', 'pointer', 'wait', 'not-allowed', 'text', 'grab', 'grabbing', 'move'];
const img = sharp(sheetPath).ensureAlpha();
const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, px = Buffer.from(data);
// Background: keep real alpha if the sheet has it; otherwise key out flat magenta with a soft edge.
let transparentAlready = false;
for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { transparentAlready = true; break; }
if (!transparentAlready) {
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    const mag = Math.min(r, b) - g; // how magenta it is
    if (mag > 150) px[i + 3] = 0;
    else if (mag > 60) {
      const a = 1 - (mag - 60) / 90;
      px[i + 3] = Math.round(255 * a);
      // de-spill: pull the magenta tint back out of edge pixels
      const m = Math.min(r, b) - g; px[i] = Math.max(0, r - m * (1 - a)); px[i + 2] = Math.max(0, b - m * (1 - a));
    }
  }
}
const cw = W / 4, ch = H / 2;
const bbox = (c) => {
  const x0 = (c % 4) * cw, y0 = Math.floor(c / 4) * ch;
  let minx = 1e9, miny = 1e9, maxx = -1, maxy = -1;
  for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) {
    if (px[(y * W + x) * 4 + 3] > 40) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
  }
  return { minx, miny, maxx, maxy, w: maxx - minx + 1, h: maxy - miny + 1 };
};
const boxes = NAMES.map((_, c) => bbox(c));
const full = sharp(px, { raw: { width: W, height: H, channels: 4 } });
fs.mkdirSync(outDir, { recursive: true });
const report = {};
// Arrows: one square region per cursor, starting a little above-left of the tip, sized by the plain arrow.
const arrowSide = Math.max(...boxes.slice(0, 4).map((b) => Math.max(b.w, b.h))) * 1.04; // badges included, same scale for all four
const PAD_ARROW = arrowSide * 0.04;
for (let c = 0; c < 8; c++) {
  const b = boxes[c];
  let left, top, side;
  if (c < 4) { side = arrowSide; left = b.minx - PAD_ARROW; top = b.miny - PAD_ARROW; }
  else { side = Math.max(b.w, b.h) * 1.08; left = (b.minx + b.maxx) / 2 - side / 2; top = (b.miny + b.maxy) / 2 - side / 2; }
  const L = Math.round(left), T = Math.round(top), S = Math.round(side);
  // extract with transparent padding when the square leaves the sheet
  const region = await sharp(await full.clone().extend({ top: 64, bottom: 64, left: 64, right: 64, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer())
    .extract({ left: L + 64, top: T + 64, width: S, height: S }).png().toBuffer();
  for (const size of [32, 64]) {
    await sharp(region).resize(size, size, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(`${outDir}/${NAMES[c]}-${size}.png`);
  }
  const hs = c < 4 ? Math.round((PAD_ARROW / side) * 32 + 0.5) : 16;
  report[NAMES[c]] = { hotspot32: [hs, hs], bbox: b };
}
console.log(JSON.stringify({ transparentAlready, W, H, report }, null, 1));
