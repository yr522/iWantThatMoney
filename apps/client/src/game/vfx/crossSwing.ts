import * as THREE from 'three';
import { CROSS_SWING } from '../basicAttack';
import type { SkillVfxEvent } from '../skillRuntime';
import { crossLight } from './crossLight';
import { reliquary } from './descendingCross';
import { addCut, addGlint, addSparks, cutGeometry, placeCut, set, type DawnPalette, type Spark } from './knightVfxParts';
import type { VfxEffect } from './witchVfx';

/**
 * 성직자 basic attack at arm's length, 3D room only: the cross of the falling one, held by its foot and swung flat across
 * the front. Units are combat px; +X is the way the priest aims, +Z toward the viewer, +Y up.
 */

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;

/** White inside, gold only where the light ends. */
const HOLY: DawnPalette = { deep: 0xf2ae58, mid: 0xffcb86, warm: 0xffe6c2, core: 0xffffff };

/** the blade's way: back a little, through the front, and out on the far side */
const WIND_UP = 0.07;
const SWUNG = 0.2;
const END = 0.54;
const FROM = 1.35;
const TO = -1.3;
/** the trail is made longer than the swing, so that its end stays under the cross */
const TRAIL = { from: FROM + 0.1, to: TO - 0.6 };
const FOOT = 20;
const SCALE = 0.84;
const HEIGHT = 50;
/** tipped toward the camera: level it would be seen too flat */
const TILT = 0.34;

/** Drawn as if this much nearer, or the back wall and its pillars would take a bite out of it: in the smallest steps of depth, and about the same in px. */
const NEARER = { steps: 12000, px: 60 };

function angleAt(t: number): number {
  if (t < WIND_UP) return FROM + 0.22 * Math.sin((clamp(t / WIND_UP, 0, 1) * Math.PI) / 2);
  const u = clamp((t - WIND_UP) / (SWUNG - WIND_UP), 0, 1);
  const swung = lerp(FROM + 0.22, TO, 1 - (1 - u) ** 1.9);
  // it is heavy: it carries on a little after the blow
  return swung - 0.16 * (1 - Math.exp(-Math.max(0, t - SWUNG) * 14));
}

const FAN_VS = /* glsl */ `
  varying vec2 at;
  void main() {
    at = vec2(position.x,position.z);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
/** The holy border of the swing on the floor: two thin arcs with a row of diamonds between, drawn as the cross passes over. */
const FAN_FS = /* glsl */ `
  uniform float head, light, open, reach;
  varying vec2 at;
  float line(float d, float w) { return 1.-smoothstep(w,w+1.2,abs(d)); }
  void main() {
    float r = length(at), a = atan(at.y,at.x);
    float behind = a-head;
    if (behind < 0. || abs(a) > open || r > reach+4.) discard;
    float ends = 1.-smoothstep(open-.22,open,abs(a));
    float outer = line(r-reach,1.5)+.8*line(r-reach+16.,.8);
    float cell = open*2./9.;
    vec2 q = vec2((fract((a+open)/cell)-.5)*cell*(reach-8.),r-reach+8.);
    outer += 1.-smoothstep(.75,1.,abs(q.x)/8.+abs(q.y)/4.6);
    float fresh = exp(-behind*2.2);
    float wash = smoothstep(reach*.2,reach,r)*.34*fresh;
    float lit = clamp(outer,0.,1.)*(.45+.55*fresh)+wash;
    gl_FragColor = vec4(mix(vec3(1.,.50,.10),vec3(1.,.95,.76),clamp(outer,0.,1.)),lit*ends*light);
  }
