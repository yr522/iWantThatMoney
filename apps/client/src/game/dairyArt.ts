/**
 * Drawings of the dairy bench, in Canvas 2D on the `dairyGame` canvas units: the copper pot over its fire, the milk as
 * it becomes curd, cheese and butter, and the finished cheese wheel or butter block. Nothing here keeps state; every
 * frame is drawn from the game state and the time.
 */
import type { RanchCraftId } from '@moratorium/shared';
import {
  BUTTER_STIRS, CHEESE_STIRS, DAIRY_CUTS, DAIRY_H, DAIRY_HEAT, DAIRY_POT, DAIRY_W, curdSet, inGoldenRange, type DairyState,
} from './dairyGame';

type Ctx = CanvasRenderingContext2D;
type Rgb = readonly [number, number, number];

const TAU = Math.PI * 2;
const P = DAIRY_POT;
/** The rim around the milk. */
const RIM = { cx: P.cx, cy: P.cy - 6, rx: P.rx + 14, ry: P.ry + 12 };
const POT_BOTTOM = 222;
const BENCH_Y = 242;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: Rgb, alpha = 1) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${alpha})`;
/** The same scatter on every frame. */
const scatter = (n: number, k: number) => {
  const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const MILK: Rgb = [255, 253, 246];
const CURD: Rgb = [247, 241, 222];
const CREAM: Rgb = [250, 240, 212];
const CHEESE: Rgb = [244, 200, 92];
const BUTTER: Rgb = [250, 214, 72];
const WHEY: Rgb = [240, 226, 140];

/** The colour of the pot's contents after `stirs` stirs. */
function stirColor(stirs: number): Rgb {
  if (stirs <= 10) return mix(MILK, CREAM, stirs / 10 * 0.5);
  if (stirs < CHEESE_STIRS) return mix(mix(MILK, CREAM, 0.5), CREAM, (stirs - 10) / (CHEESE_STIRS - 11));
  if (stirs < BUTTER_STIRS) return mix(CHEESE, mix(CHEESE, BUTTER, 0.4), (stirs - CHEESE_STIRS) / (BUTTER_STIRS - CHEESE_STIRS));
  return BUTTER;
}

// ───────────────────────── The kitchen ─────────────────────────

function drawRoom(ctx: Ctx) {
  const wall = ctx.createLinearGradient(0, 0, 0, BENCH_Y);
  wall.addColorStop(0, '#F6EAD5');
  wall.addColorStop(1, '#E8D2AF');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, DAIRY_W, BENCH_Y);
  // Soft plaster stones.
  ctx.fillStyle = 'rgba(160, 120, 80, 0.07)';
  for (let row = 0; row < 6; row++) for (let col = -1; col < 7; col++) {
    const x = col * 56 + (row % 2) * 28;
    ctx.beginPath();
    ctx.roundRect(x + 3, row * 40 + 4, 50, 34, 6);
    ctx.fill();
  }
  const bench = ctx.createLinearGradient(0, BENCH_Y, 0, DAIRY_H);
  bench.addColorStop(0, '#C08A5A');
  bench.addColorStop(0.25, '#A8744A');
  bench.addColorStop(1, '#8A5C38');
  ctx.fillStyle = bench;
  ctx.fillRect(0, BENCH_Y, DAIRY_W, DAIRY_H - BENCH_Y);
  ctx.fillStyle = 'rgba(255, 230, 190, 0.35)';
  ctx.fillRect(0, BENCH_Y, DAIRY_W, 2);
  ctx.strokeStyle = 'rgba(90, 55, 30, 0.25)';
  ctx.lineWidth = 1;
  for (const y of [BENCH_Y + 8, BENCH_Y + 13]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(90, y - 2, 200, y + 2, DAIRY_W, y - 1);
    ctx.stroke();
  }
}

/** Fire under the pot; `heat` 0..1 sets its size. */
function drawFire(ctx: Ctx, heat: number, t: number) {
  // Grate.
  ctx.fillStyle = '#4A3A33';
  ctx.beginPath();
  ctx.roundRect(P.cx - 72, BENCH_Y - 8, 144, 8, 3);
  ctx.fill();
  if (heat <= 0.01) return;
  const glow = ctx.createRadialGradient(P.cx, BENCH_Y - 10, 4, P.cx, BENCH_Y - 10, 90);
  glow.addColorStop(0, `rgba(255, 170, 60, ${0.45 * heat})`);
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(P.cx - 100, BENCH_Y - 100, 200, 110);
  for (let k = 0; k < 6; k++) {
    const x = P.cx - 55 + k * 22;
    const flicker = 0.75 + 0.25 * Math.sin(t / 90 + k * 1.9) + 0.12 * Math.sin(t / 37 + k * 3.1);
    const h = (10 + 26 * heat) * flicker;
    const w = 8 + 4 * heat;
    const tongue = (scale: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - w * scale, BENCH_Y - 8);
      ctx.bezierCurveTo(x - w * scale, BENCH_Y - 8 - h * scale * 0.5, x + Math.sin(t / 120 + k) * 3, BENCH_Y - 8 - h * scale * 0.7, x, BENCH_Y - 8 - h * scale);
      ctx.bezierCurveTo(x + Math.sin(t / 120 + k) * 3, BENCH_Y - 8 - h * scale * 0.7, x + w * scale, BENCH_Y - 8 - h * scale * 0.5, x + w * scale, BENCH_Y - 8);
      ctx.closePath();
      ctx.fill();
    };
    tongue(1, '#FF8A2A');
    tongue(0.68, '#FFC24A');
    tongue(0.36, '#FFF1B8');
  }
}

/** The copper body, handles and rim; the milk is drawn into the rim afterwards. */
function drawPot(ctx: Ctx, heat: number) {
  const body = ctx.createLinearGradient(RIM.cx - RIM.rx, 0, RIM.cx + RIM.rx, 0);
  body.addColorStop(0, '#6E3A20');
  body.addColorStop(0.22, '#C97A45');
  body.addColorStop(0.36, '#F2B27A');
  body.addColorStop(0.55, '#C2703C');
  body.addColorStop(1, '#5E301A');
  // Handles first, behind the body.
  ctx.strokeStyle = '#3E2A22';
  ctx.lineWidth = 7;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(RIM.cx + side * (RIM.rx + 4), RIM.cy + 18, 13, 9, 0, side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
    ctx.stroke();
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(RIM.cx, RIM.cy, RIM.rx, RIM.ry, 0, 0, Math.PI);
  ctx.bezierCurveTo(RIM.cx - RIM.rx, POT_BOTTOM - 20, RIM.cx - RIM.rx * 0.6, POT_BOTTOM, RIM.cx, POT_BOTTOM);
  ctx.bezierCurveTo(RIM.cx + RIM.rx * 0.6, POT_BOTTOM, RIM.cx + RIM.rx, POT_BOTTOM - 20, RIM.cx + RIM.rx, RIM.cy);
  ctx.fill();
  // Warm light from the fire on the bottom.
  if (heat > 0.01) {
    const warm = ctx.createLinearGradient(0, POT_BOTTOM - 40, 0, POT_BOTTOM);
    warm.addColorStop(0, 'rgba(255, 150, 60, 0)');
    warm.addColorStop(1, `rgba(255, 150, 60, ${0.4 * heat})`);
    ctx.fillStyle = warm;
    ctx.fill();
  }
  // Rim, then the dark inside wall that shows above the milk.
  ctx.fillStyle = '#5A2E18';
  ctx.beginPath();
  ctx.ellipse(RIM.cx, RIM.cy, RIM.rx, RIM.ry, 0, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#D78A52';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 214, 170, 0.8)';
  ctx.beginPath();
  ctx.ellipse(RIM.cx, RIM.cy - 1, RIM.rx - 2, RIM.ry - 2, 0, Math.PI * 1.08, Math.PI * 1.7);
  ctx.stroke();
}

function steam(ctx: Ctx, amount: number, t: number) {
  if (amount <= 0.02) return;
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const life = (t / 2600 + k / 5) % 1;
    const x = P.cx + (k - 2) * 26 + Math.sin(t / 700 + k * 2) * 6;
    const y = P.cy - 8 - life * 86;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - life) * Math.min(1, life * 4) * 0.55 * amount})`;
    ctx.lineWidth = 7 - life * 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 18);
    ctx.bezierCurveTo(x - 8, y + 10, x + 8, y + 4, x + Math.sin(t / 500 + k) * 5, y - 6);
    ctx.stroke();
  }
}

