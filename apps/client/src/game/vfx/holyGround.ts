import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { featherMesh } from './featherVfx';
import type { VfxEffect } from './witchVfx';

/**
 * 성직자 R 「빛의 성역」, 3D room only: a light falls from above and spreads over the floor in the shape of a cross window.
 * Whoever stands in it gets a light of their own. At the end the light gathers and goes back up.
 * Units are combat px around the centre; +Y up. The light is white inside and gold where it ends.
 */

const OPEN = { from: 0.14, sec: 0.5 };
const CLOSE_SEC = 0.55;
const FEATHERS = 10;
const TAU = Math.PI * 2;
const { clamp, smoothstep } = THREE.MathUtils;
const easeOut = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 3;

const PLAIN_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 p = vec4(position,1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * p;
  }
`;

/** Thin light looks gold, full light white, so that it never turns grey over the dark floor. */
const LIGHT = /* glsl */ `
  const vec3 AMBER = vec3(1.,.43,.075);
  const vec3 PALE = vec3(1.,.72,.31);
  vec4 lightOf(float amount) {
    float a = clamp(amount,0.,1.);
    vec3 c = mix(AMBER,PALE,smoothstep(.10,.6,a));
    return vec4(mix(c,vec3(1.),smoothstep(.5,.95,a)),a);
  }
`;

export function lightMaterial(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader: PLAIN_VS, fragmentShader: LIGHT + fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}

/** As bright as three of it lying on one another, which is how the user liked it. */
const THRICE = /* glsl */ `
  float thrice(float a) { float left = 1.-a; return 1.-left*left*left; }
`;
/** what the floor throws on whoever stands on it */
const FROM_BELOW = new THREE.Color(1, 0.72, 0.34);

const FLOOR_SIZE = 1.12;
const FLOOR_FS = /* glsl */ `
  ${THRICE}
  uniform float open, clock;
  varying vec2 vUv;
  float line(float d, float w) { float aa = fwidth(d); return 1.-smoothstep(w-aa,w+aa,abs(d)); }
  void main() {
    vec2 p = (vUv*2.-1.)*${FLOOR_SIZE.toFixed(2)};
    float r = length(p);
    // everything keeps its place; the light only uncovers it
    float shown = 1.-smoothstep(open*1.06-.09,open*1.06,r);
    if (shown <= 0.) discard;
    float pool = (.09+.05*smoothstep(1.,.2,r)) * (1.-smoothstep(.93,.95,r));

    // the window: a cross with flared arms and round ends, and a small pane between each two arms
    vec2 a = abs(p);
    float along = max(a.x,a.y), side = min(a.x,a.y);
    float arm = max(side-(.045+.105*smoothstep(.16,.80,along)*along/.8), r-.80);
    float mullion = min(abs(side)-.007, abs(along-.30)-.008);
    float cross = max(arm,-mullion);
    vec2 d = (a.x+a.y)*.70711*vec2(1.,0.) + (a.x-a.y)*.70711*vec2(0.,1.);
    float pane = max(length((d-vec2(.60,0.))*vec2(.72,1.))-.085, -(abs(d.y)-.006));
    float glass = min(cross,pane);
    float aa = fwidth(glass);
    float lit = 1.-smoothstep(-aa,aa,glass);
    float spill = exp(-max(glass,0.)*17.)*(1.-lit);
    // light through a window is never quite even, and moves a little
    float sway = .5+.5*sin(p.x*3.1+clock*.8+sin(p.y*2.3-clock*.6));
    float breath = .96+.04*sin(clock*2.4);
    float deep = smoothstep(0.,.055,-glass);
    float amount = pool + lit*(.46+.32*deep+.08*sway+.06*(1.-r)) * breath + spill*.24;

    amount = max(amount, .80*line(r-.975,.0075));
    amount = max(amount, .40*line(r-.905,.003));
    float edge = exp(-abs(r-open*1.02)*22.)*(1.-smoothstep(.9,1.,open));
    vec4 c = lightOf(amount+edge*.8);
    gl_FragColor = vec4(c.rgb,thrice(c.a*shown*(1.-smoothstep(1.02,1.1,r))));
  }
