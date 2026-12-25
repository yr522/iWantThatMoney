/** The river beside a hunting road: ripples, the far bank mirrored in them, and foam where the water meets the land. */
import * as THREE from 'three';
import { FIELD_LIGHT_GLSL, type FieldLight } from '../fieldLight';
import { MIRROR_GLSL, type RoadMirror } from './roadMirror';

/** Where the two banks meet the water, for every metre along the road. */
export class Shores {
  private texture = Shores.room(1);
  readonly uniforms = { uShores: { value: this.texture }, /** World x of the first entry. */ uShoresAt: { value: 0 } };

  private static room(n: number): THREE.DataTexture {
    const tex = new THREE.DataTexture(new Float32Array(n * 4), n, 1, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = true;
    return tex;
  }

  /** `banks`: depth of the near and the far one, column by column. */
  set(banks: readonly (readonly [number, number])[]) {
    if (this.texture.image.width !== banks.length) {
      this.texture.dispose();
      this.uniforms.uShores.value = this.texture = Shores.room(banks.length);
    }
    const data = this.texture.image.data as unknown as Float32Array;
    banks.forEach(([near, far], i) => data.set([near, far], i * 4));
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
  }
}

export function riverMaterial(light: FieldLight, mirror: RoadMirror, shores: Shores): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    defines: { MAX_LAMPS: String(light.lampCount) },
    uniforms: { ...light.shared, ...mirror.uniforms, ...shores.uniforms, uDeep: { value: new THREE.Color('#1a6485') }, uShallow: { value: new THREE.Color('#58bcc6') } },
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vFieldPos;
      varying vec4 vScreen;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vFieldPos = w.xyz;
        gl_Position = vScreen = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${FIELD_LIGHT_GLSL}
      ${MIRROR_GLSL}
      uniform vec3 uDeep, uShallow;
      uniform highp sampler2D uShores;
      uniform float uShoresAt;
      varying vec4 vScreen;
      void main() {
        vec2 q = floor((vFieldPos.xz + uShift) * 16.0) / 16.0;
        float a = texture2D(uNoise, q * 0.07 + uTime * vec2(0.012, 0.02)).r;
        float b = texture2D(uNoise, q * vec2(0.13, 0.2) - uTime * vec2(0.018, 0.011)).g;
        float wave = a * 0.6 + b * 0.4;
        vec3 lit = fieldLight(vFieldPos);
        vec3 col = mix(uDeep, uShallow, floor(smoothstep(0.3, 0.72, wave) * 4.0) / 4.0) * (lit * 0.9 + 0.12);

        // Long flat ripples break the mirrored picture into strips; far away they shrink.
        vec3 eye = cameraPosition - vFieldPos;
        float away = length(eye);
        float strip = texture2D(uNoise, q * vec2(0.03, 0.31) + uTime * vec2(0.01, 0.034)).b - 0.5;
        vec3 seen = mirrored(vScreen, vec2(strip * 0.42 + (b - 0.5) * 0.14, (a - 0.5) * 0.3 + strip * 0.3) / away);
        float flat2 = 1.0 - eye.y / away;
        col = mix(col, seen * vec3(0.84, 0.97, 1.0), mix(0.25, 0.92, flat2 * flat2) * (0.82 + 0.36 * wave));

        float crest = step(0.0, 0.014 - abs(a - b)) * step(0.46, wave);
        col += crest * (lit * 0.4 + 0.08);

        // Foam: a ragged edge along both banks, and a thin line running up to them again and again.
        float at = clamp(vFieldPos.x - uShoresAt, 0.0, float(textureSize(uShores, 0).x) - 1.001);
        vec2 bank = mix(texelFetch(uShores, ivec2(int(at), 0), 0).xy, texelFetch(uShores, ivec2(int(at) + 1, 0), 0).xy, fract(at));
        float off = min(bank.x - q.y, q.y - bank.y);
        float rag = texture2D(uNoise, q * vec2(0.23, 0.17) + uTime * 0.008).g;
        float run = fract(uTime * 0.16 + texture2D(uNoise, q * vec2(0.02, 0.0)).r * 3.0);
        float line = step(abs(off - (1.0 - run) * 3.2 - (rag - 0.5) * 0.7), 0.05) * smoothstep(0.0, 0.3, run);
        float foam = max(step(off, 0.08 + rag * 0.34), line * step(0.42, rag));
        col = mix(col, vec3(0.93, 0.99, 1.0) * (lit * 0.85 + 0.12), foam * 0.72);
        gl_FragColor = vec4(col, mix(0.93, 1.0, foam));
        #include <colorspace_fragment>
      }`,
  });
}
