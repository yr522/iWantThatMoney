import * as THREE from 'three';

// UV.x starts at the near edge of the circle, UV.y runs from root to tip.
// Integer harmonics join at the seam of the fire fence.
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


/** Keep the fire rooted on the perimeter while the old claws move independently. */
export function createGraspFire(root: THREE.Group, cx: number, radius: number, is3D: boolean) {
  const uniforms = { time: { value: 0 }, lit: { value: 0 }, fade: { value: 1 } };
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
      uniform float time, lit, fade;
      varying vec2 vUv;
      ${fire}
      void main() {
        float u = vUv.x;
        // Ignition only reveals the strip. Each section keeps its own height
        // and spacing, even after the last section has caught fire.
        float front = 1.-smoothstep(.0,.22,abs(lit-u));
        float h = vUv.y / mix(.26,.95,u);
        float angle = tau * (u + .42*u*(1.-u));
        float height = tongues(angle,h);
        float f = height + .07*u - h;
        float alpha = smoothstep(-.08,.12,f)*fuse(u)*fade;
        float heat = .33+.44*height+.24*(1.-h)+.13*front;
        gl_FragColor = vec4(flameColor(heat), alpha*(.85-.49*clamp(h,0.,1.)));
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
  return (t: number, opacity: number) => {
    uniforms.time.value = t;
    uniforms.lit.value = t / .23;
    uniforms.fade.value = opacity;
  };
}
