import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

const TAU = Math.PI * 2;
const IGNITE = 0.17;
const SNAP = 0.41;
const BITE = 0.52;
const END = 1.16;
const sat = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => sat(x) ** 2 * (3 - 2 * sat(x));

// UV.x starts at the near edge of the circle, UV.y runs from root to tip.
// Integer harmonics join at the seam. The same flowing field shapes the fence
// and the larger tongues left behind by the closing fingers.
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

// A swept, hooked horn with a teardrop section. All five tips converge at
// the same point; the roots stay spread out like the base of a closing jaw.
const horn = /* glsl */ `
  float h = uv.y;
  float width = pow(max(.0,1.-h),.65)*(.153+.062*sin(h*3.14159));
  float arch = sin(h*3.14159);
  float reach = .76+.15*arch-.27*h*h*h-clench*(.12+.37*h);
  vec3 pos = vec3(reach+position.x*width, h*(1.-.19*clench), position.z*width*.86);
  pos.y += position.x*width*h*h*.76;
  vSide = position.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.);
`;
const obsidian = /* glsl */ `
  float h = vUv.y;
  float split = vSide+.54+.09*sin(h*12.)+.035*sin(h*31.);
  float vein = (1.-smoothstep(.025,.12,abs(split))) * smoothstep(.0,.20,h);
  float ridge = smoothstep(.68,.96,vSide)*.25;
  float inner = smoothstep(.6,1.,-vSide)*.42;
  float light = (ridge + inner + vein*(.56+.32*pulse))*(1.-smoothstep(.87,1.,h));
  vec3 black = vec3(.001,.0016,.0025);
  gl_FragColor = vec4(black+flameColor(light)*smoothstep(.04,.30,light),1.);
`;

const plume = /* glsl */ `
  float h = vUv.y;
  float x = (vUv.x-.5)*2.;
  float phase = vSeed + time*6.8;
  float bend = .27*sin(h*6.-phase)+.14*sin(h*11.-phase*1.37);
  x -= bend*(.35+h*.65);
  float curl = .14*sin(8.*x+h*7.-phase*1.4)+.06*cos(17.*x-h*5.+phase);
  float field = (.75-.72*h) - abs(x) + curl;
  float body = smoothstep(-.09,.12,field)*smoothstep(.0,.20,h)*(1.-smoothstep(.73,1.,h));
  float heat = clamp(.38+field*.71+.12*sin(phase+h*6.),0.,1.);
  gl_FragColor = vec4(flameColor(heat),body*vStrength*(.83-.40*h));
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
    varying float vSide, vSeed, vStrength;
  `;
  function shader(fragment: string, vertex = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);', solid = false) {
    const mat = new THREE.ShaderMaterial({
      uniforms, transparent: !solid, depthWrite: solid, side: THREE.DoubleSide,
      vertexShader: common + 'void main(){vUv=uv;' + vertex + '}',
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

  const bone = new THREE.CylinderGeometry(1,1,1,16,24,true);
  const black = shader(obsidian, horn, true);
  const fingers = Array.from({length:5}, (_,i) => {
    const claw = new THREE.Mesh(bone,black);
    claw.rotation.y = i*TAU/5+.48;
    claw.frustumCulled = false; // the vertex shader bends the unit cylinder
    field.add(claw);
    return claw;
  });

  // Two soft sheets per claw. Centers move in world space; only the flame
  // surface faces the camera. After release no transform follows the claw.
  const smoke = shader(plume, /* glsl */ `
    vSeed = float(gl_InstanceID)*2.39;
    vStrength = instanceMatrix[2][2];
    vec4 center = modelViewMatrix * vec4(instanceMatrix[3].xyz,1.);
    center.xy += vec2(position.x,position.y+.5) * vec2(instanceMatrix[0][0],instanceMatrix[1][1]);
    gl_Position = projectionMatrix * center;
  `);
  const sheets = new THREE.InstancedMesh(new THREE.PlaneGeometry(),smoke,10);
  sheets.frustumCulled = false;
  sheets.renderOrder = 2;
  sheets.geometry.addEventListener('dispose', () => sheets.dispose());
  field.add(sheets);
  const transform = new THREE.Matrix4();

  return {
    root, duration: END,
    update(t) {
      const rise = 1-(1-sat((t-IGNITE)/.19))**3;
      const close = sat((t-SNAP)/(BITE-SNAP))**2.5;
      const retract = smooth((t-.72)/.30);
      const pulse = Math.exp(-Math.abs(t-BITE)*16);
      uniforms.time.value = t;
      uniforms.lit.value = Math.min(1.16,t/IGNITE*1.04);
      uniforms.clench.value = close;
      uniforms.pulse.value = pulse;
      uniforms.fade.value = 1-smooth((t-.66)/(END-.66));
      wall.scale.y = radius*.39*(1+.27*pulse)*(1-.72*retract);
      wall.position.y = 1.5+wall.scale.y*.5;
      sheets.visible = t > IGNITE && t < 1.07;
      fingers.forEach((claw,i) => {
        const height = (108+18*(i%2))*rise;
        const tension = Math.sin(t*74+i)*.012*rise*(1-close);
        claw.visible = rise > 0 && retract < 1;
        claw.scale.set(radius*(1+tension), height*(1-retract), radius);
        claw.position.y = -1-retract*10;
        for (let j=0; j<2; j++) {
          const k = i*2+j;
          const release = SNAP+.016+j*.044;
          const lag = sat((t-release)/(.43+.04*(i%3)));
          const anchor = sat((Math.min(t,release)-SNAP)/(BITE-SNAP))**2.5;
          const h = j ? .72 : .28;
          const r = radius*(.76+.15*Math.sin(h*Math.PI)-.27*h**3-anchor*(.12+.37*h)+.065-.17*lag);
          const a = claw.rotation.y + .14*lag*Math.sin(i+2);
          const y = height*h*(1-.19*anchor)-15*rise+lag*(44+9*(i%3));
          const strength = rise*(1-smooth((lag-.15)/.85));
          transform.makeScale((j ? 38 : 55)*(1-.50*lag), (j ? 74 : 86)*rise*(1-.43*lag), strength);
          transform.setPosition(r*Math.cos(a),y,-r*Math.sin(a));
          sheets.setMatrixAt(k,transform);
        }
      });
      sheets.instanceMatrix.needsUpdate = true;
    },
  };
}
