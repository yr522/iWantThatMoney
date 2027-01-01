import * as T from 'three';
import { raidDepth, raidMetres, type RaidAttack, type RaidShape } from '@moratorium/shared';

/** Where the next blows fall: a red patch on the floor fills up, and the blow lands when it is full. */

/** The patch turns bright this long before. */
const WARN_SEC = 0.22;
const FADE_SEC = 0.28;
const PX = 1 / 45;
const KIND = { circle: 0, ring: 1, lane: 2, fan: 3 } as const;
/** An acorn or a rock falls from this high. */
const DROP = 9;

interface Patch {
  attack: RaidAttack;
  left: number;
  /** after it landed */
  gone: number;
  mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  fall: T.Object3D | null;
  from: T.Vector3 | null;
}

const VERTEX = /* glsl */ `
  attribute vec2 spot;
  varying vec2 at;
  void main(){ at = spot; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;
const FRAGMENT = /* glsl */ `
  varying vec2 at;
  uniform int kind;
  uniform vec2 aim;
  uniform float size, inner, halfWide, full, warn, gone;
  // below zero inside; how far along the filling this spot is, 0 to 1
  vec2 look(vec2 p){
    float far = length(p);
    if (kind == 0) return vec2(far - size, far / size);
    if (kind == 1) return vec2(max(far - size, inner - far), (far - inner) / (size - inner));
    vec2 q = vec2(dot(p, aim), dot(p, vec2(-aim.y, aim.x)));
    if (kind == 2) {
      vec2 d = abs(q - vec2(size * .5, 0.)) - vec2(size * .5, halfWide);
      return vec2(length(max(d, 0.)) + min(max(d.x, d.y), 0.), q.x / size);
    }
    float a = abs(atan(q.y, q.x));
    float side = a > halfWide ? far * sin(min(a - halfWide, 1.57)) : -far * sin(min(halfWide - a, 1.57));
    return vec2(max(far - size, side), far / size);
  }
  void main(){
    vec2 s = look(at);
    float soft = max(fwidth(s.x), .004);
    float inside = 1. - smoothstep(-soft, soft, s.x);
    if (inside < .01) discard;
    float edge = -s.x;
    float line = 1. - smoothstep(.055, .055 + soft * 2., edge);
    float rim = 1. - smoothstep(.0, .42, edge);
    float filled = smoothstep(full + .02, full - .02, s.y);
    float front = exp(-pow((s.y - full) * 15., 2.)) * step(.02, full);
    vec3 red = mix(vec3(.80, .10, .08), vec3(1., .46, .26), warn);
    vec3 cream = vec3(1., .88, .70);
    vec3 color = mix(red, cream, clamp(line * .8 + front * .45 + gone * .7, 0., 1.));
    float alpha = .15 + filled * .27 + rim * .2 + front * .25 + warn * .16;
    alpha = max(alpha, line * .95) * inside * (1. - gone);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

const reach = (s: RaidShape) => (s.kind === 'lane' ? s.length : s.r) * PX;

export class Telegraphs {
  private readonly all: Patch[] = [];
  private readonly acorn: T.Mesh;
  private readonly rock: T.Mesh;
  private readonly material: T.ShaderMaterial;

  constructor(
    private readonly scene: T.Scene,
    private readonly ground: (worldX: number) => number,
  ) {
    this.material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
      uniforms: {
        kind: { value: 0 }, aim: { value: new T.Vector2(1, 0) }, size: { value: 1 }, inner: { value: 0 }, halfWide: { value: 0 },
        full: { value: 0 }, warn: { value: 0 }, gone: { value: 0 },
      },
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
    });
    const nut = new T.SphereGeometry(0.2, 10, 8).scale(0.85, 1.1, 0.85);
    this.acorn = new T.Mesh(nut, new T.MeshLambertMaterial({ color: '#b87a3a' }));
    const cap = new T.Mesh(new T.SphereGeometry(0.2, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.08, 0.8, 1.08), new T.MeshLambertMaterial({ color: '#6d4526' }));
    cap.position.y = 0.07;
    this.acorn.add(cap);
    this.rock = new T.Mesh(new T.IcosahedronGeometry(0.42, 1), new T.MeshLambertMaterial({ color: '#8d8a72', flatShading: true }));
    // stay in the scene unseen: their shaders are built while loading, and kept between one blow and the next
    for (const o of [this.patch({ kind: 'circle', x: 560, y: 427, r: 60 }), this.acorn.clone(), this.rock.clone()]) {
      o.visible = false;
      scene.add(o);
    }
  }


  /** `from`: where a thrown one leaves the hand. */
  tell(attack: RaidAttack, from: T.Vector3 | null) {
    if (attack.left <= 0 || this.all.some((p) => p.attack.n === attack.n)) return;
    const mesh = this.patch(attack.shape);
    this.scene.add(mesh);
    let fall: T.Object3D | null = null;
    if (attack.look === 'throw' || attack.look === 'rain') {
      fall = (attack.look === 'throw' ? this.acorn : this.rock).clone();
      fall.visible = false;
      fall.traverse((o) => (o.userData.noVfxDepth = true));
      this.scene.add(fall);
    }
    this.all.push({ attack, left: attack.left, gone: 0, mesh, fall, from });
  }

  off(by: number) {
    this.drop((p) => p.attack.by === by && p.gone === 0);
  }

  clear() {
    this.drop(() => true);
  }

  /** Time nobody saw pass: what landed in it is over. */
  skip(sec: number) {
    for (const p of this.all) p.left -= sec;
    this.drop((p) => p.left <= 0);
  }

  /** Returns what lands now. */
  step(dt: number): RaidAttack[] {
    const landed: RaidAttack[] = [];
    for (const p of this.all) {
      const { full, warn, gone } = p.mesh.material.uniforms;
      if (p.left > 0) {
        p.left -= dt;
        full.value = Math.min(1, 1 - p.left / p.attack.of);
        warn.value = p.left < WARN_SEC ? 1 : 0;
        if (p.left <= 0) {
          landed.push(p.attack);
          p.fall?.removeFromParent();
          p.fall = null;
        }
      } else p.gone += dt;
      gone.value = Math.min(1, p.gone / FADE_SEC);
      if (p.fall) this.drive(p, p.fall);
    }
    this.drop((p) => p.gone >= FADE_SEC);
    return landed;
  }

  private drive(p: Patch, body: T.Object3D) {
    const t = Math.min(1, 1 - p.left / p.attack.of);
    const { x, y, z } = this.centreOf(p.attack.shape);
    if (p.attack.look === 'rain') {
      // it drops late and fast
      const u = Math.max(0, 1 - p.left / 0.45);
      body.visible = u > 0;
      body.position.set(x, y + DROP * (1 - u * u) + 0.3, z);
    } else {
      const from = p.from ?? new T.Vector3(x, y + 4, z);
      const u = Math.max(0, (t - 0.25) / 0.75);
      body.visible = u > 0;
      body.position.set(from.x + (x - from.x) * u, from.y + (y - from.y) * u + Math.sin(Math.PI * u) * 2.6, from.z + (z - from.z) * u);
    }
    body.rotation.set(t * 9, t * 5, t * 7);
  }

  private centreOf(s: RaidShape): T.Vector3 {
    const x = raidMetres(s.x);
    return new T.Vector3(x, this.ground(x), raidDepth(s.y));
  }

  /** Lies on the trail as it goes up and down. */
  private patch(shape: RaidShape): Patch['mesh'] {
    const { x, z } = this.centreOf(shape);
    const r = reach(shape) + 0.15;
    // a lane only needs its own strip
    const [x0, x1, z0, z1] = [-r, r, -r, r];
    const geo = new T.BufferGeometry();
    const pos: number[] = [];
    const spot: number[] = [];
    const index: number[] = [];
    const n = Math.max(8, Math.ceil((x1 - x0) * 2));
    for (let i = 0; i <= n; i++) {
      const dx = x0 + ((x1 - x0) * i) / n;
      const y = this.ground(x + dx) + 0.055;
      pos.push(x + dx, y, z + z0, x + dx, y, z + z1);
      spot.push(dx, z0, dx, z1);
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('spot', new T.Float32BufferAttribute(spot, 2));
    geo.setIndex(index);
    const material = this.material.clone();
    const u = material.uniforms;
    u.kind.value = KIND[shape.kind];
    u.size.value = reach(shape);
    if (shape.kind === 'ring') u.inner.value = shape.inner * PX;
    if (shape.kind === 'lane') u.halfWide.value = shape.half * PX;
    if (shape.kind === 'fan') u.halfWide.value = shape.half;
    if (shape.kind === 'lane' || shape.kind === 'fan') u.aim.value.set(shape.ax, shape.ay).normalize();
    const mesh = new T.Mesh(geo, material);
    mesh.userData.noVfxDepth = true;
    mesh.renderOrder = 1;
    return mesh;
  }

  private drop(which: (p: Patch) => boolean) {
    for (let i = this.all.length - 1; i >= 0; i--) {
      const p = this.all[i];
      if (!which(p)) continue;
      p.mesh.removeFromParent();
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
      p.fall?.removeFromParent();
      this.all.splice(i, 1);
    }
  }
}
