import * as THREE from 'three';
import { LIGHT } from './holyGround';

/**
 * Splinters of light that come loose, drift and go out. Everything about them is fixed when they are made; the shader moves
 * them, so that a few hundred cost one draw call and no work per frame. Units are those of the parent.
 */
export interface Shard {
  from: THREE.Vector3;
  /** where it has drifted to when it goes out */
  way: THREE.Vector3;
  at: number;
  life: number;
  size: number;
}

const VS = /* glsl */ `
  attribute vec3 start, way;
  attribute vec4 spec; // when, how long, how large, which
  uniform float clock;
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float age = (clock-spec.x)/spec.y;
    vAge = age;
    vAt = position.xy;
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float gone = 1.-(1.-age)*(1.-age);
    vec3 p = start+way*gone;
    p.x += sin(age*5.+spec.w*2.1)*6.*age;
    vec4 eye = modelViewMatrix*vec4(p,1.);
    float turn = spec.w*1.7+age*(mod(spec.w,2.)*2.-1.)*2.4;
    float flicker = .72+.28*sin(age*17.+spec.w*3.);
    float size = spec.z*min(1.,age*9.)*pow(1.-age,.7)*flicker*length(modelViewMatrix[0].xyz);
    eye.xy += mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy*vec2(.62,1.)*size;
    gl_Position = projectionMatrix*eye;
  }
`;
const FS = /* glsl */ `
  varying vec2 vAt;
  varying float vAge;
  ${LIGHT}
  void main() {
    vec2 a = abs(vAt);
    float d = 1.-pow(pow(a.x,.72)+pow(a.y,.72),1.39);
    float aa = fwidth(d);
    float body = smoothstep(0.,aa,d);
    if (body < .01) discard;
    vec4 c = lightOf(mix(.55,1.,smoothstep(.0,.45,d))*(1.-.45*vAge));
    gl_FragColor = vec4(c.rgb,body);
  }
`;

export function lightShards(shards: readonly Shard[], clock: { value: number }): THREE.Mesh {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const put = (name: string, size: number, of: (s: Shard, i: number) => number[]) =>
    geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(shards.flatMap(of)), size));
  put('start', 3, (s) => s.from.toArray());
  put('way', 3, (s) => s.way.toArray());
  put('spec', 4, (s, i) => [s.at, s.life, s.size, i]);
  geo.instanceCount = shards.length;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { clock }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false }));
  mesh.frustumCulled = false;
  return mesh;
}
