import * as THREE from 'three';
import { ghostFire } from './spiritGrasp';

/**
 * The priest's spirit hand: a hollow glove of wrapped cloth with four pointed digits, open at the wrist,
 * where its wrapping comes loose and floats. Hand space, in combat px: +x to the fingertips, -y out of the palm,
 * +z to the thumb. The skin is one closed surface around all digits, taken from a distance field once and kept.
 */

type V3 = readonly [number, number, number];
interface Digit { base: V3; dir: V3; axis: V3; lengths: V3; radii: readonly [number, number, number, number] }

const unit = ([x, y, z]: V3): V3 => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const digit = (base: V3, dir: V3, axis: V3, lengths: V3, radii: Digit['radii']): Digit => ({ base, dir: unit(dir), axis: unit(axis), lengths, radii });

/** Three long fingers and a thumb. `axis`: a positive curl closes the digit toward the palm. */
const DIGITS: readonly Digit[] = [
  digit([35, 1, -14], [1, 0, -0.24], [0.24, 0, 1], [22, 19, 23], [6.4, 5.2, 4.2, 2.2]),
  digit([39, 2, 0], [1, 0, 0.0], [0, 0, 1], [25, 21, 26], [6.7, 5.4, 4.4, 2.2]),
  digit([35, 1, 14], [1, 0, 0.26], [-0.26, 0, 1], [22, 19, 24], [6.4, 5.2, 4.2, 2.2]),
  digit([12, -1, 13], [0.62, -0.12, 0.8], [-0.62, 0.45, 0.62], [18, 17, 21], [6.6, 5.2, 4.2, 2.2]),
];
export const DIGIT_COUNT = DIGITS.length;

const WRIST = { y: 8.5, z: 11.5 };
const PALM_END = 40;

/** Bends every digit at its three joints by `curls[digit]` (radians), from the tip inward. */
const BEND = /* glsl */ `
  attribute vec4 joint;
  uniform vec3 pivots[${DIGIT_COUNT * 3}];
  uniform vec3 axes[${DIGIT_COUNT}];
  uniform vec3 curls[${DIGIT_COUNT}];
  vec3 spin(vec3 v, vec3 k, float a) {
    float c = cos(a), s = sin(a);
    return v*c + cross(k,v)*s + k*dot(k,v)*(1.-c);
  }
  void bend(inout vec3 p, inout vec3 n) {
    int f = int(joint.x+.5);
    for (int j = 2; j >= 0; j--) {
      float a = -curls[f][j]*joint[j+1];
      vec3 pivot = pivots[f*3+j];
      p = pivot + spin(p-pivot,axes[f],a);
      n = spin(n,axes[f],a);
    }
  }
`;

const jointAt = (d: Digit, j: number) => {
  const along = d.lengths.slice(0, j).reduce((a, b) => a + b, 0);
  return new THREE.Vector3(...d.base).addScaledVector(new THREE.Vector3(...d.dir), along);
};
const PIVOTS = DIGITS.flatMap((d) => [0, 1, 2].map((j) => jointAt(d, j)));
const AXES = DIGITS.map((d) => new THREE.Vector3(...d.axis));

/** Where a point `back` px behind the tip of a digit is, for the given curls (the same bend as the shader's). */
export function digitPoint(index: number, curls: THREE.Vector3, back: number, out: THREE.Vector3): THREE.Vector3 {
  const d = DIGITS[index];
  out.copy(jointAt(d, 3)).addScaledVector(new THREE.Vector3(...d.dir), -back);
  for (let j = 2; j >= 0; j--) out.sub(PIVOTS[index * 3 + j]).applyAxisAngle(AXES[index], -curls.getComponent(j)).add(PIVOTS[index * 3 + j]);
  return out;
}

