/**
 * Draws the bag icons of materials, foods and letter paper as pixel art into assets/game-source/icons/items/<id>.png.
 * Run `npm run draw:item-icons`, then `npm run images -- icons/items`. The game shows them through
 * apps/client/src/components/ItemIcon.tsx. Cheese and butter are not here: they reuse dairy_cheese / dairy_butter
 * from scripts/draw-dairy-kitchen.mjs, whose ink and size these follow (28 × 28, lit from the upper left).
 * Keep every shape a few large, smooth parts: no speckles or clusters of small bumps.
 */
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Sprite } from './pixel-sprite.mjs';

const sharp = createRequire(import.meta.url)('sharp');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/game-source/icons/items');
const SIZE = 28;
const INK = '#2b1a14';

// Ramps run dark → light.
const ROCK = ['#3d3330', '#54463f', '#6d5c52', '#887465', '#a38f7d'];
const COPPER = ['#5b2413', '#8a3d1d', '#b85c2c', '#dc8746', '#f6b878', '#ffe2b4'];
const IRON = ['#1f2530', '#323b4a', '#4a5668', '#6a7889', '#93a1b1', '#c8d3de'];
const SALT = ['#7f90a2', '#a8b8c6', '#cdd8e1', '#e7eef3', '#f8fbfd', '#ffffff'];
const AMBER = ['#6e3208', '#9e5410', '#cf7f1c', '#efa83a', '#fbd06e', '#fff0b8'];
const VIOLET = ['#2e1446', '#4f1f6e', '#7a2e93', '#a944b0', '#d672c8', '#f6b3e6'];
const GOLD = ['#7a4a0c', '#b57a16', '#e2a92a', '#f7d35a', '#fff2a6'];
const PINE_BARK = ['#2c1810', '#43261a', '#5e3823', '#7a4c2f', '#96633d'];
const PINE_END = ['#a8723c', '#c9904f', '#e0ad6a', '#f0cb8e', '#fbe6be'];
const OAK_BARK = ['#1a0f0a', '#2a1a11', '#3c2618', '#503421', '#66442b'];
const OAK_END = ['#7a4c26', '#946034', '#b07a46', '#c99560', '#ddb07c'];
const NUT = ['#4f2810', '#76401a', '#9c5a26', '#c27a38', '#e09c56', '#f4c286'];
const CAP = ['#2e1a0c', '#452814', '#5e381e', '#7a4c2a', '#966339'];
const CAP_RING = ['#24140a', '#382010', '#4c2e18', '#623e22'];
const HEART = ['#4a140a', '#7a2410', '#b13e18', '#de6526', '#fb9a44', '#ffd27a'];
const WHEAT = ['#7a4f12', '#a8741e', '#d29e32', '#ecc457', '#fbe592', '#fff6cf'];
const CARROT = ['#7a2a08', '#b4470f', '#e06a1c', '#f6903a', '#ffbb6e'];
const LEAF = ['#1f4527', '#2f6633', '#478a3f', '#6cae50', '#9bcf6c'];
const MOON = ['#141a4a', '#1f2f7a', '#3049a8', '#4b72cf', '#7ea6ee', '#c6dcff'];
const ROSE = ['#4a0f2a', '#7a1a45', '#ad2d66', '#d64a8a', '#f17ab0', '#ffc0dc'];
const SILVER = ['#3a4656', '#5a6b80', '#8194a8', '#adbccb', '#d6e0ea', '#ffffff'];
const FIN_BLUE = ['#3b5266', '#58758e', '#7d9db5', '#a7c3d6'];
const CARP = ['#7a3608', '#b25a10', '#e08420', '#f6ab3a', '#ffd36e', '#fff0b0'];
const TROUT = ['#5e3c0e', '#8e6018', '#bf8c28', '#e2b846', '#f6da80', '#fff2c4'];
const BLUSH = ['#a8452a', '#d0663e', '#ec8a5c'];
const KOI_RED = ['#6a1008', '#a3200e', '#d63a1a', '#f2622e', '#ff9a66'];
const KOI_WHITE = ['#b8b0a6', '#d8d2ca', '#eeeae4', '#fbf9f6', '#ffffff'];
const FUR = ['#8a6a48', '#b08c66', '#cfae86', '#e6cda7', '#f6e6cc', '#fff8ec'];
const FUR_INK = '#6e5036';
const WOOL = ['#a09684', '#c2b9a9', '#dcd5c8', '#eeeae1', '#faf8f2', '#ffffff'];
const GLASS = ['#5d7d8f', '#86a8b9', '#b4d2df', '#dcedf3', '#f4fbfd'];
const MILK = ['#cfc8bc', '#e4ded4', '#f2eee8', '#fbfaf7', '#ffffff'];
const BLUE = ['#1d3a64', '#2a5590', '#3f77bb', '#68a0dc', '#9cc6f0'];
const CREAM = ['#b59f79', '#d8c6a0', '#ece0c2', '#f8f1de', '#fffdf4'];
const EGG = ['#a5774d', '#c99b6c', '#e2bd8f', '#f1d7b0', '#faead0', '#fff8ea'];
const SACK = ['#7c5f3e', '#9e7f58', '#bfa074', '#d8bd92', '#ead6b0'];
const TWINE = ['#6e4826', '#97683c', '#c29558', '#e0bd82'];
const SAPPHIRE = ['#0f2350', '#1c3a80', '#2b5bb5', '#4a86dc', '#86b8f2', '#d6ecff'];
const SHARD = ['#6e4208', '#a8680e', '#d9981e', '#f5c63c', '#ffe680', '#fffbe0'];
const BREAD = ['#6b300f', '#9a4a18', '#c86e26', '#e8953a', '#f7bd62', '#ffe0a0'];
const CRUMB = ['#e2bf7e', '#f2d9a4', '#fff0cc'];
const BROILED = ['#3c2008', '#6e4218', '#a8722e', '#d49c4a', '#ecc882', '#f8ecca'];
const CHAR = ['#33170b', '#47210f', '#5c2d14'];
const MILKY = ['#c9a869', '#e2c98f', '#f3e2b4', '#fcf3d6'];
const CERAMIC_GREEN = ['#5f8a72', '#86b096', '#b0d4bc', '#d6eedd', '#f2fbf5'];
const TEA = ['#5e5216', '#857628', '#ab9c3c', '#cbc060', '#e4dc8c'];
const CRIMSON = ['#4e0c08', '#7e1a10', '#ae321a', '#d65424', '#f28440'];
const WOOD = ['#4a2716', '#6b3a1e', '#8c5029', '#ad6b38', '#cf8d50', '#e6b076'];
const MEAT = ['#3e1c10', '#5e2e1a', '#7e4428', '#9e5e3a'];
const POTATO = ['#b8924e', '#d6b46c', '#ecd294', '#f8e8bc'];
const PAPER = ['#a88e66', '#cbb68e', '#e6d8b6', '#f5ecd6', '#fffaee'];
const WAX = ['#4e0a0a', '#7e1614', '#b2261e', '#de4a36', '#f7866a'];
const SPARK = '#fffbe6';
const STEAM = '#f4f0ea';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const inPoly = (pts, x, y) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
/** Parts that read as one surface: no dark line where they meet. */
const join = (s, ids) => {
  s.joined ??= [];
  for (const a of ids) for (const b of ids) if (a < b) s.joined.push([a, b]);
};
const poly = (s, ramp, pts, tone) => s.fill(ramp, 0, 0, SIZE, SIZE, (x, y) => (inPoly(pts, x + 0.5, y + 0.5) ? (typeof tone === 'function' ? tone(x + 0.5, y + 0.5) : tone) : null));

