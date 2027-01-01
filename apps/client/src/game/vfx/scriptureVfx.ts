import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { lightMaterial } from './holyGround';
import type { VfxEffect } from './witchVfx';

/**
 * 성직자 F 「성서의 기도」, 3D room only: a full golden nimbus, as behind the head of a saint in an icon, rises behind the
 * priest and blazes, while a scripture floats up over it, opens to the sky and turns its leaves. Short and small, as the heal
 * is. It goes along with the priest.
 * Units are combat px around the feet; +Y up.
 */

const SECONDS = 1.3;
const RISE_SEC = 0.55;
const OPEN = { from: 0.08, to: 0.36 };
const CLOSE = { from: 0.94, to: 1.22 };
/** `lean` < 0: the pages look up. */
const BOOK = { up: 160, rise: 44, width: 29, height: 39, lean: -0.78 };
/** `up`: the middle of the head. `blaze`: how far its light reaches, in radii. */
const NIMBUS = { up: 74, rise: 46, radius: 37, blaze: 3.4, riseSec: 0.34, from: 1.0, to: 1.22 };
const { clamp, smoothstep } = THREE.MathUtils;
const easeOut = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 3;

/** Pages lying on each side, and the ones that turn. */
const STACK = 5;
const TURNING = 4;
const COLS = 14;

/** Every sheet is the same strip, from the spine (x = 0) out; the shader bends it into place. `sheet`: side, layer, kind. */
function bookGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], sheet: number[] = [], index: number[] = [];
  const add = (side: number, layer: number, kind: number) => {
    const from = pos.length / 3;
    for (let i = 0; i <= COLS; i++) for (const v of [0, 1]) {
      pos.push(i / COLS, v, layer * 0.01);
      sheet.push(side, layer, kind);
    }
    for (let i = 0; i < COLS; i++) index.push(from + i * 2, from + i * 2 + 2, from + i * 2 + 1, from + i * 2 + 1, from + i * 2 + 2, from + i * 2 + 3);
  };
  for (const side of [1, -1]) {
    add(side, 0, 0); // cover
    for (let i = 1; i <= STACK; i++) add(side, i, 1);
  }
  for (let i = 0; i < TURNING; i++) add(1, i, 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('sheet', new THREE.Float32BufferAttribute(sheet, 3));
  geo.setIndex(index);
  return geo;
}

const BOOK_VS = /* glsl */ `
  attribute vec3 sheet;
  uniform float open, leaf;
  varying vec2 vUv;
  varying float vKind, vLayer, vSide, vTurn;
  void main() {
    float kind = sheet.z, layer = sheet.y;
    float s = position.x;
    vUv = vec2(s,position.y);
    vKind = kind; vLayer = layer; vSide = sheet.x;
    // how far this leaf has gone over: 0 = on the right, 1 = on the left
    float over = kind > 1.5 ? smoothstep(0.,1.,(leaf-layer*.15)/.38) : 0.;
    vTurn = over;
    // a page rises from the spine and lies down again; a cover is flat
    float rise = kind < .5 ? .10 : .62;
    float bow = kind < .5 ? .001 : -.86;
    float from = mix(1.5708,rise,open);
    float bend = mix(.001,bow,open);
    from = mix(from,3.14159-from,over);
    bend = mix(bend,-bend,over);
    // a turning leaf lags behind its spine
    bend += sin(over*3.14159)*-1.5*step(1.5,kind);
    if (abs(bend) < .002) bend = .002;
    vec2 q = vec2(sin(from+bend*s)-sin(from),cos(from)-cos(from+bend*s))/bend;
    float w = kind < .5 ? 1.08 : 1.;
    q *= ${BOOK.width.toFixed(1)}*w;
    // the pages of a stack lie on one another, a little apart
    float lift = kind < .5 ? -2.5 : kind < 1.5 ? layer*1.15 : ${(STACK * 1.15).toFixed(2)};
    vec3 p = vec3(q.x*sheet.x, (position.y-.5)*${BOOK.height.toFixed(1)}*(kind < .5 ? 1.09 : 1.), q.y+lift*open);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`;

const BOOK_FS = /* glsl */ `
  uniform float open, glow;
  varying vec2 vUv;
  varying float vKind, vLayer, vSide, vTurn;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  void main() {
    vec2 uv = vUv;
    vec2 e = min(uv,1.-uv)*vec2(${BOOK.width.toFixed(1)},${BOOK.height.toFixed(1)});
    if (vKind < .5) {
      float d = min(e.y,(1.-uv.x)*${BOOK.width.toFixed(1)});
      vec3 leather = mix(vec3(.030,.012,.020),vec3(.075,.030,.030),uv.x);
      float gilt = step(d,2.6);
      gl_FragColor = vec4(mix(leather,vec3(.95,.52,.13),gilt),1.);
      return;
    }
    // lines of writing, broken into words; the gutter and the borders stay clean
    float row = uv.y*13.;
    float line = floor(row);
    float word = hash(vec2(floor(uv.x*17.+line*3.7),line+vLayer*7.+vSide*3.));
    float ink = step(.32,fract(row))*step(fract(row),.68)*step(.24,word)*step(.13,uv.x)*step(uv.x,.88)*step(.9,line)*step(line,11.1);
    // one great cross opens the text on the right
    vec2 c = (uv-vec2(.31,.73))*vec2(${BOOK.width.toFixed(1)},${BOOK.height.toFixed(1)});
    float box = step(max(abs(c.x),abs(c.y)),9.)*step(0.,vSide)*(1.-step(1.5,vKind));
    float cross = max(step(abs(c.x),1.5)*step(abs(c.y),7.5),step(abs(c.y-2.),1.5)*step(abs(c.x),4.8));
    ink = mix(ink,cross,box);
    float edge = exp(-min(e.y,(1.-uv.x)*${BOOK.width.toFixed(1)})*.42);
    float gutter = exp(-uv.x*9.);
    vec3 page = mix(vec3(.66,.55,.37),vec3(.60,.27,.055),clamp(edge*.8,0.,1.));
    // the light comes from between the pages
    page += vec3(.40,.34,.20)*gutter*glow;
    vec3 col = mix(page,vec3(.20,.045,.006),ink*.82);
    gl_FragColor = vec4(col,1.);
  }
`;

