/** Pictures of the ranch animals and the marks over their heads. The sheets come from scripts/draw-ranch-animals.mjs. */
import * as THREE from 'three';
import { RANCH_FEED_IDS, RANCH_SPECIES_IDS, ranchRoll, ranchStageScale, type RanchFeedId, type RanchSpeciesId, type RanchStage } from '@moratorium/shared';

const DIR = './assets/maps/solaris_ranch';

export interface SheetDef {
  /** One picture of the sheet, in dots. */
  w: number;
  h: number;
  /** Empty rows under the feet. */
  pad: number;
  /** Metres per dot. */
  dot: number;
  /** Metres walked during the four walking pictures. */
  stride: number;
}

/** Grown animals; half-grown ones use these at `ranchStageScale('teen')`. */
export const RANCH_SPRITES: Record<RanchSpeciesId, SheetDef> = {
  chicken: { w: 36, h: 34, pad: 0, dot: 0.028, stride: 0.7 },
  rabbit: { w: 34, h: 32, pad: 1, dot: 0.031, stride: 1.15 },
  sheep: { w: 56, h: 44, pad: 1, dot: 0.034, stride: 1.1 },
  cow: { w: 76, h: 56, pad: 0, dot: 0.036, stride: 1.6 },
};
/** Babies have their own drawings, about six tenths of the grown height. */
export const RANCH_BABY_SPRITES: Record<RanchSpeciesId, SheetDef> = {
  chicken: { w: 24, h: 24, pad: 0, dot: 0.024, stride: 0.45 },
  rabbit: { w: 26, h: 26, pad: 0, dot: 0.023, stride: 0.7 },
  sheep: { w: 38, h: 32, pad: 0, dot: 0.028, stride: 0.65 },
  cow: { w: 48, h: 38, pad: 0, dot: 0.032, stride: 0.9 },
};
/** Columns of a sheet. */
export const POSE_COLS = { stand: 0, walk: 1, down: 5, lying: 6, happy: 7 } as const;
const COLS = 8;
const COATS = 3;

export const animalSheet = (species: RanchSpeciesId, stage: RanchStage = 'adult') => `${DIR}/animal_${species}${stage === 'baby' ? '_baby' : ''}.webp`;
export const spriteDefFor = (species: RanchSpeciesId, stage: RanchStage = 'adult'): SheetDef => (stage === 'baby' ? RANCH_BABY_SPRITES : RANCH_SPRITES)[species];
/** Metres an animal stands tall at this stage. */
export const animalHeight = (species: RanchSpeciesId, stage: RanchStage = 'adult') => {
  const def = spriteDefFor(species, stage);
  return def.h * def.dot * ranchStageScale(stage);
};
/** Metres wide at this stage. */
export const animalWidth = (species: RanchSpeciesId, stage: RanchStage = 'adult') => {
  const def = spriteDefFor(species, stage);
  return def.w * def.dot * ranchStageScale(stage);
};
export const troughPicture = (feed: RanchFeedId, level: 'empty' | 'half' | 'full') => `${DIR}/trough_${feed}_${level}.webp`;
export const sackPicture = (feed: RanchFeedId) => `${DIR}/sack_${feed}.webp`;

export const DAIRY_PICTURES = ['plaster', 'stone', 'floor', 'beam', 'view', 'top', 'herbs', 'garlic', 'daisies', 'ladle', 'flames', 'spoon', 'knife', 'scoop', 'hand', 'puff'] as const;
export type DairyPictureId = (typeof DAIRY_PICTURES)[number];
/** The kitchen of the dairy bench (scripts/draw-dairy-kitchen.mjs). `cheese` and `butter` are on its button. */
export const dairyPicture = (id: DairyPictureId | 'cheese' | 'butter') => `${DIR}/dairy_${id}.webp`;

/** Everything the ranch shows besides the props of its map. */
export const ranchPictures = () => [
  ...RANCH_SPECIES_IDS.flatMap((s) => [animalSheet(s), animalSheet(s, 'baby')]),
  ...RANCH_FEED_IDS.flatMap((f) => [sackPicture(f), troughPicture(f, 'half'), troughPicture(f, 'full')]),
  ...DAIRY_PICTURES.map(dairyPicture), dairyPicture('cheese'), dairyPicture('butter'),
];