/** A rounded lump made of a few large circles [x, y, r], shaded as the circle each dot is deepest in. */
function blob(s, ramp, circles, o = {}) {
  return s.stamp(ramp, (x, y) => {
    let best = null;
    for (const [cx, cy, r] of circles) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d <= 1 && (!best || d < best.d)) best = { d, n: [(x - cx) / r, (y - cy) / r] };
    }
    return best && best.n;
  }, o);
}

/** A cut stone: a flat top face inside a ring of slanted ones, each lit by where it faces. */
function gem(s, ramp, outer, inner, { top = 0.82, light = 0.36, base = 0.42 } = {}) {
  const ids = [];
  const n = outer.length;
  for (let i = 0; i < n; i++) {
    const [a, b] = [outer[i], outer[(i + 1) % n]];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(ex, ey) || 1;
    // Outward normal of a clockwise outline (screen y down), lit from the upper left.
    const face = (ey / len) * -0.7071 + (-ex / len) * -0.7071;
    ids.push(poly(s, ramp, [a, b, inner[(i + 1) % n], inner[i]], clamp(base + face * light, 0.02, 0.97)));
  }
  ids.push(poly(s, ramp, inner, top));
  join(s, ids);
  return ids;
}

/** A tall pointed crystal seen from the side, `tilt` radians from upright, standing on (x, y). */
function prism(s, ramp, x, y, w, h, tip, tilt, { glow } = {}) {
  const [c, sn] = [Math.cos(tilt), Math.sin(tilt)];
  const at = ([u, v]) => [x + u * c - v * sn, y + u * sn + v * c];
  const hw = w / 2;
  const top = -h;
  const apex = [0, -h - tip];
  const faces = [
    [[[-hw, 0], [-hw / 3, 0.6], [-hw / 3, top + 0.6], [-hw, top]], 0.8],
    [[[-hw / 3, 0.6], [hw / 3, 0.6], [hw / 3, top + 0.6], [-hw / 3, top + 0.6]], 0.55],
    [[[hw / 3, 0.6], [hw, 0], [hw, top], [hw / 3, top + 0.6]], 0.26],
    [[[-hw, top], [-hw / 3, top + 0.6], apex], 0.95],
    [[[-hw / 3, top + 0.6], [hw / 3, top + 0.6], apex], 0.72],
    [[[hw / 3, top + 0.6], [hw, top], apex], 0.45],
  ];
  const ids = faces.map(([pts, t]) => poly(s, ramp, pts.map(at), (px, py) => {
    if (!glow) return t;
    // Brighter toward the tip.
    const [, v] = [(px - x) * c + (py - y) * sn, -(px - x) * sn + (py - y) * c];
    return clamp(t + (-v / (h + tip)) * glow - glow * 0.4);
  }));
  join(s, ids);
  return ids;
}

/** An isometric cube: light top, mid left, dark right. */
function cube(s, ramp, cx, cy, r) {
  const h = r * 0.55;
  const top = [[cx, cy - h], [cx + r, cy], [cx, cy + h], [cx - r, cy]];
  const ids = [
    poly(s, ramp, [[cx - r, cy], [cx, cy + h], [cx, cy + h + r], [cx - r, cy + r]], (x, y) => 0.62 - (y - cy) * 0.012),
    poly(s, ramp, [[cx, cy + h], [cx + r, cy], [cx + r, cy + r], [cx, cy + h + r]], 0.3),
    poly(s, ramp, top, 0.92),
  ];
  join(s, ids);
  return ids;
}

/** A small four-point twinkle: flat dots, so they don't get an outline. */
const twinkle = (s, x, y, color = SPARK, arm = 1) => {
  const pts = [[x, y]];
  for (let i = 1; i <= arm; i++) pts.push([x - i, y], [x + i, y], [x, y - i], [x, y + i]);
  s.dot(color, ...pts);
};

// ——— Mining ———

function copperOre() {
  const s = new Sprite(SIZE, SIZE);
  blob(s, ROCK, [[13, 16, 9], [19, 13.5, 6.5], [8.5, 19, 6], [19, 20, 5.5]]);
  // Copper bulges out of the rock in two large rounded veins.
  blob(s, COPPER, [[11, 12.5, 4.6], [14.5, 10.5, 3.4]]);
  blob(s, COPPER, [[18.5, 19, 3.6]]);
  s.dot('#fff3d6', [9, 10], [10, 10], [9, 11], [13, 8], [17, 17]);
  return s;
}

function ironOre() {
  const s = new Sprite(SIZE, SIZE);
  gem(s, IRON,
    [[3.5, 17], [7, 7.5], [14, 3.5], [21.5, 5.5], [25, 12.5], [23.5, 20.5], [16, 24.5], [7.5, 23.5]],
    [[8, 15.5], [10, 10], [14.5, 8], [19.5, 9.5], [21, 13.5], [19.5, 18], [14.5, 19.5], [10, 19]],
    { top: 0.62, light: 0.42, base: 0.38 });
  // Steel glints on the lit top.
  s.dot('#eef4fa', [12, 10], [13, 10], [12, 11], [20, 8]);
  return s;
}

function salt() {
  const s = new Sprite(SIZE, SIZE);
  cube(s, SALT, 16, 7.5, 7);
  cube(s, SALT, 8, 14, 5.5);
  cube(s, SALT, 18.5, 16, 5);
  s.dot('#ffffff', [16, 5], [8, 12]);
  twinkle(s, 4, 6, '#ffffff');
  return s;
}

function amberQuartz() {
  const s = new Sprite(SIZE, SIZE);
  prism(s, AMBER, 7.5, 24, 6, 9, 4, -0.42);
  prism(s, AMBER, 20.5, 24.5, 6, 8, 4, 0.45);
  prism(s, AMBER, 14, 25, 8, 13, 6, 0.02);
  s.dot('#fff8dc', [12, 9], [12, 10], [12, 11]);
  return s;
}

function sunCrystal() {
  const s = new Sprite(SIZE, SIZE);
  prism(s, VIOLET, 7.5, 24.5, 5, 7, 3.5, -0.5, { glow: 0.3 });
  prism(s, VIOLET, 20.5, 24.5, 5, 7, 3.5, 0.5, { glow: 0.3 });
  const main = prism(s, VIOLET, 14, 25.5, 8, 14, 7, 0, { glow: 0.45 });
  // The tip has gathered sunlight: gold over the upper third.
  for (const id of main) s.patch(id, GOLD, (x, y) => y < 9.5 - Math.abs(x - 14) * 0.2);
  twinkle(s, 21, 4, '#fff2a6', 2);
  twinkle(s, 5, 9, '#ffd6f2');
  return s;
}

// ——— Logging ———

