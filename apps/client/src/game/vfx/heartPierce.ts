import * as THREE from 'three';
import { PIERCE } from '../archer/archerPierce';
import type { SkillVfxEvent } from '../skillRuntime';
import { addPart, FLASH_FS, FLASH_VS, glowMaterial, GOLD, grids, halo, RING_FS, RING_VS, ringGeometry, STREAK_FS, STREAK_VS, streakGeometry, type Ring, type Streak } from './archerParts';
import { burst } from './archerShot';
import { featherMesh } from './featherVfx';
import { ARROW_NOCK, ARROW_SHEET, arrowSilhouette, BOW_SHEET, bowSilhouette, readSheet, STRING_TIE } from './wingBow';
import type { VfxEffect } from './witchVfx';

/**
 * 궁수 C 「심장 관통」, 3D room only, in gold. A great winged bow of light opens before the archer, its string is drawn, and
 * with a white flash one large arrow goes: wind streams round it, a wave stays in the air wherever it has passed, and the bow
 * comes apart in feathers. The archer stands still meanwhile, so all of it is one effect from the press to the end.
 * Units are combat px around the archer's feet; +X is the way of the arrow, +Y up.
 */

type Ev<K extends SkillVfxEvent['kind']> = Extract<SkillVfxEvent, { kind: K }>;

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const TAU = Math.PI * 2;

const LOOSE = PIERCE.drawSec;
/** the bow: where its grip is, and how many px its unit is */
const BOW = { x: 66, y: 100, size: 112 };
/** px from nose to nock and a little more */
const ARROW = 236;
/** the string comes this far back */
const PULL = 78;
/** the strike starts 30 px before the archer; the arrow is drawn from the bow on and is at the end with it */
const FLIGHT = (PIERCE.range - 30) / PIERCE.speed;
const REST = BOW.x + STRING_TIE.x * BOW.size;
const TIP_FROM = REST - PULL - ARROW_NOCK * ARROW;
const TIP_TO = PIERCE.range + 50;
const PACE = (TIP_TO - TIP_FROM) / FLIGHT;
const GONE_SEC = 0.16;

/**
 * A flat shape that stands along the flight. On the bow it may turn no more than so far from the camera, or shooting into the
 * depth of the room would show it edge-on; in flight it keeps to the true line and rolls until its face is seen.
 */
const POSE = /* glsl */ `
  uniform float flying; // 0 on the bow, 1 in flight
  vec3 along_, up_;
  void pose(vec3 mid) {
    vec3 eye = normalize(-mid);
    vec3 way = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.)), up = normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.));
    vec3 near = normalize(eye-up*dot(eye,up)), right = cross(up,near);
    float deep = clamp(dot(way,near),-.55,.55);
    vec3 held = right*(dot(way,right) < 0. ? -1. : 1.)*sqrt(1.-deep*deep)+near*deep;
    vec3 face = normalize(eye-way*dot(eye,way)), rolled = cross(face,way);
    if (dot(rolled,up) < 0.) rolled = -rolled;
    along_ = normalize(mix(held,way,flying));
    up_ = normalize(mix(up,rolled,flying));
  }
`;

// ------------------------------------------------------------------ the bow