`;

function floorFan(root: THREE.Object3D) {
  const open = THREE.MathUtils.degToRad(CROSS_SWING.fanDeg) + 0.1;
  const reach = CROSS_SWING.reach + 6;
  const geo = new THREE.RingGeometry(24, reach + 5, 40, 1, -open, open * 2);
  geo.rotateX(Math.PI / 2);
  const uniforms = { head: { value: 9 }, light: { value: 0 }, open: { value: open }, reach: { value: reach } };
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({ uniforms, vertexShader: FAN_VS, fragmentShader: FAN_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  mesh.position.y = 2;
  mesh.userData.keepsAim = true;
  root.add(mesh);
  return uniforms;
}

function bringNearer(material: THREE.Material) {
  material.polygonOffset = true;
  material.polygonOffsetUnits = -NEARER.steps;
}

/** Afterimages of the cross: how far behind it in time, and how strong. */
const GHOSTS = [
  { ago: 0.014, light: 0.34 },
  { ago: 0.03, light: 0.2 },
  { ago: 0.048, light: 0.1 },
];

/** `wall`: from the priest to the back wall. With less room than the cross needs, the swing gets flatter. */
export function crossSwing(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, wall = Infinity): VfxEffect {
  const root = new THREE.Group();
  root.scale.x = ev.facing;
  const fan = floorFan(root);

  const plane = new THREE.Group();
  plane.userData.keepsAim = true;
  plane.position.y = HEIGHT;
  plane.rotation.x = TILT;
  const room = clamp((wall + NEARER.px) / 140, 0.5, 1);
  const aim = ev.aim ?? { x: ev.facing, y: 0 };
  plane.scale.set(lerp(1, room, Math.max(0, -aim.y)), 1, lerp(1, room, Math.abs(aim.x)));
  root.add(plane);

  // foot in the hand, top pointing outward, its broad side up to the viewer
  const held = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)),
  );
  const geo = reliquary();
  const pivot = (material: THREE.Material, order: number) => {
    bringNearer(material);
    const turn = new THREE.Group();
    const cross = new THREE.Mesh(geo, material);
    cross.quaternion.copy(held);
    cross.position.x = FOOT;
    cross.scale.setScalar(SCALE);
    cross.renderOrder = order;
    turn.add(cross);
    plane.add(turn);
    return { turn, cross };
  };
  const light = crossLight();
  const body = pivot(light.metal, 6);
  const jewel = addGlint(body.cross, 150, HOLY, 24);
  jewel.position.set(0, 100, 8);
  const ghosts = GHOSTS.map((g) => ({
    ...g,
    ...pivot(new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, depthWrite: false }), 4),
  }));

  const wide = addCut(plane, cutGeometry({ inner: 64, outer: 142, ...TRAIL, arch: 8 }), HOLY, 5.3);
  // the end of the crossbar nearer the priest draws a thin line of its own
  const thin = addCut(plane, cutGeometry({ inner: 50, outer: 66, ...TRAIL, arch: 3 }), HOLY, 1.9);
  for (const cut of [wide, thin]) {
    placeCut(cut, (m) => {
      m.position.y = -2;
      bringNearer(m.material);
    });
  }

  const sparks = addSparks(
    plane,
    HOLY,
    Array.from({ length: 13 }, (_, i): Spark => {
      const u = (i + 0.5) / 13;
      const a = lerp(0.9, TO, u);
      const r = 112 + ((i * 17) % 32);
      const along = 150 + ((i * 53) % 130);
      return {
        from: [Math.cos(a) * r, 3, Math.sin(a) * r],
        vel: [Math.sin(a) * along + Math.cos(a) * 70, 20 + ((i * 31) % 60), -Math.cos(a) * along + Math.sin(a) * 70],
        delay: WIND_UP + 0.03 + u * 0.08,
        life: 0.22 + ((i * 7) % 5) * 0.03,
        size: 4 + ((i * 5) % 4),
      };
    }),
    { drag: 5, lift: 50 },
  );

  return {
    root,
    duration: END,
    update(t) {
      const angle = angleAt(t);
      const since = t - CROSS_SWING.hitSec;
      const alpha = smoothstep(t, 0, 0.05) * (1 - smoothstep(t, 0.3, 0.44));
      body.turn.rotation.y = -angle;
      light.uniforms.alpha.value = alpha;
      light.uniforms.age.value = since;
      light.uniforms.charge.value = smoothstep(t, 0, WIND_UP) * (1 - smoothstep(since, 0.02, 0.2));
      light.uniforms.impact.value = Math.exp(-Math.abs(since) * 22) * 0.7;
      set(jewel, { uOpacity: alpha * (0.35 + 0.65 * Math.exp(-Math.abs(since) * 12)) });

      for (const g of ghosts) {
        const then = angleAt(t - g.ago);
        g.turn.rotation.y = -then;
        // only while it moves fast
        g.cross.material.opacity = g.light * alpha * clamp((then - angle) * 5, 0, 1);
      }

      const gone = clamp((t - SWUNG) / (END - SWUNG), 0, 1);
      const passed = clamp((TRAIL.from - angle - 0.07) / (TRAIL.from - TRAIL.to), 0, 1) * (t > WIND_UP ? 1 : 0);
      for (const [cut, strength] of [[wide, 0.84], [thin, 0.6]] as const) {
        set(cut.body, { uTime: t, uHead: passed, uTail: 1.05, uErode: gone * 0.95, uOpacity: strength * (1 - gone ** 3) });
        set(cut.line, { uHead: passed, uTail: Math.max(0.05, 0.85 * (1 - gone)), uOpacity: strength * (1 - gone) ** 1.6 });
      }
      set(sparks, { uTime: t });

      fan.head.value = t > WIND_UP ? angle : 9;
      fan.light.value = 1 - smoothstep(t, 0.3, END);
    },
  };
}

/** What the swing leaves on whoever it strikes: one flash in the shape of a cross, and slivers thrown the way it went. */
export function crossSwingHit(ev: Extract<SkillVfxEvent, { kind: 'impact' }>): VfxEffect {
  const root = new THREE.Group();
  const way = ev.aim ?? { x: 1, y: 0 };
  const light = crossLight();
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(250, 250), light.strike);
  // clear of the body it strikes
  flash.position.set(0, 58, 46);
  flash.renderOrder = 8;
  root.add(flash);
  const glint = addGlint(root, 170, HOLY, 60);
  glint.position.y = 52;
  const sparks = addSparks(
    root,
    HOLY,
    Array.from({ length: 10 }, (_, i): Spark => {
      const a = (i * TAU) / 10 + 0.3;
      const fast = 150 + ((i * 67) % 150);
      // the cross goes from the near side to the far one
      return {
        from: [0, 52, 8],
        vel: [Math.cos(a) * fast * 0.7 + way.x * 90 + way.y * 130, Math.sin(a) * fast * 0.7 + 60, way.y * 90 - way.x * 130],
        life: 0.2 + ((i * 3) % 4) * 0.04,
        size: 5 + (i % 3) * 1.5,
      };
    }),
    { drag: 6, lift: -160 },
  );
  return {
    root,
    duration: 0.36,
    update(t) {
      light.uniforms.impact.value = 1 - smoothstep(t, 0.03, 0.26);
      flash.scale.setScalar(0.7 + 0.5 * (1 - Math.exp(-t * 22)));
      set(glint, { uOpacity: 1 - smoothstep(t, 0.05, 0.2) });
      set(sparks, { uTime: t });
    },
  };
}