/** A log lying across, the bark toward the left and the cut end facing the viewer on the right. */
function log(bark, end, { cy, ry, x0, x1, rings, pith }) {
  const s = new Sprite(SIZE, SIZE);
  const rx = ry * 0.52;
  s.stamp(bark, (x, y) => {
    const v = (y - cy) / ry;
    if (Math.abs(v) > 1) return null;
    const left = x0 - Math.sqrt(1 - v * v) * rx;
    if (x < left || x > x1) return null;
    return [x < x0 ? (x - x0) / rx : 0, v];
  });
  // Grooves of bark along the log: long and few.
  s.fill(bark, x0 - rx, cy - ry, x1 - x0 + rx, ry * 2, (x, y) => {
    const v = (y + 0.5 - cy) / ry;
    if (Math.abs(v) > 0.86 || x + 0.5 > x1 - 1) return null;
    const groove = [[-0.5, 0.3], [0, 0.65], [0.5, 0.45]].some(([g, gap]) => Math.abs(v - g) < 0.07 && Math.abs((x + 0.5 - x0) / (x1 - x0) - gap) > 0.12);
    return groove ? 0.04 : null;
  });
  // The cut end, a bark rim and the rings inside.
  s.oval(bark, x1, cy, rx, ry, { shade: 0.1 });
  s.fill(end, x1 - rx, cy - ry, rx * 2 + 1, ry * 2 + 1, (x, y) => {
    const [u, v] = [(x + 0.5 - x1) / (rx - 1), (y + 0.5 - cy) / (ry - 1.2)];
    const d = Math.hypot(u, v);
    if (d > 1) return null;
    const band = Math.floor(d * rings) % 2;
    return d < pith ? 0.12 : 0.88 - band * 0.28 - d * 0.18 + (u + v < -0.6 ? 0.08 : 0);
  });
  return s;
}

function amberSap() {
  const s = new Sprite(SIZE, SIZE);
  const [cx, cy, r, tip] = [14, 17.5, 7.5, 3];
  const drop = s.stamp(AMBER, (x, y) => {
    let hw;
    if (y >= cy) hw = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2));
    else if (y >= tip) hw = r * Math.pow((y - tip) / (cy - tip), 1.25);
    else return null;
    if (Math.abs(x - cx) > hw || hw <= 0) return null;
    return [((x - cx) / hw) * 0.9, clamp((y - cy + 2) / (r + 2), -0.75, 1)];
  });
  // Light passing through, seen low on the far side, and a crisp shine on the near one.
  join(s, [drop, s.fill(AMBER, cx - r, cy - 2, r * 2, r + 2, (x, y) => (Math.hypot(x + 0.5 - 16, y + 0.5 - 20.5) < 3 ? 0.83 : null))]);
  s.dot('#fffbe8', [10, 15], [10, 16], [10, 17], [11, 14], [12, 12]);
  return s;
}