const BOW_VS = /* glsl */ `
  uniform float bend;
  varying vec2 vAt;
  ${POSE}
  void main() {
    vec2 p = vec2(mix(${BOW_SHEET.left.toFixed(2)},${BOW_SHEET.right.toFixed(2)},uv.x),(uv.y*2.-1.)*${BOW_SHEET.top.toFixed(2)});
    vAt = p;
    // the limbs give as the string is drawn, and the wings with them
    p.x -= bend*p.y*p.y;
    p.y *= 1.-abs(bend)*.16;
    vec4 mid = modelViewMatrix*vec4(${BOW.x.toFixed(1)},${BOW.y.toFixed(1)},0.,1.);
    float unit = length(modelViewMatrix[1].xyz);
    pose(mid.xyz);
    // it stands behind the archer
    mid.xyz -= normalize(-mid.xyz)*16.*unit;
    vec3 at = mid.xyz+(along_*p.x+up_*p.y)*${BOW.size.toFixed(1)}*unit;
    gl_Position = projectionMatrix*vec4(at,1.);
    // the lower wing reaches into the floor: it is drawn where it is, but measured nearer, so that the floor does not cut it
    vec4 nearer = projectionMatrix*vec4(at-normalize(at)*60.*smoothstep(-.4,-.75,p.y)*unit,1.);
    gl_Position.z = nearer.z/nearer.w*gl_Position.w;
  }
`;
const SILHOUETTE = /* glsl */ `
  // white inside, gold where it ends, and light around it
  float lightOf(vec3 art) { return max(art.r*mix(.52,1.06,smoothstep(.42,.93,art.g)),art.b*.58); }
`;
const BOW_FS = /* glsl */ `
  uniform sampler2D art;
  uniform float clock, open, gone, white;
  varying vec2 vAt;
  ${readSheet('bowAt', BOW_SHEET)}
  ${SILHOUETTE}
  void main() {
    vec3 a = bowAt(art,vAt);
    float amount = lightOf(a);
    // it grows out of the grip to the tips of the wings, and goes the same way
    float d = length(vAt*vec2(.9,1.)), front = open*1.6;
    amount *= 1.-smoothstep(front-.16,front,d);
    amount = max(amount,a.b*exp(-abs(d-front)*9.)*1.2*step(open,.999));
    // light runs out along the feathers
    amount *= .90+.16*sin(d*16.-clock*9.);
    float torn = .5+.5*sin(vAt.x*23.+sin(vAt.y*17.)*2.);
    // the wing tips go first, the grip last
    amount *= smoothstep(gone*1.5-.5,gone*1.5,1.-d*.6-torn*.3);
    gl_FragColor = glowOf(amount,.25+.6*abs(vAt.y),white*a.r);
  }
`;
const STRING_VS = /* glsl */ `
  attribute float limb;
  uniform vec2 tie;
  uniform float nock;
  varying vec2 vUv;
  ${POSE}
  void main() {
    vUv = uv;
    vec4 mid = modelViewMatrix*vec4(${BOW.x.toFixed(1)},${BOW.y.toFixed(1)},0.,1.);
    float unit = length(modelViewMatrix[1].xyz);
    pose(mid.xyz);
    mid.xyz -= normalize(-mid.xyz)*15.*unit;
    vec2 a = vec2(tie.x,tie.y*limb), b = vec2(nock,0.), way = normalize(b-a);
    vec2 p = mix(a,b,uv.x)+vec2(-way.y,way.x)*(uv.y*2.-1.)*3.4;
    gl_Position = projectionMatrix*vec4(mid.xyz+(along_*p.x+up_*p.y)*unit,1.);
  }
`;
const STRING_FS = /* glsl */ `
  uniform float power;
  varying vec2 vUv;
  void main() {
    float x = abs(vUv.y*2.-1.);
    gl_FragColor = glowOf(max(1.-smoothstep(.16,.34,x),exp(-x*3.)*.5*(1.-smoothstep(.7,1.,x)))*power,.6,0.);
  }
`;

// ------------------------------------------------------------------ the arrow

const ARROW_VS = /* glsl */ `
  uniform float tip;
  uniform vec2 size;
  varying vec2 vAt;
  ${POSE}
  void main() {
    vec2 p = vec2(mix(${ARROW_SHEET.left.toFixed(2)},${ARROW_SHEET.right.toFixed(2)},uv.x),(uv.y*2.-1.)*${ARROW_SHEET.top.toFixed(2)});
    vAt = p;
    vec4 grip = modelViewMatrix*vec4(${BOW.x.toFixed(1)},${BOW.y.toFixed(1)},0.,1.);
    float unit = length(modelViewMatrix[1].xyz);
    pose(grip.xyz);
    vec3 held = grip.xyz+along_*(tip-${BOW.x.toFixed(1)})*unit, flown = (modelViewMatrix*vec4(tip,${BOW.y.toFixed(1)},0.,1.)).xyz;
    vec3 mid = mix(held,flown,flying);
    mid -= normalize(-mid)*mix(14.,-6.,flying)*unit;
    gl_Position = projectionMatrix*vec4(mid+(along_*p.x*size.x+up_*p.y*size.y)*unit,1.);
  }
`;
const ARROW_FS = /* glsl */ `
  uniform sampler2D art;
  uniform float clock, power, white, drawn;
  varying vec2 vAt;
  ${readSheet('arrowAt', ARROW_SHEET)}
  ${SILHOUETTE}
  void main() {
    vec3 a = arrowAt(art,vAt);
    float amount = lightOf(a);
    // light makes it from the nock to the tip
    float front = mix(-1.25,.15,drawn);
    amount = amount*(1.-smoothstep(front-.06,front,vAt.x))+a.b*exp(-abs(vAt.x-front)*22.)*step(drawn,.999);
    amount *= .94+.10*sin(vAt.x*30.+clock*26.);
    gl_FragColor = glowOf(amount*power,.35-.5*vAt.x,white*a.r);
  }
`;

