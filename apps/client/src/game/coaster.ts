import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// One static draw for the coaster. The navigation grid supplies the walkable planks at sea.
export function buildCoaster(atSea: boolean) {
  const parts: T.BufferGeometry[] = [];
  const timber = 0x713720, pine = 0xb86b36, ink = 0x44253a, gold = 0xf3b952, cloth = 0xffeaca, blue = 0x235584;
  function part(geo: T.BufferGeometry, c: number, x: number, y: number, z: number, rz = 0, ry = 0, rx = 0) {
    const a = geo.index ? geo.toNonIndexed() : geo;
    a.deleteAttribute('uv');
    a.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
    const colors = new Float32Array(a.attributes.position.count * 3), color = new T.Color(c);
    const n = a.attributes.normal, shade = new T.Color();
    for (let i = 0; i < n.count; i++) {
      const light = .75 + .29 * n.getY(i) + .12 * n.getZ(i) - .19 * n.getX(i);
      shade.copy(color).multiplyScalar(light).toArray(colors, i * 3);
    }
    a.setAttribute('color', new T.BufferAttribute(colors, 3)); parts.push(a);
  }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, r = 0, ry = 0) => part(new T.BoxGeometry(w, h, d), c, x, y, z, r, ry);
  const post = (x: number, y: number, z: number, r: number, h: number, c: number) => part(new T.CylinderGeometry(r, r, h, 10), c, x, y, z);
  function beam(x: number, y: number, z: number, u: number, v: number, w: number, r: number, c: number) {
    const dir = new T.Vector3(u - x, v - y, w - z);
    const geo = new T.CylinderGeometry(r, r, dir.length(), 7);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()));
    part(geo, c, (x + u) / 2, (y + v) / 2, (z + w) / 2);
  }
  for (let i = -8; i < 10; i++) {
    const half = i < 7 ? 4 : i < 9 ? 3 : 2;
    box(i + .5, -.29, 0, 1, .55, half * 2, timber);
    if (!atSea) box(i + .5, 0, 0, .98, .09, half * 2, i % 2 ? pine : 0xca814a);
    for (const sign of [-1, 1]) {
      const z = sign * half;
      box(i + .5, -.23, z, 1, .36, .13, blue);
      box(i + .5, -.08, z, 1, .055, .16, gold);
      box(i + .5, .13, z, 1, .24, .19, pine);
      if (i % 2 === 0 || i >= 7) {
        post(i, .3, z, .13, .94, timber); post(i, .74, z, .15, .11, gold);
      }
      if (i < 7) box(i + .5, .55, z, 1, .095, .11, timber);
    }
  }
  box(-8, .14, 0, .21, .28, 8, pine); box(10, .16, 0, .25, .45, 4, pine);
  beam(9, .15, 0, 12, 1.9, 0, .16, timber);
  post(0, 4, -2, .22, 8, timber);
  for (const y of [1, 1.2, 5.4, 6, 7.9]) post(0, y, -2, .24, .12, gold);
  beam(-4, 6, -2, 4, 6, -2, .13, pine);
  for (let i = -7; i <= 7; i++) {
    const t = 1 - (i / 8) ** 2;
    box(i * .48, 5.67 - .09 * t, -2, .49, .53 + .22 * t, .63, i % 3 ? cloth : blue);
    if (i % 3 === 0) box(i * .48, 5.64, -2, .075, 1, .69, timber);
  }
  for (const x of [-7, 7]) beam(0, 7.45, -2, x, .45, -3.85, .045, ink);
  for (let j = 0; j < 9; j++)box(j * .32 + .17, 7.34 + .12 * Math.sin(j * .8), -2, .33, 1 - j * .07, .12, j === 3 ? gold : blue);
  for (const x of [-6.6, -5.55, -4.5]) {
    post(x, .61, -2, .52, 1.16, pine);
    for (const y of [.2, .94]) post(x, y, -2, .54, .095, ink);
    post(x, 1.21, -2, .47, .06, 0xe2a25d);
  }
  // Bound cargo, brass mast shoe, a coil of line, and laced blue pennants on the rails.
  for (const y of [.12, .38, .48, 1.35, 1.5, 2.6]) post(0, y, -2, .28, .086, y === .38 ? gold : ink);
  for (let j = 0; j < 5; j++)post(0, 2.1 + j * .076, -2, .245, .072, 0xefbd6f);
  for (const x of [-7, -5, 1, 3, 5]) {
    box(x, .28, -3.94, 1.45, .49, .075, blue);
    box(x, .095, -3.88, 1.44, .058, .03, gold);
    box(x, .31, -3.87, .22, .22, .05, gold, Math.PI / 4);
    beam(x - 1, .74, -4, x, .51, -4, .043, cloth);
    beam(x, .51, -4, x + 1, .74, -4, .043, cloth);
  }
  for (let j = 0; j < 3; j++) {
    const x = 4.5 + j * .87;
    box(x, .47, -3, .82, .81, .79, pine);
    for (const a of [-1, 1]) {
      box(x + a * .33, .47, -2.585, .078, .81, .061, timber);
      box(x, .47 + a * .34, -2.572, .82, .087, .064, timber);
      box(x, .47, -2.59, .083, .88, .059, timber, a * .74);
    }
  }
  for (let i = 0; i < 5; i++)part(new T.TorusGeometry(.4, .06, 6, 18), 0xe0b372, -6.6, 1.31 + i * .075, -2, 0, 0, Math.PI / 2);
  for (const x of [-7.75, 7.75]) {
    post(x, 1, -2.8, .085, 2, timber); post(x, 2, -2.8, .23, .48, 0xffda78);
    part(new T.ConeGeometry(.37, .38, 6), blue, x, 2.4, -2.8);
  }
  if (atSea) {
    for (const [x, z] of [[-19, -21], [25, -15], [-25, 16], [15, 28]]) {
      for (let k = -2; k <= 2; k++)part(new T.ConeGeometry(3, 6 - Math.abs(k) * 1.3, 6), 0x527987, x + k * 1.7, 0, z + Math.sin(k));
      if (x === -19) {
        post(x, 4, z, 1, 7, cloth); post(x, 5, z, 1.02, 1.2, 0xb04335);
        post(x, 8, z, 1.25, 1.3, gold); part(new T.ConeGeometry(1.8, 2, 8), blue, x, 9.6, z);
      }
    }
  }
  const mesh = new T.Mesh(mergeGeometries(parts), new T.MeshBasicMaterial({ vertexColors: true }));
  if (!atSea) { mesh.scale.set(.52, .7, .52); mesh.rotation.y = Math.PI / 2; mesh.position.set(-5.8, 0, 4) }
  return mesh;
}