`;

/** A low hem of light along the border. */
const HEM_FS = /* glsl */ `
  ${THRICE}
  uniform float open, clock;
  varying vec2 vUv;
  void main() {
    float w = .8+.2*sin(vUv.x*${(TAU * 6).toFixed(4)}+clock*1.3)*sin(vUv.x*${(TAU * 11).toFixed(4)}-clock*.9);
    vec4 c = lightOf(pow(1.-vUv.y,2.4)*.42*w*open);
    gl_FragColor = vec4(c.rgb,thrice(c.a));
  }
`;

/** A pillar: full white almost to its sides, gold only at the rim. `cut`: where it begins and ends, from the floor up. */
const PILLAR_FS = /* glsl */ `
  uniform vec2 cut;
  uniform float power;
  varying vec2 vUv;
  void main() {
    float h = vUv.y;
    float x = abs(vUv.x*2.-1.);
    float body = 1.-smoothstep(.40,.62,x);
    float rim = exp(-max(x-.46,0.)*7.)*(1.-smoothstep(.8,1.,x));
    float ends = smoothstep(cut.x-.001,cut.x+.10*step(.001,cut.x),h)*(1.-smoothstep(cut.y-.08,cut.y,h));
    gl_FragColor = lightOf((body+rim*.62)*ends*power);
  }
`;

/** The light over someone who is blessed: strongest at the top, where it comes from. */
const SHAFT_FS = /* glsl */ `
  uniform float power, clock;
  varying vec2 vUv;
  void main() {
    float half_ = mix(.92,.44,vUv.y);
    float x = abs(vUv.x*2.-1.)/half_;
    float strands = .82+.18*sin(vUv.x*31.+clock*.7);
    float amount = (1.-smoothstep(.15,1.,x))*strands*smoothstep(0.,.10,vUv.y)*(1.-smoothstep(.62,1.,vUv.y));
    vec4 c = lightOf(amount*.40*power);
    gl_FragColor = vec4(mix(c.rgb,PALE,.6),c.a);
  }
`;

const MARK_FS = /* glsl */ `
  ${THRICE}
  uniform float power, clock;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv*2.-1.;
    float r = length(p), a = atan(p.y,p.x)+clock*.7;
    float aa = fwidth(r);
    float ring = 1.-smoothstep(.028-aa,.028+aa,abs(r-.74));
    // four points on the ring, like the ends of a cross
    float turn = abs(mod(a+.7854,1.5708)-.7854);
    float point = 1.-smoothstep(-.02,.02,abs(r-.74)*.55+turn*r-.13);
    float glow = exp(-abs(r-.74)*11.)*.34 + .16*(1.-smoothstep(.1,.74,r));
    vec4 c = lightOf((max(max(ring,point)*.95,glow))*power*(1.-smoothstep(.92,1.,r)));
    gl_FragColor = vec4(c.rgb,thrice(c.a));
  }
