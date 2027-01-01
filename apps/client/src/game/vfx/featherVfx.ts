import * as THREE from 'three';

/**
 * White feathers, drawn once barb by barb: a bent quill, two vanes that have split here and there, and down at the root.
 * The vanes let some light through, the quill does not. `featherMesh` gives one instanced mesh; the caller moves the instances.
 */

const CELL = { w: 192, h: 512 };
const KINDS = 3;

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

interface Shape { bend: number; left: number; right: number; splits: [number, number][]; down: number; seed: number }
/** Widths are parts of the cell; a split is where along the vane it is and how wide it gapes. */
const SHAPES: Shape[] = [
  { bend: 0.16, left: 0.3, right: 0.38, splits: [[0.3, 1], [0.46, 0.8], [0.63, 1.1], [0.8, 0.6]], down: 1, seed: 11 },
  { bend: -0.1, left: 0.22, right: 0.3, splits: [[0.36, 0.7], [0.7, 0.9]], down: 0.7, seed: 47 },
  { bend: 0.24, left: 0.34, right: 0.34, splits: [[0.24, 0.9], [0.42, 1.2], [0.55, 0.7], [0.74, 1]], down: 1.3, seed: 83 },
];

function drawFeather(g: CanvasRenderingContext2D, shape: Shape) {
  const rnd = seeded(shape.seed);
  const { w, h } = CELL;
  // the quill: k = 0 at its bare end, 1 at the tip
  const quill = (k: number) => ({ x: w / 2 + shape.bend * w * ((k - 0.45) ** 2 * 2.2 - 0.3), y: h - 14 - k * (h - 34) });
  const grey = (v: number, a: number) => `rgba(${v},${v},${v},${a})`;
  g.lineCap = 'round';

  for (const side of [-1, 1]) {
    const wide = (side < 0 ? shape.left : shape.right) * w;
    const splits = shape.splits.filter((_, i) => (i % 2 ? 1 : -1) === side || i === 2);
    const BARBS = 300;
    for (let i = 0; i < BARBS; i++) {
      const k = i / (BARBS - 1); // along the vane
      const from = quill(0.15 + k * 0.84);
      // full soon after the root, narrowing to a rounded tip
      const width = wide * Math.min(1, (k / 0.2) ** 0.6) * Math.sqrt(Math.max(0, 1 - k ** 3.2)) * (0.96 + rnd() * 0.06);
      // barbs next to a split lean away from it, so that it opens towards the rim
      let lean = 0;
      for (const [at, gape] of splits) {
        const d = k - at;
        lean += Math.sign(d || 1) * gape * 20 * Math.exp(-Math.abs(d) * 17);
      }
      const rise = width * (0.72 + k * 0.75) + lean;
      // barbs hang together in strands, some darker
      const shade = 190 + 42 * Math.sin(i * 0.55 + Math.sin(i * 0.17) * 2) * 0.5 + rnd() * 40;
      const end = { x: from.x + side * width, y: from.y - rise };
      const line = g.createLinearGradient(from.x, from.y, end.x, end.y);
      line.addColorStop(0, grey(shade * 0.72, 0.62));
      line.addColorStop(0.3, grey(shade, 0.5));
      line.addColorStop(0.85, grey(shade + 20, 0.52));
      line.addColorStop(1, grey(255, 0.2));
      g.strokeStyle = line;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(from.x, from.y);
      g.quadraticCurveTo(from.x + side * width * 0.55, from.y - rise * 0.34, end.x, end.y);
      g.stroke();
    }
  }
  // down at the root: loose, thin and soft
  for (let i = 0; i < 70 * shape.down; i++) {
    const from = quill(0.11 + rnd() * 0.13);
    const side = rnd() < 0.5 ? -1 : 1;
    const len = (8 + rnd() * 17) * shape.down;
    const up = (rnd() - 0.35) * len;
    g.strokeStyle = grey(245, 0.2 + rnd() * 0.15);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(from.x, from.y);
    g.quadraticCurveTo(from.x + side * len * 0.6, from.y - up * 0.2, from.x + side * len, from.y - up - rnd() * 10);
    g.stroke();
  }
  // the quill thins out towards the tip
  for (let i = 0; i < 60; i++) {
    const a = quill((i / 60) * 0.97), b = quill(((i + 1) / 60) * 0.97);
    g.strokeStyle = grey(255, 0.95);
    g.lineWidth = 5.2 * (1 - i / 60) ** 0.8 + 0.8;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
}

let kept: THREE.CanvasTexture | null = null;
function featherTexture(): THREE.CanvasTexture {
  if (kept) return kept;
  const canvas = document.createElement('canvas');
  canvas.width = CELL.w * KINDS;
  canvas.height = CELL.h;
  const g = canvas.getContext('2d')!;
  SHAPES.forEach((shape, i) => {
    g.save();
    g.beginPath();
    g.rect(i * CELL.w, 0, CELL.w, CELL.h);
    g.clip();
    g.translate(i * CELL.w, 0);
    drawFeather(g, shape);
    g.restore();
  });
  kept = new THREE.CanvasTexture(canvas);
  kept.premultiplyAlpha = true; // no dark seam where a barb ends
  kept.generateMipmaps = true;
  kept.minFilter = THREE.LinearMipmapLinearFilter;
  kept.anisotropy = 4;
  return kept;
}

const VS = /* glsl */ `
  attribute vec2 kind; // which feather, how much it curls
  varying vec2 vUv;
  varying float vFace;
  void main() {
    vUv = vec2((uv.x+kind.x)/${KINDS.toFixed(1)},uv.y);
    vec3 p = position;
    // curled along the quill, and arched across it
    p.z += kind.y*(p.y*p.y*1.5-.12) - p.x*p.x*.5;
    vec3 n = normalize(vec3(p.x,-kind.y*3.*p.y,1.));
    mat4 m = modelViewMatrix*instanceMatrix;
    vFace = abs(normalize(mat3(m)*n).z);
    gl_Position = projectionMatrix*m*vec4(p,1.);
  }
`;

const FS = /* glsl */ `
  uniform sampler2D feathers;
  uniform float golden;
  varying vec2 vUv;
  varying float vFace;
  void main() {
    vec4 t = texture2D(feathers,vUv);
    if (t.a < .01) discard;
    float shade = t.r/t.a;
    // thin parts let the gold light through; where it is seen from the side there is more feather to look through
    vec3 c = mix(vec3(.86,.60,.34),vec3(1.),smoothstep(.55,.88,shade)*(.35+.65*smoothstep(.1,.7,t.a)));
    // made of light: gold where it is thin, white along the middle
    c = mix(c,mix(vec3(1.,.46,.09),vec3(1.,.88,.66),smoothstep(.35,.85,t.a*shade))*1.5,golden);
    float quill = smoothstep(.93,.99,t.a);
    gl_FragColor = vec4(c,min(1.,t.a*(1.+.9*golden))*mix(mix(.96,.80,vFace),1.,max(quill,golden)));
  }
`;

/** `count` feathers; each is one unit long and as wide as its drawing, its root down. `golden`: of golden light, not white down. */
export function featherMesh(count: number, golden = false): THREE.InstancedMesh {
  const geo = new THREE.PlaneGeometry(CELL.w / CELL.h, 1, 4, 10);
  const kind = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    kind[i * 2] = i % KINDS;
    kind[i * 2 + 1] = (i % 2 ? -1 : 1) * (0.25 + ((i * 0.37) % 1) * 0.35);
  }
  geo.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 2));
  const mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: { feathers: { value: featherTexture() }, golden: { value: golden ? 1 : 0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide }), count);
  geo.addEventListener('dispose', () => mesh.dispose());
  mesh.frustumCulled = false;
  return mesh;
}
