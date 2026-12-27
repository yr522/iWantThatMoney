/**
 * The two feed troughs of the ranch, built in 3D (docs/35-ranch-design.md). A low painted or oak frame with a basin,
 * and a soft low-poly heap of feed inside that rises with `setFill`, with a few pictures of produce poked into it.
 * Each trough is a handful of draw calls: the frame and its rim are merged boxes. Nothing is made again after building.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RANCH_TROUGH_SIZE, type RanchFeedId } from '@moratorium/shared';
import type { PatchOptions } from './fieldLight';
import { hash2 } from './fieldTiles';
import { MIRROR_LAYER } from './planarMirror';

export interface RanchTrough3D {
  group: THREE.Group;
  /** Invisible box around the whole trough: rays still hit it, and it costs no drawing. */
  pickMesh: THREE.Mesh;
  /** How full the trough is, 0..1. */
  setFill(share: number): void;
  dispose(): void;
}

export const TROUGH_PIECE_FILES = {
  carrot: './assets/maps/solaris_ranch/trough_piece_carrot.webp',
  cabbage: './assets/maps/solaris_ranch/trough_piece_cabbage.webp',
  turnip: './assets/maps/solaris_ranch/trough_piece_turnip.webp',
  hay: './assets/maps/solaris_ranch/trough_piece_hay.webp',
} as const;
export type TroughPieceId = keyof typeof TROUGH_PIECE_FILES;
export const TROUGH_PIECE_IDS = Object.keys(TROUGH_PIECE_FILES) as TroughPieceId[];

/** Width over height of each picture, used when its image does not say. */
const PIECE_ASPECT: Record<TroughPieceId, number> = { carrot: 0.953, cabbage: 1.143, turnip: 0.859, hay: 0.813 };

export interface RanchTroughOptions {
  lightPatch: (mat: THREE.MeshBasicMaterial, opts?: PatchOptions) => THREE.MeshBasicMaterial;
  /** Borrowed: the caller loads and disposes them. A missing one leaves its pieces out. */
  pieceTextures: Partial<Record<TroughPieceId, THREE.Texture | null>>;
}

const { w: W, d: D } = RANCH_TROUGH_SIZE;
const WALL = 0.16;
const INNER_W = W - WALL * 2;
const INNER_D = D - WALL * 2;
const LEG = { top: 0.24, size: 0.26 };
const FLOOR = { y0: 0.22, y1: 0.26 };
const WALLS = { y0: 0.24, y1: 0.72 };
const RIM = { y0: 0.72, y1: 0.78, depth: 0.22, over: 0.04 };
/** The heap at full: tallest point of the mound geometry before it is scaled. */
const MOUND_PEAK = 0.56;
const MOUND_SEG = { x: 12, z: 6 };
/** Under this share the pieces are left out, so a nearly empty trough looks tidy. */
const PIECES_FROM = 0.08;
/** Wood picture: this many metres per repeat, across and up. */
const GRAIN_M = { u: 1.6, v: 0.24 };

const PALETTE: Record<RanchFeedId, { base: string; dark: string; top: string }> = {
  veggies: { base: '#5d8cab', dark: '#3d637d', top: '#84b1ce' },
  hay: { base: '#bd7e43', dark: '#875529', top: '#dca162' },
};
const BUNTING = ['#f5eedc', '#6aa8d6'] as const;
const IRON = '#34363d';
const ROPE = '#c9a46a';

/** Light top, plain front, dark sides: the only shading an unlit material gets. Order of BoxGeometry's faces. */
const FACE_SHADE = [0.66, 0.66, 1.18, 0.5, 0.96, 0.6] as const;

interface Piece {
  id: TroughPieceId;
  x: number;
  z: number;
  /** Height in metres at full. */
  size: number;
  tilt: number;
}