function sunHeartwood() {
  const s = new Sprite(SIZE, SIZE);
  const [cx, cy, rx, ry, depth] = [14, 11, 11, 6.5, 8];
  // The side of a thick round, then its face.
  s.fill(OAK_BARK, cx - rx, cy, rx * 2 + 1, ry + depth + 1, (x, y) => {
    const u = (x + 0.5 - cx) / rx;
    if (Math.abs(u) > 1) return null;
    const lip = Math.sqrt(1 - u * u) * ry;
    if (y + 0.5 > cy + lip + depth) return null;
    const groove = Math.abs(((u + 1) * 5.5) % 2 - 1) < 0.18 && y + 0.5 > cy + lip + 1;
    return clamp(0.78 - (u + 1) * 0.34 - (groove ? 0.3 : 0));
  });
  s.fill(HEART, cx - rx, cy - ry, rx * 2 + 1, ry * 2 + 1, (x, y) => {
    const [u, v] = [(x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry];
    const d = Math.hypot(u, v);
    if (d > 1) return null;
    // A glowing core fading out through warm rings.
    return d > 0.9 ? 0.18 : d < 0.28 ? 0.99 : 0.82 - d * 0.55 + (Math.floor(d * 5) % 2 ? 0.12 : 0);
  });
  twinkle(s, cx, cy, '#fffbe0');
  twinkle(s, 24, 4, '#ffd27a');
  return s;
}

// ——— Farming ———

/** An ear of wheat: kernels in pairs along a stalk, tip at (x, y), leaning `turn` radians. */
function ear(s, x, y, turn, n, { ramp = WHEAT, stalk = 6, awns = true } = {}) {
  const [dx, dy] = [Math.sin(turn), Math.cos(turn)];
  s.limb(ramp, x + dx * 2, y + dy * 2, x + dx * (n * 2.2 + stalk), y + dy * (n * 2.2 + stalk), 0.6, 0.6, { shade: 0.15 });
  for (let i = 0; i < n; i++) {
    for (const side of [-1, 1]) {
      const along = 1.6 + i * 2.2;
      s.oval(ramp, x + dx * along + dy * side * 1.25, y + dy * along - dx * side * 1.25, 1.35, 2.2, { turn: -turn + side * 0.45 });
    }
  }
  s.oval(ramp, x + dx * 0.4, y + dy * 0.4, 1.2, 1.9, { turn: -turn });
  if (awns) s.dot('#f6dc8e', [x - dx * 2, y - dy * 2], [x - dx * 3, y - dy * 3 - 1]);
}

function wheatGrain() {
  const s = new Sprite(SIZE, SIZE);
  // A small linen sack, open at the top and full of golden kernels, an ear tucked in.
  ear(s, 9.5, 1, 0.42, 4, { stalk: 6 });
  ear(s, 19, 1.5, -0.4, 4, { stalk: 6 });
  s.stamp(SACK, (x, y) => {
    const v = (y - 18.5) / 7.5;
    if (v < -1 || v > 1) return null;
    const hw = 9 * Math.sqrt(1 - (v > 0 ? v : v * 0.55) ** 2) + (v < 0 ? -v * 0.8 : 0);
    const u = (x - 14) / hw;
    return Math.abs(u) > 1 ? null : [u * 0.9, v * 0.8];
  });
  s.oval(SACK, 14, 11.5, 7.4, 2.8, { shade: -0.2 });
  s.oval(WHEAT, 14, 11.2, 6.4, 2.4, { shade: -0.16 });
  s.fill(TWINE, 7, 13.5, 14, 1.6, (x) => (x >= 7 && x <= 20 ? 0.8 - (x - 7) * 0.04 : null));
  return s;
}

function amberCarrot() {
  const s = new Sprite(SIZE, SIZE);
  for (const [x, y, t] of [[19, 4.5, 0.2], [23.5, 7.5, 1.1], [24, 3, 0.7]]) s.limb(LEAF, 18.5, 9.5, x, y, 1.3, 2.1);
  s.oval(LEAF, 22, 4.5, 2, 3.2, { turn: 0.7 });
  const body = s.limb(CARROT, 17.5, 10.5, 5, 23.5, 5, 1.1);
  // A few clean grooves across the root.
  s.patch(body, CARROT.slice(0, 3), (x, y) => {
    const t = ((x - 17.5) * -12.5 + (y - 10.5) * 13) / (12.5 ** 2 + 13 ** 2);
    const across = (x - 17.5) * 13 + (y - 10.5) * 12.5;
    return [0.28, 0.5, 0.7].some((g) => Math.abs(t - g) < 0.02) && across > -18;
  });
  return s;
}

function moonBerry() {
  const s = new Sprite(SIZE, SIZE);
  s.limb(LEAF, 14, 2.5, 14, 8, 0.7, 0.7, { shade: 0.2 });
  s.oval(LEAF, 19.5, 5, 5, 2.4, { turn: -0.4 });
  for (const [x, y, r] of [[9.5, 13.5, 5.2], [18.5, 13, 5.2], [14, 20.5, 5.6]]) {
    s.oval(MOON, x, y, r, r);
    // The moonlit crescent on each berry.
    s.dot('#e4efff', [x - r * 0.45, y - r * 0.5], [x - r * 0.6, y - r * 0.2], [x - r * 0.2, y - r * 0.62]);
  }
  twinkle(s, 4, 5, '#c6dcff');
  return s;
}

// ——— Fishing ———

/**
 * A fish facing left. `deep` is the body height, `len` its length; `tail` lifts the tail (radians).
 * The back is dark and the belly light; `paint(x, y)` may return a ramp for a dot of the body (stripes, patches).
 * `on` is a sprite to draw it onto (a dish), `belly` the lower fin.
 */
function fish(body, fin, { cx = 13, cy = 14, len = 9.5, deep = 6, tail = 0, tailLen = 6, finTall = 3, paint, eye = '#141414', belly = true, on } = {}) {
  const s = on ?? new Sprite(SIZE, SIZE);
  const tx = cx + len - 1;
  const [tc, ts] = [Math.cos(tail), Math.sin(tail)];
  // Tail, forked, behind the body.
  const tailPt = (u, v) => [tx + u * tc + v * ts, cy - u * ts + v * tc];
  poly(s, fin, [tailPt(-1, -1.5), tailPt(tailLen, -tailLen * 0.85), tailPt(tailLen - 2, 0), tailPt(tailLen, tailLen * 0.85), tailPt(-1, 1.5)], (x, y) => 0.75 - (y - cy) * 0.05);
  // Dorsal and lower fins.
  poly(s, fin, [[cx - 2, cy - deep + 0.8], [cx + 1, cy - deep - finTall], [cx + 5.5, cy - deep - finTall * 0.6], [cx + 6, cy - deep + 1.8]], 0.7);
  if (belly) poly(s, fin, [[cx + 1, cy + deep - 1.2], [cx + 3, cy + deep + 2.2], [cx + 5.5, cy + deep - 0.8]], 0.4);
  const shape = (x) => {
    const u = (x - cx) / len;
    if (u < -1 || u > 1) return 0;
    return deep * Math.sqrt(1 - u * u) * (u < 0 ? 1 : 1 - u * 0.35);
  };
  const id = s.fill(body, cx - len, cy - deep - 1, len * 2 + 1, deep * 2 + 2, (x, y) => {
    const [px, py] = [x + 0.5, y + 0.5];
    const h = shape(px);
    if (!h || Math.abs(py - cy) > h) return null;
    const v = (py - cy) / h;
    const u = (px - cx) / len;
    let t = 0.3 + (v + 1) * 0.32;
    if (v > -0.62 && v < -0.36 && u > -0.75 && u < 0.55) t += 0.22; // the shine along the back
    if (u < -0.42 && Math.abs(v) < 0.92 && Math.abs(u + 0.42) < 0.06) t -= 0.25; // gill line
    if (v > 0.8 || u > 0.85) t -= 0.18;
    return clamp(t, 0.02, 0.97);
  });
  if (paint) for (const [ramp, where] of paint(cx, cy, len, deep)) s.patch(id, ramp, where);
  s.fill(fin, cx - 1, cy + 0.5, 4, 3, (x, y) => (inPoly([[cx - 0.5, cy + 1], [cx + 3.5, cy + 1.5], [cx + 0.5, cy + 3.5]], x + 0.5, y + 0.5) ? 0.55 : null));
  s.dot(eye, [cx - len * 0.66, cy - deep * 0.25]);
  s.dot('#ffffff', [cx - len * 0.66 - 1, cy - deep * 0.25 - 1]);
  return s;
}

const silverCrucian = () => fish(SILVER, FIN_BLUE, { cx: 12.5, len: 8.5, deep: 7, tailLen: 5.5, finTall: 2.5 });
const goldenCarp = () => fish(CARP, ['#8a3c08', '#c0601a', '#e8892e', '#f8b25a'], {
  cx: 11.5, len: 8.5, deep: 7, tail: 0.38, tailLen: 6, finTall: 3,
});
const amberTrout = () => fish(TROUT, ['#6e4a12', '#a67828', '#d4a444', '#ecc874'], {
  cx: 12, cy: 14.5, len: 9.5, deep: 5, tailLen: 5, finTall: 2.2,
  paint: (cx, cy, len) => [[BLUSH, (x, y) => Math.abs(y - (cy + 0.6)) < 1 && x > cx - len * 0.5]],
});
const sunKoi = () => fish(KOI_WHITE, ['#c43a1e', '#ec6a3e', '#ff9e72', '#ffd0b8'], {
  cx: 11.5, len: 8.5, deep: 6, tail: -0.15, tailLen: 6, finTall: 3.5,
  paint: (cx, cy) => [
    [KOI_RED, (x, y) => Math.hypot((x - (cx - 4.5)) / 3.4, (y - (cy - 2.5)) / 3.4) < 1],
    [KOI_RED, (x, y) => Math.hypot((x - (cx + 3.5)) / 4.2, (y - (cy - 3)) / 3) < 1],
  ],
});

// ——— Ranching ———

function rabbitFur() {
  const s = new Sprite(SIZE, SIZE);
  // One soft puff, its edge gently waved (one smooth surface, no lumps), with a few long strands.
  const [cx, cy] = [13.5, 15.5];
  s.stamp(FUR, (x, y) => {
    const a = Math.atan2(y - cy, x - cx);
    const r = 9.2 * (1 + 0.045 * Math.sin(a * 6 + 0.5));
    const [u, v] = [(x - cx) / r, (y - cy) / (r * 0.9)];
    return u * u + v * v > 1 ? null : [u, v];
  });
  for (const [x0, y0, x1, y1] of [[8, 13, 13, 10], [12.5, 19, 18.5, 16.5], [15.5, 10, 19.5, 9]]) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n - Math.sin((i / n) * Math.PI)]);
    s.dot(FUR[5], ...pts);
  }
  s.ink = FUR_INK; // a softer line, so the edge reads as fluff
  return s;
}

function sheepWool() {
  const s = new Sprite(SIZE, SIZE);
  blob(s, WOOL, [[14, 15, 7.5], [7, 16.5, 5], [21, 16.5, 5], [10, 10.5, 4.5], [18, 10.5, 4.5]]);
  // Tied round the middle with a twine band.
  const band = s.fill(TWINE, 0, 0, SIZE, SIZE, (x, y) => {
    const [px, py] = [x + 0.5, y + 0.5];
    return Math.abs(px - 14 - (py - 15) * 0.25) < 1.2 && py > 7 && py < 22.6 ? 0.85 - (py - 7) * 0.035 : null;
  });
  s.patch(band, TWINE, (x, y) => y < 6 || y > 23);
  s.fill(WOOL, 0, 21, SIZE, 3, (x, y) => (y === 22 && Math.abs(x + 0.5 - 14) < 3 ? 0.4 : null));
  return s;
}

