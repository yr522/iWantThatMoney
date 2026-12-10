import * as PIXI from 'pixi.js';

export interface AtmospherePreset {
  warmth?: number;
  humidity?: number;
  sunbeam?: number;
  bloom?: number;
  vignette?: number;
  mistColor?: [number, number, number];
  rayColor?: [number, number, number];
  /** Zone-only layers below. All default to 0 (off). */
  tintColor?: [number, number, number];
  tintStrength?: number;
  dreamGlow?: number;
  cloudShadow?: number;
  moteColor?: [number, number, number];
  motes?: number;
  /** Contrast lift that keeps colours crisp. */
  clarity?: number;
}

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
uniform float uBloom;
uniform float uVignette;
uniform vec3 uMistColor;
uniform vec3 uRayColor;
uniform vec3 uTintColor;
uniform float uTintStrength;
uniform float uDreamGlow;
uniform float uCloudShadow;
uniform vec3 uMoteColor;
uniform float uMotes;
uniform float uClarity;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

// Each grid cell shows a speck now and then: it fades in at a random spot, fades out, and the
// next cycle rolls a new spot (and whether to appear at all). radius is in cell units.
float moteLayer(vec2 uv, float cells, float radius) {
  vec2 p = uv * vec2(cells * 1.78, cells);
  vec2 id = floor(p);
  float seed = hash21(id);
  float t = uTime / (2.8 + seed * 3.2) + seed * 17.0;
  float phase = fract(t);
  vec2 roll = id + mod(floor(t), 289.0) * vec2(13.7, 7.3);
  vec2 offset = vec2(hash21(roll + 7.1), hash21(roll + 3.7)) * 0.6 + 0.2;
  offset.y += (0.5 - phase) * 0.12; // slight upward drift while alive
  float life = smoothstep(0.0, 0.35, phase) * (1.0 - smoothstep(0.6, 1.0, phase));
  float d = length(fract(p) - offset);
  return smoothstep(radius, 0.0, d) * life * step(0.76, hash21(roll + 1.9));
}