const PIECES: Record<RanchFeedId, readonly Piece[]> = {
  veggies: [
    { id: 'carrot', x: -1.42, z: 0.12, size: 0.7, tilt: 0.2 },
    { id: 'cabbage', x: -0.82, z: -0.16, size: 0.58, tilt: -0.06 },
    { id: 'turnip', x: -0.24, z: 0.18, size: 0.62, tilt: 0.1 },
    { id: 'carrot', x: 0.36, z: -0.14, size: 0.72, tilt: -0.18 },
    { id: 'cabbage', x: 0.92, z: 0.16, size: 0.56, tilt: 0.05 },
    { id: 'turnip', x: 1.44, z: -0.1, size: 0.6, tilt: -0.12 },
  ],
  hay: [
    { id: 'hay', x: -1.24, z: 0.08, size: 0.62, tilt: 0.12 },
    { id: 'hay', x: -0.42, z: -0.14, size: 0.62, tilt: -0.08 },
    { id: 'hay', x: 0.4, z: 0.14, size: 0.62, tilt: 0.06 },
    { id: 'hay', x: 1.22, z: -0.08, size: 0.62, tilt: -0.14 },
  ],
};

/** Height of the mound's own geometry at a point inside the basin (local x, z), 0 at the walls, `MOUND_PEAK` at most. */
export function moundHeight(x: number, z: number): number {
  const nx = Math.max(-1, Math.min(1, x / (INNER_W / 2)));
  const nz = Math.max(-1, Math.min(1, z / (INNER_D / 2)));
  const dome = Math.cos((nx * Math.PI) / 2) ** 0.55 * Math.cos((nz * Math.PI) / 2) ** 0.7;
  // Gentle bumps along the length, so a long heap is not one smooth loaf.
  const ridge = 0.88 + 0.12 * Math.cos(nx * Math.PI * 2.5);
  return MOUND_PEAK * dome * ridge;
}

/** Where the mound sits for a share and how much it is stretched up. */
const moundPose = (share: number) => ({ y: 0.27 + 0.14 * share, scale: 0.28 + 0.78 * share });

