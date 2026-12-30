var gt=Object.defineProperty;var wt=(f,e,t)=>e in f?gt(f,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):f[e]=t;var x=(f,e,t)=>wt(f,typeof e!="symbol"?e+"":e,t);import{b6 as vt,b7 as yt,M as W,m as te,h as K,f as k,b8 as xt,V as j,J as ft,ay as bt,K as oe,b9 as Mt,ba as B,av as Oe,aw as Ne,aO as St,G as ge,bb as Le,X as ut,bc as At,j as Te,bd as Qe,ar as De,U as _t,o as Ct,d as ht,N as Be,be as kt,aq as we,bf as E,aC as ee,bg as dt,B as ne,$ as Lt,bh as I,bi as et,bj as F,bk as J,bl as R,bm as zt,bn as Ft,bo as tt,aA as Et,at as mt,q as Rt,au as ze,aK as Pt,bp as ot,aD as It,aE as Tt,bq as st,br as it,bs as Dt}from"./index-Cnmz_1Rv.js";const Ot=.52,Nt=.62,Fe=.4,Bt="field-shadow-flat-v1",Wt=.02;function Xt(f,e,t,o,a,i){const d=t*Ot,r=-t*Nt;return f.set(e,d,0,o,e*i.slopeX,d*i.slopeX+r*i.slopeZ,1,i.y+Wt,0,r,0,a,0,0,0,1)}const Gt={stencilWrite:!0,stencilRef:1,stencilFunc:yt,stencilZPass:vt};class Co{constructor(e,t){x(this,"materials",new Map);x(this,"strength",1);this.scene=e,this.unitPlane=t}material(e){let t=this.materials.get(e);return t||(t=new W({map:e,color:0,transparent:!0,opacity:Fe,alphaTest:Fe*.5,depthWrite:!1,side:te,forceSinglePass:!0,...Gt}),t.customProgramCacheKey=()=>Bt,t.onBeforeCompile=o=>{o.fragmentShader=o.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
	diffuseColor.a = opacity;`)},this.materials.set(e,t),this.fade(t)),t}fade(e){e.opacity=Fe*this.strength,e.alphaTest=e.opacity*.5}setStrength(e){const t=Math.max(.05,e);if(!(Math.abs(t-this.strength)<.004)){this.strength=t;for(const o of this.materials.values())this.fade(o)}}cast(e,t,o,a,i,d){const r=new K(this.unitPlane,this.material(e));return r.matrixAutoUpdate=!1,this.place(r,t,o,a,i,d),this.scene.add(r),r}place(e,t,o,a,i,d){Xt(e.matrix,t,o,a,i,d),e.matrixWorldNeedsUpdate=!0}release(e){var t;(t=this.materials.get(e))==null||t.dispose(),this.materials.delete(e)}dispose(){for(const e of this.materials.values())e.dispose();this.materials.clear()}}const Ut={"solaris_mine/f1":{lantern:.55,lanternColor:"#ffb566"},"solaris_mine/f2":{lantern:.35,lanternColor:"#9fd8ff",caustics:.5,causticColor:"#4fe3ff"},"solaris_mine/f3":{lantern:.4,lanternColor:"#ffe0a0",beams:14,beamColor:"#ffd27a"},"solaris_lumber/f1":{openSky:!0,lantern:0,canopy:.85,beams:26,beamColor:"#ffe9a8",sources:{sawdust:[[-5,-20]]}},"solaris_lumber/f2":{lantern:.35,lanternColor:"#b4ffe6",canopy:.5,beams:8,beamColor:"#7ff5d0"},"solaris_fishing/f1":{openSky:!0,lantern:0,clouds:.35,caustics:.16,causticColor:"#fff4c8",beams:8,beamColor:"#fff2c4",sources:{spray:[[3.5,-13.5],[14.5,-13.5]]}},"solaris_fishing/f2":{lantern:.3,lanternColor:"#bcd8ff",caustics:.75,causticColor:"#5fb4ff",beams:9,beamColor:"#cfe4ff"},"solaris_farm/f1":{openSky:!0,lantern:0,clouds:.45},"solaris_farm/f2":{lantern:.45,lanternColor:"#ffc987",beams:5,beamColor:"#ffdf9a"},"solaris_ranch/f1":{openSky:!0,lantern:0,clouds:.6,beams:7,beamColor:"#fff4cf",sources:{mist:[[-35,-20],[-34.5,4],[-35,22]]}}},O=f=>new k(f),Ht={ambient:O("#dfb8b4"),key:O("#ffae74"),sky:O("#d9805a"),fog:O("#f0a878"),cover:.8},Yt={ambient:O("#c9bfda"),key:O("#ffc3a6"),sky:O("#e0a3a8"),fog:O("#edc4bd"),cover:.75},ae={ambient:O("#6879b2"),key:O("#4a5e96"),sky:O("#121a38"),fog:O("#1d2748"),cover:1};class Zt{constructor(){x(this,"ambient",new k(1,1,1));x(this,"key",new k(1,1,1));x(this,"skyOver",new k);x(this,"haze",{color:new k,cover:0});x(this,"warm",0);x(this,"night",0);x(this,"shadow",1)}set(e){const{warm:t,night:o,morning:a}=xt(e),i=a?Yt:Ht;this.warm=t,this.night=o,this.ambient.setRGB(1,1,1).lerp(i.ambient,t).lerp(ae.ambient,o),this.key.setRGB(1,1,1).lerp(i.key,t).lerp(ae.key,o),this.skyOver.copy(i.sky).lerp(ae.sky,o),this.haze.color.copy(i.fog).lerp(ae.fog,o),this.haze.cover=t*i.cover+(ae.cover-t*i.cover)*o,this.shadow=1-.2*t-.35*o}paint(e,t){e.lerp(this.skyOver,this.haze.cover),t.lerp(this.haze.color,this.haze.cover)}}const qt=new Zt,Kt=14,Ee=1e3,jt={canopy:0,clouds:0,caustics:0,causticColor:"#6fd0ff",lantern:.5,lanternColor:"#ffd9a0"},$t=`
varying vec3 vFieldPos;
uniform float uTime;
#ifdef FIELD_SWAY
uniform float uSway;
#endif
#ifdef FIELD_RIM
varying vec2 vRimSize;
#endif
`,Vt=`
vec4 fieldPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
fieldPos = instanceMatrix * fieldPos;
#endif
fieldPos = modelMatrix * fieldPos;
vFieldPos = fieldPos.xyz;
#ifdef FIELD_RIM
vRimSize = vec2(modelMatrix[0][0], modelMatrix[1][1]);
#endif
`,Jt=`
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
`,at=`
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
`,Qt=`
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
`;function eo(){const e=new Uint8Array(65536);for(let o=0;o<3;o++){let a=1234+o*777;const i=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296),d=new Float32Array(16384);let r=0;for(const[l,c]of[[8,.5],[16,.3],[32,.2]]){const u=Array.from({length:l*l},i);r+=c;for(let h=0;h<128;h++)for(let m=0;m<128;m++){const v=m/128*l,A=h/128*l,L=Math.floor(v),z=Math.floor(A),Y=(v-L)**2*(3-2*(v-L)),T=(A-z)**2*(3-2*(A-z)),P=(re,se)=>u[se%l*l+re%l],D=(P(L,z)*(1-Y)+P(L+1,z)*Y)*(1-T)+(P(L,z+1)*(1-Y)+P(L+1,z+1)*Y)*T;d[h*128+m]+=D*c}}for(let l=0;l<d.length;l++)e[l*4+o]=Math.round(d[l]/r*255)}for(let o=3;o<e.length;o+=4)e[o]=255;const t=new Oe(e,128,128,Ne);return t.wrapS=t.wrapT=St,t.magFilter=t.minFilter=ge,t.needsUpdate=!0,t}const to=(f,e)=>({uTime:{value:0},uAmbient:{value:new k(1,1,1)},uKey:{value:new k(0,0,0)},uLampPos:{value:Array.from({length:f},()=>new Le(0,-99,0,.01))},uLampColor:{value:Array.from({length:f},()=>new k(0,0,0))},uLampsLit:{value:0},uPlayer:{value:new j},uAir:{value:new Le(0,0,0,0)},uCausticColor:{value:new k},uLanternColor:{value:new k},uNoise:{value:e},uCutaway:{value:1},uRoom:{value:new Le(-1e4,-1e4,1e4,1e4)},uShift:{value:new oe},uRimWay:{value:new oe(0,.03)},uRimColor:{value:new k(0,0,0)},uShine:{value:0},uHaze:{value:new k(0,0,0)},uHazeCover:{value:0},uGlowPower:{value:1}}),oo=new j,so=new j;class io{constructor(e=Kt){x(this,"lampCount");x(this,"noise",eo());x(this,"uniforms");x(this,"lamps",[]);x(this,"nearLamps",[]);x(this,"lastSortX",1/0);x(this,"lastSortZ",1/0);x(this,"lampsX",0);x(this,"keyBase",new k);x(this,"lanternBase",0);x(this,"ambientBase",new k);this.lampCount=e,this.uniforms=to(e,this.noise)}seesThrough(e,t){const o=this.uniforms.uPlayer.value;if(!this.uniforms.uCutaway.value||e.z<=o.z+.25)return!1;const a=oo.set(o.x,o.y+1.1,o.z).sub(t),i=so.copy(e).sub(t),d=i.dot(a)/a.dot(a);return d>0&&d<.97&&i.addScaledVector(a,-d).length()<1.55}patch(e,t={}){const o={MAX_LAMPS:String(this.lampCount)};t.cutaway&&(o.FIELD_CUTAWAY=""),t.sway&&(o.FIELD_SWAY=""),t.unlit&&(o.FIELD_UNLIT=""),t.glow&&(o.FIELD_GLOW=""),t.cap&&(o.FIELD_CAP=""),t.rim&&(o.FIELD_RIM=""),t.plain&&(o.FIELD_PLAIN=""),t.far&&(o.FIELD_FAR=""),t.windows&&(o.FIELD_WINDOWS=""),e.defines={...e.defines,...o};const a={uSway:{value:t.sway??0},uGlow:{value:t.glow??0},uCap:{value:t.cap??0}};return e.onBeforeCompile=i=>{Object.assign(i.uniforms,this.uniforms,a),i.vertexShader=$t+i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
${Jt}`).replace("#include <project_vertex>",`#include <project_vertex>
${Vt}`),i.fragmentShader=at+i.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
${Qt}`)},e.customProgramCacheKey=()=>`field:${Object.keys(o).join(",")}`,e}waterMaterial(e,t={}){const o=/cave|rock_blue|ruin|cellar/.test(e.wall),a={MAX_LAMPS:String(this.lampCount)};return t.mirror&&(a.WATER_MIRROR="1"),t.shoreTex&&(a.WATER_SHORE="1"),new ft({defines:a,uniforms:{...Mt.fog,...this.uniforms,...t.mirror?t.mirror.uniforms:{},uDeep:{value:new k(o?"#0d3350":"#1f6d8c")},uShallow:{value:new k(o?"#2f8fb0":"#5fc0c8")},uReflectTint:{value:new k(o?"#c2ebff":"#d6f7ff")},uShore:{value:t.shoreTex??null},uFloorOrigin:{value:new oe(...t.floorOrigin??[0,0])},uFloorSize:{value:new oe(...t.floorSize??[1,1])}},fog:!0,transparent:!0,side:te,vertexShader:`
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
        ${bt}
        #endif
        ${at}
        #include <fog_pars_fragment>
        void main() {
          vec2 q = vFieldPos.xz + uShift;
          float a = texture2D(uNoise, q * 0.07 + uTime * vec2(0.012, 0.02)).r;
          float b = texture2D(uNoise, q * vec2(0.13, 0.2) - uTime * vec2(0.018, 0.011)).g;
          float wave = a * 0.6 + b * 0.4;
          vec3 lit = fieldLight(vFieldPos);
          vec3 col = mix(uDeep, uShallow, smoothstep(0.24, 0.78, wave)) * (lit * 0.9 + 0.12);

          #ifdef WATER_MIRROR
          vec3 eye = cameraPosition - vFieldPos;
          float away = max(1.0, length(eye));
          float strip = texture2D(uNoise, q * vec2(0.03, 0.31) + uTime * vec2(0.01, 0.034)).b - 0.5;
          vec3 seen = mirrored(vScreen, vec2(strip * 0.42 + (b - 0.5) * 0.14, (a - 0.5) * 0.3 + strip * 0.3) / away);
          float flat2 = 1.0 - clamp(eye.y / away, 0.0, 1.0);
          col = mix(col, seen * uReflectTint, mix(0.32, 0.92, flat2 * flat2) * (0.82 + 0.36 * wave));
          #endif

          // Two soft, slowly drifting ripple lines instead of a hard on/off crest.
          float c2 = texture2D(uNoise, q * vec2(0.19, 0.15) + uTime * vec2(0.009, -0.016)).b;
          // GLSL ES leaves smoothstep undefined for edge0 >= edge1, so falling edges are written as 1 - smoothstep.
          float crest = (1.0 - smoothstep(0.0, 0.048, abs(a - b))) * smoothstep(0.40, 0.66, wave)
                      + 0.45 * (1.0 - smoothstep(0.0, 0.04, abs(c2 - a))) * smoothstep(0.46, 0.72, wave);
          col += crest * (lit * 0.38 + 0.07);

          #ifdef WATER_SHORE
          vec2 shoreUv = clamp((vFieldPos.xz - uFloorOrigin) / uFloorSize, 0.001, 0.999);
          float off = texture2D(uShore, shoreUv).r * 6.0;
          float rag = texture2D(uNoise, q * vec2(0.23, 0.17) + uTime * 0.008).g;
          float run = fract(uTime * 0.16 + texture2D(uNoise, q * vec2(0.02, 0.0)).r * 3.0);
          float line = (1.0 - smoothstep(0.02, 0.11, abs(off - (1.0 - run) * 2.8 - (rag - 0.5) * 0.7)))
                     * smoothstep(0.0, 0.3, run) * (1.0 - smoothstep(0.75, 1.0, run));
          float edge = 0.12 + rag * 0.34;
          float foam = max(1.0 - smoothstep(edge - 0.04, edge + 0.1, off), line * smoothstep(0.34, 0.5, rag));
          col = mix(col, vec3(0.93, 0.99, 1.0) * (lit * 0.85 + 0.12), foam * 0.68);
          #endif

          gl_FragColor = vec4(col, 0.92);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`})}setShift(e,t=0){this.uniforms.uShift.value.set((e%Ee+Ee)%Ee,t)}setMood(e,t={}){const o={...jt,...t};this.ambientBase.set(e.ambient),this.keyBase.set(e.key).multiplyScalar(e.keyStrength),this.uniforms.uAir.value.set(o.canopy,o.clouds,o.caustics,o.lantern),this.lanternBase=o.lantern,this.uniforms.uCausticColor.value.set(o.causticColor),this.uniforms.uLanternColor.value.set(o.lanternColor)}setRim(e,t,o){this.uniforms.uRimWay.value.set(e,t).setLength(o)}setLamps(e){this.lamps=e.map(t=>({def:t,x:t.x,y:t.y,z:t.z,color:new k(t.color),phase:t.x*.37*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}moveLamps(e){this.lampsX=e}get shared(){return this.uniforms}setFloor(e,t={}){this.setMood(e.mood,t),this.uniforms.uRoom.value.set(e.originX-e.w/2-3,e.originZ-e.d/2-3,e.originX+e.w/2+3,e.originZ+e.d/2+3),this.lamps=(e.lights??[]).map((o,a)=>({def:o,x:o.x+e.originX,y:o.y??B(e,o.x,o.z,o.x,o.z)+1.6,z:o.z+e.originZ,color:new k(o.color),phase:a*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}update(e,t,o,a={}){var l;const i=this.uniforms,d=a.lamps??1;if(i.uTime.value=e,i.uPlayer.value.set(t.x,t.y,t.z),i.uAmbient.value.copy(this.ambientBase).multiply(o),i.uKey.value.copy(this.keyBase).multiply(a.key??o),i.uAir.value.w=this.lanternBase+(a.lantern??0),i.uShine.value=a.shine??0,i.uHazeCover.value=((l=a.haze)==null?void 0:l.cover)??0,a.haze&&i.uHaze.value.copy(a.haze.color),i.uGlowPower.value=a.glow??1,d<.005){i.uLampsLit.value=0;return}let r;if(this.lamps.length<=this.lampCount)r=this.lamps;else{const c=t.x-this.lampsX;if(Math.hypot(c-this.lastSortX,t.z-this.lastSortZ)>.5){this.lastSortX=c,this.lastSortZ=t.z;const u=h=>Math.hypot(h.x-c,(h.z-t.z+4)*.9)-h.def.r*.5;this.nearLamps=[...this.lamps].sort((h,m)=>u(h)-u(m)).slice(0,this.lampCount)}r=this.nearLamps}i.uLampsLit.value=r.length;for(let c=0;c<r.length;c++){const u=r[c],h=u.def.flicker?.88+.08*Math.sin(e*9+u.phase)+.06*Math.sin(e*23.7+u.phase*3):.95+.05*Math.sin(e*1.4+u.phase);i.uLampPos.value[c].set(u.x+this.lampsX,u.y,u.z,u.def.r),i.uLampColor.value[c].copy(u.color).multiplyScalar((u.def.i??1)*h*1.25*d)}}dispose(){this.noise.dispose()}}const nt=new j(30,8,26),ao=new j(8,4,5),Q=12,no={leaf:[["......3.","...2333.","..22331.",".223312.",".23312..",".1312...","11......"],["........","..2233..",".223333.","12222222",".111111.","........"],[".3......",".3332...",".13322..",".213322.","..21332.","...2131.","......11"],["...3....","..233...","..233...","..123...","..123...","...1...."]],petal:[["..33..",".3443.",".3443.","..32.."],["......",".3443.","..32.."],[".33...","3443..",".3432.","..22.."],["..3...","..43..","..42..","..2..."]],butterfly:[["33...33","3431343",".34143.","..313..",".32123.",".2...2."],[".3...3.",".43134.","..414..","..313..","..212.."],["..3.3..","..414..","..414..","..313..","...1..."],[".3...3.",".43134.","..414..","..313..","..212.."]],dragonfly:[[".44..44.","..4334..","11223331","..4334.."],["........",".443344.","11223331","...33..."],["........","...44...","11223331","..4..4.."],["........",".443344.","11223331","...33..."]],mote:[[".2.","242",".2."],["232","343","232"],[".2.","242",".2."],["...",".3.","..."]],dust:[["3"],["3"],["2"],["2"]],ember:[["33","42"],["34","23"],["3.",".2"],["4"]],sparkle:[["..3..","..4..","34443","..4..","..3.."],[".....","..3..",".343.","..3.."],[".....",".....","..4.."],[".....","..3..",".343.","..3.."]],drop:[["3","3","4","4"],["2","3","4","4"],["3","3","4","4"],["2","3","3","4"]],streak:[["4","4","3","3","3","2","2","2","2","1","1"],["4","3","3","2","2","2","1"],["4","4","3","3","3","2","2","2","1"],["4","3","3","2","2"]],chaff:[["..33","33.."],["3333"],["33..","..33"],[".3",".3","3."]],seed:[[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["..4.4.4",".4444..","4.443.4","..2....",".1....."],[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["4.4.4..","..4444.","4.344.4","....2..",".....1."]],puff:[["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."]]},rt={leaf_green:{sprite:"leaf",count:46,drift:[.55,-.75,.2],swing:[.7,1.5],px:.032,fps:5,colors:["#7fb84f","#9ccc5e","#5e9a43","#c3d667"]},leaf_autumn:{sprite:"leaf",count:40,drift:[.6,-.7,.22],swing:[.8,1.3],px:.033,fps:5,colors:["#e0892f","#c9552a","#edb53f","#a63d2a"]},petal:{sprite:"petal",count:48,drift:[.8,-.5,.15],swing:[.6,1.7],px:.04,fps:6,colors:["#ffc4d8","#ffe1ea","#ffffff","#ffb0c9"]},butterfly:{sprite:"butterfly",count:9,drift:[.35,0,.1],swing:[1.3,.9],px:.045,fps:9,colors:["#ffd25e","#ff9ec4","#a9c8ff","#ffffff"],y:[.6,2.4]},dragonfly:{sprite:"dragonfly",count:8,drift:[.9,0,.12],swing:[1,.7],px:.05,fps:16,colors:["#58d3c7","#e05b4f","#6ea8ff"],y:[.5,1.9]},firefly:{sprite:"mote",count:44,drift:[.12,.04,.05],swing:[1,.8],px:.045,fps:4,colors:["#d8ff7a","#a8ffb0","#fff08a"],glow:!0,blink:1.1,y:[.4,3.6]},crystal_mote:{sprite:"sparkle",count:50,drift:[.03,.16,0],swing:[.3,.6],px:.036,fps:4,colors:["#8ff2ff","#d6a8ff","#ffffff"],glow:!0,blink:.8},ember:{sprite:"ember",count:46,drift:[.12,.8,0],swing:[.35,2.2],px:.036,fps:8,colors:["#ff9a3d","#ffd070","#ff6a2a"],glow:!0,blink:1.6},dust:{sprite:"dust",count:90,drift:[.1,-.03,.04],swing:[.3,.5],px:.032,fps:1,colors:["#ffe9c0","#e6d3b0"],glow:!0,blink:.5,alpha:.5},pollen:{sprite:"dust",count:90,drift:[.25,.05,.06],swing:[.5,.8],px:.04,fps:1,colors:["#fff3a8","#ffffff","#f4ffb0"],glow:!0,blink:.6,alpha:.75},dandelion:{sprite:"seed",count:24,drift:[1.15,.06,.12],swing:[.7,1.1],px:.034,fps:3,colors:["#ffffff","#fffbe6","#eef6ff"],y:[.5,3.4]},sawdust:{sprite:"chaff",count:26,drift:[.4,-.35,.1],swing:[.4,2],px:.03,fps:7,colors:["#e2bd83","#f0d5a5"]},chaff:{sprite:"chaff",count:40,drift:[1.1,-.15,.1],swing:[.4,1.9],px:.036,fps:7,colors:["#f2d77e","#ffe9ac","#dfb552"]},drip:{sprite:"drop",count:26,drift:[0,-6.5,0],swing:[0,0],px:.032,fps:1,colors:["#9fd8f0","#c9f0ff"],alpha:.75},rain:{sprite:"streak",count:260,drift:[-1.6,-13,0],swing:[0,0],px:.036,fps:1,colors:["#b9cbe2","#dbe7f5","#94a9c6"],alpha:.5},spray:{sprite:"dust",count:60,drift:[.15,.5,.2],swing:[.5,1.8],px:.036,fps:1,colors:["#ffffff","#d6f4ff"],blink:1.4,alpha:.8,y:[0,2.2]},mist:{sprite:"puff",count:20,drift:[.35,0,0],swing:[.8,.25],px:.42,fps:1,colors:["#dcefff","#ffffff"],alpha:.1,blink:.2,y:[.2,1.3]}};function ro(f){const e=document.createElement("canvas");e.width=Q*4,e.height=Q;const t=e.getContext("2d"),o={1:"#6a6a6a",2:"#b4b4b4",3:"#e2e2e2",4:"#ffffff"};no[f].forEach((i,d)=>{const r=Math.max(...i.map(u=>u.length)),l=d*Q+Math.floor((Q-r)/2),c=Math.floor((Q-i.length)/2);i.forEach((u,h)=>[...u].forEach((m,v)=>{o[m]&&(t.fillStyle=o[m],t.fillRect(l+v,c+h,1,1))}))});const a=new Ct(e);return a.colorSpace=ht,a.magFilter=a.minFilter=Be,a.generateMipmaps=!1,a}const lo=`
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
}`,co=`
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
}`;class fo{constructor(e,t=1){x(this,"group",new ut);x(this,"emitters",[]);x(this,"owned",[]);this.density=t,e.add(this.group)}setKinds(e,t=new Map){this.clear(),e.forEach((o,a)=>{const i=rt[o];if(!i)return;const d=Math.max(1,Math.round(i.count*this.density)),r=new At,l=new Te(1,1);r.index=l.index,r.setAttribute("position",l.getAttribute("position")),r.setAttribute("uv",l.getAttribute("uv"));const c=new Float32Array(d*4),u=new Float32Array(d*3),h=new k;for(let L=0;L<d;L++){for(let z=0;z<4;z++)c[L*4+z]=Math.random();h.set(i.colors[(L+a)%i.colors.length]).toArray(u,L*3)}r.setAttribute("aSeed",new Qe(c,4)),r.setAttribute("aColor",new Qe(u,3)),r.instanceCount=d;const m=ro(i.sprite),v=new ft({uniforms:{uTime:{value:0},uPassed:{value:0},uCenter:{value:new j},uBox:{value:t.has(o)?ao:nt},uDrift:{value:new j(...i.drift)},uSwing:{value:new oe(...i.swing)},uBand:{value:new oe(...i.y??[0,0])},uSize:{value:i.px*Q},uFps:{value:i.fps},uBlink:{value:i.blink??0},uMap:{value:m},uLight:{value:new k(1,1,1)},uAlpha:{value:i.alpha??1}},vertexShader:lo,fragmentShader:co,transparent:!0,depthWrite:!1,blending:i.glow?De:_t}),A=new K(r,v);A.frustumCulled=!1,A.renderOrder=6,this.group.add(A),this.emitters.push({key:o,mesh:A,mat:v,glow:i.glow??!1,sources:t.get(o)}),this.owned.push(r,l,v,m)})}setStrength(e,t){for(const o of this.emitters)o.key===e&&(o.mat.uniforms.uAlpha.value=(rt[e].alpha??1)*t,o.mesh.visible=t>.02)}update(e,t,o,a=0){var i;for(const d of this.emitters){d.mat.uniforms.uTime.value=e,d.mat.uniforms.uPassed.value=a%nt.x;const r=(i=d.sources)==null?void 0:i.reduce((l,c)=>Math.hypot(c.x-t.x,c.z-t.z)<Math.hypot(l.x-t.x,l.z-t.z)?c:l);r?d.mat.uniforms.uCenter.value.set(r.x,0,r.z):d.mat.uniforms.uCenter.value.set(t.x,t.y,t.z),d.glow||d.mat.uniforms.uLight.value.copy(o)}}clear(){this.group.clear();for(const e of this.owned)e.dispose();this.owned=[],this.emitters=[]}dispose(){this.clear(),this.group.removeFromParent()}}const uo=2.1,he={w:.24,h:1.12},Re=[.42,.82],ho=[.66,.66,1.18,.5,.96,.6];function lt(f,e,t){const o=new ne(f,e,t),a=new Float32Array(72);return ho.forEach((i,d)=>a.fill(i,d*12,d*12+12)),o.setAttribute("color",new Lt(a,3)),o}function mo(){const f=document.createElement("canvas");f.width=32,f.height=8;const e=f.getContext("2d"),t=["#c08a52","#b17b45","#a56f3c","#cb9a62"];for(let o=0;o<8;o++)for(let a=0;a<32;a++){const i=E(Math.floor((a+o*5)/5),o,91);e.fillStyle=o===7?"#7c4f2a":o===0?"#d8ab74":i>.92?"#8a5a31":t[Math.floor(i*t.length)],e.fillRect(a,o,1,1)}return dt(f)}function po(f,e,t){const o=new Map,a=[];for(const h of f.fences??[]){const m=Math.hypot(h.x1-h.x0,h.z1-h.z0),v=Math.max(1,Math.ceil(m/uo));for(let A=0;A<=v;A++){const[L,z]=[h.x0+(h.x1-h.x0)*A/v,h.z0+(h.z1-h.z0)*A/v];o.set(`${L.toFixed(2)},${z.toFixed(2)}`,[L,z]),A<v&&a.push({x:L+(h.x1-h.x0)/v/2,z:z+(h.z1-h.z0)/v/2,length:m/v,alongX:h.z0===h.z1})}}const i=t(mo()),d=t(e.patch(new W({map:i,vertexColors:!0}),{})),r=(h,m)=>B(f,h,m,h,m),l=new kt,c=t(new we(t(lt(he.w,he.h,he.w)),d,o.size));[...o.values()].forEach(([h,m],v)=>{const A=.94+E(Math.round(h*4),Math.round(m*4),17)*.14;l.position.set(h,r(h,m)+he.h*A/2-.04,m),l.rotation.set(0,0,(E(Math.round(h*4),Math.round(m*4),19)-.5)*.06),l.scale.set(1,A,1),l.updateMatrix(),c.setMatrixAt(v,l.matrix)});const u=t(new we(t(lt(1,.13,.08)),d,a.length*Re.length));a.forEach((h,m)=>Re.forEach((v,A)=>{l.position.set(h.x,r(h.x,h.z)+v,h.z),l.rotation.set(0,h.alongX?0:Math.PI/2,(E(m,A,23)-.5)*.05),l.scale.set(h.length+.06,1,1),l.updateMatrix(),u.setMatrixAt(m*Re.length+A,l.matrix)}));for(const h of[c,u])h.computeBoundingSphere(),h.layers.enable(ee);return[c,u]}const de=.45,go=.03,ve=13,wo=.45,vo=.42;class me{constructor(){x(this,"pos",[]);x(this,"uv",[]);x(this,"shade",[]);x(this,"index",[])}add(e,t,o){const a=this.pos.length/3;for(let i=0;i<4;i++)this.pos.push(...e[i]),this.uv.push(...t[i]),this.shade.push(o[i],o[i],o[i]);this.index.push(a,a+1,a+2,a,a+2,a+3)}geometry(){const e=new Rt;return e.setAttribute("position",new ze(this.pos,3)),e.setAttribute("uv",new ze(this.uv,2)),e.setAttribute("color",new ze(this.shade,3)),e.setIndex(this.index),e}}function yo(f){const e=new Uint8Array(f.kind.length).fill(ve+1);let t=[];f.kind.forEach((o,a)=>{o!==I&&(e[a]=0,t.push(a))});for(let o=1;o<=ve&&t.length;o++){const a=[];for(const i of t){const d=i%f.cols,r=Math.floor(i/f.cols);for(const[l,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=d+l,h=r+c;if(u<0||h<0||u>=f.cols||h>=f.rows)continue;const m=h*f.cols+u;e[m]<=o||(e[m]=o,a.push(m))}}t=a}return e}const ct=6;function xo(f){const{cols:e,rows:t}=f,o=e*t,a=new Float32Array(o).fill(ct);for(let r=0;r<t;r++)for(let l=0;l<e;l++){const c=r*e+l;if(f.kind[c]!==F&&!f.bridge[c]){a[c]=0;continue}if(f.kind[c]===F){const u=f.waterY[c];(l>0&&f.kind[c-1]===F&&Math.abs(f.waterY[c-1]-u)>.2||l+1<e&&f.kind[c+1]===F&&Math.abs(f.waterY[c+1]-u)>.2||r>0&&f.kind[c-e]===F&&Math.abs(f.waterY[c-e]-u)>.2||r+1<t&&f.kind[c+e]===F&&Math.abs(f.waterY[c+e]-u)>.2)&&(a[c]=0)}}const i=Math.SQRT2;for(let r=0;r<t;r++)for(let l=0;l<e;l++){const c=r*e+l;let u=a[c];l>0&&(u=Math.min(u,a[c-1]+1)),r>0&&(u=Math.min(u,a[c-e]+1)),l>0&&r>0&&(u=Math.min(u,a[c-e-1]+i)),l+1<e&&r>0&&(u=Math.min(u,a[c-e+1]+i)),a[c]=u}for(let r=t-1;r>=0;r--)for(let l=e-1;l>=0;l--){const c=r*e+l;let u=a[c];l+1<e&&(u=Math.min(u,a[c+1]+1)),r+1<t&&(u=Math.min(u,a[c+e]+1)),l+1<e&&r+1<t&&(u=Math.min(u,a[c+e+1]+i)),l>0&&r+1<t&&(u=Math.min(u,a[c+e-1]+i)),a[c]=u}const d=new Uint8Array(new ArrayBuffer(o*4));for(let r=0;r<o;r++){const l=Math.round(Math.min(1,a[r]/ct)*255);d[r*4]=l,d[r*4+1]=l,d[r*4+2]=l,d[r*4+3]=255}return d}function bo(f,e,t){var Ke;const{cols:o,rows:a,def:i}=f,d=new ut,r=[],l=s=>(r.push(s),s),c=(s,n)=>s<0||n<0||s>=o||n>=a?I:f.kind[n*o+s],u=(s,n)=>f.wallTiles[f.wall[Math.max(0,Math.min(a-1,n))*o+Math.max(0,Math.min(o-1,s))]],h=yo(f),m=s=>s-o/2,v=s=>s-a/2,A=(s,n)=>n*(o+1)+s,L=(o+1)*(a+1),z=new Float32Array(L),Y=new Float32Array(L);for(let s=1;s<a;s++)for(let n=1;n<o;n++){const y=[[n-1,s-1],[n,s-1],[n-1,s],[n,s]],b=y.map(([g,C])=>c(g,C));if(b.every(g=>g===b[0])||y.some(([g,C])=>c(g,C)===I&&et(u(g,C)).crisp)||y.some(([g,C])=>f.bridge[C*o+g]||B(i,m(g)+.5,v(C)+.5,m(n),v(s))!==0))continue;let M=0,_=0,S=0;const w=(g,C,N)=>{g&&(M+=C,_+=N,S++)};w(b[0]!==b[1],0,-1),w(b[2]!==b[3],0,1),w(b[0]!==b[2],-1,0),w(b[1]!==b[3],1,0);const p=A(n,s);z[p]=(S?M/S:0)*.55+(E(n,s,3)-.5)*.3,Y[p]=(S?_/S:0)*.55+(E(n,s,5)-.5)*.3}const T=(s,n)=>m(s)+z[A(s,n)],P=(s,n)=>v(n)+Y[A(s,n)],D=new Float32Array(L);for(let s=0;s<=o;s++){let n=99;for(let y=0;y<=a;y++){y>0&&(n=c(s-1,y-1)!==I||c(s,y-1)!==I?0:n+1);const b=[[s-1,y-1],[s,y-1],[s-1,y],[s,y]].filter(([S,w])=>c(S,w)===I).map(([S,w])=>et(u(S,w)));if(!b.length)continue;const M=Math.min(...b.map(S=>S.height)),_=b.some(S=>S.crisp)?0:(E(s,y,11)-.5)*Math.min(1.1,M*.35);D[A(s,y)]=Math.max(.3,Math.min(M+_,wo+n*vo+(E(s,y,13)-.5)*.12))}}const re=new me,se=new me,ye=new me,We=new Map,Xe=new Map,xe=new Map,be=new Map,Me=(s,n)=>s.get(n)??s.set(n,new me).get(n),Ge=(s,n)=>[(s+o/2)/o,1-(n+a/2)/a];for(let s=0;s<a;s++)for(let n=0;n<o;n++){const y=s*o+n,b=f.kind[y],M=[[n,s],[n,s+1],[n+1,s+1],[n+1,s]],_=b===F||f.bridge[y]===1;if(!_&&(b===J||h[y]<=3)){const w=(p,g)=>b===J?B(i,m(n)+.5,v(s)+.5,p,g):0;re.add(M.map(([p,g])=>[T(p,g),w(m(p),v(g)),P(p,g)]),M.map(([p,g])=>Ge(T(p,g),P(p,g))),[1,1,1,1])}f.bridge[y]&&se.add(M.map(([w,p])=>[m(w),go,v(p)]),M.map(([w,p])=>Ge(m(w),v(p))),[1,1,1,1]);let S=_?f.waterY[y]:NaN;if(!_){for(const[w,p]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])if(c(n+w,s+p)===F){const g=f.waterY[(s+p)*o+n+w],C=b===J?B(i,m(n)+.5,v(s)+.5,m(n)+.5,v(s)+.5):0;g<C-.05&&(S=Number.isNaN(S)?g:Math.min(S,g))}}if(!Number.isNaN(S)){const w=S;Me(xe,w).add(M.map(([G,U])=>[m(G),w,v(U)]),M.map(([G,U])=>[m(G)/R,-v(U)/R]),[1,1,1,1]);const p=be.get(w),g=m(n)+i.originX,C=m(n+1)+i.originX,N=v(s)+i.originZ,X=v(s+1)+i.originZ;p?(g<p.minX&&(p.minX=g),C>p.maxX&&(p.maxX=C),N<p.minZ&&(p.minZ=N),X>p.maxZ&&(p.maxZ=X)):be.set(w,{minX:g,maxX:C,minZ:N,maxZ:X})}if(b===I&&h[y]<=ve){const w=Math.max(.25,1-Math.max(0,h[y]-2)*.09);Me(Xe,u(n,s)).add(M.map(([p,g])=>[T(p,g),D[A(p,g)],P(p,g)]),M.map(([p,g])=>[T(p,g)/R,-P(p,g)/R]),[w,w,w,w])}for(const[w,p,g,C]of[[n,s+1,[n,s+1],[n+1,s+1]],[n+1,s,[n+1,s],[n+1,s+1]]]){const N=c(w,p);if(b===I==(N===I))continue;const[X,G,U,ie]=b===I?[n,s,w,p]:[w,p,n,s],ce=u(X,G),q=c(U,ie)===F?f.waterY[ie*o+U]-de:0,H=p!==s,ue=H&&b===I?1:H?.5:.74,[Ae,_e,Ce,ke]=[T(g[0],g[1]),P(g[0],g[1]),T(C[0],C[1]),P(C[0],C[1])],[je,$e]=[D[A(g[0],g[1])],D[A(C[0],C[1])]],Ve=(H?Ae:_e)/R,Je=(H?Ce:ke)/R;Me(We,ce).add([[Ae,q,_e],[Ce,q,ke],[Ce,$e,ke],[Ae,je,_e]],[[Ve,q/R],[Je,q/R],[Je,$e/R],[Ve,je/R]],[ue*.62,ue*.62,ue,ue])}}const le=(s,n,y,b,M,_,S,w,p)=>{const g=(s===y?n:s)/R,C=(s===y?b:y)/R;ye.add([[s,S,n],[y,w,b],[y,_,b],[s,M,n]],[[g,S/R],[C,w/R],[C,_/R],[g,M/R]],[p*.62,p*.62,p,p])};for(const s of zt(f)){if(f.kind[s.a]===F||f.kind[s.b]===F)continue;const n=s.z0===s.z1&&s.a0+s.a1>s.b0+s.b1;le(s.x0,s.z0,s.x1,s.z1,Math.max(s.a0,s.b0),Math.max(s.a1,s.b1),Math.min(s.a0,s.b0),Math.min(s.a1,s.b1),n?1:.72)}for(let s=0;s<a;s++)for(let n=0;n<o;n++)if(c(n,s)===J)for(const[y,b,M,_]of[[0,1,[n,s+1],[n+1,s+1]],[0,-1,[n,s],[n+1,s]],[1,0,[n+1,s],[n+1,s+1]],[-1,0,[n,s],[n,s+1]]]){if(c(n+y,s+b)!==I)continue;const S=B(i,m(n)+.5,v(s)+.5,m(M[0]),v(M[1])),w=B(i,m(n)+.5,v(s)+.5,m(_[0]),v(_[1])),p=Math.min(S,D[A(M[0],M[1])]),g=Math.min(w,D[A(_[0],_[1])]);S-p+w-g>.05&&le(T(M[0],M[1]),P(M[0],M[1]),T(_[0],_[1]),P(_[0],_[1]),S,w,p,g,b>0?1:.72)}for(let s=0;s<a;s++)for(let n=0;n<o;n++)for(const[y,b,M,_]of[[n,s+1,[n,s+1],[n+1,s+1]],[n+1,s,[n+1,s],[n+1,s+1]]]){if(y>=o||b>=a)continue;const S=s*o+n,w=b*o+y,p=f.kind[S]===F||f.bridge[S]===1,g=f.kind[w]===F||f.bridge[w]===1,C=[T(M[0],M[1]),P(M[0],M[1]),T(_[0],_[1]),P(_[0],_[1])];if(p&&g){const H=Math.max(f.waterY[S],f.waterY[w]),fe=Math.min(f.waterY[S],f.waterY[w]);H-fe>.2&&le(...C,H-.06,H-.06,fe-de,fe-de,b!==s?1:.7);continue}if(p===g||f.kind[p?w:S]!==J)continue;const[N,X,G]=p?[w,y,b]:[S,n,s],U=p?S:w,ie=B(i,m(X)+.5,v(G)+.5,m(M[0]),v(M[1])),ce=B(i,m(X)+.5,v(G)+.5,m(_[0]),v(_[1])),q=Math.min(f.waterY[U]-de,Math.min(ie,ce)-.1);le(...C,ie,ce,q,q,b!==s&&N===S?.9:.62)}const $=(s,n)=>{const y=new K(l(s.geometry()),n);return d.add(y),y},Ue=l(e.patch(new W({map:l(dt(Ft(f))),side:te}),{ground:!0})),He=[$(re,Ue)];if(se.index.length){const s=$(se,Ue);s.layers.enable(ee),He.push(s)}const V=[],Se=(s,n)=>l(e.patch(new W({map:l(Pt(s,n)),vertexColors:!0,side:te}),{cutaway:!0}));for(const[s,n]of We){const y=$(n,Se(s,"face"));y.layers.enable(ee),V.push(y)}for(const[s,n]of Xe)V.push($(n,Se(s,"top")));if(ye.index.length){const s=$(ye,Se(i.wall==="hedge"?"stone_wall":i.wall==="forest"?"mossy_rock":i.wall,"face"));s.layers.enable(ee),V.push(s)}const Ye=[],Ze=[];if(xe.size){const s=l(new Oe(xo(f),o,a,Ne));s.magFilter=ge,s.minFilter=ge,s.wrapS=tt,s.wrapT=tt,s.needsUpdate=!0;const n=[i.originX-o/2,i.originZ-a/2],y=[o,a],b=(t==null?void 0:t.mirrorShare)??0;for(const[M,_]of xe){const S=be.get(M),w=t!=null&&t.renderer&&b>0&&S?l(new Et(t.renderer,{y:M,bounds:S,spread:.06},b)):null;w&&Ze.push(w);const p=l(e.waterMaterial(i,{mirror:w,shoreTex:s,floorOrigin:n,floorSize:y})),g=$(_,p);g.renderOrder=1,g.userData.waterY=M,Ye.push(g)}}const Z=[];for(let s=0;s<a;s++)for(let n=0;n<o;n++)f.bridge[s*o+n]&&(c(n,s-1)===F&&Z.push([m(n)+.5,v(s)+.06,!0]),c(n,s+1)===F&&Z.push([m(n)+.5,v(s)+.94,!0]),c(n-1,s)===F&&Z.push([m(n)+.06,v(s)+.5,!1]),c(n+1,s)===F&&Z.push([m(n)+.94,v(s)+.5,!1]));if(Z.length){const s=l(e.patch(new W({color:9069632}),{})),n=l(e.patch(new W({color:5913894}),{})),y=[[l(new ne(1,.08,.08)),s,.62],[l(new ne(1,.06,.06)),s,.34],[l(new ne(.12,.72,.12)),n,.36],[l(new ne(1,.2,.12)),n,-.08]],b=new mt;for(const[M,_,S]of y){const w=l(new we(M,_,Z.length));Z.forEach(([p,g,C],N)=>w.setMatrixAt(N,(C?b.identity():b.makeRotationY(Math.PI/2)).setPosition(p,S,g))),w.computeBoundingSphere(),w.layers.enable(ee),d.add(w),V.push(w)}}if((Ke=i.fences)!=null&&Ke.length)for(const s of po(i,e,l))d.add(s),V.push(s);const qe=[];for(let s=0;s<a;s++)for(let n=0;n<o;n++){const y=s*o+n;if(f.kind[y]!==I||h[y]>ve)continue;let b=0;for(;b<16&&c(n,s-1-b)===I;)b++;const M=(D[A(n,s)]+D[A(n+1,s)]+D[A(n,s+1)]+D[A(n+1,s+1)])/4;qe.push({x:m(n)+.5+i.originX,y:M,z:v(s)+.5+i.originZ,room:b,wall:u(n,s),edge:h[y]})}return d.position.set(i.originX,0,i.originZ),d.updateMatrixWorld(!0),{group:d,walkable:He,water:Ye,solid:V,mirrors:Ze,perches:qe,dispose:()=>{d.removeFromParent();for(const s of r)s.dispose()}}}const Mo={glow:.58,cap:1.12},So=1500;function Pe(f,e,t){const o=new Uint8Array(f*e*4);for(let i=0;i<e;i++)for(let d=0;d<f;d++){const r=Math.max(0,Math.min(1,t((d+.5)/f,(i+.5)/e)));o.fill(255,(i*f+d)*4,(i*f+d)*4+3),o[(i*f+d)*4+3]=Math.round(Math.round(r*14)/14*255)}const a=new Oe(o,f,e,Ne);return a.magFilter=Be,a.minFilter=ge,a.needsUpdate=!0,a}const Ie={conifer:{aspect:.648,height:7.2,sway:.14},oak:{aspect:1.041,height:6,sway:.16},birch:{aspect:.706,height:6.4,sway:.18},maple:{aspect:1.013,height:5.8,sway:.16},sapling:{aspect:.619,height:3.2,sway:.14},bush:{aspect:1.392,height:1.5,sway:.05},blossom:{aspect:1.373,height:1.5,sway:.05},boulder:{aspect:1.51,height:1.5},rock_pillar:{aspect:.711,height:2.4},rock_pile:{aspect:1.863,height:1.3},crystal_cyan:{aspect:.688,height:2.4,glow:.95},crystal_violet:{aspect:1.273,height:1.9,glow:.95},stalagmite:{aspect:.812,height:2.6},ruin_column:{aspect:.458,height:3},giant_trunk:{aspect:1.01,height:9.5},giant_tree:{aspect:1.064,height:8.5,sway:.12}},pe={forest:{tall:["conifer","conifer","oak","oak","birch","maple"],low:["bush","bush","blossom","boulder","sapling"],edge:.5,deep:.3},hedge:{tall:["oak","birch","oak","sapling"],low:["blossom","bush"],edge:.1,deep:.2},mossy_rock:{tall:["conifer","birch","oak"],low:["boulder","bush","sapling"],edge:.32,deep:.26},giant_root:{tall:["giant_tree","giant_trunk","conifer"],low:["boulder","bush"],edge:.16,deep:.12},rock_brown:{tall:["rock_pillar","rock_pile"],low:["rock_pile"],edge:.13,deep:.03},rock_blue:{tall:["crystal_cyan","crystal_violet","stalagmite","stalagmite"],low:["stalagmite","crystal_cyan"],edge:.12,deep:.03},cave_blue:{tall:["stalagmite","stalagmite","crystal_cyan"],low:["stalagmite"],edge:.12,deep:.03},ruin_brick:{tall:["ruin_column"],low:["ruin_column"],edge:.07,deep:.02}},pt=f=>`./assets/maps/life-common/${f}.webp`,ko=f=>f.floors.flatMap(e=>e.wallTiles).flatMap(e=>pe[e]?[...pe[e].tall,...pe[e].low]:[]).map(pt);class Lo{constructor(e,t,o,a,i,d,r,l){x(this,"light");x(this,"particles");x(this,"floors");x(this,"lit",new WeakSet);x(this,"owned",[]);x(this,"halo",this.own(Pe(32,32,(e,t)=>(1-Math.hypot(e-.5,t-.5)*2)**2)));x(this,"shaft",this.own(Pe(24,48,(e,t)=>Math.sin(Math.PI*e)**1.6*Math.min(1,t*2.2)*(1-t*.35))));x(this,"ring",this.own(Pe(48,48,(e,t)=>{const o=Math.hypot(e-.5,t-.5)*2;return Math.max(0,1-Math.abs(o-.8)*9)+Math.max(0,1-Math.abs(o-.5)*14)*.7+Math.max(0,.35-o*.4)})));x(this,"plane",this.own(new Te(1,1)));x(this,"standing",this.own(new Te(1,1).translate(0,.5,0)));x(this,"plantMats",new Map);x(this,"textureLoader",new It);x(this,"labels",[]);x(this,"pulsing",[]);x(this,"armed",!1);x(this,"askedAt",0);x(this,"newcomerDirty",!0);x(this,"lastSceneChildren",-1);x(this,"deviceW",1);x(this,"deviceH",1);x(this,"air",new k);x(this,"index",-1);this.scene=e,this.layout=t,this.fieldId=o,this.preset=i,this.renderer=d,this.heightAt=r,this.light=new io(i.lamps),this.floors=t.floors.map(()=>{}),this.particles=new fo(e,i.particles);for(const c of t.warps)for(const[u,h]of[[c.a,c.labelA],[c.b,c.labelB]]){const m=document.createElement("div");m.className="field-warp-label",m.textContent=h,m.addEventListener("click",()=>l(u.x,u.z)),a.appendChild(m);const v=u.landZ<u.z;this.labels.push({el:m,x:u.x,y:r(u.x,u.z)+(v?.3:2.9),z:u.z+(v?1.5:0),floor:ot(t,u.x,u.z)})}}own(e){return this.owned.push(e),e}get current(){return this.floors[this.index]}get mood(){return this.layout.floors[Math.max(0,this.index)].def.mood}hourOf(e){var t;return(t=this.floors[this.index])!=null&&t.look.openSky?e:qt}floorAt(e,t){return ot(this.layout,e,t)}enterAt(e,t){var r;const o=this.floorAt(e,t);if(o<0||o===this.index)return;this.index=o,this.armed=!1,this.askedAt=0;const a=(r=this.floors)[o]??(r[o]=this.build(this.layout.floors[o]));this.floors.forEach((l,c)=>{if(l){l.group.visible=c===o;for(const u of l.extras)u.visible=c===o}}),this.light.setFloor(this.layout.floors[o].def,a.look);const{def:i}=this.layout.floors[o],d=Object.entries(a.look.sources??{}).map(([l,c])=>[l,c.map(([u,h])=>({x:u+i.originX,z:h+i.originZ}))]);this.particles.setKinds(i.particles??[],new Map(d)),this.newcomerDirty=!0}markMaterialsDirty(){this.newcomerDirty=!0}resize(e,t){this.deviceW=Math.max(1,Math.round(e)),this.deviceH=Math.max(1,Math.round(t));for(const o of this.floors)if(o)for(const a of o.mirrors)a.resize(this.deviceW,this.deviceH)}drawMirrors(e){if(this.preset.mirror<=0)return;const t=this.current;if(!(t!=null&&t.mirrors.length))return;const o=this.light.shared.uCutaway;for(const a of t.mirrors)a.render(this.scene,e,null,{cutawayUniform:o})}patch(e,t){return this.lit.has(e)?e:(this.lit.add(e),this.light.patch(e,t))}lightNewcomers(){const e=this.scene.children.length;!this.newcomerDirty&&e===this.lastSceneChildren||(this.newcomerDirty=!1,this.lastSceneChildren=e,this.scene.traverse(t=>{const o=t.material;if(o)for(const a of Array.isArray(o)?o:[o])!(a instanceof W)||this.lit.has(a)||this.patch(a,a.blending===De?{unlit:!0}:a.map?Mo:{})}))}build(e){const t=Ut[`${this.fieldId}/${e.def.id}`]??{},o=bo(e,this.light,{renderer:this.renderer,mirrorShare:this.preset.mirror});for(const r of o.mirrors)r.resize(this.deviceW,this.deviceH);this.scene.add(o.group);const a={...o,look:t,extras:[]},i=r=>(this.scene.add(r),a.extras.push(r),r);this.plant(o,i);const d=(r,l,c,u)=>{const h=this.own(new W({map:r,color:l,transparent:!0,opacity:c,depthWrite:!1,blending:De,fog:!1,side:te}));return this.pulsing.push({mat:h,base:c,phase:this.pulsing.length*1.7,by:u}),h};for(const r of e.def.lights??[]){const l=r.x+e.def.originX,c=r.z+e.def.originZ,u=Math.min(5,r.r*.62),h=i(new K(this.plane,d(this.halo,r.color,.26*Math.min(1.3,r.i??1),"lamp")));h.position.set(l,r.y??this.heightAt(l,c)+1.6,c+.12),h.scale.set(u,u,1),h.renderOrder=4}if(t.beams){const r=[];for(let l=0;r.length<t.beams&&l<t.beams*40;l++){const c=Math.floor(E(l,1,77)*e.cols),u=Math.floor(E(l,2,77)*e.rows);if(e.kind[u*e.cols+c]!==J)continue;const h=e.minX+c+.5,m=e.minZ+u+.5;r.every(([v,A])=>Math.hypot(v-h,A-m)>5)&&r.push([h,m])}r.forEach(([l,c],u)=>{const h=i(new K(this.standing,d(this.shaft,t.beamColor??"#fff0c0",.17,"sun")));h.position.set(l,this.heightAt(l,c),c),h.rotation.z=-.32,h.scale.set(1.6+E(u,3,77)*1.8,9.5,1),h.renderOrder=5})}for(const r of this.layout.warps)for(const l of[r.a,r.b]){if(this.floorAt(l.x,l.z)!==this.layout.floors.indexOf(e))continue;const c=this.heightAt(l.x,l.z),u=i(new K(this.plane,d(this.ring,"#ffd98a",.85)));u.rotation.x=-Math.PI/2,u.position.set(l.x,c+.03,l.z),u.scale.set(2.5,2.5,1),u.renderOrder=3;const h=i(new K(this.standing,d(this.shaft,"#ffe2a0",.42)));h.position.set(l.x,c,l.z),h.scale.set(2,4.2,1),h.renderOrder=5}return a}plantMat(e){const t=this.plantMats.get(e);if(t)return t;const o=this.own(this.textureLoader.load(Tt(pt(e))));o.colorSpace=ht,o.magFilter=Be;const{sway:a,glow:i}=Ie[e],d=this.own(this.patch(new W({map:o,alphaTest:.35,side:te}),{sway:a,glow:i,cutaway:!0}));return this.plantMats.set(e,d),d}plant(e,t){const o=new Map;for(const a of e.perches){const i=pe[a.wall];if(!i)continue;const[d,r]=[Math.round(a.x*2),Math.round(a.z*2)];if(E(d,r,41)>(a.edge<=2?i.edge:this.preset.particles<.5?i.deep*.6:i.deep))continue;const c=.7+a.room*.44,u=c>2.6?i.tall:i.low,h=u[Math.floor(E(d,r,53)*u.length)],m=Math.min(Ie[h].height,c)*(.8+E(d,r,43)*.35),v=m*Ie[h].aspect*(E(d,r,47)>.5?-1:1),A=new mt().makeScale(v,m,1).setPosition(a.x+(E(d,r,59)-.5)*.7,a.y-.15,a.z+(E(d,r,61)-.5)*.7);o.set(h,[...o.get(h)??[],A])}for(const[a,i]of o){i.sort((r,l)=>l.elements[14]-r.elements[14]);const d=this.own(new we(this.standing,this.plantMat(a),i.length));i.forEach((r,l)=>d.setMatrixAt(l,r)),d.computeBoundingSphere(),d.layers.enable(ee),t(d)}}stepInto(e,t){const o=st(this.layout,e,t),a=o?Math.hypot(e-o.from.x,t-o.from.z):1/0;return(a>it+.35||this.askedAt&&performance.now()-this.askedAt>So)&&(this.armed=!0),!o||a>it||!this.armed?null:(this.armed=!1,this.askedAt=performance.now(),o.id)}seesThrough(e,t){return this.light.seesThrough(e,t)}exitOf(e,t,o){var a;return((a=st(this.layout,t,o,e))==null?void 0:a.to)??null}update(e,t,o){this.lightNewcomers();const a=this.hourOf(o);this.light.update(e,t,a.ambient,{key:a.key,lamps:1-a.night*.4,lantern:a.night*.3,glow:1-a.night*.4});const i=this.mood;this.air.set(i.key).multiplyScalar(.35+i.keyStrength*.65).multiply(a.key),this.particles.update(e,t,this.air);const d={sun:1-a.night,lamp:1+a.night*.8};for(const r of this.pulsing)r.mat.opacity=r.base*(r.by?d[r.by]:1)*(.86+.14*Math.sin(e*1.6+r.phase))}projectOverlay(e,t,o,a){for(const i of this.labels){const r=i.floor===this.index&&Math.hypot(a.x-i.x,a.z-i.z)<Dt*5?e(i.x,i.y,i.z,t,o):null,l=!!r;if(i.vis!==l&&(i.vis=l,i.el.style.visibility=l?"visible":"hidden"),r){const c=`translate3d(${r.sx.toFixed(1)}px, ${r.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;i.tx!==c&&(i.tx=c,i.el.style.transform=c)}}}dispose(){for(const e of this.floors){e==null||e.dispose();for(const t of(e==null?void 0:e.extras)??[])t.removeFromParent()}this.particles.dispose(),this.light.dispose();for(const e of this.owned)e.dispose();for(const e of this.labels)e.el.remove()}}export{Zt as D,at as F,Gt as O,io as a,fo as b,Co as c,Lo as d,Pe as g,ko as p,Xt as s};