function freshMilk() {
  const s = new Sprite(SIZE, SIZE);
  const half = (y) => (y < 7 ? 3.2 : y < 11 ? 3.2 + (y - 7) * 1.15 : 7.8);
  const bottle = (x, y) => y >= 5 && y <= 25.5 && Math.abs(x - 14) <= half(y);
  s.fill(GLASS, 0, 0, SIZE, SIZE, (x, y) => {
    const [px, py] = [x + 0.5, y + 0.5];
    if (!bottle(px, py)) return null;
    const u = (px - 14) / half(py);
    return clamp(0.62 - u * 0.4 - (py > 24.5 ? 0.3 : 0));
  });
  // The milk, a little below the shoulder, inside the glass.
  s.fill(MILK, 0, 0, SIZE, SIZE, (x, y) => {
    const [px, py] = [x + 0.5, y + 0.5];
    if (py < 11 || py > 24.5 || Math.abs(px - 14) > half(py) - 1.2) return null;
    const u = (px - 14) / (half(py) - 1.2);
    return clamp(0.78 - u * 0.36 - (py > 23.5 ? 0.2 : 0) + (py < 12 ? 0.15 : 0));
  });
  s.fill(GLASS, 7, 12, 2, 10, (x, y) => (x === 8 && y >= 12 && y <= 21 ? 0.98 : null));
  // Paper cap tied with blue string.
  s.fill(CREAM, 9, 1, 10, 5, (x, y) => (Math.abs(x + 0.5 - 14) <= 4.4 - (y < 2 ? 1 : 0) ? 0.9 - (x - 9) * 0.05 : null));
  s.fill(BLUE, 9, 5, 10, 2, (x) => 0.75 - (x - 9) * 0.05);
  s.fill(BLUE, 17, 6, 3, 4, (x, y) => ((x === 18 && y < 9) || (x === 19 && y === 9) ? 0.5 : null));
  return s;
}

function freshEgg() {
  const s = new Sprite(SIZE, SIZE);
  const [cx, cy, rx] = [14, 15, 8];
  const shell = s.stamp(EGG, (x, y) => {
    const ry = y < cy ? 10.5 : 8.5;
    const [u, v] = [(x - cx) / rx, (y - cy) / ry];
    const w = y < cy ? 1 - Math.max(0, -v) * 0.18 : 1;
    if ((u / w) ** 2 + v * v > 1) return null;
    return [u / w, v];
  });
  join(s, [shell, s.fill(EGG, 8, 7, 5, 6, (x, y) => (Math.hypot((x + 0.5 - 10.5) / 1.6, (y + 0.5 - 10) / 2.4) < 1 ? 0.99 : null))]);
  return s;
}

function acorn() {
  const s = new Sprite(SIZE, SIZE);
  // The nut: round at the shoulder, narrowing to a small point at the bottom.
  const [cx, cy, rx] = [14, 17, 6.6];
  s.stamp(NUT, (x, y) => {
    const ry = y < cy ? 6 : 8.6;
    const [u, v] = [(x - cx) / rx, (y - cy) / ry];
    const w = v > 0 ? 1 - v * v * 0.55 : 1;
    if ((u / w) ** 2 + v * v > 1) return null;
    return [u / w, v];
  });
  s.dot(NUT[5], [10.5, 15.5], [10.5, 16.5], [11.5, 14.5]);
  // The cap: a low dome over the shoulder, lapping a little past the nut, with two smooth rings of scales.
  const [kx, ky, krx] = [14, 12.5, 8.4];
  const cap = s.stamp(CAP, (x, y) => {
    const kry = y < ky ? 5.6 : 2.2;
    const [u, v] = [(x - kx) / krx, (y - ky) / kry];
    if (u * u + v * v > 1) return null;
    return [u, v * 0.8];
  });
  s.patch(cap, CAP_RING, (x, y) => {
    if (y > ky + 0.6) return false;
    const d = Math.hypot((x - kx) / krx, (y - ky) / 5.6);
    return [0.42, 0.74].some((g) => Math.abs(d - g) < 0.07);
  });
  // A short stem leaning right.
  s.limb(WOOD, 14, 7.5, 16, 3.5, 0.9, 0.7, { shade: 0.1 });
  return s;
}

// ——— General ———

function herbs() {
  const s = new Sprite(SIZE, SIZE);
  for (const [x, y] of [[9, 5], [14, 3], [19.5, 6]]) s.limb(LEAF, 14, 24, x, y, 0.8, 0.6, { shade: 0.25 });
  const leaves = [
    [8.5, 7.5, 2.6, 4, -0.7], [12, 11, 2.4, 3.8, -0.35], [14, 5, 2.6, 4, 0.05], [17, 11, 2.4, 3.8, 0.45],
    [20, 8, 2.6, 4, 0.75], [10.5, 15.5, 2.2, 3.4, -0.9], [17.5, 15.5, 2.2, 3.4, 0.9],
  ];
  for (const [x, y, rx, ry, t] of leaves) s.oval(LEAF, x, y, rx, ry, { turn: t });
  s.fill(TWINE, 11, 19, 6, 2.5, (x, y) => 0.85 - (x - 11) * 0.08 - (y - 19) * 0.2);
  s.limb(LEAF, 14, 21.5, 12.5, 25, 0.9, 0.9, { shade: 0.2 });
  s.limb(LEAF, 14.5, 21.5, 16, 25, 0.9, 0.9, { shade: 0.3 });
  return s;
}

function wheat() {
  const s = new Sprite(SIZE, SIZE);
  // A tied sheaf: three full ears fanning up out of a bundle of stalks.
  for (const [x0, x1] of [[10, 7], [12.5, 11], [15.5, 17], [18, 21]]) s.limb(WHEAT, x0, 17, x1, 25.5, 0.9, 0.9, { shade: 0.1 });
  ear(s, 6, 2.5, 0.38, 4, { stalk: 2 });
  ear(s, 21.5, 2.5, -0.38, 4, { stalk: 2 });
  ear(s, 14, 1, 0, 5, { stalk: 3 });
  s.fill(TWINE, 9, 17, 11, 2.5, (x, y) => 0.85 - (x - 9) * 0.05 - (y - 17) * 0.2);
  return s;
}

function berries() {
  const s = new Sprite(SIZE, SIZE);
  s.limb(WOOD, 20, 3, 15, 11, 0.8, 0.8);
  s.oval(LEAF, 9, 6.5, 5.5, 2.6, { turn: 0.45 });
  for (const [x, y, r] of [[19, 13.5, 4.6], [10.5, 15, 4.8], [15.5, 20.5, 5], [22, 20, 3.6]]) {
    s.oval(ROSE, x, y, r, r);
    s.dot('#ffe2ef', [x - r * 0.42, y - r * 0.45], [x - r * 0.42 + 1, y - r * 0.45]);
  }
  return s;
}

function stones() {
  const s = new Sprite(SIZE, SIZE);
  // A cut gem from the side: a wide crown over a deep point.
  gem(s, SAPPHIRE,
    [[4, 10], [9, 4.5], [19, 4.5], [24, 10], [14, 25]],
    [[8, 10], [11, 7], [17, 7], [20, 10], [14, 17]],
    { top: 0.8, light: 0.42, base: 0.45 });
  s.fill(SAPPHIRE, 0, 0, SIZE, SIZE, (x, y) => (y === 9 && x > 4 && x < 23 ? 0.98 : null));
  twinkle(s, 23.5, 3.5, '#d6ecff');
  twinkle(s, 4, 18, '#d6ecff');
  return s;
}