function sparkle(ctx: Ctx, x: number, y: number, size: number, color: string) {
  if (size <= 0.2) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
}

// ───────────────────────── What is in the pot ─────────────────────────

const onPot = (angle: number, r: number) => ({ x: P.cx + Math.cos(angle) * P.rx * r, y: P.cy + Math.sin(angle) * P.ry * r });

function swirlLines(ctx: Ctx, swirl: number, light: string, dark: string) {
  ctx.lineCap = 'round';
  for (const [r, len, w] of [[0.32, 2.2, 2], [0.56, 2.6, 2.5], [0.8, 3, 3]] as const) {
    for (let arm = 0; arm < 2; arm++) {
      const start = swirl * (1.25 - r * 0.6) + arm * Math.PI + r * 2;
      ctx.strokeStyle = dark;
      ctx.lineWidth = w + 1.5;
      ctx.beginPath();
      ctx.ellipse(P.cx, P.cy + 1.5, P.rx * r, P.ry * r, 0, start, start + len * 0.5);
      ctx.stroke();
      ctx.strokeStyle = light;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.ellipse(P.cx, P.cy, P.rx * r, P.ry * r, 0, start, start + len * 0.5);
      ctx.stroke();
    }
  }
}

function drawContents(ctx: Ctx, s: DairyState) {
  const set = curdSet(s);
  const base = s.phase === 'stir' ? stirColor(s.stirs) : mix(MILK, CURD, set);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(P.cx, P.cy, P.rx, P.ry, 0, 0, TAU);
  ctx.clip();
  ctx.fillStyle = rgb(base);
  ctx.fillRect(P.cx - P.rx, P.cy - P.ry, P.rx * 2, P.ry * 2);
  // The far wall shades the milk at the back.
  const shade = ctx.createRadialGradient(P.cx, P.cy + P.ry * 0.25, P.rx * 0.2, P.cx, P.cy, P.rx * 1.05);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
  shade.addColorStop(0.75, 'rgba(120, 80, 40, 0)');
  shade.addColorStop(1, 'rgba(120, 80, 40, 0.22)');
  ctx.fillStyle = shade;
  ctx.fillRect(P.cx - P.rx, P.cy - P.ry, P.rx * 2, P.ry * 2);

  if (s.phase === 'heat') {
    swirlLines(ctx, s.t / 1400, 'rgba(255, 255, 255, 0.9)', 'rgba(190, 170, 140, 0.18)');
    // Little bubbles once it is warm.
    const warm = clamp01((s.temp - 28) / 10);
    for (let k = 0; k < 10 && warm > 0; k++) {
      const life = (s.t / 900 + scatter(k, 1)) % 1;
      const p = onPot(scatter(k, 2) * TAU, 0.2 + scatter(k, 3) * 0.7);
      ctx.strokeStyle = `rgba(200, 180, 150, ${0.5 * warm * (1 - life)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5 + life * 2.5, 0, TAU);
      ctx.stroke();
    }
  } else if (s.phase === 'curd') {
    if (set < 1) swirlLines(ctx, s.t / 1400, `rgba(255, 255, 255, ${0.9 * (1 - set)})`, `rgba(190, 170, 140, ${0.18 * (1 - set)})`);
    // Soft, wobbly curd like silken tofu.
    for (let k = 0; k < 22 && set > 0; k++) {
      const p = onPot(scatter(k, 4) * TAU, Math.sqrt(scatter(k, 5)) * 0.88);
      const r = 9 + scatter(k, 6) * 9;
      const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.4, 1, p.x, p.y, r);
      g.addColorStop(0, `rgba(255, 255, 255, ${0.55 * set})`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.7, 0, 0, TAU);
      ctx.fill();
    }
    for (const c of s.cuts) {
      const seep = clamp01((s.t - c.at) / 1500);
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgb(WHEY, 0.75 * seep);
      ctx.lineWidth = 3 + 7 * seep;
      ctx.beginPath();
      ctx.moveTo(c.x0, c.y0);
      ctx.lineTo(c.x1, c.y1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(150, 120, 70, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c.x0, c.y0 - 1.5);
      ctx.lineTo(c.x1, c.y1 - 1.5);
      ctx.stroke();
    }
    // Whey gathers along the wall once the curd is cut.
    const whey = clamp01((s.cuts.length - 1) / (DAIRY_CUTS - 1)) * clamp01((s.t - (s.cuts.at(-1)?.at ?? s.t)) / 1200);
    if (whey > 0) {
      ctx.strokeStyle = rgb(WHEY, 0.6 * whey);
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(P.cx, P.cy, P.rx - 4, P.ry - 4, 0, 0, TAU);
      ctx.stroke();
    }
  } else {
    const stirs = s.stirs;
    const thick = clamp01(stirs / 10);
    swirlLines(ctx, s.swirl, `rgba(255, 255, 255, ${0.85 - 0.35 * thick})`, `rgba(150, 110, 60, ${0.12 + 0.1 * thick})`);
    if (stirs > 10 && stirs < CHEESE_STIRS) {
      // Curds clumping together as it thickens.
      const lumps = Math.min(18, Math.round((stirs - 10) * 1.6));
      for (let k = 0; k < lumps; k++) {
        const p = onPot(scatter(k, 7) * TAU + s.swirl * 0.7, 0.18 + scatter(k, 8) * 0.7);
        const r = 4 + scatter(k, 9) * 5;
        ctx.fillStyle = 'rgba(205, 180, 130, 0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x + 1, p.y + 1.5, r, r * 0.75, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#FFF9EA';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r, r * 0.75, 0, 0, TAU);
        ctx.fill();
      }
    }
    if (stirs >= CHEESE_STIRS) {
      // Folds of dough, and a buttery sheen at the end.
      const butter = stirs >= BUTTER_STIRS;
      for (let k = 0; k < 6; k++) {
        const a = scatter(k, 10) * TAU + s.swirl * 0.5;
        const r = 0.3 + scatter(k, 11) * 0.5;
        ctx.strokeStyle = butter ? 'rgba(200, 150, 30, 0.35)' : 'rgba(190, 130, 40, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(P.cx, P.cy, P.rx * r, P.ry * r, 0, a, a + 0.9);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 245, 210, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(P.cx, P.cy - 2, P.rx * r, P.ry * r, 0, a, a + 0.9);
        ctx.stroke();
      }
      const shine = ctx.createRadialGradient(P.cx - P.rx * 0.3, P.cy - P.ry * 0.35, 2, P.cx - P.rx * 0.3, P.cy - P.ry * 0.35, P.rx * (butter ? 0.6 : 0.4));
      shine.addColorStop(0, `rgba(255, 255, 240, ${butter ? 0.75 : 0.45})`);
      shine.addColorStop(1, 'rgba(255, 255, 240, 0)');
      ctx.fillStyle = shine;
      ctx.fillRect(P.cx - P.rx, P.cy - P.ry, P.rx * 2, P.ry * 2);
    }
  }
  ctx.restore();

  if (s.phase === 'stir' && s.stirs >= CHEESE_STIRS) {
    const butter = s.stirs >= BUTTER_STIRS;
    for (let k = 0; k < (butter ? 10 : 6); k++) {
      const p = onPot(scatter(k, 12) * TAU, 0.2 + scatter(k, 13) * 0.75);
      const tw = Math.max(0, Math.sin(s.t / 260 + k * 1.7));
      sparkle(ctx, p.x, p.y - 4, (butter ? 7 : 5) * tw, butter ? '#FFF3B0' : '#FFFFFF');
    }
  }
}

/** A wooden spoon with its bowl at `angle`, `r` radii out. */
function drawSpoon(ctx: Ctx, angle: number, r: number) {
  const tip = onPot(angle, r);
  const end = { x: tip.x + (tip.x - P.cx) * 0.3 + 18, y: tip.y - 104 };
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(90, 50, 20, 0.25)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(tip.x, tip.y + 2, 15, 7, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#8C5B32';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y - 4);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.strokeStyle = '#C99862';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 230, 190, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x - 2, tip.y - 6);
  ctx.lineTo(end.x - 2, end.y);
  ctx.stroke();
  // The bowl, half in the milk, with a ripple round it.
  ctx.fillStyle = '#B9854F';
  ctx.beginPath();
  ctx.ellipse(tip.x, tip.y - 2, 12, 6, Math.atan2(end.y - tip.y, end.x - tip.x) + Math.PI / 2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(tip.x, tip.y + 1, 16, 7, 0, 0, Math.PI);
  ctx.stroke();
}

function drawKnife(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  const blade = ctx.createLinearGradient(0, -5, 0, 5);
  blade.addColorStop(0, '#F4F6F8');
  blade.addColorStop(1, '#A9B2BA');
  ctx.fillStyle = blade;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(30, -6);
  ctx.lineTo(32, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7A4E2C';
  ctx.beginPath();
  ctx.roundRect(31, -5, 20, 7, 3);
  ctx.fill();
  ctx.restore();
}

function drawThermometer(ctx: Ctx, temp: number, zoneShare: number, t: number) {
  const x = 286;
  const [top, bottom] = [30, 196];
  const yOf = (c: number) => bottom - ((c - DAIRY_HEAT.start) / (DAIRY_HEAT.max - DAIRY_HEAT.start)) * (bottom - top);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeStyle = '#8C6A50';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 8, top - 8, 16, bottom - top + 16, 8);
  ctx.fill();
  ctx.stroke();
  // The golden range.
  const glow = 0.55 + 0.25 * Math.sin(t / 250);
  ctx.fillStyle = `rgba(242, 179, 61, ${glow})`;
  ctx.fillRect(x - 13, yOf(DAIRY_HEAT.high), 26, yOf(DAIRY_HEAT.low) - yOf(DAIRY_HEAT.high));
  const color = inGoldenRange(temp) ? '#E9A21F' : temp > DAIRY_HEAT.high ? '#E0503A' : '#6AA9E0';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - 4, yOf(temp), 8, bottom - yOf(temp) + 8, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bottom + 14, 11, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8C6A50';
  ctx.stroke();
  // How long it was kept warm, round the bulb.
  if (zoneShare > 0) {
    ctx.strokeStyle = '#F2B33D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, bottom + 14, 16, -Math.PI / 2, -Math.PI / 2 + TAU * zoneShare);
    ctx.stroke();
  }
  ctx.fillStyle = '#5B4636';
  ctx.font = '700 11px Pretendard, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${DAIRY_HEAT.high}℃`, x - 16, yOf(DAIRY_HEAT.high) + 4);
  ctx.fillText(`${DAIRY_HEAT.low}℃`, x - 16, yOf(DAIRY_HEAT.low) + 4);
  ctx.textAlign = 'center';
  ctx.font = '800 14px Pretendard, sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(`${Math.round(temp)}℃`, x, top - 14);
}

/** Grains of coagulant falling in. */
function drawPouring(ctx: Ctx, s: DairyState) {
  if (s.setAt === null) return;
  const since = s.t - s.setAt;
  if (since > 900) return;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  for (let k = 0; k < 26; k++) {
    const life = (since / 600 + scatter(k, 14)) % 1;
    const x = P.cx + 10 + (scatter(k, 15) - 0.5) * 22;
    const y = 10 + life * (P.cy - 10);
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, TAU);
    ctx.fill();
  }
}

