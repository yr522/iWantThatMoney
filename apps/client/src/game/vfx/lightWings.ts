import * as THREE from 'three';
import { LIGHT } from './holyGround';
import { lightShards, type Shard } from './lightShards';

/**
 * A pair of wings made of blades of light: long, level and sharp. They snap open from folded, and in the end break up from
 * the tips into splinters. They face +z; the origin is between them. Units are combat px.
 */

interface Blade { x: number; y: number; z: number; angle: number; long: number; wide: number; bow: number; late: number }
const deg = THREE.MathUtils.degToRad;
const BLADES: readonly Blade[] = [
  // the long ones, from the top down
  ...Array.from({ length: 8 }, (_, i): Blade => {
    const k = i / 7;
    return { x: 9 + k * 15, y: 9 - k * 13, z: -i * 0.35, angle: deg(3 - k * 27), long: 268 - 160 * k ** 0.85, wide: 9 - 2 * k, bow: 20 - 24 * k, late: k * 0.35 };
  }),
  // the short ones that cover their roots
  ...Array.from({ length: 6 }, (_, i): Blade => {
    const k = i / 5;
    return { x: 7 + k * 9, y: 12 - k * 15, z: 2 - i * 0.3, angle: deg(9 - k * 34), long: 136 - 74 * k, wide: 8.5 - 2 * k, bow: 9 - 12 * k, late: 0.1 + k * 0.3 };
  }),
];
const ROWS = 22;
/** how long breaking up takes */
const BREAK_SEC = 0.5;

const profile = (u: number) => Math.min(1, u / 0.16) ** 0.7 * (1 - u) ** 0.62;
const bowed = (b: Blade, u: number) => b.bow * 4 * u * (1 - u) * (0.6 + u * 0.4);

function bladeGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], root: number[] = [], turn: number[] = [], index: number[] = [];
  for (const way of [1, -1]) BLADES.forEach((b, n) => {
    for (let row = 0; row <= ROWS; row++) for (const v of [-1, 0, 1]) {
      const u = row / ROWS;
      const k = pos.length / 3;
      pos.push(u * b.long, bowed(b, u) + v * b.wide * profile(u), 0);
      uv.push(u, v);
      root.push(b.x, b.y, b.z);
      turn.push(b.angle, b.late, way, n);
      if (row && v > -1) index.push(k - 4, k - 3, k, k - 4, k, k - 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('root', new THREE.Float32BufferAttribute(root, 3));
  geo.setAttribute('turn', new THREE.Float32BufferAttribute(turn, 4));
  geo.setIndex(index);
  return geo;
}

const VS = /* glsl */ `
  attribute vec3 root;
  attribute vec4 turn; // angle, how late, which wing, which blade
  uniform float spread;
  varying vec2 vUv;
  varying float vBlade;
  void main() {
    vUv = uv;
    vBlade = turn.w;
    float own = clamp((spread-turn.y*.45)/(1.-turn.y*.45),0.,1.);
    // a little past its place and back
    float e = 1.-exp(-5.5*own)*cos(own*6.6)*(1.-own);
    float a = mix(1.32,turn.x,e);
    vec2 p = position.xy*vec2(mix(.25,1.,e),mix(.5,1.,e));
    p = mat2(cos(a),sin(a),-sin(a),cos(a))*p + root.xy*e;
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p.x*turn.z,p.y,root.z,1.);
  }
`;
const FS = /* glsl */ `
  uniform float spread, gone;
  varying vec2 vUv;
  varying float vBlade;
  ${LIGHT}
  float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  void main() {
    float u = vUv.x, v = abs(vUv.y);
    // breaks up in slanted splinters, from the tip
    float cell = hash(vec2(floor(u*26.+vUv.y*1.5),vBlade));
    float left = u + gone*1.5 - 1. + (cell-.5)*.36;
    if (gone > 0. && left > 0.) discard;
    float aa = fwidth(v);
    float body = 1.-smoothstep(1.-aa*1.5,1.,v);
    // each blade keeps a gold edge, so that they do not melt into one another
    float amount = mix(1.,.06,smoothstep(.34,.86,v));
    amount = mix(amount,.4,.6*smoothstep(.2,.0,u));
    amount = max(amount,gone > 0. ? smoothstep(-.10,0.,left) : 0.);
    vec4 c = lightOf(amount);
    gl_FragColor = vec4(c.rgb,body*smoothstep(0.,.12,spread)*.97);
  }
`;

/** Breaks up at `breakAt` on the clock. `spread`: 0 folded, 1 open. */
export function lightWings(clock: { value: number }, breakAt: number) {
  const group = new THREE.Group();
  const spread = { value: 0 }, gone = { value: 0 };
  const wings = new THREE.Mesh(bladeGeometry(), new THREE.ShaderMaterial({
    uniforms: { spread, gone }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  wings.frustumCulled = false;
  wings.renderOrder = 3;
  group.add(wings);

  const shards: Shard[] = [];
  for (const way of [1, -1]) BLADES.forEach((b, n) => {
    const count = Math.round(b.long / 17);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.7) / (count + 0.4), r = (n * 7.3 + i * 3.1 + way) * 0.618;
      const f = r - Math.floor(r);
      const x = u * b.long, y = bowed(b, u) + (f - 0.5) * b.wide;
      const c = Math.cos(b.angle), s = Math.sin(b.angle);
      shards.push({
        from: new THREE.Vector3((b.x + x * c - y * s) * way, b.y + x * s + y * c, 3),
        way: new THREE.Vector3(way * (10 + 34 * f + 20 * u), 26 - 78 * f, (f - 0.5) * 50),
        at: breakAt + ((1 - u) / 1.5) * BREAK_SEC,
        life: 0.55 + 0.6 * f,
        size: 4 + 6.5 * (1 - f),
      });
    }
  });
  const dust = lightShards(shards, clock);
  dust.renderOrder = 8;
  group.add(dust);
  return {
    group,
    update(opened: number) {
      spread.value = opened;
      gone.value = Math.max(0, (clock.value - breakAt) / BREAK_SEC);
      wings.visible = opened > 0 && gone.value < 1.2;
      dust.visible = gone.value > 0;
    },
  };
}
