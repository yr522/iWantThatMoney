import * as THREE from 'three';

/**
 * The magic circle of 빛의 성역. It is the same left and right, up and down, so only a quarter of it is drawn, once, into a
 * small picture; the floor shader folds itself over that (`abs(p)`) and reads it once per pixel, however fine the lines.
 * Distances are in radii of the skill: the outer ring lies at `RING`, the points reach past it to `SEAL_REACH`.
 * Red: lines and bright fills. Green: panes, filled faintly. Blue: the glow around the lines.
 */

export const SEAL_REACH = 1.2;
const SIZE = 512;
const RING = 0.96;
const INNER_RING = 0.868;
const GLOW_PX = 7;

type Point = readonly [number, number];
type Place = (x: number, y: number) => Point;
const TAU = Math.PI * 2;
const along: Place = (x, y) => [x, y];
/** the same on the other axis */
const across: Place = (x, y) => [y, x];
const polar = (r: number, degrees: number): Point => [r * Math.cos((degrees * Math.PI) / 180), r * Math.sin((degrees * Math.PI) / 180)];

function bezier(a: Point, b: Point, c: Point, d: Point) {
  return (t: number): Point => {
    const s = 1 - t;
    const at = (i: 0 | 1) => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i];
    return [at(0), at(1)];
  };
}

/** A stroke as of a pen: `wide(t)` is half its width along the way. */
function stroke(g: CanvasRenderingContext2D, place: Place, way: (t: number) => Point, wide: (t: number) => number, steps = 40) {
  const left: Point[] = [], right: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = way(t);
    const [x0, y0] = way(Math.max(0, t - 0.01)), [x1, y1] = way(Math.min(1, t + 0.01));
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = (-(y1 - y0) / len) * wide(t), ny = ((x1 - x0) / len) * wide(t);
    left.push(place(x + nx, y + ny));
    right.push(place(x - nx, y - ny));
  }
  g.beginPath();
  for (const [x, y] of [...left, ...right.reverse()]) g.lineTo(x, y);
  g.fill();
}
/** thin at both ends */
const swell = (most: number, least = 0) => (t: number) => least + (most - least) * Math.sin(Math.PI * t);
/** from one width to another */
const taper = (from: number, to: number) => (t: number) => from + (to - from) * t;

