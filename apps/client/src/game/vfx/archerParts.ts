import * as THREE from 'three';

/**
 * What 궁수's effects are made of in the 3D room: round bodies of light, brush-stroke circles, thin streaks, flashes and haze.
 * Units are combat px; +X is the way a shot flies, +Y up. White inside, coloured where the light ends.
 */

export type Uniforms = Record<string, THREE.IUniform>;

/** Where the light ends it takes these colours, one running into the other; linear light. */
export type Glow = readonly [from: string, to: string];
/** apricot to light pink: the archer's own */
export const DAWN: Glow = ['1.,.50,.22', '1.,.30,.47'];
/** red to pink: what charms */
export const ROSE: Glow = ['1.,.045,.13', '1.,.20,.40'];
/** amber to gold: the archer's greatest shot */
export const GOLD: Glow = ['1.,.37,.045', '1.,.60,.15'];

const colours = ([from, to]: Glow) => /* glsl */ `
  const vec3 FROM = vec3(${from});
  const vec3 TO = vec3(${to});
  vec4 glowOf(float amount, float hue, float white) {
    float a = clamp(amount,0.,1.);
    vec3 edge = mix(FROM,TO,smoothstep(.1,.9,hue));
    vec3 c = mix(edge,mix(edge,vec3(1.),.30),smoothstep(.25,.75,a));
    c = mix(c,vec3(1.),smoothstep(.74,1.,a));
    // thin light keeps its colour: pale and see-through it would turn brown over the dark floor
    return vec4(mix(c,vec3(1.),white),1.-(1.-a)*(1.-a));
  }
`;

export const glowMaterial = (glow: Glow, vertexShader: string, fragmentShader: string, uniforms: Uniforms, side: THREE.Side = THREE.DoubleSide) =>
  new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: colours(glow) + fragmentShader, transparent: true, depthWrite: false, side });

export function addPart(root: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, order: number): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.userData.keepsAim = true;
  root.add(mesh);
  return mesh;
}

/** Vertices of many small grids in one geometry, each grid with values of its own. */
export function grids<T>(items: readonly T[], cols: number, rows: number, attributes: Record<string, { size: number; of: (item: T) => number[] }>): THREE.BufferGeometry {
  const uv: number[] = [], index: number[] = [];
  const values = Object.entries(attributes).map(([name, a]) => ({ name, ...a, list: [] as number[] }));
  items.forEach((item) => {
    const from = uv.length / 2;
    const own = values.map((v) => v.of(item));
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
      uv.push(i / cols, j / rows);
      values.forEach((v, k) => v.list.push(...own[k]));
    }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const a = from + i * (rows + 1) + j, b = a + rows + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Array((uv.length / 2) * 3).fill(0), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  for (const v of values) geo.setAttribute(v.name, new THREE.Float32BufferAttribute(v.list, v.size));
  geo.setIndex(index);
  return geo;
}

// ------------------------------------------------------------------ body of light

export const BODY_VS = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(position,1.);
    vN = normalMatrix*normal;
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`;
export const BODY_FS = /* glsl */ `
  uniform float power, white, clock;
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    float facing = abs(dot(normalize(vN),normalize(vEye)));
    float along = vUv.y;
    // light streams back along it
    float stream = .5+.5*sin(vUv.x*25.13+sin(along*9.+clock*34.)*1.6);
    float ends = smoothstep(0.,.3,along)*smoothstep(1.02,.97,along);
    float amount = (.30*smoothstep(0.,.22,facing)+.74*smoothstep(.42,1.,facing))*(.82+.18*stream);
    amount *= mix(.48,1.,smoothstep(.2,.85,along));
    gl_FragColor = glowOf(amount*ends*power,1.-along,white);
  }
`;

/** A round body along +X whose tip is at 0 and whose tail is at -length; thickest at `belly` of the way from tail to tip. */
export function needle(length: number, radius: number, belly: number): THREE.BufferGeometry {
  const STEPS = 28;
  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const u = i / STEPS;
    const r = u < belly ? Math.sin((u / belly) * Math.PI * 0.5) ** 1.5 : 1 - ((u - belly) / (1 - belly)) ** 1.35;
    return new THREE.Vector2(Math.max(0.01, r * radius), (u - 1) * length);
  });
  return new THREE.LatheGeometry(points, 14).rotateZ(-Math.PI / 2);
}

// ------------------------------------------------------------------ circles

export interface Ring {
  radius: number;
  /** how much larger it is in the end */
  grow: number;
  at: number;
  life: number;
  /** where along the flight it opens, how long it stays there, and how far it is pushed then */
  x: number;
  wait: number;
  push: number;
  width: number;
}

/** Turns a circle that lies across `along` until at least `least` of it, in heights, faces the eye; gives the way it faces then. */
export const LEAN = /* glsl */ `
  vec3 leaned(vec3 along, vec3 eye, float least) {
    float seen = dot(along,eye);
    if (abs(seen) >= least) return along;
    return normalize(normalize(along-eye*seen)*sqrt(1.-least*least)+eye*(seen < 0. ? -least : least));
  }
