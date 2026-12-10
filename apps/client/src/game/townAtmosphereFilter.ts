import * as PIXI from 'pixi.js';

/**
 * 메인 마을 전용 "빌린 낮" 분위기 셰이더 (월드 레이어 전용, HTML UI 비적용).
 *
 * 던전용 atmosphereFilter(숲 안개·대각선 햇살)와 같은 파이프라인을 쓰되 마을 분위기에 맞게 재구성:
 * 1. 구름 그림자 — 2옥타브 value-noise가 월드 좌표에 고정된 채 천천히 흘러가며 광장 바닥/건물을 덮었다 걷힌다.
 * 2. 햇살 결 — 화면 상단 태양(uSunX) 방향에서 퍼지는 부드러운 광선, 시간에 따라 숨쉬듯 흔들림.
 * 3. 금빛 먼지(선 모트) — 해시 격자 기반 반짝이 입자가 위로 떠오름. 텍스처/파티클 객체 0개.
 * 4. 크림-블루 스플릿 그레이딩 — 하이라이트는 크림 금빛(#F3C65F 계열), 그늘은 슬레이트 블루(#3B5998 계열).
 * 5. 소프트 블룸 + 상단 보존 비네트.
 *
 * uDaylight(0~1): 노을·황혼 연출 때 효과 강도를 낮춰 기존 tintOverlay 연출과 충돌하지 않게 한다.
 */
const FRAGMENT_GLSL = /* glsl */ `
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform float uTime;
uniform float uCamX;
uniform float uSunX;
uniform float uDaylight;
uniform float uCloud;
uniform float uMotes;
uniform float uRays;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main(void) {
  vec2 uv = vTextureCoord;
  vec4 base = texture(uTexture, uv);
  vec3 col = base.rgb;
  float day = clamp(uDaylight, 0.0, 1.0);

  // World-anchored coordinates so shadows/motes stay put while the camera pans.
  vec2 wp = vec2(uv.x + uCamX, uv.y);

  // 1. Soft bloom on bright highlights (sunlit plaster, gold trims, water).
  vec2 texel = vec2(0.0018, 0.0030);
  vec3 blur = (
    texture(uTexture, uv + vec2( texel.x,  texel.y)).rgb +
    texture(uTexture, uv + vec2(-texel.x,  texel.y)).rgb +
    texture(uTexture, uv + vec2( texel.x, -texel.y)).rgb +
    texture(uTexture, uv + vec2(-texel.x, -texel.y)).rgb + col) * 0.2;
  float bl = dot(blur, vec3(0.299, 0.587, 0.114));
  // 블룸은 하늘·지붕선 위쪽에만: 오프셋 샘플을 더하는 방식이라 캐릭터가 서는 대역에서는 윤곽이 겹쳐 보인다.
  float bloomMask = 1.0 - smoothstep(0.30, 0.48, uv.y);
  col += blur * vec3(1.05, 1.0, 0.86) * smoothstep(0.60, 0.95, bl) * 0.28 * bloomMask * day;

  // 2. Cream / slate-blue split grade.
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 warm = vec3(1.06, 1.02, 0.92);
  vec3 cool = vec3(0.90, 0.95, 1.07);
  col = mix(col, col * mix(cool, warm, smoothstep(0.18, 0.82, luma)), 0.55);

  // 3. Drifting cloud shadows (strongest on the ground plane, faint on facades, none on sky).
  vec2 cp = vec2(wp.x * 2.3 - uTime * 0.035, wp.y * 1.4 + uTime * 0.008);
  float n = noise(cp) * 0.65 + noise(cp * 2.1 + 7.3) * 0.35;
  float shadow = smoothstep(0.50, 0.74, n);
  float groundMask = smoothstep(0.30, 0.62, uv.y);
  col *= 1.0 - shadow * groundMask * 0.20 * uCloud * day;

  // 4. Sun rays fanning down from the sun position.
  vec2 sd = uv - vec2(uSunX, -0.15);
  float ang = atan(sd.x, sd.y);
  float rays = pow(0.5 + 0.5 * sin(ang * 14.0 + uTime * 0.25), 3.0) * 0.6
             + pow(0.5 + 0.5 * sin(ang * 23.0 - uTime * 0.17 + 1.7), 4.0) * 0.4;
  float rayFade = (1.0 - smoothstep(0.05, 0.85, uv.y)) * (1.0 - smoothstep(0.2, 0.9, abs(sd.x)));
  col += vec3(1.0, 0.93, 0.70) * rays * rayFade * uRays * day;

  // 5. Floating golden sun motes (hash grid, rising slowly, twinkling).
  vec2 mg = vec2(wp.x * 42.0, (uv.y + uTime * 0.018) * 26.0);
  vec2 cell = floor(mg);
  vec2 fr = fract(mg) - 0.5;
  float h = hash(cell);
  vec2 jitter = vec2(hash(cell + 3.1), hash(cell + 9.7)) - 0.5;
  float dm = length(fr - jitter * 0.6);
  float twinkle = 0.5 + 0.5 * sin(uTime * (1.5 + h * 2.5) + h * 40.0);
  float mote = step(0.86, h) * smoothstep(0.09, 0.0, dm) * twinkle;
  float moteBand = smoothstep(0.05, 0.25, uv.y) * (1.0 - smoothstep(0.55, 0.85, uv.y));
  col += vec3(1.0, 0.88, 0.55) * mote * moteBand * uMotes * day;

  // 6. Vertical depth: airy lifted top, grounded darker bottom (guide §2-2), plus a light horizon haze.
  float topLift = (1.0 - smoothstep(0.0, 0.40, uv.y)) * 0.06;
  float bottomShade = smoothstep(0.55, 1.0, uv.y) * 0.22;
  col *= 1.0 + topLift - bottomShade;
  float haze = smoothstep(0.18, 0.38, uv.y) * (1.0 - smoothstep(0.40, 0.56, uv.y));
  col = mix(col, vec3(0.86, 0.91, 0.97) * base.a, haze * 0.10 * day);

  // 7. Top-preserving vignette.
  vec2 c = uv - 0.5;
  float vig = 1.0 - smoothstep(0.45, 0.95, length(c * vec2(1.1, 1.0))) * 0.28 * smoothstep(0.1, 0.5, uv.y);
  col *= vig;

  // Premultiplied output: never let added light exceed coverage (no glow on empty pixels).
  finalColor = vec4(min(col, vec3(base.a)), base.a);
}
`;