`;

const flat = () => new THREE.PlaneGeometry();

export function holyGround(ev: Extract<SkillVfxEvent, { kind: 'zone' }>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const R = ev.radius;
  const duration = ev.sec + 0.3;
  const clock = { value: 0 }, open = { value: 0 };
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, order: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = order;
    parent.add(mesh);
    return mesh;
  };

  const floor = add(root, flat(), lightMaterial(FLOOR_FS, { open, clock }), -3);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 1.5;
  floor.scale.setScalar(R * 2 * FLOOR_SIZE);
  const hem = add(root, new THREE.CylinderGeometry(R * 0.975, R * 0.975, 1, 72, 1, true), lightMaterial(HEM_FS, { open, clock }), 1);
  hem.scale.y = 30;
  hem.position.y = 16;

  const cut = { value: new THREE.Vector2(1, 1) }, beamPower = { value: 1 };
  const beam = add(root, flat(), lightMaterial(PILLAR_FS, { cut, power: beamPower }), 4);
  const BEAM_H = 480;
  beam.position.set(0, BEAM_H / 2, -6); // behind the priest

  const feathers = featherMesh(FEATHERS);
  feathers.renderOrder = 5;
  root.add(feathers);
  const feather = new THREE.Object3D();

  const blessed = new THREE.Group();
  root.add(blessed);
  const power = { value: 0 };
  const shaft = add(blessed, flat(), lightMaterial(SHAFT_FS, { power, clock }), 2);
  shaft.scale.set(96, 230, 1);
  shaft.position.set(0, 115, -6); // behind them: it must not wash the character out
  const mark = add(blessed, flat(), lightMaterial(MARK_FS, { power, clock }), -2);
  mark.rotation.x = -Math.PI / 2;
  mark.position.y = 3;
  mark.scale.setScalar(82);

  const floorLight = { color: FROM_BELOW, radius: R, power: 0 };

  return {
    root,
    duration,
    floorLight,
    update(t, dt) {
      const closing = clamp((t - (ev.sec - CLOSE_SEC * 0.5)) / CLOSE_SEC, 0, 1);
      clock.value = t;
      open.value = easeOut((t - OPEN.from) / OPEN.sec) * (1 - closing ** 1.6);
      floorLight.radius = R * open.value;
      floorLight.power = smoothstep(open.value, 0, 0.35);
      floor.visible = hem.visible = open.value > 0.001;
      hem.scale.x = hem.scale.z = Math.max(0.001, open.value);

      // falls and thins out into the floor; in the end a slim one leaves
      const leaving = clamp((t - ev.sec + 0.04) / 0.34, 0, 1);
      if (leaving > 0) {
        cut.value.set(leaving ** 1.4, 1);
        beam.scale.set(40 * (1 - leaving * 0.6), BEAM_H, 1);
      } else {
        cut.value.set(Math.max(0, 1 - t / 0.13), 1);
        beam.scale.set(96 * (1 - smoothstep(t, 0.16, 0.6)), BEAM_H, 1);
      }
      beam.visible = beam.scale.x > 0.5 && leaving < 1;

      for (let i = 0; i < FEATHERS; i++) {
        const life = 3 + (i % 3) * 0.6;
        const age = (t - 0.3 - i * 0.3) / life;
        const u = age - Math.floor(age);
        const turn = Math.floor(age) * 1.9 + i * 2.4;
        const far = R * (0.25 + 0.65 * ((i * 0.618) % 1));
        // it rocks down like a boat: to one side, a stop, to the other
        const rock = t * 2.1 + i * 2.1;
        const sway = Math.sin(rock);
        // it shrinks away rather than fading; none starts that could not land
        const whole = age < 0 || t - u * life > ev.sec - life * 0.7 ? 0 : Math.min(1, u * 8, (1 - u) * 6) * (1 - closing);
        feather.position.set(Math.cos(turn) * far + sway * 16, 165 * (1 - u) + 10 - Math.abs(sway) * 5, Math.sin(turn) * far);
        feather.rotation.set(0.5 * Math.cos(rock * 0.7 + i), 0.9 * Math.sin(t * 0.9 + i * 1.7), (i % 2 ? 1 : -1) * (0.6 + (i % 4) * 0.35) + sway * 0.45);
        feather.scale.setScalar((38 + ((i * 7) % 5) * 5) * whole);
        feather.updateMatrix();
        feathers.setMatrixAt(i, feather.matrix);
      }
      feathers.instanceMatrix.needsUpdate = true;

      const at = closing > 0 ? null : (ev.standing?.() ?? null);
      if (at) blessed.position.set(at.x, 0, at.y);
      const want = at && t > OPEN.from + 0.12 ? 1 : 0;
      power.value += clamp(want - power.value, -dt * 5, dt * 5);
      blessed.visible = power.value > 0.001;
    },
  };
}
