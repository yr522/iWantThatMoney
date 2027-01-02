var vt=Object.defineProperty;var yt=(d,e,o)=>e in d?vt(d,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):d[e]=o;var x=(d,e,o)=>yt(d,typeof e!="symbol"?e+"":e,o);import{a4 as bt,bq as be,a as $,A as xt,M as U,v as ie,E as Je,k as H,br as Mt,l as L,Z as ut,bs as St,d as ht,aO as At,D as ue,V as ae,bt as _t,bu as Y,aL as Ne,aM as Xe,b5 as kt,L as Me,bv as Ee,a7 as dt,bw as Ct,P as Oe,bx as et,U as Be,by as zt,C as Lt,h as mt,c as We,bz as Ft,x as Se,bA as P,aR as ne,bB as pt,bC as B,bD as tt,bE as I,bF as oe,bG as O,bH as Et,bI as Rt,bJ as ot,aQ as It,J as gt,B as Pt,F as Re,q as Tt,bK as st,$ as Dt,a0 as Ot,bL as it,bM as nt,bN as Bt}from"./index-ul41qUiS.js";function Nt(d){const e=[];function r(a,g,S,k,T,F=0,E=0,R=0){const D=a.index?a.toNonIndexed():a;D.deleteAttribute("uv"),D.rotateX(R).rotateZ(F).rotateY(E).translate(S,k,T);const X=new Float32Array(D.attributes.position.count*3),re=new L(g),V=D.attributes.normal,he=new L;for(let G=0;G<V.count;G++){const le=.75+.29*V.getY(G)+.12*V.getZ(G)-.19*V.getX(G);he.copy(re).multiplyScalar(le).toArray(X,G*3)}D.setAttribute("color",new ut(X,3)),e.push(D)}const l=(a,g,S,k,T,F,E,R=0,D=0)=>r(new ie(k,T,F),E,a,g,S,R,D),f=(a,g,S,k,T,F)=>r(new Je(k,k,T,10),F,a,g,S);function h(a,g,S,k,T,F,E,R){const D=new H(k-a,T-g,F-S),X=new Je(E,E,D.length(),7);X.applyQuaternion(new Mt().setFromUnitVectors(new H(0,1,0),D.normalize())),r(X,R,(a+k)/2,(g+T)/2,(S+F)/2)}for(let a=-8;a<10;a++){const g=a<7?4:a<9?3:2;l(a+.5,-.29,0,1,.55,g*2,7419680),d||l(a+.5,0,0,.98,.09,g*2,a%2?12086070:13271370);for(const S of[-1,1]){const k=S*g;l(a+.5,-.23,k,1,.36,.13,2315652),l(a+.5,-.08,k,1,.055,.16,15972690),l(a+.5,.13,k,1,.24,.19,12086070),(a%2===0||a>=7)&&(f(a,.3,k,.13,.94,7419680),f(a,.74,k,.15,.11,15972690)),a<7&&l(a+.5,.55,k,1,.095,.11,7419680)}}l(-8,.14,0,.21,.28,8,12086070),l(10,.16,0,.25,.45,4,12086070),h(9,.15,0,12,1.9,0,.16,7419680),f(0,4,-2,.22,8,7419680);for(const a of[1,1.2,5.4,6,7.9])f(0,a,-2,.24,.12,15972690);h(-4,6,-2,4,6,-2,.13,12086070);for(let a=-7;a<=7;a++){const g=1-(a/8)**2;l(a*.48,5.67-.09*g,-2,.49,.53+.22*g,.63,a%3?16771786:2315652),a%3===0&&l(a*.48,5.64,-2,.075,1,.69,7419680)}for(const a of[-7,7])h(0,7.45,-2,a,.45,-3.85,.045,4465978);for(let a=0;a<9;a++)l(a*.32+.17,7.34+.12*Math.sin(a*.8),-2,.33,1-a*.07,.12,a===3?15972690:2315652);for(const a of[-6.6,-5.55,-4.5]){f(a,.61,-2,.52,1.16,12086070);for(const g of[.2,.94])f(a,g,-2,.54,.095,4465978);f(a,1.21,-2,.47,.06,14852701)}for(const a of[.12,.38,.48,1.35,1.5,2.6])f(0,a,-2,.28,.086,a===.38?15972690:4465978);for(let a=0;a<5;a++)f(0,2.1+a*.076,-2,.245,.072,15711599);for(const a of[-7,-5,1,3,5])l(a,.28,-3.94,1.45,.49,.075,2315652),l(a,.095,-3.88,1.44,.058,.03,15972690),l(a,.31,-3.87,.22,.22,.05,15972690,Math.PI/4),h(a-1,.74,-4,a,.51,-4,.043,16771786),h(a,.51,-4,a+1,.74,-4,.043,16771786);for(let a=0;a<3;a++){const g=4.5+a*.87;l(g,.47,-3,.82,.81,.79,12086070);for(const S of[-1,1])l(g+S*.33,.47,-2.585,.078,.81,.061,7419680),l(g,.47+S*.34,-2.572,.82,.087,.064,7419680),l(g,.47,-2.59,.083,.88,.059,7419680,S*.74)}for(let a=0;a<5;a++)r(new bt(.4,.06,6,18),14726002,-6.6,1.31+a*.075,-2,0,0,Math.PI/2);for(const a of[-7.75,7.75])f(a,1,-2.8,.085,2,7419680),f(a,2,-2.8,.23,.48,16767608),r(new be(.37,.38,6),2315652,a,2.4,-2.8);if(d)for(const[a,g]of[[-19,-21],[25,-15],[-25,16],[15,28]]){for(let S=-2;S<=2;S++)r(new be(3,6-Math.abs(S)*1.3,6),5405063,a+S*1.7,0,g+Math.sin(S));a===-19&&(f(a,4,g,1,7,16771786),f(a,5,g,1.02,1.2,11551541),f(a,8,g,1.25,1.3,15972690),r(new be(1.8,2,8),2315652,a,9.6,g))}const m=new $(xt(e),new U({vertexColors:!0}));return d||(m.scale.set(.52,.7,.52),m.rotation.y=Math.PI/2,m.position.set(-5.8,0,4)),m}const Xt={"solaris_mine/f1":{lantern:.55,lanternColor:"#ffb566"},"solaris_mine/f2":{lantern:.35,lanternColor:"#9fd8ff",caustics:.5,causticColor:"#4fe3ff"},"solaris_mine/f3":{lantern:.4,lanternColor:"#ffe0a0",beams:14,beamColor:"#ffd27a"},"solaris_lumber/f1":{openSky:!0,lantern:0,canopy:.85,beams:26,beamColor:"#ffe9a8",sources:{sawdust:[[-5,-20]]}},"solaris_lumber/f2":{lantern:.35,lanternColor:"#b4ffe6",canopy:.5,beams:8,beamColor:"#7ff5d0"},"solaris_fishing/sea":{openSky:!0,clouds:.48,caustics:.15,causticColor:"#defaff"},"solaris_fishing/f1":{openSky:!0,lantern:0,clouds:.35,caustics:.16,causticColor:"#fff4c8",beams:8,beamColor:"#fff2c4",sources:{spray:[[3.5,-13.5],[14.5,-13.5]]}},"solaris_fishing/f2":{lantern:.3,lanternColor:"#bcd8ff",caustics:.75,causticColor:"#5fb4ff",beams:9,beamColor:"#cfe4ff"},"solaris_farm/f1":{openSky:!0,lantern:0,clouds:.45},"solaris_farm/f2":{lantern:.45,lanternColor:"#ffc987",beams:5,beamColor:"#ffdf9a"},"solaris_ranch/f1":{openSky:!0,lantern:0,clouds:.6,beams:7,beamColor:"#fff4cf",sources:{mist:[[-35,-20],[-34.5,4],[-35,22]]}}},N=d=>new L(d),Wt={ambient:N("#dfb8b4"),key:N("#ffae74"),sky:N("#d9805a"),fog:N("#f0a878"),cover:.8},Gt={ambient:N("#c9bfda"),key:N("#ffc3a6"),sky:N("#e0a3a8"),fog:N("#edc4bd"),cover:.75},fe={ambient:N("#6879b2"),key:N("#4a5e96"),sky:N("#121a38"),fog:N("#1d2748"),cover:1};class Ut{constructor(){x(this,"ambient",new L(1,1,1));x(this,"key",new L(1,1,1));x(this,"skyOver",new L);x(this,"haze",{color:new L,cover:0});x(this,"warm",0);x(this,"night",0);x(this,"shadow",1)}set(e){const{warm:o,night:t,morning:n}=St(e),i=n?Gt:Wt;this.warm=o,this.night=t,this.ambient.setRGB(1,1,1).lerp(i.ambient,o).lerp(fe.ambient,t),this.key.setRGB(1,1,1).lerp(i.key,o).lerp(fe.key,t),this.skyOver.copy(i.sky).lerp(fe.sky,t),this.haze.color.copy(i.fog).lerp(fe.fog,t),this.haze.cover=o*i.cover+(fe.cover-o*i.cover)*t,this.shadow=1-.2*o-.35*t}paint(e,o){e.lerp(this.skyOver,this.haze.cover),o.lerp(this.haze.color,this.haze.cover)}}const Yt=new Ut,Ht=14,Ie=1e3,Zt={canopy:0,clouds:0,caustics:0,causticColor:"#6fd0ff",lantern:.5,lanternColor:"#ffd9a0"},jt=`
varying vec3 vFieldPos;
uniform float uTime;
#ifdef FIELD_SWAY
uniform float uSway;
#endif
#ifdef FIELD_RIM
varying vec2 vRimSize;
#endif
`,qt=`
vec4 fieldPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
fieldPos = instanceMatrix * fieldPos;
#endif
fieldPos = modelMatrix * fieldPos;
vFieldPos = fieldPos.xyz;
#ifdef FIELD_RIM
vRimSize = vec2(modelMatrix[0][0], modelMatrix[1][1]);
#endif
`,Kt=`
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
`,$t=`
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
`;function Vt(){const e=new Uint8Array(65536);for(let t=0;t<3;t++){let n=1234+t*777;const i=()=>(n=Math.imul(n,1664525)+1013904223>>>0,n/4294967296),p=new Float32Array(16384);let u=0;for(const[r,l]of[[8,.5],[16,.3],[32,.2]]){const f=Array.from({length:r*r},i);u+=l;for(let h=0;h<128;h++)for(let m=0;m<128;m++){const a=m/128*r,g=h/128*r,S=Math.floor(a),k=Math.floor(g),T=(a-S)**2*(3-2*(a-S)),F=(g-k)**2*(3-2*(g-k)),E=(D,X)=>f[X%r*r+D%r],R=(E(S,k)*(1-T)+E(S+1,k)*T)*(1-F)+(E(S,k+1)*(1-T)+E(S+1,k+1)*T)*F;p[h*128+m]+=R*l}}for(let r=0;r<p.length;r++)e[r*4+t]=Math.round(p[r]/u*255)}for(let t=3;t<e.length;t+=4)e[t]=255;const o=new Ne(e,128,128,Xe);return o.wrapS=o.wrapT=kt,o.magFilter=o.minFilter=Me,o.needsUpdate=!0,o}const Qt=(d,e)=>({uTime:{value:0},uAmbient:{value:new L(1,1,1)},uKey:{value:new L(0,0,0)},uLampPos:{value:Array.from({length:d},()=>new Ee(0,-99,0,.01))},uLampColor:{value:Array.from({length:d},()=>new L(0,0,0))},uLampsLit:{value:0},uPlayer:{value:new H},uAir:{value:new Ee(0,0,0,0)},uCausticColor:{value:new L},uLanternColor:{value:new L},uNoise:{value:e},uCutaway:{value:1},uRoom:{value:new Ee(-1e4,-1e4,1e4,1e4)},uShift:{value:new ae},uRimWay:{value:new ae(0,.03)},uRimColor:{value:new L(0,0,0)},uShine:{value:0},uHaze:{value:new L(0,0,0)},uHazeCover:{value:0},uGlowPower:{value:1}}),Jt=new H,eo=new H;class to{constructor(e=Ht){x(this,"lampCount");x(this,"noise",Vt());x(this,"uniforms");x(this,"lamps",[]);x(this,"nearLamps",[]);x(this,"lastSortX",1/0);x(this,"lastSortZ",1/0);x(this,"lampsX",0);x(this,"keyBase",new L);x(this,"lanternBase",0);x(this,"ambientBase",new L);this.lampCount=e,this.uniforms=Qt(e,this.noise)}seesThrough(e,o){const t=this.uniforms.uPlayer.value;if(!this.uniforms.uCutaway.value||e.z<=t.z+.25)return!1;const n=Jt.set(t.x,t.y+1.1,t.z).sub(o),i=eo.copy(e).sub(o),p=i.dot(n)/n.dot(n);return p>0&&p<.97&&i.addScaledVector(n,-p).length()<1.55}patch(e,o={}){const t={MAX_LAMPS:String(this.lampCount)};o.cutaway&&(t.FIELD_CUTAWAY=""),o.sway&&(t.FIELD_SWAY=""),o.unlit&&(t.FIELD_UNLIT=""),o.glow&&(t.FIELD_GLOW=""),o.cap&&(t.FIELD_CAP=""),o.rim&&(t.FIELD_RIM=""),o.plain&&(t.FIELD_PLAIN=""),o.far&&(t.FIELD_FAR=""),o.windows&&(t.FIELD_WINDOWS=""),e.defines={...e.defines,...t};const n={uSway:{value:o.sway??0},uGlow:{value:o.glow??0},uCap:{value:o.cap??0}};return e.onBeforeCompile=i=>{Object.assign(i.uniforms,this.uniforms,n),i.vertexShader=jt+i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
${Kt}`).replace("#include <project_vertex>",`#include <project_vertex>
${qt}`),i.fragmentShader=at+i.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
${$t}`)},e.customProgramCacheKey=()=>`field:${Object.keys(t).join(",")}`,e}waterMaterial(e,o={}){const t=/cave|rock_blue|ruin|cellar/.test(e.wall),n={MAX_LAMPS:String(this.lampCount)};return o.mirror&&(n.WATER_MIRROR="1"),o.shoreTex&&(n.WATER_SHORE="1"),new ht({defines:n,uniforms:{..._t.fog,...this.uniforms,...o.mirror?o.mirror.uniforms:{},uDeep:{value:new L(t?"#0d3350":"#1f6d8c")},uShallow:{value:new L(t?"#2f8fb0":"#5fc0c8")},uReflectTint:{value:new L(t?"#c2ebff":"#d6f7ff")},uShore:{value:o.shoreTex??null},uFloorOrigin:{value:new ae(...o.floorOrigin??[0,0])},uFloorSize:{value:new ae(...o.floorSize??[1,1])}},fog:!0,transparent:!0,side:ue,vertexShader:`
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
        ${At}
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
        }`})}setShift(e,o=0){this.uniforms.uShift.value.set((e%Ie+Ie)%Ie,o)}setMood(e,o={}){const t={...Zt,...o};this.ambientBase.set(e.ambient),this.keyBase.set(e.key).multiplyScalar(e.keyStrength),this.uniforms.uAir.value.set(t.canopy,t.clouds,t.caustics,t.lantern),this.lanternBase=t.lantern,this.uniforms.uCausticColor.value.set(t.causticColor),this.uniforms.uLanternColor.value.set(t.lanternColor)}setRim(e,o,t){this.uniforms.uRimWay.value.set(e,o).setLength(t)}setLamps(e){this.lamps=e.map(o=>({def:o,x:o.x,y:o.y,z:o.z,color:new L(o.color),phase:o.x*.37*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}moveLamps(e){this.lampsX=e}get shared(){return this.uniforms}setFloor(e,o={}){this.setMood(e.mood,o),this.uniforms.uRoom.value.set(e.originX-e.w/2-3,e.originZ-e.d/2-3,e.originX+e.w/2+3,e.originZ+e.d/2+3),this.lamps=(e.lights??[]).map((t,n)=>({def:t,x:t.x+e.originX,y:t.y??Y(e,t.x,t.z,t.x,t.z)+1.6,z:t.z+e.originZ,color:new L(t.color),phase:n*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}update(e,o,t,n={}){var r;const i=this.uniforms,p=n.lamps??1;if(i.uTime.value=e,i.uPlayer.value.set(o.x,o.y,o.z),i.uAmbient.value.copy(this.ambientBase).multiply(t),i.uKey.value.copy(this.keyBase).multiply(n.key??t),i.uAir.value.w=this.lanternBase+(n.lantern??0),i.uShine.value=n.shine??0,i.uHazeCover.value=((r=n.haze)==null?void 0:r.cover)??0,n.haze&&i.uHaze.value.copy(n.haze.color),i.uGlowPower.value=n.glow??1,p<.005){i.uLampsLit.value=0;return}let u;if(this.lamps.length<=this.lampCount)u=this.lamps;else{const l=o.x-this.lampsX;if(Math.hypot(l-this.lastSortX,o.z-this.lastSortZ)>.5){this.lastSortX=l,this.lastSortZ=o.z;const f=h=>Math.hypot(h.x-l,(h.z-o.z+4)*.9)-h.def.r*.5;this.nearLamps=[...this.lamps].sort((h,m)=>f(h)-f(m)).slice(0,this.lampCount)}u=this.nearLamps}i.uLampsLit.value=u.length;for(let l=0;l<u.length;l++){const f=u[l],h=f.def.flicker?.88+.08*Math.sin(e*9+f.phase)+.06*Math.sin(e*23.7+f.phase*3):.95+.05*Math.sin(e*1.4+f.phase);i.uLampPos.value[l].set(f.x+this.lampsX,f.y,f.z,f.def.r),i.uLampColor.value[l].copy(f.color).multiplyScalar((f.def.i??1)*h*1.25*p)}}dispose(){this.noise.dispose()}}const rt=new H(30,8,26),oo=new H(8,4,5),se=12,so={leaf:[["......3.","...2333.","..22331.",".223312.",".23312..",".1312...","11......"],["........","..2233..",".223333.","12222222",".111111.","........"],[".3......",".3332...",".13322..",".213322.","..21332.","...2131.","......11"],["...3....","..233...","..233...","..123...","..123...","...1...."]],petal:[["..33..",".3443.",".3443.","..32.."],["......",".3443.","..32.."],[".33...","3443..",".3432.","..22.."],["..3...","..43..","..42..","..2..."]],butterfly:[["33...33","3431343",".34143.","..313..",".32123.",".2...2."],[".3...3.",".43134.","..414..","..313..","..212.."],["..3.3..","..414..","..414..","..313..","...1..."],[".3...3.",".43134.","..414..","..313..","..212.."]],dragonfly:[[".44..44.","..4334..","11223331","..4334.."],["........",".443344.","11223331","...33..."],["........","...44...","11223331","..4..4.."],["........",".443344.","11223331","...33..."]],mote:[[".2.","242",".2."],["232","343","232"],[".2.","242",".2."],["...",".3.","..."]],dust:[["3"],["3"],["2"],["2"]],ember:[["33","42"],["34","23"],["3.",".2"],["4"]],sparkle:[["..3..","..4..","34443","..4..","..3.."],[".....","..3..",".343.","..3.."],[".....",".....","..4.."],[".....","..3..",".343.","..3.."]],drop:[["3","3","4","4"],["2","3","4","4"],["3","3","4","4"],["2","3","3","4"]],streak:[["4","4","3","3","3","2","2","2","2","1","1"],["4","3","3","2","2","2","1"],["4","4","3","3","3","2","2","2","1"],["4","3","3","2","2"]],chaff:[["..33","33.."],["3333"],["33..","..33"],[".3",".3","3."]],seed:[[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["..4.4.4",".4444..","4.443.4","..2....",".1....."],[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["4.4.4..","..4444.","4.344.4","....2..",".....1."]],puff:[["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."]]},lt={leaf_green:{sprite:"leaf",count:46,drift:[.55,-.75,.2],swing:[.7,1.5],px:.032,fps:5,colors:["#7fb84f","#9ccc5e","#5e9a43","#c3d667"]},leaf_autumn:{sprite:"leaf",count:40,drift:[.6,-.7,.22],swing:[.8,1.3],px:.033,fps:5,colors:["#e0892f","#c9552a","#edb53f","#a63d2a"]},petal:{sprite:"petal",count:48,drift:[.8,-.5,.15],swing:[.6,1.7],px:.04,fps:6,colors:["#ffc4d8","#ffe1ea","#ffffff","#ffb0c9"]},butterfly:{sprite:"butterfly",count:9,drift:[.35,0,.1],swing:[1.3,.9],px:.045,fps:9,colors:["#ffd25e","#ff9ec4","#a9c8ff","#ffffff"],y:[.6,2.4]},dragonfly:{sprite:"dragonfly",count:8,drift:[.9,0,.12],swing:[1,.7],px:.05,fps:16,colors:["#58d3c7","#e05b4f","#6ea8ff"],y:[.5,1.9]},firefly:{sprite:"mote",count:44,drift:[.12,.04,.05],swing:[1,.8],px:.045,fps:4,colors:["#d8ff7a","#a8ffb0","#fff08a"],glow:!0,blink:1.1,y:[.4,3.6]},crystal_mote:{sprite:"sparkle",count:50,drift:[.03,.16,0],swing:[.3,.6],px:.036,fps:4,colors:["#8ff2ff","#d6a8ff","#ffffff"],glow:!0,blink:.8},ember:{sprite:"ember",count:46,drift:[.12,.8,0],swing:[.35,2.2],px:.036,fps:8,colors:["#ff9a3d","#ffd070","#ff6a2a"],glow:!0,blink:1.6},dust:{sprite:"dust",count:90,drift:[.1,-.03,.04],swing:[.3,.5],px:.032,fps:1,colors:["#ffe9c0","#e6d3b0"],glow:!0,blink:.5,alpha:.5},pollen:{sprite:"dust",count:90,drift:[.25,.05,.06],swing:[.5,.8],px:.04,fps:1,colors:["#fff3a8","#ffffff","#f4ffb0"],glow:!0,blink:.6,alpha:.75},dandelion:{sprite:"seed",count:24,drift:[1.15,.06,.12],swing:[.7,1.1],px:.034,fps:3,colors:["#ffffff","#fffbe6","#eef6ff"],y:[.5,3.4]},sawdust:{sprite:"chaff",count:26,drift:[.4,-.35,.1],swing:[.4,2],px:.03,fps:7,colors:["#e2bd83","#f0d5a5"]},chaff:{sprite:"chaff",count:40,drift:[1.1,-.15,.1],swing:[.4,1.9],px:.036,fps:7,colors:["#f2d77e","#ffe9ac","#dfb552"]},drip:{sprite:"drop",count:26,drift:[0,-6.5,0],swing:[0,0],px:.032,fps:1,colors:["#9fd8f0","#c9f0ff"],alpha:.75},rain:{sprite:"streak",count:260,drift:[-1.6,-13,0],swing:[0,0],px:.036,fps:1,colors:["#b9cbe2","#dbe7f5","#94a9c6"],alpha:.5},spray:{sprite:"dust",count:60,drift:[.15,.5,.2],swing:[.5,1.8],px:.036,fps:1,colors:["#ffffff","#d6f4ff"],blink:1.4,alpha:.8,y:[0,2.2]},mist:{sprite:"puff",count:20,drift:[.35,0,0],swing:[.8,.25],px:.42,fps:1,colors:["#dcefff","#ffffff"],alpha:.1,blink:.2,y:[.2,1.3]}};function io(d){const e=document.createElement("canvas");e.width=se*4,e.height=se;const o=e.getContext("2d"),t={1:"#6a6a6a",2:"#b4b4b4",3:"#e2e2e2",4:"#ffffff"};so[d].forEach((i,p)=>{const u=Math.max(...i.map(f=>f.length)),r=p*se+Math.floor((se-u)/2),l=Math.floor((se-i.length)/2);i.forEach((f,h)=>[...f].forEach((m,a)=>{t[m]&&(o.fillStyle=t[m],o.fillRect(r+a,l+h,1,1))}))});const n=new Lt(e);return n.colorSpace=mt,n.magFilter=n.minFilter=We,n.generateMipmaps=!1,n}const no=`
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
}`,ao=`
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
}`;class ro{constructor(e,o=1){x(this,"group",new dt);x(this,"emitters",[]);x(this,"owned",[]);this.density=o,e.add(this.group)}setKinds(e,o=new Map){this.clear(),e.forEach((t,n)=>{const i=lt[t];if(!i)return;const p=Math.max(1,Math.round(i.count*this.density)),u=new Ct,r=new Oe(1,1);u.index=r.index,u.setAttribute("position",r.getAttribute("position")),u.setAttribute("uv",r.getAttribute("uv"));const l=new Float32Array(p*4),f=new Float32Array(p*3),h=new L;for(let S=0;S<p;S++){for(let k=0;k<4;k++)l[S*4+k]=Math.random();h.set(i.colors[(S+n)%i.colors.length]).toArray(f,S*3)}u.setAttribute("aSeed",new et(l,4)),u.setAttribute("aColor",new et(f,3)),u.instanceCount=p;const m=io(i.sprite),a=new ht({uniforms:{uTime:{value:0},uPassed:{value:0},uCenter:{value:new H},uBox:{value:o.has(t)?oo:rt},uDrift:{value:new H(...i.drift)},uSwing:{value:new ae(...i.swing)},uBand:{value:new ae(...i.y??[0,0])},uSize:{value:i.px*se},uFps:{value:i.fps},uBlink:{value:i.blink??0},uMap:{value:m},uLight:{value:new L(1,1,1)},uAlpha:{value:i.alpha??1}},vertexShader:no,fragmentShader:ao,transparent:!0,depthWrite:!1,blending:i.glow?Be:zt}),g=new $(u,a);g.frustumCulled=!1,g.renderOrder=6,this.group.add(g),this.emitters.push({key:t,mesh:g,mat:a,glow:i.glow??!1,sources:o.get(t)}),this.owned.push(u,r,a,m)})}setStrength(e,o){for(const t of this.emitters)t.key===e&&(t.mat.uniforms.uAlpha.value=(lt[e].alpha??1)*o,t.mesh.visible=o>.02)}update(e,o,t,n=0){var i;for(const p of this.emitters){p.mat.uniforms.uTime.value=e,p.mat.uniforms.uPassed.value=n%rt.x;const u=(i=p.sources)==null?void 0:i.reduce((r,l)=>Math.hypot(l.x-o.x,l.z-o.z)<Math.hypot(r.x-o.x,r.z-o.z)?l:r);u?p.mat.uniforms.uCenter.value.set(u.x,0,u.z):p.mat.uniforms.uCenter.value.set(o.x,o.y,o.z),p.glow||p.mat.uniforms.uLight.value.copy(t)}}clear(){this.group.clear();for(const e of this.owned)e.dispose();this.owned=[],this.emitters=[]}dispose(){this.clear(),this.group.removeFromParent()}}const lo=2.1,we={w:.24,h:1.12},Pe=[.42,.82],co=[.66,.66,1.18,.5,.96,.6];function ct(d,e,o){const t=new ie(d,e,o),n=new Float32Array(72);return co.forEach((i,p)=>n.fill(i,p*12,p*12+12)),t.setAttribute("color",new ut(n,3)),t}function fo(){const d=document.createElement("canvas");d.width=32,d.height=8;const e=d.getContext("2d"),o=["#c08a52","#b17b45","#a56f3c","#cb9a62"];for(let t=0;t<8;t++)for(let n=0;n<32;n++){const i=P(Math.floor((n+t*5)/5),t,91);e.fillStyle=t===7?"#7c4f2a":t===0?"#d8ab74":i>.92?"#8a5a31":o[Math.floor(i*o.length)],e.fillRect(n,t,1,1)}return pt(d)}function uo(d,e,o){const t=new Map,n=[];for(const h of d.fences??[]){const m=Math.hypot(h.x1-h.x0,h.z1-h.z0),a=Math.max(1,Math.ceil(m/lo));for(let g=0;g<=a;g++){const[S,k]=[h.x0+(h.x1-h.x0)*g/a,h.z0+(h.z1-h.z0)*g/a];t.set(`${S.toFixed(2)},${k.toFixed(2)}`,[S,k]),g<a&&n.push({x:S+(h.x1-h.x0)/a/2,z:k+(h.z1-h.z0)/a/2,length:m/a,alongX:h.z0===h.z1})}}const i=o(fo()),p=o(e.patch(new U({map:i,vertexColors:!0}),{})),u=(h,m)=>Y(d,h,m,h,m),r=new Ft,l=o(new Se(o(ct(we.w,we.h,we.w)),p,t.size));[...t.values()].forEach(([h,m],a)=>{const g=.94+P(Math.round(h*4),Math.round(m*4),17)*.14;r.position.set(h,u(h,m)+we.h*g/2-.04,m),r.rotation.set(0,0,(P(Math.round(h*4),Math.round(m*4),19)-.5)*.06),r.scale.set(1,g,1),r.updateMatrix(),l.setMatrixAt(a,r.matrix)});const f=o(new Se(o(ct(1,.13,.08)),p,n.length*Pe.length));n.forEach((h,m)=>Pe.forEach((a,g)=>{r.position.set(h.x,u(h.x,h.z)+a,h.z),r.rotation.set(0,h.alongX?0:Math.PI/2,(P(m,g,23)-.5)*.05),r.scale.set(h.length+.06,1,1),r.updateMatrix(),f.setMatrixAt(m*Pe.length+g,r.matrix)}));for(const h of[l,f])h.computeBoundingSphere(),h.layers.enable(ne);return[l,f]}const ve=.45,ho=.03,Ae=13,mo=.45,po=.42;class ye{constructor(){x(this,"pos",[]);x(this,"uv",[]);x(this,"shade",[]);x(this,"index",[])}add(e,o,t){const n=this.pos.length/3;for(let i=0;i<4;i++)this.pos.push(...e[i]),this.uv.push(...o[i]),this.shade.push(t[i],t[i],t[i]);this.index.push(n,n+1,n+2,n,n+2,n+3)}geometry(){const e=new Pt;return e.setAttribute("position",new Re(this.pos,3)),e.setAttribute("uv",new Re(this.uv,2)),e.setAttribute("color",new Re(this.shade,3)),e.setIndex(this.index),e}}function go(d){const e=new Uint8Array(d.kind.length).fill(Ae+1);let o=[];d.kind.forEach((t,n)=>{t!==B&&(e[n]=0,o.push(n))});for(let t=1;t<=Ae&&o.length;t++){const n=[];for(const i of o){const p=i%d.cols,u=Math.floor(i/d.cols);for(const[r,l]of[[1,0],[-1,0],[0,1],[0,-1]]){const f=p+r,h=u+l;if(f<0||h<0||f>=d.cols||h>=d.rows)continue;const m=h*d.cols+f;e[m]<=t||(e[m]=t,n.push(m))}}o=n}return e}const ft=6;function wo(d){const{cols:e,rows:o}=d,t=e*o,n=new Float32Array(t).fill(ft);for(let u=0;u<o;u++)for(let r=0;r<e;r++){const l=u*e+r;if(d.kind[l]!==I&&!d.bridge[l]){n[l]=0;continue}if(d.kind[l]===I){const f=d.waterY[l];(r>0&&d.kind[l-1]===I&&Math.abs(d.waterY[l-1]-f)>.2||r+1<e&&d.kind[l+1]===I&&Math.abs(d.waterY[l+1]-f)>.2||u>0&&d.kind[l-e]===I&&Math.abs(d.waterY[l-e]-f)>.2||u+1<o&&d.kind[l+e]===I&&Math.abs(d.waterY[l+e]-f)>.2)&&(n[l]=0)}}const i=Math.SQRT2;for(let u=0;u<o;u++)for(let r=0;r<e;r++){const l=u*e+r;let f=n[l];r>0&&(f=Math.min(f,n[l-1]+1)),u>0&&(f=Math.min(f,n[l-e]+1)),r>0&&u>0&&(f=Math.min(f,n[l-e-1]+i)),r+1<e&&u>0&&(f=Math.min(f,n[l-e+1]+i)),n[l]=f}for(let u=o-1;u>=0;u--)for(let r=e-1;r>=0;r--){const l=u*e+r;let f=n[l];r+1<e&&(f=Math.min(f,n[l+1]+1)),u+1<o&&(f=Math.min(f,n[l+e]+1)),r+1<e&&u+1<o&&(f=Math.min(f,n[l+e+1]+i)),r>0&&u+1<o&&(f=Math.min(f,n[l+e-1]+i)),n[l]=f}const p=new Uint8Array(new ArrayBuffer(t*4));for(let u=0;u<t;u++){const r=Math.round(Math.min(1,n[u]/ft)*255);p[u*4]=r,p[u*4+1]=r,p[u*4+2]=r,p[u*4+3]=255}return p}function vo(d,e,o){var qe;const{cols:t,rows:n,def:i}=d,p=new dt,u=[],r=s=>(u.push(s),s),l=(s,c)=>s<0||c<0||s>=t||c>=n?B:d.kind[c*t+s],f=(s,c)=>d.wallTiles[d.wall[Math.max(0,Math.min(n-1,c))*t+Math.max(0,Math.min(t-1,s))]],h=go(d),m=s=>s-t/2,a=s=>s-n/2,g=(s,c)=>c*(t+1)+s,S=(t+1)*(n+1),k=new Float32Array(S),T=new Float32Array(S);for(let s=1;s<n;s++)for(let c=1;c<t;c++){const b=[[c-1,s-1],[c,s-1],[c-1,s],[c,s]],M=b.map(([v,z])=>l(v,z));if(M.every(v=>v===M[0])||b.some(([v,z])=>l(v,z)===B&&tt(f(v,z)).crisp)||b.some(([v,z])=>d.bridge[z*t+v]||Y(i,m(v)+.5,a(z)+.5,m(c),a(s))!==0))continue;let A=0,C=0,_=0;const y=(v,z,W)=>{v&&(A+=z,C+=W,_++)};y(M[0]!==M[1],0,-1),y(M[2]!==M[3],0,1),y(M[0]!==M[2],-1,0),y(M[1]!==M[3],1,0);const w=g(c,s);k[w]=(_?A/_:0)*.55+(P(c,s,3)-.5)*.3,T[w]=(_?C/_:0)*.55+(P(c,s,5)-.5)*.3}const F=(s,c)=>m(s)+k[g(s,c)],E=(s,c)=>a(c)+T[g(s,c)],R=new Float32Array(S);for(let s=0;s<=t;s++){let c=99;for(let b=0;b<=n;b++){b>0&&(c=l(s-1,b-1)!==B||l(s,b-1)!==B?0:c+1);const M=[[s-1,b-1],[s,b-1],[s-1,b],[s,b]].filter(([_,y])=>l(_,y)===B).map(([_,y])=>tt(f(_,y)));if(!M.length)continue;const A=Math.min(...M.map(_=>_.height)),C=M.some(_=>_.crisp)?0:(P(s,b,11)-.5)*Math.min(1.1,A*.35);R[g(s,b)]=Math.max(.3,Math.min(A+C,mo+c*po+(P(s,b,13)-.5)*.12))}}const D=new ye,X=new ye,re=new ye,V=new Map,he=new Map,G=new Map,le=new Map,_e=(s,c)=>s.get(c)??s.set(c,new ye).get(c),Ge=(s,c)=>[(s+t/2)/t,1-(c+n/2)/n];for(let s=0;s<n;s++)for(let c=0;c<t;c++){const b=s*t+c,M=d.kind[b],A=[[c,s],[c,s+1],[c+1,s+1],[c+1,s]],C=M===I||d.bridge[b]===1;if(!C&&(M===oe||h[b]<=3)){const y=(w,v)=>M===oe?Y(i,m(c)+.5,a(s)+.5,w,v):0;D.add(A.map(([w,v])=>[F(w,v),y(m(w),a(v)),E(w,v)]),A.map(([w,v])=>Ge(F(w,v),E(w,v))),[1,1,1,1])}d.bridge[b]&&X.add(A.map(([y,w])=>[m(y),ho,a(w)]),A.map(([y,w])=>Ge(m(y),a(w))),[1,1,1,1]);let _=C?d.waterY[b]:NaN;if(!C){for(const[y,w]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])if(l(c+y,s+w)===I){const v=d.waterY[(s+w)*t+c+y],z=M===oe?Y(i,m(c)+.5,a(s)+.5,m(c)+.5,a(s)+.5):0;v<z-.05&&(_=Number.isNaN(_)?v:Math.min(_,v))}}if(!Number.isNaN(_)){const y=_;_e(G,y).add(A.map(([j,q])=>[m(j),y,a(q)]),A.map(([j,q])=>[m(j)/O,-a(q)/O]),[1,1,1,1]);const w=le.get(y),v=m(c)+i.originX,z=m(c+1)+i.originX,W=a(s)+i.originZ,Z=a(s+1)+i.originZ;w?(v<w.minX&&(w.minX=v),z>w.maxX&&(w.maxX=z),W<w.minZ&&(w.minZ=W),Z>w.maxZ&&(w.maxZ=Z)):le.set(y,{minX:v,maxX:z,minZ:W,maxZ:Z})}if(M===B&&h[b]<=Ae){const y=Math.max(.25,1-Math.max(0,h[b]-2)*.09);_e(he,f(c,s)).add(A.map(([w,v])=>[F(w,v),R[g(w,v)],E(w,v)]),A.map(([w,v])=>[F(w,v)/O,-E(w,v)/O]),[y,y,y,y])}for(const[y,w,v,z]of[[c,s+1,[c,s+1],[c+1,s+1]],[c+1,s,[c+1,s],[c+1,s+1]]]){const W=l(y,w);if(M===B==(W===B))continue;const[Z,j,q,ce]=M===B?[c,s,y,w]:[y,w,c,s],me=f(Z,j),J=l(q,ce)===I?d.waterY[ce*t+q]-ve:0,K=w!==s,ge=K&&M===B?1:K?.5:.74,[Ce,ze,Le,Fe]=[F(v[0],v[1]),E(v[0],v[1]),F(z[0],z[1]),E(z[0],z[1])],[Ke,$e]=[R[g(v[0],v[1])],R[g(z[0],z[1])]],Ve=(K?Ce:ze)/O,Qe=(K?Le:Fe)/O;_e(V,me).add([[Ce,J,ze],[Le,J,Fe],[Le,$e,Fe],[Ce,Ke,ze]],[[Ve,J/O],[Qe,J/O],[Qe,$e/O],[Ve,Ke/O]],[ge*.62,ge*.62,ge,ge])}}const de=(s,c,b,M,A,C,_,y,w)=>{const v=(s===b?c:s)/O,z=(s===b?M:b)/O;re.add([[s,_,c],[b,y,M],[b,C,M],[s,A,c]],[[v,_/O],[z,y/O],[z,C/O],[v,A/O]],[w*.62,w*.62,w,w])};for(const s of Et(d)){if(d.kind[s.a]===I||d.kind[s.b]===I)continue;const c=s.z0===s.z1&&s.a0+s.a1>s.b0+s.b1;de(s.x0,s.z0,s.x1,s.z1,Math.max(s.a0,s.b0),Math.max(s.a1,s.b1),Math.min(s.a0,s.b0),Math.min(s.a1,s.b1),c?1:.72)}for(let s=0;s<n;s++)for(let c=0;c<t;c++)if(l(c,s)===oe)for(const[b,M,A,C]of[[0,1,[c,s+1],[c+1,s+1]],[0,-1,[c,s],[c+1,s]],[1,0,[c+1,s],[c+1,s+1]],[-1,0,[c,s],[c,s+1]]]){if(l(c+b,s+M)!==B)continue;const _=Y(i,m(c)+.5,a(s)+.5,m(A[0]),a(A[1])),y=Y(i,m(c)+.5,a(s)+.5,m(C[0]),a(C[1])),w=Math.min(_,R[g(A[0],A[1])]),v=Math.min(y,R[g(C[0],C[1])]);_-w+y-v>.05&&de(F(A[0],A[1]),E(A[0],A[1]),F(C[0],C[1]),E(C[0],C[1]),_,y,w,v,M>0?1:.72)}for(let s=0;s<n;s++)for(let c=0;c<t;c++)for(const[b,M,A,C]of[[c,s+1,[c,s+1],[c+1,s+1]],[c+1,s,[c+1,s],[c+1,s+1]]]){if(b>=t||M>=n)continue;const _=s*t+c,y=M*t+b,w=d.kind[_]===I||d.bridge[_]===1,v=d.kind[y]===I||d.bridge[y]===1,z=[F(A[0],A[1]),E(A[0],A[1]),F(C[0],C[1]),E(C[0],C[1])];if(w&&v){const K=Math.max(d.waterY[_],d.waterY[y]),pe=Math.min(d.waterY[_],d.waterY[y]);K-pe>.2&&de(...z,K-.06,K-.06,pe-ve,pe-ve,M!==s?1:.7);continue}if(w===v||d.kind[w?y:_]!==oe)continue;const[W,Z,j]=w?[y,b,M]:[_,c,s],q=w?_:y,ce=Y(i,m(Z)+.5,a(j)+.5,m(A[0]),a(A[1])),me=Y(i,m(Z)+.5,a(j)+.5,m(C[0]),a(C[1])),J=Math.min(d.waterY[q]-ve,Math.min(ce,me)-.1);de(...z,ce,me,J,J,M!==s&&W===_?.9:.62)}const ee=(s,c)=>{const b=new $(r(s.geometry()),c);return p.add(b),b},Ue=r(e.patch(new U({map:r(pt(Rt(d))),side:ue}),{ground:!0})),Ye=[ee(D,Ue)];if(X.index.length){const s=ee(X,Ue);s.layers.enable(ne),Ye.push(s)}const te=[],ke=(s,c)=>r(e.patch(new U({map:r(Tt(s,c)),vertexColors:!0,side:ue}),{cutaway:!0}));for(const[s,c]of V){const b=ee(c,ke(s,"face"));b.layers.enable(ne),te.push(b)}for(const[s,c]of he)te.push(ee(c,ke(s,"top")));if(re.index.length){const s=ee(re,ke(i.wall==="hedge"?"stone_wall":i.wall==="forest"?"mossy_rock":i.wall,"face"));s.layers.enable(ne),te.push(s)}const He=[],Ze=[];if(G.size){const s=r(new Ne(wo(d),t,n,Xe));s.magFilter=Me,s.minFilter=Me,s.wrapS=ot,s.wrapT=ot,s.needsUpdate=!0;const c=[i.originX-t/2,i.originZ-n/2],b=[t,n],M=(o==null?void 0:o.mirrorShare)??0;for(const[A,C]of G){const _=le.get(A),y=o!=null&&o.renderer&&M>0&&_?r(new It(o.renderer,{y:A,bounds:_,spread:.06},M)):null;y&&Ze.push(y);const w=r(e.waterMaterial(i,{mirror:y,shoreTex:s,floorOrigin:c,floorSize:b})),v=ee(C,w);v.renderOrder=1,v.userData.waterY=A,He.push(v)}}const Q=[];for(let s=0;s<n;s++)for(let c=0;c<t;c++)d.bridge[s*t+c]&&(l(c,s-1)===I&&Q.push([m(c)+.5,a(s)+.06,!0]),l(c,s+1)===I&&Q.push([m(c)+.5,a(s)+.94,!0]),l(c-1,s)===I&&Q.push([m(c)+.06,a(s)+.5,!1]),l(c+1,s)===I&&Q.push([m(c)+.94,a(s)+.5,!1]));if(Q.length){const s=r(e.patch(new U({color:9069632}),{})),c=r(e.patch(new U({color:5913894}),{})),b=[[r(new ie(1,.08,.08)),s,.62],[r(new ie(1,.06,.06)),s,.34],[r(new ie(.12,.72,.12)),c,.36],[r(new ie(1,.2,.12)),c,-.08]],M=new gt;for(const[A,C,_]of b){const y=r(new Se(A,C,Q.length));Q.forEach(([w,v,z],W)=>y.setMatrixAt(W,(z?M.identity():M.makeRotationY(Math.PI/2)).setPosition(w,_,v))),y.computeBoundingSphere(),y.layers.enable(ne),p.add(y),te.push(y)}}if((qe=i.fences)!=null&&qe.length)for(const s of uo(i,e,r))p.add(s),te.push(s);const je=[];for(let s=0;s<n;s++)for(let c=0;c<t;c++){const b=s*t+c;if(d.kind[b]!==B||h[b]>Ae)continue;let M=0;for(;M<16&&l(c,s-1-M)===B;)M++;const A=(R[g(c,s)]+R[g(c+1,s)]+R[g(c,s+1)]+R[g(c+1,s+1)])/4;je.push({x:m(c)+.5+i.originX,y:A,z:a(s)+.5+i.originZ,room:M,wall:f(c,s),edge:h[b]})}return p.position.set(i.originX,0,i.originZ),p.updateMatrixWorld(!0),{group:p,walkable:Ye,water:He,solid:te,mirrors:Ze,perches:je,dispose:()=>{p.removeFromParent();for(const s of u)s.dispose()}}}const yo={glow:.58,cap:1.12},bo=1500;function Te(d,e,o){const t=new Uint8Array(d*e*4);for(let i=0;i<e;i++)for(let p=0;p<d;p++){const u=Math.max(0,Math.min(1,o((p+.5)/d,(i+.5)/e)));t.fill(255,(i*d+p)*4,(i*d+p)*4+3),t[(i*d+p)*4+3]=Math.round(Math.round(u*14)/14*255)}const n=new Ne(t,d,e,Xe);return n.magFilter=We,n.minFilter=Me,n.needsUpdate=!0,n}const De={conifer:{aspect:.648,height:7.2,sway:.14},oak:{aspect:1.041,height:6,sway:.16},birch:{aspect:.706,height:6.4,sway:.18},maple:{aspect:1.013,height:5.8,sway:.16},sapling:{aspect:.619,height:3.2,sway:.14},bush:{aspect:1.392,height:1.5,sway:.05},blossom:{aspect:1.373,height:1.5,sway:.05},boulder:{aspect:1.51,height:1.5},rock_pillar:{aspect:.711,height:2.4},rock_pile:{aspect:1.863,height:1.3},crystal_cyan:{aspect:.688,height:2.4,glow:.95},crystal_violet:{aspect:1.273,height:1.9,glow:.95},stalagmite:{aspect:.812,height:2.6},ruin_column:{aspect:.458,height:3},giant_trunk:{aspect:1.01,height:9.5},giant_tree:{aspect:1.064,height:8.5,sway:.12}},xe={forest:{tall:["conifer","conifer","oak","oak","birch","maple"],low:["bush","bush","blossom","boulder","sapling"],edge:.5,deep:.3},hedge:{tall:["oak","birch","oak","sapling"],low:["blossom","bush"],edge:.1,deep:.2},mossy_rock:{tall:["conifer","birch","oak"],low:["boulder","bush","sapling"],edge:.32,deep:.26},giant_root:{tall:["giant_tree","giant_trunk","conifer"],low:["boulder","bush"],edge:.16,deep:.12},rock_brown:{tall:["rock_pillar","rock_pile"],low:["rock_pile"],edge:.13,deep:.03},rock_blue:{tall:["crystal_cyan","crystal_violet","stalagmite","stalagmite"],low:["stalagmite","crystal_cyan"],edge:.12,deep:.03},cave_blue:{tall:["stalagmite","stalagmite","crystal_cyan"],low:["stalagmite"],edge:.12,deep:.03},ruin_brick:{tall:["ruin_column"],low:["ruin_column"],edge:.07,deep:.02}},wt=d=>`./assets/maps/life-common/${d}.webp`,So=d=>d.floors.flatMap(e=>e.wallTiles).flatMap(e=>xe[e]?[...xe[e].tall,...xe[e].low]:[]).map(wt);class Ao{constructor(e,o,t,n,i,p,u,r){x(this,"light");x(this,"particles");x(this,"floors");x(this,"lit",new WeakSet);x(this,"owned",[]);x(this,"halo",this.own(Te(32,32,(e,o)=>(1-Math.hypot(e-.5,o-.5)*2)**2)));x(this,"shaft",this.own(Te(24,48,(e,o)=>Math.sin(Math.PI*e)**1.6*Math.min(1,o*2.2)*(1-o*.35))));x(this,"ring",this.own(Te(48,48,(e,o)=>{const t=Math.hypot(e-.5,o-.5)*2;return Math.max(0,1-Math.abs(t-.8)*9)+Math.max(0,1-Math.abs(t-.5)*14)*.7+Math.max(0,.35-t*.4)})));x(this,"plane",this.own(new Oe(1,1)));x(this,"standing",this.own(new Oe(1,1).translate(0,.5,0)));x(this,"plantMats",new Map);x(this,"textureLoader",new Dt);x(this,"labels",[]);x(this,"pulsing",[]);x(this,"armed",!1);x(this,"askedAt",0);x(this,"newcomerDirty",!0);x(this,"lastSceneChildren",-1);x(this,"deviceW",1);x(this,"deviceH",1);x(this,"air",new L);x(this,"index",-1);x(this,"gulls",[]);x(this,"boarding");this.scene=e,this.layout=o,this.fieldId=t,this.preset=i,this.renderer=p,this.heightAt=u,this.light=new to(i.lamps),this.floors=o.floors.map(()=>{}),this.particles=new ro(e,i.particles);for(const l of o.warps)for(const[f,h]of[[l.a,l.labelA],[l.b,l.labelB]]){const m=document.createElement("div");m.className="field-warp-label",m.textContent=h,m.addEventListener("click",()=>r(f.x,f.z)),n.appendChild(m);const a=f.landZ<f.z;this.labels.push({el:m,x:f.x,y:u(f.x,f.z)+(a?.3:2.9),z:f.z+(a?1.5:0),floor:st(o,f.x,f.z)})}}own(e){return this.owned.push(e),e}get current(){return this.floors[this.index]}get mood(){return this.layout.floors[Math.max(0,this.index)].def.mood}hourOf(e){var o;return(o=this.floors[this.index])!=null&&o.look.openSky?e:Yt}floorAt(e,o){return st(this.layout,e,o)}enterAt(e,o){var u;const t=this.floorAt(e,o);if(t<0||t===this.index)return;this.index=t,this.armed=!1,this.askedAt=0;const n=(u=this.floors)[t]??(u[t]=this.build(this.layout.floors[t]));this.floors.forEach((r,l)=>{if(r){r.group.visible=l===t;for(const f of r.extras)f.visible=l===t}}),this.light.setFloor(this.layout.floors[t].def,n.look);const{def:i}=this.layout.floors[t],p=Object.entries(n.look.sources??{}).map(([r,l])=>[r,l.map(([f,h])=>({x:f+i.originX,z:h+i.originZ}))]);this.particles.setKinds(i.particles??[],new Map(p)),this.newcomerDirty=!0}markMaterialsDirty(){this.newcomerDirty=!0}resize(e,o){this.deviceW=Math.max(1,Math.round(e)),this.deviceH=Math.max(1,Math.round(o));for(const t of this.floors)if(t)for(const n of t.mirrors)n.resize(this.deviceW,this.deviceH)}drawMirrors(e){if(this.preset.mirror<=0)return;const o=this.current;if(!(o!=null&&o.mirrors.length))return;const t=this.light.shared.uCutaway;for(const n of o.mirrors)n.render(this.scene,e,null,{cutawayUniform:t})}patch(e,o){return this.lit.has(e)?e:(this.lit.add(e),this.light.patch(e,o))}lightNewcomers(){const e=this.scene.children.length;!this.newcomerDirty&&e===this.lastSceneChildren||(this.newcomerDirty=!1,this.lastSceneChildren=e,this.scene.traverse(o=>{const t=o.material;if(t)for(const n of Array.isArray(t)?t:[t])!(n instanceof U)||this.lit.has(n)||this.patch(n,n.blending===Be?{unlit:!0}:n.map?yo:{})}))}pickBoat(e){const o=this.boarding;return o!=null&&o.ship.visible&&e.intersectObject(o.ship,!1).length?o:null}build(e){var u;const o=Xt[`${this.fieldId}/${e.def.id}`]??{},t=vo(e,this.light,{renderer:this.renderer,mirrorShare:this.preset.mirror});for(const r of t.mirrors)r.resize(this.deviceW,this.deviceH);this.scene.add(t.group);const n={...t,look:o,extras:[]},i=r=>(this.scene.add(r),n.extras.push(r),r);if(this.fieldId==="solaris_fishing"&&["f1","sea"].includes(e.def.id)){const r=i(Nt(e.def.id==="sea"));r.position.x+=e.def.originX,r.position.z+=e.def.originZ;const l=(u=this.layout.warps.find(f=>f.id==="coastal_ferry"))==null?void 0:u.a;if(l&&e.def.id==="f1"&&(this.boarding={ship:r,x:l.x,z:l.z}),this.own(r.geometry),this.own(this.patch(r.material,{})),e.def.id==="sea"){const f=this.own(new be(.085,.84,4)),h=this.own(this.patch(new U({color:16774884}),{}));for(let m=0;m<6;m++)this.gulls.push(i(new $(f,h)))}}e.def.id!=="sea"&&this.plant(t,i);const p=(r,l,f,h)=>{const m=this.own(new U({map:r,color:l,transparent:!0,opacity:f,depthWrite:!1,blending:Be,fog:!1,side:ue}));return this.pulsing.push({mat:m,base:f,phase:this.pulsing.length*1.7,by:h}),m};for(const r of e.def.lights??[]){const l=r.x+e.def.originX,f=r.z+e.def.originZ,h=Math.min(5,r.r*.62),m=i(new $(this.plane,p(this.halo,r.color,.26*Math.min(1.3,r.i??1),"lamp")));m.position.set(l,r.y??this.heightAt(l,f)+1.6,f+.12),m.scale.set(h,h,1),m.renderOrder=4}if(o.beams){const r=[];for(let l=0;r.length<o.beams&&l<o.beams*40;l++){const f=Math.floor(P(l,1,77)*e.cols),h=Math.floor(P(l,2,77)*e.rows);if(e.kind[h*e.cols+f]!==oe)continue;const m=e.minX+f+.5,a=e.minZ+h+.5;r.every(([g,S])=>Math.hypot(g-m,S-a)>5)&&r.push([m,a])}r.forEach(([l,f],h)=>{const m=i(new $(this.standing,p(this.shaft,o.beamColor??"#fff0c0",.17,"sun")));m.position.set(l,this.heightAt(l,f),f),m.rotation.z=-.32,m.scale.set(1.6+P(h,3,77)*1.8,9.5,1),m.renderOrder=5})}for(const r of this.layout.warps)for(const l of[r.a,r.b]){if(this.floorAt(l.x,l.z)!==this.layout.floors.indexOf(e))continue;const f=this.heightAt(l.x,l.z),h=i(new $(this.plane,p(this.ring,"#ffd98a",.85)));h.rotation.x=-Math.PI/2,h.position.set(l.x,f+.03,l.z),h.scale.set(2.5,2.5,1),h.renderOrder=3;const m=i(new $(this.standing,p(this.shaft,"#ffe2a0",.42)));m.position.set(l.x,f,l.z),m.scale.set(2,4.2,1),m.renderOrder=5}return n}plantMat(e){const o=this.plantMats.get(e);if(o)return o;const t=this.own(this.textureLoader.load(Ot(wt(e))));t.colorSpace=mt,t.magFilter=We;const{sway:n,glow:i}=De[e],p=this.own(this.patch(new U({map:t,alphaTest:.35,side:ue}),{sway:n,glow:i,cutaway:!0}));return this.plantMats.set(e,p),p}plant(e,o){const t=new Map;for(const n of e.perches){const i=xe[n.wall];if(!i)continue;const[p,u]=[Math.round(n.x*2),Math.round(n.z*2)];if(P(p,u,41)>(n.edge<=2?i.edge:this.preset.particles<.5?i.deep*.6:i.deep))continue;const l=.7+n.room*.44,f=l>2.6?i.tall:i.low,h=f[Math.floor(P(p,u,53)*f.length)],m=Math.min(De[h].height,l)*(.8+P(p,u,43)*.35),a=m*De[h].aspect*(P(p,u,47)>.5?-1:1),g=new gt().makeScale(a,m,1).setPosition(n.x+(P(p,u,59)-.5)*.7,n.y-.15,n.z+(P(p,u,61)-.5)*.7);t.set(h,[...t.get(h)??[],g])}for(const[n,i]of t){i.sort((u,r)=>r.elements[14]-u.elements[14]);const p=this.own(new Se(this.standing,this.plantMat(n),i.length));i.forEach((u,r)=>p.setMatrixAt(r,u)),p.computeBoundingSphere(),p.layers.enable(ne),o(p)}}stepInto(e,o){const t=it(this.layout,e,o),n=t?Math.hypot(e-t.from.x,o-t.from.z):1/0;return(n>nt+.35||this.askedAt&&performance.now()-this.askedAt>bo)&&(this.armed=!0),!t||n>nt||!this.armed?null:(this.armed=!1,this.askedAt=performance.now(),t.id)}seesThrough(e,o){return this.light.seesThrough(e,o)}exitOf(e,o,t){var n;return((n=it(this.layout,o,t,e))==null?void 0:n.to)??null}update(e,o,t){for(let u=0;u<this.gulls.length;u++){const r=this.gulls[u];if(!r.visible)continue;const l=u>>1,f=u%2?1:-1,h=e*.21+l*.63;r.position.set(13*Math.cos(h)+f*.38,1.7+.32*Math.cos(h*5)+l*.36,this.layout.floors[this.index].def.originZ-9+4*Math.sin(h)),r.rotation.z=f*(-Math.PI/2+.38*Math.sin(e*5+l))}this.lightNewcomers();const n=this.hourOf(t);this.light.update(e,o,n.ambient,{key:n.key,lamps:1-n.night*.4,lantern:n.night*.3,glow:1-n.night*.4});const i=this.mood;this.air.set(i.key).multiplyScalar(.35+i.keyStrength*.65).multiply(n.key),this.particles.update(e,o,this.air);const p={sun:1-n.night,lamp:1+n.night*.8};for(const u of this.pulsing)u.mat.opacity=u.base*(u.by?p[u.by]:1)*(.86+.14*Math.sin(e*1.6+u.phase))}projectOverlay(e,o,t,n){for(const i of this.labels){const u=i.floor===this.index&&Math.hypot(n.x-i.x,n.z-i.z)<Bt*5?e(i.x,i.y,i.z,o,t):null,r=!!u;if(i.vis!==r&&(i.vis=r,i.el.style.visibility=r?"visible":"hidden"),u){const l=`translate3d(${u.sx.toFixed(1)}px, ${u.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;i.tx!==l&&(i.tx=l,i.el.style.transform=l)}}}dispose(){for(const e of this.floors){e==null||e.dispose();for(const o of(e==null?void 0:e.extras)??[])o.removeFromParent()}this.particles.dispose(),this.light.dispose();for(const e of this.owned)e.dispose();for(const e of this.labels)e.el.remove()}}export{Ut as D,at as F,to as a,ro as b,Ao as c,Te as g,So as p};
