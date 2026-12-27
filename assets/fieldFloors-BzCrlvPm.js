var xt=Object.defineProperty;var bt=(f,e,o)=>e in f?xt(f,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):f[e]=o;var y=(f,e,o)=>bt(f,typeof e!="symbol"?e+"":e,o);import{aQ as ke,K as Mt,d as Ge,P as St,b1 as At,b2 as de,V as $,f as C,b3 as _t,Q as pt,m as me,U as re,b4 as zt,b5 as G,aR as Ue,a9 as kt,G as Ae,Z as gt,b6 as Ct,j as We,b7 as ot,aM as Xe,Y as Lt,h as ae,o as Ft,N as Ye,M as q,b8 as Rt,aL as _e,b9 as P,ba as wt,B as he,a1 as Et,bb as D,bc as st,bd as I,be as ie,bf as T,bg as It,bh as Pt,bi as it,aO as vt,q as Tt,aP as Te,a_ as Dt,bj as nt,ac as Ot,ae as Nt,bk as at,bl as rt,bm as Bt}from"./index-DYN3mXgK.js";const te=1,Wt=.15,lt=-1e4,ee=new At,X=new de,ct=new de,W=new $,Xt=`
uniform sampler2D uMirror;
vec3 mirrored(vec4 clip, vec2 off) {
  // Stored the way a screen shows it, see PlanarMirror.
  return sRGBTransferEOTF(texture2D(uMirror, clamp(clip.xy / clip.w * vec2(0.5, -0.5) + 0.5 + off, 0.002, 0.998))).rgb;
}
`;function Gt(f,e,o,t){const{y:i,spread:n}=e;if("bounds"in e){const{minX:h,maxX:m,minZ:p,maxZ:S}=e.bounds;if(p>=f.position.z-.5)return null;const k=Math.min(p,f.position.z-.5),F=Math.min(S,f.position.z-.5);let O=1/0,R=-1/0,L=1/0,E=-1/0;for(const pe of[h,m])for(const ce of[k,F])W.set(pe,i,ce).project(f),W.x<O&&(O=W.x),W.x>R&&(R=W.x),W.y<L&&(L=W.y),W.y>E&&(E=W.y);if(R<-1||O>1||E<-1||L>1)return null;const U=Math.floor(Math.max(0,.5+O*.5-n)*o),Y=Math.ceil(Math.min(1,.5+R*.5+n)*o),V=Math.floor(Math.max(0,.5-E*.5-n)*t),le=Math.ceil(Math.min(1,.5-L*.5+n)*t);return Y<=U||le<=V?null:{x:U,y:V,w:Y-U,h:le-V}}const{far:d,near:l}=e,a=h=>.5-W.set(f.position.x,i,Math.min(h,f.position.z-1)).project(f).y/2,c=Math.floor(Math.max(0,Math.min(1,a(d)-n))*t),u=Math.ceil(Math.max(0,Math.min(1,a(l)+n))*t);return{x:0,y:c,w:o,h:Math.max(1,u-c)}}class Ut{constructor(e,o,t){y(this,"blank",new ke(new Uint8Array([0,0,0,255]),1,1));y(this,"target",new Mt(1,1,{colorSpace:Ge,stencilBuffer:!1}));y(this,"camera",new St);y(this,"uniforms",{uMirror:{value:this.blank},uSkin:{value:lt}});this.renderer=e,this.at=o,this.share=t,this.target.isXRRenderTarget=!0,this.target.scissorTest=!0,this.blank.needsUpdate=!0,this.camera.layers.set(te),this.camera.matrixAutoUpdate=!0}resize(e,o){this.target.setSize(Math.max(1,Math.round(e*this.share)),Math.max(1,Math.round(o*this.share)))}render(e,o,t,i){const n=Gt(o,this.at,this.target.width,this.target.height);if(!n)return!1;const{renderer:d,camera:l,uniforms:a}=this,{y:c}=this.at;l.position.set(o.position.x,2*c-o.position.y,o.position.z),l.rotation.set(-o.rotation.x,0,0),l.updateMatrixWorld(),l.projectionMatrix.copy(o.projectionMatrix),this.cutBelow(),this.target.scissor.set(n.x,n.y,n.w,n.h);const u=t?t.position.y:0;t&&(t.position.y=l.position.y,t.updateMatrixWorld());const h=i!=null&&i.cutawayUniform?i.cutawayUniform.value:0;i!=null&&i.cutawayUniform&&(i.cutawayUniform.value=0),a.uSkin.value=c+Wt,a.uMirror.value=this.blank;const m=d.getRenderTarget();try{d.setRenderTarget(this.target),d.clear(),d.render(e,l)}finally{d.setRenderTarget(m),a.uMirror.value=this.target.texture,a.uSkin.value=lt,i!=null&&i.cutawayUniform&&(i.cutawayUniform.value=h),t&&(t.position.y=u,t.updateMatrixWorld())}return!0}cutBelow(){ee.normal.set(0,1,0),ee.constant=-this.at.y,ee.applyMatrix4(this.camera.matrixWorldInverse);const e=this.camera.projectionMatrix.elements;X.set(ee.normal.x,ee.normal.y,ee.normal.z,ee.constant),ct.set((Math.sign(X.x)+e[8])/e[0],(Math.sign(X.y)+e[9])/e[5],-1,(1+e[10])/e[14]),X.multiplyScalar(2/X.dot(ct)),e[2]=X.x,e[6]=X.y,e[10]=X.z+1,e[14]=X.w}dispose(){this.target.dispose(),this.blank.dispose()}}const Yt={"solaris_mine/f1":{lantern:.55,lanternColor:"#ffb566"},"solaris_mine/f2":{lantern:.35,lanternColor:"#9fd8ff",caustics:.5,causticColor:"#4fe3ff"},"solaris_mine/f3":{lantern:.4,lanternColor:"#ffe0a0",beams:14,beamColor:"#ffd27a"},"solaris_lumber/f1":{openSky:!0,lantern:0,canopy:.85,beams:26,beamColor:"#ffe9a8",sources:{sawdust:[[-5,-20]]}},"solaris_lumber/f2":{lantern:.35,lanternColor:"#b4ffe6",canopy:.5,beams:8,beamColor:"#7ff5d0"},"solaris_fishing/f1":{openSky:!0,lantern:0,clouds:.35,caustics:.16,causticColor:"#fff4c8",beams:8,beamColor:"#fff2c4",sources:{spray:[[3.5,-13.5],[14.5,-13.5]]}},"solaris_fishing/f2":{lantern:.3,lanternColor:"#bcd8ff",caustics:.75,causticColor:"#5fb4ff",beams:9,beamColor:"#cfe4ff"},"solaris_farm/f1":{openSky:!0,lantern:0,clouds:.45},"solaris_farm/f2":{lantern:.45,lanternColor:"#ffc987",beams:5,beamColor:"#ffdf9a"},"solaris_ranch/f1":{openSky:!0,lantern:0,clouds:.6,beams:7,beamColor:"#fff4cf",sources:{mist:[[-35,-20],[-34.5,4],[-35,22]]}}},N=f=>new C(f),Ht={ambient:N("#dfb8b4"),key:N("#ffae74"),sky:N("#d9805a"),fog:N("#f0a878"),cover:.8},Zt={ambient:N("#c9bfda"),key:N("#ffc3a6"),sky:N("#e0a3a8"),fog:N("#edc4bd"),cover:.75},ue={ambient:N("#6879b2"),key:N("#4a5e96"),sky:N("#121a38"),fog:N("#1d2748"),cover:1};class jt{constructor(){y(this,"ambient",new C(1,1,1));y(this,"key",new C(1,1,1));y(this,"skyOver",new C);y(this,"haze",{color:new C,cover:0});y(this,"warm",0);y(this,"night",0);y(this,"shadow",1)}set(e){const{warm:o,night:t,morning:i}=_t(e),n=i?Zt:Ht;this.warm=o,this.night=t,this.ambient.setRGB(1,1,1).lerp(n.ambient,o).lerp(ue.ambient,t),this.key.setRGB(1,1,1).lerp(n.key,o).lerp(ue.key,t),this.skyOver.copy(n.sky).lerp(ue.sky,t),this.haze.color.copy(n.fog).lerp(ue.fog,t),this.haze.cover=o*n.cover+(ue.cover-o*n.cover)*t,this.shadow=1-.2*o-.35*t}paint(e,o){e.lerp(this.skyOver,this.haze.cover),o.lerp(this.haze.color,this.haze.cover)}}const Kt=new jt,qt=14,De=1e3,$t={canopy:0,clouds:0,caustics:0,causticColor:"#6fd0ff",lantern:.5,lanternColor:"#ffd9a0"},Vt=`
varying vec3 vFieldPos;
uniform float uTime;
#ifdef FIELD_SWAY
uniform float uSway;
#endif
#ifdef FIELD_RIM
varying vec2 vRimSize;
#endif
`,Qt=`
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
`,ft=`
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
`,eo=`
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
`;function to(){const e=new Uint8Array(65536);for(let t=0;t<3;t++){let i=1234+t*777;const n=()=>(i=Math.imul(i,1664525)+1013904223>>>0,i/4294967296),d=new Float32Array(16384);let l=0;for(const[a,c]of[[8,.5],[16,.3],[32,.2]]){const u=Array.from({length:a*a},n);l+=c;for(let h=0;h<128;h++)for(let m=0;m<128;m++){const p=m/128*a,S=h/128*a,k=Math.floor(p),F=Math.floor(S),O=(p-k)**2*(3-2*(p-k)),R=(S-F)**2*(3-2*(S-F)),L=(U,Y)=>u[Y%a*a+U%a],E=(L(k,F)*(1-O)+L(k+1,F)*O)*(1-R)+(L(k,F+1)*(1-O)+L(k+1,F+1)*O)*R;d[h*128+m]+=E*c}}for(let a=0;a<d.length;a++)e[a*4+t]=Math.round(d[a]/l*255)}for(let t=3;t<e.length;t+=4)e[t]=255;const o=new ke(e,128,128,Ue);return o.wrapS=o.wrapT=kt,o.magFilter=o.minFilter=Ae,o.needsUpdate=!0,o}const oo=(f,e)=>({uTime:{value:0},uAmbient:{value:new C(1,1,1)},uKey:{value:new C(0,0,0)},uLampPos:{value:Array.from({length:f},()=>new de(0,-99,0,.01))},uLampColor:{value:Array.from({length:f},()=>new C(0,0,0))},uLampsLit:{value:0},uPlayer:{value:new $},uAir:{value:new de(0,0,0,0)},uCausticColor:{value:new C},uLanternColor:{value:new C},uNoise:{value:e},uCutaway:{value:1},uRoom:{value:new de(-1e4,-1e4,1e4,1e4)},uShift:{value:new re},uRimWay:{value:new re(0,.03)},uRimColor:{value:new C(0,0,0)},uShine:{value:0},uHaze:{value:new C(0,0,0)},uHazeCover:{value:0},uGlowPower:{value:1}}),so=new $,io=new $;class no{constructor(e=qt){y(this,"lampCount");y(this,"noise",to());y(this,"uniforms");y(this,"lamps",[]);y(this,"nearLamps",[]);y(this,"lastSortX",1/0);y(this,"lastSortZ",1/0);y(this,"lampsX",0);y(this,"keyBase",new C);y(this,"lanternBase",0);y(this,"ambientBase",new C);this.lampCount=e,this.uniforms=oo(e,this.noise)}seesThrough(e,o){const t=this.uniforms.uPlayer.value;if(!this.uniforms.uCutaway.value||e.z<=t.z+.25)return!1;const i=so.set(t.x,t.y+1.1,t.z).sub(o),n=io.copy(e).sub(o),d=n.dot(i)/i.dot(i);return d>0&&d<.97&&n.addScaledVector(i,-d).length()<1.55}patch(e,o={}){const t={MAX_LAMPS:String(this.lampCount)};o.cutaway&&(t.FIELD_CUTAWAY=""),o.sway&&(t.FIELD_SWAY=""),o.unlit&&(t.FIELD_UNLIT=""),o.glow&&(t.FIELD_GLOW=""),o.cap&&(t.FIELD_CAP=""),o.rim&&(t.FIELD_RIM=""),o.plain&&(t.FIELD_PLAIN=""),o.far&&(t.FIELD_FAR=""),o.windows&&(t.FIELD_WINDOWS=""),e.defines={...e.defines,...t};const i={uSway:{value:o.sway??0},uGlow:{value:o.glow??0},uCap:{value:o.cap??0}};return e.onBeforeCompile=n=>{Object.assign(n.uniforms,this.uniforms,i),n.vertexShader=Vt+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
${Jt}`).replace("#include <project_vertex>",`#include <project_vertex>
${Qt}`),n.fragmentShader=ft+n.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
${eo}`)},e.customProgramCacheKey=()=>`field:${Object.keys(t).join(",")}`,e}waterMaterial(e,o={}){const t=/cave|rock_blue|ruin|cellar/.test(e.wall),i={MAX_LAMPS:String(this.lampCount)};return o.mirror&&(i.WATER_MIRROR="1"),o.shoreTex&&(i.WATER_SHORE="1"),new pt({defines:i,uniforms:{...zt.fog,...this.uniforms,...o.mirror?o.mirror.uniforms:{},uDeep:{value:new C(t?"#0d3350":"#1f6d8c")},uShallow:{value:new C(t?"#2f8fb0":"#5fc0c8")},uReflectTint:{value:new C(t?"#c2ebff":"#d6f7ff")},uShore:{value:o.shoreTex??null},uFloorOrigin:{value:new re(...o.floorOrigin??[0,0])},uFloorSize:{value:new re(...o.floorSize??[1,1])}},fog:!0,transparent:!0,side:me,vertexShader:`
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
        ${Xt}
        #endif
        ${ft}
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
        }`})}setShift(e,o=0){this.uniforms.uShift.value.set((e%De+De)%De,o)}setMood(e,o={}){const t={...$t,...o};this.ambientBase.set(e.ambient),this.keyBase.set(e.key).multiplyScalar(e.keyStrength),this.uniforms.uAir.value.set(t.canopy,t.clouds,t.caustics,t.lantern),this.lanternBase=t.lantern,this.uniforms.uCausticColor.value.set(t.causticColor),this.uniforms.uLanternColor.value.set(t.lanternColor)}setRim(e,o,t){this.uniforms.uRimWay.value.set(e,o).setLength(t)}setLamps(e){this.lamps=e.map(o=>({def:o,x:o.x,y:o.y,z:o.z,color:new C(o.color),phase:o.x*.37*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}moveLamps(e){this.lampsX=e}get shared(){return this.uniforms}setFloor(e,o={}){this.setMood(e.mood,o),this.uniforms.uRoom.value.set(e.originX-e.w/2-3,e.originZ-e.d/2-3,e.originX+e.w/2+3,e.originZ+e.d/2+3),this.lamps=(e.lights??[]).map((t,i)=>({def:t,x:t.x+e.originX,y:t.y??G(e,t.x,t.z,t.x,t.z)+1.6,z:t.z+e.originZ,color:new C(t.color),phase:i*2.399})),this.lastSortX=1/0,this.lastSortZ=1/0}update(e,o,t,i={}){var a;const n=this.uniforms,d=i.lamps??1;if(n.uTime.value=e,n.uPlayer.value.set(o.x,o.y,o.z),n.uAmbient.value.copy(this.ambientBase).multiply(t),n.uKey.value.copy(this.keyBase).multiply(i.key??t),n.uAir.value.w=this.lanternBase+(i.lantern??0),n.uShine.value=i.shine??0,n.uHazeCover.value=((a=i.haze)==null?void 0:a.cover)??0,i.haze&&n.uHaze.value.copy(i.haze.color),n.uGlowPower.value=i.glow??1,d<.005){n.uLampsLit.value=0;return}let l;if(this.lamps.length<=this.lampCount)l=this.lamps;else{const c=o.x-this.lampsX;if(Math.hypot(c-this.lastSortX,o.z-this.lastSortZ)>.5){this.lastSortX=c,this.lastSortZ=o.z;const u=h=>Math.hypot(h.x-c,(h.z-o.z+4)*.9)-h.def.r*.5;this.nearLamps=[...this.lamps].sort((h,m)=>u(h)-u(m)).slice(0,this.lampCount)}l=this.nearLamps}n.uLampsLit.value=l.length;for(let c=0;c<l.length;c++){const u=l[c],h=u.def.flicker?.88+.08*Math.sin(e*9+u.phase)+.06*Math.sin(e*23.7+u.phase*3):.95+.05*Math.sin(e*1.4+u.phase);n.uLampPos.value[c].set(u.x+this.lampsX,u.y,u.z,u.def.r),n.uLampColor.value[c].copy(u.color).multiplyScalar((u.def.i??1)*h*1.25*d)}}dispose(){this.noise.dispose()}}const ut=new $(30,8,26),ao=new $(8,4,5),ne=12,ro={leaf:[["......3.","...2333.","..22331.",".223312.",".23312..",".1312...","11......"],["........","..2233..",".223333.","12222222",".111111.","........"],[".3......",".3332...",".13322..",".213322.","..21332.","...2131.","......11"],["...3....","..233...","..233...","..123...","..123...","...1...."]],petal:[["..33..",".3443.",".3443.","..32.."],["......",".3443.","..32.."],[".33...","3443..",".3432.","..22.."],["..3...","..43..","..42..","..2..."]],butterfly:[["33...33","3431343",".34143.","..313..",".32123.",".2...2."],[".3...3.",".43134.","..414..","..313..","..212.."],["..3.3..","..414..","..414..","..313..","...1..."],[".3...3.",".43134.","..414..","..313..","..212.."]],dragonfly:[[".44..44.","..4334..","11223331","..4334.."],["........",".443344.","11223331","...33..."],["........","...44...","11223331","..4..4.."],["........",".443344.","11223331","...33..."]],mote:[[".2.","242",".2."],["232","343","232"],[".2.","242",".2."],["...",".3.","..."]],dust:[["3"],["3"],["2"],["2"]],ember:[["33","42"],["34","23"],["3.",".2"],["4"]],sparkle:[["..3..","..4..","34443","..4..","..3.."],[".....","..3..",".343.","..3.."],[".....",".....","..4.."],[".....","..3..",".343.","..3.."]],drop:[["3","3","4","4"],["2","3","4","4"],["3","3","4","4"],["2","3","3","4"]],streak:[["4","4","3","3","3","2","2","2","2","1","1"],["4","3","3","2","2","2","1"],["4","4","3","3","3","2","2","2","1"],["4","3","3","2","2"]],chaff:[["..33","33.."],["3333"],["33..","..33"],[".3",".3","3."]],seed:[[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["..4.4.4",".4444..","4.443.4","..2....",".1....."],[".4.4.4.","4.444.4",".44444.","...3...","...2...","...1..."],["4.4.4..","..4444.","4.344.4","....2..",".....1."]],puff:[["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."]]},ht={leaf_green:{sprite:"leaf",count:46,drift:[.55,-.75,.2],swing:[.7,1.5],px:.032,fps:5,colors:["#7fb84f","#9ccc5e","#5e9a43","#c3d667"]},leaf_autumn:{sprite:"leaf",count:40,drift:[.6,-.7,.22],swing:[.8,1.3],px:.033,fps:5,colors:["#e0892f","#c9552a","#edb53f","#a63d2a"]},petal:{sprite:"petal",count:48,drift:[.8,-.5,.15],swing:[.6,1.7],px:.04,fps:6,colors:["#ffc4d8","#ffe1ea","#ffffff","#ffb0c9"]},butterfly:{sprite:"butterfly",count:9,drift:[.35,0,.1],swing:[1.3,.9],px:.045,fps:9,colors:["#ffd25e","#ff9ec4","#a9c8ff","#ffffff"],y:[.6,2.4]},dragonfly:{sprite:"dragonfly",count:8,drift:[.9,0,.12],swing:[1,.7],px:.05,fps:16,colors:["#58d3c7","#e05b4f","#6ea8ff"],y:[.5,1.9]},firefly:{sprite:"mote",count:44,drift:[.12,.04,.05],swing:[1,.8],px:.045,fps:4,colors:["#d8ff7a","#a8ffb0","#fff08a"],glow:!0,blink:1.1,y:[.4,3.6]},crystal_mote:{sprite:"sparkle",count:50,drift:[.03,.16,0],swing:[.3,.6],px:.036,fps:4,colors:["#8ff2ff","#d6a8ff","#ffffff"],glow:!0,blink:.8},ember:{sprite:"ember",count:46,drift:[.12,.8,0],swing:[.35,2.2],px:.036,fps:8,colors:["#ff9a3d","#ffd070","#ff6a2a"],glow:!0,blink:1.6},dust:{sprite:"dust",count:90,drift:[.1,-.03,.04],swing:[.3,.5],px:.032,fps:1,colors:["#ffe9c0","#e6d3b0"],glow:!0,blink:.5,alpha:.5},pollen:{sprite:"dust",count:90,drift:[.25,.05,.06],swing:[.5,.8],px:.04,fps:1,colors:["#fff3a8","#ffffff","#f4ffb0"],glow:!0,blink:.6,alpha:.75},dandelion:{sprite:"seed",count:24,drift:[1.15,.06,.12],swing:[.7,1.1],px:.034,fps:3,colors:["#ffffff","#fffbe6","#eef6ff"],y:[.5,3.4]},sawdust:{sprite:"chaff",count:26,drift:[.4,-.35,.1],swing:[.4,2],px:.03,fps:7,colors:["#e2bd83","#f0d5a5"]},chaff:{sprite:"chaff",count:40,drift:[1.1,-.15,.1],swing:[.4,1.9],px:.036,fps:7,colors:["#f2d77e","#ffe9ac","#dfb552"]},drip:{sprite:"drop",count:26,drift:[0,-6.5,0],swing:[0,0],px:.032,fps:1,colors:["#9fd8f0","#c9f0ff"],alpha:.75},rain:{sprite:"streak",count:260,drift:[-1.6,-13,0],swing:[0,0],px:.036,fps:1,colors:["#b9cbe2","#dbe7f5","#94a9c6"],alpha:.5},spray:{sprite:"dust",count:60,drift:[.15,.5,.2],swing:[.5,1.8],px:.036,fps:1,colors:["#ffffff","#d6f4ff"],blink:1.4,alpha:.8,y:[0,2.2]},mist:{sprite:"puff",count:20,drift:[.35,0,0],swing:[.8,.25],px:.42,fps:1,colors:["#dcefff","#ffffff"],alpha:.1,blink:.2,y:[.2,1.3]}};function lo(f){const e=document.createElement("canvas");e.width=ne*4,e.height=ne;const o=e.getContext("2d"),t={1:"#6a6a6a",2:"#b4b4b4",3:"#e2e2e2",4:"#ffffff"};ro[f].forEach((n,d)=>{const l=Math.max(...n.map(u=>u.length)),a=d*ne+Math.floor((ne-l)/2),c=Math.floor((ne-n.length)/2);n.forEach((u,h)=>[...u].forEach((m,p)=>{t[m]&&(o.fillStyle=t[m],o.fillRect(a+p,c+h,1,1))}))});const i=new Ft(e);return i.colorSpace=Ge,i.magFilter=i.minFilter=Ye,i.generateMipmaps=!1,i}const co=`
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
}`,fo=`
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
}`;class uo{constructor(e,o=1){y(this,"group",new gt);y(this,"emitters",[]);y(this,"owned",[]);this.density=o,e.add(this.group)}setKinds(e,o=new Map){this.clear(),e.forEach((t,i)=>{const n=ht[t];if(!n)return;const d=Math.max(1,Math.round(n.count*this.density)),l=new Ct,a=new We(1,1);l.index=a.index,l.setAttribute("position",a.getAttribute("position")),l.setAttribute("uv",a.getAttribute("uv"));const c=new Float32Array(d*4),u=new Float32Array(d*3),h=new C;for(let k=0;k<d;k++){for(let F=0;F<4;F++)c[k*4+F]=Math.random();h.set(n.colors[(k+i)%n.colors.length]).toArray(u,k*3)}l.setAttribute("aSeed",new ot(c,4)),l.setAttribute("aColor",new ot(u,3)),l.instanceCount=d;const m=lo(n.sprite),p=new pt({uniforms:{uTime:{value:0},uPassed:{value:0},uCenter:{value:new $},uBox:{value:o.has(t)?ao:ut},uDrift:{value:new $(...n.drift)},uSwing:{value:new re(...n.swing)},uBand:{value:new re(...n.y??[0,0])},uSize:{value:n.px*ne},uFps:{value:n.fps},uBlink:{value:n.blink??0},uMap:{value:m},uLight:{value:new C(1,1,1)},uAlpha:{value:n.alpha??1}},vertexShader:co,fragmentShader:fo,transparent:!0,depthWrite:!1,blending:n.glow?Xe:Lt}),S=new ae(l,p);S.frustumCulled=!1,S.renderOrder=6,this.group.add(S),this.emitters.push({key:t,mesh:S,mat:p,glow:n.glow??!1,sources:o.get(t)}),this.owned.push(l,a,p,m)})}setStrength(e,o){for(const t of this.emitters)t.key===e&&(t.mat.uniforms.uAlpha.value=(ht[e].alpha??1)*o,t.mesh.visible=o>.02)}update(e,o,t,i=0){var n;for(const d of this.emitters){d.mat.uniforms.uTime.value=e,d.mat.uniforms.uPassed.value=i%ut.x;const l=(n=d.sources)==null?void 0:n.reduce((a,c)=>Math.hypot(c.x-o.x,c.z-o.z)<Math.hypot(a.x-o.x,a.z-o.z)?c:a);l?d.mat.uniforms.uCenter.value.set(l.x,0,l.z):d.mat.uniforms.uCenter.value.set(o.x,o.y,o.z),d.glow||d.mat.uniforms.uLight.value.copy(t)}}clear(){this.group.clear();for(const e of this.owned)e.dispose();this.owned=[],this.emitters=[]}dispose(){this.clear(),this.group.removeFromParent()}}const ho=2.1,xe={w:.24,h:1.12},Oe=[.42,.82],mo=[.66,.66,1.18,.5,.96,.6];function dt(f,e,o){const t=new he(f,e,o),i=new Float32Array(72);return mo.forEach((n,d)=>i.fill(n,d*12,d*12+12)),t.setAttribute("color",new Et(i,3)),t}function po(){const f=document.createElement("canvas");f.width=32,f.height=8;const e=f.getContext("2d"),o=["#c08a52","#b17b45","#a56f3c","#cb9a62"];for(let t=0;t<8;t++)for(let i=0;i<32;i++){const n=P(Math.floor((i+t*5)/5),t,91);e.fillStyle=t===7?"#7c4f2a":t===0?"#d8ab74":n>.92?"#8a5a31":o[Math.floor(n*o.length)],e.fillRect(i,t,1,1)}return wt(f)}function go(f,e,o){const t=new Map,i=[];for(const h of f.fences??[]){const m=Math.hypot(h.x1-h.x0,h.z1-h.z0),p=Math.max(1,Math.ceil(m/ho));for(let S=0;S<=p;S++){const[k,F]=[h.x0+(h.x1-h.x0)*S/p,h.z0+(h.z1-h.z0)*S/p];t.set(`${k.toFixed(2)},${F.toFixed(2)}`,[k,F]),S<p&&i.push({x:k+(h.x1-h.x0)/p/2,z:F+(h.z1-h.z0)/p/2,length:m/p,alongX:h.z0===h.z1})}}const n=o(po()),d=o(e.patch(new q({map:n,vertexColors:!0}),{})),l=(h,m)=>G(f,h,m,h,m),a=new Rt,c=o(new _e(o(dt(xe.w,xe.h,xe.w)),d,t.size));[...t.values()].forEach(([h,m],p)=>{const S=.94+P(Math.round(h*4),Math.round(m*4),17)*.14;a.position.set(h,l(h,m)+xe.h*S/2-.04,m),a.rotation.set(0,0,(P(Math.round(h*4),Math.round(m*4),19)-.5)*.06),a.scale.set(1,S,1),a.updateMatrix(),c.setMatrixAt(p,a.matrix)});const u=o(new _e(o(dt(1,.13,.08)),d,i.length*Oe.length));i.forEach((h,m)=>Oe.forEach((p,S)=>{a.position.set(h.x,l(h.x,h.z)+p,h.z),a.rotation.set(0,h.alongX?0:Math.PI/2,(P(m,S,23)-.5)*.05),a.scale.set(h.length+.06,1,1),a.updateMatrix(),u.setMatrixAt(m*Oe.length+S,a.matrix)}));for(const h of[c,u])h.computeBoundingSphere(),h.layers.enable(te);return[c,u]}const be=.45,wo=.03,ze=13,vo=.45,yo=.42;class Me{constructor(){y(this,"pos",[]);y(this,"uv",[]);y(this,"shade",[]);y(this,"index",[])}add(e,o,t){const i=this.pos.length/3;for(let n=0;n<4;n++)this.pos.push(...e[n]),this.uv.push(...o[n]),this.shade.push(t[n],t[n],t[n]);this.index.push(i,i+1,i+2,i,i+2,i+3)}geometry(){const e=new Tt;return e.setAttribute("position",new Te(this.pos,3)),e.setAttribute("uv",new Te(this.uv,2)),e.setAttribute("color",new Te(this.shade,3)),e.setIndex(this.index),e}}function xo(f){const e=new Uint8Array(f.kind.length).fill(ze+1);let o=[];f.kind.forEach((t,i)=>{t!==D&&(e[i]=0,o.push(i))});for(let t=1;t<=ze&&o.length;t++){const i=[];for(const n of o){const d=n%f.cols,l=Math.floor(n/f.cols);for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=d+a,h=l+c;if(u<0||h<0||u>=f.cols||h>=f.rows)continue;const m=h*f.cols+u;e[m]<=t||(e[m]=t,i.push(m))}}o=i}return e}const mt=6;function bo(f){const{cols:e,rows:o}=f,t=e*o,i=new Float32Array(t).fill(mt);for(let l=0;l<o;l++)for(let a=0;a<e;a++){const c=l*e+a;if(f.kind[c]!==I&&!f.bridge[c]){i[c]=0;continue}if(f.kind[c]===I){const u=f.waterY[c];(a>0&&f.kind[c-1]===I&&Math.abs(f.waterY[c-1]-u)>.2||a+1<e&&f.kind[c+1]===I&&Math.abs(f.waterY[c+1]-u)>.2||l>0&&f.kind[c-e]===I&&Math.abs(f.waterY[c-e]-u)>.2||l+1<o&&f.kind[c+e]===I&&Math.abs(f.waterY[c+e]-u)>.2)&&(i[c]=0)}}const n=Math.SQRT2;for(let l=0;l<o;l++)for(let a=0;a<e;a++){const c=l*e+a;let u=i[c];a>0&&(u=Math.min(u,i[c-1]+1)),l>0&&(u=Math.min(u,i[c-e]+1)),a>0&&l>0&&(u=Math.min(u,i[c-e-1]+n)),a+1<e&&l>0&&(u=Math.min(u,i[c-e+1]+n)),i[c]=u}for(let l=o-1;l>=0;l--)for(let a=e-1;a>=0;a--){const c=l*e+a;let u=i[c];a+1<e&&(u=Math.min(u,i[c+1]+1)),l+1<o&&(u=Math.min(u,i[c+e]+1)),a+1<e&&l+1<o&&(u=Math.min(u,i[c+e+1]+n)),a>0&&l+1<o&&(u=Math.min(u,i[c+e-1]+n)),i[c]=u}const d=new Uint8Array(new ArrayBuffer(t*4));for(let l=0;l<t;l++){const a=Math.round(Math.min(1,i[l]/mt)*255);d[l*4]=a,d[l*4+1]=a,d[l*4+2]=a,d[l*4+3]=255}return d}function Mo(f,e,o){var Ve;const{cols:t,rows:i,def:n}=f,d=new gt,l=[],a=s=>(l.push(s),s),c=(s,r)=>s<0||r<0||s>=t||r>=i?D:f.kind[r*t+s],u=(s,r)=>f.wallTiles[f.wall[Math.max(0,Math.min(i-1,r))*t+Math.max(0,Math.min(t-1,s))]],h=xo(f),m=s=>s-t/2,p=s=>s-i/2,S=(s,r)=>r*(t+1)+s,k=(t+1)*(i+1),F=new Float32Array(k),O=new Float32Array(k);for(let s=1;s<i;s++)for(let r=1;r<t;r++){const x=[[r-1,s-1],[r,s-1],[r-1,s],[r,s]],b=x.map(([w,z])=>c(w,z));if(b.every(w=>w===b[0])||x.some(([w,z])=>c(w,z)===D&&st(u(w,z)).crisp)||x.some(([w,z])=>f.bridge[z*t+w]||G(n,m(w)+.5,p(z)+.5,m(r),p(s))!==0))continue;let M=0,_=0,A=0;const v=(w,z,B)=>{w&&(M+=z,_+=B,A++)};v(b[0]!==b[1],0,-1),v(b[2]!==b[3],0,1),v(b[0]!==b[2],-1,0),v(b[1]!==b[3],1,0);const g=S(r,s);F[g]=(A?M/A:0)*.55+(P(r,s,3)-.5)*.3,O[g]=(A?_/A:0)*.55+(P(r,s,5)-.5)*.3}const R=(s,r)=>m(s)+F[S(s,r)],L=(s,r)=>p(r)+O[S(s,r)],E=new Float32Array(k);for(let s=0;s<=t;s++){let r=99;for(let x=0;x<=i;x++){x>0&&(r=c(s-1,x-1)!==D||c(s,x-1)!==D?0:r+1);const b=[[s-1,x-1],[s,x-1],[s-1,x],[s,x]].filter(([A,v])=>c(A,v)===D).map(([A,v])=>st(u(A,v)));if(!b.length)continue;const M=Math.min(...b.map(A=>A.height)),_=b.some(A=>A.crisp)?0:(P(s,x,11)-.5)*Math.min(1.1,M*.35);E[S(s,x)]=Math.max(.3,Math.min(M+_,vo+r*yo+(P(s,x,13)-.5)*.12))}}const U=new Me,Y=new Me,V=new Me,le=new Map,pe=new Map,ce=new Map,Ce=new Map,Le=(s,r)=>s.get(r)??s.set(r,new Me).get(r),He=(s,r)=>[(s+t/2)/t,1-(r+i/2)/i];for(let s=0;s<i;s++)for(let r=0;r<t;r++){const x=s*t+r,b=f.kind[x],M=[[r,s],[r,s+1],[r+1,s+1],[r+1,s]],_=b===I||f.bridge[x]===1;if(!_&&(b===ie||h[x]<=3)){const v=(g,w)=>b===ie?G(n,m(r)+.5,p(s)+.5,g,w):0;U.add(M.map(([g,w])=>[R(g,w),v(m(g),p(w)),L(g,w)]),M.map(([g,w])=>He(R(g,w),L(g,w))),[1,1,1,1])}f.bridge[x]&&Y.add(M.map(([v,g])=>[m(v),wo,p(g)]),M.map(([v,g])=>He(m(v),p(g))),[1,1,1,1]);let A=_?f.waterY[x]:NaN;if(!_){for(const[v,g]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])if(c(r+v,s+g)===I){const w=f.waterY[(s+g)*t+r+v],z=b===ie?G(n,m(r)+.5,p(s)+.5,m(r)+.5,p(s)+.5):0;w<z-.05&&(A=Number.isNaN(A)?w:Math.min(A,w))}}if(!Number.isNaN(A)){const v=A;Le(ce,v).add(M.map(([Z,j])=>[m(Z),v,p(j)]),M.map(([Z,j])=>[m(Z)/T,-p(j)/T]),[1,1,1,1]);const g=Ce.get(v),w=m(r)+n.originX,z=m(r+1)+n.originX,B=p(s)+n.originZ,H=p(s+1)+n.originZ;g?(w<g.minX&&(g.minX=w),z>g.maxX&&(g.maxX=z),B<g.minZ&&(g.minZ=B),H>g.maxZ&&(g.maxZ=H)):Ce.set(v,{minX:w,maxX:z,minZ:B,maxZ:H})}if(b===D&&h[x]<=ze){const v=Math.max(.25,1-Math.max(0,h[x]-2)*.09);Le(pe,u(r,s)).add(M.map(([g,w])=>[R(g,w),E[S(g,w)],L(g,w)]),M.map(([g,w])=>[R(g,w)/T,-L(g,w)/T]),[v,v,v,v])}for(const[v,g,w,z]of[[r,s+1,[r,s+1],[r+1,s+1]],[r+1,s,[r+1,s],[r+1,s+1]]]){const B=c(v,g);if(b===D==(B===D))continue;const[H,Z,j,fe]=b===D?[r,s,v,g]:[v,g,r,s],we=u(H,Z),J=c(j,fe)===I?f.waterY[fe*t+j]-be:0,K=g!==s,ye=K&&b===D?1:K?.5:.74,[Re,Ee,Ie,Pe]=[R(w[0],w[1]),L(w[0],w[1]),R(z[0],z[1]),L(z[0],z[1])],[Qe,Je]=[E[S(w[0],w[1])],E[S(z[0],z[1])]],et=(K?Re:Ee)/T,tt=(K?Ie:Pe)/T;Le(le,we).add([[Re,J,Ee],[Ie,J,Pe],[Ie,Je,Pe],[Re,Qe,Ee]],[[et,J/T],[tt,J/T],[tt,Je/T],[et,Qe/T]],[ye*.62,ye*.62,ye,ye])}}const ge=(s,r,x,b,M,_,A,v,g)=>{const w=(s===x?r:s)/T,z=(s===x?b:x)/T;V.add([[s,A,r],[x,v,b],[x,_,b],[s,M,r]],[[w,A/T],[z,v/T],[z,_/T],[w,M/T]],[g*.62,g*.62,g,g])};for(const s of It(f)){if(f.kind[s.a]===I||f.kind[s.b]===I)continue;const r=s.z0===s.z1&&s.a0+s.a1>s.b0+s.b1;ge(s.x0,s.z0,s.x1,s.z1,Math.max(s.a0,s.b0),Math.max(s.a1,s.b1),Math.min(s.a0,s.b0),Math.min(s.a1,s.b1),r?1:.72)}for(let s=0;s<i;s++)for(let r=0;r<t;r++)if(c(r,s)===ie)for(const[x,b,M,_]of[[0,1,[r,s+1],[r+1,s+1]],[0,-1,[r,s],[r+1,s]],[1,0,[r+1,s],[r+1,s+1]],[-1,0,[r,s],[r,s+1]]]){if(c(r+x,s+b)!==D)continue;const A=G(n,m(r)+.5,p(s)+.5,m(M[0]),p(M[1])),v=G(n,m(r)+.5,p(s)+.5,m(_[0]),p(_[1])),g=Math.min(A,E[S(M[0],M[1])]),w=Math.min(v,E[S(_[0],_[1])]);A-g+v-w>.05&&ge(R(M[0],M[1]),L(M[0],M[1]),R(_[0],_[1]),L(_[0],_[1]),A,v,g,w,b>0?1:.72)}for(let s=0;s<i;s++)for(let r=0;r<t;r++)for(const[x,b,M,_]of[[r,s+1,[r,s+1],[r+1,s+1]],[r+1,s,[r+1,s],[r+1,s+1]]]){if(x>=t||b>=i)continue;const A=s*t+r,v=b*t+x,g=f.kind[A]===I||f.bridge[A]===1,w=f.kind[v]===I||f.bridge[v]===1,z=[R(M[0],M[1]),L(M[0],M[1]),R(_[0],_[1]),L(_[0],_[1])];if(g&&w){const K=Math.max(f.waterY[A],f.waterY[v]),ve=Math.min(f.waterY[A],f.waterY[v]);K-ve>.2&&ge(...z,K-.06,K-.06,ve-be,ve-be,b!==s?1:.7);continue}if(g===w||f.kind[g?v:A]!==ie)continue;const[B,H,Z]=g?[v,x,b]:[A,r,s],j=g?A:v,fe=G(n,m(H)+.5,p(Z)+.5,m(M[0]),p(M[1])),we=G(n,m(H)+.5,p(Z)+.5,m(_[0]),p(_[1])),J=Math.min(f.waterY[j]-be,Math.min(fe,we)-.1);ge(...z,fe,we,J,J,b!==s&&B===A?.9:.62)}const oe=(s,r)=>{const x=new ae(a(s.geometry()),r);return d.add(x),x},Ze=a(e.patch(new q({map:a(wt(Pt(f))),side:me}),{ground:!0})),je=[oe(U,Ze)];if(Y.index.length){const s=oe(Y,Ze);s.layers.enable(te),je.push(s)}const se=[],Fe=(s,r)=>a(e.patch(new q({map:a(Dt(s,r)),vertexColors:!0,side:me}),{cutaway:!0}));for(const[s,r]of le){const x=oe(r,Fe(s,"face"));x.layers.enable(te),se.push(x)}for(const[s,r]of pe)se.push(oe(r,Fe(s,"top")));if(V.index.length){const s=oe(V,Fe(n.wall==="hedge"?"stone_wall":n.wall==="forest"?"mossy_rock":n.wall,"face"));s.layers.enable(te),se.push(s)}const Ke=[],qe=[];if(ce.size){const s=a(new ke(bo(f),t,i,Ue));s.magFilter=Ae,s.minFilter=Ae,s.wrapS=it,s.wrapT=it,s.needsUpdate=!0;const r=[n.originX-t/2,n.originZ-i/2],x=[t,i],b=(o==null?void 0:o.mirrorShare)??0;for(const[M,_]of ce){const A=Ce.get(M),v=o!=null&&o.renderer&&b>0&&A?a(new Ut(o.renderer,{y:M,bounds:A,spread:.06},b)):null;v&&qe.push(v);const g=a(e.waterMaterial(n,{mirror:v,shoreTex:s,floorOrigin:r,floorSize:x})),w=oe(_,g);w.renderOrder=1,w.userData.waterY=M,Ke.push(w)}}const Q=[];for(let s=0;s<i;s++)for(let r=0;r<t;r++)f.bridge[s*t+r]&&(c(r,s-1)===I&&Q.push([m(r)+.5,p(s)+.06,!0]),c(r,s+1)===I&&Q.push([m(r)+.5,p(s)+.94,!0]),c(r-1,s)===I&&Q.push([m(r)+.06,p(s)+.5,!1]),c(r+1,s)===I&&Q.push([m(r)+.94,p(s)+.5,!1]));if(Q.length){const s=a(e.patch(new q({color:9069632}),{})),r=a(e.patch(new q({color:5913894}),{})),x=[[a(new he(1,.08,.08)),s,.62],[a(new he(1,.06,.06)),s,.34],[a(new he(.12,.72,.12)),r,.36],[a(new he(1,.2,.12)),r,-.08]],b=new vt;for(const[M,_,A]of x){const v=a(new _e(M,_,Q.length));Q.forEach(([g,w,z],B)=>v.setMatrixAt(B,(z?b.identity():b.makeRotationY(Math.PI/2)).setPosition(g,A,w))),v.computeBoundingSphere(),v.layers.enable(te),d.add(v),se.push(v)}}if((Ve=n.fences)!=null&&Ve.length)for(const s of go(n,e,a))d.add(s),se.push(s);const $e=[];for(let s=0;s<i;s++)for(let r=0;r<t;r++){const x=s*t+r;if(f.kind[x]!==D||h[x]>ze)continue;let b=0;for(;b<16&&c(r,s-1-b)===D;)b++;const M=(E[S(r,s)]+E[S(r+1,s)]+E[S(r,s+1)]+E[S(r+1,s+1)])/4;$e.push({x:m(r)+.5+n.originX,y:M,z:p(s)+.5+n.originZ,room:b,wall:u(r,s),edge:h[x]})}return d.position.set(n.originX,0,n.originZ),d.updateMatrixWorld(!0),{group:d,walkable:je,water:Ke,solid:se,mirrors:qe,perches:$e,dispose:()=>{d.removeFromParent();for(const s of l)s.dispose()}}}const So={glow:.58,cap:1.12},Ao=1500;function Ne(f,e,o){const t=new Uint8Array(f*e*4);for(let n=0;n<e;n++)for(let d=0;d<f;d++){const l=Math.max(0,Math.min(1,o((d+.5)/f,(n+.5)/e)));t.fill(255,(n*f+d)*4,(n*f+d)*4+3),t[(n*f+d)*4+3]=Math.round(Math.round(l*14)/14*255)}const i=new ke(t,f,e,Ue);return i.magFilter=Ye,i.minFilter=Ae,i.needsUpdate=!0,i}const Be={conifer:{aspect:.648,height:7.2,sway:.14},oak:{aspect:1.041,height:6,sway:.16},birch:{aspect:.706,height:6.4,sway:.18},maple:{aspect:1.013,height:5.8,sway:.16},sapling:{aspect:.619,height:3.2,sway:.14},bush:{aspect:1.392,height:1.5,sway:.05},blossom:{aspect:1.373,height:1.5,sway:.05},boulder:{aspect:1.51,height:1.5},rock_pillar:{aspect:.711,height:2.4},rock_pile:{aspect:1.863,height:1.3},crystal_cyan:{aspect:.688,height:2.4,glow:.95},crystal_violet:{aspect:1.273,height:1.9,glow:.95},stalagmite:{aspect:.812,height:2.6},ruin_column:{aspect:.458,height:3},giant_trunk:{aspect:1.01,height:9.5},giant_tree:{aspect:1.064,height:8.5,sway:.12}},Se={forest:{tall:["conifer","conifer","oak","oak","birch","maple"],low:["bush","bush","blossom","boulder","sapling"],edge:.5,deep:.3},hedge:{tall:["oak","birch","oak","sapling"],low:["blossom","bush"],edge:.1,deep:.2},mossy_rock:{tall:["conifer","birch","oak"],low:["boulder","bush","sapling"],edge:.32,deep:.26},giant_root:{tall:["giant_tree","giant_trunk","conifer"],low:["boulder","bush"],edge:.16,deep:.12},rock_brown:{tall:["rock_pillar","rock_pile"],low:["rock_pile"],edge:.13,deep:.03},rock_blue:{tall:["crystal_cyan","crystal_violet","stalagmite","stalagmite"],low:["stalagmite","crystal_cyan"],edge:.12,deep:.03},cave_blue:{tall:["stalagmite","stalagmite","crystal_cyan"],low:["stalagmite"],edge:.12,deep:.03},ruin_brick:{tall:["ruin_column"],low:["ruin_column"],edge:.07,deep:.02}},yt=f=>`./assets/maps/life-common/${f}.webp`,ko=f=>f.floors.flatMap(e=>e.wallTiles).flatMap(e=>Se[e]?[...Se[e].tall,...Se[e].low]:[]).map(yt);class Co{constructor(e,o,t,i,n,d,l,a){y(this,"light");y(this,"particles");y(this,"floors");y(this,"lit",new WeakSet);y(this,"owned",[]);y(this,"halo",this.own(Ne(32,32,(e,o)=>(1-Math.hypot(e-.5,o-.5)*2)**2)));y(this,"shaft",this.own(Ne(24,48,(e,o)=>Math.sin(Math.PI*e)**1.6*Math.min(1,o*2.2)*(1-o*.35))));y(this,"ring",this.own(Ne(48,48,(e,o)=>{const t=Math.hypot(e-.5,o-.5)*2;return Math.max(0,1-Math.abs(t-.8)*9)+Math.max(0,1-Math.abs(t-.5)*14)*.7+Math.max(0,.35-t*.4)})));y(this,"plane",this.own(new We(1,1)));y(this,"standing",this.own(new We(1,1).translate(0,.5,0)));y(this,"plantMats",new Map);y(this,"textureLoader",new Ot);y(this,"labels",[]);y(this,"pulsing",[]);y(this,"armed",!1);y(this,"askedAt",0);y(this,"newcomerDirty",!0);y(this,"lastSceneChildren",-1);y(this,"deviceW",1);y(this,"deviceH",1);y(this,"air",new C);y(this,"index",-1);this.scene=e,this.layout=o,this.fieldId=t,this.preset=n,this.renderer=d,this.heightAt=l,this.light=new no(n.lamps),this.floors=o.floors.map(()=>{}),this.particles=new uo(e,n.particles);for(const c of o.warps)for(const[u,h]of[[c.a,c.labelA],[c.b,c.labelB]]){const m=document.createElement("div");m.className="field-warp-label",m.textContent=h,m.addEventListener("click",()=>a(u.x,u.z)),i.appendChild(m);const p=u.landZ<u.z;this.labels.push({el:m,x:u.x,y:l(u.x,u.z)+(p?.3:2.9),z:u.z+(p?1.5:0),floor:nt(o,u.x,u.z)})}}own(e){return this.owned.push(e),e}get current(){return this.floors[this.index]}get mood(){return this.layout.floors[Math.max(0,this.index)].def.mood}hourOf(e){var o;return(o=this.floors[this.index])!=null&&o.look.openSky?e:Kt}floorAt(e,o){return nt(this.layout,e,o)}enterAt(e,o){var l;const t=this.floorAt(e,o);if(t<0||t===this.index)return;this.index=t,this.armed=!1,this.askedAt=0;const i=(l=this.floors)[t]??(l[t]=this.build(this.layout.floors[t]));this.floors.forEach((a,c)=>{if(a){a.group.visible=c===t;for(const u of a.extras)u.visible=c===t}}),this.light.setFloor(this.layout.floors[t].def,i.look);const{def:n}=this.layout.floors[t],d=Object.entries(i.look.sources??{}).map(([a,c])=>[a,c.map(([u,h])=>({x:u+n.originX,z:h+n.originZ}))]);this.particles.setKinds(n.particles??[],new Map(d)),this.newcomerDirty=!0}markMaterialsDirty(){this.newcomerDirty=!0}resize(e,o){this.deviceW=Math.max(1,Math.round(e)),this.deviceH=Math.max(1,Math.round(o));for(const t of this.floors)if(t)for(const i of t.mirrors)i.resize(this.deviceW,this.deviceH)}drawMirrors(e){if(this.preset.mirror<=0)return;const o=this.current;if(!(o!=null&&o.mirrors.length))return;const t=this.light.shared.uCutaway;for(const i of o.mirrors)i.render(this.scene,e,null,{cutawayUniform:t})}patch(e,o){return this.lit.has(e)?e:(this.lit.add(e),this.light.patch(e,o))}lightNewcomers(){const e=this.scene.children.length;!this.newcomerDirty&&e===this.lastSceneChildren||(this.newcomerDirty=!1,this.lastSceneChildren=e,this.scene.traverse(o=>{const t=o.material;if(t)for(const i of Array.isArray(t)?t:[t])!(i instanceof q)||this.lit.has(i)||this.patch(i,i.blending===Xe?{unlit:!0}:i.map?So:{})}))}build(e){const o=Yt[`${this.fieldId}/${e.def.id}`]??{},t=Mo(e,this.light,{renderer:this.renderer,mirrorShare:this.preset.mirror});for(const l of t.mirrors)l.resize(this.deviceW,this.deviceH);this.scene.add(t.group);const i={...t,look:o,extras:[]},n=l=>(this.scene.add(l),i.extras.push(l),l);this.plant(t,n);const d=(l,a,c,u)=>{const h=this.own(new q({map:l,color:a,transparent:!0,opacity:c,depthWrite:!1,blending:Xe,fog:!1,side:me}));return this.pulsing.push({mat:h,base:c,phase:this.pulsing.length*1.7,by:u}),h};for(const l of e.def.lights??[]){const a=l.x+e.def.originX,c=l.z+e.def.originZ,u=Math.min(5,l.r*.62),h=n(new ae(this.plane,d(this.halo,l.color,.26*Math.min(1.3,l.i??1),"lamp")));h.position.set(a,l.y??this.heightAt(a,c)+1.6,c+.12),h.scale.set(u,u,1),h.renderOrder=4}if(o.beams){const l=[];for(let a=0;l.length<o.beams&&a<o.beams*40;a++){const c=Math.floor(P(a,1,77)*e.cols),u=Math.floor(P(a,2,77)*e.rows);if(e.kind[u*e.cols+c]!==ie)continue;const h=e.minX+c+.5,m=e.minZ+u+.5;l.every(([p,S])=>Math.hypot(p-h,S-m)>5)&&l.push([h,m])}l.forEach(([a,c],u)=>{const h=n(new ae(this.standing,d(this.shaft,o.beamColor??"#fff0c0",.17,"sun")));h.position.set(a,this.heightAt(a,c),c),h.rotation.z=-.32,h.scale.set(1.6+P(u,3,77)*1.8,9.5,1),h.renderOrder=5})}for(const l of this.layout.warps)for(const a of[l.a,l.b]){if(this.floorAt(a.x,a.z)!==this.layout.floors.indexOf(e))continue;const c=this.heightAt(a.x,a.z),u=n(new ae(this.plane,d(this.ring,"#ffd98a",.85)));u.rotation.x=-Math.PI/2,u.position.set(a.x,c+.03,a.z),u.scale.set(2.5,2.5,1),u.renderOrder=3;const h=n(new ae(this.standing,d(this.shaft,"#ffe2a0",.42)));h.position.set(a.x,c,a.z),h.scale.set(2,4.2,1),h.renderOrder=5}return i}plantMat(e){const o=this.plantMats.get(e);if(o)return o;const t=this.own(this.textureLoader.load(Nt(yt(e))));t.colorSpace=Ge,t.magFilter=Ye;const{sway:i,glow:n}=Be[e],d=this.own(this.patch(new q({map:t,alphaTest:.35,side:me}),{sway:i,glow:n,cutaway:!0}));return this.plantMats.set(e,d),d}plant(e,o){const t=new Map;for(const i of e.perches){const n=Se[i.wall];if(!n)continue;const[d,l]=[Math.round(i.x*2),Math.round(i.z*2)];if(P(d,l,41)>(i.edge<=2?n.edge:this.preset.particles<.5?n.deep*.6:n.deep))continue;const c=.7+i.room*.44,u=c>2.6?n.tall:n.low,h=u[Math.floor(P(d,l,53)*u.length)],m=Math.min(Be[h].height,c)*(.8+P(d,l,43)*.35),p=m*Be[h].aspect*(P(d,l,47)>.5?-1:1),S=new vt().makeScale(p,m,1).setPosition(i.x+(P(d,l,59)-.5)*.7,i.y-.15,i.z+(P(d,l,61)-.5)*.7);t.set(h,[...t.get(h)??[],S])}for(const[i,n]of t){n.sort((l,a)=>a.elements[14]-l.elements[14]);const d=this.own(new _e(this.standing,this.plantMat(i),n.length));n.forEach((l,a)=>d.setMatrixAt(a,l)),d.computeBoundingSphere(),d.layers.enable(te),o(d)}}stepInto(e,o){const t=at(this.layout,e,o),i=t?Math.hypot(e-t.from.x,o-t.from.z):1/0;return(i>rt+.35||this.askedAt&&performance.now()-this.askedAt>Ao)&&(this.armed=!0),!t||i>rt||!this.armed?null:(this.armed=!1,this.askedAt=performance.now(),t.id)}seesThrough(e,o){return this.light.seesThrough(e,o)}exitOf(e,o,t){var i;return((i=at(this.layout,o,t,e))==null?void 0:i.to)??null}update(e,o,t){this.lightNewcomers();const i=this.hourOf(t);this.light.update(e,o,i.ambient,{key:i.key,lamps:1-i.night*.4,lantern:i.night*.3,glow:1-i.night*.4});const n=this.mood;this.air.set(n.key).multiplyScalar(.35+n.keyStrength*.65).multiply(i.key),this.particles.update(e,o,this.air);const d={sun:1-i.night,lamp:1+i.night*.8};for(const l of this.pulsing)l.mat.opacity=l.base*(l.by?d[l.by]:1)*(.86+.14*Math.sin(e*1.6+l.phase))}projectOverlay(e,o,t,i){for(const n of this.labels){const l=n.floor===this.index&&Math.hypot(i.x-n.x,i.z-n.z)<Bt*5?e(n.x,n.y,n.z,o,t):null,a=!!l;if(n.vis!==a&&(n.vis=a,n.el.style.visibility=a?"visible":"hidden"),l){const c=`translate3d(${l.sx.toFixed(1)}px, ${l.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;n.tx!==c&&(n.tx=c,n.el.style.transform=c)}}}dispose(){for(const e of this.floors){e==null||e.dispose();for(const o of(e==null?void 0:e.extras)??[])o.removeFromParent()}this.particles.dispose(),this.light.dispose();for(const e of this.owned)e.dispose();for(const e of this.labels)e.el.remove()}}export{jt as D,ft as F,te as M,Ut as P,Xt as a,no as b,uo as c,Co as d,Ne as g,ko as p};
