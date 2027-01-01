/** Whole fruit and vegetables as closed solids that the knife goes through, wherever it is drawn. */
import * as THREE from 'three';
import { split, type Piece } from './kitchenCuts';
import type { Stroke } from './restaurantGame';

export type Produce = 'tomato' | 'strawberry' | 'potato' | 'cap' | 'stem' | 'mozzarella';
/** Outline from one end of the axis to the other: distance from it, place along it. */
const OUTLINE: Record<Produce, readonly (readonly [number, number])[]> = {
  tomato: Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [0.47 * Math.sin(a) ** 0.92, -0.37 * Math.cos(a)] as const; }),
  strawberry: [[0, -0.5], [0.07, -0.485], [0.16, -0.42], [0.25, -0.29], [0.325, -0.12], [0.36, 0.05], [0.35, 0.18], [0.29, 0.28], [0.18, 0.335], [0, 0.35]],
  potato: Array.from({ length: 15 }, (_, i) => { const a = Math.PI * i / 14; return [0.4 * Math.sin(a) ** 0.86, -0.62 * Math.cos(a)] as const; }),
  mozzarella: Array.from({ length: 15 }, (_, i) => { const a = Math.PI * i / 14; return [0.5 * Math.sin(a) ** 0.8, -0.38 * Math.cos(a)] as const; }),
  cap: [[0, -0.02], [0.4, -0.02], [0.47, 0.03], [0.46, 0.12], [0.4, 0.23], [0.28, 0.32], [0.14, 0.37], [0, 0.385]],
  stem: [[0, -0.36], [0.13, -0.36], [0.17, -0.33], [0.15, -0.1], [0.16, 0], [0, 0]],
};
/** Which way the axis lies on the board: a potato from side to side, a mushroom with its cap away from the cook. The rest stands. */
const LYING: Partial<Record<Produce, 'x' | 'z'>> = { strawberry: 'z', potato: 'x', cap: 'z', stem: 'z' };
const AROUND = 30;

const turn = (kind: Produce, [r, h]: readonly [number, number], a: number) =>
  LYING[kind] === 'z' ? new THREE.Vector3(r * Math.sin(a), r * Math.cos(a), -h) : LYING[kind] === 'x' ? new THREE.Vector3(h, r * Math.cos(a), r * Math.sin(a)) : new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a));

/** The whole thing round the origin, every face looking outwards. */
export function whole(kind: Produce): Piece {
  const line = OUTLINE[kind], piece: Piece = [];
  for (let i = 0; i < line.length - 1; i++) for (let k = 0; k < AROUND; k++) {
    const a = k / AROUND * Math.PI * 2, b = (k + 1) / AROUND * Math.PI * 2;
    const wall = [turn(kind, line[i], a), turn(kind, line[i], b), turn(kind, line[i + 1], b), turn(kind, line[i + 1], a)]
      .filter((p, j, all) => p.distanceToSquared(all[(j + 1) % 4]) > 1e-12);
    if (wall.length < 3) continue;
    const n = new THREE.Vector3().subVectors(wall[1], wall[0]).cross(new THREE.Vector3().subVectors(wall[2], wall[0]));
    const middle = wall.reduce((sum, p) => sum.add(p), new THREE.Vector3());
    if (n.dot(middle) < 0) wall.reverse();
    piece.push({ wall, inside: false });
  }
  return piece;
}

/** Cuts every piece the stroke crosses, given round the same origin. */
export const cut = (pieces: readonly Piece[], stroke: Stroke) => pieces.flatMap((p) => split(p, stroke));

/** Rounded skin and flat cut faces of some pieces as one shape; `flesh` is 1 on a cut face. */
export function solidGeometry(kind: Produce, piece: Piece) {
  const line = OUTLINE[kind], lies = LYING[kind], pos: number[] = [], normal: number[] = [], flesh: number[] = [];
  const skin = (p: THREE.Vector3, out: THREE.Vector3) => {
    // The slope of the outline here, so the skin is smooth however few faces it has.
    const h = lies === 'z' ? -p.z : lies ? p.x : p.y, x = lies === 'x' ? p.z : p.x, y = lies ? p.y : p.z, r = Math.hypot(x, y);
    let i = 0;
    while (i < line.length - 2 && line[i + 1][1] < h - 1e-6) i++;
    const slope = (k: number) => {
      const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)];
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    };
    const span = line[i + 1][1] - line[i][1], t = span > 1e-6 ? Math.min(1, Math.max(0, (h - line[i][1]) / span)) : r / (line[i + 1][0] || 1);
    const angle = slope(i) + (slope(i + 1) - slope(i)) * t, side = Math.sin(angle), up = -Math.cos(angle);
    const [cx, cy] = r > 1e-5 ? [x / r, y / r] : [0, 0];
    // At either tip there is no sideways direction; the skin faces along the axis.
    const along = r > 1e-5 ? up : Math.sign(h - (line[0][1] + line[line.length - 1][1]) / 2);
    return (lies === 'z' ? out.set(cx * side, cy * side, -along) : lies ? out.set(along, cy * side, cx * side) : out.set(cx * side, along, cy * side)).normalize();
  };
  const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const { wall, inside } of piece) {
    n.set(0, 0, 0);
    for (let i = 1; i < wall.length - 1; i++) n.add(a.subVectors(wall[i], wall[0]).cross(b.subVectors(wall[i + 1], wall[0])));
    n.normalize();
    const flat = n.clone();
    for (let i = 1; i < wall.length - 1; i++) for (const p of [wall[0], wall[i], wall[i + 1]]) {
      pos.push(p.x, p.y, p.z);
      if (!inside) skin(p, n);
      normal.push(...(inside ? flat : n).toArray());
      flesh.push(inside ? 1 : 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('flesh', new THREE.Float32BufferAttribute(flesh, 1));
  return geo;
}
export function middleOf(piece: Piece) {
  return new THREE.Box3().setFromPoints(piece.flatMap((f) => f.wall)).getCenter(new THREE.Vector3());
}
