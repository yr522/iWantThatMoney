import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

const IGNITE = 0.17;
const SNAP = 0.41;
const BITE = 0.52;
const END = 1.16;
const sat = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => sat(x) ** 2 * (3 - 2 * sat(x));

// UV.x starts at the near edge of the circle, UV.y runs from root to tip.
// Integer harmonics join at the seam of the fire fence.
const fire = /* glsl */ `
  const float tau = 6.2831853;
  vec3 flameColor(float heat) {
    return mix(mix(vec3(.001,.009,.008),vec3(.002,.24,.073),smoothstep(.06,.61,heat)),
      vec3(.19,1.,.48),smoothstep(.57,1.,heat));
  }
  float tongues(float a, float h) {
    float flow = h*7.-time*13.;
    a += h*(.047*sin(a*5.+flow)+.035*sin(a*9.-flow*.61));
    return .51+.19*sin(a*17.+flow*.29)+.15*sin(a*29.-flow*.32)
              +.11*cos(a*43.+flow*.67)+.06*sin(a*67.+flow);
  }
  float fuse(float u) {
    return smoothstep(.0,.025,lit-u);
  }
`;

const pit = /* glsl */ `
  vec2 q = (vUv-.5)*2.36;
  float r = length(q);
  float u = fract(atan(q.x,-q.y+.00001)/tau);
  float a = tau*u;
  float edge = .945 + .014*sin(13.*a+time*7.) + .012*sin(23.*a-time*9.);
  float hot = exp(-abs(r-edge)*32.);
  float swirl = tongues(a + r*.36 - time*.35,r);
  float undertow = smoothstep(.3,.87,swirl) * smoothstep(.3,.88,r);
  float pull = exp(-abs(r-.90*(1.-clench))*13.)*pulse;
  float heat = clamp(hot*.94 + undertow*.37 + pull*.6,0.,1.);
  float mask = (1.-smoothstep(.94,1.14,r)) * mix(smoothstep(.0,.94,lit),fuse(u),smoothstep(.38,.87,r));
  gl_FragColor = vec4(flameColor(heat), mask*fade*(.80+.13*hot));
`;

const fence = /* glsl */ `
  float h = vUv.y;
  float a = tau*vUv.x;
  float height = tongues(a,h);
  float front = 1.-smoothstep(.0,.12,abs(lit-vUv.x));
  float f = height*(.80+.29*front+.18*pulse)-h;
  float alpha = smoothstep(-.08,.12,f)*fuse(vUv.x)*fade;
  float heat = .33+.44*height+.24*(1.-h)+.13*front;
  gl_FragColor = vec4(flameColor(heat), alpha*(.85-.49*h));
`;

// The old silhouette bends only near the tip. Connect its two edges with a
// raised front ridge and a shallow back, keeping the point a single vertex.
function talon(width: number, height: number, hook: number) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  function section(left: number, right: number, low: number, high: number, depth: number) {
    const mid = (left + right) * .5;
    const y = (low + high) * .5 * height;
    positions.push(left, low * height, 0, mid, y, depth, right, high * height, 0, mid, y, -depth);
    uv.push(0, low, .5, y / height, 1, high, .5, y / height);
  }
  section(-width * .55, width * .48, 0, 0, width * .38);
  section(-width * .36, width * .35, .42, .34, width * .25);
  section(-width * .18 - hook * .55, width * .18 - hook * .35, .66, .72, width * .12);
  positions.push(-hook, height, 0);
  uv.push(.5, 1);
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    for (const row of [0, 4]) {
      const a = row + i, b = row + next;
      indices.push(a, b, a + 4, b, b + 4, a + 4);
    }
    indices.push(8 + i, 8 + next, 12);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  return geo;
}

const obsidian = /* glsl */ `
  float h = vUv.y;
  float split = vUv.x-.38+.045*sin(h*12.)+.018*sin(h*31.);
  float vein = (1.-smoothstep(.018,.075,abs(split))) * smoothstep(.0,.20,h);
  float ridge = smoothstep(.68,.96,vUv.x)*.19;
  float inner = (1.-smoothstep(.0,.24,vUv.x))*.41;
  float light = (ridge + inner + vein*(.62+.32*pulse))*(1.-smoothstep(.76,.98,h));
  vec3 black = vec3(.001,.0016,.0025);
  gl_FragColor = vec4(black+flameColor(light)*smoothstep(.04,.30,light),1.);
`;