function shards() {
  const s = new Sprite(SIZE, SIZE);
  const [cx, cy] = [14, 14];
  const ids = [];
  // Four points; each is split down its spine into a lit half and a shaded half.
  for (const [dx, dy, len] of [[0, -1, 12], [1, 0, 11], [0, 1, 12], [-1, 0, 11]]) {
    const [px, py] = [-dy, dx];
    const tip = [cx + dx * len, cy + dy * len];
    const [a, b] = [[cx + px * 3.4 + dx * 1, cy + py * 3.4 + dy * 1], [cx - px * 3.4 + dx * 1, cy - py * 3.4 + dy * 1]];
    const litFirst = px + py < 0 ? 0.92 : 0.38;
    ids.push(poly(s, SHARD, [[cx, cy], a, tip], dx + dy < 0 ? (litFirst > 0.5 ? 0.92 : 0.6) : litFirst > 0.5 ? 0.62 : 0.26));
    ids.push(poly(s, SHARD, [[cx, cy], tip, b], dx + dy < 0 ? (litFirst > 0.5 ? 0.6 : 0.92) : litFirst > 0.5 ? 0.26 : 0.62));
  }
  join(s, ids);
  s.dot('#fffbe0', [cx, cy], [cx - 1, cy], [cx, cy - 1]);
  twinkle(s, 22.5, 5, '#fff2a6');
  return s;
}

// ——— Foods ———

function milkBread() {
  const s = new Sprite(SIZE, SIZE);
  const [cx, cy, rx, ry] = [14, 15, 12, 8.5];
  const turn = -0.12;
  const [c, sn] = [Math.cos(turn), Math.sin(turn)];
  const loaf = s.stamp(BREAD, (x, y) => {
    const [dx, dy] = [x - cx, y - cy];
    const [u, v] = [(dx * c + dy * sn) / rx, (-dx * sn + dy * c) / ry];
    const vv = v > 0 ? v * 1.35 : v; // a flatter bottom
    if (u * u + vv * vv > 1) return null;
    return [u * 0.9, vv];
  });
  // Three diagonal scores, opening into cream.
  s.patch(loaf, CRUMB, (x, y) => {
    const [dx, dy] = [x - cx, y - cy];
    const along = dx * 0.6 + dy * 0.8;
    const across = dx * 0.8 - dy * 0.6;
    return [-6, 0, 6].some((g) => Math.abs(across - g) < 1) && Math.abs(along) < 4.2 && y < cy + 4.5;
  });
  return s;
}

/** A bowl seen from the front and a little above, `fill` its contents. */
function bowl(s, ware, fill, { cx = 14, rim = 12, rx = 12, ry = 4.2, depth = 9 } = {}) {
  s.fill(ware, cx - rx, rim, rx * 2 + 1, depth + ry + 1, (x, y) => {
    const u = (x + 0.5 - cx) / rx;
    if (Math.abs(u) > 1) return null;
    const bottom = rim + Math.sqrt(1 - u * u) * (depth + 0.5);
    if (y + 0.5 > bottom || y + 0.5 < rim) return null;
    return clamp(0.82 - (u + 1) * 0.3 - ((y + 0.5 - rim) / depth) * 0.12);
  });
  s.fill(ware, cx - 3.5, rim + depth - 1, 7, 3, (x, y) => (y + 0.5 < rim + depth + 1.6 ? 0.3 : null));
  s.oval(ware, cx, rim, rx, ry, { shade: -0.3 });
  return s.fill(fill, cx - rx, rim - ry, rx * 2 + 1, ry * 2 + 1, (x, y) => {
    const [u, v] = [(x + 0.5 - cx) / (rx - 1.2), (y + 0.5 - rim) / (ry - 1)];
    return u * u + v * v > 1 ? null : clamp(0.66 - u * 0.12 - v * 0.2);
  });
}

function carrotStew() {
  const s = new Sprite(SIZE, SIZE);
  bowl(s, CREAM, MILKY, { rim: 12 });
  s.fill(BLUE, 0, 0, SIZE, SIZE, (x, y) => {
    const u = (x + 0.5 - 14) / 12;
    return Math.abs(u) < 0.96 && Math.abs(y + 0.5 - (17.5 + Math.sqrt(Math.max(0, 1 - u * u)) * 2.5)) < 0.8 ? 0.7 - u * 0.4 : null;
  });
  for (const [x, y] of [[8.5, 11.5], [18.5, 12.5]]) poly(s, CARROT, [[x - 2.8, y], [x, y - 2], [x + 2.8, y], [x, y + 2]], 0.75);
  s.oval(LEAF, 13.5, 10.5, 2.6, 1.4, { turn: -0.5 });
  s.oval(LEAF, 15.5, 10.8, 2.4, 1.3, { turn: 0.5 });
  s.dot(STEAM, [10, 5], [11, 4], [11, 3], [10, 2], [18, 6], [19, 5], [19, 4], [18, 3]);
  return s;
}

function croissant() {
  const s = new Sprite(SIZE, SIZE);
  // One smooth crescent around (14, 23), fattest at the top, with four soft folds between its rolls.
  const [cx, cy, R] = [14, 23, 9.2];
  const polar = (x, y) => [Math.atan2(x - cx, cy - y), Math.hypot(x - cx, y - cy)];
  const roll = s.stamp(BREAD, (x, y) => {
    const [a, rr] = polar(x, y);
    if (Math.abs(a) > 1.5) return null;
    const t = (rr - R) / (1.6 + 4.4 * Math.cos(a * 0.95) ** 1.4);
    if (Math.abs(t) > 1) return null;
    return [Math.sin(a) * t * 0.9, -Math.cos(a) * t * 0.9];
  });
  s.patch(roll, BREAD.slice(0, 3), (x, y) => {
    const [a, rr] = polar(x, y);
    return [-0.92, -0.4, 0.4, 0.92].some((g) => Math.abs(a - g) * rr < 0.55);
  });
  return s;
}

function herbTea() {
  const s = new Sprite(SIZE, SIZE);
  // Saucer, then cup and handle, then the tea.
  s.oval(CERAMIC_GREEN, 13.5, 23, 12, 3.4, { shade: 0.08 });
  s.stamp(CERAMIC_GREEN, (x, y) => {
    const d = Math.hypot((x - 21.5) / 3.6, (y - 15.5) / 3.6);
    return d <= 1 && d >= 0.45 ? [(x - 21.5) / 3.6, (y - 15.5) / 3.6] : null;
  });
  s.fill(CERAMIC_GREEN, 3, 11, 22, 12, (x, y) => {
    const u = (x + 0.5 - 13) / 9;
    const lip = 11.5;
    const bottom = lip + Math.sqrt(Math.max(0, 1 - u * u)) * 10.5;
    if (Math.abs(u) > 1 || y + 0.5 > bottom || y + 0.5 < lip) return null;
    return clamp(0.86 - (u + 1) * 0.3);
  });
  s.oval(CERAMIC_GREEN, 13, 11.5, 9, 2.8, { shade: -0.4 });
  s.oval(TEA, 13, 11.7, 7.6, 1.9, { shade: -0.05 });
  s.dot(STEAM, [10, 8], [9, 7], [9, 6], [10, 5], [11, 4], [11, 3], [15, 7], [16, 6], [16, 5], [15, 4]);
  return s;
}

