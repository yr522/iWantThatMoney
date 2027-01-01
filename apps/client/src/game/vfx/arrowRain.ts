import * as THREE from 'three';
import { RAIN } from '../archer/archerRain';
import type { SkillVfxEvent } from '../skillRuntime';
import { addPart, DAWN, FLASH_FS, FLASH_VS, glowMaterial, halo, LEAN, RING_FS, RING_VS, ringGeometry, type Ring } from './archerParts';
import type { VfxEffect } from './witchVfx';

/**
 * 궁수 F 「빛 화살비」, 3D room only. Over the archer's head three circles open one above the other and stay: two brush strokes,
 * as on every shot, and the widest, lowest one, the border of a magic circle that turns slowly. Arrows go up through them.
 * On the picked place arrows pour down: one large arrow with its light and its splash, drawn many times over by the GPU.
 * Units are combat px around the feet or the middle of the place; +Y up.
 */

type Ev<K extends SkillVfxEvent['kind']> = Extract<SkillVfxEvent, { kind: K }>;

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ the arrow

/** tip at 0, tail up at +Y */
function arrowGeometry(): THREE.BufferGeometry {
  const points = [[0.01, 0], [2.6, 13], [7, 36], [8.2, 42], [3, 50], [2.7, 62], [2.5, 84], [1.8, 138], [0.01, 150]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(points, 12);
}
const ARROW_FS = /* glsl */ `
  varying vec3 vN, vEye;
  varying float vUp, vLeft;
  void main() {
    float facing = abs(dot(normalize(vN),normalize(vEye)));
    float amount = .46*smoothstep(0.,.25,facing)+.64*smoothstep(.3,.8,facing);
    gl_FragColor = glowOf(amount*vLeft*(1.-.5*smoothstep(70.,150.,vUp)),.25+vUp/120.,0.);
  }
`;
const UPWARD_VS = /* glsl */ `
  uniform float power;
  varying vec3 vN, vEye;
  varying float vUp, vLeft;
  void main() {
    vec4 eye = modelViewMatrix*vec4(position,1.);
    vN = normalMatrix*normal; vEye = -eye.xyz; vUp = position.y; vLeft = power;
    gl_Position = projectionMatrix*eye;
  }
`;

// ------------------------------------------------------------------ over the head

const DRAW = RAIN.drawSec;
const HELD = DRAW + RAIN.heldSec;
/** how high the lowest circle hangs, and how far above it the others */
const CROWN_UP = 124;
const BORDER = { radius: 74, at: 0.06, turn: 0.5 };
/** they neither age nor are pushed while the archer holds them up */
const FOREVER = 1e3;
const CIRCLES: Ring[] = [
  { radius: 46, grow: 1, at: 0.19, life: FOREVER, x: 23, wait: FOREVER - 1, push: 0, width: 7.2 },
  { radius: 25, grow: 1, at: 0.31, life: FOREVER, x: 42, wait: FOREVER - 1, push: 0, width: 5.6 },
];
const GONE_SEC = 0.32;
/** one arrow after another goes up */
const SHOT_EVERY = 0.24;
const SHOT_HIGH = 520;

/** how much more than its radius the border is drawn on, for the thorns and the glow */
const BORDER_REACH = 1.5;
const BORDER_VS = /* glsl */ `
  varying vec2 vAt;
  ${LEAN}
  void main() {
    vAt = position.xy*2.;
    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 mid = modelViewMatrix*vec4(0.,0.,0.,1.);
    vec3 n = leaned(along,normalize(-mid.xyz),.34);
    vec3 side = normalize(cross(normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.)),n));
    mid.xyz += (side*vAt.x+cross(n,side)*vAt.y)*${(BORDER.radius * BORDER_REACH).toFixed(1)}*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*mid;
  }
`;
/** Lines, stars and thorns of the border only: the middle stays empty. */
const BORDER_FS = /* glsl */ `
  uniform float turn, open, white, gone;
  varying vec2 vAt;
  const float PART = ${(TAU / 12).toFixed(5)};
  float aa; // one pixel, taken once: where a star ends and the next begins it cannot be measured
  float fill(float d, float soft) { return 1.-smoothstep(-soft,soft,d); }
  void main() {
    vec2 p = vAt*${BORDER_REACH.toFixed(2)}/max(.01,open);
    float r = length(p), a = atan(p.y,p.x)+turn;
    aa = fwidth(r)*.8;
    if (r > ${BORDER_REACH.toFixed(2)} || r < .3) discard;
    float amount = max(fill(abs(r-1.)-.030,aa),fill(abs(r-.735)-.019,aa));
    amount = max(amount,fill(abs(r-.925)-.008,aa)*.75);
    // in the band a star with four drawn-in points, then a small one, and so on round
    float cell = floor(a/PART), x = (fract(a/PART)-.5)*PART*r, y = r-.845;
    float big = mod(cell,2.);
    vec2 reach = mix(vec2(.085,.055),vec2(.20,.105),big);
    amount = max(amount,fill(sqrt(abs(x)/reach.x)+sqrt(abs(y)/reach.y)-1.,aa*5.));
    // thorns outward over the large stars, inward over the small ones
    float out_ = (r-1.)/.24, in_ = (.735-r)/.15;
    if (big > .5 && out_ > 0. && out_ < 1.) amount = max(amount,fill(abs(x)-.060*pow(1.-out_,1.6),aa));
    if (big < .5 && in_ > 0. && in_ < 1.) amount = max(amount,fill(abs(x)-.045*pow(1.-in_,1.6),aa));
    float glow = exp(-abs(r-1.)*9.)*.52+exp(-abs(r-.735)*13.)*.26;
    float band = smoothstep(.72,.75,r)*(1.-smoothstep(.99,1.01,r))*.20;
    glow *= 1.-smoothstep(1.2,${BORDER_REACH.toFixed(2)},r);
    gl_FragColor = glowOf(max(amount,max(glow,band))*(1.-gone),.5-.5*p.y,white*.8);
  }
`;

function overhead(): VfxEffect {
  const root = new THREE.Group();
  // what opens along +X opens upward
  const crown = new THREE.Group();
  crown.rotation.z = Math.PI / 2;
  crown.position.y = CROWN_UP;
  root.add(crown);

  const clock = { value: 0 }, white = { value: 0 }, gone = { value: 0 };
  const turn = { value: 0 }, open = { value: 0 };
  const border = addPart(crown, new THREE.PlaneGeometry(), glowMaterial(DAWN, BORDER_VS, BORDER_FS, { turn, open, white, gone }), 2);
  addPart(crown, ringGeometry(CIRCLES), glowMaterial(DAWN, RING_VS, RING_FS, { clock, white, gone, heart: { value: 0 } }), 3);
  const around = halo(crown, DAWN, 120, 128);
  around.mesh.position.set(14, 0, -40); // behind the archer: it must not wash them out
  const above = halo(crown, DAWN, 250, 46);
  above.mesh.position.x = 190;

  const power = { value: 0 };
  const shot = addPart(root, arrowGeometry(), glowMaterial(DAWN, UPWARD_VS, ARROW_FS, { power }, THREE.FrontSide), 5);
  shot.rotation.x = Math.PI; // tip up
  const flashPower = { value: 0 }, flashSize = { value: 30 };
  const flash = addPart(root, new THREE.PlaneGeometry(), glowMaterial(DAWN, FLASH_VS, FLASH_FS, { power: flashPower, size: flashSize, before: { value: 0 } }), 6);
  flash.position.y = CROWN_UP + 12;

  return {
    root,
    duration: HELD + GONE_SEC,
    update(t) {
      clock.value = t;
      turn.value = t * BORDER.turn;
      open.value = 1 - (1 - clamp((t - BORDER.at) / 0.24, 0, 1)) ** 3;
      border.visible = open.value > 0.01;

      const leaving = clamp((t - HELD) / GONE_SEC, 0, 1);
      gone.value = leaving;
      crown.scale.setScalar(1 + 0.3 * (1 - (1 - leaving) ** 2));

      // the first is drawn for a moment; then one follows another until the archer lowers the bow
      const since = t - DRAW + 0.08;
      const n = Math.floor(since / SHOT_EVERY);
      const age = since - n * SHOT_EVERY;
      const first = n <= 0;
      shot.visible = t < HELD;
      if (since < 0) {
        const k = clamp(t / (DRAW - 0.08), 0, 1);
        shot.position.y = lerp(CROWN_UP + 44, CROWN_UP + 30, k);
        shot.scale.set(0.9 * k, lerp(0.3, 0.8, k), 0.9 * k);
        power.value = smoothstep(t, 0, 0.1);
      } else {
        const k = age / SHOT_EVERY;
        shot.position.y = CROWN_UP + 30 + SHOT_HIGH * k;
        shot.scale.set(0.9, 0.8 + 0.8 * k, 0.9);
        power.value = 1;
      }
      // the circles light up white as an arrow goes through them, most of all the first time
      const lit = since < 0 ? smoothstep(since, -0.05, 0) : 1 - smoothstep(age, 0.02, first ? 0.2 : 0.15);
      const strong = (first ? 1 : 0.5) * (t < HELD ? 1 : 0);
      white.value = lit * strong * 0.9;
      flashPower.value = lit * strong;
      flash.visible = flashPower.value > 0;
      flashSize.value = lerp(26, first ? 62 : 40, clamp(age / 0.15, 0, 1));
      const shine = smoothstep(t, 0.05, DRAW) * (1 - leaving);
      around.power.value = shine * (0.34 + 0.2 * lit * strong);
      above.power.value = (since < 0 ? 0 : shine) * (0.3 + 0.2 * lit * strong);
    },
  };
}

// ------------------------------------------------------------------ the rain

/** one arrow's round: it falls, stands in the floor for a moment, and starts again somewhere else */
const FALL = 0.2;
const ROUND = 0.66;
const DROPS = 32;
const HIGH = 470;

const DROP = /* glsl */ `
  attribute vec2 drop; // when its first round starts, which one it is
  uniform float clock;
  const float FALL = ${FALL.toFixed(3)};
  // none lands after its time
  bool falling(out float age, out vec2 at, out float whim) {
    float own = clock-drop.x, n = floor(own/${ROUND.toFixed(3)});
    age = own-n*${ROUND.toFixed(3)};
    float a = drop.y*2.39996+n*1.71, far = sqrt(fract(drop.y*.61803+n*.37+.13))*${(RAIN.radius * 0.9).toFixed(1)};
    at = vec2(cos(a),sin(a))*far;
    whim = fract(drop.y*.377+n*.713);
    return own >= 0. && drop.x+n*${ROUND.toFixed(3)}<= ${RAIN.sec.toFixed(2)};
  }
`;
const NOWHERE = 'gl_Position = vec4(2.,2.,2.,1.);';

const FALLING_VS = /* glsl */ `
  ${DROP}
  varying vec3 vN, vEye;
  varying float vUp, vLeft;
  void main() {
    float age, whim; vec2 at;
    vN = normalMatrix*normal; vUp = position.y; vLeft = 0.; vEye = vec3(0.,0.,1.);
    if (!falling(age,at,whim) || age > FALL+.24) { ${NOWHERE} return; }
    vLeft = 1.-smoothstep(FALL+.06,FALL+.24,age);
    float down = min(1.,age/FALL);
    // the tip goes a little way into the floor
    vec3 p = position*(1.+.25*whim)+vec3(at.x,${HIGH.toFixed(1)}*(1.-down)-7.*down,at.y);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`;

/** The light an arrow leaves in the air: as tall as its fall, and thinner and thinner. */
const SHAFT_VS = /* glsl */ `
  ${DROP}
  varying vec2 vUv;
  varying float vLeft;
  void main() {
    float age, whim; vec2 at;
    vUv = uv; vLeft = 0.;
    if (!falling(age,at,whim) || age > FALL+.34) { ${NOWHERE} return; }
    float down = min(1.,age/FALL), after = clamp((age-FALL)/.34,0.,1.);
    vLeft = 1.-smoothstep(.45,1.,after); // it grows thin before it grows faint: faint light turns brown over the dark
    float low = ${HIGH.toFixed(1)}*(1.-down);
    vec4 eye = modelViewMatrix*vec4(at.x,mix(low+12.,${(HIGH + 90).toFixed(1)},uv.y),at.y,1.);
    eye.x += (uv.x*2.-1.)*mix(15.,2.5,after)*(1.+.5*whim)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`;
const SHAFT_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vLeft;
  void main() {
    float x = abs(vUv.x*2.-1.);
    float core = 1.-smoothstep(.05,.16,x), haze = exp(-x*3.)*(1.-smoothstep(.7,1.,x));
    float amount = max(core*.95,haze*.6)*mix(1.,.5,vUv.y)*smoothstep(0.,.03,vUv.y);
    gl_FragColor = glowOf(amount*vLeft,.35+.65*vUv.y,0.);
  }
`;

/**
 * Where it hits, a thin sheet of light stands up round it like an aurora: open at the top like a bell, its hem wavering. White
 * points are held inside the sheet, faint, and never reach past it: they read as its fine grain.
 */
const SPLASH_SEC = 0.46;
const SPLASH_VS = /* glsl */ `
  ${DROP}
  varying vec2 vUv;
  varying float vAge, vWhim;
  void main() {
    float age, whim; vec2 at;
    vUv = uv; vAge = 1.; vWhim = 0.;
    bool live = falling(age,at,whim);
    float k = (age-FALL)/${SPLASH_SEC.toFixed(2)};
    if (!live || k <= 0. || k >= 1.) { ${NOWHERE} return; }
    vAge = k; vWhim = whim;
    float spread = 1.-pow(1.-k,3.), a = uv.x*6.28318, size = .85+.45*whim, v = uv.y;
    // folds, deeper toward the hem
    float fold = sin(a*3.+whim*40.+k*3.)*.10+sin(a*7.-whim*23.-k*4.)*.05;
    float r = mix(7.,25.,spread)*(1.+v*v*.85+fold*v*1.5)*size;
    float h = 88.*size*sin(3.14159*min(1.,.2+k*.62))*(1.+.16*sin(a*2.+whim*17.+k*2.));
    gl_Position = projectionMatrix*modelViewMatrix*vec4(at.x+cos(a)*r,v*h,at.y+sin(a)*r,1.);
  }
`;
const SPLASH_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vAge, vWhim;
  void main() {
    float a = vUv.x*6.28318, v = vUv.y, w = vWhim*40.;
    // the hem: soft, and never level
    float hem = .76+.13*sin(a*2.+w+vAge*3.)+.08*sin(a*5.-w*.7-vAge*5.);
    float d = v/hem;
    // light hangs in it in soft folds
    float folds = .5+.5*sin(a*9.+2.2*sin(a*4.+w)+vAge*4.);
    float sheet = (1.-smoothstep(.45,1.,d))*mix(.20,.58,folds)+exp(-d*4.)*.22;
    // the points inside
    float u = vUv.x*14.+.35*sin(a*3.+w)+.05*sin(v*9.+w), cell = floor(u), x = abs(fract(u)*2.-1.);
    float tall = .38+.55*fract(sin((cell+vWhim*31.)*12.99)*437.58);
    float point = (1.-smoothstep(0.,1.,v/(hem*tall*pow(max(0.,1.-x),1.7)+.001)))*1.05*smoothstep(0.,.22,v);
    // it rises out of the light on the floor: no edge where it starts
    sheet *= smoothstep(0.,.26,v);
    float left = 1.-smoothstep(.4,1.,vAge);
    gl_FragColor = glowOf(max(sheet,sheet*.6+point)*left,.35+.75*v,point);
  }
`;

/** and runs out over the floor */
const RIPPLE_VS = /* glsl */ `
  ${DROP}
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float age, whim; vec2 at;
    vAt = position.xy*2.; vAge = 1.;
    bool live = falling(age,at,whim);
    float k = (age-FALL)/.42;
    if (!live || k <= 0. || k >= 1.) { ${NOWHERE} return; }
    vAge = k;
    vec2 p = at+vAt*46.*(.85+.4*whim);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p.x,3.2,p.y,1.);
  }
`;
const RIPPLE_FS = /* glsl */ `
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float r = length(vAt), out_ = 1.-pow(1.-vAge,2.5), left = 1.-vAge;
    float ring = exp(-pow((r-out_*.82)/(.035+.05*left),2.));
    float pool = exp(-r*r*6.)*left*left;
    gl_FragColor = glowOf((ring*.85*left+pool*.9)*(1.-smoothstep(.85,1.,r)),.5+.5*vAt.y,0.);
  }
`;
const GLINT_VS = /* glsl */ `
  ${DROP}
  varying vec2 vAt;
  varying float vLeft;
  void main() {
    float age, whim; vec2 at;
    vAt = position.xy*2.; vLeft = 0.;
    bool live = falling(age,at,whim);
    float k = (age-FALL+.02)/.17;
    if (!live || k <= 0. || k >= 1.) { ${NOWHERE} return; }
    vLeft = 1.-k*k;
    vec4 eye = modelViewMatrix*vec4(at.x,10.,at.y,1.);
    eye.xy += vAt*mix(30.,48.,k)*(.85+.5*whim)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`;
const GLINT_FS = /* glsl */ `
  varying vec2 vAt;
  varying float vLeft;
  void main() {
    float r = length(vAt);
    float star = exp(-abs(vAt.x)*26.-abs(vAt.y)*3.2)+exp(-abs(vAt.y)*26.-abs(vAt.x)*3.2);
    gl_FragColor = glowOf((exp(-r*r*8.)*1.05+star*.8)*vLeft*(1.-smoothstep(.75,1.,r)),.5+.5*vAt.x,0.);
  }
`;

const FLOOR_REACH = 1.2;
const FLOOR_VS = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy*2.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;
const floorFs = (radius: number) => /* glsl */ `
  uniform float clock, open, power;
  varying vec2 vAt;
  const float R = ${radius.toFixed(1)};
  void main() {
    vec2 p = vAt*R*${FLOOR_REACH.toFixed(2)}/max(.01,open);
    float r = length(p), a = atan(p.y,p.x), off = r-R, aa = fwidth(r);
    // the same brush as the circles: broad where it was pressed, and that travels
    float press = .62+.38*sin(a-clock*3.)+.14*sin(a*3.-clock*5.);
    float wide = 1.2+2.6*max(.2,press);
    float amount = (1.-smoothstep(wide-aa,wide+aa,abs(off)))*(.74+.26*press);
    amount = max(amount,(1.-smoothstep(.5,.5+aa*1.5,abs(r-R*.9)))*.6);
    amount = max(amount,(off > 0. ? exp(-off*.15) : exp(off*.09))*.42*(1.-smoothstep(R*.1,R*.19,off)));
    // and the floor inside is lit by what falls on it
    amount = max(amount,(.22+.05*sin(clock*17.))*(1.-smoothstep(R*.96,R,r)));
    gl_FragColor = glowOf(amount*power,.5-.5*p.y/R,0.);
  }
`;

/** The same shape `DROPS` times; each finds its own way through `DROP`. */
function drops(shape: THREE.BufferGeometry): THREE.InstancedBufferGeometry {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(shape.getIndex());
  for (const [name, attribute] of Object.entries(shape.attributes)) geo.setAttribute(name, attribute);
  geo.setAttribute('drop', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: DROPS }, (_, i) => [(((i * 7) % DROPS) / DROPS) * ROUND, i]).flat()), 2));
  geo.instanceCount = DROPS;
  return geo;
}