`;

/** half the width of the strip the stroke and its glow are drawn on */
const RING_BAND = 25;
/**
 * The circles stand across the flight. Seen from the side they would be a line, so they are leaned until a part of them faces
 * the camera: `OPEN` is the least width of the oval, in heights.
 */
export const RING_VS = /* glsl */ `
  attribute vec4 size;  // radius, grow, width, how long it waits
  attribute vec4 beat;  // at, life, x, push
  uniform float clock, heart; // heart: 1 draws hearts in place of circles
  varying float vOff, vAge, vHue, vWidth, vRound, vSeed;
  const vec2 OPENS = vec2(.34,.62);
  ${LEAN}
  void main() {
    float sec = clock-beat.x;
    float age = sec/beat.y;
    vAge = age; vWidth = size.z; vHue = 0.; vRound = uv.x; vSeed = beat.z; vOff = (uv.y*2.-1.)*${RING_BAND.toFixed(1)};
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float born = 1.-pow(1.-min(1.,sec/.07),3.);
    float pushed = 1.-pow(1.-clamp((sec-size.w)/(beat.y-size.w),0.,1.),3.);
    float r = size.x*mix(.45,1.,born)*mix(1.,size.y,pushed)+vOff;
    float a = uv.x*6.28318;
    vec2 at = vec2(cos(a),sin(a));
    if (heart > .5) {
      float s = sin(a);
      at = vec2(16.*s*s*s,13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.5)/15.;
    }
    vHue = .5-.5*at.y;
    float OPEN = mix(OPENS.x,OPENS.y,heart);

    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 mid = modelViewMatrix*vec4(beat.z+beat.w*pushed,0.,0.,1.);
    vec3 n = leaned(along,normalize(-mid.xyz),OPEN);
    vec3 side = normalize(cross(normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.)),n));
    vec3 up = cross(n,side);
    // the outer hem leans back: a bowl, not a sheet of paper
    gl_Position = projectionMatrix*vec4(mid.xyz+((side*at.x+up*at.y)*r-along*vOff*.45)*length(modelViewMatrix[1].xyz),1.);
  }
`;
/** A broad brush stroke closed into a circle: its hairs run round and round along it, and it swells and thins on the way. */
export const RING_FS = /* glsl */ `
  uniform float white, clock, gone; // gone: 0 to 1, for circles that end when they are told to; 0 where it is not given
  varying float vOff, vAge, vHue, vWidth, vRound, vSeed;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  // the same again after this many steps, so that the circle has no seam
  float noise(vec2 p, float turn) {
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    float a = mod(i.x,turn), b = mod(i.x+1.,turn);
    return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);
  }
  void main() {
    float left = 1.-max(smoothstep(.42,1.,vAge),gone);
    float turn = vRound*6.28318, flow = clock*9.;
    // broad where the stroke was pressed, and the broad part travels
    float press = .62+.38*sin(turn-flow*.62+vSeed)+.14*sin(turn*3.-flow*1.3);
    float wide = vWidth*max(.28,press)*mix(.4,1.,left);
    float off = vOff+vWidth*.22*sin(turn*2.-flow*.9+vSeed);
    float d = abs(off)/wide;
    float hair = noise(vec2(vRound*7.-flow*.55,off*.62+vSeed),7.)*.55+noise(vec2(vRound*17.-flow*1.5,off*1.5+vSeed*3.),17.)*.45;
    float body = (1.-smoothstep(.55,1.15,d+(hair-.5)*.7))*(.26+1.05*smoothstep(.25,.75,hair));
    // one bright line holds the circle together
    float line = exp(-pow(off/(vWidth*.13),2.))*(.60+.40*smoothstep(.2,.9,press));
    // it is torn along its hairs rather than faded
    float torn = max(smoothstep(.35,1.,vAge),gone)*1.1;
    body *= smoothstep(torn-.3,torn,hair+.12);
    float spread = exp(-abs(off)*.20)*.24*(1.-smoothstep(${(RING_BAND * 0.55).toFixed(1)},${(RING_BAND * 0.9).toFixed(1)},abs(vOff)));
    gl_FragColor = glowOf(max(max(body,line)*mix(.5,1.,left),spread)*left,vHue,white*.8);
  }