/** The same bend for any point of the skin, as the shader does it. */
function bent(p: THREE.Vector3, joint: readonly number[], curls: readonly THREE.Vector3[]): THREE.Vector3 {
  const f = joint[0];
  for (let j = 2; j >= 0; j--) p.sub(PIVOTS[f * 3 + j]).applyAxisAngle(AXES[f], -curls[f].getComponent(j) * joint[j + 1]).add(PIVOTS[f * 3 + j]);
  return p;
}

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** Distance to the hand's skin and the digit it is nearest to. */
function handField(x: number, y: number, z: number): [number, number] {
  // a flat cone that widens from the wrist to the knuckles, closed there by a round end
  const t = Math.min(1, Math.max(0, x / PALM_END));
  const ry = WRIST.y + 1.2 * Math.sin(t * Math.PI) - 1.4 * t;
  const rz = WRIST.z + 9.5 * t ** 0.8;
  const over = Math.max(0, x - PALM_END + 6);
  let d = (Math.hypot(y / ry, z / rz, over / 8) - 1) * Math.min(ry, rz);
  let near = 1, best = Infinity;
  for (let i = 0; i < DIGITS.length; i++) {
    const { base, dir, lengths, radii } = DIGITS[i];
    const px = x - base[0], py = y - base[1], pz = z - base[2];
    const along = px * dir[0] + py * dir[1] + pz * dir[2];
    const total = lengths[0] + lengths[1] + lengths[2];
    const s = Math.min(total, Math.max(0, along));
    let r: number;
    if (s < lengths[0]) r = THREE.MathUtils.lerp(radii[0], radii[1], s / lengths[0]);
    else if (s < lengths[0] + lengths[1]) r = THREE.MathUtils.lerp(radii[1], radii[2], (s - lengths[0]) / lengths[1]);
    else r = THREE.MathUtils.lerp(radii[2], radii[3], (s - lengths[0] - lengths[1]) / lengths[2]);
    // bony joints
    for (const knot of [lengths[0], lengths[0] + lengths[1]]) r += 0.9 * Math.exp(-(((s - knot) / 3.4) ** 2));
    const dist = Math.hypot(px - dir[0] * s, py - dir[1] * s, pz - dir[2] * s) - r;
    if (dist < best) {
      best = dist;
      near = i;
    }
    d = smin(d, dist, 6);
  }
  return [d, near];
}

let kept: THREE.BufferGeometry | null = null;