void main(void) {
  vec2 uv = vTextureCoord;
  vec4 base = texture(uTexture, uv);
  vec3 col = base.rgb;

  // 1. Lightweight 5-tap Soft Bloom (concentrated on bright highlights & upper sky/canopy)
  vec2 texel = vec2(0.0022, 0.0038);
  vec3 blur = (
    texture(uTexture, uv + vec2( texel.x,  texel.y)).rgb +
    texture(uTexture, uv + vec2(-texel.x,  texel.y)).rgb +
    texture(uTexture, uv + vec2( texel.x, -texel.y)).rgb +
    texture(uTexture, uv + vec2(-texel.x, -texel.y)).rgb +
    col
  ) * 0.2;
  float blurLuma = dot(blur, vec3(0.299, 0.587, 0.114));
  float upperMask = 1.0 - smoothstep(0.10, 0.72, uv.y);
  float bloomStrength = smoothstep(0.42, 0.92, blurLuma) * (0.45 + 0.55 * upperMask) * uBloom;
  col += blur * vec3(1.04, 1.02, 0.94) * bloomStrength;

  // 2. Temperature Split-Grading (warm sunlit highlights, cool damp forest shadows)
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 warmTint = vec3(1.06, 1.025, 0.94);
  vec3 coolTint = vec3(0.90, 0.97, 1.05);
  vec3 splitGrade = mix(coolTint, warmTint, smoothstep(0.16, 0.80, luma));
  col = mix(col, col * splitGrade, uWarmth);

  // 3. Humidity / Atmospheric Haze (clearly perceptible misty forest air across upper-mid depth)
  float hazeBand = smoothstep(0.0, 0.24, uv.y) * (1.0 - smoothstep(0.46, 0.82, uv.y));
  float drift1 = 0.5 + 0.5 * sin(uv.x * 6.5 - uTime * 0.25 + sin(uv.y * 4.5 + uTime * 0.12));
  float drift2 = 0.5 + 0.5 * cos(uv.x * 11.0 + uTime * 0.16 - uv.y * 3.0);
  float mistAmount = hazeBand * (0.50 + 0.35 * drift1 + 0.15 * drift2) * uHumidity;
  vec3 mistColor = uMistColor;
  col = mix(col, mistColor, mistAmount);

  // 4. Diagonal Forest Sunbeams (top-left -> bottom-right)
  float rayCoord = uv.x * 1.15 - uv.y * 0.58;
  float ray1 = pow(0.5 + 0.5 * sin(rayCoord * 10.5 + uTime * 0.18), 2.6);
  float ray2 = pow(0.5 + 0.5 * sin(rayCoord * 18.0 - uTime * 0.11 + 1.3), 3.4);
  float rayMask = (1.0 - smoothstep(0.12, 0.86, uv.y)) * smoothstep(0.0, 0.22, uv.x);
  float rays = (ray1 * 0.65 + ray2 * 0.35) * rayMask * uSunbeam;
  col += uRayColor * rays;

  // Passing cloud shadows (wide, slow noise)
  if (uCloudShadow > 0.0) {
    float cloud = valueNoise(uv * vec2(3.2, 2.2) + vec2(-uTime * 0.07, uTime * 0.012));
    col *= 1.0 - smoothstep(0.38, 0.75, cloud) * uCloudShadow;
  }

  // Dreamy wide glow: soft screen-blend of a wider neighbourhood
  if (uDreamGlow > 0.0) {
    vec2 wide = vec2(0.006, 0.0105);
    vec3 halo = (
      texture(uTexture, uv + vec2(wide.x, 0.0)).rgb +
      texture(uTexture, uv - vec2(wide.x, 0.0)).rgb +
      texture(uTexture, uv + vec2(0.0, wide.y)).rgb +
      texture(uTexture, uv - vec2(0.0, wide.y)).rgb
    ) * 0.25;
    col = mix(col, 1.0 - (1.0 - col) * (1.0 - halo), uDreamGlow);
  }

  // Zone colour wash: recolour by luminance, warmer toward the top
  if (uTintStrength > 0.0) {
    vec3 tint = mix(uTintColor, uRayColor, (1.0 - uv.y) * 0.4);
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 washed = tint * (l * 1.25) + tint * 0.08;
    col = mix(col, washed, uTintStrength);
  }

  // Clarity: contrast around mid-grey, applied after the washes so they do not flatten the image
  col = clamp((col - 0.5) * (1.0 + uClarity) + 0.5, 0.0, 1.5);

  // 5. Vertical Light-to-Dark Depth Gradient (bright airy top -> grounded darker bottom)
  float topGlow = (1.0 - smoothstep(0.0, 0.42, uv.y)) * 0.10;
  float bottomShade = smoothstep(0.48, 1.0, uv.y) * 0.36;
  col = col * (1.0 + topGlow - bottomShade);

  // 6. Edge Vignette (preserves bright upper sky/light while framing sides & bottom)
  vec2 centered = uv - 0.5;
  float dist = length(centered * vec2(1.15, 1.05));
  float vigTopPreserve = smoothstep(0.08, 0.45, uv.y);
  float vig = 1.0 - smoothstep(0.42, 0.94, dist) * uVignette * (0.22 + 0.78 * vigTopPreserve);
  col *= vig;

  // Floating specks (petals, pollen, water glints)
  if (uMotes > 0.0) {
    float motes = moteLayer(uv, 6.0, 0.08) + 0.7 * moteLayer(uv + 0.37, 10.0, 0.075);
    col += uMoteColor * motes * uMotes;
  }

  finalColor = vec4(col, base.a);
}
`;

/**
 * Creates a PixiJS v8 GLSL Atmosphere ("조·온·습") Filter for the game world layer only
 * (HTML UI overlays remain 100% untouched).
 */
export function createAtmosphereFilter(preset: AtmospherePreset = {}): AtmosphereFilterHandle {
  const uniforms = {
    uTime: { value: 0, type: 'f32' as const },
    uWarmth: { value: preset.warmth ?? 0.68, type: 'f32' as const },
    uHumidity: { value: preset.humidity ?? 0.26, type: 'f32' as const },
    uSunbeam: { value: preset.sunbeam ?? 0.145, type: 'f32' as const },
    uBloom: { value: preset.bloom ?? 0.34, type: 'f32' as const },
    uVignette: { value: preset.vignette ?? 0.30, type: 'f32' as const },
    uMistColor: { value: new Float32Array(preset.mistColor ?? [0.82, 0.89, 0.88]), type: 'vec3<f32>' as const },
    uRayColor: { value: new Float32Array(preset.rayColor ?? [1.0, 0.97, 0.85]), type: 'vec3<f32>' as const },
    uTintColor: { value: new Float32Array(preset.tintColor ?? [1, 1, 1]), type: 'vec3<f32>' as const },
    uTintStrength: { value: preset.tintStrength ?? 0, type: 'f32' as const },
    uDreamGlow: { value: preset.dreamGlow ?? 0, type: 'f32' as const },
    uCloudShadow: { value: preset.cloudShadow ?? 0, type: 'f32' as const },
    uMoteColor: { value: new Float32Array(preset.moteColor ?? [1, 1, 1]), type: 'vec3<f32>' as const },
    uMotes: { value: preset.motes ?? 0, type: 'f32' as const },
    uClarity: { value: preset.clarity ?? 0, type: 'f32' as const },
  };

  const filter = PIXI.Filter.from({
    gl: {
      vertex: PIXI.defaultFilterVert,
      fragment: FRAGMENT_GLSL,
    },
    resources: {
      atmosphereUniforms: uniforms,
    },
    // Pixi 필터 기본 해상도는 1 — HiDPI 화면에서 흐려지지 않도록 렌더러 설정을 상속.
    resolution: 'inherit',
    antialias: 'inherit',
  });

  return {
    filter,
    setTime(sec: number) {
      filter.resources.atmosphereUniforms.uniforms.uTime = sec;
    },
  };
}

let cachedShadowTex: PIXI.Texture | null = null;

function getSoftShadowTexture(): PIXI.Texture {
  if (cachedShadowTex) return cachedShadowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
    grad.addColorStop(0.0, 'rgba(8, 11, 22, 0.70)');
    grad.addColorStop(0.45, 'rgba(8, 11, 22, 0.45)');
    grad.addColorStop(0.78, 'rgba(8, 11, 22, 0.14)');
    grad.addColorStop(1.0, 'rgba(8, 11, 22, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  cachedShadowTex = PIXI.Texture.from(canvas);
  return cachedShadowTex;
}

/**
 * Single soft feathered elliptical ground contact shadow (peak opacity 70%, smooth fade to 0%).
 */
export function createGroundShadow(radiusX = 28, radiusY = 9): PIXI.Sprite {
  const sprite = new PIXI.Sprite(getSoftShadowTexture());
  sprite.anchor.set(0.5, 0.5);
  sprite.width = radiusX * 2;
  sprite.height = radiusY * 2;
  sprite.position.set(0, 2);
  return sprite;
}
