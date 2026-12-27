var pt=Object.defineProperty;var gt=(u,e,o)=>e in u?pt(u,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):u[e]=o;var x=(u,e,o)=>gt(u,typeof e!="symbol"?e+"":e,o);import{f as C,b2 as wt,V as q,Q as ct,aS as vt,m as ae,U as te,b3 as yt,b4 as N,aP as De,aQ as Oe,a7 as xt,G as ge,b5 as Le,Z as ft,b6 as bt,j as Pe,b7 as Qe,aL as Te,Y as Mt,h as J,o as St,d as ut,N as Be,M as Y,b8 as At,aK as we,b9 as R,ae as ee,ba as ht,B as ne,a1 as _t,bb as P,bc as Je,bd as F,be as V,bf as E,bg as kt,bh as Ct,bi as et,aU as Lt,aN as dt,q as zt,aO as ze,a$ as Ft,bj as tt,aa as Rt,ac as Et,bk as ot,bl as st,bm as It}from"./index-ByynW9f2.js";const Pt={"solaris_mine/f1":{lantern:.55,lanternColor:"#ffb566"},"solaris_mine/f2":{lantern:.35,lanternColor:"#9fd8ff",caustics:.5,causticColor:"#4fe3ff"},"solaris_mine/f3":{lantern:.4,lanternColor:"#ffe0a0",beams:14,beamColor:"#ffd27a"},"solaris_lumber/f1":{openSky:!0,lantern:0,canopy:.85,beams:26,beamColor:"#ffe9a8",sources:{sawdust:[[-5,-20]]}},"solaris_lumber/f2":{lantern:.35,lanternColor:"#b4ffe6",canopy:.5,beams:8,beamColor:"#7ff5d0"},"solaris_fishing/f1":{openSky:!0,lantern:0,clouds:.35,caustics:.16,causticColor:"#fff4c8",beams:8,beamColor:"#fff2c4",sources:{spray:[[3.5,-13.5],[14.5,-13.5]]}},"solaris_fishing/f2":{lantern:.3,lanternColor:"#bcd8ff",caustics:.75,causticColor:"#5fb4ff",beams:9,beamColor:"#cfe4ff"},"solaris_farm/f1":{openSky:!0,lantern:0,clouds:.45},"solaris_farm/f2":{lantern:.45,lanternColor:"#ffc987",beams:5,beamColor:"#ffdf9a"},"solaris_ranch/f1":{openSky:!0,lantern:0,clouds:.6,beams:7,beamColor:"#fff4cf",sources:{mist:[[-35,-20],[-34.5,4],[-35,22]]}}},O=u=>new C(u),Tt={ambient:O("#dfb8b4"),key:O("#ffae74"),sky:O("#d9805a"),fog:O("#f0a878"),cover:.8},Dt={ambient:O("#c9bfda"),key:O("#ffc3a6"),sky:O("#e0a3a8"),fog:O("#edc4bd"),cover:.75},ie={ambient:O("#6879b2"),key:O("#4a5e96"),sky:O("#121a38"),fog:O("#1d2748"),cover:1};class Ot{constructor(){x(this,"ambient",new C(1,1,1));x(this,"key",new C(1,1,1));x(this,"skyOver",new C);x(this,"haze",{color:new C,cover:0});x(this,"warm",0);x(this,"night",0);x(this,"shadow",1)}set(e){const{warm:o,night:t,morning:i}=wt(e),n=i?Dt:Tt;this.warm=o,this.night=t,this.ambient.setRGB(1,1,1).lerp(n.ambient,o).lerp(ie.ambient,t),this.key.setRGB(1,1,1).lerp(n.key,o).lerp(ie.key,t),this.skyOver.copy(n.sky).lerp(ie.sky,t),this.haze.color.copy(n.fog).lerp(ie.fog,t),this.haze.cover=o*n.cover+(ie.cover-o*n.cover)*t,this.shadow=1-.2*o-.35*t}paint(e,o){e.lerp(this.skyOver,this.haze.cover),o.lerp(this.haze.color,this.haze.cover)}}const Bt=new Ot,Nt=14,Fe=1e3,Wt={canopy:0,clouds:0,caustics:0,causticColor:"#6fd0ff",lantern:.5,lanternColor:"#ffd9a0"},Xt=`
varying vec3 vFieldPos;
uniform float uTime;
#ifdef FIELD_SWAY
uniform float uSway;
#endif
#ifdef FIELD_RIM
varying vec2 vRimSize;
#endif
`,Gt=`
vec4 fieldPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
fieldPos = instanceMatrix * fieldPos;
#endif
fieldPos = modelMatrix * fieldPos;
vFieldPos = fieldPos.xyz;
#ifdef FIELD_RIM
vRimSize = vec2(modelMatrix[0][0], modelMatrix[1][1]);
#endif
`,Ut=`
#ifdef FIELD_SWAY
{
  vec4 root = vec4(0.0, 0.0, 0.0, 1.0);
  #ifdef USE_INSTANCING
  root = instanceMatrix * root;
  #endif
  root = modelMatrix * root;
  float gust = sin(uTime * 1.3 + root.x * 0.35 + root.z * 0.2) * 0.65 + sin(uTime * 3.1 + root.x * 1.7) * 0.35;
  transformed.x += gust * uSway * uv.y * uv.y;
}
#endif
`,it=`
varying vec3 vFieldPos;
uniform float uTime;
uniform vec3 uAmbient;
uniform vec3 uKey;
uniform vec4 uLampPos[MAX_LAMPS];
uniform vec3 uLampColor[MAX_LAMPS];
uniform int uLampsLit;
uniform vec3 uPlayer;
uniform vec4 uAir; // canopy, clouds, caustics, lantern
uniform vec3 uCausticColor;
uniform vec3 uLanternColor;
uniform sampler2D uNoise;
uniform float uCutaway;
uniform vec4 uRoom;
uniform vec2 uShift;
#ifdef FIELD_GLOW
uniform float uGlow;
uniform float uGlowPower;
#endif
#ifdef FIELD_CAP
uniform float uCap;
#endif
#ifdef FIELD_FAR
uniform vec3 uHaze;
uniform float uHazeCover;
#endif
#ifdef FIELD_WINDOWS
uniform float uShine;
#endif
#ifdef FIELD_RIM
uniform vec2 uRimWay;
uniform vec3 uRimColor;
varying vec2 vRimSize;
#endif
vec3 fieldLight(vec3 p) {
  // Light patterns stick to the ground, also where the ground itself moves (the hunting road).
  vec3 shift = vec3(uShift.x, 0.0, uShift.y);
  vec3 g = (floor((p + shift) * 24.0) + 0.5) / 24.0;
  vec3 q = g - shift;
  float key = 1.0;
  if (uAir.x > 0.0) {
    vec2 drift = vec2(sin(uTime * 0.31), cos(uTime * 0.23)) * 0.012;
    float leaves = texture2D(uNoise, (g.xz - g.y * vec2(0.35, 0.5)) * 0.055 + drift).r * 0.65
                 + texture2D(uNoise, (g.xz - g.y * vec2(0.35, 0.5)) * 0.17 - drift * 2.0).g * 0.35;
    float spot = smoothstep(0.47, 0.56, leaves);
    key *= mix(1.0, 0.36 + spot * 1.25, uAir.x);
  }
  if (uAir.y > 0.0) key *= 1.0 - uAir.y * smoothstep(0.45, 0.62, texture2D(uNoise, g.xz * 0.011 + uTime * vec2(0.006, 0.003)).b);
  vec3 sum = uAmbient + uKey * key;
  for (int i = 0; i < MAX_LAMPS; i++) {
    if (i >= uLampsLit) break;
    vec3 d = q - uLampPos[i].xyz;
    d.y *= 0.8;
    float k = clamp(1.0 - dot(d, d) / (uLampPos[i].w * uLampPos[i].w), 0.0, 1.0);
    sum += uLampColor[i] * k * k;
  }
  vec3 dp = q - uPlayer - vec3(0.0, 1.0, 0.0);
  float near = clamp(1.0 - dot(dp, dp) / 30.0, 0.0, 1.0);
  sum += uLanternColor * near * near * uAir.w;
  if (uAir.z > 0.0) {
    vec2 w = g.xz * 0.16 + g.y * vec2(0.1, 0.16);
    float a = texture2D(uNoise, w + uTime * vec2(0.013, 0.009)).r;
    float b = texture2D(uNoise, w * 1.3 - uTime * vec2(0.011, 0.014)).g;
    sum += uCausticColor * uAir.z * smoothstep(0.075, 0.0, abs(a - b));
  }
  return sum;
}
`,Yt=`
// Other floors lie beyond the horizon of this one: never show them.
if (vFieldPos.x < uRoom.x || vFieldPos.z < uRoom.y || vFieldPos.x > uRoom.z || vFieldPos.z > uRoom.w) discard;
#ifndef FIELD_UNLIT
#ifdef FIELD_CUTAWAY
{
  // Between the camera and the player: punch a dithered hole around the line of sight.
  vec3 eye = cameraPosition;
  vec3 aim = uPlayer + vec3(0.0, 1.1, 0.0) - eye;
  float t = dot(vFieldPos - eye, aim) / dot(aim, aim);
  if (uCutaway > 0.0 && t > 0.0 && t < 0.97 && vFieldPos.z > uPlayer.z + 0.25) {
    float away = length(vFieldPos - eye - aim * t);
    float keep = smoothstep(1.0, 2.1, away);
    vec2 cell = mod(floor(gl_FragCoord.xy / 2.0), 4.0);
    float dither = mod(cell.x * 5.0 + cell.y * 7.0 + cell.x * cell.y * 3.0, 16.0) / 16.0;
    if (keep < dither + 0.03) discard;
  }
}
#endif
vec3 fieldLit = fieldLight(vFieldPos);
#ifdef FIELD_GLOW
fieldLit = max(fieldLit, vec3(uGlow * uGlowPower));
#endif
#ifdef FIELD_CAP
fieldLit = mix(fieldLit, vec3(dot(fieldLit, vec3(0.333))), 0.35);
fieldLit *= min(1.0, uCap / max(fieldLit.r, max(fieldLit.g, fieldLit.b)));
#endif
#ifdef FIELD_WINDOWS
{
  vec3 own = diffuseColor.rgb;
  float warm = smoothstep(0.42, 0.72, own.r) * smoothstep(0.1, 0.3, own.g) * smoothstep(0.3, 0.55, own.r - own.b);
  fieldLit = max(fieldLit, vec3(1.0, 0.94, 0.82) * warm * uShine);
}
#endif
#ifdef FIELD_FAR
vec3 hazed = uHaze * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 2.4;
#endif
diffuseColor.rgb *= fieldLit;
#ifdef FIELD_FAR
diffuseColor.rgb = mix(diffuseColor.rgb, hazed, uHazeCover);
#endif
#ifndef FIELD_PLAIN
// Bright spots roll off softly instead of clipping to flat white.
diffuseColor.rgb = mix(diffuseColor.rgb, 1.0 - exp(-diffuseColor.rgb * 1.35), 0.55);
#endif
#ifdef FIELD_RIM
{
  // Where a step towards the sun leaves the picture, its light catches the edge.
  vec2 rimStep = uRimWay / vRimSize;
  float rim = 0.0;
  for (int i = 1; i <= 2; i++) {
    vec2 at = vMapUv + rimStep * float(i);
    float inside = step(0.0, at.x) * step(at.x, 1.0) * step(at.y, 1.0);
    rim += (1.0 - inside * step(0.5, texture2D(map, at).a)) * (i == 1 ? 0.7 : 0.3);
  }
  // Not on what is only a haze in the picture, like the soft shadow painted under the feet.
  rim *= step(0.5, texture2D(map, vMapUv).a);
  diffuseColor.rgb += uRimColor * rim * (0.55 + 0.45 * diffuseColor.rgb);
}
#endif
#endif
`;function Ht(){const e=new Uint8Array(65536);for(let t=0;t<3;t++){let i=1234+t*777;const n=()=>(i=Math.imul(i,1664525)+1013904223>>>0,i/4294967296),d=new Float32Array(16384);let l=0;for(const[r,c]of[[8,.5],[16,.3],[32,.2]]){const f=Array.from({length:r*r},n);l+=c;for(let h=0;h<128;h++)for(let m=0;m<128;m++){const v=m/128*r,A=h/128*r,L=Math.floor(v),z=Math.floor(A),H=(v-L)**2*(3-2*(v-L)),T=(A-z)**2*(3-2*(A-z)),I=(re,oe)=>f[oe%r*r+re%r],D=(I(L,z)*(1-H)+I(L+1,z)*H)*(1-T)+(I(L,z+1)*(1-H)+I(L+1,z+1)*H)*T;d[h*128+m]+=D*c}}for(let r=0;r<d.length;r++)e[r*4+t]=Math.round(d[r]/l*255)}for(let t=3;t<e.length;t+=4)e[t]=255;const o=new De(e,128,128,Oe);return o.wrapS=o.wrapT=xt,o.magFilter=o.minFilter=ge,o.needsUpdate=!0,o}const Zt=(u,e)=>({uTime:{value:0},uAmbient:{value:new C(1,1,1)},uKey:{value:new C(0,0,0)},uLampPos:{value:Array.from({length:u},()=>new Le(0,-99,0,.01))},uLampColor:{value:Array.from({length:u},()=>new C(0,0,0))},uLampsLit:{value:0},uPlayer:{value:new q},uAir:{value:new Le(0,0,0,0)},uCausticColor:{value:new C},uLanternColor:{value:new C},uNoise:{value:e},uCutaway:{value:1},uRoom:{value:new Le(-1e4,-1e4,1e4,1e4)},uShift:{value:new te},uRimWay:{value:new te(0,.03)},uRimColor:{value:new C(0,0,0)},uShine:{value:0},uHaze:{value:new C(0,0,0)},uHazeCover:{value:0},uGlowPower:{value:1}}),jt=new q,qt=new q;class Kt{constructor(e=Nt){x(this,"lampCount");x(this,"noise",Ht());x(this,"uniforms");x(this,"lamps",[]);x(this,"nearLamps",[]);x(this,"lastSortX",1/0);x(this,"lastSortZ",1/0);x(this,"lampsX",0);x(this,"keyBase",new C);x(this,"lanternBase",0);x(this,"ambientBase",new C);this.lampCount=e,this.uniforms=Zt(e,this.noise)}seesThrough(e,o){const t=this.uniforms.uPlayer.value;if(!this.uniforms.uCutaway.value||e.z<=t.z+.25)return!1;const i=jt.set(t.x,t.y+1.1,t.z).sub(o),n=qt.copy(e).sub(o),d=n.dot(i)/i.dot(i);return d>0&&d<.97&&n.addScaledVector(i,-d).length()<1.55}patch(e,o={}){const t={MAX_LAMPS:String(this.lampCount)};o.cutaway&&(t.FIELD_CUTAWAY=""),o.sway&&(t.FIELD_SWAY=""),o.unlit&&(t.FIELD_UNLIT=""),o.glow&&(t.FIELD_GLOW=""),o.cap&&(t.FIELD_CAP=""),o.rim&&(t.FIELD_RIM=""),o.plain&&(t.FIELD_PLAIN=""),o.far&&(t.FIELD_FAR=""),o.windows&&(t.FIELD_WINDOWS=""),e.defines={...e.defines,...t};const i={uSway:{value:o.sway??0},uGlow:{value:o.glow??0},uCap:{value:o.cap??0}};return e.onBeforeCompile=n=>{Object.assign(n.uniforms,this.uniforms,i),n.vertexShader=Xt+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
${Ut}`).replace("#include <project_vertex>",`#include <project_vertex>
${Gt}`),n.fragmentShader=it+n.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
${Yt}`)},e.customProgramCacheKey=()=>`field:${Object.keys(t).join(",")}`,e}waterMaterial(e,o={}){const t=/cave|rock_blue|ruin|cellar/.test(e.wall),i={MAX_LAMPS:String(this.lampCount)};return o.mirror&&(i.WATER_MIRROR="1"),o.shoreTex&&(i.WATER_SHORE="1"),new ct({defines:i,uniforms:{...yt.fog,...this.uniforms,...o.mirror?o.mirror.uniforms:{},uDeep:{value:new C(t?"#0d3350":"#1f6d8c")},uShallow:{value:new C(t?"#2f8fb0":"#5fc0c8")},uReflectTint:{value:new C(t?"#c2ebff":"#d6f7ff")},uShore:{value:o.shoreTex??null},uFloorOrigin:{value:new te(...o.floorOrigin??[0,0])},uFloorSize:{value:new te(...o.floorSize??[1,1])}},fog:!0,transparent:!0,side:ae,vertexShader:`
        varying vec3 vFieldPos;
        #ifdef WATER_MIRROR
        varying vec4 vScreen;
        #endif
        #include <fog_pars_vertex>
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vFieldPos = w.xyz;
          vec4 mvPosition = viewMatrix * w;
          gl_Position = projectionMatrix * mvPosition;
          #ifdef WATER_MIRROR
          vScreen = gl_Position;
          #endif
          #include <fog_vertex>
        }`,fragmentShader:`
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uReflectTint;
        #ifdef WATER_SHORE
        uniform sampler2D uShore;
        uniform vec2 uFloorOrigin;
        uniform vec2 uFloorSize;
        #endif
        #ifdef WATER_MIRROR
        varying vec4 vScreen;
        ${vt}
        #endif
        ${it}
        #include <fog_pars_fragment>
        void main() {
          vec2 q = floor((vFieldPos.xz + uShift) * 16.0) / 16.0;
          float a = texture2D(uNoise, q * 0.07 + uTime * vec2(0.012, 0.02)).r;
          float b = texture2D(uNoise, q * vec2(0.13, 0.2) - uTime * vec2(0.018, 0.011)).g;
          float wave = a * 0.6 + b * 0.4;
          vec3 lit = fieldLight(vFieldPos);
          vec3 col = mix(uDeep, uShallow, floor(smoothstep(0.3, 0.72, wave) * 4.0) / 4.0) * (lit * 0.9 + 0.12);

          #ifdef WATER_MIRROR
          vec3 eye = cameraPosition - vFieldPos;
          float away = max(1.0, length(eye));
          float strip = texture2D(uNoise, q * vec2(0.03, 0.31) + uTime * vec2(0.01, 0.034)).b - 0.5;
          vec3 seen = mirrored(vScreen, vec2(strip * 0.42 + (b - 0.5) * 0.14, (a - 0.5) * 0.3 + strip * 0.3) / away);
          float flat2 = 1.0 - clamp(eye.y / away, 0.0, 1.0);
          col = mix(col, seen * uReflectTint, mix(0.32, 0.92, flat2 * flat2) * (0.82 + 0.36 * wave));
          #endif

          float crest = step(0.0, 0.016 - abs(a - b)) * step(0.46, wave);
          col += crest * (lit * 0.45 + 0.08);

          #ifdef WATER_SHORE
          vec2 shoreUv = clamp((vFieldPos.xz - uFloorOrigin) / uFloorSize, 0.001, 0.999);
          float off = texture2D(uShore, shoreUv).r * 6.0;
          float rag = texture2D(uNoise, q * vec2(0.23, 0.17) + uTime * 0.008).g;
          float run = fract(uTime * 0.16 + texture2D(uNoise, q * vec2(0.02, 0.0)).r * 3.0);
          float line = step(abs(off - (1.0 - run) * 2.8 - (rag - 0.5) * 0.7), 0.06) * smoothstep(0.0, 0.3, run);
          float foam = max(step(off, 0.12 + rag * 0.34), line * step(0.42, rag));
          col = mix(col, vec3(0.93, 0.99, 1.0) * (lit * 0.85 + 0.12), foam * 0.68);
          #endif

          gl_FragColor = vec4(col, 0.92);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`})}setShift(e,o=0){this.uniforms.uShift.value.set((e%Fe+Fe)%Fe,o)}setMood(e,o={}){const t={...Wt,...o};this.ambientBase.set(e.ambient),this.keyBase.set(e.key).multiplyScalar(e.keyStrength),this.uniforms.uAir.value.set(t.canopy,t.clouds,t.caustics,t.lantern),this.lanternBase=t.lantern,this.uniforms.uCausticColor.value.set(t.causticColor),this.uniforms.uLanternColor.value.set(t.lanternColor)}setRim(e,o,t){this.uniforms.uRimWay.value.set(e,o).setLength(t)}setLamps(e){this.lamps=e.map(o=>({def:o,x:o.x,y:o.y,z:o.z,color:new C(o.color),phase:o.x*.37*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}moveLamps(e){this.lampsX=e}get shared(){return this.uniforms}setFloor(e,o={}){this.setMood(e.mood,o),this.uniforms.uRoom.value.set(e.originX-e.w/2-3,e.originZ-e.d/2-3,e.originX+e.w/2+3,e.originZ+e.d/2+3),this.lamps=(e.lights??[]).map((t,i)=>({def:t,x:t.x+e.originX,y:t.y??N(e,t.x,t.z,t.x,t.z)+1.6,z:t.z+e.originZ,color:new C(t.color),phase:i*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}update(e,o,t,i={}){var r;const n=this.uniforms,d=i.lamps??1;if(n.uTime.value=e,n.uPlayer.value.set(o.x,o.y,o.z),n.uAmbient.value.copy(this.ambientBase).multiply(t),n.uKey.value.copy(this.keyBase).multiply(i.key??t),n.uAir.value.w=this.lanternBase+(i.lantern??0),n.uShine.value=i.shine??0,n.uHazeCover.value=((r=i.haze)==null?void 0:r.cover)??0,i.haze&&n.uHaze.value.copy(i.haze.color),n.uGlowPower.value=i.glow??1,d<.005){n.uLampsLit.value=0;return}let l;if(this.lamps.length<=this.lampCount)l=this.lamps;else{const c=o.x-this.lampsX;if(Math.hypot(c-this.lastSortX,o.z-this.lastSortZ)>.5){this.lastSortX=c,this.lastSortZ=o.z;const f=h=>Math.hypot(h.x-c,(h.z-o.z+4)*.9)-h.def.r*.5;this.nearLamps=[...this.lamps].sort((h,m)=>f(h)-f(m)).slice(0,this.lampCount)}l=this.nearLamps}n.uLampsLit.value=l.length;for(let c=0;c<l.length;c++){const f=l[c],h=f.def.flicker?.88+.08*Math.sin(e*9+f.phase)+.06*Math.sin(e*23.7+f.phase*3):.95+.05*Math.sin(e*1.4+f.phase);n.uLampPos.value[c].set(f.x+this.lampsX,f.y,f.z,f.def.r),n.uLampColor.value[c].copy(f.color).multiplyScalar((f.def.i??1)*h*1.25*d)}}dispose(){this.noise.dispose()}}const nt=new q(30,8,26),$t=new q(8,4,5),Q=12,Vt={leaf:[["......3.","...2333.","..22331.",".223312.",".23312..",".1312...","11......"],["........","..2233..",".223333.","12222222",".111111.","........"],[".3......",".3332...",".13322..",".213322.","..21332.","...2131.","......11"],["...3....","..233...","..233...","..123...","..123...","...1...."]],petal:[["..33..",".3443.",".3443.","..32.."],["......",".3443.","..32.."],[".33...","3443..",".3432.","..22.."],["..3...","..43..","..42..","..2..."]],butterfly:[["33...33","3431343",".34143.","..313..",".32123.",".2...2."],[".3...3.",".43134.","..414..","..313..","..212.."],["..3.3..","..414..","..414..","..313..","...1..."],[".3...3.",".43134.","..414..","..313..","..212.."]],dragonfly:[[".44..44.","..4334..","11223331","..4334.."],["........",".443344.","11223331","...33..."],["........","...44...","11223331","..4..4.."],["........",".443344.","11223331","...33..."]],mote:[[".2.","242",".2."],["232","343","232"],[".2.","242",".2."],["...",".3.","..."]],dust:[["3"],["3"],["2"],["2"]],ember:[["33","42"],["34","23"],["3.",".2"],["4"]],sparkle:[["..3..","..4..","34443","..4..","..3.."],[".....","..3..",".343.","..3.."],[".....",".....","..4.."],[".....","..3..",".343.","..3.."]],drop:[["3","3","4","4"],["2","3","4","4"],["3","3","4","4"],["2","3","3","4"]],streak:[["4","4","3","3","3","2","2","2","2","1","1"],["4","3","3","2","2","2","1"],["4","4","3","3","3","2","2","2","1"],["4","3","3","2","2"]],chaff:[["..33","33.."],["3333"],["33..","..33"],[".3",".3","3."]],seed:[[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["..4.4.4",".4444..","4.443.4","..2....",".1....."],[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["4.4.4..","..4444.","4.344.4","....2..",".....1."]],puff:[["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."]]},at={leaf_green:{sprite:"leaf",count:46,drift:[.55,-.75,.2],swing:[.7,1.5],px:.032,fps:5,colors:["#7fb84f","#9ccc5e","#5e9a43","#c3d667"]},leaf_autumn:{sprite:"leaf",count:40,drift:[.6,-.7,.22],swing:[.8,1.3],px:.033,fps:5,colors:["#e0892f","#c9552a","#edb53f","#a63d2a"]},petal:{sprite:"petal",count:48,drift:[.8,-.5,.15],swing:[.6,1.7],px:.04,fps:6,colors:["#ffc4d8","#ffe1ea","#ffffff","#ffb0c9"]},butterfly:{sprite:"butterfly",count:9,drift:[.35,0,.1],swing:[1.3,.9],px:.045,fps:9,colors:["#ffd25e","#ff9ec4","#a9c8ff","#ffffff"],y:[.6,2.4]},dragonfly:{sprite:"dragonfly",count:8,drift:[.9,0,.12],swing:[1,.7],px:.05,fps:16,colors:["#58d3c7","#e05b4f","#6ea8ff"],y:[.5,1.9]},firefly:{sprite:"mote",count:44,drift:[.12,.04,.05],swing:[1,.8],px:.045,fps:4,colors:["#d8ff7a","#a8ffb0","#fff08a"],glow:!0,blink:1.1,y:[.4,3.6]},crystal_mote:{sprite:"sparkle",count:50,drift:[.03,.16,0],swing:[.3,.6],px:.036,fps:4,colors:["#8ff2ff","#d6a8ff","#ffffff"],glow:!0,blink:.8},ember:{sprite:"ember",count:46,drift:[.12,.8,0],swing:[.35,2.2],px:.036,fps:8,colors:["#ff9a3d","#ffd070","#ff6a2a"],glow:!0,blink:1.6},dust:{sprite:"dust",count:90,drift:[.1,-.03,.04],swing:[.3,.5],px:.032,fps:1,colors:["#ffe9c0","#e6d3b0"],glow:!0,blink:.5,alpha:.5},pollen:{sprite:"dust",count:90,drift:[.25,.05,.06],swing:[.5,.8],px:.04,fps:1,colors:["#fff3a8","#ffffff","#f4ffb0"],glow:!0,blink:.6,alpha:.75},dandelion:{sprite:"seed",count:24,drift:[1.15,.06,.12],swing:[.7,1.1],px:.034,fps:3,colors:["#ffffff","#fffbe6","#eef6ff"],y:[.5,3.4]},sawdust:{sprite:"chaff",count:26,drift:[.4,-.35,.1],swing:[.4,2],px:.03,fps:7,colors:["#e2bd83","#f0d5a5"]},chaff:{sprite:"chaff",count:40,drift:[1.1,-.15,.1],swing:[.4,1.9],px:.036,fps:7,colors:["#f2d77e","#ffe9ac","#dfb552"]},drip:{sprite:"drop",count:26,drift:[0,-6.5,0],swing:[0,0],px:.032,fps:1,colors:["#9fd8f0","#c9f0ff"],alpha:.75},rain:{sprite:"streak",count:260,drift:[-1.6,-13,0],swing:[0,0],px:.036,fps:1,colors:["#b9cbe2","#dbe7f5","#94a9c6"],alpha:.5},spray:{sprite:"dust",count:60,drift:[.15,.5,.2],swing:[.5,1.8],px:.036,fps:1,colors:["#ffffff","#d6f4ff"],blink:1.4,alpha:.8,y:[0,2.2]},mist:{sprite:"puff",count:20,drift:[.35,0,0],swing:[.8,.25],px:.42,fps:1,colors:["#dcefff","#ffffff"],alpha:.1,blink:.2,y:[.2,1.3]}};function Qt(u){const e=document.createElement("canvas");e.width=Q*4,e.height=Q;const o=e.getContext("2d"),t={1:"#6a6a6a",2:"#b4b4b4",3:"#e2e2e2",4:"#ffffff"};Vt[u].forEach((n,d)=>{const l=Math.max(...n.map(f=>f.length)),r=d*Q+Math.floor((Q-l)/2),c=Math.floor((Q-n.length)/2);n.forEach((f,h)=>[...f].forEach((m,v)=>{t[m]&&(o.fillStyle=t[m],o.fillRect(r+v,c+h,1,1))}))});const i=new St(e);return i.colorSpace=ut,i.magFilter=i.minFilter=Be,i.generateMipmaps=!1,i}const Jt=`
attribute vec4 aSeed;
attribute vec3 aColor;
uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uBox;
uniform vec3 uDrift;
uniform float uPassed;
uniform vec2 uSwing;
uniform vec2 uBand;
uniform float uSize;
uniform float uFps;
uniform float uBlink;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float t = uTime * (0.75 + aSeed.w * 0.5);
  vec3 p = aSeed.xyz * uBox + uDrift * t;
  p.x -= uPassed;
  p.x += sin(t * uSwing.y + aSeed.w * 40.0) * uSwing.x;
  p.z += cos(t * uSwing.y * 0.8 + aSeed.x * 40.0) * uSwing.x * 0.5;
  vec3 low = uCenter - uBox * vec3(0.5, 0.0, 0.62);
  vec3 rel = mod(p - low, uBox);
  vec3 w = low + rel;
  if (uBand.y > 0.0) w.y = uCenter.y + mix(uBand.x, uBand.y, aSeed.y) + sin(t * uSwing.y * 1.7 + aSeed.z * 30.0) * 0.25;
  // Grains fade at the box sides, so none ever pops in.
  vec3 edge = min(rel, uBox - rel) / uBox;
  vAlpha = smoothstep(0.0, 0.08, min(edge.x, edge.z)) * (uBand.y > 0.0 ? 1.0 : smoothstep(0.0, 0.05, edge.y));
  if (uBlink > 0.0) vAlpha *= 0.5 + 0.5 * sin(uTime * uBlink * 2.0 + aSeed.w * 60.0);
  float frame = floor(mod(t * uFps + aSeed.z * 4.0, 4.0));
  vUv = vec2((uv.x + frame) / 4.0, uv.y);
  vColor = aColor;
  vec4 view = viewMatrix * vec4(w, 1.0);
  // Grains near the camera shrink instead of filling the screen.
  view.xy += position.xy * uSize * clamp(-view.z / 11.0, 0.25, 1.0);
  gl_Position = projectionMatrix * view;
}`,eo=`
uniform sampler2D uMap;
uniform vec3 uLight;
uniform float uAlpha;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 s = texture2D(uMap, vUv);
  if (s.a < 0.5 || vAlpha < 0.02) discard;
  gl_FragColor = vec4(s.rgb * vColor * uLight, vAlpha * uAlpha);
  #include <colorspace_fragment>
}`;class to{constructor(e,o=1){x(this,"group",new ft);x(this,"emitters",[]);x(this,"owned",[]);this.density=o,e.add(this.group)}setKinds(e,o=new Map){this.clear(),e.forEach((t,i)=>{const n=at[t];if(!n)return;const d=Math.max(1,Math.round(n.count*this.density)),l=new bt,r=new Pe(1,1);l.index=r.index,l.setAttribute("position",r.getAttribute("position")),l.setAttribute("uv",r.getAttribute("uv"));const c=new Float32Array(d*4),f=new Float32Array(d*3),h=new C;for(let L=0;L<d;L++){for(let z=0;z<4;z++)c[L*4+z]=Math.random();h.set(n.colors[(L+i)%n.colors.length]).toArray(f,L*3)}l.setAttribute("aSeed",new Qe(c,4)),l.setAttribute("aColor",new Qe(f,3)),l.instanceCount=d;const m=Qt(n.sprite),v=new ct({uniforms:{uTime:{value:0},uPassed:{value:0},uCenter:{value:new q},uBox:{value:o.has(t)?$t:nt},uDrift:{value:new q(...n.drift)},uSwing:{value:new te(...n.swing)},uBand:{value:new te(...n.y??[0,0])},uSize:{value:n.px*Q},uFps:{value:n.fps},uBlink:{value:n.blink??0},uMap:{value:m},uLight:{value:new C(1,1,1)},uAlpha:{value:n.alpha??1}},vertexShader:Jt,fragmentShader:eo,transparent:!0,depthWrite:!1,blending:n.glow?Te:Mt}),A=new J(l,v);A.frustumCulled=!1,A.renderOrder=6,this.group.add(A),this.emitters.push({key:t,mesh:A,mat:v,glow:n.glow??!1,sources:o.get(t)}),this.owned.push(l,r,v,m)})}setStrength(e,o){for(const t of this.emitters)t.key===e&&(t.mat.uniforms.uAlpha.value=(at[e].alpha??1)*o,t.mesh.visible=o>.02)}update(e,o,t,i=0){var n;for(const d of this.emitters){d.mat.uniforms.uTime.value=e,d.mat.uniforms.uPassed.value=i%nt.x;const l=(n=d.sources)==null?void 0:n.reduce((r,c)=>Math.hypot(c.x-o.x,c.z-o.z)<Math.hypot(r.x-o.x,r.z-o.z)?c:r);l?d.mat.uniforms.uCenter.value.set(l.x,0,l.z):d.mat.uniforms.uCenter.value.set(o.x,o.y,o.z),d.glow||d.mat.uniforms.uLight.value.copy(t)}}clear(){this.group.clear();for(const e of this.owned)e.dispose();this.owned=[],this.emitters=[]}dispose(){this.clear(),this.group.removeFromParent()}}const oo=2.1,he={w:.24,h:1.12},Re=[.42,.82],so=[.66,.66,1.18,.5,.96,.6];function rt(u,e,o){const t=new ne(u,e,o),i=new Float32Array(72);return so.forEach((n,d)=>i.fill(n,d*12,d*12+12)),t.setAttribute("color",new _t(i,3)),t}function io(){const u=document.createElement("canvas");u.width=32,u.height=8;const e=u.getContext("2d"),o=["#c08a52","#b17b45","#a56f3c","#cb9a62"];for(let t=0;t<8;t++)for(let i=0;i<32;i++){const n=R(Math.floor((i+t*5)/5),t,91);e.fillStyle=t===7?"#7c4f2a":t===0?"#d8ab74":n>.92?"#8a5a31":o[Math.floor(n*o.length)],e.fillRect(i,t,1,1)}return ht(u)}function no(u,e,o){const t=new Map,i=[];for(const h of u.fences??[]){const m=Math.hypot(h.x1-h.x0,h.z1-h.z0),v=Math.max(1,Math.ceil(m/oo));for(let A=0;A<=v;A++){const[L,z]=[h.x0+(h.x1-h.x0)*A/v,h.z0+(h.z1-h.z0)*A/v];t.set(`${L.toFixed(2)},${z.toFixed(2)}`,[L,z]),A<v&&i.push({x:L+(h.x1-h.x0)/v/2,z:z+(h.z1-h.z0)/v/2,length:m/v,alongX:h.z0===h.z1})}}const n=o(io()),d=o(e.patch(new Y({map:n,vertexColors:!0}),{})),l=(h,m)=>N(u,h,m,h,m),r=new At,c=o(new we(o(rt(he.w,he.h,he.w)),d,t.size));[...t.values()].forEach(([h,m],v)=>{const A=.94+R(Math.round(h*4),Math.round(m*4),17)*.14;r.position.set(h,l(h,m)+he.h*A/2-.04,m),r.rotation.set(0,0,(R(Math.round(h*4),Math.round(m*4),19)-.5)*.06),r.scale.set(1,A,1),r.updateMatrix(),c.setMatrixAt(v,r.matrix)});const f=o(new we(o(rt(1,.13,.08)),d,i.length*Re.length));i.forEach((h,m)=>Re.forEach((v,A)=>{r.position.set(h.x,l(h.x,h.z)+v,h.z),r.rotation.set(0,h.alongX?0:Math.PI/2,(R(m,A,23)-.5)*.05),r.scale.set(h.length+.06,1,1),r.updateMatrix(),f.setMatrixAt(m*Re.length+A,r.matrix)}));for(const h of[c,f])h.computeBoundingSphere(),h.layers.enable(ee);return[c,f]}const de=.45,ao=.03,ve=13,ro=.45,lo=.42;class me{constructor(){x(this,"pos",[]);x(this,"uv",[]);x(this,"shade",[]);x(this,"index",[])}add(e,o,t){const i=this.pos.length/3;for(let n=0;n<4;n++)this.pos.push(...e[n]),this.uv.push(...o[n]),this.shade.push(t[n],t[n],t[n]);this.index.push(i,i+1,i+2,i,i+2,i+3)}geometry(){const e=new zt;return e.setAttribute("position",new ze(this.pos,3)),e.setAttribute("uv",new ze(this.uv,2)),e.setAttribute("color",new ze(this.shade,3)),e.setIndex(this.index),e}}function co(u){const e=new Uint8Array(u.kind.length).fill(ve+1);let o=[];u.kind.forEach((t,i)=>{t!==P&&(e[i]=0,o.push(i))});for(let t=1;t<=ve&&o.length;t++){const i=[];for(const n of o){const d=n%u.cols,l=Math.floor(n/u.cols);for(const[r,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const f=d+r,h=l+c;if(f<0||h<0||f>=u.cols||h>=u.rows)continue;const m=h*u.cols+f;e[m]<=t||(e[m]=t,i.push(m))}}o=i}return e}const lt=6;function fo(u){const{cols:e,rows:o}=u,t=e*o,i=new Float32Array(t).fill(lt);for(let l=0;l<o;l++)for(let r=0;r<e;r++){const c=l*e+r;if(u.kind[c]!==F&&!u.bridge[c]){i[c]=0;continue}if(u.kind[c]===F){const f=u.waterY[c];(r>0&&u.kind[c-1]===F&&Math.abs(u.waterY[c-1]-f)>.2||r+1<e&&u.kind[c+1]===F&&Math.abs(u.waterY[c+1]-f)>.2||l>0&&u.kind[c-e]===F&&Math.abs(u.waterY[c-e]-f)>.2||l+1<o&&u.kind[c+e]===F&&Math.abs(u.waterY[c+e]-f)>.2)&&(i[c]=0)}}const n=Math.SQRT2;for(let l=0;l<o;l++)for(let r=0;r<e;r++){const c=l*e+r;let f=i[c];r>0&&(f=Math.min(f,i[c-1]+1)),l>0&&(f=Math.min(f,i[c-e]+1)),r>0&&l>0&&(f=Math.min(f,i[c-e-1]+n)),r+1<e&&l>0&&(f=Math.min(f,i[c-e+1]+n)),i[c]=f}for(let l=o-1;l>=0;l--)for(let r=e-1;r>=0;r--){const c=l*e+r;let f=i[c];r+1<e&&(f=Math.min(f,i[c+1]+1)),l+1<o&&(f=Math.min(f,i[c+e]+1)),r+1<e&&l+1<o&&(f=Math.min(f,i[c+e+1]+n)),r>0&&l+1<o&&(f=Math.min(f,i[c+e-1]+n)),i[c]=f}const d=new Uint8Array(new ArrayBuffer(t*4));for(let l=0;l<t;l++){const r=Math.round(Math.min(1,i[l]/lt)*255);d[l*4]=r,d[l*4+1]=r,d[l*4+2]=r,d[l*4+3]=255}return d}function uo(u,e,o){var je;const{cols:t,rows:i,def:n}=u,d=new ft,l=[],r=s=>(l.push(s),s),c=(s,a)=>s<0||a<0||s>=t||a>=i?P:u.kind[a*t+s],f=(s,a)=>u.wallTiles[u.wall[Math.max(0,Math.min(i-1,a))*t+Math.max(0,Math.min(t-1,s))]],h=co(u),m=s=>s-t/2,v=s=>s-i/2,A=(s,a)=>a*(t+1)+s,L=(t+1)*(i+1),z=new Float32Array(L),H=new Float32Array(L);for(let s=1;s<i;s++)for(let a=1;a<t;a++){const y=[[a-1,s-1],[a,s-1],[a-1,s],[a,s]],b=y.map(([g,k])=>c(g,k));if(b.every(g=>g===b[0])||y.some(([g,k])=>c(g,k)===P&&Je(f(g,k)).crisp)||y.some(([g,k])=>u.bridge[k*t+g]||N(n,m(g)+.5,v(k)+.5,m(a),v(s))!==0))continue;let M=0,_=0,S=0;const w=(g,k,B)=>{g&&(M+=k,_+=B,S++)};w(b[0]!==b[1],0,-1),w(b[2]!==b[3],0,1),w(b[0]!==b[2],-1,0),w(b[1]!==b[3],1,0);const p=A(a,s);z[p]=(S?M/S:0)*.55+(R(a,s,3)-.5)*.3,H[p]=(S?_/S:0)*.55+(R(a,s,5)-.5)*.3}const T=(s,a)=>m(s)+z[A(s,a)],I=(s,a)=>v(a)+H[A(s,a)],D=new Float32Array(L);for(let s=0;s<=t;s++){let a=99;for(let y=0;y<=i;y++){y>0&&(a=c(s-1,y-1)!==P||c(s,y-1)!==P?0:a+1);const b=[[s-1,y-1],[s,y-1],[s-1,y],[s,y]].filter(([S,w])=>c(S,w)===P).map(([S,w])=>Je(f(S,w)));if(!b.length)continue;const M=Math.min(...b.map(S=>S.height)),_=b.some(S=>S.crisp)?0:(R(s,y,11)-.5)*Math.min(1.1,M*.35);D[A(s,y)]=Math.max(.3,Math.min(M+_,ro+a*lo+(R(s,y,13)-.5)*.12))}}const re=new me,oe=new me,ye=new me,Ne=new Map,We=new Map,xe=new Map,be=new Map,Me=(s,a)=>s.get(a)??s.set(a,new me).get(a),Xe=(s,a)=>[(s+t/2)/t,1-(a+i/2)/i];for(let s=0;s<i;s++)for(let a=0;a<t;a++){const y=s*t+a,b=u.kind[y],M=[[a,s],[a,s+1],[a+1,s+1],[a+1,s]],_=b===F||u.bridge[y]===1;if(!_&&(b===V||h[y]<=3)){const w=(p,g)=>b===V?N(n,m(a)+.5,v(s)+.5,p,g):0;re.add(M.map(([p,g])=>[T(p,g),w(m(p),v(g)),I(p,g)]),M.map(([p,g])=>Xe(T(p,g),I(p,g))),[1,1,1,1])}u.bridge[y]&&oe.add(M.map(([w,p])=>[m(w),ao,v(p)]),M.map(([w,p])=>Xe(m(w),v(p))),[1,1,1,1]);let S=_?u.waterY[y]:NaN;if(!_){for(const[w,p]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])if(c(a+w,s+p)===F){const g=u.waterY[(s+p)*t+a+w],k=b===V?N(n,m(a)+.5,v(s)+.5,m(a)+.5,v(s)+.5):0;g<k-.05&&(S=Number.isNaN(S)?g:Math.min(S,g))}}if(!Number.isNaN(S)){const w=S;Me(xe,w).add(M.map(([X,G])=>[m(X),w,v(G)]),M.map(([X,G])=>[m(X)/E,-v(G)/E]),[1,1,1,1]);const p=be.get(w),g=m(a)+n.originX,k=m(a+1)+n.originX,B=v(s)+n.originZ,W=v(s+1)+n.originZ;p?(g<p.minX&&(p.minX=g),k>p.maxX&&(p.maxX=k),B<p.minZ&&(p.minZ=B),W>p.maxZ&&(p.maxZ=W)):be.set(w,{minX:g,maxX:k,minZ:B,maxZ:W})}if(b===P&&h[y]<=ve){const w=Math.max(.25,1-Math.max(0,h[y]-2)*.09);Me(We,f(a,s)).add(M.map(([p,g])=>[T(p,g),D[A(p,g)],I(p,g)]),M.map(([p,g])=>[T(p,g)/E,-I(p,g)/E]),[w,w,w,w])}for(const[w,p,g,k]of[[a,s+1,[a,s+1],[a+1,s+1]],[a+1,s,[a+1,s],[a+1,s+1]]]){const B=c(w,p);if(b===P==(B===P))continue;const[W,X,G,se]=b===P?[a,s,w,p]:[w,p,a,s],ce=f(W,X),j=c(G,se)===F?u.waterY[se*t+G]-de:0,U=p!==s,ue=U&&b===P?1:U?.5:.74,[Ae,_e,ke,Ce]=[T(g[0],g[1]),I(g[0],g[1]),T(k[0],k[1]),I(k[0],k[1])],[qe,Ke]=[D[A(g[0],g[1])],D[A(k[0],k[1])]],$e=(U?Ae:_e)/E,Ve=(U?ke:Ce)/E;Me(Ne,ce).add([[Ae,j,_e],[ke,j,Ce],[ke,Ke,Ce],[Ae,qe,_e]],[[$e,j/E],[Ve,j/E],[Ve,Ke/E],[$e,qe/E]],[ue*.62,ue*.62,ue,ue])}}const le=(s,a,y,b,M,_,S,w,p)=>{const g=(s===y?a:s)/E,k=(s===y?b:y)/E;ye.add([[s,S,a],[y,w,b],[y,_,b],[s,M,a]],[[g,S/E],[k,w/E],[k,_/E],[g,M/E]],[p*.62,p*.62,p,p])};for(const s of kt(u)){if(u.kind[s.a]===F||u.kind[s.b]===F)continue;const a=s.z0===s.z1&&s.a0+s.a1>s.b0+s.b1;le(s.x0,s.z0,s.x1,s.z1,Math.max(s.a0,s.b0),Math.max(s.a1,s.b1),Math.min(s.a0,s.b0),Math.min(s.a1,s.b1),a?1:.72)}for(let s=0;s<i;s++)for(let a=0;a<t;a++)if(c(a,s)===V)for(const[y,b,M,_]of[[0,1,[a,s+1],[a+1,s+1]],[0,-1,[a,s],[a+1,s]],[1,0,[a+1,s],[a+1,s+1]],[-1,0,[a,s],[a,s+1]]]){if(c(a+y,s+b)!==P)continue;const S=N(n,m(a)+.5,v(s)+.5,m(M[0]),v(M[1])),w=N(n,m(a)+.5,v(s)+.5,m(_[0]),v(_[1])),p=Math.min(S,D[A(M[0],M[1])]),g=Math.min(w,D[A(_[0],_[1])]);S-p+w-g>.05&&le(T(M[0],M[1]),I(M[0],M[1]),T(_[0],_[1]),I(_[0],_[1]),S,w,p,g,b>0?1:.72)}for(let s=0;s<i;s++)for(let a=0;a<t;a++)for(const[y,b,M,_]of[[a,s+1,[a,s+1],[a+1,s+1]],[a+1,s,[a+1,s],[a+1,s+1]]]){if(y>=t||b>=i)continue;const S=s*t+a,w=b*t+y,p=u.kind[S]===F||u.bridge[S]===1,g=u.kind[w]===F||u.bridge[w]===1,k=[T(M[0],M[1]),I(M[0],M[1]),T(_[0],_[1]),I(_[0],_[1])];if(p&&g){const U=Math.max(u.waterY[S],u.waterY[w]),fe=Math.min(u.waterY[S],u.waterY[w]);U-fe>.2&&le(...k,U-.06,U-.06,fe-de,fe-de,b!==s?1:.7);continue}if(p===g||u.kind[p?w:S]!==V)continue;const[B,W,X]=p?[w,y,b]:[S,a,s],G=p?S:w,se=N(n,m(W)+.5,v(X)+.5,m(M[0]),v(M[1])),ce=N(n,m(W)+.5,v(X)+.5,m(_[0]),v(_[1])),j=Math.min(u.waterY[G]-de,Math.min(se,ce)-.1);le(...k,se,ce,j,j,b!==s&&B===S?.9:.62)}const K=(s,a)=>{const y=new J(r(s.geometry()),a);return d.add(y),y},Ge=r(e.patch(new Y({map:r(ht(Ct(u))),side:ae}),{ground:!0})),Ue=[K(re,Ge)];if(oe.index.length){const s=K(oe,Ge);s.layers.enable(ee),Ue.push(s)}const $=[],Se=(s,a)=>r(e.patch(new Y({map:r(Ft(s,a)),vertexColors:!0,side:ae}),{cutaway:!0}));for(const[s,a]of Ne){const y=K(a,Se(s,"face"));y.layers.enable(ee),$.push(y)}for(const[s,a]of We)$.push(K(a,Se(s,"top")));if(ye.index.length){const s=K(ye,Se(n.wall==="hedge"?"stone_wall":n.wall==="forest"?"mossy_rock":n.wall,"face"));s.layers.enable(ee),$.push(s)}const Ye=[],He=[];if(xe.size){const s=r(new De(fo(u),t,i,Oe));s.magFilter=ge,s.minFilter=ge,s.wrapS=et,s.wrapT=et,s.needsUpdate=!0;const a=[n.originX-t/2,n.originZ-i/2],y=[t,i],b=(o==null?void 0:o.mirrorShare)??0;for(const[M,_]of xe){const S=be.get(M),w=o!=null&&o.renderer&&b>0&&S?r(new Lt(o.renderer,{y:M,bounds:S,spread:.06},b)):null;w&&He.push(w);const p=r(e.waterMaterial(n,{mirror:w,shoreTex:s,floorOrigin:a,floorSize:y})),g=K(_,p);g.renderOrder=1,g.userData.waterY=M,Ye.push(g)}}const Z=[];for(let s=0;s<i;s++)for(let a=0;a<t;a++)u.bridge[s*t+a]&&(c(a,s-1)===F&&Z.push([m(a)+.5,v(s)+.06,!0]),c(a,s+1)===F&&Z.push([m(a)+.5,v(s)+.94,!0]),c(a-1,s)===F&&Z.push([m(a)+.06,v(s)+.5,!1]),c(a+1,s)===F&&Z.push([m(a)+.94,v(s)+.5,!1]));if(Z.length){const s=r(e.patch(new Y({color:9069632}),{})),a=r(e.patch(new Y({color:5913894}),{})),y=[[r(new ne(1,.08,.08)),s,.62],[r(new ne(1,.06,.06)),s,.34],[r(new ne(.12,.72,.12)),a,.36],[r(new ne(1,.2,.12)),a,-.08]],b=new dt;for(const[M,_,S]of y){const w=r(new we(M,_,Z.length));Z.forEach(([p,g,k],B)=>w.setMatrixAt(B,(k?b.identity():b.makeRotationY(Math.PI/2)).setPosition(p,S,g))),w.computeBoundingSphere(),w.layers.enable(ee),d.add(w),$.push(w)}}if((je=n.fences)!=null&&je.length)for(const s of no(n,e,r))d.add(s),$.push(s);const Ze=[];for(let s=0;s<i;s++)for(let a=0;a<t;a++){const y=s*t+a;if(u.kind[y]!==P||h[y]>ve)continue;let b=0;for(;b<16&&c(a,s-1-b)===P;)b++;const M=(D[A(a,s)]+D[A(a+1,s)]+D[A(a,s+1)]+D[A(a+1,s+1)])/4;Ze.push({x:m(a)+.5+n.originX,y:M,z:v(s)+.5+n.originZ,room:b,wall:f(a,s),edge:h[y]})}return d.position.set(n.originX,0,n.originZ),d.updateMatrixWorld(!0),{group:d,walkable:Ue,water:Ye,solid:$,mirrors:He,perches:Ze,dispose:()=>{d.removeFromParent();for(const s of l)s.dispose()}}}const ho={glow:.58,cap:1.12},mo=1500;function Ee(u,e,o){const t=new Uint8Array(u*e*4);for(let n=0;n<e;n++)for(let d=0;d<u;d++){const l=Math.max(0,Math.min(1,o((d+.5)/u,(n+.5)/e)));t.fill(255,(n*u+d)*4,(n*u+d)*4+3),t[(n*u+d)*4+3]=Math.round(Math.round(l*14)/14*255)}const i=new De(t,u,e,Oe);return i.magFilter=Be,i.minFilter=ge,i.needsUpdate=!0,i}const Ie={conifer:{aspect:.648,height:7.2,sway:.14},oak:{aspect:1.041,height:6,sway:.16},birch:{aspect:.706,height:6.4,sway:.18},maple:{aspect:1.013,height:5.8,sway:.16},sapling:{aspect:.619,height:3.2,sway:.14},bush:{aspect:1.392,height:1.5,sway:.05},blossom:{aspect:1.373,height:1.5,sway:.05},boulder:{aspect:1.51,height:1.5},rock_pillar:{aspect:.711,height:2.4},rock_pile:{aspect:1.863,height:1.3},crystal_cyan:{aspect:.688,height:2.4,glow:.95},crystal_violet:{aspect:1.273,height:1.9,glow:.95},stalagmite:{aspect:.812,height:2.6},ruin_column:{aspect:.458,height:3},giant_trunk:{aspect:1.01,height:9.5},giant_tree:{aspect:1.064,height:8.5,sway:.12}},pe={forest:{tall:["conifer","conifer","oak","oak","birch","maple"],low:["bush","bush","blossom","boulder","sapling"],edge:.5,deep:.3},hedge:{tall:["oak","birch","oak","sapling"],low:["blossom","bush"],edge:.1,deep:.2},mossy_rock:{tall:["conifer","birch","oak"],low:["boulder","bush","sapling"],edge:.32,deep:.26},giant_root:{tall:["giant_tree","giant_trunk","conifer"],low:["boulder","bush"],edge:.16,deep:.12},rock_brown:{tall:["rock_pillar","rock_pile"],low:["rock_pile"],edge:.13,deep:.03},rock_blue:{tall:["crystal_cyan","crystal_violet","stalagmite","stalagmite"],low:["stalagmite","crystal_cyan"],edge:.12,deep:.03},cave_blue:{tall:["stalagmite","stalagmite","crystal_cyan"],low:["stalagmite"],edge:.12,deep:.03},ruin_brick:{tall:["ruin_column"],low:["ruin_column"],edge:.07,deep:.02}},mt=u=>`./assets/maps/life-common/${u}.webp`,wo=u=>u.floors.flatMap(e=>e.wallTiles).flatMap(e=>pe[e]?[...pe[e].tall,...pe[e].low]:[]).map(mt);class vo{constructor(e,o,t,i,n,d,l,r){x(this,"light");x(this,"particles");x(this,"floors");x(this,"lit",new WeakSet);x(this,"owned",[]);x(this,"halo",this.own(Ee(32,32,(e,o)=>(1-Math.hypot(e-.5,o-.5)*2)**2)));x(this,"shaft",this.own(Ee(24,48,(e,o)=>Math.sin(Math.PI*e)**1.6*Math.min(1,o*2.2)*(1-o*.35))));x(this,"ring",this.own(Ee(48,48,(e,o)=>{const t=Math.hypot(e-.5,o-.5)*2;return Math.max(0,1-Math.abs(t-.8)*9)+Math.max(0,1-Math.abs(t-.5)*14)*.7+Math.max(0,.35-t*.4)})));x(this,"plane",this.own(new Pe(1,1)));x(this,"standing",this.own(new Pe(1,1).translate(0,.5,0)));x(this,"plantMats",new Map);x(this,"textureLoader",new Rt);x(this,"labels",[]);x(this,"pulsing",[]);x(this,"armed",!1);x(this,"askedAt",0);x(this,"newcomerDirty",!0);x(this,"lastSceneChildren",-1);x(this,"deviceW",1);x(this,"deviceH",1);x(this,"air",new C);x(this,"index",-1);this.scene=e,this.layout=o,this.fieldId=t,this.preset=n,this.renderer=d,this.heightAt=l,this.light=new Kt(n.lamps),this.floors=o.floors.map(()=>{}),this.particles=new to(e,n.particles);for(const c of o.warps)for(const[f,h]of[[c.a,c.labelA],[c.b,c.labelB]]){const m=document.createElement("div");m.className="field-warp-label",m.textContent=h,m.addEventListener("click",()=>r(f.x,f.z)),i.appendChild(m);const v=f.landZ<f.z;this.labels.push({el:m,x:f.x,y:l(f.x,f.z)+(v?.3:2.9),z:f.z+(v?1.5:0),floor:tt(o,f.x,f.z)})}}own(e){return this.owned.push(e),e}get current(){return this.floors[this.index]}get mood(){return this.layout.floors[Math.max(0,this.index)].def.mood}hourOf(e){var o;return(o=this.floors[this.index])!=null&&o.look.openSky?e:Bt}floorAt(e,o){return tt(this.layout,e,o)}enterAt(e,o){var l;const t=this.floorAt(e,o);if(t<0||t===this.index)return;this.index=t,this.armed=!1,this.askedAt=0;const i=(l=this.floors)[t]??(l[t]=this.build(this.layout.floors[t]));this.floors.forEach((r,c)=>{if(r){r.group.visible=c===t;for(const f of r.extras)f.visible=c===t}}),this.light.setFloor(this.layout.floors[t].def,i.look);const{def:n}=this.layout.floors[t],d=Object.entries(i.look.sources??{}).map(([r,c])=>[r,c.map(([f,h])=>({x:f+n.originX,z:h+n.originZ}))]);this.particles.setKinds(n.particles??[],new Map(d)),this.newcomerDirty=!0}markMaterialsDirty(){this.newcomerDirty=!0}resize(e,o){this.deviceW=Math.max(1,Math.round(e)),this.deviceH=Math.max(1,Math.round(o));for(const t of this.floors)if(t)for(const i of t.mirrors)i.resize(this.deviceW,this.deviceH)}drawMirrors(e){if(this.preset.mirror<=0)return;const o=this.current;if(!(o!=null&&o.mirrors.length))return;const t=this.light.shared.uCutaway;for(const i of o.mirrors)i.render(this.scene,e,null,{cutawayUniform:t})}patch(e,o){return this.lit.has(e)?e:(this.lit.add(e),this.light.patch(e,o))}lightNewcomers(){const e=this.scene.children.length;!this.newcomerDirty&&e===this.lastSceneChildren||(this.newcomerDirty=!1,this.lastSceneChildren=e,this.scene.traverse(o=>{const t=o.material;if(t)for(const i of Array.isArray(t)?t:[t])!(i instanceof Y)||this.lit.has(i)||this.patch(i,i.blending===Te?{unlit:!0}:i.map?ho:{})}))}build(e){const o=Pt[`${this.fieldId}/${e.def.id}`]??{},t=uo(e,this.light,{renderer:this.renderer,mirrorShare:this.preset.mirror});for(const l of t.mirrors)l.resize(this.deviceW,this.deviceH);this.scene.add(t.group);const i={...t,look:o,extras:[]},n=l=>(this.scene.add(l),i.extras.push(l),l);this.plant(t,n);const d=(l,r,c,f)=>{const h=this.own(new Y({map:l,color:r,transparent:!0,opacity:c,depthWrite:!1,blending:Te,fog:!1,side:ae}));return this.pulsing.push({mat:h,base:c,phase:this.pulsing.length*1.7,by:f}),h};for(const l of e.def.lights??[]){const r=l.x+e.def.originX,c=l.z+e.def.originZ,f=Math.min(5,l.r*.62),h=n(new J(this.plane,d(this.halo,l.color,.26*Math.min(1.3,l.i??1),"lamp")));h.position.set(r,l.y??this.heightAt(r,c)+1.6,c+.12),h.scale.set(f,f,1),h.renderOrder=4}if(o.beams){const l=[];for(let r=0;l.length<o.beams&&r<o.beams*40;r++){const c=Math.floor(R(r,1,77)*e.cols),f=Math.floor(R(r,2,77)*e.rows);if(e.kind[f*e.cols+c]!==V)continue;const h=e.minX+c+.5,m=e.minZ+f+.5;l.every(([v,A])=>Math.hypot(v-h,A-m)>5)&&l.push([h,m])}l.forEach(([r,c],f)=>{const h=n(new J(this.standing,d(this.shaft,o.beamColor??"#fff0c0",.17,"sun")));h.position.set(r,this.heightAt(r,c),c),h.rotation.z=-.32,h.scale.set(1.6+R(f,3,77)*1.8,9.5,1),h.renderOrder=5})}for(const l of this.layout.warps)for(const r of[l.a,l.b]){if(this.floorAt(r.x,r.z)!==this.layout.floors.indexOf(e))continue;const c=this.heightAt(r.x,r.z),f=n(new J(this.plane,d(this.ring,"#ffd98a",.85)));f.rotation.x=-Math.PI/2,f.position.set(r.x,c+.03,r.z),f.scale.set(2.5,2.5,1),f.renderOrder=3;const h=n(new J(this.standing,d(this.shaft,"#ffe2a0",.42)));h.position.set(r.x,c,r.z),h.scale.set(2,4.2,1),h.renderOrder=5}return i}plantMat(e){const o=this.plantMats.get(e);if(o)return o;const t=this.own(this.textureLoader.load(Et(mt(e))));t.colorSpace=ut,t.magFilter=Be;const{sway:i,glow:n}=Ie[e],d=this.own(this.patch(new Y({map:t,alphaTest:.35,side:ae}),{sway:i,glow:n,cutaway:!0}));return this.plantMats.set(e,d),d}plant(e,o){const t=new Map;for(const i of e.perches){const n=pe[i.wall];if(!n)continue;const[d,l]=[Math.round(i.x*2),Math.round(i.z*2)];if(R(d,l,41)>(i.edge<=2?n.edge:this.preset.particles<.5?n.deep*.6:n.deep))continue;const c=.7+i.room*.44,f=c>2.6?n.tall:n.low,h=f[Math.floor(R(d,l,53)*f.length)],m=Math.min(Ie[h].height,c)*(.8+R(d,l,43)*.35),v=m*Ie[h].aspect*(R(d,l,47)>.5?-1:1),A=new dt().makeScale(v,m,1).setPosition(i.x+(R(d,l,59)-.5)*.7,i.y-.15,i.z+(R(d,l,61)-.5)*.7);t.set(h,[...t.get(h)??[],A])}for(const[i,n]of t){n.sort((l,r)=>r.elements[14]-l.elements[14]);const d=this.own(new we(this.standing,this.plantMat(i),n.length));n.forEach((l,r)=>d.setMatrixAt(r,l)),d.computeBoundingSphere(),d.layers.enable(ee),o(d)}}stepInto(e,o){const t=ot(this.layout,e,o),i=t?Math.hypot(e-t.from.x,o-t.from.z):1/0;return(i>st+.35||this.askedAt&&performance.now()-this.askedAt>mo)&&(this.armed=!0),!t||i>st||!this.armed?null:(this.armed=!1,this.askedAt=performance.now(),t.id)}seesThrough(e,o){return this.light.seesThrough(e,o)}exitOf(e,o,t){var i;return((i=ot(this.layout,o,t,e))==null?void 0:i.to)??null}update(e,o,t){this.lightNewcomers();const i=this.hourOf(t);this.light.update(e,o,i.ambient,{key:i.key,lamps:1-i.night*.4,lantern:i.night*.3,glow:1-i.night*.4});const n=this.mood;this.air.set(n.key).multiplyScalar(.35+n.keyStrength*.65).multiply(i.key),this.particles.update(e,o,this.air);const d={sun:1-i.night,lamp:1+i.night*.8};for(const l of this.pulsing)l.mat.opacity=l.base*(l.by?d[l.by]:1)*(.86+.14*Math.sin(e*1.6+l.phase))}projectOverlay(e,o,t,i){for(const n of this.labels){const l=n.floor===this.index&&Math.hypot(i.x-n.x,i.z-n.z)<It*5?e(n.x,n.y,n.z,o,t):null,r=!!l;if(n.vis!==r&&(n.vis=r,n.el.style.visibility=r?"visible":"hidden"),l){const c=`translate3d(${l.sx.toFixed(1)}px, ${l.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;n.tx!==c&&(n.tx=c,n.el.style.transform=c)}}}dispose(){for(const e of this.floors){e==null||e.dispose();for(const o of(e==null?void 0:e.extras)??[])o.removeFromParent()}this.particles.dispose(),this.light.dispose();for(const e of this.owned)e.dispose();for(const e of this.labels)e.el.remove()}}export{Ot as D,it as F,Kt as a,to as b,vo as c,Ee as g,wo as p};
