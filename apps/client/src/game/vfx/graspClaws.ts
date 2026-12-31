import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';
import { createGraspFire, ghostFire } from './spiritGrasp';

const ROWS = 36;
const HISTORY = 8;
const SECONDS = 2.32;
const sat = (x: number) => Math.min(1, Math.max(0, x));

// Sample the original grasp animation at fixed times. The tail can therefore
// look back across the fast bite even at low frame rates, without a frame queue.
function samplePose(elapsed: number, index: number, dirX: number, dirZ: number, radius: number, pose: THREE.Vector4) {
  const t = elapsed * .5 + .5 * THREE.MathUtils.clamp(elapsed - .56, 0, .11);
  const side = dirX >= 0 ? 1 : -1;
  let r: number, angle: number, height: number;
  if (t < .17) {
    const p = 1 - (1 - t / .17) ** 3;
    r = radius * (.72 + .42 * p);
    angle = -side * (.08 + .34 * p);
    height = .04 + p;
  } else if (t < .28) {
    r = radius * 1.14 + Math.sin(t * 91 + index * 1.7) * 3.5;
    angle = -side * .42 + Math.sin(t * 78 + index * 2.1) * .042 + Math.sin(t * 119 + index) * .016;
    height = 1.04 + .07 * (t - .17) / .11;
  } else if (t < .39) {
    const snap = ((t - .28) / .11) ** 2.2;
    r = radius * (1.14 - snap * .88);
    angle = side * (.94 * snap - .42);
    height = 1.11 - snap * .09;
  } else {
    const p = sat((t - .39) / .06);
    const settle = Math.sin(p * Math.PI);
    r = radius * (.26 + settle * .0112);
    angle = side * (.52 + settle * .05);
    height = .98 + .04 * p;
  }
  pose.set(dirX * r, dirZ * r, angle, height);
}

