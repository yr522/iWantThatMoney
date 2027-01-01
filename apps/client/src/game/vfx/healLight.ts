import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { addShafts, RAYS } from './scriptureVfx';
import type { VfxEffect } from './witchVfx';

/**
 * Who 「성서의 기도」 heals, 3D room only: a small ball of light opens around them once and is gone, burnt nearly white inside
 * and yellow at its edge, and the scripture's own shafts of light break out of it. At the end it clears from the middle and
 * its rim thins away: a whole ball growing faint would turn brown over the dark room.
 * Units are combat px around the feet; +Y up.
 */

const BALL = { up: 46, from: 8, to: 32, delay: 0.12, sec: 0.85 };
/** of the ball and its shafts together */
const SIZE = 0.6;
/** the scripture's shafts, made to fit the ball */
const SHAFTS = 0.72;
/** the quad against the ball, for the glow outside it */
const ROOM = 1.5;
const { clamp, smoothstep, lerp } = THREE.MathUtils;

/** Always faces the camera; a little nearer than the one inside it. */
const BALL_VS = /* glsl */ `
  uniform float radius;
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.*${ROOM.toFixed(2)};
    vec4 at = modelViewMatrix*vec4(0.,0.,0.,1.);
    at.xy += vAt*radius*length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix*at;
    gl_Position.z -= .03*gl_Position.w;
  }
`;
const BALL_FS = /* glsl */ `
  uniform float full, rim, thin;
  varying vec2 vAt;
  void main() {
    float r = length(vAt), aa = fwidth(r);
    float ball = 1.-smoothstep(1.-aa,1.+aa,r);
    // the light inside, leaving from the middle outwards
    float inner = full*smoothstep(1.-full*1.5,1.45-full,r+.3);
    // what the eye looks through at the edge of a ball
    float edge = rim*exp(-(1.-min(r,1.))*thin);
    float glow = (rim*.55+full*.3)*exp(-max(r-1.,0.)*9.)*(1.-smoothstep(1.2,${ROOM.toFixed(2)},r));
    float a = clamp(mix(glow,max(inner,edge),ball),0.,1.);
    // round: bright where it bulges toward the eye, a deeper yellow where it turns away
    float bulge = sqrt(max(0.,1.-min(r,1.)*min(r,1.)));
    vec3 c = mix(vec3(1.,.36,.03),vec3(1.,.58,.10),smoothstep(.05,.5,a));
    c = mix(c,vec3(1.,.98,.90),smoothstep(.3,.8,full)*smoothstep(.22,.72,bulge)*ball);
    c = mix(c,vec3(1.,.84,.44),smoothstep(.6,.9,edge)*ball*.8);
    gl_FragColor = vec4(c,a);
  }
`;

export function healLight(ev: Extract<SkillVfxEvent, { kind: 'cast' }>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const radius = { value: BALL.from }, full = { value: 0 }, rim = { value: 0 }, thin = { value: 4 };
  const ball = new THREE.Mesh(
    new THREE.PlaneGeometry(),
    new THREE.ShaderMaterial({ uniforms: { radius, full, rim, thin }, vertexShader: BALL_VS, fragmentShader: BALL_FS, transparent: true, depthWrite: false }),
  );
  ball.renderOrder = 4;
  ball.frustumCulled = false;
  const light = new THREE.Group();
  light.scale.setScalar(SIZE);
  light.add(ball);
  root.add(light);
  const clock = { value: 0 }, wide = { value: 0 }, back = { value: 1 };
  const shafts = new THREE.Group();
  shafts.scale.setScalar(SHAFTS);
  addShafts(shafts, { clock, wide, back }, 0.03);
  light.add(shafts);
  return {
    root,
    duration: BALL.delay + BALL.sec,
    update(t) {
      const at = ev.follow?.();
      light.position.set(at?.x ?? 0, BALL.up, at?.y ?? 0);
      const u = clamp((t - BALL.delay) / BALL.sec, 0, 1);
      radius.value = lerp(BALL.from, BALL.to, 1 - (1 - u) ** 3);
      full.value = 0.97 * smoothstep(u, 0, 0.08) * (1 - smoothstep(u, 0.46, 0.68));
      rim.value = 0.9 * smoothstep(u, 0, 0.1) * (1 - smoothstep(u, 0.6, 1));
      thin.value = lerp(5, 16, smoothstep(u, 0.4, 0.95));
      ball.visible = u > 0 && u < 1;
      clock.value = t - BALL.delay + RAYS.out;
      wide.value = smoothstep(u, 0, 0.12) * (1 - smoothstep(u, 0.28, 0.5));
      back.value = u > 0.25 ? 0.3 + 0.7 * wide.value : 1;
      shafts.visible = wide.value > 0;
    },
  };
}