function knightStew() {
  const s = new Sprite(SIZE, SIZE);
  bowl(s, WOOD, CRIMSON, { rim: 12.5, depth: 9.5 });
  // Two hoops of the wooden bowl.
  s.fill(DARK_RING, 0, 0, SIZE, SIZE, (x, y) => {
    const u = (x + 0.5 - 14) / 12;
    return Math.abs(u) < 0.93 && Math.abs(y + 0.5 - (17 + Math.sqrt(Math.max(0, 1 - u * u)) * 2.6)) < 0.7 ? 0.4 : null;
  });
  blob(s, MEAT, [[9, 12, 2.4]]);
  blob(s, POTATO, [[17.5, 11.6, 2.4]]);
  blob(s, MEAT, [[14, 14, 2]]);
  s.oval(LEAF, 12.5, 10.6, 2.3, 1.2, { turn: 0.4 });
  s.dot(STEAM, [11, 6], [12, 5], [12, 4], [11, 3], [17, 7], [18, 6], [18, 5], [17, 4]);
  return s;
}
const DARK_RING = ['#2c1810', '#3f2416', '#55321d', '#6e4326'];

function paper() {
  const s = new Sprite(SIZE, SIZE);
  // A letter folded in three, tilted a little; the folds are soft steps of shade.
  const turn = -0.16;
  const [c, sn] = [Math.cos(turn), Math.sin(turn)];
  const local = (x, y) => [(x - 14) * c + (y - 14) * sn, -(x - 14) * sn + (y - 14) * c];
  s.fill(PAPER, 0, 0, SIZE, SIZE, (x, y) => {
    const [u, v] = local(x + 0.5, y + 0.5);
    if (Math.abs(u) > 10.5 || Math.abs(v) > 8) return null;
    const panel = v < -2.7 ? 0 : v < 2.7 ? 1 : 2;
    const edge = Math.abs(v + 2.7) < 0.5 || Math.abs(v - 2.7) < 0.5 ? -0.32 : 0;
    return clamp([0.88, 0.7, 0.8][panel] - (u + 10.5) * 0.008 + edge + (Math.abs(v + 8) < 0.9 || Math.abs(u + 10.5) < 0.9 ? 0.1 : 0));
  });
  s.oval(WAX, 14 + 0.5 * c, 18.2, 3.4, 3.2);
  s.dot('#ffc9b8', [13, 17], [12.6, 18]);
  return s;
}

/** A whole grilled fish lying across a blue-lined platter: three bars from the grate and a sprig beside it. */
function grilledFish() {
  const s = new Sprite(SIZE, SIZE);
  join(s, [s.oval(BLUE, 14, 18.6, 13.2, 7.8), s.oval(MILK, 14, 18, 11.6, 6.2)]);
  s.limb(LEAF, 15, 23, 21, 21.8, 0.8, 0.5);
  return fish(BROILED, ['#54300e', '#7e4e1e', '#a87434', '#cc9a50'], {
    on: s, cx: 11, cy: 13, len: 9.6, deep: 6.2, tailLen: 6.5, finTall: 2.4, tail: 0.12, eye: '#fff6dc', belly: false,
    paint: (cx, cy, len, deep) => [[CHAR, (x, y) => [-2, 1.5, 5].some((at) => Math.round(cx + at - (y - cy) * 0.25) === Math.floor(x)) && Math.abs(y - cy) < deep - 2]],
  });
}

// Orchard fruit and caps. Shading is quantized by Sprite.
function pantry(id) {
  const s = new Sprite(SIZE,SIZE);
  const oval = (p,x,y,w,h) => s.oval(p,x,y,w,h);
  if (id==='potato') {
    blob(s,BREAD,[[11,16,8],[17,12,7]]);
    for(const [x,y] of [[10,11],[16,17],[19,10],[8,18]]) oval(BREAD,x,y,1.2,1);
  } else if(id==='tomato'||id==='strawberry'){
    blob(s,KOI_RED,id==='tomato'?[[10,15,8],[17,15,8],[14,17,8]]:[[9,12,6],[18,12,6],[14,16,7],[14,21,4]]);
    if(id==='strawberry') for(const [x,y] of [[8,12],[17,12],[12,16],[19,16],[14,21]]) oval(AMBER,x,y,.9,1.2);
    poly(s,LEAF,[[4,6],[12,6],[15,2],[16,6],[23,5],[18,8],[19,11],[14,9],[9,12],[10,8]],.82);
  } else if(id==='star_jelly'){
    for(let j=5;j<=22;j+=5) for(let i=12;i<24;i+=3) oval(VIOLET,j+Math.sin(i+j)*1.5,i,1.5,2);
    oval(VIOLET,14,11,11,8);oval(ROSE,14,15,9,3); oval(CREAM,10,7,2,1);
  } else if(id.endsWith('_cap')){
    for(const [x,y,r] of [[10,11,8],[20,17,5]]){
      oval(CREAM,x,y+6,r*.55,r);
      oval(id==='milk_cap'?CREAM:BREAD,x,y,r,r*.74);
      oval(POTATO,x,y+r*.45,r*.86,r*.22);
    }
  }
  return s;
}

// The five feast dishes, drawn after their 3D plates in the restaurant.
const SLATE = ['#1b1b20', '#26262c', '#33333a', '#45454e'];
const NOODLE = ['#a8742c', '#cf9f4c', '#e8c376', '#f6dea0', '#fff1c8'];
const YOLK = ['#b86c10', '#dc9420', '#f2b838', '#fbd662', '#ffeb9c'];
const SPONGE = ['#9a5a1c', '#c4842e', '#e2ac50', '#f2ca7a'];
const SAUCE = ['#6e100a', '#9c1c10', '#c43018', '#de4a28'];
const ENAMEL = ['#6a2410', '#94361a', '#bc4e28', '#d86c3e'];

function creamPasta() {
  const s = new Sprite(SIZE, SIZE);
  join(s, [s.oval(SLATE, 14, 18.4, 13.4, 7.8), s.oval(SLATE.slice(1), 14, 17.8, 12, 6.6)]);
  s.oval(CREAM, 14, 18, 9.8, 5.4);
  // A nest wound from the plate up: each turn is one soft roll with the next on top of it.
  for (const [y, rx, ry, turn] of [[16.8, 8.4, 4.2, 0.08], [14, 7.4, 3.7, -0.12], [11.4, 5.8, 3.1, 0.14], [9, 3.9, 2.4, -0.2]]) {
    const roll = s.oval(NOODLE, 14, y, rx, ry, { turn });
    s.patch(roll, NOODLE.slice(0, 3), (px, py) => Math.abs(py - y - ry * 0.12 - Math.sqrt(Math.max(0, 1 - ((px - 14) / rx) ** 2)) * ry * 0.4) < 0.5);
  }
  s.oval(LEAF, 12.5, 8.4, 1.6, 0.9, { turn: -0.4 });
  s.oval(LEAF, 18.6, 13.4, 1.5, 0.9, { turn: 0.5 });
  s.oval(LEAF, 8.4, 18.6, 1.5, 0.9, { turn: 0.3 });
  return s;
}