/** Wind pressed aside by the arrow: a thin cone, seen mostly where it turns away from the eye. */
const CONE_VS = /* glsl */ `
  uniform float tip;
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    vUv = uv;
    float a = uv.x*6.28318, v = uv.y;
    float r = 2.+76.*pow(v,.66)*(1.+.08*sin(a*3.+v*9.-tip*.05));
    vec4 eye = modelViewMatrix*vec4(tip+2.-v*235.,${BOW.y.toFixed(1)}+cos(a)*r,sin(a)*r,1.);
    vN = mat3(modelViewMatrix)*vec3(.35,cos(a),sin(a));
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`;
const CONE_FS = /* glsl */ `
  uniform float clock, power;
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    float a = vUv.x*6.28318, v = vUv.y;
    float side = 1.-abs(dot(normalize(vN),normalize(vEye)));
    // hairs of wind that stream back
    float hair = .5+.5*sin(a*19.+2.5*sin(a*4.+v*5.)+sin(v*14.-clock*60.)*1.4);
    hair *= .55+.45*sin(a*7.-v*8.+clock*42.);
    float amount = (.03+.60*pow(side,2.6)+.50*max(0.,hair))*pow(1.-v,1.25)*smoothstep(0.,.05,v);
    gl_FragColor = glowOf(amount*power,v*1.1,0.);
  }
`;

interface Wisp { angle: number; radius: number; width: number; seed: number; length: number }
const WISPS: Wisp[] = Array.from({ length: 9 }, (_, i) => ({
  angle: i * 2.4,
  radius: 16 + ((i * 11) % 38),
  width: 3.4 + (i % 3) * 2.2,
  seed: i * 1.7,
  length: 210 + ((i * 47) % 150),
}));
/** and sheets of it that flutter behind */
const WISP_VS = /* glsl */ `
  attribute vec4 wisp; // angle, radius, width, seed
  attribute float long_;
  uniform float tip, clock, reach;
  varying vec2 vUv;
  vec3 at(float u) {
    float behind = u*min(long_,reach), wide = wisp.y*(.35+1.1*u), sway = sin(u*7.-clock*24.+wisp.w)*(3.+17.*u);
    vec2 out_ = vec2(cos(wisp.x),sin(wisp.x));
    return vec3(tip-26.-behind,${BOW.y.toFixed(1)}+out_.x*wide-out_.y*sway,out_.y*wide+out_.x*sway);
  }
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(at(uv.x),1.);
    vec3 along = normalize(mat3(modelViewMatrix)*(at(uv.x+.01)-at(uv.x-.01)));
    vec3 side = normalize(cross(along,normalize(eye.xyz)));
    eye.xyz += side*(uv.y*2.-1.)*wisp.z*(.5+1.6*uv.x)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`;
const WISP_FS = /* glsl */ `
  uniform float power;
  varying vec2 vUv;
  void main() {
    float u = vUv.x, v = vUv.y;
    // one edge bright, the other running out, like a veil
    float sheet = pow(v,1.6)*.55*(1.-smoothstep(.93,1.,v))+exp(-abs(v-.9)*22.)*.5;
    gl_FragColor = glowOf(sheet*smoothstep(0.,.08,u)*pow(1.-u,1.1)*power,.2+.8*u,0.);
  }
`;

/** The light that stays on the line the arrow has flown. */
const WAY_VS = /* glsl */ `
  uniform float tip, wide;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(mix(${BOW.x.toFixed(1)},tip-30.,uv.x),${BOW.y.toFixed(1)},0.,1.);
    vec3 side = normalize(cross(normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.)),normalize(eye.xyz)));
    eye.xyz += side*(uv.y*2.-1.)*wide*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`;