export const coatOf = (id: string) => Math.floor(ranchRoll(id, 'coat', 0) * COATS);

/** Upright planes of one metre, feet at 0, each showing one picture of a sheet. Made when first needed. */
export class RanchFrames {
  private readonly made = new Map<string, THREE.PlaneGeometry>();

  get(species: RanchSpeciesId, coat: number, col: number, stage: RanchStage = 'adult'): THREE.PlaneGeometry {
    const baby = stage === 'baby';
    const key = `${species}/${baby ? 'b' : 'a'}/${coat}/${col}`;
    let geo = this.made.get(key);
    if (!geo) {
      const { h, pad } = spriteDefFor(species, stage);
      geo = framePlane(col, coat, COLS, COATS, 0.002);
      geo.translate(0, 0.5 - pad / h, 0);
      this.made.set(key, geo);
    }
    return geo;
  }

  dispose() {
    for (const g of this.made.values()) g.dispose();
    this.made.clear();
  }
}

/** A plane around 0 that shows one cell of a picture divided into cells. `inset` keeps the neighbours out. */
function framePlane(col: number, row: number, cols: number, rows: number, inset = 0): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(1, 1);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const u = Math.min(1 - inset, Math.max(inset, uv.getX(i)));
    const v = Math.min(1 - inset, Math.max(inset, uv.getY(i)));
    uv.setXY(i, (col + u) / cols, 1 - (row + 1 - v) / rows);
  }
  return geo;
}

// ───────────────────────── Marks ─────────────────────────

export const MARKS = ['wash', 'pet', 'hungry_hay', 'hungry_veggies', 'sick', 'chicken', 'rabbit', 'sheep', 'cow', 'heart', 'drop', 'spark', 'bubble'] as const;
export type RanchMark = (typeof MARKS)[number];
const CELL = 96;
const MARK_COLS = 4;

const INK = '#1E1E1E';
const PAPER = '#F4F1EA';
const WAX = '#B3262E';

type Draw = (c: CanvasRenderingContext2D) => void;

const shape = (c: CanvasRenderingContext2D, d: string, fill: string, line = INK, width = 3.5) => {
  const p = new Path2D(d);
  c.fillStyle = fill;
  c.fill(p);
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = line;
  c.stroke(p);
};
const bubble = (c: CanvasRenderingContext2D, fill: string, line = INK) =>
  shape(c, 'M48 5 C73 5 90 20 90 41 C90 59 76 72 59 75 L48 91 L37 75 C20 72 6 59 6 41 C6 20 23 5 48 5 Z', fill, line, 4);

const HEART = 'M48 62 C30 50 24 41 24 32 C24 24 30 19 36 19 C42 19 46 23 48 27 C50 23 54 19 60 19 C66 19 72 24 72 32 C72 41 66 50 48 62 Z';
const DROP = 'M48 15 C58 29 66 38 66 47 C66 57 58 65 48 65 C38 65 30 57 30 47 C30 38 38 29 48 15 Z';

