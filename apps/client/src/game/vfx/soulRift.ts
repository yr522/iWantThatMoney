import * as THREE from 'three';
import { ghostFire } from './spiritGrasp';

/**
 * The rift of 영혼의 심판: a green line cut across the floor, which gives way and tears open in the shape of an eye.
 * The ground heaves up along both lids, the fire of 악령의 손아귀 stands on them, and what lies between is black.
 * Units are combat px around its middle; x along the line, +z toward the camera.
 */

/** half its length, and half how wide it opens */
export const RIFT = { long: 178, wide: 66 };
const FLOOR = { x: RIFT.long * 2.5, z: RIFT.wide * 4.4 };
/** the near lid opens a little less */
const NEAR_SHARE = 0.96;
const { clamp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;

export interface RiftUniforms {
  clock: { value: number };
  fade: { value: number };
  bite: { value: number };
  /** 0 to 1: how much of the line is drawn */
  drawn: { value: number };
  /** 0: a line, 1: open; may overshoot */
  open: { value: number };
  /** how hard the line shakes before it gives way */
  shiver: { value: number };
  /** 1: holy light has taken it */
  purge: { value: number };
}

/** Where the lids are. `s` runs along the line from -1 to 1; `side` is 1 for the near lid, -1 for the far one. */
const LIDS = /* glsl */ `
  uniform float drawn, open, shiver;
  float lidLong() { return max(1.,${RIFT.long.toFixed(1)}*drawn); }
  // the ground is wrung as it opens: the line bends into an S
  float middle(float s) {
    float q = 1.-s*s;
    return q*(sin(s*2.7+.5)*13.*open + shiver*(grain(vec2(s*7.,clock*34.))-.5)*17.);
  }
  float lid(float s, float side) {
    float q = max(0.,1.-s*s);
    // at first only the middle parts
    float eye = pow(q,mix(3.2,1.,smoothstep(.16,.5,open)));
    float torn = (grain(vec2(s*6.3+side*3.7,side*5.+9.))-.5)*.50 + (grain(vec2(s*19.+side,side*3.+4.))-.5)*.24;
    return open*${RIFT.wide.toFixed(1)}*eye*(side > 0. ? ${NEAR_SHARE.toFixed(2)} : 1.)*(1.+torn) + 2.6*sqrt(q)*(1.+shiver*.9);
  }
  vec3 holyFire(float heat) {
    vec3 c = mix(vec3(.10,.028,.004),vec3(1.,.42,.07),smoothstep(.10,.62,heat));
    return mix(c,vec3(1.,.95,.80),smoothstep(.60,1.,heat));
  }
`;

const FLOOR_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float purge;
  ${ghostFire}
  ${LIDS}
  void main() {
    vec2 p = (vUv-.5)*vec2(${FLOOR.x.toFixed(1)},-${FLOOR.z.toFixed(1)});
    float s = p.x/lidLong();
    float in_ = clamp(s,-1.,1.);
    float side = p.y-middle(in_) > 0. ? 1. : -1.;
    float off = abs(p.y-middle(in_));
    float beyond = max(0.,abs(p.x)-lidLong());
    float d = lid(in_,side)-off-beyond*1.4; // > 0: inside
    float aa = max(.6,fwidth(off));
    float inside = smoothstep(-aa,aa,d)*step(abs(s),1.);

    // the lids glow where they tear, more so while it is still only a line
    float shut = 1.-smoothstep(.02,.35,open);
    float glow = exp(-max(-d,0.)/mix(7.,13.,shut))*(1.-inside);
    float lip = inside*(1.-smoothstep(1.,mix(4.5,9.,shut),d));
    // below the far lid the broken ground goes down a little way before it is lost in the dark
    float deep = (side < 0. ? d : 1e3)/max(6.,30.*open);
    float strata = grain(vec2(p.x*.045,deep*3.5))*.6+grain(vec2(p.x*.16,deep*9.))*.4;
    float wall = inside*(1.-smoothstep(.0,1.,deep))*(.35+.75*strata)*(1.-shut);

    // cracks run out from the lids
    float run = -d;
    float id = floor(p.x/21.+grain(vec2(run*.05,side*7.))*1.6);
    float across = abs(fract(p.x/21.+grain(vec2(run*.05,side*7.))*1.6)-.5)*21.;
    float reach = (20.+66.*hash21(vec2(id,side+3.)))*smoothstep(.1,.9,open)*(1.-in_*in_);
    float crack = (1.-smoothstep(.5,2.1,across*1.05+run/max(reach,1.)*1.6))*step(0.,run)*step(run,reach)*(1.-inside);
    float soot = (1.-inside)*exp(-max(run,0.)/26.)*.62*smoothstep(0.,.4,open);

    float heat = max(max(glow*1.02,lip*1.25),crack*(.98-.35*run/max(reach,1.)));
    vec3 lit = mix(fireColor(heat),holyFire(heat),purge);
    vec3 pit = mix(fireColor(.30+.55*wall),holyFire(wall*.5),purge)*wall;
    vec3 c = mix(lit,mix(pit,lit,max(lip,0.)),inside);
    float a = max(inside,max(soot,smoothstep(.25,.95,heat)));
    if (a*fade < .01) discard;
    gl_FragColor = vec4(c,a*fade);
  }
`;

/** Tongues of fire on both lids, low on the near one so that the dark behind them stays in sight. */
const FIRE_VS = /* glsl */ `
  #define CLAW_VERTEX
  varying vec2 vUv;
  varying float vRoot;
  ${ghostFire}
  ${LIDS}
  void main() {
    float u = uv.x;
    float side = u < .5 ? 1. : -1.;
    float s = side > 0. ? u*4.-1. : 3.-u*4.;
    float q = max(0.,1.-s*s);
    vUv = uv;
    vRoot = smoothstep(.0,.16,q);
    float tall = (side > 0. ? 24. : 52.)*(.40+.60*q)*smoothstep(.06,.7,open);
    vec3 p = vec3(s*lidLong(),1.5+uv.y*tall,middle(s)+side*(lid(s,side)*.97+uv.y*tall*.10));
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;
const FIRE_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vRoot;
  uniform float purge;
  ${ghostFire}
  ${LIDS}
  void main() {
    float u = vUv.x, height = vUv.y;
    float d = max(tongue(vec2(u*46.,height),3.),tongue(vec2(u*69.+.34,height*1.45),14.));
    float a = coverage(d)*fade*vRoot;
    if (a < .01) discard;
    float fold = grain(vec2(u*64.,height*3.8-clock*4.));
    float lip = 1.-smoothstep(.025,.18,d);
    float heat = .12+.46*fold+lip*(.30+.34*fold)+.20*(1.-height)*(1.-height)+.12*bite;
    gl_FragColor = vec4(mix(fireColor(heat),holyFire(heat),purge),a*.86*(1.-smoothstep(.82,1.,height)));
  }
`;

function fireGeometry() {
  const geo = new THREE.PlaneGeometry(1, 1, 180, 1);
  geo.translate(0.5, 0.5, 0);
  return geo;
}

/** A broken plate of ground: its torn edge at z = 0, the edge it still hangs on at z = 1. One unit wide and deep. */
function plateGeometry() {
  const top: [number, number][] = [[-0.5, 0.16], [-0.3, -0.05], [-0.08, 0.1], [0.14, -0.1], [0.36, 0.08], [0.52, 0.02], [0.44, 0.58], [0.2, 1.02], [-0.16, 0.86], [-0.44, 0.94]];
  const pos: number[] = [];
  const under = ([x, z]: [number, number]): [number, number] => [x * 0.84, 0.12 + z * 0.8];
  for (let i = 0; i < top.length; i++) {
    const a = top[i], b = top[(i + 1) % top.length], ua = under(a), ub = under(b);
    pos.push(0, 0, 0.46, b[0], 0, b[1], a[0], 0, a[1]);
    pos.push(a[0], 0, a[1], b[0], 0, b[1], ub[0], -1, ub[1], a[0], 0, a[1], ub[0], -1, ub[1], ua[0], -1, ua[1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

const STONE_VS = /* glsl */ `
  varying vec3 vAt, vRest, vN;
  void main() {
    vRest = position;
    vec4 at = instanceMatrix*vec4(position,1.);
    vAt = at.xyz;
    vN = normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
    gl_Position = projectionMatrix*modelViewMatrix*at;
  }
`;
/** The stone of the floor; what faces the rift is lit from inside it. */
const STONE_FS = /* glsl */ `
  varying vec3 vAt, vRest, vN;
  uniform float purge;
  ${ghostFire}
  ${LIDS}
  void main() {
    float s = clamp(vAt.x/lidLong(),-1.,1.);
    vec3 in_ = normalize(vec3(0.,-.55,middle(s)-vAt.z+.001));
    float faces = max(0.,dot(normalize(vN),in_));
    float near = exp(-abs(vAt.z-middle(s))/75.);
    float rough = grain(vRest.xz*5.+vAt.x*.03);
    vec3 stone = vec3(.021,.022,.040)*(.45+.75*max(0.,vN.y)+.35*rough);
    float edge = (1.-smoothstep(.0,.16,vRest.z+.06*rough))*step(.5,vN.y);
    float heat = faces*(.55+.55*rough)*(.4+near) + edge*.80;
    vec3 lit = mix(fireColor(heat),holyFire(heat),purge);
    gl_FragColor = vec4(stone+lit*min(1.,heat*1.3),fade);
  }
`;

const PLATES = 26;
const STONES = 54;
const seeded = (i: number) => {
  const x = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A spot where the ground is struck: cracks shoot out from it and glow for a moment. */
const DENT_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float grown, hot, purge, front;
  uniform vec2 reachOf;
  ${ghostFire}
  ${LIDS}
  void main() {
    vec2 p = vUv*2.-1.;
    if (-p.y*reachOf.y > front) discard; // the floor ends here
    float r = length(p);
    float a = atan(p.y,p.x)/${TAU.toFixed(5)}*13.;
    a += (grain(vec2(r*7.,floor(a+.5)*3.))-.5)*.62;
    float id = mod(floor(a+.5),13.);
    float off = abs(a-floor(a+.5))*r*${(TAU / 13).toFixed(4)};
    float reach = grown*(.45+.55*hash21(vec2(id,5.)));
    float w = .030*(1.-r/max(reach,.001));
    float aa = fwidth(r)*.7;
    float crack = smoothstep(-aa,aa,w-off)*step(r,reach);
    float core = smoothstep(-aa,aa,w*.45-off)*step(r,reach);
    float heat = core*(.35+.85*hot)+.2*crack;
    gl_FragColor = vec4(mix(fireColor(heat),holyFire(heat),purge),crack*fade*.95);
  }
`;
const PLAIN_VS = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;

/** `at`: when, from where, how many stones and how hard they fly. */
export interface Burst { at: number; x: number; z: number; count: number; force: number; wide: number }

export function createRift(shared: RiftUniforms, bursts: readonly Burst[]) {
  const group = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, order: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  const floor = add(new THREE.PlaneGeometry(FLOOR.x, FLOOR.z), new THREE.ShaderMaterial({
    uniforms: { ...shared }, vertexShader: PLAIN_VS, fragmentShader: FLOOR_FS, transparent: true, depthWrite: false,
  }), -5);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 1.2;
  const fire = add(fireGeometry(), new THREE.ShaderMaterial({
    uniforms: { ...shared }, vertexShader: FIRE_VS, fragmentShader: FIRE_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }), 1);

  const stoneMat = new THREE.ShaderMaterial({ uniforms: { ...shared }, vertexShader: STONE_VS, fragmentShader: STONE_FS, transparent: true, side: THREE.DoubleSide });
  stoneMat.userData.graspDepth = true; // plates hide what is behind them
  const stones = new THREE.InstancedMesh(plateGeometry(), stoneMat, PLATES + STONES);
  stones.geometry.addEventListener('dispose', () => stones.dispose());
  stones.frustumCulled = false;
  stones.renderOrder = 0;
  group.add(stones);

  const flying = bursts.flatMap((b, n) => Array.from({ length: b.count }, (_, i) => {
    const k = n * 40 + i, turn = seeded(k) * TAU;
    return { at: b.at, x: b.x + (seeded(k + 7) - 0.5) * b.wide, z: b.z + Math.sin(turn) * 12, vx: Math.cos(turn) * b.force * (0.35 + seeded(k + 1)), vz: Math.sin(turn) * b.force * (0.35 + seeded(k + 2)), vy: b.force * (1.5 + seeded(k + 3) * 1.5), size: 5 + seeded(k + 4) * 9, spin: 4 + seeded(k + 5) * 9 };
  })).slice(0, STONES);

  const o = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  return {
    group,
    update(t: number) {
      const open = shared.open.value;
      fire.visible = open > 0.05;
      floor.visible = shared.drawn.value > 0.001;
      for (let i = 0; i < PLATES; i++) {
        const side = i % 2 ? 1 : -1; // 1: near
        const n = Math.floor(i / 2), per = PLATES / 2;
        const s = ((n + 0.5) / per) * 1.84 - 0.92 + (seeded(i) - 0.5) * 0.05;
        const q = 1 - s * s;
        const middle = q * Math.sin(s * 2.7 + 0.5) * 13 * open;
        const lid = open * RIFT.wide * q * (side > 0 ? NEAR_SHARE : 1);
        const deep = (24 + 22 * seeded(i + 50)) * (0.55 + 0.45 * q) * (side > 0 ? 0.8 : 1);
        // it still hangs on by its far edge: the torn one is pushed up, and it is wrung a little
        const own = smoothstep(open, 0.1 + 0.25 * (1 - q), 0.75 + 0.2 * seeded(i + 9));
        const tilt = own * (0.34 + 0.42 * seeded(i + 20)) * (side > 0 ? 0.72 : 1) + 0.035 * Math.sin(t * 23 + i * 2.1) * own * shared.bite.value;
        const sin = Math.sin(tilt), cos = Math.cos(tilt);
        o.position.set(s * RIFT.long, 2 + sin * deep, middle + side * (lid + deep * (1 - cos) - 2));
        o.rotation.set(tilt, side > 0 ? 0 : Math.PI, 0);
        o.rotation.y += (seeded(i + 30) - 0.5) * 0.5 * own;
        o.scale.set((RIFT.long * 2 / per) * (0.92 + 0.3 * seeded(i + 40)), 9 * own + 0.01, deep).multiplyScalar(own > 0.02 ? 1 : 0);
        o.updateMatrix();
        stones.setMatrixAt(i, o.matrix);
      }
      for (let i = 0; i < STONES; i++) {
        const f = flying[i];
        const age = f ? t - f.at : -1;
        const y = f ? 4 + f.vy * age - 620 * age * age : 0;
        const shown = f && age > 0 && y > -2;
        if (shown) {
          o.position.set(f.x + f.vx * age, y, f.z + f.vz * age);
          o.rotation.set(f.spin * age, i, f.spin * 0.7 * age);
          o.scale.set(f.size, f.size * 0.6, f.size);
        } else o.scale.setScalar(0);
        o.updateMatrix();
        stones.setMatrixAt(PLATES + i, o.matrix);
      }
      stones.instanceMatrix.needsUpdate = true;
    },
  };
}

/** `grown` and `hot` are the caller's to move. `front`: how far toward the camera the floor still goes. */
export function createDent(shared: RiftUniforms, wide: number, deep: number, front: number) {
  const grown = { value: 0 }, hot = { value: 0 };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({
    uniforms: { ...shared, grown, hot, front: { value: front }, reachOf: { value: new THREE.Vector2(wide, deep) } }, vertexShader: PLAIN_VS, fragmentShader: DENT_FS, transparent: true, depthWrite: false,
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(wide * 2, deep * 2, 1);
  mesh.renderOrder = -6; // under the rift: no crack runs across the hole
  return { mesh, grown, hot };
}

/** Opens with a jerk, past its width, and settles: 0 to 1. */
export const giveWay = (t: number) => {
  const u = clamp(t, 0, 1);
  return 1 - Math.exp(-5.2 * u) * Math.cos(u * 8.2) * (1 - u);
};