export interface TownAtmosphereHandle {
  filter: PIXI.Filter;
  update: (p: { time: number; camFrac: number; sunFrac: number; daylight: number }) => void;
}

export function createTownAtmosphereFilter(): TownAtmosphereHandle {
  const uniforms = {
    uTime: { value: 0, type: 'f32' as const },
    uCamX: { value: 0, type: 'f32' as const },
    uSunX: { value: 0.5, type: 'f32' as const },
    uDaylight: { value: 1, type: 'f32' as const },
    uCloud: { value: 1, type: 'f32' as const },
    uMotes: { value: 0.85, type: 'f32' as const },
    uRays: { value: 0.07, type: 'f32' as const },
  };
  const filter = PIXI.Filter.from({
    gl: { vertex: PIXI.defaultFilterVert, fragment: FRAGMENT_GLSL },
    resources: { townUniforms: uniforms },
    // Pixi 필터 기본 해상도는 1 — 상속하지 않으면 HiDPI 화면에서 월드 전체가 저해상도로 그려진 뒤 확대된다.
    resolution: 'inherit',
    antialias: 'inherit',
  });
  const u = filter.resources.townUniforms.uniforms;
  return {
    filter,
    update({ time, camFrac, sunFrac, daylight }) {
      u.uTime = time;
      u.uCamX = camFrac;
      u.uSunX = sunFrac;
      u.uDaylight = daylight;
    },
  };
}