// Preserve the former clawGeo outline at its control points. Two ridges
// join the edges into a solid and a separate strip grows off each edge.
function buildSurface(trail: boolean) {
  const pos: number[] = [], uv: number[] = [], indices: number[] = [];
  const cols = trail ? HISTORY + 1 : 5;
  for (const side of trail ? [-1, 1] : [0]) {
    for (let row = 0; row <= ROWS; row++) {
      const h = row / ROWS;
      for (let col = 0; col < cols; col++) {
        const k = pos.length / 3;
        const x = trail ? side : [-1, 0, 1, 0, -1][col];
        const z = trail ? 0 : [0, 1, 0, -1, 0][col];
        pos.push(x, h, z);
        uv.push(trail ? col / HISTORY : (x + 1) * .5, h);
        if (row && col) indices.push(k-cols-1, k-cols, k, k-cols-1, k, k-1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  return geo;
}

const varyings = /* glsl */ `
  varying vec2 vUv;
  varying float side;
  uniform float seed;
`;

const vertex = /* glsl */ `
  ${varyings}
  #define CLAW_VERTEX
  ${ghostFire}
  uniform vec4 poses[${HISTORY + 1}];
  uniform float hook, lengthY;

  vec3 place(vec3 p, vec4 pose) {
    float c = cos(pose.z), s = sin(pose.z);
    p.y *= pose.w;
    return vec3(pose.x + c*p.x - s*p.y, s*p.x + c*p.y, pose.y + p.z);
  }

  float edge(float signX,float h) {
    bool left = signX < 0.;
    float a = left ? .42 : .34;
    float b = left ? .72 : .66;
    float x0 = left ? -17.6 : 15.36;
    float x1 = left ? -11.52 : 11.2;
    float x2 = left ? -5.76+.35*hook : 5.76+.55*hook;
    float x = h < a ? mix(x0,x1,h/a) : h < b ? mix(x1,x2,(h-a)/(b-a)) : mix(x2,hook,(h-b)/(1.-b));
    float phase = h*8.-clock*5.;
    float cut = grain(vec2(seed + signX*5.,phase))*2.-1.;
    // Displace actual vertices. The trail and the body share the same seam.
    return x + signX * cut * 5.2 * (1.-h) * smoothstep(0.,.12,h);
  }

  void main() {
    float h = position.y;
    vUv = uv;
    side = position.x;
    float x = mix(edge(-1.,h),edge(1.,h),.5+.5*side);
    vec3 local = vec3(x,h*lengthY,position.z*8.*(1.-h));
    vec3 here = place(local,poses[0]);
    #ifdef TRAIL
      float lag = uv.x;
      vec3 past = place(local,poses[int(lag*float(${HISTORY})+.5)]);
      vec3 drift = past - here;
      // Do not turn a fast close into a solid wall of green across the target.
      drift *= min(1., 54./max(length(drift),.01));
      float trailing = smoothstep(-5.,6.,side*drift.x);
      float spread = (12.+9.*h) * (.65+.55*trailing);
      here += drift * (.18+.82*trailing);
      here.x += side * spread * lag;
      here.y += (20.+13.*h) * lag * min(1.,poses[0].w);
      here.z -= 1.4*lag;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(here,1.);
  }
`;

// Signed distance across each face continues beyond the seam: ±1 on the
// claw edges, ±(1 + lag) on the two trailing strips. Both sample one field.
const blackFlame = /* glsl */ `
  // Keep both sides of the claw/fire seam at the same opacity.
  float ghostOpacity(float across) {
    return mix(.81,.36,smoothstep(0.,2.,abs(across))) + .10*bite;
  }
  float attachment(float h) {
    return smoothstep(.0,.12,h)*(1.-smoothstep(.85,1.,h));
  }
  vec3 shade(float across, float h, float lip) {
    vec2 p = vec2(across*1.36 + seed, h*4.3 - clock*2.8);
    float fold = grain(p);
    float curl = grain(p*2.25 + vec2(fold*.85,seed));
    float face = smoothstep(.0,1.6,abs(across));
    float heat = .04 + .22*face + (.24*fold+.31*curl)*(.45+.55*face);
    heat += .07*across + .10*bite + lip*(.26+.23*fold);
    return fireColor(heat);
  }
`;

const surface = /* glsl */ `
  ${varyings}
  ${ghostFire}
  ${blackFlame}
  void main() {
    float h = vUv.y;
    vec2 flow = vec2(vUv.x*3.+seed,h*9.-clock*6.);
    float crack = grain(flow) + .36*grain(flow*2.31);
    float notch = abs(side) + (crack-.68)*.58;
    // Do not cut transparent slots between the solid and an attached tongue.
    float alpha = fade*ghostOpacity(side)*mix(coverage(1.14-notch),1.,attachment(h));
    if (alpha < .02) discard;
    vec3 color = shade(side,h,0.);
    gl_FragColor = vec4(color,alpha);
  }
`;

const tail = /* glsl */ `
  ${varyings}
  ${ghostFire}
  ${blackFlame}
  void main() {
    float lag = vUv.x;
    float h = vUv.y;
    float s = seed+side*13.;
    float flow = h*6. - clock*3.8;
    float curl = grain(vec2(s+lag*2.,flow));
    float shift = (curl-.5)*lag*1.5;
    float d = tongue(vec2(h*5.+shift+s,lag),s);
    float fleck = grain(vec2(flow*2.2+shift,lag*5.+s));
    // Thin necks break first; detached lobes travel up and burn away.
    d += (.55-fleck)*.52 + .12*bite - .10;
    d = max(d,.18-lag*1.45);
    float ends = attachment(h);
    float visible = coverage(d)*ends*(1.-smoothstep(.65,.99,lag));
    float lip = (1.-smoothstep(.015,.17,d))*smoothstep(.02,.34,lag);
    vec3 color = shade(side*(1.+lag),h,lip);
    gl_FragColor = vec4(color,fade*visible*ghostOpacity(1.+lag));
  }
`;

export function spiritGrasp(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const placed = ev.hitbox.shape === 'ellipse';
  const cx = placed ? 0 : ev.hitbox.rangeX * .52;
  const halfZ = ev.hitbox.halfZ === 'ignore' ? 85 : ev.hitbox.halfZ;
  const radius = placed ? ev.hitbox.rangeX : Math.min(108, halfZ * (ctx.is3D ? 1.35 * .76 : 1));
  const bodyGeo = buildSurface(false);
  const trailGeo = buildSurface(true);
  const shared = { clock: { value: 0 }, fade: { value: 1 }, bite: { value: 0 } };
  createGraspFire(root, cx, radius, !!ctx.is3D, shared);

  const claws = Array.from({ length: 5 }, (_, index) => {
    const angle = index * Math.PI * 2 / 5 + .28;
    const dx = Math.cos(angle), dz = ctx.is3D ? Math.sin(angle) : 0;
    const poses = Array.from({ length: HISTORY + 1 }, () => new THREE.Vector4());
    const uniforms = {
      ...shared, poses: { value: poses }, seed: { value: 3.17 + index * 8.41 },
      hook: { value: -dx * 30 }, lengthY: { value: 108 + (index % 2) * 18 },
    };
    for (const trail of [false, true]) {
      const material = new THREE.ShaderMaterial({
        uniforms, defines: trail ? { TRAIL: 1 } : {},
        vertexShader: vertex, fragmentShader: trail ? tail : surface,
        transparent: true, depthWrite: !trail, side: trail ? THREE.DoubleSide : THREE.FrontSide,
      });
      material.userData.graspDepth = !trail;
      const part = new THREE.Mesh(trail ? trailGeo : bodyGeo, material);
      part.position.x = cx;
      part.frustumCulled = false; // Vertex shader moves the surface beyond the unit mesh.
      part.renderOrder = trail ? 3 : 2;
      root.add(part);
    }
    return { index, dx, dz, poses };
  });

  return {
    root, duration: SECONDS,
    update(elapsed) {
      shared.clock.value = elapsed;
      shared.bite.value = Math.exp(-Math.abs(elapsed - .67) * 16);
      shared.fade.value = 1 - sat((elapsed - 1.56) / .76);
      for (const { index, dx, dz, poses } of claws) {
        for (let i = 0; i <= HISTORY; i++) {
          const time = Math.max(0, elapsed - .18 * i / HISTORY);
          samplePose(time, index, dx, dz, radius * .78, poses[i]);
        }
      }
    },
  };
}