`;

export const ringGeometry = (rings: readonly Ring[]) =>
  grids(rings, 72, 1, {
    size: { size: 4, of: (r) => [r.radius, r.grow, r.width, r.wait] },
    beat: { size: 4, of: (r) => [r.at, r.life, r.x, r.push] },
  });

// ------------------------------------------------------------------ streaks

export interface Streak {
  from: THREE.Vector3Tuple;
  /** how far its head gets */
  way: THREE.Vector3Tuple;
  at: number;
  life: number;
  length: number;
  width: number;
  hue: number;
  /** how white it is from the start */
  bright: number;
}

/** Thin lines of light that turn about their own length toward the camera. */
export const STREAK_VS = /* glsl */ `
  attribute vec3 start, way;
  attribute vec4 beat; // at, life, length, width
  attribute vec2 tone;
  uniform float clock;
  varying vec2 vUv, vTone;
  varying float vAge;
  void main() {
    float age = (clock-beat.x)/beat.y;
    vUv = uv; vTone = tone; vAge = age;
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float soon = 1.-pow(1.-age,3.);
    vec3 dir = normalize(way);
    float len = beat.z*min(1.,age*7.)*(1.-.55*age);
    vec3 p = start+way*soon-dir*len*(1.-uv.x);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vec3 along = normalize(mat3(modelViewMatrix)*dir);
    vec3 side = normalize(cross(along,normalize(eye.xyz)));
    float w = beat.w*pow(1.-age,.6)*length(modelViewMatrix[1].xyz);
    eye.xyz += side*(uv.y*2.-1.)*w;
    gl_Position = projectionMatrix*eye;
  }
`;
export const STREAK_FS = /* glsl */ `
  uniform float white;
  varying vec2 vUv, vTone;
  varying float vAge;
  void main() {
    float u = vUv.x, v = abs(vUv.y*2.-1.);
    float thick = pow(max(0.,sin(3.14159*pow(u,1.4))),.8);
    float d = v/max(.02,thick);
    float amount = (1.-smoothstep(.1,1.,d))*mix(.72,1.15,vTone.y)*(1.-smoothstep(.6,1.,vAge));
    gl_FragColor = glowOf(amount,vTone.x,white);
  }
`;

export const streakGeometry = (streaks: readonly Streak[]) =>
  grids(streaks, 10, 1, {
    start: { size: 3, of: (s) => s.from },
    way: { size: 3, of: (s) => s.way },
    beat: { size: 4, of: (s) => [s.at, s.life, s.length, s.width] },
    tone: { size: 2, of: (s) => [s.hue, s.bright] },
  });

// ------------------------------------------------------------------ flash

export const FLASH_VS = /* glsl */ `
  uniform float size, before; // how far in front of whoever stands there
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.;
    float unit = length(modelViewMatrix[1].xyz);
    vec4 eye = modelViewMatrix*vec4(0.,0.,0.,1.);
    eye.xyz -= normalize(eye.xyz)*before*unit;
    eye.xy += vAt*size*unit;
    gl_Position = projectionMatrix*eye;
  }
`;
export const FLASH_FS = /* glsl */ `
  uniform float power;
  varying vec2 vAt;
  void main() {
    float r = length(vAt);
    float amount = exp(-r*r*7.)*1.15*(1.-smoothstep(.75,1.,r));
    gl_FragColor = glowOf(amount*power,.5+.5*vAt.x,0.);
  }
`;

/** Faint light in the air, drawn out along the flight; seen from ahead it is round. */
const HALO_VS = /* glsl */ `
  uniform vec2 size;
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.;
    float unit = length(modelViewMatrix[1].xyz);
    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 eye = modelViewMatrix*vec4(0.,0.,0.,1.);
    float seen = length(along.xy);
    vec2 dir = seen > .05 ? along.xy/seen : vec2(1.,0.);
    eye.xy += (dir*vAt.x*max(size.x*seen,min(size.x,size.y))+vec2(-dir.y,dir.x)*vAt.y*size.y)*unit;
    gl_Position = projectionMatrix*eye;
  }
`;
const HALO_FS = /* glsl */ `
  uniform float power;
  varying vec2 vAt;
  void main() {
    float r = dot(vAt,vAt);
    gl_FragColor = glowOf((exp(-r*3.4)-.033)*power,.5-.55*vAt.y-.2*vAt.x,0.);
  }
`;

export function halo(root: THREE.Group, glow: Glow, width: number, height: number) {
  const power = { value: 0 };
  const mesh = addPart(root, new THREE.PlaneGeometry(), glowMaterial(glow, HALO_VS, HALO_FS, { power, size: { value: new THREE.Vector2(width, height) } }), 1);
  return { mesh, power };
}
