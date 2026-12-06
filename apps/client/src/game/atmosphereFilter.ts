import * as PIXI from 'pixi.js';

export interface AtmosphereFilterHandle {
  filter: PIXI.Filter;
  setTime: (sec: number) => void;
}

const FRAGMENT_GLSL = /* glsl */ `
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform float uTime;
uniform float uWarmth;
uniform float uHumidity;
uniform float uSunbeam;
uniform float uVignette;

void main(void) {
  vec2 uv = vTextureCoord;
  vec4 base = texture(uTexture, uv);
  vec3 col = base.rgb;

  // Luminance for split-toning (Temperature: warm highlights, cool tranquil forest shadows)
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 warmTint = vec3(1.045, 1.015, 0.955);
  vec3 coolTint = vec3(0.935, 0.985, 1.035);
  vec3 splitGrade = mix(coolTint, warmTint, smoothstep(0.18, 0.82, luma));
  col = mix(col, col * splitGrade, uWarmth);

  // Humidity / Atmospheric Haze (soft drifting mist in upper/mid forest band, keeps floor crisp)
  float hazeBand = smoothstep(0.02, 0.28, uv.y) * (1.0 - smoothstep(0.42, 0.72, uv.y));
  float drift = 0.5 + 0.5 * sin(uv.x * 7.5 - uTime * 0.28 + sin(uv.y * 5.0 + uTime * 0.14));
  float mistAmount = hazeBand * (0.45 + 0.55 * drift) * uHumidity;
  vec3 mistColor = vec3(0.79, 0.86, 0.85);
  col = mix(col, mistColor, mistAmount);

  // Lighting / Soft Diagonal Forest Sunbeams (top-left -> bottom-right)
  float rayCoord = uv.x * 1.15 - uv.y * 0.58;
  float ray1 = pow(0.5 + 0.5 * sin(rayCoord * 11.0 + uTime * 0.18), 3.0);
  float ray2 = pow(0.5 + 0.5 * sin(rayCoord * 19.0 - uTime * 0.11 + 1.4), 4.0);
  float rayMask = (1.0 - smoothstep(0.15, 0.88, uv.y)) * smoothstep(0.0, 0.25, uv.x);
  float rays = (ray1 * 0.65 + ray2 * 0.35) * rayMask * uSunbeam;
  col += vec3(1.0, 0.96, 0.84) * rays;

  // Subtle Edge Vignette (draws focus to center combat road)
  vec2 centered = uv - 0.5;
  float dist = length(centered * vec2(1.15, 1.05));
  float vig = 1.0 - smoothstep(0.42, 0.95, dist) * uVignette;
  col *= vig;

  finalColor = vec4(col, base.a);
}
`;

/**
 * Creates a PixiJS v8 GLSL Atmosphere ("조·온·습") Filter for the game world layer only
 * (HTML UI overlays remain 100% untouched).
 */
export function createAtmosphereFilter(): AtmosphereFilterHandle {
  const uniforms = {
    uTime: { value: 0, type: 'f32' as const },
    uWarmth: { value: 0.55, type: 'f32' as const },
    uHumidity: { value: 0.14, type: 'f32' as const },
    uSunbeam: { value: 0.085, type: 'f32' as const },
    uVignette: { value: 0.22, type: 'f32' as const },
  };

  const filter = PIXI.Filter.from({
    gl: {
      vertex: PIXI.defaultFilterVert,
      fragment: FRAGMENT_GLSL,
    },
    resources: {
      atmosphereUniforms: uniforms,
    },
  });

  return {
    filter,
    setTime(sec: number) {
      filter.resources.atmosphereUniforms.uniforms.uTime = sec;
    },
  };
}

/**
 * Round, dark 2-layer elliptical ground contact shadow under a character's feet.
 */
export function createGroundShadow(radiusX = 28, radiusY = 9): PIXI.Graphics {
  const g = new PIXI.Graphics();
  g.ellipse(0, 2, radiusX, radiusY).fill({ color: 0x0b101d, alpha: 0.3 });
  g.ellipse(0, 2, radiusX * 0.68, radiusY * 0.68).fill({ color: 0x070a14, alpha: 0.56 });
  return g;
}
