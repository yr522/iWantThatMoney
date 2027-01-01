import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { lightMaterial } from './holyGround';
import { lightShards, type Shard } from './lightShards';
import type { VfxEffect } from './witchVfx';

/**
 * 성직자 Space, 3D room only: a ring of light flashes on the floor where the priest just stood, spreads a little and is gone.
 * Nothing fills it. Units are combat px; +Y up.
 */

/** the small circle of the old effect came to rest at 40.5; the user wants 0.8 of it, spreading slightly past that */
const RING = { from: 32.4, to: 38.5, sec: 0.42 };
const SPARKS = 8;
/** half the side of the plane the ring is drawn on */
const REACH = 64;
const { clamp, smoothstep } = THREE.MathUtils;

const RING_FS = /* glsl */ `
  uniform float ring, wide, power;
  varying vec2 vUv;
  void main() {
    float r = length(vUv*2.-1.)*${REACH.toFixed(1)};
    float off = r-ring;
    float aa = fwidth(r);
    float line = 1.-smoothstep(wide-aa,wide+aa,abs(off));
    // the glow goes outward; inward only as much as the line needs to look lit
    float glow = off > 0. ? exp(-off*.13)*.8 : exp(off*.5)*.62;
    glow *= 1.-smoothstep(${(REACH * 0.8).toFixed(1)},${(REACH * 0.98).toFixed(1)},r);
    gl_FragColor = lightOf(max(line,glow)*power);
  }
`;

export function lightStep(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const ring = { value: RING.from }, wide = { value: 0 }, power = { value: 0 }, clock = { value: 0 };

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(REACH * 2, REACH * 2), lightMaterial(RING_FS, { ring, wide, power }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 2.2;
  floor.renderOrder = -1;
  root.add(floor);

  const shards: Shard[] = Array.from({ length: SPARKS }, (_, i) => {
    const a = i * 2.4 + 0.5;
    const far = 8 + 24 * ((i * 0.618) % 1);
    return {
      from: new THREE.Vector3(Math.cos(a) * far, 8 + ((i * 29) % 52), Math.sin(a) * far),
      way: new THREE.Vector3(Math.cos(a) * 9, 20 + ((i * 7) % 16), Math.sin(a) * 9),
      at: 0.01 * (i % 4),
      life: 0.4 + 0.05 * (i % 4),
      size: 6.5 + (i % 3) * 2,
    };
  });
  const sparks = lightShards(shards, clock);
  sparks.renderOrder = 4;
  root.add(sparks);

  return {
    root,
    duration: 0.6,
    update(t) {
      clock.value = t;
      const k = clamp(t / RING.sec, 0, 1);
      ring.value = THREE.MathUtils.lerp(RING.from, RING.to, 1 - (1 - k) ** 3);
      // it thins out as it spreads, so that it ends as a line and not as a grey haze
      wide.value = 2.6 * (1 - k) ** 0.8;
      power.value = smoothstep(t, 0, 0.03) * (1 - smoothstep(k, 0.55, 0.95));
      floor.visible = k < 1;
    },
  };
}