/** Naive surface nets over the field; the wrist end is left open, so that the inside can be seen. */
function handGeometry(): THREE.BufferGeometry {
  if (kept) return kept;
  const step = 1.7;
  const min = [-4, -17, -37], size = [122, 34, 106].map((s) => Math.ceil(s / step) + 1);
  const [nx, ny, nz] = size;
  const field = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    field[id(i, j, k)] = handField(min[0] + i * step, min[1] + j * step, min[2] + k * step)[0];

  const pos: number[] = [], joint: number[] = [], index: number[] = [];
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) {
      if (c & bit) continue;
      const e = c | bit;
      const a = field[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))], b = field[id(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2))];
      if (a < 0 === b < 0) continue;
      const u = a / (a - b);
      sx += (c & 1) + (bit === 1 ? u : 0);
      sy += ((c >> 1) & 1) + (bit === 2 ? u : 0);
      sz += (c >> 2) + (bit === 4 ? u : 0);
      n++;
    }
    if (!n) continue;
    cell[id(i, j, k)] = pos.length / 3;
    const p = new THREE.Vector3(min[0] + (i + sx / n) * step, min[1] + (j + sy / n) * step, min[2] + (k + sz / n) * step);
    const f = handField(p.x, p.y, p.z)[1];
    const { base, dir, lengths } = DIGITS[f];
    const from = new THREE.Vector3(...base), along = new THREE.Vector3(...dir);
    const s = p.clone().sub(from).dot(along);
    const last = lengths[0] + lengths[1], total = last + lengths[2];
    if (s > last) {
      // the grid cannot hold a point: draw the round end out to one
      const u = Math.min(1, (s - last) / (lengths[2] + 2.2));
      const axis = from.clone().addScaledVector(along, s);
      p.sub(axis).multiplyScalar(1 - u ** 1.6).add(axis.addScaledVector(along, (total - last - 2.2) * 0.12 * u * u));
    }
    pos.push(p.x, p.y, p.z);
    const past = (at: number) => THREE.MathUtils.smoothstep(s, at - 4.5, at + 4.5);
    joint.push(f, past(0), past(lengths[0]), past(last));
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (Math.min(a, b, c, d) < 0 || [a, b, c, d].some((v) => pos[v * 3] < 0)) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = field[id(i, j, k)] < 0;
    if (here !== field[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !here);
    if (here !== field[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !here);
    if (here !== field[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !here);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('joint', new THREE.Float32BufferAttribute(joint, 4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return (kept = geo);
}

/** `count` points spread over the skin. `at(curls)`: where it is in hand space; `along`: its x while the hand lies flat. */
export function skinPoints(count: number) {
  const geo = handGeometry();
  const pos = geo.getAttribute('position'), joint = geo.getAttribute('joint');
  const step = pos.count / count;
  return Array.from({ length: count }, (_, i) => {
    const k = Math.floor((i + 0.5) * step);
    const rest = new THREE.Vector3().fromBufferAttribute(pos, k);
    const j = [joint.getX(k), joint.getY(k), joint.getZ(k), joint.getW(k)];
    return { along: rest.x, at: (curls: readonly THREE.Vector3[]) => bent(rest.clone(), j, curls) };
  });
}

export interface HandUniforms {
  clock: { value: number };
  /** 0: burnt away, 1: whole */
  fade: { value: number };
  /** flares up at the moment of the hit */
  bite: { value: number };
  /** 1: the hand burns in holy light instead of its own fire */
  purge?: { value: number };
  /** 1: crumbles from the fingertips down instead of from the wrist up */
  tipsFirst?: { value: number };
}

const SKIN_VS = /* glsl */ `
  ${BEND}
  varying vec3 vRest, vNormal, vEye;
  void main() {
    vRest = position;
    vec3 p = position, n = normal;
    bend(p,n);
    vec4 eye = modelViewMatrix * vec4(p,1.);
    vEye = -eye.xyz;
    vNormal = normalMatrix * n;
    gl_Position = projectionMatrix * eye;
  }
`;

// Black in the middle of the hand and where the cloth faces us, green toward its rims, the tips and the wrist,
// with the same fire colours as 악령의 손아귀.
const SKIN_FS = /* glsl */ `
  varying vec3 vRest, vNormal, vEye;
  uniform float purge, tipsFirst;
  #ifdef ARM
  varying float lit_;
  #endif
  ${ghostFire}
  void main() {
    float torn = grain(vRest.xz*.21 + vRest.y*.17);
    // the cloth ends in rags at the wrist, and burns from there
    float whole = fade*1.5 - .25 - torn*.6 + (vRest.x-40.)*mix(.004,-.007,tipsFirst);
    #ifndef ARM
    if (vRest.x < 1.5+torn*6.) discard;
    #endif
    if (whole < 0.) discard;

    float rim = pow(1.-abs(dot(normalize(vNormal),normalize(vEye))),1.5);
    #ifdef ARM
    // lit again from below, where it comes out of the rift
    float away = .16 + .55*lit_;
    #else
    float away = smoothstep(14.,82.,length(vRest-vec3(25.,0.,2.)));
    #endif
    // slanted windings, each lying over the next
    float wind = (vRest.x + .5*vRest.z + (grain(vRest.zx*.13)-.5)*7.)/11.;
    float turn = floor(wind), e = fract(wind);
    float gap = .34*step(.42,hash21(vec2(turn,7.)))*(1.-smoothstep(18.,40.,vRest.x));
    bool inside = !gl_FrontFacing;
    if (!inside && e > 1.-gap*smoothstep(.25,.6,grain(vec2(turn*3.1,vRest.z*.16)))) discard;

    float smoke = grain(vRest.xz*.12 + vec2(-clock*1.7,vRest.y*.2));
    float lip = 1.-smoothstep(.0,.16,e);
    float under = smoothstep(.72,1.,e);
    float light = .5+.5*normalize(vNormal).y;
    float heat = -.02 + .50*rim + .34*away + .24*smoke*(.25+.75*away) + .12*light + lip*(.07+.16*max(rim,away)) - .18*under + .12*bite;
    float a = mix(.96,.72,clamp(max(rim,away*.8),0.,1.));
    if (inside) {
      heat = .02 + .20*rim*smoothstep(26.,0.,vRest.x) + .08*smoke;
      a = .93;
    }
    vec3 color = fireColor(heat);
    float ember = (1.-smoothstep(0.,.13,whole))*(1.-smoothstep(.85,1.,fade));
    color = mix(color,fireColor(1.05),ember);
    // from the fingers down
    float holy = smoothstep(0.,.35,purge*1.5-(1.-vRest.x/105.)+(torn-.5)*.3);
    // white inside, gold where it ends and in the folds
    vec3 lit = mix(vec3(1.,.96,.84),vec3(1.,.52,.12),clamp(smoothstep(.06,.5,rim)+.75*under+.35*smoke-.10*light,0.,1.));
    color = mix(color,inside ? vec3(.80,.36,.08) : lit,holy);
    // a bright front runs ahead of it, so that green and gold never mix to grey
    color = mix(color,vec3(1.,.86,.55),4.*holy*(1.-holy));
    gl_FragColor = vec4(color,a);
  }
`;

const STRIPS = 4;
const STRIP_ROWS = 44;
export const HAND_PAST = 6;
/** How far behind in time the end of a loose strip follows the hand. */
const STRIP_LAG_SEC = 0.2;

function stripGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let s = 0; s < STRIPS; s++) for (let row = 0; row <= STRIP_ROWS; row++) for (const side of [-1, 1]) {
    const k = pos.length / 3;
    pos.push(s, side, 0);
    uv.push(row / STRIP_ROWS, side * 0.5 + 0.5);
    if (row && side > 0) index.push(k - 3, k - 2, k, k - 3, k, k - 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

const STRIP_VS = /* glsl */ `
  uniform mat4 past[${HAND_PAST}];
  uniform float clock, loose;
  varying vec2 vUv;
  varying float vStrip;
  vec3 line(float s, float id) {
    float turn = id*${((Math.PI * 2) / STRIPS).toFixed(4)} + s*(4.3+id*.6) + clock*.5*s;
    float open = s*s*(3.-2.*s);
    float r = 1. + open*(1.7+.45*sin(id*2.3)+loose*1.3);
    float wave = sin(clock*4.2 + s*8. + id*2.1)*s;
    return vec3(7.-s*(38.+id*7.+loose*20.), (cos(turn)*r+wave*.22)*${WRIST.y.toFixed(1)}*1.12, (sin(turn)*r+wave*.16)*${WRIST.z.toFixed(1)}*1.05);
  }
  void main() {
    vUv = uv;
    vStrip = position.x;
    float s = uv.x;
    vec3 p = line(s,position.x);
    float w = 8.6*(1.-.45*s)*sqrt(max(0.,1.-pow(s,4.)));
    p += position.y*w*normalize(vec3(1.,.28*sin(s*6.+position.x),.28*cos(s*5.)));
    float at = s*float(${HAND_PAST - 1});
    int k = min(int(at),${HAND_PAST - 2});
    vec3 q = mix((past[k]*vec4(p,1.)).xyz,(past[k+1]*vec4(p,1.)).xyz,at-float(k));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q,1.);
  }
`;

const STRIP_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vStrip;
  uniform float purge;
  ${ghostFire}
  void main() {
    float s = vUv.x, across = abs(vUv.y*2.-1.);
    float n = grain(vec2(s*9.+vStrip*5.,vUv.y*2.2)-vec2(clock*1.1,0.));
    float whole = fade*1.6 - .3 - n*.6 - s*.25*(1.-fade);
    float worn = 1.06 - across - (n-.35)*.5*smoothstep(.35,1.,s);
    float d = min(whole,worn);
    if (d < 0.) discard;
    float heat = .30 + .26*smoothstep(.45,1.,across) + .22*s + .26*n + .10*bite;
    if (!gl_FrontFacing) heat = heat*.55;
    vec3 color = mix(fireColor(heat),mix(vec3(1.,.95,.80),vec3(1.,.52,.12),smoothstep(.35,.95,across)),smoothstep(.55,1.,purge));
    gl_FragColor = vec4(color,coverage(d)*mix(.94,.42,smoothstep(.3,1.,s)));
  }
`;

/** A forearm in the same wrapping: `position` is how far along it is (0 root, 1 wrist) and the angle around it. */
const ARM_VS = /* glsl */ `
  uniform vec3 way[4];
  uniform vec3 thumb;
  uniform float scale;
  varying vec3 vRest, vNormal, vEye;
  varying float lit_;
  void main() {
    float k = position.x, a = position.y, h = 1.-k;
    vec3 c = h*h*h*way[0]+3.*h*h*k*way[1]+3.*h*k*k*way[2]+k*k*k*way[3];
    vec3 t = normalize(h*h*(way[1]-way[0])+2.*h*k*(way[2]-way[1])+k*k*(way[3]-way[2])+vec3(0.,.001,0.));
    vec3 side = normalize(thumb-t*dot(thumb,t));
    vec3 up = cross(side,t);
    // it thickens toward the root, with a bony elbow on the way
    float r = scale*(mix(1.5,.93,smoothstep(0.,1.,k))+.20*exp(-pow((k-.50)/.09,2.)));
    vec2 o = vec2(cos(a)*${WRIST.y.toFixed(1)},sin(a)*${WRIST.z.toFixed(1)});
    vec3 p = c+(up*o.x+side*o.y)*r;
    float long_ = length(way[3]-way[2])+length(way[2]-way[1])+length(way[1]-way[0]);
    vRest = vec3(-h*long_/scale*.85+7.,o.x,o.y);
    lit_ = 1.-smoothstep(4.,95.,p.y);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vEye = -eye.xyz;
    vNormal = normalMatrix*normalize(up*cos(a)/${WRIST.y.toFixed(1)}+side*sin(a)/${WRIST.z.toFixed(1)});
    gl_Position = projectionMatrix*eye;
  }
`;
const ARM = { rows: 36, sides: 22 };
function armGeometry() {
  const pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= ARM.rows; i++) for (let j = 0; j <= ARM.sides; j++) {
    const k = pos.length / 3, w = ARM.sides + 1;
    pos.push(i / ARM.rows, (j / ARM.sides) * Math.PI * 2, 0);
    if (i && j) index.push(k - w - 1, k - w, k, k - w - 1, k, k - 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  return geo;
}

/** The arm that carries a spirit hand out of the ground at `root`. `hand`: the hand's matrix. */
export function createSpiritArm(shared: HandUniforms, root: THREE.Vector3, scale: number) {
  const way = [root.clone(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const thumb = new THREE.Vector3(), fingers = new THREE.Vector3();
  const material = new THREE.ShaderMaterial({
    defines: { ARM: '' },
    uniforms: { purge: { value: 0 }, tipsFirst: { value: 0 }, ...shared, way: { value: way }, thumb: { value: thumb }, scale: { value: scale } },
    vertexShader: ARM_VS, fragmentShader: SKIN_FS, transparent: true, side: THREE.DoubleSide,
  });
  material.userData.graspDepth = true;
  const mesh = new THREE.Mesh(armGeometry(), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    update(hand: THREE.Matrix4) {
      const e = hand.elements;
      fingers.set(e[0], e[1], e[2]).normalize();
      thumb.set(e[8], e[9], e[10]).normalize();
      way[3].set(e[12], e[13], e[14]).addScaledVector(fingers, 7 * scale);
      const far = way[3].distanceTo(root);
      way[1].set(root.x, root.y + far * 0.5, root.z);
      way[2].copy(way[3]).addScaledVector(fingers, -far * 0.42);
      way[2].y = Math.max(way[2].y, 24);
    },
  };
}

export interface SpiritHand {
  group: THREE.Group;
  /** `poseAt(sec)`: the hand's matrix `sec` ago; the loose strips trail behind along it. */
  update(poseAt: (ago: number) => THREE.Matrix4, curls: readonly THREE.Vector3[], loose: number): void;
}

export function createSpiritHand(shared: HandUniforms): SpiritHand {
  const group = new THREE.Group();
  const bent = Array.from({ length: DIGIT_COUNT }, () => new THREE.Vector3());
  const past = Array.from({ length: HAND_PAST }, () => new THREE.Matrix4());
  const looseness = { value: 0 };
  const uniforms = { purge: { value: 0 }, tipsFirst: { value: 0 }, ...shared };
  const part = (geo: THREE.BufferGeometry, material: THREE.ShaderMaterial, order: number) => {
    material.userData.graspDepth = true; // the hand hides its own far side
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  const skin = part(handGeometry(), new THREE.ShaderMaterial({
    uniforms: { ...uniforms, pivots: { value: PIVOTS }, axes: { value: AXES }, curls: { value: bent } },
    vertexShader: SKIN_VS, fragmentShader: SKIN_FS, transparent: true, side: THREE.DoubleSide,
  }), 3);
  skin.matrixAutoUpdate = false;
  part(stripGeometry(), new THREE.ShaderMaterial({
    uniforms: { ...uniforms, past: { value: past }, loose: looseness },
    vertexShader: STRIP_VS, fragmentShader: STRIP_FS, transparent: true, side: THREE.DoubleSide,
  }), 2);
  return {
    group,
    update(poseAt, curls, loose) {
      skin.matrix.copy(poseAt(0));
      skin.matrixWorldNeedsUpdate = true;
      past.forEach((m, i) => m.copy(poseAt((i / (HAND_PAST - 1)) * STRIP_LAG_SEC)));
      curls.forEach((c, i) => bent[i].copy(c));
      looseness.value = loose;
    },
  };
}