function omelet() {
  const s = new Sprite(SIZE, SIZE);
  join(s, [s.oval(CERAMIC_GREEN.slice(0, 3), 14, 18.4, 13.4, 7.8), s.oval(MILK, 14, 17.8, 12, 6.6)]);
  // A plump half moon with its open side to the front.
  const moon = (ramp, y0, up, down) => s.stamp(ramp, (x, y) => {
    const u = (x - 14) / 11, mid = y0 - (x - 14) * 0.12, full = Math.sqrt(Math.max(0, 1 - u * u)), h = y < mid ? up * full ** 0.8 : down * full ** 1.5;
    return Math.abs(u) < 1 && Math.abs(y - mid) <= h ? [u * 0.8, (y - mid) / h * 0.9] : null;
  });
  moon(YOLK.slice(0, 4), 16.4, 1, 5.4);
  moon(YOLK, 14.6, 5, 5);
  for (const [x, y] of [[10.6, 13], [14.4, 14.2], [17.6, 11.6]]) s.oval(LEAF, x, y, 1.3, 0.9);
  return s;
}

function tomatoPizza() {
  const s = new Sprite(SIZE, SIZE);
  s.oval(BREAD, 14, 15.4, 13.2, 9.6);
  s.oval(SAUCE, 14, 14.4, 10.2, 6.9);
  for (const [x, y, rx, ry] of [[9.4, 12.2, 3.2, 2], [17.6, 10.8, 3.4, 1.9], [19.6, 15.8, 2.9, 2], [11.8, 18, 3.4, 1.9]]) s.oval(CREAM.slice(1), x, y, rx, ry);
  s.oval(LEAF, 13.4, 14.2, 2.8, 1.5, { turn: -0.5 });
  s.oval(LEAF, 16.2, 15.2, 2.6, 1.4, { turn: 0.5 });
  return s;
}

function strawberryCake() {
  const s = new Sprite(SIZE, SIZE);
  join(s, [s.oval(SILVER.slice(1), 14, 21.4, 13.2, 5.6)]);
  // Sponge, cream and fruit, sponge, and the thick cream on top.
  const tier = (ramp, y0, y1, r, ry) => s.stamp(ramp, (x, y) => {
    const u = (x - 14) / r;
    if (Math.abs(u) > 1) return null;
    const low = Math.sqrt(1 - u * u) * ry;
    return y >= y0 && y <= y1 + low ? [u * 0.9, (y - y0) / (y1 + low - y0) * 0.5 - 0.1] : null;
  });
  tier(SPONGE, 16, 19.6, 10, 3.4);
  tier(MILK, 14, 16.4, 10.2, 3.4);
  for (const x of [6.6, 11, 16.4, 21.2]) s.oval(KOI_RED, x, 16.2 + Math.sqrt(1 - ((x - 14) / 10.4) ** 2) * 2.6, 1.7, 1.3);
  tier(SPONGE, 11, 13.4, 10, 3.4);
  tier(MILK, 9.6, 10.6, 10.4, 3.4);
  s.oval(MILK, 14, 9.8, 10.4, 4);
  for (const [x, y, r] of [[10.4, 7.6, 2.8], [17.8, 7.8, 2.8], [14.2, 6.6, 3.4]]) {
    s.oval(KOI_RED, x, y, r, r * 1.05);
    s.dot('#ffd08a', [x - 1, y], [x + 0.8, y + 1]);
  }
  poly(s, LEAF, [[11.6, 3.6], [14.2, 2.2], [16.8, 3.6], [14.2, 4.8]], 0.75);
  return s;
}

function potatoGratin() {
  const s = new Sprite(SIZE, SIZE);
  s.oval(CREAM, 2.6, 14.4, 2.4, 1.8);
  s.oval(CREAM, 25.4, 14.4, 2.4, 1.8);
  s.stamp(ENAMEL, (x, y) => {
    const u = (x - 14) / (11.8 - Math.max(0, y - 15) * 0.22), low = 18.6 + Math.sqrt(Math.max(0, 1 - u * u)) * 5;
    return Math.abs(u) <= 1 && y > 13.6 && y <= low ? [u * 0.9, (y - 14) / 12] : null;
  });
  s.oval(CREAM, 14, 13.8, 12, 7.4);
  s.oval(NOODLE.slice(0, 3), 14, 13.8, 10.4, 6);
  // Slices overlapping like tiles, browned where they stand up.
  for (const [x, y, brown] of [[8.6, 10.8, 0], [14, 9.6, 1], [19.4, 10.8, 0], [6.8, 14.2, 1], [21.2, 14.2, 0], [10, 17, 0], [18, 17, 1], [14, 13.6, 0]]) s.oval(brown ? BREAD.slice(2) : YOLK.slice(1), x, y, 3.8, 2.5, { turn: 0.15 });
  s.oval(LEAF, 12.4, 13, 1.5, 0.9, { turn: -0.4 });
  s.oval(LEAF, 17.4, 11.6, 1.4, 0.8, { turn: 0.4 });
  return s;
}

const ICONS = {
  mackerel:()=>fish(SILVER,FIN_BLUE,{deep:4.8,paint:()=>[[MOON,(x,y)=>y<12+Math.sin(x*2)*1.6]]}),
  jack_fish:()=>fish(GLASS,AMBER,{deep:4,tail:-.3,paint:()=>[[FIN_BLUE,(x,y)=>y<13]]}),
  red_bream:()=>fish(KOI_RED,BLUSH,{deep:7,finTall:4}),
  tuna:()=>fish(SILVER,MOON,{deep:6,paint:()=>[[MOON,(x,y)=>y<14]]}),
  moon_fish:()=>fish(GLASS,VIOLET,{len:8,deep:8,tailLen:4,finTall:4}),
  star_jelly:()=>pantry('star_jelly'),
  tomato:()=>pantry('tomato'),
  potato:()=>pantry('potato'),
  strawberry:()=>pantry('strawberry'),
  brown_cap:()=>pantry('brown_cap'),
  milk_cap:()=>pantry('milk_cap'),
  food_pasta: creamPasta,
  food_omelet: omelet,
  food_pizza: tomatoPizza,
  food_cake: strawberryCake,
  food_gratin: potatoGratin,
  copper_ore: copperOre, iron_ore: ironOre, salt, amber_quartz: amberQuartz, sun_crystal: sunCrystal,
  pine_log: () => log(PINE_BARK, PINE_END, { cy: 14, ry: 7.5, x0: 7, x1: 20.5, rings: 6, pith: 0.12 }),
  oak_log: () => log(OAK_BARK, OAK_END, { cy: 14, ry: 9.5, x0: 8.5, x1: 19, rings: 8, pith: 0.1 }),
  amber_sap: amberSap, acorn, sun_heartwood: sunHeartwood,
  wheat_grain: wheatGrain, amber_carrot: amberCarrot, moon_berry: moonBerry,
  silver_crucian: silverCrucian, golden_carp: goldenCarp, amber_trout: amberTrout, sun_koi: sunKoi,
  rabbit_fur: rabbitFur, sheep_wool: sheepWool, fresh_milk: freshMilk, fresh_egg: freshEgg,
  herbs, wheat, berries, stones, shards,
  food_milk_bread: milkBread, food_carrot_stew: carrotStew, food_croissant: croissant, food_herbtea: herbTea, food_stew: knightStew,
  food_grilled_fish: grilledFish,
  paper,
};

await mkdir(OUT, { recursive: true });
await Promise.all(Object.entries(ICONS).map(([id, draw]) => {
  const s = draw();
  return sharp(s.pixels(s.ink ?? INK), { raw: { width: s.w, height: s.h, channels: 4 } }).png().toFile(path.join(OUT, `${id}.png`));
}));
console.log(`아이콘 ${Object.keys(ICONS).length}장 → ${path.relative(process.cwd(), OUT)}`);