const WAY_FS = /* glsl */ `
  uniform float power;
  varying vec2 vUv;
  void main() {
    float x = abs(vUv.y*2.-1.);
    float amount = max(1.-smoothstep(.10,.26,x),exp(-x*3.2)*.55*(1.-smoothstep(.7,1.,x)));
    gl_FragColor = glowOf(amount*smoothstep(0.,.35,vUv.x)*power,vUv.x,0.);
  }
`;

const GROUND_VS = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy*2.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;
/** The blow of the shot runs out over the floor. */
const GROUND_FS = /* glsl */ `
  uniform float age;
  varying vec2 vAt;
  void main() {
    float r = length(vAt), a = atan(vAt.y,vAt.x), front = 1.-pow(1.-age,2.6), left = 1.-age*age;
    float ring = r < front*.9 ? exp((r-front*.9)*(16.+14.*age)) : exp((front*.9-r)*60.);
    float hair = .82+.18*sin(a*13.+3.*sin(a*5.)-age*5.);
    gl_FragColor = glowOf(ring*hair*left*1.05*(1.-smoothstep(.93,1.,r)),r,0.);
  }
`;

// ------------------------------------------------------------------ when

/** the blow on the air at the bow, pushed back; then one wave wherever the arrow goes by */
const WAVES: Ring[] = [
  { radius: 78, grow: 1.35, at: LOOSE - 0.1, life: 0.62, x: BOW.x + 20, wait: 0.1, push: -40, width: 11 },
  { radius: 54, grow: 1.4, at: LOOSE - 0.06, life: 0.58, x: BOW.x + 52, wait: 0.06, push: -44, width: 8.5 },
  { radius: 34, grow: 1.5, at: LOOSE - 0.02, life: 0.54, x: BOW.x + 80, wait: 0.02, push: -46, width: 6.5 },
  ...Array.from({ length: Math.floor((TIP_TO - TIP_FROM - 60) / 84) + 1 }, (_, i) => {
    const x = TIP_FROM + 60 + i * 84;
    return { radius: 42 + (i % 2) * 14, grow: 1.9, at: LOOSE + (x - TIP_FROM) / PACE, life: 0.46, x, wait: 0, push: -34, width: 7.6 - (i % 2) };
  }),
];

const around = (i: number, far: number): [number, number] => [Math.sin(i * 2.4) * far, Math.cos(i * 2.4) * far];
const LINES: Streak[] = [
  // light runs in to the head of the arrow while the string is drawn
  ...Array.from({ length: 26 }, (_, i): Streak => {
    const [up, out] = around(i, 70 + ((i * 17) % 60));
    const back = 40 - ((i * 23) % 90);
    return { from: [BOW.x + 40 + back, BOW.y + up, out], way: [-back * 0.9, -up * 0.93, -out * 0.93], at: 0.2 + 0.022 * i, life: 0.3, length: 30, width: 1.9, hue: (i * 0.37) % 1, bright: i % 2 };
  }),
  // and is torn along when it goes
  ...Array.from({ length: 22 }, (_, i): Streak => {
    const [up, out] = around(i, 10 + ((i * 13) % 48));
    return { from: [20 + ((i * 31) % 110), BOW.y + up, out], way: [300 + ((i * 53) % 260), up * 0.5, out * 0.5], at: LOOSE + 0.008 * (i % 9), life: 0.34 + 0.05 * (i % 4), length: 110 + ((i * 29) % 90), width: 1.5 + (i % 3) * 0.7, hue: (i * 0.37) % 1, bright: i % 2 };
  }),
];
const FEATHERS = 22;