export function spiritGrasp(ev: Extract<SkillVfxEvent, {kind: 'cast'}>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  const placed = ev.hitbox.shape === 'ellipse';
  const halfZ = ev.hitbox.halfZ === 'ignore' ? 85 : ev.hitbox.halfZ;
  const radius = placed ? ev.hitbox.rangeX : Math.min(108, halfZ * (ctx.is3D ? 1.35 * .76 : 1));
  root.position.set(ev.x, -ev.y, 0);
  const field = new THREE.Group();
  field.position.x = placed ? 0 : ev.facing * ev.hitbox.rangeX * .52;
  if (!ctx.is3D) field.rotation.x = Math.asin(1 / 1.35);
  root.add(field);
  const uniforms = {
    time: { value: 0 }, lit: { value: 0 }, fade: { value: 1 },
    clench: { value: 0 }, pulse: { value: 0 },
  };
  const common = /* glsl */ `
    uniform float time, lit, fade, clench, pulse;
    varying vec2 vUv;
  `;
  function shader(fragment: string, solid = false) {
    const mat = new THREE.ShaderMaterial({
      uniforms, transparent: !solid, depthWrite: solid, side: THREE.DoubleSide,
      vertexShader: common + 'void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: common + fire + 'void main(){' + fragment + '}',
    });
    mat.forceSinglePass = !ctx.is3D;
    mat.userData.solidVfx = solid;
    return mat;
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(radius*2.36,radius*2.36), shader(pit));
  ground.rotation.x = -Math.PI/2;
  ground.position.y = 1.5;
  ground.renderOrder = -3;
  field.add(ground);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius*.91,radius*.945,1,96,1,true), shader(fence));
  wall.renderOrder = -1;
  field.add(wall);

  // Signed X chooses the jaw. Unequal lengths and depths keep the open
  // silhouette legible and let the teeth pass each other on the bite.
  const black = shader(obsidian, true);
  const fingers = [
    { x: -.71, z: -.09, width: 31, height: 105, hook: 32, tilt: .39 },
    { x: -.38, z:  .45, width: 23, height:  77, hook: 20, tilt: .28 },
    { x: -.12, z: -.57, width: 32, height: 123, hook: 15, tilt: .13 },
    { x:  .34, z: -.35, width: 25, height:  96, hook: 23, tilt: .27 },
    { x:  .67, z:  .23, width: 35, height: 114, hook: 37, tilt: .43 },
  ].map(spec => {
    const claw = new THREE.Mesh(talon(spec.width, spec.height, spec.hook), black);
    field.add(claw);
    return { ...spec, claw };
  });

  return {
    root, duration: END,
    update(t) {
      const rise = 1 - (1 - sat((t - IGNITE) / .17)) ** 3;
      const close = sat((t - SNAP) / (BITE - SNAP)) ** 2.2;
      const settle = Math.sin(Math.PI * sat((t - BITE) / .07));
      const retract = smooth((t - .72) / .30);
      const pulse = Math.exp(-Math.abs(t - BITE) * 16);
      uniforms.time.value = t;
      uniforms.lit.value = Math.min(1.16, t / IGNITE * 1.04);
      uniforms.clench.value = close;
      uniforms.pulse.value = pulse;
      uniforms.fade.value = 1 - smooth((t - .66) / (END - .66));
      wall.scale.y = radius * .39 * (1 + .27 * pulse) * (1 - .72 * retract);
      wall.position.y = 1.5 + wall.scale.y * .5;

      const spread = (.63 + .37 * rise) * (1 - .77 * close);
      const tension = smooth((t - IGNITE - .17) / .07) * (1 - close);
      fingers.forEach(({ claw, x, z, tilt }, i) => {
        const side = Math.sign(x);
        const jitter = Math.sin(t * 78 + i * 2.1) * tension;
        claw.visible = rise > 0 && retract < 1;
        claw.position.set(radius * x * spread + jitter * 1.5, -1 - retract * 10, radius * z * spread);
        claw.rotation.z = side * (tilt * (2.2 * close - rise) + .045 * settle) + jitter * .032;
        claw.scale.set(side, rise * (1 + .06 * tension - .05 * settle) * (1 - retract), 1);
      });
    },
  };
}
