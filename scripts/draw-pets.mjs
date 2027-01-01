/**
 * Draws the pets as pixel art and writes a shared atlas to assets/game-source/pets/.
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

// The atlas follows PET_COLOR_IDS. Each coat has two expressions, with and without the bow.
const ivory = ['#bd9176','#e6c4a1','#fff0d1','#fff9ee'];
const ink = ['#161524','#292638','#434158','#66657b'];
const rust = ['#763228','#ac4524','#df6125','#ff9639','#ffc164'];
const tabby = ['#96451d','#c36925','#e69539','#ffc363','#ffdb89'];
const leaf = ['#2c6343','#478b42','#7fbc40','#afde59','#daef90'];
const coats = [
  ['fox', rust],
  ['fox', ['#48262a','#6e3825','#9a5432','#bf7950','#d99c69']],
  ['fox', ['#41435f','#697087','#99abc2','#cad6e3','#e8eef4']],
  ['fox', ink], ['gecko', tabby], ['collie', ink], ['frog', leaf], ['cat', tabby],
  ['hamster', tabby], ['hamster', ivory], ['hamster', COATS[2].fur],
  ['corgi', tabby],
  ['tanuki', COATS[0].tail], ['tanuki', ['#403239','#594c53','#786b70','#a59995','#cbbdb1']],
  ['tanuki', ['#907572','#ae9486','#d3bfae','#f1e1d3','#fffbec']],
];

function companion([kind, fur], { happy, ribbon, step = false }) {
  const s = new Sprite(36, 34);
  const eye = (x, y, size = 1) => {
    if (happy) {
      smile(s, x, y);
      s.dot(BLUSH, [x-2,y+3], [x-1,y+3]);
    } else {
      s.oval([EYE], x+.5,y+.5,1.45*size,1.9*size);
      s.dot('#ffffff',[x,y-1]);
    }
  };
  let bowX = 22, bowY = 23;
  if (kind === 'hamster') {
    bowX = 19; bowY = 25;
    s.oval(ivory, 7, 26, 2.2, 2);
    s.oval(fur, 17, 24, 9.5, 7.5);
    s.oval(ivory, 20, 25, 6.4, 6);
    for (const side of [-1, 1]) {
      const x = 20 + side * 7;
      s.oval(fur, x, 11, 3.6, 3.8);
      s.oval(INNER_EAR, x, 11, 2, 2);
      s.oval(INNER_EAR, 18 + side * (step ? 8 : 5), step ? 29 : 31, 2.5, 1.4);
      s.oval(fur, 19 + side * 5, step ? 23 : 26, 1.9, 2.2);
    }
    const head = s.oval(fur, 20, 18, 10, 8);
    s.patch(head, ivory, (x,y) => y > 20 || Math.abs(x-22) < (y-11)*.31);
    for (const x of [14,27]) {
      s.oval(ivory, x, 21, 4.4, 3.6);
      s.dot(BLUSH,[x-1,21],[x,21],[x+1,21]);
    }
    eye(17,17); eye(26,17);
    s.dot(NOSE,[21,20],[22,20],[21,21],[20,22],[22,22],[23,22]);
  } else if (kind === 'corgi') {
    bowX = 20; bowY = 24;
    s.oval(ivory,5,19,3,3);
    s.oval(fur,14,23,11.5,6.5);
    s.oval(ivory,20,24,6,5.5);
    for (const x of [7,12,20,25]) {
      const toe = x + (step ? (x === 7 || x === 20 ? -3 : 3) : 0);
      s.limb(fur,x,26,toe,30,2.3,1.7);
      s.oval(ivory,toe+.5,step ? 30 : 31,2.3,1.45);
    }
    for (const x of [16,28]) {
      const tip = x + (x===16 ? -3 : 3);
      s.limb(fur,x,12,tip,4,4.6,1.7);
      s.limb(INNER_EAR,x,11,tip,6,2.6,.85);
    }
    const head = s.oval(fur,22,15,10,8.6);
    s.patch(head,ivory,(x,y)=>Math.abs(x-24)<1+(y-9)*.22 || y>17+Math.cos(x*.6));
    s.oval(ivory,26,19,6.5,3.3);
    s.oval([NOSE],25,21,2.6,1.5);
    s.oval([BLUSH],25,22,1.6,1.7);
    eye(19,14); eye(28,14);
    s.oval([EYE],26,18,2,1.4);
  } else if (kind === 'tanuki') {
    bowX = 21; bowY = 24;
    const mask = ['#201922','#36252c','#503b3c','#644749'];
    const tail = s.oval(fur,8,step ? 19 : 23,5,8,{turn:-.62});
    s.patch(tail,mask,(x,y)=>x+y<(step ? 22 : 26));
    s.oval(fur,17,24,10,7.5);
    s.oval(ivory,21,25,5.6,5.5);
    for (const x of [13,22,26]) {
      const toe = x + (step ? (x===26 ? 3 : -3) : 0);
      s.limb(mask,x,27,toe,31,2.2,1.6);
      s.oval(mask,toe+1,31,2.2,1.25);
    }
    for (const x of [15,29]) {
      s.oval(mask,x,9,3.8,4.3);
      s.oval(INNER_EAR,x,9,1.9,2);
    }
    const head = s.oval(fur,22,16,11.2,8.5);
    s.patch(head,ivory,(x,y)=>y>17+Math.cos(x*.5));
    for (const x of [18,28]) {
      s.oval(mask,x,16,5.1,3.8,{turn:x===18?-.38:.38});
      s.dot(ivory[3],[x-1,12],[x,12]);
      eye(x,15);
    }
    s.oval(ivory,24,20,4.6,3);
    s.oval([EYE],25,19,1.9,1.4);
    s.dot(NOSE,[24,21],[25,21]);
  } else if (kind === 'frog') {
    bowX = 19; bowY = 26;
    s.oval(fur,19,25,9,7);
    s.oval(ivory,21,26,6,5);
    for (const x of [10,28]) {
      s.oval(fur,x,27,4,4);
      s.oval(leaf,x,31,5,1.3);
    }
    for (const x of [16,23]) s.limb(leaf,x,26,x-1,31,1.4,1.6);
    s.oval(fur,19,19,12,6.5);
    for (const x of [13,26]) {
      s.oval(fur,x,14,4.7,5.4);
      s.oval(ivory,x,14,3.5,3.8);
      eye(x,14,1.4);
    }
    s.dot('#375530',[15,20],[16,21],[17,21],[18,21],[19,21],[20,21],[21,21],[22,21],[23,21],[24,20]);
    s.dot(BLUSH,[10,20],[11,20],[27,20],[28,20]);
  } else if (kind === 'gecko') {
    bowX = 21; bowY = 25;
    const spots = ['#653044','#884331','#b55a2a'];
    const tail = s.limb(fur,4,18,12,28,1,3.6);
    s.patch(tail,spots,(x,y) => Math.floor((x+y)/4)%2===0);
    const body = s.oval(fur,17,26,9,5);
    s.patch(body,spots,(x,y) => (x-14)**2+(y-23)**2<4 || (x-18)**2+(y-26)**2<3);
    for (const x of [13,24]) {
      s.limb(fur,x,27,x-3,30,2,1);
      s.limb(ivory,x-3,30,x+1,31,1,1.4);
    }
    const head = s.oval(fur,24,18,9.5,7.5);
    s.patch(head,ivory,(x,y)=>y>21);
    s.oval(ivory,31,20,3.4,3);
    for(const [x,y] of [[17,16],[20,13],[23,12],[19,20]]) s.oval(spots,x,y,1.2,1.1);
    s.oval(['#da7628','#ffcf42','#fff597'],26,17,4,4.5);
    eye(26,17,1.65);
    s.dot(NOSE,[30,21],[31,22],[32,22],[33,21],[32,19]);
  } else {
    const cat = kind === 'cat', dog = kind === 'collie';
    if (cat) {
      s.limb(fur,13,27,6,23,2.8,2.2);
      const t = s.limb(fur,6,23,5,12,2.2,2.3);
      s.patch(t,rust,(_,y)=>y<13 || (y>16 && y<19));
      s.oval(fur,7,12,2.3,2);
    } else {
      const t = s.limb(fur,5,dog?17:11,13,26,dog?2:1,4.2);
      s.patch(t,ivory,(_,y)=>y<(dog?20:16));
      const tail = s.oval(fur,9,22,dog?3.4:5.1,8,{turn:-.48});
      s.patch(tail,ivory,(x,y)=>y<17+Math.sin(x*2));
    }
    s.oval(fur,18,24,8.5,6.9);
    s.oval(ivory,23,24,4.7,6.3);
    s.oval(fur,14,27,4.9,4.5);
    for(const x of [15,21,26]) {
      s.limb(cat?fur:ink,x-1,26,x,31,1.8,1.4);
      s.oval(ivory,x+1,31,2.4,1.45);
    }
    const y = cat?16:15;
    for (const x of [17,28]) {
      const tip = x+(x<20?-2:2);
      s.limb(fur,x,y-3,tip,cat?6:3,4,0.9);
      s.limb(dog?ink:INNER_EAR,x,y-4,tip,cat?8:6,2.1,.55);
    }
    const head = s.oval(fur,23,y,9,7.8);
    s.patch(head,ivory,(x,v)=>v>y+1+Math.cos(x*.7)*1.5 || (dog && Math.abs(x-25)<1.7));
    if (dog) {
      s.limb(ink,16,7,13,15,2,2.8);
      s.limb(ink,29,6,32,11,1.6,1.8);
      s.oval(INNER_EAR,26,21,1.5,2);
    }
    if (cat) for(const x of [19,22,25]) s.limb(rust,x,10,x+1,13,1,.6);
    if (!cat) s.limb(ivory,25,19,31,18,3,1.7);
    eye(21,y); eye(29,y);
    s.oval([cat?'#b45753':EYE],cat?25:28,y+3,1.6,1.2);
    if (cat) s.dot(NOSE,[16,19],[15,19],[17,21],[14,22],[31,20],[33,20]);
  }
  if (ribbon) {
    for(const d of [-1,1]) {
      s.limb(RIBBON,bowX,bowY,bowX+d*2,bowY+3,1,.75);
      s.oval(RIBBON,bowX+d*2.4,bowY,2,1.8,{turn:-d*.35});
    }
    s.oval(RIBBON,bowX,bowY,1.4,1.4);
  }
  return s.pixels('#2f2226');
}

const IDLE_POSES = [{ happy: false, ribbon: false }, { happy: true, ribbon: false }, { happy: false, ribbon: true }, { happy: true, ribbon: true }];
// New species stride on the upward hop. Older rows repeat the standing sprite.
const POSES = [...IDLE_POSES, { step: true, happy: false, ribbon: false }, { step: true, happy: false, ribbon: true }];
const [W, H] = [36, 34];
mkdirSync(OUT, { recursive: true });
const layers = COATS.flatMap((coat, row) => POSES.map((pose, col) => ({ input: squirrel(coat, pose), raw: { width: W, height: H, channels: 4 }, left: col * W, top: row * H })));
await sharp({ create: { width: W * 4, height: H * COATS.length, channels: 4, background: '#00000000' } }).composite(layers.filter(l => l.left < W*4)).png().toFile(path.join(OUT, 'squirrel.png'));
const extra = coats.flatMap((coat, i) => POSES.map((pose, col) => ({
  input: companion(coat, pose), raw: { width: W, height: H, channels: 4 }, left: col*W, top: (COATS.length+i)*H,
})));
await sharp({ create: { width: W*POSES.length, height: H*(COATS.length+coats.length), channels: 4, background: '#00000000' } })
  .composite([...layers, ...extra]).png().toFile(path.join(OUT, 'companions-v2.png'));
console.log('pets/companions-v2.png written');
