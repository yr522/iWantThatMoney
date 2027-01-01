import * as THREE from 'three';

/**
 * The silhouettes of 궁수 C: a bow whose limbs end in wings, and a slender arrow with a needle's eye for a head and feathers for
 * a tail. Both are the same on both sides of the flight, so only one half is drawn, once, and the shader mirrors it (`abs(y)`).
 * Red: the silhouette, parted by hairlines. Green: the same, softened a little, which tells the rim from the inside. Blue: the glow.
 * The flight goes along +X. The bow's grip is at 0; the arrow's tip is at 0 and its nock at `ARROW_NOCK`.
 */

interface Sheet {
  left: number;
  right: number;
  /** how far the drawing goes past the middle line, so that the softening sees both halves */
  under: number;
  top: number;
  /** pixels to one unit */
  fine: number;
}

export const BOW_SHEET: Sheet = { left: -1.1, right: 0.46, under: 0.1, top: 1.14, fine: 440 };
export const ARROW_SHEET: Sheet = { left: -1.16, right: 0.1, under: 0.06, top: 0.3, fine: 800 };
/** where the string is tied, on the upper limb */
export const STRING_TIE = { x: -0.25, y: 0.6 };
export const ARROW_NOCK = -0.9;

type Pen = CanvasRenderingContext2D;

/** Cuts a hairline round what is about to be drawn, so that it stands clear of what lies under it. */
function laid(g: Pen, path: () => void, hair: number) {
  path();
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = hair * 2;
  g.stroke();
  g.globalCompositeOperation = 'source-over';
  g.fill();
}

/** A feather from its root, `degrees` from the flight, bent a little toward its tip. */
function feather(g: Pen, x: number, y: number, degrees: number, long: number, wide: number, bend: number, hair: number) {
  g.save();
  g.translate(x, y);
  g.rotate((degrees * Math.PI) / 180);
  laid(
    g,
    () => {
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(long * 0.18, wide * 0.95, long * 0.66, wide * 0.9 + bend * 0.4, long, bend);
      g.bezierCurveTo(long * 0.78, bend * 0.5 - wide * 0.34, long * 0.34, -wide * 0.72, 0, 0);
      g.closePath();
    },
    hair,
  );
  // the quill
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = hair * 0.8;
  g.beginPath();
  g.moveTo(long * 0.12, 0);
  g.quadraticCurveTo(long * 0.5, bend * 0.16, long * 0.84, bend * 0.72);
  g.stroke();
  g.restore();
}

function hole(g: Pen, path: () => void) {
  g.globalCompositeOperation = 'destination-out';
  path();
  g.fill();
  g.globalCompositeOperation = 'source-over';
}
const oval = (g: Pen, x: number, y: number, rx: number, ry: number, turn = 0) => () => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
};

function drawBow(g: Pen) {
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  // long feathers sweep back, each one before it shorter and more upright
  const LONG = 9;
  for (let i = 0; i < LONG; i++) {
    const t = i / (LONG - 1);
    feather(g, mix(-0.17, 0.13, t), mix(0.56, 0.4, t), mix(150, 78, t ** 0.9), mix(0.86, 0.3, t ** 0.85), mix(0.125, 0.07, t), mix(0.08, 0.02, t), 0.006);
  }
  // the coverts over their roots
  const SHORT = 7;
  for (let i = 0; i < SHORT; i++) {
    const t = i / (SHORT - 1);
    feather(g, mix(-0.15, 0.14, t), mix(0.52, 0.36, t), mix(146, 84, t), mix(0.4, 0.17, t), mix(0.08, 0.05, t), 0.02, 0.0055);
  }
  // the limb: out of the grip, forward to the joint, then back in a blade to where the string is tied
  laid(
    g,
    () => {
      g.beginPath();
      g.moveTo(0.028, -0.01);
      g.bezierCurveTo(0.03, 0.09, 0.075, 0.13, 0.15, 0.19);
      g.bezierCurveTo(0.235, 0.26, 0.235, 0.37, 0.14, 0.43);
      g.bezierCurveTo(0.04, 0.49, -0.1, 0.5, STRING_TIE.x - 0.02, STRING_TIE.y + 0.02);
      g.bezierCurveTo(-0.13, 0.43, -0.02, 0.41, 0.05, 0.35);
      g.bezierCurveTo(0.12, 0.29, 0.085, 0.24, 0.03, 0.18);
      g.bezierCurveTo(-0.03, 0.12, -0.036, 0.06, -0.03, -0.01);
      g.closePath();
    },
    0.01,
  );
  // a thorn inward, and a curl forward
  laid(
    g,
    () => {
      g.beginPath();
      g.moveTo(0.05, 0.25);
      g.quadraticCurveTo(-0.03, 0.27, -0.1, 0.22);
      g.quadraticCurveTo(-0.05, 0.32, 0.05, 0.34);
      g.closePath();
    },
    0.006,
  );
  g.lineCap = 'round';
  g.lineWidth = 0.017;
  g.beginPath();
  g.moveTo(0.19, 0.3);
  g.bezierCurveTo(0.3, 0.3, 0.37, 0.38, 0.33, 0.45);
  g.bezierCurveTo(0.3, 0.5, 0.23, 0.47, 0.262, 0.425);
  g.stroke();
  g.lineCap = 'butt';
  // the stone in the joint
  hole(g, oval(g, 0.142, 0.315, 0.05, 0.072, -0.35));
  oval(g, 0.142, 0.315, 0.034, 0.055, -0.35)();
  g.fill();
  // openwork along the grip
  for (const [x, y, r] of [[0.012, 0.055, 0.012], [0.04, 0.125, 0.014], [0.09, 0.185, 0.013]] as const) hole(g, oval(g, x, y, r * 0.7, r * 1.5, -0.5));
}