function canvas2d(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function canvasTexture(c: HTMLCanvasElement, smooth: boolean, repeat: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapLinearFilter;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Plank grain along u, one plank high, with the seam at the bottom. */
function woodCanvas(base: string, dark: string, top: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = canvas2d(32, 8);
  const mid = new THREE.Color(base);
  const tones = [mid.clone().offsetHSL(0, 0, 0.03), mid, mid.clone().offsetHSL(0, -0.03, -0.035), mid.clone().offsetHSL(0, 0.02, 0.015)].map((t) => `#${t.getHexString()}`);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 32; x++) {
      const grain = hash2(Math.floor((x + y * 5) / 5), y, seed);
      ctx.fillStyle = y === 7 ? dark : y === 0 ? top : grain > 0.93 ? dark : tones[Math.floor(grain * tones.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

/** Long golden strands along the heap; broad bands, no specks. */
function hayCanvas(): HTMLCanvasElement {
  const [c, ctx] = canvas2d(128, 52);
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, '#f2c24e');
  g.addColorStop(0.5, '#e8b23e');
  g.addColorStop(1, '#f0bf4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.lineCap = 'round';
  const strand = (y: number, color: string, width: number, seed: number) => {
    const bend = (hash2(seed, 3, 41) - 0.5) * 8;
    const slope = (hash2(seed, 5, 43) - 0.5) * 6;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(-6, y - slope);
    ctx.quadraticCurveTo(c.width / 2, y + bend, c.width + 6, y + slope);
    ctx.stroke();
  };
  for (let i = 0; i < 9; i++) strand(3 + i * 5.6, i % 3 === 0 ? '#e3a834' : i % 3 === 1 ? '#ffd978' : '#f2c24e', 4.2, i);
  // Shadowed gaps between some of the bands.
  for (let i = 0; i < 4; i++) strand(8 + i * 12, 'rgba(150, 96, 34, 0.45)', 1.2, 20 + i);
  for (let i = 0; i < 5; i++) strand(5 + i * 10, 'rgba(255, 236, 170, 0.55)', 1.6, 40 + i);
  return c;
}

/** Broad overlapping leaves with soft shading; no specks. */
function leafCanvas(): HTMLCanvasElement {
  const [c, ctx] = canvas2d(128, 52);
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, '#6da344');
  g.addColorStop(1, '#5e933a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 16; i++) {
    const x = (i % 8) * 17 + hash2(i, 1, 61) * 8 - 2;
    const y = Math.floor(i / 8) * 26 + 6 + hash2(i, 2, 63) * 14;
    const len = 22 + hash2(i, 3, 65) * 8;
    const angle = (hash2(i, 4, 67) - 0.5) * 1.4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const leaf = new Path2D(`M0 0 Q${len * 0.5} ${-len * 0.36} ${len} 0 Q${len * 0.5} ${len * 0.36} 0 0 Z`);
    const shade = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
    shade.addColorStop(0, '#8ac15a');
    shade.addColorStop(1, '#568834');
    ctx.fillStyle = shade;
    ctx.fill(leaf);
    ctx.strokeStyle = 'rgba(60, 96, 36, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke(leaf);
    ctx.strokeStyle = 'rgba(176, 214, 120, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(len * 0.82, 0);
    ctx.stroke();
    ctx.restore();
  }
  return c;
}

/** A soft dark rounded patch for under the trough. */
function shadowCanvas(): HTMLCanvasElement {
  const [c, ctx] = canvas2d(64, 32);
  for (let i = 0; i < 6; i++) {
    const inset = i * 2.4;
    const r = 12 - i * 1.4;
    ctx.fillStyle = 'rgba(28, 20, 10, 0.075)';
    ctx.beginPath();
    // Older browsers lack roundRect; a plain patch still looks like a shadow.
    if (typeof ctx.roundRect === 'function') ctx.roundRect(inset, inset, c.width - inset * 2, c.height - inset * 2, Math.max(2, r));
    else ctx.rect(inset, inset, c.width - inset * 2, c.height - inset * 2);
    ctx.fill();
  }
  return c;
}

/** A box at a spot, with face shading in its colours and its picture repeated by size so grain never stretches. */
function box(w: number, h: number, d: number, at: [number, number, number], tint: THREE.Color): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const colors = new Float32Array(24 * 3);
  FACE_SHADE.forEach((shade, face) => {
    for (let v = 0; v < 4; v++) colors.set([tint.r * shade, tint.g * shade, tint.b * shade], (face * 4 + v) * 3);
  });
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  // Faces ±x span depth by height, ±y width by depth, ±z width by height.
  const spans: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  spans.forEach(([su, sv], face) => {
    for (let v = 0; v < 4; v++) {
      const i = face * 4 + v;
      uv.setXY(i, (uv.getX(i) * su) / GRAIN_M.u, (uv.getY(i) * sv) / GRAIN_M.v);
    }
  });
  geo.translate(...at);
  return geo;
}

export function buildRanchTrough(feed: RanchFeedId, opts: RanchTroughOptions): RanchTrough3D {
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(o: T): T => {
    owned.push(o);
    return o;
  };
  const group = new THREE.Group();
  group.name = `ranch_trough_${feed}`;
  const pal = PALETTE[feed];
  const white = new THREE.Color(1, 1, 1);
  const solid = (mesh: THREE.Mesh) => {
    mesh.layers.enable(MIRROR_LAYER);
    group.add(mesh);
    return mesh;
  };

  // ── Frame: legs, floor and walls in one mesh, the lighter rim in another ──
  const legX = W / 2 - LEG.size / 2 - 0.02;
  const legZ = D / 2 - LEG.size / 2 - 0.02;
  const wallH = WALLS.y1 - WALLS.y0;
  const wallY = (WALLS.y0 + WALLS.y1) / 2;
  const body: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.push(box(LEG.size, LEG.top, LEG.size, [sx * legX, LEG.top / 2, sz * legZ], white));
  // The floor sits down in the basin, so it is a little darker than an open top.
  body.push(box(W - 0.08, FLOOR.y1 - FLOOR.y0, D - 0.08, [0, (FLOOR.y0 + FLOOR.y1) / 2, 0], new THREE.Color(0.62, 0.62, 0.62)));
  for (const sz of [-1, 1]) body.push(box(W, wallH, WALL, [0, wallY, sz * (D / 2 - WALL / 2)], white));
  for (const sx of [-1, 1]) body.push(box(WALL, wallH, D - WALL * 2, [sx * (W / 2 - WALL / 2), wallY, 0], white));
  const bodyGeo = own(mergeGeometries(body)!);
  body.forEach((g) => g.dispose());
  const bodyMap = own(canvasTexture(woodCanvas(pal.base, pal.dark, pal.top, feed === 'hay' ? 91 : 93), false, true));
  const bodyMat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ map: bodyMap, vertexColors: true })));
  solid(new THREE.Mesh(bodyGeo, bodyMat));

  const rimY = (RIM.y0 + RIM.y1) / 2;
  const rimH = RIM.y1 - RIM.y0;
  const rimZ = D / 2 + RIM.over - RIM.depth / 2;
  const rim: THREE.BufferGeometry[] = [];
  for (const sz of [-1, 1]) rim.push(box(W + RIM.over * 2, rimH, RIM.depth, [0, rimY, sz * rimZ], white));
  // The end planks fit between the long ones, so no two tops overlap.
  for (const sx of [-1, 1]) rim.push(box(RIM.depth, rimH, D + RIM.over * 2 - RIM.depth * 2, [sx * (W / 2 + RIM.over - RIM.depth / 2), rimY, 0], white));
  // A thin darker lip under the outer edge reads as a bevel.
  for (const sz of [-1, 1]) rim.push(box(W + RIM.over * 2 - 0.02, 0.025, 0.03, [0, RIM.y0 - 0.0125, sz * (D / 2 + RIM.over - 0.015)], new THREE.Color(0.7, 0.7, 0.7)));
  const rimGeo = own(mergeGeometries(rim)!);
  rim.forEach((g) => g.dispose());
  const rimMap = own(canvasTexture(woodCanvas(pal.top, pal.base, pal.top, feed === 'hay' ? 95 : 97), false, true));
  const rimMat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ map: rimMap, vertexColors: true })));
  solid(new THREE.Mesh(rimGeo, rimMat));

  // ── Iron bolts at the corners of the long walls ──
  const iron = new THREE.Color(IRON);
  const bolts: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.36, 0.6]) {
    bolts.push(box(0.07, 0.07, 0.03, [sx * (W / 2 - 0.1), y, sz * (D / 2 + 0.012)], iron));
  }
  const boltGeo = own(mergeGeometries(bolts)!);
  bolts.forEach((g) => g.dispose());
  const plainMat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ vertexColors: true })));
  solid(new THREE.Mesh(boltGeo, plainMat));

  // ── Rope with bunting across the front ──
  const ropeZ = D / 2 + RIM.over + 0.03;
  const ropeEnd = W / 2 - 0.14;
  const ropeTop = 0.74;
  const sag = 0.2;
  const ropeY = (x: number) => ropeTop - sag * (1 - (x / ropeEnd) ** 2);
  const ropePts = Array.from({ length: 13 }, (_, i) => {
    const x = -ropeEnd + (ropeEnd * 2 * i) / 12;
    return new THREE.Vector3(x, ropeY(x), ropeZ);
  });
  const ropeGeo = own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 24, 0.018, 4, false));
  const ropeMat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ color: ROPE })));
  solid(new THREE.Mesh(ropeGeo, ropeMat));

  const flagPos: number[] = [];
  const flagCol: number[] = [];
  [-0.6, -0.2, 0.2, 0.6].forEach((t, i) => {
    const x = t * ropeEnd;
    const half = 0.12;
    const col = new THREE.Color(BUNTING[i % 2]);
    const a = [x - half, ropeY(x - half), ropeZ + 0.004];
    const b = [x + half, ropeY(x + half), ropeZ + 0.004];
    const tip = [x, ropeY(x) - 0.27, ropeZ + 0.012];
    flagPos.push(...a, ...tip, ...b);
    for (let k = 0; k < 3; k++) flagCol.push(col.r, col.g, col.b);
  });
  const flagGeo = own(new THREE.BufferGeometry());
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute(flagPos, 3));
  flagGeo.setAttribute('color', new THREE.Float32BufferAttribute(flagCol, 3));
  flagGeo.computeVertexNormals();
  const flagMat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  solid(new THREE.Mesh(flagGeo, flagMat));

  // ── Contact shadow ──
  const shadowGeo = own(new THREE.PlaneGeometry(W + 0.7, D + 0.7));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMap = own(canvasTexture(shadowCanvas(), true, false));
  const shadowMat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }), { unlit: true }));
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.position.y = 0.02;
  shadow.renderOrder = -1;
  group.add(shadow);

  // ── The heap of feed ──
  const moundGeo = new THREE.PlaneGeometry(INNER_W, INNER_D, MOUND_SEG.x, MOUND_SEG.z);
  moundGeo.rotateX(-Math.PI / 2);
  const pos = moundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const [x, z] = [pos.getX(i), pos.getZ(i)];
    // Edge points stay on the basin so there is never a gap at the walls.
    const edge = Math.abs(Math.abs(x) - INNER_W / 2) < 1e-4 || Math.abs(Math.abs(z) - INNER_D / 2) < 1e-4;
    pos.setY(i, edge ? 0 : moundHeight(x, z));
  }
  // Facets: each triangle gets its own normal, and a little shade from it so the heap reads as soft low-poly hills.
  const faceted = own(moundGeo.toNonIndexed());
  moundGeo.dispose();
  faceted.computeVertexNormals();
  const normals = faceted.attributes.normal as THREE.BufferAttribute;
  const sun = new THREE.Vector3(-0.35, 0.85, 0.4).normalize();
  const shades = new Float32Array(normals.count * 3);
  for (let i = 0; i < normals.count; i++) {
    const lit = normals.getX(i) * sun.x + normals.getY(i) * sun.y + normals.getZ(i) * sun.z;
    shades.fill(0.72 + 0.34 * Math.max(0, lit), i * 3, i * 3 + 3);
  }
  faceted.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  const moundMap = own(canvasTexture(feed === 'hay' ? hayCanvas() : leafCanvas(), true, false));
  const moundMat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ map: moundMap, vertexColors: true })));
  const mound = solid(new THREE.Mesh(faceted, moundMat));

  // ── Produce poked into the heap ──
  const pieceGeo = own(new THREE.PlaneGeometry(1, 1));
  pieceGeo.translate(0, 0.5, 0);
  const pieceMats = new Map<TroughPieceId, THREE.MeshBasicMaterial>();
  const pieces: { mesh: THREE.Mesh; def: Piece; width: number }[] = [];
  const propsGroup = new THREE.Group();
  group.add(propsGroup);
  for (const def of PIECES[feed]) {
    const tex = opts.pieceTextures[def.id];
    if (!tex) continue;
    let mat = pieceMats.get(def.id);
    if (!mat) {
      mat = own(opts.lightPatch(new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.35, side: THREE.DoubleSide })));
      pieceMats.set(def.id, mat);
    }
    const img = tex.image as { width?: number; height?: number } | null;
    const aspect = img?.width && img.height ? img.width / img.height : PIECE_ASPECT[def.id];
    const mesh = new THREE.Mesh(pieceGeo, mat);
    mesh.rotation.z = def.tilt;
    mesh.layers.enable(MIRROR_LAYER);
    propsGroup.add(mesh);
    pieces.push({ mesh, def, width: def.size * aspect });
  }

  // ── Click target ──
  const pickGeo = own(new THREE.BoxGeometry(4.4, 1.15, 2.0));
  const pickMat = own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
  const pickMesh = new THREE.Mesh(pickGeo, pickMat);
  pickMesh.position.set(0, 0.58, 0);
  // Rays hit invisible meshes too; hiding it saves a draw call.
  pickMesh.visible = false;
  group.add(pickMesh);

  let shown = Number.NaN;
  const setFill = (raw: number) => {
    const share = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
    if (share === shown) return;
    shown = share;
    const full = share > 0;
    mound.visible = full;
    propsGroup.visible = full && share >= PIECES_FROM;
    if (!full) return;
    const pose = moundPose(share);
    mound.position.y = pose.y;
    mound.scale.y = pose.scale;
    // A low heap shows smaller pieces sitting deeper in it.
    const grow = 0.7 + 0.3 * Math.min(1, (share - PIECES_FROM) / 0.6);
    for (const p of pieces) {
      const h = p.def.size * grow;
      const surface = pose.y + moundHeight(p.def.x, p.def.z) * pose.scale;
      p.mesh.scale.set(p.width * grow, h, 1);
      p.mesh.position.set(p.def.x, surface - h * 0.32, p.def.z);
    }
  };
  setFill(0);

  return {
    group,
    pickMesh,
    setFill,
    dispose() {
      group.removeFromParent();
      for (const o of owned) o.dispose();
      owned.length = 0;
    },
  };
}
