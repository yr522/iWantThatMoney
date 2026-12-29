/**
 * Draws the pets as pixel art and writes one sheet per kind to assets/game-source/pets/.
 * Run `npm run draw:pets`, then `npm run images -- pets`.
 *
 * The squirrel sheet (36×34 frames, facing right) has one row per coat (chestnut, cream, gray) and four columns:
 * idle, happy, idle with the ribbon of a tamed pet, happy with it. The client reads the layout from
 * `PET_SHEETS` (apps/client/src/game/petSprites.ts).
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Sprite } from './pixel-sprite.mjs';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/game-source/pets');

const EYE = '#1c1618';
const BLUSH = '#f4a0ac';
const NOSE = '#5a2f34';
const RIBBON = ['#7d1726', '#b0263a', '#d9404f', '#f07480'];
const INNER_EAR = ['#c98479', '#e8a59a'];

/** Coats in sheet row order: chestnut, cream, gray (shared PET_COLOR_IDS). */
const COATS = [
  {
    fur: ['#5a2c16', '#7a3f1f', '#9c5629', '#b46936', '#cf8a52'],
    tail: ['#6b3a1e', '#93562e', '#b7773f', '#d39a5f', '#e8bd85'],
    stripe: ['#3f1f10', '#5c3019', '#7a4424'],
    belly: ['#d4ab80', '#ecd0a8', '#fbecd2'],
  },
  {
    fur: ['#94703f', '#b38b55', '#cfa76d', '#e8c58e', '#f6ddb0'],
    tail: ['#a37b48', '#c49a62', '#dcb77f', '#efd3a2', '#fbe9c8'],
    stripe: ['#7a5a33', '#946f42', '#ad8653'],
    belly: ['#ecdcc2', '#f8efdf', '#ffffff'],
  },
  {
    fur: ['#454852', '#5e626d', '#787c88', '#8e93a0', '#adb1bc'],
    tail: ['#535661', '#6d717c', '#888c98', '#a5a9b4', '#c4c7cf'],
    stripe: ['#30323a', '#41444d', '#555862'],
    belly: ['#c9cad1', '#e2e3e7', '#f7f7f9'],
  },
];

/** Eyes closed in a smile: a little arch. */
const smile = (s, x, y) => s.dot(EYE, [x - 1, y + 1], [x, y], [x + 1, y + 1]);

function squirrel(coat, { happy, ribbon }) {
  const s = new Sprite(36, 34);
  // Happy, it sits up a little taller and the tail lifts.
  const up = happy ? -1 : 0;

  // Big curled tail behind the body: puffs along a hook that rises from the rump and rolls forward at the top.
  const hook = [
    [12.5, 27, 4.8], [9.8, 23.4, 5.4], [8.4, 19, 5.8], [8.4, 14.4, 5.9], [10, 10.2, 5.4],
    [12.8, 7.4, 4.6], [15.6, 6.2, 3.4], [17.2, 7.4, 2.2], [12.6, 17.6, 4.2],
  ];
  const tail = [];
  hook.forEach(([x, y, r], i) => {
    const lift = happy ? -Math.max(0, i - 2) * 0.35 : 0;
    tail.push(s.oval(coat.tail, x, y + lift + (i < 2 ? 0 : up * 0.5), r, r * 0.94, { shade: i < 2 ? 0.08 : 0 }));
  });
  // Darker bands across the tail, following the curl, so it reads as striped and fluffy.
  for (const id of tail) {
    s.patch(id, coat.stripe, (x, y) => {
      const a = Math.atan2(y - 15, x - 12);
      const r = Math.hypot(x - 12, y - 15);
      return Math.sin(a * 2.6 + r * 0.2) > 0.84 && r > 5;
    });
  }

  // Far hind foot, then the plump body and the cream belly.
  s.oval(coat.fur, 15.5, 30.4, 3.2, 1.7, { shade: 0.22 });
  s.oval(coat.fur, 19.4, 24.2 + up, 7.4, 6.8);
  s.oval(coat.belly, 22.2, 25.6 + up, 3.8, 4.6);
  // Near hind leg (a round haunch) and its foot.
  s.oval(coat.fur, 15.6, 26.2 + up, 4.2, 4.4, { shade: -0.02 });
  s.oval(coat.fur, 19.4, 30.6, 3.6, 1.7);
  // Tiny paws tucked against the chest.
  s.oval(coat.belly, 25.2, 22.8 + up, 1.9, 1.6);
  s.oval(coat.belly, 23.6, 23.6 + up, 1.7, 1.4, { shade: 0.15 });

  // Ears behind the head, with a pink inside on the near one.
  const hy = 14.6 + up;
  s.limb(coat.fur, 22.2, hy - 3, 21.2, hy - 8.6, 1.9, 1.2, { shade: 0.2 });
  s.limb(coat.fur, 25.6, hy - 3.4, 26.2, hy - 9.2, 2, 1.2);
  s.limb(INNER_EAR, 25.8, hy - 4.6, 26.1, hy - 7.8, 0.75, 0.6);
  // Round head, a cream muzzle and cheek.
  s.oval(coat.fur, 25.6, hy, 6.6, 6, { turn: 0.12 });
  s.oval(coat.belly, 29.4, hy + 2.6, 3, 2.4);
  s.oval(coat.belly, 25.8, hy + 3.4, 2.6, 1.6, { shade: 0.08 });
  s.dot(NOSE, [32, hy + 1.4]);

  const [ex, ey] = [27.6, hy - 1];
  if (happy) {
    smile(s, ex, ey);
    s.dot(BLUSH, [ex - 2, ey + 3], [ex - 1, ey + 3], [ex + 2, ey + 3]);
  } else {
    // A big round eye with a bright catch-light.
    s.dot(EYE, [ex - 1, ey - 1], [ex, ey - 1], [ex - 1, ey], [ex, ey], [ex - 1, ey + 1], [ex, ey + 1]);
    s.dot('#ffffff', [ex, ey - 1]);
  }

  if (ribbon) {
    // A red bow at the neck: two loops, two tails and a knot.
    const ny = 20.2 + up;
    s.oval(RIBBON, 20.6, ny - 0.4, 2.2, 1.5, { turn: -0.35 });
    s.oval(RIBBON, 25, ny - 0.2, 2.2, 1.5, { turn: 0.35 });
    s.limb(RIBBON, 22.4, ny + 0.6, 21.4, ny + 3, 0.9, 0.7, { shade: 0.1 });
    s.limb(RIBBON, 23.4, ny + 0.6, 24.6, ny + 3, 0.9, 0.7, { shade: 0.1 });
    s.oval(RIBBON, 22.9, ny, 1.2, 1.2, { shade: -0.1 });
  }
  return s.pixels('#2f2226');
}

const POSES = [{ happy: false, ribbon: false }, { happy: true, ribbon: false }, { happy: false, ribbon: true }, { happy: true, ribbon: true }];
const [W, H] = [36, 34];
mkdirSync(OUT, { recursive: true });
const layers = COATS.flatMap((coat, row) => POSES.map((pose, col) => ({ input: squirrel(coat, pose), raw: { width: W, height: H, channels: 4 }, left: col * W, top: row * H })));
await sharp({ create: { width: W * POSES.length, height: H * COATS.length, channels: 4, background: '#00000000' } }).composite(layers).png().toFile(path.join(OUT, 'squirrel.png'));
console.log('pets/squirrel.png written');