/** The bench while making: pot, fire, steam, what is inside, spoon or knife. */
export function drawDairyBench(ctx: Ctx, s: DairyState) {
  const heat = s.phase === 'heat' ? (s.flame ? 1 : clamp01((s.temp - 24) / 30) * 0.4) : 0.28;
  drawRoom(ctx);
  drawFire(ctx, heat, s.t);
  drawPot(ctx, heat);
  drawContents(ctx, s);
  steam(ctx, s.phase === 'heat' ? clamp01((s.temp - 24) / 12) : 0.6, s.t);
  if (s.phase === 'heat') drawThermometer(ctx, s.temp, s.zoneMs / DAIRY_HEAT.holdMs, s.t);
  if (s.phase === 'curd') {
    drawPouring(ctx, s);
    const k = s.knife;
    if (k) {
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(120, 90, 60, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(k.x0, k.y0);
      ctx.lineTo(k.x, k.y);
      ctx.stroke();
      ctx.setLineDash([]);
      drawKnife(ctx, k.x, k.y);
    }
  }
  if (s.phase === 'stir') drawSpoon(ctx, s.spoon, s.spoonR);
}

// ───────────────────────── The finished goods ─────────────────────────

function drawBoard(ctx: Ctx) {
  const wall = ctx.createRadialGradient(DAIRY_W / 2, 80, 20, DAIRY_W / 2, 120, 240);
  wall.addColorStop(0, '#FFF6E2');
  wall.addColorStop(1, '#EBD3AC');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, DAIRY_W, DAIRY_H);
  ctx.fillStyle = 'rgba(80, 50, 25, 0.18)';
  ctx.beginPath();
  ctx.ellipse(DAIRY_W / 2, 212, 136, 30, 0, 0, TAU);
  ctx.fill();
  const wood = ctx.createLinearGradient(0, 150, 0, 220);
  wood.addColorStop(0, '#D7A068');
  wood.addColorStop(1, '#A9703F');
  ctx.fillStyle = '#8A5A33';
  ctx.beginPath();
  ctx.ellipse(DAIRY_W / 2, 192, 132, 36, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.ellipse(DAIRY_W / 2, 186, 132, 36, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 70, 35, 0.3)';
  ctx.lineWidth = 1;
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    ctx.ellipse(DAIRY_W / 2 + 6, 186, 118 - k * 22, 30 - k * 5.5, 0, Math.PI * 1.05, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#7A4E2C';
  ctx.beginPath();
  ctx.ellipse(DAIRY_W / 2 + 112, 180, 6, 3, 0, 0, TAU);
  ctx.fill();
}

function leaf(ctx: Ctx, x: number, y: number, angle: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#5E9E45';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.5, -size * 0.45, size, 0);
  ctx.quadraticCurveTo(size * 0.5, size * 0.45, 0, 0);
  ctx.fill();
  ctx.strokeStyle = '#3F7A2E';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

function holesOn(ctx: Ctx, path: () => void, spots: readonly [number, number, number][], color: string) {
  ctx.save();
  path();
  ctx.clip();
  for (const [x, y, r] of spots) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 220, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.25, y + r * 0.3, r * 0.55, r * 0.3, 0, 0, Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

/** A cheese wheel with a wedge cut out, the wedge beside it, herbs and a glint. */
function drawCheese(ctx: Ctx, t: number) {
  const c = { x: 140, y: 150, rx: 78, ry: 30, h: 38 };
  const [a0, a1] = [0.08 * Math.PI, 0.42 * Math.PI];
  const at = (a: number, dy = 0) => ({ x: c.x + Math.cos(a) * c.rx, y: c.y + Math.sin(a) * c.ry + dy });
  const rind = ctx.createLinearGradient(c.x - c.rx, 0, c.x + c.rx, 0);
  rind.addColorStop(0, '#C9861E');
  rind.addColorStop(0.4, '#F2B53A');
  rind.addColorStop(1, '#B7741A');
  const inside = '#F9D877';
  const band = (from: number, to: number, dx = 0, dy = 0) => {
    ctx.beginPath();
    ctx.ellipse(c.x + dx, c.y + dy, c.rx, c.ry, 0, from, to);
    ctx.ellipse(c.x + dx, c.y + c.h + dy, c.rx, c.ry, 0, to, from, true);
    ctx.closePath();
  };
  // Shadow on the board.
  ctx.fillStyle = 'rgba(90, 50, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(c.x + 6, c.y + c.h + 6, c.rx + 6, c.ry + 4, 0, 0, TAU);
  ctx.fill();
  // The side all round but the gap.
  ctx.fillStyle = rind;
  band(a1, Math.PI);
  ctx.fill();
  band(0, a0);
  ctx.fill();
  // The two cut faces inside the gap.
  const face = (a: number, light: string) => {
    const p = at(a);
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x, p.y + c.h);
      ctx.lineTo(c.x, c.y + c.h);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = light;
    ctx.fill();
    holesOn(ctx, path, [[c.x + (p.x - c.x) * 0.4, c.y + 14, 4], [c.x + (p.x - c.x) * 0.7, c.y + 26, 3.5], [c.x + (p.x - c.x) * 0.25, c.y + 30, 2.5]], 'rgba(205, 150, 40, 0.75)');
    ctx.strokeStyle = '#D49A2A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y + c.h);
    ctx.stroke();
  };
  face(a0, '#F4CC62');
  face(a1, inside);
  // The top, without the wedge.
  const top = () => {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, a1, a0 + TAU);
    ctx.closePath();
  };
  const topFill = ctx.createLinearGradient(0, c.y - c.ry, 0, c.y + c.ry);
  topFill.addColorStop(0, '#FFE69A');
  topFill.addColorStop(1, '#F6C850');
  top();
  ctx.fillStyle = topFill;
  ctx.fill();
  holesOn(ctx, top, [[c.x - 40, c.y - 6, 6], [c.x - 10, c.y - 16, 4], [c.x + 22, c.y - 12, 5], [c.x - 52, c.y + 10, 3.5], [c.x - 20, c.y + 14, 5]], 'rgba(214, 160, 50, 0.7)');
  ctx.strokeStyle = '#D39124';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, a1, a0 + TAU);
  ctx.stroke();
  // A creamy highlight.
  ctx.strokeStyle = 'rgba(255, 252, 230, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - 2, c.rx - 10, c.ry - 6, 0, Math.PI * 1.1, Math.PI * 1.5);
  ctx.stroke();

  // The wedge, set apart towards the front.
  const mid = (a0 + a1) / 2;
  const [dx, dy] = [Math.cos(mid) * 46 + 18, Math.sin(mid) * 22 + 10];
  ctx.fillStyle = 'rgba(90, 50, 20, 0.25)';
  ctx.beginPath();
  ctx.moveTo(c.x + dx + 4, c.y + dy + c.h + 4);
  ctx.lineTo(at(a0).x + dx + 4, at(a0).y + dy + c.h + 4);
  ctx.lineTo(at(a1).x + dx + 4, at(a1).y + dy + c.h + 4);
  ctx.fill();
  ctx.fillStyle = rind;
  band(a0, a1, dx, dy);
  ctx.fill();
  const slice = () => {
    ctx.beginPath();
    ctx.moveTo(c.x + dx, c.y + dy);
    ctx.lineTo(c.x + dx, c.y + dy + c.h);
    ctx.lineTo(at(a1).x + dx, at(a1).y + dy + c.h);
    ctx.lineTo(at(a1).x + dx, at(a1).y + dy);
    ctx.closePath();
  };
  slice();
  ctx.fillStyle = inside;
  ctx.fill();
  holesOn(ctx, slice, [[c.x + dx + (at(a1).x - c.x) * 0.45, c.y + dy + 16, 4.5], [c.x + dx + (at(a1).x - c.x) * 0.7, c.y + dy + 28, 3]], 'rgba(205, 150, 40, 0.75)');
  ctx.beginPath();
  ctx.moveTo(c.x + dx, c.y + dy);
  ctx.ellipse(c.x + dx, c.y + dy, c.rx, c.ry, 0, a0, a1);
  ctx.closePath();
  ctx.fillStyle = topFill;
  ctx.fill();
  ctx.strokeStyle = '#D39124';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(c.x + dx, c.y + dy, c.rx, c.ry, 0, a0, a1);
  ctx.stroke();

  leaf(ctx, 58, 196, -0.4, 16);
  leaf(ctx, 64, 200, 0.5, 13);
  leaf(ctx, 236, 210, 2.6, 15);
  leaf(ctx, 244, 204, -2.2, 12);
  for (let k = 0; k < 6; k++) sparkle(ctx, 70 + scatter(k, 20) * 180, 90 + scatter(k, 21) * 70, 7 * Math.max(0, Math.sin(t / 300 + k * 1.3)), '#FFFFFF');
}

/** A block of butter, a curl in front and a knife resting on the board. */
function drawButter(ctx: Ctx, t: number) {
  const b = { x: 92, y: 118, w: 120, h: 44, d: 34 };
  ctx.fillStyle = 'rgba(90, 50, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(b.x + b.w / 2 + 14, b.y + b.h + b.d + 2, 84, 16, 0, 0, TAU);
  ctx.fill();
  // Top, front and side of the block.
  ctx.fillStyle = '#FFE58A';
  ctx.beginPath();
  ctx.moveTo(b.x, b.y + b.d);
  ctx.lineTo(b.x + 26, b.y);
  ctx.lineTo(b.x + b.w + 26, b.y);
  ctx.lineTo(b.x + b.w, b.y + b.d);
  ctx.closePath();
  ctx.fill();
  const front = ctx.createLinearGradient(0, b.y + b.d, 0, b.y + b.d + b.h);
  front.addColorStop(0, '#F9D25A');
  front.addColorStop(1, '#E9B937');
  ctx.fillStyle = front;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y + b.d, b.w, b.h, [0, 0, 6, 6]);
  ctx.fill();
  ctx.fillStyle = '#D9A52C';
  ctx.beginPath();
  ctx.moveTo(b.x + b.w, b.y + b.d);
  ctx.lineTo(b.x + b.w + 26, b.y);
  ctx.lineTo(b.x + b.w + 26, b.y + b.h);
  ctx.lineTo(b.x + b.w, b.y + b.d + b.h);
  ctx.closePath();
  ctx.fill();
  // A slice taken off the top, and the gloss.
  ctx.fillStyle = 'rgba(255, 250, 220, 0.85)';
  ctx.beginPath();
  ctx.ellipse(b.x + 56, b.y + 16, 30, 7, -0.05, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x + 8, b.y + b.d + 8);
  ctx.lineTo(b.x + 8, b.y + b.d + b.h - 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(b.x + 34, b.y + 6);
  ctx.lineTo(b.x + b.w + 10, b.y + 6);
  ctx.stroke();
  // A curl.
  const curl = { x: 218, y: 196 };
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = k % 2 ? '#F2C548' : '#FFE38A';
    ctx.lineWidth = 7 - k;
    ctx.beginPath();
    ctx.ellipse(curl.x, curl.y, 22 - k * 5, 11 - k * 2.4, -0.15, Math.PI * 0.1, Math.PI * 1.85);
    ctx.stroke();
  }
  // The knife, with a smear of butter.
  ctx.save();
  ctx.translate(70, 214);
  ctx.rotate(-0.18);
  const blade = ctx.createLinearGradient(0, -8, 0, 8);
  blade.addColorStop(0, '#FAFBFC');
  blade.addColorStop(1, '#A7B0B9');
  ctx.fillStyle = blade;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(40, -12, 78, -6);
  ctx.lineTo(78, 4);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F7D25B';
  ctx.beginPath();
  ctx.ellipse(28, -2, 14, 3.5, -0.08, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7A4E2C';
  ctx.beginPath();
  ctx.roundRect(78, -7, 44, 12, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 180, 0.4)';
  ctx.fillRect(82, -5, 36, 2);
  ctx.restore();
  for (let k = 0; k < 8; k++) sparkle(ctx, 80 + scatter(k, 22) * 170, 80 + scatter(k, 23) * 90, 8 * Math.max(0, Math.sin(t / 280 + k * 1.1)), k % 2 ? '#FFF3B0' : '#FFFFFF');
}

export function drawDairyResult(ctx: Ctx, made: RanchCraftId, t: number) {
  drawBoard(ctx);
  if (made === 'golden_butter') drawButter(ctx, t);
  else drawCheese(ctx, t);
}