/** Encloses an area between curves. */
function area(g: CanvasRenderingContext2D, place: Place, ways: Array<(t: number) => Point>) {
  g.beginPath();
  for (const way of ways) for (let i = 0; i <= 24; i++) g.lineTo(...place(...way(i / 24)));
  g.closePath();
  g.fill();
}
const straight = (a: Point, b: Point) => (t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const back = (way: (t: number) => Point) => (t: number) => way(1 - t);

function dot(g: CanvasRenderingContext2D, [x, y]: Point, r: number) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
/** a small star with four points */
function twinkle(g: CanvasRenderingContext2D, [x, y]: Point, r: number) {
  g.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = (i * TAU) / 8, far = i % 2 ? r * 0.2 : r;
    g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  g.fill();
}

/** One of the four points that break through the rings. */
const KITE = {
  low: bezier([0.63, 0], [0.74, 0.012], [0.85, 0.05], [0.915, 0.128]),
  high: bezier([0.915, 0.128], [0.96, 0.055], [1.06, 0.018], [1.185, 0]),
};

/** On the diagonals: `u` outward, `v` to the side. */
const onDiagonal = (u: number, v: number): Point => [(u + v) * Math.SQRT1_2, (u - v) * Math.SQRT1_2];
const MIDDLE = 0.6;
/** Half a diamond on the diagonal, its sides drawn in so that every tip is a thorn. `pull`: how far, 0 = straight. */
function diamond(from: number, wide: number, to: number, pull: number, middle = MIDDLE): Array<(t: number) => Point> {
  const side = (tip: number) => {
    const at = (k: number, v: number) => onDiagonal(middle + (tip - middle) * k, wide * v);
    const near = 1 / 3 - pull * 0.22, far = 2 / 3 - pull * 0.34;
    return bezier(at(1, 0), at(far, near), at(near, far), at(0, 1));
  };
  return [side(from), back(side(to))];
}
const DIAMOND = diamond(0.265, 0.33, 0.85, 1.15);
const INNER_DIAMOND = diamond(0.37, 0.215, 0.775, 1.15);
const STAR = diamond(0.43, 0.15, 0.745, 1.35, 0.59);
const LEAVES = [diamond(0.975, 0.036, 1.15, 0.5, 1.02), diamond(0.865, 0.024, 0.945, 0.5, 0.915)];

function drawPanes(g: CanvasRenderingContext2D) {
  for (const place of [along, across]) {
    g.globalAlpha = 0.45;
    area(g, place, DIAMOND);
    g.globalAlpha = 0.85;
    area(g, place, INNER_DIAMOND);
    area(g, place, [KITE.low, KITE.high, straight([1.185, 0], [0.63, 0])]);
  }
  g.globalAlpha = 1;
}

function drawLines(g: CanvasRenderingContext2D) {
  // the rings first: the points and the leaves cut them open
  const ring = (r: number, half: number) => {
    g.lineWidth = half * 2;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  };
  ring(RING, 0.0085);
  ring(INNER_RING, 0.0045);
  ring(0.245, 0.003);
  g.globalCompositeOperation = 'destination-out';
  for (const place of [along, across]) area(g, place, [KITE.low, KITE.high, straight([1.185, 0], [0.63, 0])]);
  dot(g, polar(RING, 45), 0.034);
  g.globalCompositeOperation = 'source-over';

  for (const place of [along, across]) {
    // the star in the middle: long points on the axes, short ones between
    area(g, place, [
      straight([0, 0], [0.47, 0]),
      bezier([0.47, 0], [0.22, 0.006], [0.12, 0.022], polar(0.085, 24)),
      bezier(polar(0.085, 24), polar(0.1, 34), polar(0.14, 42), polar(0.215, 45)),
    ]);
    stroke(g, place, straight([0.34, 0], [0.64, 0]), taper(0.004, 0.007));

    stroke(g, place, KITE.low, taper(0.006, 0.0115));
    stroke(g, place, KITE.high, taper(0.0115, 0.002));
    const inset = (way: (t: number) => Point) => (t: number): Point => {
      const [x, y] = way(t);
      return [0.915 + (x - 0.915) * 0.66, y * 0.66];
    };
    stroke(g, place, inset(KITE.low), () => 0.0028);
    stroke(g, place, inset(KITE.high), () => 0.0028);
    // and its bright heart
    area(g, place, [bezier([0.845, 0], [0.88, 0.012], [0.9, 0.03], [0.915, 0.052]), bezier([0.915, 0.052], [0.93, 0.03], [0.96, 0.012], [1.015, 0])]);

    // thorns that hold the point, sweeping over the rings
    stroke(g, place, bezier(polar(0.74, 17.5), polar(0.83, 10), polar(0.95, 7.5), polar(1.085, 14)), swell(0.0135));
    stroke(g, place, bezier(polar(0.93, 9.5), polar(0.9, 14), polar(0.91, 20), polar(0.935, 25)), taper(0.0095, 0));

    // the great diamond, one inside the other, and a star in its heart
    for (const side of DIAMOND) stroke(g, place, side, swell(0.0125, 0.0015));
    for (const side of INNER_DIAMOND) stroke(g, place, side, swell(0.0045, 0.0015));
    area(g, place, STAR);
    // blades on both sides of it
    stroke(g, place, straight(polar(0.25, 21), polar(0.6, 14.5)), (t) => 0.014 * Math.min(t / 0.62, (1 - t) / 0.38));
    stroke(g, place, straight(polar(0.69, 15.5), polar(0.845, 30)), (t) => 0.011 * Math.min(t / 0.5, (1 - t) / 0.5));

    // a blade through the ring on each diagonal
    for (const leaf of LEAVES) for (const side of leaf) stroke(g, place, side, () => 0.006);

    dot(g, place(...polar(0.914, 30)), 0.0085);
    dot(g, place(...polar(0.914, 34.5)), 0.006);
    dot(g, place(...polar(0.914, 38)), 0.004);
    twinkle(g, place(...polar(1.065, 27)), 0.034);
    dot(g, place(...polar(1.03, 34)), 0.005);
  }
}

/** Two passes of a running mean each way; past the axes the picture goes on as its own mirror image. */
function blurred(from: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  let a = from, b = new Float32Array(from.length);
  const pass = (step: number, line: number) => {
    for (let l = 0; l < SIZE; l++) {
      const at = (i: number) => (i >= SIZE ? 0 : a[l * line + (i < 0 ? -1 - i : i) * step]);
      let sum = 0;
      for (let i = -GLOW_PX; i <= GLOW_PX; i++) sum += at(i);
      for (let i = 0; i < SIZE; i++) {
        b[l * line + i * step] = sum / (GLOW_PX * 2 + 1);
        sum += at(i + GLOW_PX + 1) - at(i - GLOW_PX);
      }
    }
    [a, b] = [b, a === from ? new Float32Array(from.length) : a];
  };
  for (let i = 0; i < 2; i++) {
    pass(1, SIZE);
    pass(SIZE, 1);
  }
  return a;
}

let seal: THREE.DataTexture | null = null;

/** A quarter of the circle, drawn the first time it is asked for and kept. */
export function holySeal(): THREE.DataTexture {
  if (seal) return seal;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const read = (draw: (g: CanvasRenderingContext2D) => void) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, SIZE, SIZE);
    g.setTransform(SIZE / SEAL_REACH, 0, 0, SIZE / SEAL_REACH, 0, 0);
    g.fillStyle = g.strokeStyle = '#fff';
    draw(g);
    const { data } = g.getImageData(0, 0, SIZE, SIZE);
    return Float32Array.from({ length: SIZE * SIZE }, (_, i) => data[i * 4 + 3]);
  };
  const lines = read(drawLines), panes = read(drawPanes), glow = blurred(lines);
  const out = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < lines.length; i++) out.set([lines[i], panes[i], Math.min(255, glow[i] * 1.6), 255], i * 4);
  seal = new THREE.DataTexture(out, SIZE, SIZE);
  seal.magFilter = THREE.LinearFilter;
  seal.minFilter = THREE.LinearMipmapLinearFilter;
  seal.generateMipmaps = true;
  seal.anisotropy = 4;
  seal.needsUpdate = true;
  return seal;
}