function cast(ev: Ev<'cast'>): VfxEffect {
  const root = new THREE.Group();
  root.scale.x = ev.facing;
  const clock = { value: 0 }, plain = { value: 0 }, none = { value: 0 };
  const tip = { value: TIP_FROM }, flying = { value: 0 };

  const open = { value: 0 }, bend = { value: 0 }, gone = { value: 0 }, bowWhite = { value: 0 };
  const bow = addPart(root, new THREE.PlaneGeometry(1, 1, 1, 28), glowMaterial(GOLD, BOW_VS, BOW_FS, { art: { value: bowSilhouette() }, clock, open, bend, gone, white: bowWhite, flying: none }), 1);
  const tie = { value: new THREE.Vector2() }, nock = { value: 0 }, stringPower = { value: 0 };
  const string = addPart(root, grids([1, -1], 1, 1, { limb: { size: 1, of: (limb) => [limb] } }), glowMaterial(GOLD, STRING_VS, STRING_FS, { tie, nock, power: stringPower, flying: none }), 2);

  const size = { value: new THREE.Vector2(ARROW, ARROW) }, arrowPower = { value: 1 }, arrowWhite = { value: 0 }, drawn = { value: 0 };
  const arrow = addPart(root, new THREE.PlaneGeometry(), glowMaterial(GOLD, ARROW_VS, ARROW_FS, { art: { value: arrowSilhouette() }, clock, tip, size, power: arrowPower, white: arrowWhite, drawn, flying }), 6);

  const wind = { value: 0 }, reach = { value: 0 };
  const cone = addPart(root, new THREE.PlaneGeometry(1, 1, 56, 14), glowMaterial(GOLD, CONE_VS, CONE_FS, { clock, tip, power: wind }), 4);
  const wisps = addPart(
    root,
    grids(WISPS, 36, 1, { wisp: { size: 4, of: (w) => [w.angle, w.radius, w.width, w.seed] }, long_: { size: 1, of: (w) => [w.length] } }),
    glowMaterial(GOLD, WISP_VS, WISP_FS, { clock, tip, reach, power: wind }),
    5,
  );
  const wayPower = { value: 0 }, wide = { value: 10 };
  const way = addPart(root, new THREE.PlaneGeometry(1, 1, 8, 1), glowMaterial(GOLD, WAY_VS, WAY_FS, { tip, wide, power: wayPower }), 3);

  const waves = addPart(root, ringGeometry(WAVES), glowMaterial(GOLD, RING_VS, RING_FS, { clock, white: arrowWhite, heart: none, gone: none }), 3);
  waves.position.y = BOW.y;
  addPart(root, streakGeometry(LINES), glowMaterial(GOLD, STREAK_VS, STREAK_FS, { clock, white: plain }), 5);
  const age = { value: 0 };
  const ground = addPart(root, new THREE.PlaneGeometry(), glowMaterial(GOLD, GROUND_VS, GROUND_FS, { age }), -2);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(BOW.x * 0.5, 2.4, 0);
  ground.scale.setScalar(430);

  const behind = halo(root, GOLD, 170, 150);
  behind.mesh.position.set(BOW.x - 20, BOW.y, -40);
  const ahead = halo(root, GOLD, 260, 66);
  ahead.mesh.position.y = BOW.y;
  const flashPower = { value: 0 }, flashSize = { value: 20 };
  const flash = addPart(root, new THREE.PlaneGeometry(), glowMaterial(GOLD, FLASH_VS, FLASH_FS, { power: flashPower, size: flashSize, before: { value: 10 } }), 7);
  flash.position.y = BOW.y;

  const feathers = featherMesh(FEATHERS, true);
  feathers.renderOrder = 4;
  feathers.userData.keepsAim = true;
  root.add(feathers);
  const feather = new THREE.Object3D();

  const floorLight = { color: new THREE.Color(1, 0.66, 0.26), radius: 190, power: 0 };
  return {
    root,
    duration: LOOSE + 1.35,
    floorLight,
    update(t) {
      clock.value = t;
      const since = t - LOOSE;
      const loose = since >= 0;

      // the bow opens, gives with the string, and springs when it is let go
      open.value = 1 - (1 - clamp(t / 0.42, 0, 1)) ** 2.4;
      const pull = loose ? 0 : smoothstep(t, 0.3, LOOSE - 0.08) + 0.03 * Math.sin(t * 70) * smoothstep(t, LOOSE - 0.25, LOOSE);
      bend.value = loose ? 0.3 * Math.exp(-since * 7) * Math.cos(since * 34) : 0.3 * pull;
      gone.value = clamp((since - 0.14) / 0.36, 0, 1);
      bow.visible = gone.value < 1;
      tie.value.set((STRING_TIE.x - bend.value * STRING_TIE.y ** 2) * BOW.size, STRING_TIE.y * (1 - Math.abs(bend.value) * 0.16) * BOW.size);
      nock.value = loose ? tie.value.x + 16 * Math.exp(-since * 9) * Math.cos(since * 75) : lerp(tie.value.x, REST - BOW.x - PULL, pull);
      stringPower.value = smoothstep(t, 0.2, 0.34) * (1 - smoothstep(since, 0.15, 0.35));
      string.visible = stringPower.value > 0;

      // the arrow lies on the string until it goes
      const end = since - FLIGHT;
      drawn.value = clamp((t - 0.26) / 0.34, 0, 1);
      tip.value = loose ? TIP_FROM + PACE * Math.min(since, FLIGHT + GONE_SEC) : BOW.x + nock.value - ARROW_NOCK * ARROW;
      flying.value = smoothstep(since, 0, 0.05);
      arrow.visible = t > 0.26 && end < GONE_SEC;
      arrowPower.value = 1 - smoothstep(end, 0, GONE_SEC);
      // it is stretched by its own speed, and larger once it is free
      size.value.set(ARROW * lerp(1, 1.2, flying.value), ARROW * lerp(1, 1.5, flying.value));

      const lit = loose ? 1 - smoothstep(since, 0.04, 0.2) : smoothstep(since, -0.07, 0);
      arrowWhite.value = lit * 0.9;
      bowWhite.value = lit * 0.8;
      wind.value = loose ? smoothstep(since, 0, 0.05) * arrowPower.value : 0;
      reach.value = Math.max(0, since) * PACE + 40;
      cone.visible = wisps.visible = wind.value > 0;
      wayPower.value = loose ? 1 - smoothstep(since, 0.12, FLIGHT + 0.25) : 0;
      wide.value = lerp(17, 4, clamp(since / (FLIGHT + 0.15), 0, 1));
      way.visible = wayPower.value > 0;

      // a glint on the head when it is fully drawn, then the blow
      const glint = Math.max(0, 1 - Math.abs(t - (LOOSE - 0.16)) / 0.09) * 0.8;
      flashPower.value = Math.max(glint, lit);
      flash.visible = flashPower.value > 0;
      flash.position.x = loose || lit > glint ? BOW.x + 34 : tip.value - 14;
      flashSize.value = lit > glint ? lerp(70, 128, clamp(since / 0.16, 0, 1)) : 26;
      const held = smoothstep(t, 0.05, 0.6);
      behind.power.value = held * (0.26 + 0.3 * lit) * (1 - smoothstep(since, 0.2, 0.6));
      ahead.mesh.position.x = loose ? tip.value - 90 : tip.value - 110;
      ahead.power.value = smoothstep(t, 0.4, LOOSE) * 0.34 * arrowPower.value;
      floorLight.power = (held * 0.35 + lit * 0.5) * (1 - smoothstep(since, 0.1, 0.7));
      age.value = clamp(since / 0.55, 0, 1);
      ground.visible = age.value > 0 && age.value < 1;

      // the wings come apart in feathers, drawn after the arrow first and then sinking
      feathers.visible = since > 0;
      for (let i = 0; i < FEATHERS && loose; i++) {
        const life = 0.75 + ((i * 0.37) % 1) * 0.5;
        const u = clamp((since - 0.02 * (i % 6)) / life, 0, 1);
        const upper = i % 2 ? 1 : -1;
        const r = ((i * 0.618) % 1) * 0.75 + 0.25;
        const blown = 1 - (1 - u) ** 3;
        feather.position.set(BOW.x - 70 * r + blown * (70 + ((i * 41) % 150)), BOW.y + upper * r * 88 + Math.sin(t * 5 + i) * 7 - 26 * u * u, Math.sin(i * 2.4) * 34 * blown - 6);
        feather.rotation.set(Math.sin(t * 3 + i) * 0.7, Math.cos(t * 2.3 + i * 1.7) * 0.9, upper * (0.9 + r) + t * (i % 3 ? 1.6 : -1.6));
        feather.scale.setScalar(Math.max(0.001, (22 + ((i * 7) % 5) * 5) * Math.min(1, u * 9) * (1 - smoothstep(u, 0.55, 1))));
        feather.updateMatrix();
        feathers.setMatrixAt(i, feather.matrix);
      }
      feathers.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createHeartPierce(ev: SkillVfxEvent): VfxEffect | null {
  if (ev.kind === 'cast') return cast(ev);
  // the cast draws the arrow all the way; this only tells the runtime that it is drawn
  if (ev.kind === 'projectile') return { root: new THREE.Group(), duration: 0, update() {} };
  if (ev.kind === 'impact') return burst(ev, GOLD, 2.1);
  return null;
}
