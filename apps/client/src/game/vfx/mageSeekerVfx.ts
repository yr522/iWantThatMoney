import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { SEEKER_BALL_SCALE } from '../basicAttack';
import { MAGE_COLORS, magicBallExpire, magicBallImpact, magicBallShot, makeStarParticle, SPARKLE_PALETTE } from './mageVfx';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 마법사, last of the basic combo, 3D room only: the glass ball again, bigger and sky blue, with two small stars circling it and a ribbon of
 * light that stays in the air where it has flown, so that its bend after an enemy can be seen.
 */

const { clamp, smoothstep } = THREE.MathUtils;
const POINTS = 30;
/** seconds of flight the ribbon keeps */
const KEEP = 0.34;
const WIDTH = 19 * SEEKER_BALL_SCALE;
const DYE = { deep: MAGE_COLORS.skyBlue, mid: MAGE_COLORS.skyBlue, milky: MAGE_COLORS.milkyPink, rim: MAGE_COLORS.skyBlue };

const RIBBON_VS = /* glsl */ `
  attribute vec3 way;
  uniform float wide;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // its points are already in the room, not on the ball
    vec4 eye = viewMatrix*vec4(position,1.);
    vec3 along = mat3(viewMatrix)*way;
    vec3 side = cross(along,eye.xyz);
    eye.xyz += side/max(length(side),1e-5)*(uv.y*2.-1.)*wide*(.15+.85*uv.x);
    gl_Position = projectionMatrix*eye;
  }
`;
const RIBBON_FS = /* glsl */ `
  uniform float light;
  varying vec2 vUv;
  void main() {
    float u = vUv.x, v = abs(vUv.y*2.-1.);
    float soft = pow(1.-v,1.6);
    float core = 1.-smoothstep(.0,.34,v);
    vec3 color = mix(vec3(.45,.14,1.),vec3(.04,.51,.94),smoothstep(.05,.7,u));
    color = mix(color,vec3(1.,.96,1.),core*(.35+.6*u));
    gl_FragColor = vec4(color,(soft*.55+core*.7)*pow(u,1.3)*(1.-smoothstep(.87,.93,u))*light); // not inside the glass
  }
`;

function ribbon() {
  const geo = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(POINTS * 6), 3).setUsage(THREE.DynamicDrawUsage);
  const way = new THREE.BufferAttribute(new Float32Array(POINTS * 6), 3).setUsage(THREE.DynamicDrawUsage);
  const uv: number[] = [], index: number[] = [];
  for (let i = 0; i < POINTS; i++) {
    uv.push(1 - i / (POINTS - 1), 0, 1 - i / (POINTS - 1), 1);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  geo.setAttribute('position', position);
  geo.setAttribute('way', way);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const uniforms = { wide: { value: 0 }, light: { value: 0 } };
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({ uniforms, vertexShader: RIBBON_VS, fragmentShader: RIBBON_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, uniforms, position, way };
}

function seekerBall(ev: Extract<SkillVfxEvent, { kind: 'projectile' }>): VfxEffect {
  const ball = magicBallShot(ev, 1, DYE);
  const { root } = ball;
  const [orb] = root.children;
  const trail = ribbon();
  root.add(trail.mesh);
  const moons = [0, 1].map((i) => makeStarParticle(root, i ? 15 : 18, SPARKLE_PALETTE[i ? 3 : 1], i * 2.1, { order: 6, viewZ: 4 }));

  const flown: { at: THREE.Vector3; t: number }[] = [];
  const size = new THREE.Vector3();
  const spot = new THREE.Vector3(), before = new THREE.Vector3(), after = new THREE.Vector3();
  /** where it was at `time` */
  const at = (time: number, out: THREE.Vector3) => {
    let i = flown.length - 1;
    while (i > 0 && flown[i - 1].t > time) i--;
    const b = flown[i], a = flown[Math.max(0, i - 1)];
    return out.lerpVectors(a.at, b.at, b.t > a.t ? clamp((time - a.t) / (b.t - a.t), 0, 1) : 1);
  };

  return {
    root,
    duration: ball.duration,
    update(t, dt) {
      ball.update(t, dt);
      orb.scale.multiplyScalar(SEEKER_BALL_SCALE);
      const turn = t * 9;
      moons.forEach((m, i) => {
        const a = turn + i * Math.PI;
        m.position.set(Math.cos(a) * 30, Math.sin(a) * 11, Math.sin(a) * 28);
        m.material.uniforms.uTime.value = t;
        m.material.uniforms.uOpacity.value = smoothstep(t, 0.04, 0.14);
      });

      root.updateWorldMatrix(true, false);
      flown.push({ at: new THREE.Vector3().setFromMatrixPosition(root.matrixWorld), t });
      while (flown.length > 2 && flown[1].t < t - KEEP) flown.shift();
      const from = flown[0].t;
      for (let i = 0; i < POINTS; i++) {
        const time = Math.max(from, t - (KEEP * i) / (POINTS - 1));
        at(time, spot);
        after.subVectors(at(time + 0.02, after), at(time - 0.02, before));
        for (const k of [i * 2, i * 2 + 1]) {
          trail.position.setXYZ(k, spot.x, spot.y, spot.z);
          trail.way.setXYZ(k, after.x, after.y, after.z);
        }
      }
      trail.position.needsUpdate = trail.way.needsUpdate = true;
      trail.uniforms.wide.value = WIDTH * size.setFromMatrixScale(root.matrixWorld).y;
      trail.uniforms.light.value = smoothstep(t, 0.02, 0.1);
    },
  };
}

export function createSeekerEffect(ev: SkillVfxEvent, ctx: VfxContext): VfxEffect | null {
  if (!('vfxId' in ev) || ev.vfxId !== 'mage_seeker_ball') return null;
  switch (ev.kind) {
    case 'projectile':
      return seekerBall(ev);
    case 'impact':
      return magicBallImpact(ev, ctx);
    case 'expire':
      return magicBallExpire(ev, ctx);
    default:
      return null;
  }
}