function drawArrow(g: Pen) {
  feather(g, -0.8, 0.004, 140, 0.235, 0.034, -0.02, 0.0035);
  feather(g, -0.845, 0.004, 149, 0.245, 0.034, -0.02, 0.0035);
  feather(g, -0.885, 0.003, 160, 0.235, 0.032, -0.015, 0.0035);
  feather(g, -0.9, 0.001, 173, 0.215, 0.028, -0.01, 0.0035);
  g.fillRect(-0.9, -0.0085, 0.68, 0.017);
  // the needle's eye
  const drop = (from: number, to: number, wide: number) => () => {
    g.beginPath();
    g.moveTo(from, 0);
    g.bezierCurveTo(from + (to - from) * 0.35, wide * 0.6, from + (to - from) * 0.6, wide * 1.35, to, 0);
    g.bezierCurveTo(from + (to - from) * 0.6, -wide * 1.35, from + (to - from) * 0.35, -wide * 0.6, from, 0);
  };
  drop(0, -0.235, 0.05)();
  g.fill();
  hole(g, drop(-0.07, -0.2, 0.024));
  // a heart under the head, and one that holds the feathers
  const lobe = (x: number, size: number, way: number) => () => {
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + way * size * 0.5, size * 0.95, x - way * size * 0.6, size * 1.25, x - way * size * 1.9, 0);
    g.closePath();
  };
  laid(g, lobe(-0.222, 0.036, 1), 0.003);
  laid(g, lobe(-0.825, 0.046, -1), 0.003);
}

/** Two passes of a running mean each way. */
function softened(from: Float32Array, w: number, h: number, reach: number): Float32Array {
  let a = from;
  const pass = (lines: number, count: number, line: number, step: number) => {
    const b = new Float32Array(a.length);
    for (let l = 0; l < lines; l++) {
      const at = (i: number) => (i < 0 || i >= count ? 0 : a[l * line + i * step]);
      let sum = 0;
      for (let i = -reach; i <= reach; i++) sum += at(i);
      for (let i = 0; i < count; i++) {
        b[l * line + i * step] = sum / (reach * 2 + 1);
        sum += at(i + reach + 1) - at(i - reach);
      }
    }
    a = b;
  };
  for (let i = 0; i < 2; i++) {
    pass(h, w, w, 1);
    pass(w, h, 1, w);
  }
  return a;
}

function paint(sheet: Sheet, draw: (g: Pen) => void, rim: number, glow: number): THREE.DataTexture {
  const w = Math.round((sheet.right - sheet.left) * sheet.fine), h = Math.round((sheet.top + sheet.under) * sheet.fine);
  const half = document.createElement('canvas');
  half.width = w;
  half.height = h;
  const g = half.getContext('2d', { willReadFrequently: true })!;
  g.setTransform(sheet.fine, 0, 0, sheet.fine, -sheet.left * sheet.fine, sheet.under * sheet.fine);
  g.fillStyle = g.strokeStyle = '#fff';
  draw(g);
  const { data } = g.getImageData(0, 0, w, h);
  const middle = Math.round(sheet.under * sheet.fine);
  // below the middle line stands the mirror image of what is above it
  const solid = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const from = y < middle ? 2 * middle - 1 - y : y;
    for (let x = 0; x < w; x++) solid[y * w + x] = data[(from * w + x) * 4 + 3];
  }
  const soft = softened(solid, w, h, Math.round(rim * sheet.fine)), haze = softened(solid, w, h, Math.round(glow * sheet.fine));
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < solid.length; i++) out.set([solid[i], soft[i], Math.min(255, haze[i] * 1.5), 255], i * 4);
  const texture = new THREE.DataTexture(out, w, h);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

let bow: THREE.DataTexture | null = null;
let arrow: THREE.DataTexture | null = null;
/** Drawn the first time they are asked for, and kept. */
export const bowSilhouette = () => (bow ??= paint(BOW_SHEET, drawBow, 0.007, 0.05));
export const arrowSilhouette = () => (arrow ??= paint(ARROW_SHEET, drawArrow, 0.0042, 0.026));

/** GLSL: reads a sheet at a point in its own units, either side of the flight. */
export const readSheet = (name: string, sheet: Sheet) => /* glsl */ `
  vec3 ${name}(sampler2D art, vec2 p) {
    vec2 at = (vec2(p.x,abs(p.y))-vec2(${sheet.left.toFixed(3)},${(-sheet.under).toFixed(3)}))/vec2(${(sheet.right - sheet.left).toFixed(3)},${(sheet.top + sheet.under).toFixed(3)});
    return texture2D(art,at).rgb;
  }
`;