/** The nimbus: a hard-edged disc of gold with a white-hot rim, fine rays engraved in it, and a blaze around. */
const NIMBUS_FS = /* glsl */ `
  uniform float blaze;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv*2.-1.)*${NIMBUS.blaze.toFixed(2)};
    float r = length(p), aa = fwidth(r);
    float disc = 1.-smoothstep(1.-aa,1.+aa,r);
    // deeper than it should look: the glow of the whole picture comes on top
    vec3 gold = mix(vec3(.88,.66,.22),vec3(.70,.335,.012),smoothstep(.20,.92,r));
    // engraved: long rays that end in a point, a short one between each two, and a fine ring around them
    float turn = abs(fract(atan(p.y,p.x)*${(12 / (Math.PI * 2)).toFixed(5)})-.5);
    float u = (r-.34)/.50, v = (r-.34)/.34;
    float wide = max((.15*(1.-u)-turn)*step(0.,u), (.13*(1.-v)-(.5-turn))*step(0.,v))*r;
    float ta = .8*aa;
    float cutIn = max(smoothstep(-ta,ta,wide), 1.-smoothstep(.007,.007+aa,abs(r-.875)));
    gold = mix(gold,vec3(.46,.165,.003),cutIn*.72);
    float rim = smoothstep(.935-aa,.935+aa,r);
    vec3 face = mix(gold,vec3(1.,.985,.93),rim);
    face = mix(face,vec3(1.,.86,.52),.5*max(0.,blaze-.85));
    // the blaze is strongest right at the rim and falls off fast, so that the edge stays clear
    float far = max(r-1.,0.);
    float light = clamp((.80*exp(-far*5.5)+.42*exp(-far*1.5))*blaze,0.,1.)*(1.-smoothstep(${(NIMBUS.blaze * 0.7).toFixed(2)},${NIMBUS.blaze.toFixed(2)},r));
    vec3 fire = mix(vec3(1.,.36,.05),vec3(1.,.66,.24),smoothstep(.08,.6,light));
    fire = mix(fire,vec3(1.,.97,.88),smoothstep(.70,1.1,light));
    gl_FragColor = vec4(mix(fire,face,disc),max(disc,light));
  }
`;

export function openScripture(ev: Extract<SkillVfxEvent, { kind: 'cast' }>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const body = new THREE.Group();
  root.add(body);
  const add = (geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, order: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    body.add(mesh);
    return mesh;
  };

  const open = { value: 0 }, leaf = { value: 0 }, glow = { value: 0 };
  const book = add(bookGeometry(), new THREE.ShaderMaterial({ uniforms: { open, leaf, glow }, vertexShader: BOOK_VS, fragmentShader: BOOK_FS, side: THREE.DoubleSide, transparent: true }), 3);
  book.material.userData.graspDepth = true; // its pages hide one another

  const blaze = { value: 0 };
  const nimbus = add(new THREE.PlaneGeometry(), lightMaterial(NIMBUS_FS, { blaze }), 1);

  return {
    root,
    duration: SECONDS,
    update(t) {
      const at = ev.follow?.();
      if (at) body.position.set(at.x, 0, at.y);

      const closing = smoothstep(t, CLOSE.from, CLOSE.to);
      open.value = easeOut((t - OPEN.from) / (OPEN.to - OPEN.from)) * (1 - closing);
      leaf.value = (t - 0.3) / 0.8;
      glow.value = smoothstep(t, 0.15, 0.35) * (1 - closing);
      // it comes out of nothing and goes into nothing by size: white that fades would turn grey
      book.scale.setScalar(Math.max(0.001, easeOut(t / 0.2) * (1 - smoothstep(t, CLOSE.to - 0.12, CLOSE.to))));
      const up = BOOK.up - BOOK.rise * (1 - easeOut(t / RISE_SEC)) + Math.sin(t * 4) * 1.5;
      book.position.set(0, up, 4);
      book.rotation.set(BOOK.lean, Math.sin(t * 2.2) * 0.07, 0);
      book.visible = t < CLOSE.to;

      // it comes up from behind the shoulders, a little too far, and blazes as it arrives
      const k = clamp(t / NIMBUS.riseSec, 0, 1) - 1;
      const come = 1 + 2.4 * k ** 3 + 1.4 * k ** 2;
      const go = clamp((t - NIMBUS.from) / (NIMBUS.to - NIMBUS.from), 0, 1) ** 2;
      nimbus.position.set(0, NIMBUS.up - NIMBUS.rise * (1 - come) - 10 * go, -6);
      nimbus.scale.setScalar(Math.max(0.001, NIMBUS.radius * 2 * NIMBUS.blaze * Math.min(1.1, 0.45 + 0.55 * come) * (1 - go)));
      nimbus.scale.y *= 1.1; // seen from a little above
      nimbus.visible = go < 1;
      blaze.value = smoothstep(t, 0.04, 0.26) * (0.8 + 0.75 * (1 - smoothstep(t, 0.26, 0.7)) + 0.04 * Math.sin(t * 17));
    },
  };
}
