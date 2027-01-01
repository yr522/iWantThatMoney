import * as THREE from 'three';

/**
 * Characters in the 3D room are unlit pictures. This lets a glowing floor shine on them from below: most at the feet, less
 * toward the head. Returns the light that falls on this one; black = none.
 */
export function lightFromFloor(material: THREE.MeshBasicMaterial): THREE.Color {
  const light = new THREE.Color(0, 0, 0);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.floorLight = { value: light };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vUpBody;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUpBody = uv.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 floorLight;\nvarying float vUpBody;')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        vec3 fromBelow = floorLight*mix(1.,.3,smoothstep(.05,.95,vUpBody));
        float strength = max(fromBelow.r,max(fromBelow.g,fromBelow.b));
        // the light takes the brightness of what it falls on, so that outlines stay dark and white turns gold
        float pale = dot(outgoingLight,vec3(.3,.55,.15));
        outgoingLight = mix(outgoingLight,outgoingLight*fromBelow/max(strength,.001),strength*.8)*(1.+strength*.5);
        outgoingLight += fromBelow*(pale*1.5+.012);
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'floor-light';
  return light;
}
