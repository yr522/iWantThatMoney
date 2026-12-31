import * as THREE from 'three';

// Angular, rising cuts rather than a sinusoidal displacement of the whole rim.
// The same field cuts holes through the trailing sheets and shades the black claws.
export const ghostFire = /* glsl */ `
  uniform float clock, fade, bite;
  float hash21(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float grain(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    // Triangular interpolation leaves angular facets at the flame tips.
    float a = hash21(cell), b = hash21(cell+vec2(1.,0.));
    float c = hash21(cell+vec2(0.,1.)), d = hash21(cell+1.);
    return a + (b-a)*f.x + (c-a)*f.y + (a+d-b-c)*max(0., f.x+f.y-1.);
  }
  // Black flame: keep the broad shapes dark, concentrate green in the torn folds.
  vec3 fireColor(float heat) {
    vec3 c = mix(vec3(.001,.0015,.004),vec3(.004,.023,.025),smoothstep(.08,.47,heat));
    c = mix(c,vec3(.003,.135,.082),smoothstep(.40,.74,heat));
    c = mix(c,vec3(.014,.52,.23),smoothstep(.68,.94,heat));
    return mix(c,vec3(.25,.96,.54),smoothstep(.92,1.12,heat));
  }
  #ifndef CLAW_VERTEX
  float coverage(float d) {
    float aa = clamp(fwidth(d)*.6,.012,.065);
    return smoothstep(-aa,aa,d);
  }
  #endif
  // Discrete tongues have a fixed root, a pointed crown and irregular bites
  // moving up through their sides. Each has its own lifetime and lean.
  float tongue(vec2 p, float seed) {
    float id = floor(p.x);
    float u = fract(p.x)-.5;
    float rand = hash21(vec2(id,seed));
    float h = p.y / (.58 + .42*rand);
    vec2 flow = vec2(id*7.3+seed, h*2.7-clock*(4.6+rand*2.3));
    float bend = grain(flow)*.72-.36;
    float x = u + h*(bend+.35*(rand-.5));
    float notch = grain(flow*1.91 + vec2(x*3.6,0.));
    float body = .50*(1.-h) - abs(x) + .40*(notch-.54) + .09;
    float cut = length(vec2(x+.14, h-.53+(.46-notch)*.66))-.11;
    return min(body,cut*1.8);
  }
`;

export function createGraspFire(root: THREE.Group, cx: number, radius: number, is3D: boolean,
  uniforms: { clock: { value: number }; fade: { value: number }; bite: { value: number } }) {
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      ${ghostFire}
      void main() {
        float u = vUv.x;
        float lit = clock / .46;
        float height = vUv.y / mix(.26,.95,u);
        float s = u + .42*u*(1.-u);
        float mainFlame = tongue(vec2(s*26.,height),3.);
        float fork = tongue(vec2(s*39.+.34,height*1.55),14.);
        float d = max(mainFlame, fork);
        float alpha = coverage(d)*smoothstep(0.,.023,lit-u)*fade;
        float front = 1.-smoothstep(.0,.1,abs(lit-u));
        float fold = grain(vec2(s*37.,height*3.8-clock*4.));
        float lip = 1.-smoothstep(.025,.18,d);
        float heat = .05+.46*fold + lip*(.24+.34*fold) + .14*front+.09*bite;
        vec3 color = fireColor(heat);
        gl_FragColor = vec4(color,alpha*(.68+.08*bite)*(1.-smoothstep(.82,1.,height)));
      }
    `,
  });
  const ring = new THREE.Group();
  ring.position.x = cx;
  if (!is3D) ring.rotation.x = Math.asin(1 / 1.35);
  root.add(ring);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius*.91, radius*.945, 1, 96, 1, true), material);
  wall.scale.y = radius * .8;
  wall.position.y = 1.5 + wall.scale.y * .5;
  wall.renderOrder = 1;
  ring.add(wall);
}
