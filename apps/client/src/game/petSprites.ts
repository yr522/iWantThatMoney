/** Pictures of the pets (docs/40-pets.md). The sheet comes from scripts/draw-pets.mjs. */
import * as THREE from 'three';
import { PET_COLOR_IDS, PET_SPECIES, type PetColorId, type PetSpeciesId } from '@moratorium/shared';
import { RanchMarks } from './ranchSprites';

export const PET_SPRITE_SHEET = './assets/pets/companions-v2.webp';

/** Layout of a sheet: one frame in dots, its columns, and the empty rows under the feet. */
const frame = { src: PET_SPRITE_SHEET, w: 36, h: 34, cols: 6, pad: 1 };
export const PET_SHEETS = {
  squirrel: frame, fox: frame, gecko: frame, collie: frame, frog: frame, cat: frame,
  hamster: frame, corgi: frame, tanuki: frame,
} satisfies Record<PetSpeciesId, typeof frame>;

// Every coat occupies one unique row in the atlas, shared by the HUD and the field.
export function petRow(species: PetSpeciesId, color: PetColorId) {
  if (!PET_SPECIES[species].colors[color]) throw new Error(`Invalid pet coat: ${species}/${color}`);
  return PET_COLOR_IDS.indexOf(color);
}

/** Columns: idle, happy, and the same two with the ribbon a tamed pet wears. Rows follow PET_COLOR_IDS. */
export const PET_COLS = { idle: 0, happy: 1, ribbonIdle: 2, ribbonHappy: 3, step: 4, ribbonStep: 5 } as const;

/**
 * The hungry look, the same in the field and in the pet window (pet-modal.css): a dark purple shade from the head down,
 * fading out toward the feet, only on the pet's own pixels.
 */
export const PET_HUNGRY_SHADE: readonly (readonly [number, string])[] = [
  [0, 'rgba(52, 18, 88, 0.74)'],
  [0.55, 'rgba(74, 28, 118, 0.34)'],
  [1, 'rgba(88, 36, 132, 0.03)'],
];

/**
 * A copy of a pet sheet with PET_HUNGRY_SHADE laid over every frame, row by row. null when the sheet has no picture
 * yet or there is no 2D canvas (tests).
 */
export function createHungryPetTexture(baseTex: THREE.Texture): THREE.CanvasTexture | null {
  const img = baseTex.image as (CanvasImageSource & { width: number; height: number }) | null | undefined;
  if (!img || !img.width || !img.height || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  const rows = PET_COLOR_IDS.length;
  const rowH = img.height / rows;
  // Each row is one frame (PET_SHEETS h) tall: the shade starts at the top of every frame, not of the sheet.
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + rowH);
    for (const [at, c] of PET_HUNGRY_SHADE) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, img.width, rowH);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = baseTex.flipY;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Everything the pets show, for the loading screen of every 2.5D field (fieldPictures.ts). */
export const petPictures = (): string[] => [PET_SPRITE_SHEET];

/** Metres tall and wide. */
export const petHeight = (species: PetSpeciesId) => PET_SPECIES[species].heightWorld;
export const petWidth = (species: PetSpeciesId) => PET_SPECIES[species].heightWorld * PET_SPECIES[species].aspect;

/** Upright planes of one metre, feet at 0, each showing one frame. Made when first needed. */
export class PetFrames {
  private readonly made = new Map<string, THREE.PlaneGeometry>();

  get(species: PetSpeciesId, color: PetColorId, happy: boolean, ribbon: boolean, step = false): THREE.PlaneGeometry {
    const col = happy ? (ribbon ? PET_COLS.ribbonHappy : PET_COLS.happy)
      : step ? (ribbon ? PET_COLS.ribbonStep : PET_COLS.step)
      : ribbon ? PET_COLS.ribbonIdle : PET_COLS.idle;
    const key = `${species}/${color}/${col}`;
    let geo = this.made.get(key);
    if (!geo) {
      const sheet = PET_SHEETS[species];
      const row = petRow(species, color);
      geo = new THREE.PlaneGeometry(1, 1);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      const inset = 0.002;
      for (let i = 0; i < uv.count; i++) {
        const u = Math.min(1 - inset, Math.max(inset, uv.getX(i)));
        const v = Math.min(1 - inset, Math.max(inset, uv.getY(i)));
        uv.setXY(i, (col + u) / sheet.cols, 1 - (row + 1 - v) / PET_COLOR_IDS.length);
      }
      geo.translate(0, 0.5 - sheet.pad / sheet.h, 0);
      this.made.set(key, geo);
    }
    return geo;
  }

  dispose() {
    for (const g of this.made.values()) g.dispose();
    this.made.clear();
  }
}

interface Heart {
  mesh: THREE.Mesh;
  age: number;
  life: number;
  size: number;
  vx: number;
  vy: number;
  sway: number;
}

/** Little hearts that rise over a pet and fade. Owns its texture, material and planes. */
export class PetHearts {
  private readonly marks = new RanchMarks();
  private readonly material: THREE.MeshBasicMaterial;
  private readonly live: Heart[] = [];

  constructor(private readonly scene: THREE.Scene, unlit: (mat: THREE.MeshBasicMaterial) => void) {
    // Read like a sign: in full colour, never hidden behind a neighbour.
    this.material = new THREE.MeshBasicMaterial({ map: this.marks.texture, transparent: true, alphaTest: 0.05, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true });
    unlit(this.material);
  }

  /** The speech bubble with a heart, for a pet that wants to be stroked. The caller adds, moves and removes it. */
  makeBubble(): THREE.Mesh {
    const mesh = new THREE.Mesh(this.marks.plane('pet'), this.material);
    mesh.renderOrder = 20;
    return mesh;
  }

  burst(x: number, y: number, z: number, count = 1, size = 0.3) {
    for (let i = 0; i < count && this.live.length < 40; i++) {
      const mesh = new THREE.Mesh(this.marks.plane('heart'), this.material);
      mesh.renderOrder = 21;
      mesh.position.set(x + (count > 1 ? (Math.random() - 0.5) * 0.6 : 0), y + Math.random() * 0.12, z + 0.08);
      mesh.scale.setScalar(0.001);
      this.scene.add(mesh);
      this.live.push({ mesh, age: -Math.random() * 0.2 * Math.min(1, count - 1), life: 0.85 + Math.random() * 0.4, size, vx: (Math.random() - 0.5) * 0.4, vy: 0.7 + Math.random() * 0.4, sway: Math.random() * 6 });
    }
  }

  update(dt: number) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const h = this.live[i];
      h.age += dt;
      if (h.age < 0) continue;
      if (h.age >= h.life) {
        this.scene.remove(h.mesh);
        this.live.splice(i, 1);
        continue;
      }
      const t = h.age / h.life;
      h.mesh.position.x += (h.vx + Math.sin(h.age * 5 + h.sway) * 0.18) * dt;
      h.mesh.position.y += h.vy * (1 - t * 0.6) * dt;
      h.mesh.scale.setScalar(h.size * Math.min(1, t * 6) * (t > 0.7 ? (1 - t) / 0.3 : 1) + 0.001);
    }
  }

  dispose() {
    for (const h of this.live) this.scene.remove(h.mesh);
    this.live.length = 0;
    this.material.dispose();
    this.marks.dispose();
  }
}