function rain(ev: Ev<'zone'>): VfxEffect {
  const root = new THREE.Group();
  // the first strike comes at once, so the first arrow is already at the floor by then
  const clock = { value: FALL }, open = { value: 0 }, power = { value: 0 };
  const side = ev.radius * 2 * FLOOR_REACH;
  const floor = addPart(root, new THREE.PlaneGeometry(), glowMaterial(DAWN, FLOOR_VS, floorFs(ev.radius), { clock, open, power }), -2);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 2.2;
  floor.scale.setScalar(side);

  const part = (shape: THREE.BufferGeometry, vs: string, fs: string, order: number, face: THREE.Side = THREE.DoubleSide) =>
    addPart(root, drops(shape), glowMaterial(DAWN, vs, fs, { clock }, face), order);
  part(new THREE.PlaneGeometry(), RIPPLE_VS, RIPPLE_FS, -1);
  part(new THREE.PlaneGeometry(), SHAFT_VS, SHAFT_FS, 2);
  part(new THREE.PlaneGeometry(1, 1, 64, 6), SPLASH_VS, SPLASH_FS, 3);
  part(arrowGeometry(), FALLING_VS, ARROW_FS, 4, THREE.FrontSide);
  part(new THREE.PlaneGeometry(), GLINT_VS, GLINT_FS, 5);
  const haze = halo(root, DAWN, ev.radius * 1.5, 150);
  haze.mesh.position.y = 70;

  const floorLight = { color: new THREE.Color(1, 0.55, 0.38), radius: ev.radius, power: 0 };
  return {
    root,
    duration: ev.sec + 0.5,
    floorLight,
    update(t) {
      clock.value = t + FALL;
      open.value = 1 - (1 - clamp(t / 0.26, 0, 1)) ** 3;
      power.value = smoothstep(t, 0, 0.08) * (1 - smoothstep(t, ev.sec + 0.05, ev.sec + 0.45));
      haze.power.value = 0.26 * smoothstep(t, 0.1, 0.7) * (1 - smoothstep(t, ev.sec - 0.1, ev.sec + 0.35));
      floorLight.power = 0.5 * smoothstep(t, 0.1, 0.5) * (1 - smoothstep(t, ev.sec, ev.sec + 0.4));
    },
  };
}

export function createArrowRain(ev: SkillVfxEvent): VfxEffect | null {
  if (ev.kind === 'lob') return overhead();
  if (ev.kind === 'zone') return rain(ev);
  // the place opens with its rain; there is no blow before it to show
  if (ev.kind === 'impact') return { root: new THREE.Group(), duration: 0, update() {} };
  return null;
}
