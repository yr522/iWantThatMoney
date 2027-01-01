import * as THREE from 'three';

/**
 * A round, glossy red heart. Its outline is drawn in towards the middle as it comes forward, so that the crease between the
 * lobes runs on over its face. +Y up, its face to ±Z; `size` is half its width.
 */

const ROUND = 72, DEEP = 20;
/** thickness in half widths */
const DEPTH = 0.62;

function outline(a: number): [number, number] {
  const s = Math.sin(a);
  return [s * s * s, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) / 16];
}

function heartGeometry(size: number): THREE.BufferGeometry {
  const pos: number[] = [], index: number[] = [];
  const cy = -0.05;
  for (let j = 0; j <= DEEP; j++) {
    const b = (j / DEEP - 0.5) * Math.PI;
    // fuller than a ball, so that the lobes are plump
    const wide = Math.cos(b) ** 0.82;
    for (let i = 0; i < ROUND; i++) {
      const [x, y] = outline((i / ROUND) * Math.PI * 2);
      const lobe = 1 - 0.34 * Math.max(0, -y) * wide; // thinner toward the tip
      pos.push(x * wide * size, (cy + (y - cy) * wide) * size, Math.sin(b) * DEPTH * lobe * size);
    }
  }
  for (let j = 0; j < DEEP; j++) for (let i = 0; i < ROUND; i++) {
    const a = j * ROUND + i, b = j * ROUND + ((i + 1) % ROUND);
    index.push(a, a + ROUND, b, b, a + ROUND, b + ROUND);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** The same heart in pieces, each with a middle and a whim of its own. */
function brokenGeometry(whole: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = whole.toNonIndexed();
  const at = geo.getAttribute('position');
  const count = at.count;
  const piece = new Int32Array(count);
  const sums = new Map<number, [number, number, number, number]>();
  for (let v = 0; v < count; v++) {
    const cell = Math.floor(v / 6); // two triangles make a cell
    const row = Math.floor(cell / ROUND), col = cell % ROUND;
    const band = Math.floor(row / 4);
    const id = band * 100 + Math.floor(((col + band * 4) % ROUND) / 8);
    piece[v] = id;
    const s = sums.get(id) ?? [0, 0, 0, 0];
    s[0] += at.getX(v); s[1] += at.getY(v); s[2] += at.getZ(v); s[3]++;
    sums.set(id, s);
  }
  const mid = new Float32Array(count * 3), whim = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) {
    const s = sums.get(piece[v])!;
    for (let k = 0; k < 3; k++) {
      mid[v * 3 + k] = s[k] / s[3];
      whim[v * 3 + k] = ((piece[v] * (0.618 + k * 0.237)) % 1) * 2 - 1;
    }
  }
  geo.setAttribute('mid', new THREE.BufferAttribute(mid, 3));
  geo.setAttribute('whim', new THREE.BufferAttribute(whim, 3));
  return geo;
}

const LOOK = /* glsl */ `
  uniform float white;
  varying vec3 vN, vEye;
  void main() {
    vec3 n = normalize(vN), v = normalize(vEye);
    if (dot(n,v) < 0.) n = -n;
    float face = max(dot(n,v),0.);
    // light from above on the left, rose from below on the right
    float key = dot(n,normalize(vec3(-.45,.75,.55)))*.5+.5;
    float fill = max(dot(n,normalize(vec3(.6,-.5,.35))),0.);
    vec3 c = mix(vec3(.10,.0,.008),vec3(.80,.004,.018),smoothstep(.15,.95,key));
    c += vec3(.50,.015,.05)*fill*.4;
    // it glows a little from within, and pink runs along its edge
    c += vec3(.16,.0,.006)*pow(face,4.);
    c += vec3(1.,.12,.20)*pow(1.-face,3.)*.7;
    vec3 h1 = normalize(v+normalize(vec3(-.55,.85,.65)));
    vec3 h2 = normalize(v+normalize(vec3(.75,.55,.5)));
    float s1 = max(dot(n,h1),0.), s2 = max(dot(n,h2),0.);
    c += vec3(1.,.25,.30)*pow(s1,14.)*.3;
    c += vec3(1.)*smoothstep(.965,.985,s1)*.95;
    c += vec3(1.,.85,.88)*smoothstep(.985,.993,s2)*.55;
    gl_FragColor = vec4(mix(c,vec3(1.,.86,.90),white),1.);
  }
`;
const WHOLE_VS = /* glsl */ `
  varying vec3 vN, vEye;
  void main() {
    vec4 eye = modelViewMatrix*vec4(position,1.);
    vN = normalMatrix*normal;
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`;
const BROKEN_VS = /* glsl */ `
  attribute vec3 mid, whim;
  uniform float burst; // 0 whole, 1 gone
  varying vec3 vN, vEye;
  void main() {
    float away = 1.-pow(1.-burst,2.6);
    vec3 axis = normalize(whim+vec3(.01,.2,.03));
    float a = burst*(5.+4.*abs(whim.x)), s = sin(a), c = cos(a);
    vec3 p = (position-mid)*(1.-burst*burst)*1.02, n = normal;
    p = p*c+cross(axis,p)*s+axis*dot(axis,p)*(1.-c);
    n = n*c+cross(axis,n)*s+axis*dot(axis,n)*(1.-c);
    p += mid*(1.+away*1.9)+whim*away*vec3(26.,18.,26.)+vec3(0.,18.*away-62.*burst*burst,0.);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vN = normalMatrix*n;
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`;

const heartMaterial = (vertexShader: string, uniforms: Record<string, THREE.IUniform>) => {
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: LOOK, transparent: true, side: THREE.DoubleSide });
  mat.userData.graspDepth = true; // solid: it hides what is behind it, its own far side too
  return mat;
};

export interface CharmHeartMesh {
  root: THREE.Group;
  /** 0 red, 1 white */
  white: { value: number };
  /** 0 whole, 1 its pieces are gone */
  shatter(amount: number): void;
}

/** `breaks`: it can fall to pieces. */
export function charmHeartMesh(size: number, breaks = false): CharmHeartMesh {
  const root = new THREE.Group();
  const white = { value: 0 }, burst = { value: 0 };
  const geo = heartGeometry(size);
  const whole = new THREE.Mesh(geo, heartMaterial(WHOLE_VS, { white }));
  whole.renderOrder = 6;
  root.add(whole);
  const pieces = breaks ? new THREE.Mesh(brokenGeometry(geo), heartMaterial(BROKEN_VS, { white, burst })) : null;
  if (pieces) {
    pieces.renderOrder = 6;
    pieces.frustumCulled = false;
    pieces.visible = false;
    root.add(pieces);
  }
  return {
    root,
    white,
    shatter(amount) {
      if (!pieces) return;
      burst.value = amount;
      whole.visible = amount <= 0;
      pieces.visible = amount > 0 && amount < 1;
    },
  };
}