const DRAW: Record<RanchMark, Draw> = {
  wash: (c) => { bubble(c, PAPER); shape(c, DROP, '#6FB4DE'); shape(c, 'M39 47 C39 53 42 56 46 57', 'transparent', '#FFFFFF', 4); },
  pet: (c) => { bubble(c, PAPER); shape(c, HEART, '#E87A8A'); },
  hungry_hay: (c) => {
    bubble(c, '#FBE3A6');
    for (const [x, tilt] of [[36, -10], [48, 0], [60, 10]]) shape(c, `M${48 + (x - 48) * 0.3} 64 L${x + tilt * 0.3} 22`, 'transparent', '#A8741F', 6);
    shape(c, 'M34 46 L62 46 L60 54 L36 54 Z', '#C98B2B');
  },
  hungry_veggies: (c) => {
    bubble(c, '#FBE3A6');
    shape(c, 'M34 32 C42 24 56 28 58 36 C60 46 48 58 34 66 C28 58 28 42 34 32 Z', '#E8833A');
    shape(c, 'M56 30 L70 17 M56 30 L62 13 M56 30 L74 28', 'transparent', '#4E8B4A', 6);
  },
  sick: (c) => { bubble(c, WAX, '#5E1015'); shape(c, 'M48 18 L48 44', 'transparent', PAPER, 9); shape(c, 'M48 58 L48 59', 'transparent', PAPER, 10); },
  chicken: (c) => { bubble(c, '#FFF3C9', '#8A5A12'); shape(c, 'M48 18 C60 18 67 34 67 46 C67 58 59 66 48 66 C37 66 29 58 29 46 C29 34 36 18 48 18 Z', '#FFF6E0', '#8A6A44'); shape(c, 'M39 36 C40 30 43 27 46 26', 'transparent', '#FFFFFF', 4); },
  rabbit: (c) => { bubble(c, '#FFF3C9', '#8A5A12'); shape(c, 'M32 46 C26 38 33 29 41 31 C43 21 58 21 60 31 C69 30 73 41 65 47 C69 57 57 63 49 58 C41 64 28 57 32 46 Z', '#FFFFFF', '#6B5D55'); shape(c, 'M42 42 C46 38 52 38 55 43', 'transparent', '#B9ABA2'); },
  sheep: (c) => { bubble(c, '#FFF3C9', '#8A5A12'); shape(c, 'M48 20 C62 20 71 30 71 42 C71 54 62 64 48 64 C34 64 25 54 25 42 C25 30 34 20 48 20 Z', '#F3E7D2', '#6B5D55'); shape(c, 'M29 34 C42 30 56 33 67 43 M27 47 C40 42 54 47 61 58 M40 22 C38 34 44 50 54 63', 'transparent', '#C3AE8F'); },
  cow: (c) => { bubble(c, '#FFF3C9', '#8A5A12'); shape(c, 'M40 16 L56 16 L56 25 L63 34 L63 64 L33 64 L33 34 L40 25 Z', '#FFFFFF', '#4B5A66'); shape(c, 'M33 42 L63 42 L63 54 L33 54 Z', '#8FC3E6', '#4B5A66'); },
  heart: (c) => shape(c, HEART, '#E87A8A'),
  drop: (c) => shape(c, DROP, '#8CC9EC'),
  spark: (c) => shape(c, 'M48 14 L55 39 L80 46 L55 53 L48 78 L41 53 L16 46 L41 39 Z', '#FFE08A', '#A8741F'),
  bubble: (c) => { shape(c, 'M48 24 C62 24 71 33 71 46 C71 59 62 68 48 68 C34 68 25 59 25 46 C25 33 34 24 48 24 Z', 'rgba(224,243,255,0.92)', '#7FB2D1'); shape(c, 'M36 42 C37 36 41 33 45 32', 'transparent', '#FFFFFF', 4); },
};

/** All marks in one picture, with a plane for each. */
export class RanchMarks {
  readonly texture: THREE.CanvasTexture;
  private readonly planes = new Map<RanchMark, THREE.PlaneGeometry>();

  constructor() {
    const rows = Math.ceil(MARKS.length / MARK_COLS);
    const canvas = document.createElement('canvas');
    canvas.width = CELL * MARK_COLS;
    canvas.height = CELL * rows;
    const c = canvas.getContext('2d');
    MARKS.forEach((mark, i) => {
      const [col, row] = [i % MARK_COLS, Math.floor(i / MARK_COLS)];
      if (c) {
        c.save();
        c.translate(col * CELL, row * CELL);
        DRAW[mark](c);
        c.restore();
      }
      const plane = framePlane(col, row, MARK_COLS, rows, 0.01);
      plane.translate(0, 0.5, 0);
      this.planes.set(mark, plane);
    });
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  plane(mark: RanchMark): THREE.PlaneGeometry {
    return this.planes.get(mark)!;
  }

  dispose() {
    this.texture.dispose();
    for (const p of this.planes.values()) p.dispose();
  }
}
