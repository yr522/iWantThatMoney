var Ai=Object.defineProperty;var _i=(e,t,o)=>t in e?Ai(e,t,{enumerable:!0,configurable:!0,writable:!0,value:o}):e[t]=o;var B=(e,t,o)=>_i(e,typeof t!="symbol"?t+"":t,o);import{e as St,m as ho,S as Ti,G as ao,f as ki,u as zi,t as Ri,g as Oi,h as Fi,i as Ei,j as Li,k as Pi,M as He,l as Ci,n as Rt,o as _t,p as ae,q as yt,s as P,r as Ui,v as Zt,w as Kt,x as Qt,y as ue,z as Jt,A as Ua,B as Ze,C as Ii,D as fe,E as Ia,F as Wi,c as Hi,a as $i,b as Vi,d as Di}from"./mageVfx-BxmcoQMQ.js";import{a7 as Z,k as q,V as Wt,P as G,J as Wa,cQ as Yo,d as it,U as Ha,cd as $a,D as dt,a as j,cR as Va,cb as Me,F as ht,cS as Da,cT as Na,cU as Ga,a3 as X,cc as Se,aK as Ba,L as Yt,l as bt,E as Ni,cV as Gi,B as Le,Z as Re,cW as Bi,bH as qa,_ as Zo,cX as qi,cY as vo,cZ as ji,c_ as Xi,c$ as Yi,d0 as Zi,d1 as Ki,d2 as Qi,d3 as Ko,d4 as ja,d5 as $e,d6 as Qo,d7 as io,d8 as It,bo as Be,bd as Ji,ce as tn,d9 as Ke,da as en,db as on,b as Jo,e as an,S as ta,O as nn,M as Xa,aI as rn,c6 as Ro,dc as sn,G as mo,bE as ln}from"./index-DN2N69OT.js";class t0{constructor(t){B(this,"kept",new Map);this.renderer=t}release(t){const{programs:o}=this.renderer.properties.get(t),a=o?[...o.keys()].filter(i=>!this.kept.has(i)):[];a.length===0&&t.dispose();for(const i of a)this.kept.set(i,t)}dispose(){for(const t of new Set(this.kept.values()))t.dispose();this.kept.clear()}}const Ae=Math.PI*2,wt={gold:16757530,blue:2396927,violet:9715967},po=[wt.gold,wt.violet,wt.blue],tt=(e,t,o)=>X.clamp((e-t)/(o-t),0,1),Dt=(e,t=3)=>1-(1-e)**t,cn=1.35,Nt={x:52,y:76},ie=5,Qe=.1,Ya=(Va-.04-Qe)/ie,un=.78,vt=Va-.03,xe=.55,ea=.63,oa=xe*2,me={stars:39,sparkles:21,dust:72,butterflies:15},aa=.68,fn=e=>{const t=Math.PI/2-e*2%5*(Ae/5);return[Math.cos(t)*aa,Math.sin(t)*aa]},Oo=Array.from({length:ie+1},(e,t)=>fn(t));function hn(e){let t=e*9301+49297;return(o=0,a=1)=>(t=(t*9301+49297)%233280,o+t/233280*(a-o))}const Za=`
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,dn=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpen;
  uniform float uDraw;
  uniform float uLit;
  uniform float uFlash;
  uniform float uStarTurn;
  uniform float uOpacity;
  uniform vec2 uCorners[6];
  ${ao}

  float line(float d, float w) { return 1.0 - smoothstep(w * 0.55, w, abs(d)); }

  void main() {
    vec2 p = vUv * 1.12;
    float r = length(p);
    if (r > 1.12) discard;
    float ang = atan(p.y, p.x);
    float turn = uTime;

    // drawn round from the top, both ways at once
    float drawn = 1.0 - smoothstep(uOpen - 0.02, uOpen + 0.001, abs(atan(p.x, p.y)) / 3.14159265);
    float rings = max(line(r - 0.97, 0.018), line(r - 0.8, 0.013));
    // the two rings and the marks between them (ticks, and a dot at every fifth) turn as one piece
    float cell = fract((ang + turn) / 6.2831853 * 40.0) - 0.5;
    float ticks = line(cell, 0.17) * step(0.845, r) * step(r, 0.925);
    float spot = fract((ang + turn) / 6.2831853 * 5.0) - 0.5;
    float dots = 1.0 - smoothstep(0.03, 0.045, length(vec2(spot * 6.2831853 / 5.0 * r, r - 0.885)));
    float clear = 1.0 - smoothstep(0.055, 0.075, length(vec2(spot * 6.2831853 / 5.0 * r, r - 0.885)));
    float ink = max(rings, max(ticks * 0.75 * (1.0 - clear), dots)) * drawn;
    float ringGlow = max(exp(-abs(r - 0.97) * 26.0), exp(-abs(r - 0.8) * 30.0) * 0.85);
    float glow = max(ringGlow, exp(-abs(r - 0.885) * 14.0) * 0.3) * drawn * (1.0 - smoothstep(1.03, 1.12, r));

    // chalk: five strokes, each a little crooked, grain worn through where the board shows
    // the finished star turns slowly by itself, against the rings
    float ct = cos(uStarTurn);
    float st = sin(uStarTurn);
    vec2 sp = vec2(p.x * ct + p.y * st, p.y * ct - p.x * st);
    float chalk = 0.0;
    float fresh = 0.0;
    for (int i = 0; i < 5; i++) {
      float done = clamp(uDraw - float(i), 0.0, 1.0);
      if (done <= 0.0) break;
      vec2 a = uCorners[i];
      vec2 ab = uCorners[i + 1] - a;
      float len = length(ab);
      vec2 dir = ab / len;
      vec2 q = sp - a;
      float along = dot(q, dir);
      float side = dot(q, vec2(-dir.y, dir.x));
      float seed = float(i) * 7.31;
      side += (vnoise(vec2(along * 3.2, seed)) - 0.5) * 0.055 + sin(along * 2.6 + seed) * 0.012;
      // the hand overshoots its corners by a hair
      float from = -0.035;
      float to = mix(from, len + 0.05, done);
      float inside = smoothstep(from - 0.012, from + 0.012, along) * (1.0 - smoothstep(to - 0.014, to + 0.01, along));
      float width = 0.047 * (0.8 + 0.4 * vnoise(vec2(along * 7.0, seed + 3.0)));
      float body = 1.0 - smoothstep(width * 0.6, width, abs(side));
      float grain = vnoise(vec2(along * 46.0 + seed, side * 92.0)) * 0.6 + hash21(floor(vec2(along * 85.0, side * 85.0) + seed)) * 0.4;
      float worn = smoothstep(0.2, 0.46, grain + (1.0 - abs(side) / width) * 0.2);
      chalk = max(chalk, inside * body * mix(worn, 1.0, uLit * 0.65));
      fresh = max(fresh, inside * exp(-abs(side) * 20.0) * mix(0.45 + 0.55 * exp(-(to - along) * 7.0) * step(done, 0.999), 1.0, uLit));
    }

    vec3 violet = vec3(0.45, 0.13, 0.95);
    vec3 lilac = vec3(0.78, 0.5, 1.0);
    vec3 paint = mix(vec3(0.16, 0.6, 1.0), vec3(1.0, 0.66, 0.16), smoothstep(-0.6, 0.6, p.x + p.y * 0.4));
    paint = mix(paint, vec3(0.8, 0.35, 1.0), smoothstep(0.55, 0.0, r));
    // the inside stays empty: just a breath of dark, so that white chalk reads on any background
    float board = (1.0 - smoothstep(0.93, 1.0, r)) * uOpen * 0.22;
    float a = max(board, glow);
    vec3 col = mix(vec3(0.02, 0.006, 0.06), violet, glow / max(a, 0.001));
    float wash = uLit * exp(-r * r * 2.6) * 0.3;
    vec3 chalkGlow = mix(violet, paint, uLit);
    float shine = max(wash, fresh * 0.8);
    col = mix(col, chalkGlow, shine / max(max(a, shine), 0.001));
    a = max(a, shine);
    col = mix(col, mix(lilac, vec3(1.0), uLit * 0.25), ink);
    a = max(a, ink);
    col = mix(col, vec3(1.0, 0.985, 0.95), chalk);
    a = max(a, chalk * 0.97);
    // for a moment light wells up from the star and out along the lines; the drawing stays readable in it
    float flare = uFlash * (exp(-r * r * 3.2) * 0.62 + exp(-abs(r - 0.885) * 9.0) * 0.5 + fresh * 0.5) * (1.0 - smoothstep(1.0, 1.12, r));
    col = mix(col, mix(vec3(0.86, 0.66, 1.0), vec3(1.0), clamp(flare, 0.0, 1.0)), clamp(flare, 0.0, 1.0) * (1.0 - chalk * 0.5));
    a = max(a, min(flare, 0.9));
    a *= uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`,vn=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHead;
  uniform float uTail;
  uniform float uOpacity;
  uniform vec3 uColor;
  ${ao}
  void main() {
    float u = vUv.x * 0.5 + 0.5;
    float v = abs(vUv.y);
    if (v > 1.0) discard;
    float shape = pow(1.0 - v, 1.6);
    float core = exp(-v * v * 26.0);
    float flow = 0.62 + 0.55 * vnoise(vec2(u * 5.0 - uTime * 7.0, vUv.y * 5.0));
    float span = (1.0 - smoothstep(uHead - 0.22, uHead, u)) * smoothstep(uTail - 0.3, uTail + 0.02, u) * (1.0 - smoothstep(0.62, 1.0, u));
    float a = (shape * 0.6 * flow + core * 0.22) * span * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.22), a);
    #include <colorspace_fragment>
  }
`,mn=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHead;
  uniform float uOpacity;
  uniform float uAspect;
  uniform vec3 uGold;
  uniform vec3 uBlue;
  uniform vec3 uViolet;
  void main() {
    float u = vUv.x * 0.5 + 0.5;
    vec3 sum = vec3(0.0);
    float weight = 0.0;
    for (int i = 0; i < 13; i++) {
      float fi = float(i);
      vec2 at = vec2(0.09 + 0.066 * fi, 0.5 * sin(fi * 2.4 + 0.6));
      at += vec2(0.022 * sin(uTime * 1.7 + fi * 1.9), 0.07 * cos(uTime * 1.4 + fi * 2.7));
      vec2 d = (vec2(u, vUv.y) - at) * vec2(uAspect, 1.0) / vec2(0.44 + 0.1 * sin(fi * 1.7), 0.3 + 0.05 * cos(fi * 2.3));
      float w = exp(-dot(d, d) * 1.5) * (0.8 + 0.2 * sin(uTime * 3.1 + fi * 2.1)) * (1.0 - smoothstep(uHead - 0.3, uHead, at.x));
      float hue = mod(fi, 3.0);
      sum += (hue < 0.5 ? uViolet : hue < 1.5 ? uGold : uBlue) * w;
      weight += w;
    }
    float edge = (1.0 - smoothstep(0.55, 1.0, abs(vUv.y))) * smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.78, 1.0, u));
    float a = (1.0 - exp(-weight * 1.3)) * edge * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(sum / max(weight, 0.001), a);
    #include <colorspace_fragment>
  }
`,Ka=`
  /**
   * A light too bright for the eye: white right up to its outline, then no line but a soft spill of its colour.
   * Returns colour and alpha; cover = how solid.
   */
  vec4 glowBody(float d, vec3 tint, float glowEnd, out float cover) {
    // squared, because a little white already looks like a lot on screen
    float white = 1.0 - smoothstep(-0.13, 0.03, d);
    white *= white;
    float out_ = max(d + 0.03, 0.0);
    float spill = (exp(-out_ * out_ * 55.0) * 0.72 + exp(-out_ * 5.0) * 0.28) * glowEnd;
    float a = max(white, spill);
    cover = max(white, spill * 0.95);
    return vec4(mix(tint, mix(tint, vec3(1.0), 0.97), white), a);
  }
`,pn=`
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uTint;
  ${Ka}
  void main() {
    // the texture holds the distance to the wing's outline, 0.5 = on it
    float d = (0.5 - texture2D(uMap, vUv * 0.5 + 0.5).r) * 1.0;
    float cover;
    vec4 c = glowBody(d, uTint, 1.0 - smoothstep(0.3, 0.48, d), cover);
    float a = c.a * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(c.rgb, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover);
  }
`,pt={w:96,h:128,pad:32};let Gt=null;function gn(){if(Gt)return Gt;const e=pt.w+pt.pad,t=pt.h+pt.pad*2,o=l=>{const c=document.createElement("canvas");c.width=e,c.height=t;const f=c.getContext("2d");f.translate(0,pt.pad),l(f),f.fill();const u=f.getImageData(0,0,e,t).data,h=Array.from({length:e*t},(M,m)=>u[m*4+3]>127),d=M=>{const m=Float32Array.from(h,T=>T===M?0:1e4),g=(T,y,x)=>{let O=m[T];const W=T-x*e;y-x>=0&&y-x<e&&(O=Math.min(O,m[T-x]+1)),W>=0&&W<m.length&&(O=Math.min(O,m[W]+1),y>0&&(O=Math.min(O,m[W-1]+Math.SQRT2)),y<e-1&&(O=Math.min(O,m[W+1]+Math.SQRT2))),m[T]=O};for(let T=0;T<m.length;T++)g(T,T%e,1);for(let T=m.length-1;T>=0;T--)g(T,T%e,-1);return m},v=d(!0),S=d(!1);return v.map((M,m)=>M-S[m])},a=o(Ri),i=o(Oi),n=o(l=>{l.beginPath(),l.ellipse(0,67,13,23,0,0,Ae)}),s=(l,c,f)=>Math.min(l,c)-Math.max(f-Math.abs(l-c),0)**2/(4*f),r=new Uint8Array(e*t*4);for(let l=0;l<t;l++)for(let c=0;c<e;c++){const f=s(s(a[l*e+c],i[l*e+c],18),n[l*e+c],14),u=((t-1-l)*e+c)*4;r[u]=X.clamp(127.5-f/(pt.h/2)*255,0,255),r[u+3]=255}return Gt=new Ba(r,e,t),Gt.minFilter=Yt,Gt.magFilter=Yt,Gt.needsUpdate=!0,Gt}function wn(e,t,o,a){const i=ki(e,t,{is3D:!0,order:6,phase:a}),n=t/pt.h,s=(pt.w+pt.pad)*n,r=new G(s,(pt.h+pt.pad*2)*n);r.translate(s/2,0,0),i.leftWing.geometry.dispose();for(const l of[i.leftWing,i.rightWing])l.material.dispose(),l.geometry=r,l.material=new it({transparent:!0,depthWrite:!1,side:dt,blending:Ga,blendSrc:Na,blendDst:Da,uniforms:{uMap:{value:gn()},uOpacity:{value:0},uTint:St(o)},vertexShader:Za,fragmentShader:pn});return i}const xn=`
  attribute vec3 aFrom;
  attribute vec3 aTo;
  /** delay, life, size, kind */
  attribute vec4 aLook;
  /** seconds between repeats (0 = once), own spin, drop, phase */
  attribute vec4 aMove;
  attribute vec3 aTint;
  uniform float uTime;
  /** nothing new leaves the circle after this */
  uniform float uStop;
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vKind;
  varying float vLight;
  varying float vPhase;
  void main() {
    float t = uTime - aLook.x;
    bool over = false;
    if (aMove.x > 0.0 && t > 0.0) {
      float round_ = floor(t / aMove.x) * aMove.x;
      over = aLook.x + round_ >= uStop;
      t -= round_;
    }
    float age = t / aLook.y;
    vUv = position.xy * 2.0;
    vTint = aTint;
    vKind = aLook.w;
    vPhase = aMove.w + uTime * 26.0;
    vLight = 0.0;
    if (over || age <= 0.0 || age >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float gone = 1.0 - pow(1.0 - age, 1.7);
    vec3 way = aTo - aFrom;
    vec3 at = aFrom + vec3(way.x * gone, way.yz * pow(gone, 1.15));
    at.y += sin(t * 9.0 + aMove.w) * 5.0 * gone - aMove.z * t * t;
    vLight = smoothstep(0.0, 0.07, age) * (1.0 - smoothstep(0.62, 1.0, age));
    float spin = aMove.w + aMove.y * t;
    float size = aLook.z * smoothstep(0.0, 0.16, age) * (1.0 - 0.45 * smoothstep(0.6, 1.0, age));
    vec4 view = modelViewMatrix * vec4(at, 1.0);
    float scale = length(modelViewMatrix[0].xyz);
    view.xy += mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * position.xy * size * scale;
    gl_Position = projectionMatrix * view;
  }
`,yn=`
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vKind;
  varying float vLight;
  varying float vPhase;
  ${ao}
  ${Ka}

  /** Signed distance to a five-pointed star (after Inigo Quilez). */
  float star5(vec2 p, float r, float inner) {
    const vec2 k1 = vec2(0.809016994375, -0.587785252292);
    const vec2 k2 = vec2(-k1.x, k1.y);
    p.x = abs(p.x);
    p -= 2.0 * max(dot(k1, p), 0.0) * k1;
    p -= 2.0 * max(dot(k2, p), 0.0) * k2;
    p.x = abs(p.x);
    p.y -= r;
    vec2 ba = inner * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
    float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
    return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
  }

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float a;
    float cover;
    vec3 col;
    if (vKind < 0.5) {
      float d = star5(vUv, 0.46, 0.5) - 0.1;
      vec4 c = glowBody(d, vTint, 1.0 - smoothstep(0.7, 1.0, r), cover);
      col = c.rgb;
      a = c.a;
    } else if (vKind < 1.5) {
      float cross_ = sharpCrossStar(vUv, 0.95, 0.42);
      float core = exp(-r * r * 26.0);
      a = clamp(cross_ + core + exp(-r * r * 5.0) * 0.4, 0.0, 1.0);
      col = mix(vTint, vec3(1.0), clamp(core * 1.6 + cross_ * 0.8, 0.0, 1.0));
      cover = 0.0;
    } else {
      // a crisp grain in a little glow, winking as it turns
      float grain = 1.0 - smoothstep(0.26, 0.4, r);
      a = max(grain, exp(-r * r * 6.0) * 0.45 * (1.0 - smoothstep(0.7, 1.0, r))) * (0.72 + 0.28 * sin(vPhase));
      col = mix(vTint, vec3(1.0), grain * 0.6);
      cover = grain * 0.6;
    }
    a *= vLight;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // premultiplied: solid where cover is 1, pure added light where it is 0
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover);
  }
`;function bn(e,t){const o=new Me;o.setAttribute("position",new ht([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),o.setIndex([0,1,2,0,2,3]);const a=(s,r,l)=>o.setAttribute(s,new Se(new Float32Array(t.flatMap(l)),r));a("aFrom",3,s=>s.from.toArray()),a("aTo",3,s=>s.to.toArray()),a("aLook",4,s=>[s.delay,s.life,s.size,s.kind]),a("aMove",4,s=>[s.repeat,s.spin,s.drop,s.phase]),a("aTint",3,s=>new bt(s.tint).toArray()),o.instanceCount=t.length;const i=new it({transparent:!0,depthWrite:!1,side:dt,premultipliedAlpha:!0,uniforms:{uTime:{value:0},uStop:{value:0}},vertexShader:xn,fragmentShader:yn}),n=new j(o,i);return n.renderOrder=7,n.frustumCulled=!1,n.userData.keepsAim=!0,e.add(n),n}function go(e,t,o,a,i,n){const s=new it({transparent:!0,depthWrite:!1,side:dt,blending:n?Ha:$a,uniforms:{uTime:{value:0},uOpacity:{value:0},...a},vertexShader:Za,fragmentShader:o}),r=new j(t,s);return r.renderOrder=i,r.frustumCulled=!1,e.add(r),r}function Mn(e,t){const o=e?Math.atan2(e.y*t,e.x*t):0,a=new q(1+.3*t*Math.sin(o),.04,.3*Math.cos(o)).normalize(),i=new q(0,1,0).cross(a).normalize();return{right:i,up:a.clone().cross(i),normal:a}}function ia(e){const t=X.clamp((e-Qe)/Ya,0,ie),o=Math.min(ie-1,Math.floor(t)),a=Math.min(1,(t-o)/un),i=a*a*(3-2*a),[n,s]=Oo[o],[r,l]=Oo[o+1];return{drawn:o+i,x:n+(r-n)*i,y:s+(l-s)*i,down:t>0&&t<ie&&a<1}}function Sn(e){const t=new Z,o=e.facing;t.scale.x=o;const a=e.hitbox.rangeX,i=(typeof e.hitbox.halfZ=="number"?e.hitbox.halfZ:85)*cn,n=i,{right:s,up:r,normal:l}=Mn(e.aim,o),c=new q(Nt.x,Nt.y,0),f=(b,w)=>c.clone().addScaledVector(s,b*n).addScaledVector(r,w*n),u=(b,w,F)=>{const p=f(Math.cos(b)*w,Math.sin(b)*w);return{from:p,to:new q(a*F,p.y,p.z)}},h=go(t,new G(n*2.24,n*2.24),dn,{uOpen:{value:0},uDraw:{value:0},uLit:{value:0},uFlash:{value:0},uStarTurn:{value:0},uCorners:{value:Oo.map(([b,w])=>new Wt(b,w))}},4,!1);h.userData.keepsAim=!0,h.position.copy(c),h.quaternion.setFromRotationMatrix(new Wa().makeBasis(s,r,l));const d=hn(5),v=new G(a+34-Nt.x,i*2.5);v.rotateX(-Math.PI/2);const S=go(t,v,mn,{uHead:{value:0},uAspect:{value:(a+34-Nt.x)/(i*1.25)},uGold:St(wt.gold),uBlue:St(wt.blue),uViolet:St(wt.violet)},1,!0);S.userData.keepsAim=!0,S.position.set((Nt.x+a+34)/2,2.4,0);const M=Array.from({length:6},(b,w)=>({mesh:ho(t,n*d(1.7,2.1),Ti,{uErode:{value:0},uSeed:{value:w*.37},uDeep:St(3871122),uMid:St([wt.violet,wt.blue][w%2]),uTint:St([12159743,8176895,16762977][w%3])},{order:2}),to:new q(a*(.36+w*.115),Nt.y+d(-.2,.2)*n,d(-.25,.25)*n),delay:vt+w*.05})),m=Array.from({length:9},(b,w)=>{const F=a*d(1,1.12)-Nt.x,p=new G(F,d(20,44));p.translate(F/2,0,0);const L=go(t,p,vn,{uHead:{value:0},uTail:{value:0},uColor:St(po[w%3])},3,!0);return L.position.copy(u(w*2.4,Math.sqrt((w+.4)/9)*.86,1).from),{mesh:L,start:vt+w*5%9*.04}}),g=[],T=e.stillHeld?2:1,y=(b,w,F,p)=>{for(let L=0;L<w*T;L++)g.push({...u(d(0,Ae),Math.sqrt(d())*.88,d(.8,1.08)),delay:vt+(L+d(0,.9))/w*xe,life:d(...p),size:d(...F),kind:b,repeat:oa,spin:d(-7,7),drop:0,phase:d(0,Ae),tint:po[L%3]})};y(0,me.stars,[24,56],[.5,.85]),y(1,me.sparkles,[20,44],[.35,.7]),y(3,me.dust,[6,12],[.5,.95]);const x=210;for(let b=0;b<x;b++){const w=Qe+(b+.5)/x*Ya*ie,F=ia(w),p=f(F.x,F.y);g.push({from:p,to:p.clone().add(new q(d(-13,13),d(-8,18),d(-13,17))),delay:w,life:d(.34,.7),size:d(5,10.5),kind:3,repeat:0,spin:0,drop:d(40,150),phase:d(0,Ae),tint:[16777215,16771504,14861567][b%3]})}const O=bn(t,g),W=ho(t,30,na,{uColor:St(16774102)},{additive:!0,order:8,viewZ:6}),A=ho(t,n*5.4,na,{uColor:St(14135551)},{additive:!0,order:8,viewZ:12});A.position.copy(c);const C=Array.from({length:me.butterflies*T},(b,w)=>({b:wn(t,d(28,46),po[(w+1)%3],w*1.7),...u(w*2.4+1,Math.sqrt((w%15+.6)/15)*.82,d(.8,1.05)),start:vt+.02+w/me.butterflies*xe*.96,life:d(.62,.8),roll:d(-.5,.5),sway:d(3,7),rate:d(30,40)}));let k=e.stillHeld?Yo:xe,z=!!e.stillHeld;const R=(b,w,F)=>{if(b<w)return-1;const p=Math.floor((b-w)/F)*F;return w+p>=vt+k?-1:b-w-p},N={root:t,duration:vt+k+ea,update(b){var K;const w=b-vt;z&&!((K=e.stillHeld)!=null&&K.call(e))&&(z=!1,k=X.clamp(w,xe,Yo),N.duration=vt+k+ea);const F=ia(b),p=h.material.uniforms;p.uTime.value=b,p.uOpen.value=Dt(tt(b,0,.13),2)*1.03,p.uDraw.value=b<Qe?0:F.drawn,p.uLit.value=tt(b,vt-.05,vt+.02)*(1-.45*tt(w,k,k+.2)),p.uOpacity.value=1-tt(w,k,k+.28),p.uStarTurn.value=.5*Math.max(0,w),p.uFlash.value=tt(w,-.05,0)*(1-tt(w,.03,.24))**1.6,W.position.copy(f(F.x,F.y)),W.material.uniforms.uOpacity.value=F.down?.85:0,A.material.uniforms.uOpacity.value=w<-.03?0:.5*tt(w,-.03,.02)*(1-tt(w,.02,.26))**2;const L=S.material.uniforms;L.uTime.value=b,L.uHead.value=1.35*Dt(tt(w,0,.4),2),L.uOpacity.value=w<0?0:.95*(1-tt(w,k+.05,k+.57));for(const E of M){const I=Math.max(0,R(b,E.delay,.8))/.8;E.mesh.position.lerpVectors(c,E.to,Dt(I,2.4)),E.mesh.scale.setScalar(.35+.85*Dt(I)),E.mesh.material.uniforms.uTime.value=b,E.mesh.material.uniforms.uErode.value=.05+.85*I,E.mesh.material.uniforms.uOpacity.value=I<=0?0:Math.min(1,I*9)*(1-I**1.8)*.2}for(const{mesh:E,start:I}of m){const J=R(b,I,.6),U=E.material.uniforms;U.uTime.value=b+I*5,U.uHead.value=1.25*Dt(tt(J,0,.16),2),U.uTail.value=1.1*tt(J,.2,.52)**1.4,U.uOpacity.value=J<0?0:1.3*(1-tt(J,.34,.54))}O.material.uniforms.uTime.value=b,O.material.uniforms.uStop.value=vt+k;for(const E of C){const I=tt(R(b,E.start,oa),0,E.life),J=Dt(I,1.7);E.b.group.position.lerpVectors(E.from,E.to,J),E.b.group.position.y+=Math.sin(b*11+E.b.phase)*E.sway*J,E.b.group.position.z+=Math.cos(b*8+E.b.phase)*E.sway*J,E.b.group.rotation.set(-.36,0,E.roll+Math.sin(b*7+E.b.phase)*.28),E.b.group.scale.setScalar(.3+.7*Dt(tt(I,0,.22))),zi(E.b,b,E.rate,I<=0?0:Math.min(1,I*10)*(1-tt(I,.68,1)))}}};return N}const na=`
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec3 uColor;
  void main() {
    float r2 = dot(vUv, vUv);
    float fall = max(0.0, 1.0 - sqrt(r2));
    float a = clamp(exp(-r2 * 22.0) + exp(-r2 * 6.0) * 0.5 * fall, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), exp(-r2 * 18.0)), a);
    #include <colorspace_fragment>
  }
`;function An(e){return e.kind==="cast"&&e.vfxId==="mage_star_scrawl"?Sn(e):null}const lt=Math.PI*2,{built:Mt,swell:wo,crack:Ot,shatter:Ve}=Bi;var Pa,Ca;const _n=((Ca=(Pa=Gi.fx)==null?void 0:Pa.zone)==null?void 0:Ca.strikes)??[],ra=.5,Y=8,xo={slow:.28,fast:.6},te={first:21,second:40,at:.66,flame:215},kt=[4855464,8137448,11032055,14860031],Oe=[223649,1740768,3718648,12248829],ne=[11817737,16498468,16766287,16707722],Je=[kt,Oe,kt,ne,kt,Oe,kt,ne],Ft=(e,t,o)=>X.clamp((e-t)/(o-t),0,1),yo=(e,t=3)=>1-(1-e)**t;function no(e){let t=e*9301+49297;return(o=0,a=1)=>(t=(t*9301+49297)%233280,o+t/233280*(a-o))}const Lt=([e,t],o)=>[e*Math.cos(o)-t*Math.sin(o),e*Math.sin(o)+t*Math.cos(o)],Bt=(e,t,o)=>Array.from({length:o+1},(a,i)=>e+(t-e)*i/o),bo=e=>e>.72?.25*Math.sqrt(Math.max(0,1-((e-.72)/.28)**2)):.07+.18*X.smoothstep(e,.3,.72),pe={at:.845,size:.06};function Tn(){const e=no(5),t=[],o=(r,l)=>{const c=new bt(l);c.offsetHSL(e(-.012,.012),0,e(-.04,.04)),t.push({outline:r,tint:c})},a=lt/Y/2,i=r=>{const l=Math.abs((r+a)%(a*2)-a);for(let c=1;c>.7;c-=.005)if(Math.hypot(c*Math.cos(a-l)-pe.at,c*Math.sin(a-l))<pe.size+.012||c*Math.sin(l)<bo(c*Math.cos(l)))return c;return .7};t.push({outline:Bt(0,lt,160).slice(0,-1).map(r=>Lt([i(r)+.02,0],r)),tint:null});const n=[.37,.53,.69,.84,.99],s=[-.93,-.34,.34,.93];for(let r=0;r<Y;r++){const l=r/Y*lt,c=Je[r],f=c===kt?Oe:kt,u=n.map((m,g)=>s.map((T,y)=>[m+(g%4?e(-.022,.022)-.05*T*T:0)-(g===4?.075*T*T:0),T+(y%3?e(-.09,.09):0)])),h=(m,g)=>Bt(0,1,4).map(T=>{const y=m[0]+(g[0]-m[0])*T;return[y,(m[1]+(g[1]-m[1])*T)*bo(Math.min(y,.975))]});for(let m=0;m<n.length-1;m++)for(let g=0;g<s.length-1;g++){const T=[...h(u[m][g],u[m+1][g]),...h(u[m+1][g+1],u[m][g+1])].map(x=>Lt(x,l)),y=g===1?[3,2,2,3][m]:e()<.18?3:m===3?1:Math.floor(e(c===ne?1:0,2.6));o(T,e()<.1?f[2]:c[y])}const d=l+a,v=(m,g)=>{const T=y=>Math.max(.004,y*Math.sin(a)-bo(y*Math.cos(a))*.96-.02);o([...Bt(m,g,4).map(y=>[y,T(y)]),...Bt(g,m,4).map(y=>[y,-T(y)])].map(y=>Lt(y,d)),kt[0])};v(.39,.52),v(.52,.69),o(Bt(0,lt,12).slice(0,-1).map(m=>Lt([pe.at+Math.cos(m)*pe.size*.86,Math.sin(m)*pe.size*.86],d)),r%2?Oe[2]:ne[2]);const S=m=>.088*Math.sqrt(Math.max(0,1-((m-.235)/.105)**2))*(.62+1.6*(m-.13)),M=Bt(.132,.338,8);o([...M.map(m=>[m,S(m)]),...[...M].reverse().map(m=>[m,-S(m)])].map(m=>Lt(m,d)),r%2?kt[3]:kt[2])}return o(Bt(0,lt,20).slice(0,-1).map(r=>Lt([.108,0],r)),ne[3]),t}const _e=(()=>{const e=no(31),t=(o,a,i)=>Array.from({length:o},(n,s)=>Lt([a+e(-.07,.07),0],i+(s+e(-.22,.22))/o*lt));return[...t(4,.3,.5),...t(9,.78,.1)]})(),sa={position:3,aLead:1,aSeed:1,aTint:3};let Mo=null;function kn(){if(!Mo){const t=no(23),o={position:[],aLead:[],aSeed:[],aTint:[]};for(const{outline:a,tint:i}of Tn()){const n=a.reduce((l,c)=>l+c[0],0)/a.length,s=a.reduce((l,c)=>l+c[1],0)/a.length,r=t();a.forEach((l,c)=>{const f=a[(c+1)%a.length],u=Math.hypot(f[0]-l[0],f[1]-l[1]);if(u<1e-4)return;const h=Math.abs((f[0]-l[0])*(s-l[1])-(f[1]-l[1])*(n-l[0]))/u;for(const[d,v,S]of[[n,s,h],[...l,0],[...f,0]])o.position.push(d,0,v),o.aLead.push(i?S:-1),o.aSeed.push(r),o.aTint.push(...(i??new bt(1182250)).toArray())})}Mo=Object.fromEntries(Object.entries(o).map(([a,i])=>[a,new Float32Array(i)]))}const e=new Le;for(const t of Object.keys(sa))e.setAttribute(t,new Re(Mo[t],sa[t]));return e}const zn=`
  attribute float aLead;
  attribute float aSeed;
  attribute vec3 aTint;
  uniform float uTurn;
  uniform float uRadius;
  varying vec2 vHome;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;

  void main() {
    vec2 p = position.xz * uRadius;
    vHome = p;
    vTint = aTint;
    vLead = aLead < 0.0 ? -1.0 : aLead * uRadius;
    vSeed = aSeed;
    vec2 at = vec2(p.x * cos(uTurn) - p.y * sin(uTurn), p.x * sin(uTurn) + p.y * cos(uTurn));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at.x, 3.0, at.y, 1.0);
  }
`,Rn=`
  uniform float uReveal;
  uniform float uLit;
  uniform float uPulse;
  uniform float uCrack;
  uniform float uFoot;
  uniform float uGone;
  uniform float uRadius;
  uniform vec2 uPieces[${_e.length}];
  varying vec2 vHome;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;
  float bend(float x) { return abs(fract(x) - 0.5) - 0.25; }

  void main() {
    float r = length(vHome) / uRadius;
    float show = smoothstep(r * 0.75, r * 0.75 + 0.4, uReveal * 1.2);
    // plain clear colour, each pane a shade of its own, a little brighter in the middle where the light comes through
    float inside = smoothstep(0.8, 7.0, vLead);
    float light = 0.34 + 0.62 * uLit + 0.2 * uPulse;
    vec3 col = vTint * (0.72 + 0.28 * inside) * (0.88 + 0.24 * vSeed) * light;
    col = mix(col, mix(vTint, vec3(1.0), 0.75), inside * (uLit * 0.1 + uPulse * 0.1));

    // white hot where a pillar comes out of it
    float slice = ${(lt/Y).toFixed(6)};
    float around = mod(atan(vHome.y, vHome.x) + slice * 0.5, slice) - slice * 0.5;
    float foot = length(vec2(r * cos(around) - ${te.at.toFixed(2)}, r * sin(around)));
    foot = uFoot > 0.0 ? exp(-foot * foot / (uFoot * uFoot)) : 0.0;

    // lead: a plain dark line, with a little coloured light spilling over it
    float lead = 1.0 - smoothstep(1.3, 2.3, vLead);
    vec3 bar = mix(vec3(0.03, 0.017, 0.08), vTint * 0.6, 0.16 * uLit + 0.1 * uPulse);
    if (vLead < 0.0) bar = vec3(0.02, 0.011, 0.06) + vec3(0.09, 0.035, 0.24) * (0.35 * uLit + 0.2 * uPulse);
    col = mix(col, bar, lead);
    col = mix(col, mix(vTint, vec3(1.0), 0.85), foot * foot * 0.95);

    // the cracks, straight with sharp bends as in glass: how far it is to the nearest one
    vec2 at = vHome + vec2(bend(dot(vHome, vec2(0.006, 0.019))) + 0.5 * bend(dot(vHome, vec2(-0.031, 0.022))), bend(dot(vHome, vec2(0.02, -0.007)) + 0.3) + 0.5 * bend(dot(vHome, vec2(0.024, 0.033)))) * 13.0;
    vec2 own = uPieces[0] * uRadius;
    for (int i = 1; i < ${_e.length}; i++) {
      vec2 other = uPieces[i] * uRadius;
      if (distance(at, other) < distance(at, own)) own = other;
    }
    float rim = 1e3;
    for (int i = 0; i < ${_e.length}; i++) {
      vec2 to = uPieces[i] * uRadius - own;
      if (dot(to, to) > 1.0) rim = min(rim, dot(own + to * 0.5 - at, normalize(to)));
    }
    // they run from the middle outwards
    float cracked = smoothstep(r * 0.8, r * 0.8 + 0.18, uCrack * 1.1);
    col = mix(col, vec3(0.9, 0.86, 1.0), (1.0 - smoothstep(0.35, 1.35, rim)) * cracked * 0.85);

    float a = show * (1.0 - uGone) * 0.95;
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`,On=`
  attribute float aPetal;
  uniform float uTurn;
  uniform float uWidth;
  uniform float uHeight;
  uniform float uTime;
  uniform float uSince;
  uniform float uThick;
  uniform float uFar;
  uniform float uWall;
  uniform vec3 uTints[${Y}];
  varying float vUp;
  varying float vFace;
  varying float vPetal;
  varying float vAcross;
  varying float vBack;
  varying vec3 vTint;
  void main() {
    float a = aPetal * ${(lt/Y).toFixed(6)} + uTurn;
    // it spreads where it bursts out of the glass
    float w = uWidth * (1.0 + 0.15 * exp(-position.y * 26.0));
    // only its near side is seen, so a full round would seem to stand in front of its petal: keep it shallow
    // the first ones are flames: they flare up one after another and sway at the tip
    float flame = 1.0 - uThick;
    float lit = clamp((uSince - aPetal * 0.03) / 0.3, 0.0, 1.0);
    float tall = uHeight * mix(1.0, lit * (2.0 - lit) * (1.0 + 0.05 * sin(uTime * 7.0 + aPetal * 2.4)), flame);
    float sway = flame * position.y * position.y * (7.0 * sin(uTime * 4.2 + aPetal * 1.9) + 3.0 * sin(uTime * 9.7 + aPetal * 3.1));
    vec3 p = vec3(cos(a) * uFar + position.x * w + sway, position.y * tall, max(sin(a) * uFar, uWall) + position.z * w * 0.3);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 up = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
    vec3 seen = normalize(-mv.xyz);
    seen = normalize(seen - up * dot(seen, up));
    vFace = dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), seen);
    vUp = position.y;
    vAcross = position.x;
    vBack = smoothstep(0.35, -0.75, sin(a));
    vPetal = aPetal;
    vTint = uTints[int(aPetal + 0.5)];
    gl_Position = projectionMatrix * mv;
  }
`,Fe=1.7,Fn=`
  uniform float uTime;
  uniform float uThick;
  uniform float uOpacity;
  uniform float uPulse;
  varying float vUp;
  varying float vFace;
  varying float vPetal;
  varying float vAcross;
  varying float vBack;
  varying vec3 vTint;
  ${ao}
  void main() {
    float f = clamp(vFace, 0.0, 1.0);
    float x = sqrt(1.0 - f * f);
    // light too strong for the eye, as in 별 마법: the inside is white, and only towards the sides does its colour show,
    // pale at first, then full, then spilling out softly. dist: 1 = the pillar's radius
    // A flame is fullest low down and runs out into a point; everything is measured from that outline.
    float up = (vUp - 0.2) / 0.66;
    float outline = up < 0.0 ? 1.0 - 0.4 * up * up * 9.0 : 1.0 - pow(up, 1.5);
    float dist = x * ${Fe.toFixed(2)} + (1.0 - outline) * (1.0 - uThick);
    float rush = vnoise(vec2(vAcross * 5.0 + vPetal * 9.0, vUp * 3.2 - uTime * 7.0)) * 0.6 + vnoise(vec2(vAcross * 13.0 + vPetal * 5.0, vUp * 5.0 - uTime * 12.0)) * 0.4 - 0.5;
    float d = dist - 0.12 * uPulse + rush * 0.3 * smoothstep(0.05, 0.5, dist);
    float white = 1.0 - smoothstep(0.34, 0.94, d);
    // light racing upwards leaves pale streaks of colour in the white; the far pillars keep more of theirs, for depth
    float streak = smoothstep(0.02, 0.3, rush) * smoothstep(0.04, 0.3, dist);
    vec3 col = mix(vTint, vec3(1.0), white * white * (1.0 - 0.4 * streak) * (1.0 - 0.82 * vBack) * mix(0.8, 1.0, uThick));
    float solid = 1.0 - smoothstep(0.72, 1.12, d);
    float spill = exp(-max(dist - 0.72, 0.0) * 3.4) * (1.0 - smoothstep(1.2, ${Fe.toFixed(2)}, dist));
    float c = max(solid * (0.94 - 0.2 * vBack), spill * 0.7);
    float span = mix(0.35 + 0.65 * smoothstep(0.0, 0.3, vUp), 1.0 - smoothstep(0.7, 1.0, vUp), uThick) * mix(0.8, 1.0, uThick) * (1.0 - smoothstep(0.94, 1.0, vUp));
    // no hard rim where it meets the glass
    float a = c * span * smoothstep(0.0, 0.035, vUp) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // the spill is light, not paint: partly added
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * mix(0.6, 1.0, solid));
  }
`,En=9,Ln=`
  attribute vec2 aStar;
  uniform float uTime;
  uniform float uTurn;
  uniform float uWidth;
  uniform float uHeight;
  uniform float uThick;
  uniform float uFar;
  uniform float uWall;
  uniform vec3 uTints[${Y}];
  varying vec2 vAt;
  varying float vShow;
  varying vec3 vTint;
  float rnd(float n) { return fract(sin(n * 91.7 + 3.1) * 43758.5453); }
  void main() {
    float id = aStar.y + aStar.x * 17.0;
    float go = uTime * mix(0.75, 1.15, rnd(id)) + rnd(id + 1.0);
    float u = fract(go);
    float turnId = id + floor(go) * 5.0;
    float w = uWidth / ${Fe.toFixed(2)};
    float a = aStar.x * ${(lt/Y).toFixed(6)} + uTurn;
    // drawn together towards the tip of a flame, spread over the whole of a thick pillar
    float across = (rnd(turnId + 2.0) * 2.0 - 1.0) * mix(0.95 - 0.8 * u, 0.78, uThick) * w + 2.5 * sin(uTime * 3.0 + id);
    vec3 p = vec3(cos(a) * uFar + across, u * uHeight * mix(0.92, 0.72, uThick) + 6.0, max(sin(a) * uFar, uWall) + w * 0.4);
    float size = mix(9.0, 17.0, rnd(turnId + 3.0)) * mix(1.0, 1.55, uThick) * (0.8 + 0.2 * sin(uTime * 13.0 + id * 2.0));
    // they shrink away while still white: a fading white star would turn grey
    size *= smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.55, 1.0, u));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    mv.xy += position.xy * size * length(modelViewMatrix[0].xyz);
    vAt = position.xy;
    vShow = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.93, 1.0, u));
    vTint = uTints[int(aStar.x + 0.5)];
    gl_Position = projectionMatrix * mv;
  }
`,Pn=`
  uniform float uOpacity;
  varying vec2 vAt;
  varying float vShow;
  varying vec3 vTint;
  void main() {
    vec2 q = abs(vAt);
    float arms = sqrt(q.x) + sqrt(q.y);
    float star = 1.0 - smoothstep(0.72, 0.98, arms);
    float r2 = dot(vAt, vAt);
    // the haze in the pillar's colour is what lets a white star stand out in white light
    float haze = exp(-r2 * 5.5) * (1.0 - smoothstep(0.6, 1.0, r2)) * 0.55;
    float a = max(star * 0.92, haze) * vShow * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(mix(vTint, vec3(1.0), 0.12), vec3(1.0), star), a);
    #include <colorspace_fragment>
  }
`,Qa=34,la=(()=>{const e=no(47);return Array.from({length:Qa},()=>{const t=Lt([Math.sqrt(e(.03,.8)),0],e(0,lt)),o=d=>Math.hypot(d[0]-t[0],d[1]-t[1]),[a,i]=[..._e].sort((d,v)=>o(d)-o(v)),[n,s]=[i[0]-a[0],i[1]-a[1]],r=((n*(a[0]+i[0])+s*(a[1]+i[1]))/2-t[0]*n-t[1]*s)/(n*n+s*s),l=[t[0]+n*r,t[1]+s*r],c=Math.hypot(...l),f=Je[(Math.round(Math.atan2(l[1],l[0])/lt*Y)%Y+Y)%Y],u=e(14,46),h=Math.atan2(l[1],l[0])+e(-.9,.9);return{from:[...l,c*.15+e(0,.06)],fly:[Math.cos(h)*u,e(75,165),Math.sin(h)*u],look:[e(5,11),e(.45,1),e(0,lt),e(5,11)*(e()<.5?-1:1)],tint:new bt(f[e()<.35?3:2]).toArray()}})})(),Cn=`
  attribute vec3 aFrom;
  attribute vec3 aFly;
  attribute vec4 aLook;
  attribute vec3 aTint;
  uniform float uSince;
  uniform float uTurn;
  uniform float uRadius;
  varying vec3 vTint;
  varying float vShine;
  varying float vShow;

  vec2 turned(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
  void main() {
    float since = uSince - aFrom.z;
    // up, down again, and there it lies
    float t = clamp(since, 0.0, aFly.y / 210.0);
    vec3 mid = vec3(aFrom.x * uRadius, 5.0, aFrom.y * uRadius) + vec3(aFly.x * t, aFly.y * t - 210.0 * t * t, aFly.z * t);
    float flip = aLook.w * t;
    vec3 p = vec3(position.x, 0.0, position.y * aLook.y) * aLook.x;
    vec3 n = vec3(0.0, 1.0, 0.0);
    p.yz = turned(p.yz, flip);
    n.yz = turned(n.yz, flip);
    p.xz = turned(p.xz, aLook.z + flip * 0.4);
    n.xz = turned(n.xz, aLook.z + flip * 0.4);
    p += mid;
    p.y = max(p.y, 4.0);
    p.xz = turned(p.xz, uTurn);
    vTint = aTint;
    vShine = pow(abs(dot(n, normalize(vec3(0.3, 0.55, 0.78)))), 6.0);
    vShow = step(0.0, since);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`,Un=`
  uniform float uGone;
  varying vec3 vTint;
  varying float vShine;
  varying float vShow;
  void main() {
    float a = vShow * (1.0 - uGone) * 0.95;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vTint, vec3(1.0), 0.18 + 0.75 * vShine), a);
    #include <colorspace_fragment>
  }
`,In=`
  varying vec2 vAt;
  void main() {
    vAt = vec2(position.x, -position.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Wn=`
  varying vec2 vAt;
  uniform float uTime;
  uniform float uTurn;
  uniform float uRadius;
  uniform float uOpacity;
  uniform vec3 uTints[8];
  void main() {
    vec2 p = vAt / uRadius;
    float r = length(p);
    vec3 sum = vec3(0.0);
    float weight = 0.0;
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float a = fi / 16.0 * 6.2831853 + uTurn + 0.09 * sin(uTime * 1.3 + fi * 2.1);
      float far = mod(fi, 2.0) < 0.5 ? 1.0 : 0.78;
      vec2 d = p - vec2(cos(a), sin(a)) * (far + 0.05 * sin(uTime * 1.7 + fi * 1.3));
      float w = exp(-dot(d, d) * (mod(fi, 2.0) < 0.5 ? 13.0 : 17.0)) * (0.85 + 0.15 * sin(uTime * 2.6 + fi * 1.9));
      sum += uTints[i / 2] * w;
      weight += w;
    }
    float edge = 1.0 - smoothstep(1.0, 1.42, r);
    float a = (1.0 - exp(-weight * 1.25)) * edge * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(sum / max(weight, 0.001), a);
    #include <colorspace_fragment>
  }
`;function Hn(e,t){const o=new Z,{radius:a}=e,i={value:0},n={value:0},s={value:a},r=new it({transparent:!0,depthWrite:!1,side:dt,uniforms:{uTime:i,uTurn:n,uRadius:s,uOpacity:{value:0},uTints:{value:Array.from({length:Y},(p,L)=>new bt(Je[L][L%4===3?1:2]))}},vertexShader:In,fragmentShader:Wn}),l=new j(new G(a*3,a*3),r);l.rotation.x=-Math.PI/2,l.position.y=1.8,l.renderOrder=1,o.add(l);const c=new it({transparent:!0,depthWrite:!1,side:dt,uniforms:{uTurn:n,uRadius:s,uReveal:{value:0},uLit:{value:0},uPulse:{value:0},uCrack:{value:0},uFoot:{value:0},uGone:{value:0},uPieces:{value:_e.map(([p,L])=>new Wt(p,L))}},vertexShader:zn,fragmentShader:Rn}),f=new j(kn(),c);f.renderOrder=3,o.add(f);const u=new Me;u.setAttribute("position",new ht([-.9,-.7,0,1,-.35,0,.35,1,0,-.55,.5,0],3)),u.setIndex([0,1,2,0,2,3]);const h=p=>new Se(new Float32Array(la.flatMap(p)),p(la[0]).length);u.setAttribute("aFrom",h(p=>p.from)),u.setAttribute("aFly",h(p=>p.fly)),u.setAttribute("aLook",h(p=>p.look)),u.setAttribute("aTint",h(p=>p.tint)),u.instanceCount=Qa;const d=new it({transparent:!0,depthWrite:!1,side:dt,uniforms:{uTurn:n,uRadius:s,uSince:{value:0},uGone:c.uniforms.uGone},vertexShader:Cn,fragmentShader:Un}),v=new j(u,d);v.renderOrder=4,o.add(v);const S=new Ni(1,1,1,40,32,!0).translate(0,.5,0),M=new Me;M.setIndex(S.index),M.setAttribute("position",S.getAttribute("position"));const m=Array.from({length:Y},(p,L)=>L),g=new Se(new Float32Array(m),1);M.setAttribute("aPetal",g),M.instanceCount=Y;const T=new it({transparent:!0,depthWrite:!1,blending:Ga,blendSrc:Na,blendDst:Da,uniforms:{uTime:i,uTurn:n,uWidth:{value:0},uHeight:{value:330},uFar:{value:te.at*a},uWall:{value:t+4},uTints:{value:Je.map(p=>new bt(p===ne?wt.gold:p===Oe?wt.blue:wt.violet))},uSince:{value:0},uThick:{value:0},uPulse:{value:0},uOpacity:{value:0}},vertexShader:On,fragmentShader:Fn}),y=new j(M,T);y.renderOrder=5,o.add(y);const x=new Me;x.setAttribute("position",new ht([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),x.setIndex([0,1,2,0,2,3]);const O=Array.from({length:Y*En},(p,L)=>[L%Y,Math.floor(L/Y)]);x.setAttribute("aStar",new Se(new Float32Array(O.flat()),2)),x.instanceCount=O.length;const{uTime:W,uTurn:A,uWidth:C,uHeight:k,uThick:z,uFar:R,uWall:N,uTints:b}=T.uniforms,w=new it({transparent:!0,depthWrite:!1,uniforms:{uTime:W,uTurn:A,uWidth:C,uHeight:k,uThick:z,uFar:R,uWall:N,uTints:b,uOpacity:{value:0}},vertexShader:Ln,fragmentShader:Pn}),F=new j(x,w);F.renderOrder=6,o.add(F);for(const p of[l,f,v,y,F])p.frustumCulled=!1;return{root:o,duration:Ve+ra,update(p){i.value=p;const L=Math.min(p,Ot);n.value=xo.slow*L+(xo.fast-xo.slow)*Math.max(0,L-wo);const K=_n.reduce((Tt,ct)=>p>=ct.at?Math.max(Tt,Math.exp(-(p-ct.at)*6)):Tt,0),E=X.smoothstep(p,wo,wo+.35),I=X.smoothstep(p,Ot-.25,Ot+.1),J=Ft(p,Ve,Ve+ra),U=c.uniforms;U.uReveal.value=yo(Ft(p,0,Mt),2),U.uLit.value=(.72*X.smoothstep(p,.15,Mt+.15)+.28*E)*(1-.35*I),U.uPulse.value=K*(1-I),U.uCrack.value=yo(Ft(p,Ot,Ot+.2),2),U.uGone.value=J,d.uniforms.uSince.value=p-Ot,v.visible=p>=Ot,r.uniforms.uOpacity.value=(.3*Ft(p,.1,Mt+.15)+.12*E+.05*K)*(1-Ft(p,Ot,Ve+.2));const $=T.uniforms,rt=te.first*(.45+.55*yo(Ft(p,Mt,Mt+.3)));$.uWidth.value=Fe*(rt+(te.second-rt)*E)*(1-I)**1.5,U.uFoot.value=$.uWidth.value/Fe/a*(.75+.4*E)*(p>=Mt?1-I:0),$.uPulse.value=K;const de=Tt=>Math.sin(Tt/Y*lt+n.value);g.set(m.sort((Tt,ct)=>de(Tt)-de(ct))),g.needsUpdate=!0,$.uHeight.value=te.flame+(520-te.flame)*E,$.uThick.value=E,$.uSince.value=p-Mt,$.uOpacity.value=1-Ft(I,.8,1),y.visible=p>=Mt&&I<1,w.uniforms.uOpacity.value=Ft(p,Mt+.1,Mt+.4)*(1-I),F.visible=y.visible}}}function $n(e,t){return e.kind==="zone"&&e.vfxId==="mage_rose_cathedral"?Hn(e,t):null}const{clamp:Vn,smoothstep:ca}=X,jt=30,ua=.34,Dn=19*qa,Nn={deep:He.skyBlue,mid:He.skyBlue,milky:He.milkyPink,rim:He.skyBlue},Gn=`
  attribute vec3 way;
  uniform float wide;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // its points are already in the room, not on the ball
    vec4 eye = viewMatrix*vec4(position,1.);
    vec3 along = mat3(viewMatrix)*way;
    vec3 side = cross(along,eye.xyz);
    eye.xyz += side/max(length(side),1e-5)*(uv.y*2.-1.)*wide*(.15+.85*uv.x);
    gl_Position = projectionMatrix*eye;
  }
`,Bn=`
  uniform float light;
  varying vec2 vUv;
  void main() {
    float u = vUv.x, v = abs(vUv.y*2.-1.);
    float soft = pow(1.-v,1.6);
    float core = 1.-smoothstep(.0,.34,v);
    vec3 color = mix(vec3(.45,.14,1.),vec3(.04,.51,.94),smoothstep(.05,.7,u));
    color = mix(color,vec3(1.,.96,1.),core*(.35+.6*u));
    gl_FragColor = vec4(color,(soft*.55+core*.7)*pow(u,1.3)*(1.-smoothstep(.87,.93,u))*light); // not inside the glass
  }
`;function qn(){const e=new Le,t=new Re(new Float32Array(jt*6),3).setUsage(Zo),o=new Re(new Float32Array(jt*6),3).setUsage(Zo),a=[],i=[];for(let r=0;r<jt;r++)a.push(1-r/(jt-1),0,1-r/(jt-1),1),r&&i.push(r*2-2,r*2-1,r*2,r*2-1,r*2+1,r*2);e.setAttribute("position",t),e.setAttribute("way",o),e.setAttribute("uv",new ht(a,2)),e.setIndex(i);const n={wide:{value:0},light:{value:0}},s=new j(e,new it({uniforms:n,vertexShader:Gn,fragmentShader:Bn,transparent:!0,depthWrite:!1,side:dt,blending:Ha}));return s.frustumCulled=!1,s.renderOrder=2,{mesh:s,uniforms:n,position:t,way:o}}function jn(e){const t=Li(e,1,Nn),{root:o}=t,[a]=o.children,i=qn();o.add(i.mesh);const n=[0,1].map(h=>Pi(o,h?15:18,Ci[h?3:1],h*2.1,{order:6,viewZ:4})),s=[],r=new q,l=new q,c=new q,f=new q,u=(h,d)=>{let v=s.length-1;for(;v>0&&s[v-1].t>h;)v--;const S=s[v],M=s[Math.max(0,v-1)];return d.lerpVectors(M.at,S.at,S.t>M.t?Vn((h-M.t)/(S.t-M.t),0,1):1)};return{root:o,duration:t.duration,update(h,d){t.update(h,d),a.scale.multiplyScalar(qa);const v=h*9;for(n.forEach((M,m)=>{const g=v+m*Math.PI;M.position.set(Math.cos(g)*30,Math.sin(g)*11,Math.sin(g)*28),M.material.uniforms.uTime.value=h,M.material.uniforms.uOpacity.value=ca(h,.04,.14)}),o.updateWorldMatrix(!0,!1),s.push({at:new q().setFromMatrixPosition(o.matrixWorld),t:h});s.length>2&&s[1].t<h-ua;)s.shift();const S=s[0].t;for(let M=0;M<jt;M++){const m=Math.max(S,h-ua*M/(jt-1));u(m,l),f.subVectors(u(m+.02,f),u(m-.02,c));for(const g of[M*2,M*2+1])i.position.setXYZ(g,l.x,l.y,l.z),i.way.setXYZ(g,f.x,f.y,f.z)}i.position.needsUpdate=i.way.needsUpdate=!0,i.uniforms.wide.value=Dn*r.setFromMatrixScale(o.matrixWorld).y,i.uniforms.light.value=ca(h,.02,.1)}}}function Xn(e,t){if(!("vfxId"in e)||e.vfxId!=="mage_seeker_ball")return null;switch(e.kind){case"projectile":return jn(e);case"impact":return Ei(e,t);case"expire":return Fi(e,t);default:return null}}const gt=Math.PI*2,zt=.66,Ja=-.8,_=(e,t,o)=>X.clamp((e-t)/(o-t),0,1),Q=(e,t=3)=>1-(1-e)**t,re=e=>e>=1?1:1+2.2*(e-1)**3+1.2*(e-1)**2,et=(e,t,o,a)=>e<t?_(e,t-o,t):(1-_(e,t,t+a))**2;function $t(e){let t=e*9301+49297;return(o=0,a=1)=>(t=(t*9301+49297)%233280,o+t/233280*(a-o))}function Pe(e){const t=Math.max(0,Math.min(fe.length-1,e??0));return{index:t,palette:fe[t]}}function Vt(e){const t=new Z;return t.scale.x=e.facing??1,t}function Yn(e){const t=(e.variant??0)%3,{palette:o}=Pe(Math.floor((e.variant??0)/3));return t===2?Kn(e,o):Zn(e,o,t)}function Zn(e,t,o){const a=Vt(e),i=1.45,[n,s]=o===0?[i,-1.3]:[-1.4,1.35],r=Zt(a,Kt({inner:74,outer:146,from:n,to:s,arch:9}),t,o*3.7);Qt(r,u=>{u.position.y=46,u.rotation.x=o===0?.5:.24,u.scale.z=zt});const l=$t(o+2),c=Array.from({length:9},(u,h)=>{const d=.3+h/9*.7,v=n+(s-n)*d,S=Math.sign(s-n);return{from:[Math.cos(v)*138,46-Math.sin(v)*44*(o===0?1:.5),Math.sin(v)*124*zt],vel:[-Math.sin(v)*S*l(120,260)+Math.cos(v)*60,l(20,110),Math.cos(v)*S*l(120,260)*zt],delay:d*.08,life:l(.16,.3),size:l(4,7)}}),f=yt(a,t,c,{drag:6,lift:60});return{root:a,duration:.36,update(u){Jt(r,u,.11,.33),P(f,{uTime:u})}}}function Kn(e,t){const o=Vt(e),a=.15,i=Zt(o,Kt({inner:70,outer:150,from:2.25,to:-.36,arch:11}),t,8.1);Qt(i,u=>{u.rotation.x=-Math.PI/2+.16,u.position.set(6,52,0)});const n=Ua(o,172,62,t,3.3),s=_t(o,Ze({x0:40,x1:178,height:74}),t,{rays:9,seed:2}),r=Rt(o,74,t);r.position.x=128;const l=ue(o,190,t);l.position.set(134,14,0);const c=$t(11),f=yt(o,t,Array.from({length:16},()=>{const u=c(0,gt);return{from:[128+c(-18,18),4,c(-12,12)],vel:[Math.cos(u)*c(80,300)+60,c(160,420),Math.sin(u)*c(60,240)],delay:a+c(0,.03),life:c(.26,.52),size:c(4,9)}}),{drag:5.5,lift:-520});return{root:o,duration:.8,update(u){Jt(i,u,a,.42);const h=u-a,d=_(h,.1,.62);P(n,{uHead:_(h,0,.06)*1.02,uGlow:(1-_(h,.02,.4))**1.5,uOpacity:h<0?0:1-d**2}),P(s,{uTime:u,uHead:_(h,0,.07)*1.02,uRise:Q(_(h,0,.12)),uErode:_(h,.08,.4),uOpacity:h<0?0:1-_(h,.3,.42)}),P(r,{uTime:u,uRing:Q(_(h,0,.32))*.9,uRingWidth:.05,uFill:et(u,a+.02,.02,.35)*.6,uOpacity:h<0?0:1-_(h,.12,.34)}),P(l,{uOpacity:et(u,a+.02,.03,.18)}),P(f,{uTime:u})}}}function Qn(e){const{palette:t}=Pe(e.variant),o=Vt(e),a=1.75,i=-1.75,n=Zt(o,Kt({inner:92,outer:204,from:a,to:i,arch:16}),t,1.4),s=Zt(o,Kt({inner:96,outer:142,from:a-.15,to:i+.2,arch:7}),t,6.6);Qt(n,u=>{u.position.y=40,u.rotation.x=.3,u.scale.z=zt}),Qt(s,u=>{u.position.y=58,u.rotation.x=.46,u.scale.z=zt});const r=_t(o,ae({radius:182,from:a,to:i,height:96,flare:22}),t,{rays:22,seed:5});r.scale.z=zt;const l=Rt(o,214,t);l.scale.z=zt;const c=$t(21),f=yt(o,t,Array.from({length:30},(u,h)=>{const d=h/29,v=a+(i-a)*d+c(-.08,.08),S=c(140,192);return{from:[Math.cos(v)*S,c(2,26),Math.sin(v)*S*zt],vel:[Math.cos(v)*c(30,170),c(90,270),Math.sin(v)*c(30,170)],delay:.02+d*.12+c(0,.05),life:c(.35,.75),size:c(4,9)}}),{drag:3.6,lift:70});return{root:o,duration:.95,update(u){Jt(n,u,.17,.52),Jt(s,u-.05,.16,.4,.8);const h=u-.05;P(r,{uTime:u,uHead:_(h,0,.14)*1.02,uRise:Q(_(h,.02,.24)),uErode:_(h,.2,.66),uOpacity:h<0?0:1-_(h,.5,.72)}),P(l,{uTime:u,uFill:et(u,Ki,.08,.5)*.5,uOpacity:1}),P(f,{uTime:u})}}}function Jn(e){const t=fe[0],o=Vt(e),a=Ia(o,t,{radius:46,spread:2.5,height:112});a.position.y=3,a.rotation.y=Ja;const i=Rt(o,66,t),n=Yi;return{root:o,duration:n+.14,update(s){const r=_(s,n,n+.14),l=re(_(s,0,.1));a.scale.setScalar(Math.max(.01,l)),P(a,{uTime:s,uOpen:Q(_(s,0,.09))*(1-r)+.001,uFlash:et(s,.05,.05,.14)*.7,uOpacity:1-r}),P(i,{uTime:s,uRing:.72+.03*Math.sin(s*18),uRingWidth:.035,uFill:.22,uOpacity:Q(_(s,0,.08))*(1-r)})}}}function tr(e){const t=fe[0],o=Vt(e),a=Ia(o,t,{radius:50,spread:2.5,height:118});a.rotation.y=Ja;const i=ue(o,420,t,60);i.position.set(44,62,0);const n=Rt(o,170,t),s=Zt(o,Kt({inner:78,outer:168,from:-1.5,to:1.5,arch:10}),t,4.4);Qt(s,c=>{c.position.y=50,c.rotation.x=.42,c.scale.z=zt});const r=$t(33),l=yt(o,t,Array.from({length:34},()=>{const c=r(-1.25,1.25),f=r(220,760);return{from:[48,62+r(-16,16),r(-14,14)],vel:[Math.cos(c)*f,r(-60,380),Math.sin(c)*f],life:r(.22,.6),size:r(4,10)}}),{drag:6.5,lift:-260,stretch:.02});return{root:o,duration:.72,update(c){const f=_(c,.1,.3);a.scale.setScalar(1+.42*Q(_(c,0,.28))),P(a,{uTime:c,uOpen:1,uFlash:(1-_(c,0,.16))**1.5,uOpacity:(1-f)**1.4}),P(i,{uOpacity:et(c,.012,.012,.26)}),P(n,{uTime:c,uRing:.12+Q(_(c,0,.34))*.78,uRingWidth:.045*(1-.6*_(c,0,.34)),uFill:et(c,.01,.01,.3)*.7,uOpacity:1-_(c,.16,.4)}),Jt(s,c-.03,.12,.44),P(l,{uTime:c})}}}function ti(e,t,o,a){const i=Vt(e),n=e.hitbox.rangeX,s=_t(i,Ze({x0:-6,x1:n,height:22,z:6}),t,{rays:12,seed:7}),r=$t(44),l=Array.from({length:6},(f,u)=>{const h=Ii(i,r(34,52),t,u+1),d=(u+.4)/6;return h.position.set(n*d,9,r(-8,10)),{m:h,u:d,start:o*d}}),c=yt(i,t,Array.from({length:16},(f,u)=>{const h=u/15;return{from:[n*h,3,r(-6,10)],vel:[r(-190,-50),r(50,170),r(-50,50)],delay:o*h,life:r(.2,.42),size:r(3,6)}}),{drag:4,lift:-200});return{root:i,duration:.85,update(f){P(s,{uTime:f,uHead:a(f)*1.02,uRise:.9,uErode:_(f,.16,.6),uOpacity:(1-_(f,.32,.62))*.9});for(const{m:u,u:h,start:d}of l){const v=_(f,d,d+.42);u.scale.setScalar(.5+.8*Q(v)),u.position.y=9+12*v,P(u,{uTime:f,uErode:v,uOpacity:f<d||a(f)<h-.08?0:.42*(1-v)})}P(c,{uTime:f})}}}function er(e,t){const{index:o,palette:a}=Pe(e.variant),i=o===2,n=Vt(e),s=e.hitbox.rangeX,r=i?205:104,l=e.aim&&e.aim.y<0?Math.min(1,Math.max(40,-t)/(-e.aim.y*s)):1,c=i?Zi:vo,f=i?qi.map(({at:A},C)=>({at:A,power:[.76,.86,1.12][C],along:[.24,.5,.77][C]*l})):[{at:vo,power:1,along:.42}],u=f[f.length-1].at,h=i?Xi:.8,d=A=>{if(!i)return re(_(A,c,c+.13));let C=.66*re(_(A,c,c+.14));for(const{at:k,power:z}of f)A>=k&&(C=Math.max(C,z*Q(_(A,k,k+.07))));return C},v=(A,C,k)=>Math.max(...f.map(({at:z,power:R})=>R*et(A,z+C,C,k))),S=Zt(n,Kt({inner:66,outer:i?158:142,from:2.1,to:-.45,arch:11}),a,2.2);Qt(S,A=>{A.rotation.x=-Math.PI/2+.2,A.position.set(0,50,0)});const M=Ua(n,s,i?150:88,a,o*5.1),m=[{m:_t(n,Ze({x0:16,x1:s,height:r}),a,{rays:i?17:12,seed:1,order:5}),late:0,tall:1}];if(i)for(const A of[-1,1])m.push({m:_t(n,Ze({x0:30,x1:s*.97,height:r*.72,lean:A*58,z:A*12}),a,{rays:13,seed:4+A,order:A<0?3:6}),late:.04,tall:.9});const g=ue(n,250,a,50),T=(i?f:[]).map(({at:A,power:C,along:k},z)=>{const R=_t(n,ae({radius:30,from:0,to:gt,height:190*C,flare:52}),a,{rays:11,seed:20+z*3,order:6}),N=ue(n,420*C,a,60),b=Rt(n,130*C,a,1);for(const w of[R,N,b])w.position.x=s*k;return N.position.y=34,{at:A,column:R,light:N,ring:b}}),y=Rt(n,i?230:130,a);y.position.x=s*.5,y.scale.x=s*.58/(i?230:130);const x=$t(55+o),O=i?34:22,W=yt(n,a,f.flatMap(({at:A,power:C,along:k})=>Array.from({length:O},(z,R)=>{if(i){const b=x(0,gt),w=x(60,330)*C;return{from:[s*k+x(-16,16),x(4,30),x(-12,12)],vel:[Math.cos(b)*w,x(160,560)*C,Math.sin(b)*w],delay:A+x(0,.06),life:x(.35,.85),size:x(4,11)}}const N=R/O;return{from:[24+(s-30)*N,x(2,20),x(-14,14)],vel:[x(-20,90),x(120,280),x(-90,90)*.7],delay:A+N*.09+x(0,.08),life:x(.4,.6),size:x(4,8)}})),{drag:2.8,lift:i?-60:20});return{root:n,duration:h+.15,update(A){Jt(S,A,vo,.36);const C=Q(_(A,.04,.04+.12),2),k=A>=c,z=_(A,h-.4,h+.1),R=1-_(A,u+.12,h);P(M,{uHead:C*1.02,uGlow:k?R*(i?.6+.4*v(A,.02,.5):1):.55,uOpacity:1-z});for(const{m:N,late:b,tall:w}of m){const F=A-b,p=F<c;P(N,{uTime:A,uHead:C*1.02,uRise:.03+w*d(F),uErode:_(F,u+.16,h-.1),uOpacity:(p&&b>0?0:1)*(1-_(F,h-.25,h))})}g.position.set(i?s*C:s*.42,12,0),P(g,{uOpacity:k?i?.6*(1-_(A,c,c+.12)):v(A,.02,.2):.6*C});for(const{at:N,column:b,light:w,ring:F}of T){const p=A-N,L=Q(_(p,0,.24));b.scale.set(.55+.75*L,1,.55+.75*L),P(b,{uTime:A,uRise:re(_(p,0,.1)),uErode:_(p,.12,.52),uOpacity:p<0?0:1-_(p,.34,.54)}),P(w,{uOpacity:et(p,.015,.015,.3)}),P(F,{uTime:A,uFill:et(p,.02,.02,.4)*.6,uRing:.1+.8*L,uRingWidth:.05*(1-.6*L),uOpacity:p<0?0:1-_(p,.14,.36)})}P(y,{uTime:A,uFill:Math.max(v(A,.03,i?.65:h-u)*(i?.75:.55),i&&k?.26*R:0),uOpacity:1}),P(W,{uTime:A})}}}const Fo={after:.1,ease:.22,rate:.34,sec:3.9},fa=e=>{const{after:t,ease:o,rate:a}=Fo,i=e-t;if(i<=0)return e;const n=Math.min(i,o);return t+n-(1-a)*n*n/(2*o)+a*Math.max(0,i-o)},ha=120,or=88;function ar(e){const t=fe[1],o=fe[2],a=Vt(e),i=e.hitbox.rangeX,{rise:n,full:s,strike:r,beats:l}=ji,c=Rt(a,i*1.12,t,0),f=Rt(a,i*1.12,o,1),u=Ui(a,ha,o,64),h=_t(a,ae({radius:i*.94,from:0,to:gt,height:86,flare:26}),o,{rays:34,seed:3,order:2}),d=_t(a,ae({radius:100,from:0,to:gt,height:64,flare:16}),o,{rays:26,seed:8,order:5}),v=_t(a,ae({radius:100,from:0,to:gt,height:48,flare:10}),o,{rays:19,seed:12,order:5}),S=Zt(a,Kt({inner:84,outer:226,from:3.1,to:-3.1,arch:18}),o,5.5);Qt(S,k=>{k.position.y=38,k.rotation.x=.2});const M=ue(a,760,o,70);M.position.y=58;const m=ue(a,900,o,0);m.position.set(0,8,-60);const g=$t(77),T=(k,z,R,N)=>Array.from({length:k},()=>{const b=g(0,gt),w=g(120,i),F=3.4*.72;return{from:[Math.cos(b)*w,g(10,130),Math.sin(b)*w],vel:[-Math.cos(b)*w*F,g(-20,40),-Math.sin(b)*w*F],delay:g(z,R),life:g(...N),size:g(4,8)}}),y=yt(a,t,T(30,.02,.42,[.4,.62]),{drag:3.2,stretch:.02}),x=yt(a,o,T(34,s-.05,r-.4,[.38,.5]),{drag:3.2,stretch:.02}),O=yt(a,o,Array.from({length:40},()=>{const k=g(0,gt),z=g(40,i*.95);return{from:[Math.cos(k)*z,g(0,8),Math.sin(k)*z],vel:[g(-14,14),g(60,190),g(-14,14)],delay:g(n+.3,s-.4),life:g(.6,1.1),size:g(4,8)}}),{drag:1.9,lift:20}),W=yt(a,o,Array.from({length:84},()=>{const k=g(0,gt),z=g(20,i*.95);return{from:[Math.cos(k)*z,g(0,14),Math.sin(k)*z],vel:[Math.cos(k)*g(20,170),g(110,430),Math.sin(k)*g(20,170)],delay:r+z/i*.22+g(0,.3),life:g(.6,1.25),size:g(4,11)}}),{drag:2.3,lift:40}),A=fa(Fo.sec),C={color:new bt(1,.62,.3),radius:i,power:0};return{root:a,duration:r+Fo.sec,floorLight:C,update(k){const z=k<r?k-r:fa(k-r),R=r+z,N=_(z,A-.75,A-.05),b=_(R,n,s),w=b*.55+X.smoothstep(b,0,1)*.45;let F=0;for(let L=0;L<l;L++)F=Math.max(F,et(R,Qi(L),.07,.4));const p=X.smoothstep(R,s,r-.12)*(z<0?1:0);C.power=.55*w*(1-.4*p)*(1-N)+.5*et(R,r+.02,.03,.8),P(c,{uTime:R,uNight:1,uFill:Q(_(R,0,.5)),uRing:R<n?0:.86,uRingWidth:.008+.012*w,uOpacity:1-_(z,0,.3)}),P(f,{uTime:R,uNight:z<0?.9-.5*w+.12*p:.4*(1-Q(_(z,0,.35))),uFill:z<0?.62*w*(1-.35*p):.8,uRing:z>=0?Q(_(z,0,.36))*.9:0,uRingWidth:.001+.05*(1-_(z,.36,.9)),uOpacity:R<n?0:1-N}),u.position.y=X.lerp(-ha*1.02,or,w)+14*_(z,0,1),u.scale.setScalar(1+.035*F-.05*p+.12*et(R,r+.03,.05,.5)),P(u,{uTime:k*.8,uHeat:(z<0?.25+.6*w+.3*F-.55*p:.55)+et(R,r+.03,.05,.7)*.9,uGone:_(z,.55,1.34),uOpacity:_(R,n,n+.1)*(1-_(z,1.28,1.36))}),P(h,{uTime:R,uRise:.05+.34*w+(z<0?0:.6*re(_(z-.2,0,.16))),uErode:_(z,.4,1.15),uOpacity:R<n?0:1-_(z,.95,1.25)});for(const[L,K,E]of[[d,0,1],[v,.09,.66]]){const I=z-K,J=Math.max(.01,Q(_(I,0,.38),2.4)*i*E/100);L.scale.set(J,1,J),P(L,{uTime:R,uRise:re(_(I,0,.1)),uErode:_(I,.2,.62),uOpacity:I<0?0:1-_(I,.44,.66)})}Jt(S,R-(r-.12),.2,.72),P(m,{uOpacity:.75*et(R,n+.16,.2,1.1)}),P(M,{uOpacity:.25*p+et(R,r+.02,.03,.42)}),P(y,{uTime:R}),P(x,{uTime:R}),P(O,{uTime:R}),P(W,{uTime:R})}}}function ir(e){const{palette:t}=Pe(e),o=new Z,a=Rt(o,78,t),i=_t(o,ae({radius:40,from:0,to:gt,height:92,flare:8}),t,{rays:15,seed:6}),n=$t(90+(e??0)),s=yt(o,t,Array.from({length:14},()=>{const r=n(0,gt);return{from:[Math.cos(r)*38,n(0,20),Math.sin(r)*38],vel:[Math.cos(r)*20,n(120,260),Math.sin(r)*20],delay:n(0,.14),life:n(.35,.7),size:n(4,7)}}),{drag:2.6,lift:40});return{root:o,duration:.85,update(r){P(a,{uTime:r,uRing:.3+Q(_(r,0,.35))*.6,uRingWidth:.05,uFill:et(r,.04,.04,.5)*.6,uOpacity:1-_(r,.2,.5)}),P(i,{uTime:r,uRise:Q(_(r,0,.2)),uErode:_(r,.14,.6),uOpacity:.85*(1-_(r,.45,.62))}),P(s,{uTime:r})}}}function nr(e,t){if(e.kind==="impact")return e.vfxId==="knight_stage"?ir(e.variant):null;if(e.kind!=="cast")return null;switch(e.vfxId){case"knight_slash":return Yn(e);case"knight_first_light":return Qn(e);case"knight_parry":return Jn(e);case"knight_parry_hit":return tr(e);case"knight_slide":return ti(e,Pe(e.variant).palette,Ko*.7,o=>Q(_(o,0,Ko),2.2));case"knight_horizon":return er(e,t);case"knight_sunrise":return ar(e);default:return null}}const at=["1.,.50,.22","1.,.30,.47"],se=["1.,.045,.13","1.,.20,.40"],st=["1.,.37,.045","1.,.60,.15"],rr=([e,t])=>`
  const vec3 FROM = vec3(${e});
  const vec3 TO = vec3(${t});
  vec4 glowOf(float amount, float hue, float white) {
    float a = clamp(amount,0.,1.);
    vec3 edge = mix(FROM,TO,smoothstep(.1,.9,hue));
    vec3 c = mix(edge,mix(edge,vec3(1.),.30),smoothstep(.25,.75,a));
    c = mix(c,vec3(1.),smoothstep(.74,1.,a));
    // thin light keeps its colour: pale and see-through it would turn brown over the dark floor
    return vec4(mix(c,vec3(1.),white),1.-(1.-a)*(1.-a));
  }
`,V=(e,t,o,a,i=dt)=>new it({uniforms:a,vertexShader:t,fragmentShader:rr(e)+o,transparent:!0,depthWrite:!1,side:i});function D(e,t,o,a){const i=new j(t,o);return i.renderOrder=a,i.frustumCulled=!1,i.userData.keepsAim=!0,e.add(i),i}function he(e,t,o,a){const i=[],n=[],s=Object.entries(a).map(([l,c])=>({name:l,...c,list:[]}));e.forEach(l=>{const c=i.length/2,f=s.map(u=>u.of(l));for(let u=0;u<=t;u++)for(let h=0;h<=o;h++)i.push(u/t,h/o),s.forEach((d,v)=>d.list.push(...f[v]));for(let u=0;u<t;u++)for(let h=0;h<o;h++){const d=c+u*(o+1)+h,v=d+o+1;n.push(d,v,d+1,d+1,v,v+1)}});const r=new Le;r.setAttribute("position",new ht(new Array(i.length/2*3).fill(0),3)),r.setAttribute("uv",new ht(i,2));for(const l of s)r.setAttribute(l.name,new ht(l.list,l.size));return r.setIndex(n),r}const ei=`
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(position,1.);
    vN = normalMatrix*normal;
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`,oi=`
  uniform float power, white, clock;
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    float facing = abs(dot(normalize(vN),normalize(vEye)));
    float along = vUv.y;
    // light streams back along it
    float stream = .5+.5*sin(vUv.x*25.13+sin(along*9.+clock*34.)*1.6);
    float ends = smoothstep(0.,.3,along)*smoothstep(1.02,.97,along);
    float amount = (.30*smoothstep(0.,.22,facing)+.74*smoothstep(.42,1.,facing))*(.82+.18*stream);
    amount *= mix(.48,1.,smoothstep(.2,.85,along));
    gl_FragColor = glowOf(amount*ends*power,1.-along,white);
  }
`;function ai(e,t,o){const i=Array.from({length:29},(n,s)=>{const r=s/28,l=r<o?Math.sin(r/o*Math.PI*.5)**1.5:1-((r-o)/(1-o))**1.35;return new Wt(Math.max(.01,l*t),(r-1)*e)});return new ja(i,14).rotateZ(-Math.PI/2)}const ii=`
  vec3 leaned(vec3 along, vec3 eye, float least) {
    float seen = dot(along,eye);
    if (abs(seen) >= least) return along;
    return normalize(normalize(along-eye*seen)*sqrt(1.-least*least)+eye*(seen < 0. ? -least : least));
  }
`,Eo=25,ro=`
  attribute vec4 size;  // radius, grow, width, how long it waits
  attribute vec4 beat;  // at, life, x, push
  uniform float clock, heart; // heart: 1 draws hearts in place of circles
  varying float vOff, vAge, vHue, vWidth, vRound, vSeed;
  const vec2 OPENS = vec2(.34,.62);
  ${ii}
  void main() {
    float sec = clock-beat.x;
    float age = sec/beat.y;
    vAge = age; vWidth = size.z; vHue = 0.; vRound = uv.x; vSeed = beat.z; vOff = (uv.y*2.-1.)*${Eo.toFixed(1)};
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float born = 1.-pow(1.-min(1.,sec/.07),3.);
    float pushed = 1.-pow(1.-clamp((sec-size.w)/(beat.y-size.w),0.,1.),3.);
    float r = size.x*mix(.45,1.,born)*mix(1.,size.y,pushed)+vOff;
    float a = uv.x*6.28318;
    vec2 at = vec2(cos(a),sin(a));
    if (heart > .5) {
      float s = sin(a);
      at = vec2(16.*s*s*s,13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.5)/15.;
    }
    vHue = .5-.5*at.y;
    float OPEN = mix(OPENS.x,OPENS.y,heart);

    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 mid = modelViewMatrix*vec4(beat.z+beat.w*pushed,0.,0.,1.);
    vec3 n = leaned(along,normalize(-mid.xyz),OPEN);
    vec3 side = normalize(cross(normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.)),n));
    vec3 up = cross(n,side);
    // the outer hem leans back: a bowl, not a sheet of paper
    gl_Position = projectionMatrix*vec4(mid.xyz+((side*at.x+up*at.y)*r-along*vOff*.45)*length(modelViewMatrix[1].xyz),1.);
  }
`,so=`
  uniform float white, clock, gone; // gone: 0 to 1, for circles that end when they are told to; 0 where it is not given
  varying float vOff, vAge, vHue, vWidth, vRound, vSeed;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  // the same again after this many steps, so that the circle has no seam
  float noise(vec2 p, float turn) {
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    float a = mod(i.x,turn), b = mod(i.x+1.,turn);
    return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);
  }
  void main() {
    float left = 1.-max(smoothstep(.42,1.,vAge),gone);
    float turn = vRound*6.28318, flow = clock*9.;
    // broad where the stroke was pressed, and the broad part travels
    float press = .62+.38*sin(turn-flow*.62+vSeed)+.14*sin(turn*3.-flow*1.3);
    float wide = vWidth*max(.28,press)*mix(.4,1.,left);
    float off = vOff+vWidth*.22*sin(turn*2.-flow*.9+vSeed);
    float d = abs(off)/wide;
    float hair = noise(vec2(vRound*7.-flow*.55,off*.62+vSeed),7.)*.55+noise(vec2(vRound*17.-flow*1.5,off*1.5+vSeed*3.),17.)*.45;
    float body = (1.-smoothstep(.55,1.15,d+(hair-.5)*.7))*(.26+1.05*smoothstep(.25,.75,hair));
    // one bright line holds the circle together
    float line = exp(-pow(off/(vWidth*.13),2.))*(.60+.40*smoothstep(.2,.9,press));
    // it is torn along its hairs rather than faded
    float torn = max(smoothstep(.35,1.,vAge),gone)*1.1;
    body *= smoothstep(torn-.3,torn,hair+.12);
    float spread = exp(-abs(off)*.20)*.24*(1.-smoothstep(${(Eo*.55).toFixed(1)},${(Eo*.9).toFixed(1)},abs(vOff)));
    gl_FragColor = glowOf(max(max(body,line)*mix(.5,1.,left),spread)*left,vHue,white*.8);
  }
`,lo=e=>he(e,72,1,{size:{size:4,of:t=>[t.radius,t.grow,t.width,t.wait]},beat:{size:4,of:t=>[t.at,t.life,t.x,t.push]}}),Vo=`
  attribute vec3 start, way;
  attribute vec4 beat; // at, life, length, width
  attribute vec2 tone;
  uniform float clock;
  varying vec2 vUv, vTone;
  varying float vAge;
  void main() {
    float age = (clock-beat.x)/beat.y;
    vUv = uv; vTone = tone; vAge = age;
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float soon = 1.-pow(1.-age,3.);
    vec3 dir = normalize(way);
    float len = beat.z*min(1.,age*7.)*(1.-.55*age);
    vec3 p = start+way*soon-dir*len*(1.-uv.x);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vec3 along = normalize(mat3(modelViewMatrix)*dir);
    vec3 side = normalize(cross(along,normalize(eye.xyz)));
    float w = beat.w*pow(1.-age,.6)*length(modelViewMatrix[1].xyz);
    eye.xyz += side*(uv.y*2.-1.)*w;
    gl_Position = projectionMatrix*eye;
  }
`,Do=`
  uniform float white;
  varying vec2 vUv, vTone;
  varying float vAge;
  void main() {
    float u = vUv.x, v = abs(vUv.y*2.-1.);
    float thick = pow(max(0.,sin(3.14159*pow(u,1.4))),.8);
    float d = v/max(.02,thick);
    float amount = (1.-smoothstep(.1,1.,d))*mix(.72,1.15,vTone.y)*(1.-smoothstep(.6,1.,vAge));
    gl_FragColor = glowOf(amount,vTone.x,white);
  }
`,No=e=>he(e,10,1,{start:{size:3,of:t=>t.from},way:{size:3,of:t=>t.way},beat:{size:4,of:t=>[t.at,t.life,t.length,t.width]},tone:{size:2,of:t=>[t.hue,t.bright]}}),Ce=`
  uniform float size, before; // how far in front of whoever stands there
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.;
    float unit = length(modelViewMatrix[1].xyz);
    vec4 eye = modelViewMatrix*vec4(0.,0.,0.,1.);
    eye.xyz -= normalize(eye.xyz)*before*unit;
    eye.xy += vAt*size*unit;
    gl_Position = projectionMatrix*eye;
  }
`,Ue=`
  uniform float power;
  varying vec2 vAt;
  void main() {
    float r = length(vAt);
    float amount = exp(-r*r*7.)*1.15*(1.-smoothstep(.75,1.,r));
    gl_FragColor = glowOf(amount*power,.5+.5*vAt.x,0.);
  }
`,sr=`
  uniform vec2 size;
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.;
    float unit = length(modelViewMatrix[1].xyz);
    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 eye = modelViewMatrix*vec4(0.,0.,0.,1.);
    float seen = length(along.xy);
    vec2 dir = seen > .05 ? along.xy/seen : vec2(1.,0.);
    eye.xy += (dir*vAt.x*max(size.x*seen,min(size.x,size.y))+vec2(-dir.y,dir.x)*vAt.y*size.y)*unit;
    gl_Position = projectionMatrix*eye;
  }
`,lr=`
  uniform float power;
  varying vec2 vAt;
  void main() {
    float r = dot(vAt,vAt);
    gl_FragColor = glowOf((exp(-r*3.4)-.033)*power,.5-.55*vAt.y-.2*vAt.x,0.);
  }
`;function Ht(e,t,o,a){const i={value:0};return{mesh:D(e,new G,V(t,sr,lr,{power:i,size:{value:new Wt(o,a)}}),1),power:i}}const{clamp:Te,smoothstep:Ut,lerp:Xt}=X,cr=Math.PI*2,co=54,xt=30,ni=.09,to=(e,t=1)=>{const o=Math.max(0,e-ni);return[{radius:34*t,grow:1.22,at:o,life:.35+e-o,x:xt+6,wait:e-o,push:-24*t,width:8.4*t},{radius:24*t,grow:1.26,at:o+.3*(e-o),life:.36+.7*(e-o),x:xt+6+20*t,wait:.7*(e-o),push:-26*t,width:6.2*t}]},eo=(e,t)=>Array.from({length:e},(o,a)=>{const i=a*cr/e+.4,n=7+a*5%4*3;return{from:[-22+a*11%17,Math.sin(i)*n,Math.cos(i)*n],way:[92+a*29%46,0,0],at:t+.012*a,life:.24+.02*(a%3),length:52+a*17%34,width:1.1+a%2*.5,hue:a*.37%1,bright:a%2}}),Go=e=>({from:[36,0,0],way:[84,0,0],at:e-.02,life:.22,length:170,width:3.4,hue:.3,bright:1}),ri={glow:at,release:$e,rings:to($e),streaks:[...eo(7,$e-ni),Go($e)],arrow:1,flash:1};function ur(e){const t=e===0?Qo.windupSec:.035,o=e===Qo.count-1;return{glow:at,release:t,rings:o?to(t,1.05):to(t,.74).slice(0,1),streaks:o?[...eo(7,0),Go(t)]:eo(3,0),arrow:.85,flash:o?.9:.4,height:co-(e%2===1?10:0)}}function fr(e){if(e===0)return ri;const t=.03;return{glow:at,release:t,rings:to(t,.8).slice(0,1),streaks:[...eo(5,0),Go(t)],arrow:1,flash:.8,height:co-10}}function Lo(e,t){const{glow:o,release:a}=t,i=t.height??co,n=new Z;n.scale.x=e.facing;const s={value:0},r={value:0},l={value:0},c={value:0},f=D(n,ai(74,7.6,.58),V(o,ei,oi,{clock:s,white:r,power:c},io),3);D(n,lo(t.rings),V(o,ro,so,{clock:s,white:r,heart:{value:t.hearts?1:0}}),2),D(n,No(t.streaks),V(o,Vo,Do,{clock:s,white:l}),4);const u=Ht(n,o,62,78),h=Ht(n,o,96,30),d={value:0},v={value:20},S=D(n,new G,V(o,Ce,Ue,{power:d,size:v,before:{value:0}}),5);S.position.x=xt;const M=t.rings[0].at,m=e.aim?Math.atan2(e.aim.y*e.facing,e.aim.x*e.facing):0,g=new q,T=new q(0,1,0),y={root:n,duration:a+.42,update(x){if(x<a&&e.stillHeld&&!e.stillHeld()){n.visible=!1,y.duration=x;return}if(s.value=x,x<=a&&e.follow){const z=e.follow();g.set(z.x,0,z.y).applyAxisAngle(T,m)}n.position.set(g.x,i,g.z);const O=Te(x/a,0,1);f.visible=x<a,f.position.x=Xt(26,xt+20,O*O);const W=Xt(.5,1.15,O)*t.arrow;f.scale.set(Xt(.35,1,1-(1-O)**3)*t.arrow,W,W),c.value=Ut(x,0,.04);const A=x-a,C=(A<0?Ut(A,-.05,0):1-Ut(A,.03,.13))*t.flash;r.value=C*.92;const k=Ut(x,M,a)*(1-Ut(A,.05,.24))*t.flash;u.power.value=k*.18,u.mesh.position.x=Xt(xt+12,xt-6,Te(A/.2,0,1)),h.power.value=k*.27,h.mesh.position.x=xt+38,S.visible=C>0,d.value=C,v.value=Xt(18,34,Te(A/.13+.4,0,1))}};return y}const hr=78,dr=20,vr=`
  varying vec2 vUv;
  void main() {
    float u = vUv.x, v = abs(vUv.y*2.-1.);
    float amount = (1.-smoothstep(.1,1.,v))*pow(u,1.6)*smoothstep(1.,.86,u);
    gl_FragColor = glowOf(amount*.8,1.-u*.8,0.);
  }
`,mr=`
  attribute vec2 thread; // side, width
  uniform float reach;
  varying vec2 vUv;
  vec3 at(float u) {
    float behind = (1.-u)*reach;
    return vec3(-14.-behind,sin(thread.x)*4.,cos(thread.x)*4.);
  }
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(at(uv.x),1.);
    vec3 along = normalize(mat3(modelViewMatrix)*(at(uv.x+.01)-at(uv.x-.01)));
    vec3 side = normalize(cross(along,normalize(eye.xyz)));
    eye.xyz += side*(uv.y*2.-1.)*thread.y*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`;function si(e,t=at,o=1){const a=new Z;a.position.set(e.x,-e.y,0),a.scale.set(e.facing*o,o,o);const i={value:0},n={value:1},s={value:1},r={value:0},l=D(a,ai(hr,5.2,.8),V(t,ei,oi,{clock:i,white:n,power:s},io),3);l.position.x=dr,D(a,he([Math.PI/2,-Math.PI/2],12,1,{thread:{size:2,of:f=>[f,1.3]}}),V(t,mr,vr,{reach:r}),2);const c=Math.abs(e.vx);return{root:a,duration:e.life+.1,update(f){i.value=f,n.value=1-Ut(f,.02,.12),r.value=Math.min(105,f*c),l.scale.x=Xt(.8,1,Te(f/.06,0,1)),a.userData.synced||(a.position.x=e.x+e.facing*c*Math.min(f,e.life))}}}const pr=[{radius:17,grow:1.5,at:0,life:.28,x:-14,wait:0,push:-4,width:4.2}],gr=Array.from({length:9},(e,t)=>{const o=t*2.4,a=.25+.5*(t*.618%1),i=42+t*23%30;return{from:[0,0,0],way:[i,Math.sin(o)*a*i,Math.cos(o)*a*i],at:.004*(t%3),life:.22+.03*(t%3),length:30+t*7%14,width:2+t%2*.8,hue:t*.37%1,bright:t%2}});function li(e,t=at,o=1){const a=e.kind==="impact",i=new Z;i.position.y=a?co:0,i.scale.setScalar(o);const n={value:0},s={value:0},r={value:0},l=new Z;a&&e.aim&&(l.rotation.y=-Math.atan2(e.aim.y,e.aim.x)),i.add(l),a&&(D(l,lo(pr),V(t,ro,so,{clock:n,white:s,heart:{value:0}}),3),D(l,No(gr),V(t,Vo,Do,{clock:n,white:r}),4));const c={value:1},f={value:20};return D(i,new G,V(t,Ce,Ue,{power:c,size:f,before:{value:30}}),5),{root:i,duration:.32,update(u){n.value=u,s.value=1-Ut(u,.02,.1),c.value=1-Ut(u,.02,a?.15:.1),f.value=a?Xt(22,32,Te(u/.12,0,1)):14}}}function wr(e){const t="vfxId"in e&&e.vfxId==="archer_volley";switch(e.kind){case"cast":return e.vfxId==="archer_double"?Lo(e,fr(e.variant??0)):Lo(e,t?ur(e.variant??0):ri);case"projectile":return si(e,at,t?.85:1);case"impact":case"expire":return li(e);default:return null}}const{clamp:ye,smoothstep:At,lerp:So}=X,xr=Math.PI*2;function ci(){const e=[[.01,0],[2.6,13],[7,36],[8.2,42],[3,50],[2.7,62],[2.5,84],[1.8,138],[.01,150]].map(([t,o])=>new Wt(t,o));return new ja(e,12)}const ui=`
  varying vec3 vN, vEye;
  varying float vUp, vLeft;
  void main() {
    float facing = abs(dot(normalize(vN),normalize(vEye)));
    float amount = .46*smoothstep(0.,.25,facing)+.64*smoothstep(.3,.8,facing);
    gl_FragColor = glowOf(amount*vLeft*(1.-.5*smoothstep(70.,150.,vUp)),.25+vUp/120.,0.);
  }
`,yr=`
  uniform float power;
  varying vec3 vN, vEye;
  varying float vUp, vLeft;
  void main() {
    vec4 eye = modelViewMatrix*vec4(position,1.);
    vN = normalMatrix*normal; vEye = -eye.xyz; vUp = position.y; vLeft = power;
    gl_Position = projectionMatrix*eye;
  }
`,qe=It.drawSec,De=qe+It.heldSec,ge=124,Po={radius:74,at:.06,turn:.5},Ne=1e3,br=[{radius:46,grow:1,at:.19,life:Ne,x:23,wait:Ne-1,push:0,width:7.2},{radius:25,grow:1,at:.31,life:Ne,x:42,wait:Ne-1,push:0,width:5.6}],da=.32,Ao=.24,Mr=520,je=1.5,Sr=`
  varying vec2 vAt;
  ${ii}
  void main() {
    vAt = position.xy*2.;
    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 mid = modelViewMatrix*vec4(0.,0.,0.,1.);
    vec3 n = leaned(along,normalize(-mid.xyz),.34);
    vec3 side = normalize(cross(normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.)),n));
    mid.xyz += (side*vAt.x+cross(n,side)*vAt.y)*${(Po.radius*je).toFixed(1)}*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*mid;
  }
`,Ar=`
  uniform float turn, open, white, gone;
  varying vec2 vAt;
  const float PART = ${(xr/12).toFixed(5)};
  float aa; // one pixel, taken once: where a star ends and the next begins it cannot be measured
  float fill(float d, float soft) { return 1.-smoothstep(-soft,soft,d); }
  void main() {
    vec2 p = vAt*${je.toFixed(2)}/max(.01,open);
    float r = length(p), a = atan(p.y,p.x)+turn;
    aa = fwidth(r)*.8;
    if (r > ${je.toFixed(2)} || r < .3) discard;
    float amount = max(fill(abs(r-1.)-.030,aa),fill(abs(r-.735)-.019,aa));
    amount = max(amount,fill(abs(r-.925)-.008,aa)*.75);
    // in the band a star with four drawn-in points, then a small one, and so on round
    float cell = floor(a/PART), x = (fract(a/PART)-.5)*PART*r, y = r-.845;
    float big = mod(cell,2.);
    vec2 reach = mix(vec2(.085,.055),vec2(.20,.105),big);
    amount = max(amount,fill(sqrt(abs(x)/reach.x)+sqrt(abs(y)/reach.y)-1.,aa*5.));
    // thorns outward over the large stars, inward over the small ones
    float out_ = (r-1.)/.24, in_ = (.735-r)/.15;
    if (big > .5 && out_ > 0. && out_ < 1.) amount = max(amount,fill(abs(x)-.060*pow(1.-out_,1.6),aa));
    if (big < .5 && in_ > 0. && in_ < 1.) amount = max(amount,fill(abs(x)-.045*pow(1.-in_,1.6),aa));
    float glow = exp(-abs(r-1.)*9.)*.52+exp(-abs(r-.735)*13.)*.26;
    float band = smoothstep(.72,.75,r)*(1.-smoothstep(.99,1.01,r))*.20;
    glow *= 1.-smoothstep(1.2,${je.toFixed(2)},r);
    gl_FragColor = glowOf(max(amount,max(glow,band))*(1.-gone),.5-.5*p.y,white*.8);
  }
`;function _r(){const e=new Z,t=new Z;t.rotation.z=Math.PI/2,t.position.y=ge,e.add(t);const o={value:0},a={value:0},i={value:0},n={value:0},s={value:0},r=D(t,new G,V(at,Sr,Ar,{turn:n,open:s,white:a,gone:i}),2);D(t,lo(br),V(at,ro,so,{clock:o,white:a,gone:i,heart:{value:0}}),3);const l=Ht(t,at,120,128);l.mesh.position.set(14,0,-40);const c=Ht(t,at,250,46);c.mesh.position.x=190;const f={value:0},u=D(e,ci(),V(at,yr,ui,{power:f},io),5);u.rotation.x=Math.PI;const h={value:0},d={value:30},v=D(e,new G,V(at,Ce,Ue,{power:h,size:d,before:{value:0}}),6);return v.position.y=ge+12,{root:e,duration:De+da,update(S){o.value=S,n.value=S*Po.turn,s.value=1-(1-ye((S-Po.at)/.24,0,1))**3,r.visible=s.value>.01;const M=ye((S-De)/da,0,1);i.value=M,t.scale.setScalar(1+.3*(1-(1-M)**2));const m=S-qe+.08,g=Math.floor(m/Ao),T=m-g*Ao,y=g<=0;if(u.visible=S<De,m<0){const A=ye(S/(qe-.08),0,1);u.position.y=So(ge+44,ge+30,A),u.scale.set(.9*A,So(.3,.8,A),.9*A),f.value=At(S,0,.1)}else{const A=T/Ao;u.position.y=ge+30+Mr*A,u.scale.set(.9,.8+.8*A,.9),f.value=1}const x=m<0?At(m,-.05,0):1-At(T,.02,y?.2:.15),O=(y?1:.5)*(S<De?1:0);a.value=x*O*.9,h.value=x*O,v.visible=h.value>0,d.value=So(26,y?62:40,ye(T/.15,0,1));const W=At(S,.05,qe)*(1-M);l.power.value=W*(.34+.2*x*O),c.power.value=(m<0?0:W)*(.3+.2*x*O)}}}const Co=.2,Xe=.66,Ge=32,Uo=470,Ie=`
  attribute vec2 drop; // when its first round starts, which one it is
  uniform float clock;
  const float FALL = ${Co.toFixed(3)};
  // none lands after its time
  bool falling(out float age, out vec2 at, out float whim) {
    float own = clock-drop.x, n = floor(own/${Xe.toFixed(3)});
    age = own-n*${Xe.toFixed(3)};
    float a = drop.y*2.39996+n*1.71, far = sqrt(fract(drop.y*.61803+n*.37+.13))*${(It.radius*.9).toFixed(1)};
    at = vec2(cos(a),sin(a))*far;
    whim = fract(drop.y*.377+n*.713);
    return own >= 0. && drop.x+n*${Xe.toFixed(3)}<= ${It.sec.toFixed(2)};
  }
`,We="gl_Position = vec4(2.,2.,2.,1.);",Tr=`
  ${Ie}
  varying vec3 vN, vEye;
  varying float vUp, vLeft;
  void main() {
    float age, whim; vec2 at;
    vN = normalMatrix*normal; vUp = position.y; vLeft = 0.; vEye = vec3(0.,0.,1.);
    if (!falling(age,at,whim) || age > FALL+.24) { ${We} return; }
    vLeft = 1.-smoothstep(FALL+.06,FALL+.24,age);
    float down = min(1.,age/FALL);
    // the tip goes a little way into the floor
    vec3 p = position*(1.+.25*whim)+vec3(at.x,${Uo.toFixed(1)}*(1.-down)-7.*down,at.y);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`,kr=`
  ${Ie}
  varying vec2 vUv;
  varying float vLeft;
  void main() {
    float age, whim; vec2 at;
    vUv = uv; vLeft = 0.;
    if (!falling(age,at,whim) || age > FALL+.34) { ${We} return; }
    float down = min(1.,age/FALL), after = clamp((age-FALL)/.34,0.,1.);
    vLeft = 1.-smoothstep(.45,1.,after); // it grows thin before it grows faint: faint light turns brown over the dark
    float low = ${Uo.toFixed(1)}*(1.-down);
    vec4 eye = modelViewMatrix*vec4(at.x,mix(low+12.,${(Uo+90).toFixed(1)},uv.y),at.y,1.);
    eye.x += (uv.x*2.-1.)*mix(15.,2.5,after)*(1.+.5*whim)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`,zr=`
  varying vec2 vUv;
  varying float vLeft;
  void main() {
    float x = abs(vUv.x*2.-1.);
    float core = 1.-smoothstep(.05,.16,x), haze = exp(-x*3.)*(1.-smoothstep(.7,1.,x));
    float amount = max(core*.95,haze*.6)*mix(1.,.5,vUv.y)*smoothstep(0.,.03,vUv.y);
    gl_FragColor = glowOf(amount*vLeft,.35+.65*vUv.y,0.);
  }
`,Rr=.46,Or=`
  ${Ie}
  varying vec2 vUv;
  varying float vAge, vWhim;
  void main() {
    float age, whim; vec2 at;
    vUv = uv; vAge = 1.; vWhim = 0.;
    bool live = falling(age,at,whim);
    float k = (age-FALL)/${Rr.toFixed(2)};
    if (!live || k <= 0. || k >= 1.) { ${We} return; }
    vAge = k; vWhim = whim;
    float spread = 1.-pow(1.-k,3.), a = uv.x*6.28318, size = .85+.45*whim, v = uv.y;
    // folds, deeper toward the hem
    float fold = sin(a*3.+whim*40.+k*3.)*.10+sin(a*7.-whim*23.-k*4.)*.05;
    float r = mix(7.,25.,spread)*(1.+v*v*.85+fold*v*1.5)*size;
    float h = 88.*size*sin(3.14159*min(1.,.2+k*.62))*(1.+.16*sin(a*2.+whim*17.+k*2.));
    gl_Position = projectionMatrix*modelViewMatrix*vec4(at.x+cos(a)*r,v*h,at.y+sin(a)*r,1.);
  }
`,Fr=`
  varying vec2 vUv;
  varying float vAge, vWhim;
  void main() {
    float a = vUv.x*6.28318, v = vUv.y, w = vWhim*40.;
    // the hem: soft, and never level
    float hem = .76+.13*sin(a*2.+w+vAge*3.)+.08*sin(a*5.-w*.7-vAge*5.);
    float d = v/hem;
    // light hangs in it in soft folds
    float folds = .5+.5*sin(a*9.+2.2*sin(a*4.+w)+vAge*4.);
    float sheet = (1.-smoothstep(.45,1.,d))*mix(.20,.58,folds)+exp(-d*4.)*.22;
    // the points inside
    float u = vUv.x*14.+.35*sin(a*3.+w)+.05*sin(v*9.+w), cell = floor(u), x = abs(fract(u)*2.-1.);
    float tall = .38+.55*fract(sin((cell+vWhim*31.)*12.99)*437.58);
    float point = (1.-smoothstep(0.,1.,v/(hem*tall*pow(max(0.,1.-x),1.7)+.001)))*1.05*smoothstep(0.,.22,v);
    // it rises out of the light on the floor: no edge where it starts
    sheet *= smoothstep(0.,.26,v);
    float left = 1.-smoothstep(.4,1.,vAge);
    gl_FragColor = glowOf(max(sheet,sheet*.6+point)*left,.35+.75*v,point);
  }
`,Er=`
  ${Ie}
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float age, whim; vec2 at;
    vAt = position.xy*2.; vAge = 1.;
    bool live = falling(age,at,whim);
    float k = (age-FALL)/.42;
    if (!live || k <= 0. || k >= 1.) { ${We} return; }
    vAge = k;
    vec2 p = at+vAt*46.*(.85+.4*whim);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p.x,3.2,p.y,1.);
  }
`,Lr=`
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float r = length(vAt), out_ = 1.-pow(1.-vAge,2.5), left = 1.-vAge;
    float ring = exp(-pow((r-out_*.82)/(.035+.05*left),2.));
    float pool = exp(-r*r*6.)*left*left;
    gl_FragColor = glowOf((ring*.85*left+pool*.9)*(1.-smoothstep(.85,1.,r)),.5+.5*vAt.y,0.);
  }
`,Pr=`
  ${Ie}
  varying vec2 vAt;
  varying float vLeft;
  void main() {
    float age, whim; vec2 at;
    vAt = position.xy*2.; vLeft = 0.;
    bool live = falling(age,at,whim);
    float k = (age-FALL+.02)/.17;
    if (!live || k <= 0. || k >= 1.) { ${We} return; }
    vLeft = 1.-k*k;
    vec4 eye = modelViewMatrix*vec4(at.x,10.,at.y,1.);
    eye.xy += vAt*mix(30.,48.,k)*(.85+.5*whim)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`,Cr=`
  varying vec2 vAt;
  varying float vLeft;
  void main() {
    float r = length(vAt);
    float star = exp(-abs(vAt.x)*26.-abs(vAt.y)*3.2)+exp(-abs(vAt.y)*26.-abs(vAt.x)*3.2);
    gl_FragColor = glowOf((exp(-r*r*8.)*1.05+star*.8)*vLeft*(1.-smoothstep(.75,1.,r)),.5+.5*vAt.x,0.);
  }
`,fi=1.2,Ur=`
  varying vec2 vAt;
  void main() { vAt = position.xy*2.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`,Ir=e=>`
  uniform float clock, open, power;
  varying vec2 vAt;
  const float R = ${e.toFixed(1)};
  void main() {
    vec2 p = vAt*R*${fi.toFixed(2)}/max(.01,open);
    float r = length(p), a = atan(p.y,p.x), off = r-R, aa = fwidth(r);
    // the same brush as the circles: broad where it was pressed, and that travels
    float press = .62+.38*sin(a-clock*3.)+.14*sin(a*3.-clock*5.);
    float wide = 1.2+2.6*max(.2,press);
    float amount = (1.-smoothstep(wide-aa,wide+aa,abs(off)))*(.74+.26*press);
    amount = max(amount,(1.-smoothstep(.5,.5+aa*1.5,abs(r-R*.9)))*.6);
    amount = max(amount,(off > 0. ? exp(-off*.15) : exp(off*.09))*.42*(1.-smoothstep(R*.1,R*.19,off)));
    // and the floor inside is lit by what falls on it
    amount = max(amount,(.22+.05*sin(clock*17.))*(1.-smoothstep(R*.96,R,r)));
    gl_FragColor = glowOf(amount*power,.5-.5*p.y/R,0.);
  }
`;function Wr(e){const t=new Me;t.setIndex(e.getIndex());for(const[o,a]of Object.entries(e.attributes))t.setAttribute(o,a);return t.setAttribute("drop",new Se(new Float32Array(Array.from({length:Ge},(o,a)=>[a*7%Ge/Ge*Xe,a]).flat()),2)),t.instanceCount=Ge,t}function Hr(e){const t=new Z,o={value:Co},a={value:0},i={value:0},n=e.radius*2*fi,s=D(t,new G,V(at,Ur,Ir(e.radius),{clock:o,open:a,power:i}),-2);s.rotation.x=-Math.PI/2,s.position.y=2.2,s.scale.setScalar(n);const r=(f,u,h,d,v=dt)=>D(t,Wr(f),V(at,u,h,{clock:o},v),d);r(new G,Er,Lr,-1),r(new G,kr,zr,2),r(new G(1,1,64,6),Or,Fr,3),r(ci(),Tr,ui,4,io),r(new G,Pr,Cr,5);const l=Ht(t,at,e.radius*1.5,150);l.mesh.position.y=70;const c={color:new bt(1,.55,.38),radius:e.radius,power:0};return{root:t,duration:e.sec+.5,floorLight:c,update(f){o.value=f+Co,a.value=1-(1-ye(f/.26,0,1))**3,i.value=At(f,0,.08)*(1-At(f,e.sec+.05,e.sec+.45)),l.power.value=.26*At(f,.1,.7)*(1-At(f,e.sec-.1,e.sec+.35)),c.power=.5*At(f,.1,.5)*(1-At(f,e.sec,e.sec+.4))}}}function $r(e){return e.kind==="lob"?_r():e.kind==="zone"?Hr(e):e.kind==="impact"?{root:new Z,duration:0,update(){}}:null}const ut=72,_o=20,Vr=.62;function Dr(e){const t=Math.sin(e);return[t*t*t,(13*Math.cos(e)-5*Math.cos(2*e)-2*Math.cos(3*e)-Math.cos(4*e)+2.5)/16]}function Nr(e){const t=[],o=[];for(let n=0;n<=_o;n++){const s=(n/_o-.5)*Math.PI,r=Math.cos(s)**.82;for(let l=0;l<ut;l++){const[c,f]=Dr(l/ut*Math.PI*2),u=1-.34*Math.max(0,-f)*r;t.push(c*r*e,(-.05+(f- -.05)*r)*e,Math.sin(s)*Vr*u*e)}}for(let n=0;n<_o;n++)for(let s=0;s<ut;s++){const r=n*ut+s,l=n*ut+(s+1)%ut;o.push(r,r+ut,l,l,r+ut,l+ut)}const i=new Le;return i.setAttribute("position",new ht(t,3)),i.setIndex(o),i.computeVertexNormals(),i}function Gr(e){const t=e.toNonIndexed(),o=t.getAttribute("position"),a=o.count,i=new Int32Array(a),n=new Map;for(let l=0;l<a;l++){const c=Math.floor(l/6),f=Math.floor(c/ut),u=c%ut,h=Math.floor(f/4),d=h*100+Math.floor((u+h*4)%ut/8);i[l]=d;const v=n.get(d)??[0,0,0,0];v[0]+=o.getX(l),v[1]+=o.getY(l),v[2]+=o.getZ(l),v[3]++,n.set(d,v)}const s=new Float32Array(a*3),r=new Float32Array(a*3);for(let l=0;l<a;l++){const c=n.get(i[l]);for(let f=0;f<3;f++)s[l*3+f]=c[f]/c[3],r[l*3+f]=i[l]*(.618+f*.237)%1*2-1}return t.setAttribute("mid",new Re(s,3)),t.setAttribute("whim",new Re(r,3)),t}const Br=`
  uniform float white;
  varying vec3 vN, vEye;
  void main() {
    vec3 n = normalize(vN), v = normalize(vEye);
    if (dot(n,v) < 0.) n = -n;
    float face = max(dot(n,v),0.);
    // light from above on the left, rose from below on the right
    float key = dot(n,normalize(vec3(-.45,.75,.55)))*.5+.5;
    float fill = max(dot(n,normalize(vec3(.6,-.5,.35))),0.);
    vec3 c = mix(vec3(.10,.0,.008),vec3(.80,.004,.018),smoothstep(.15,.95,key));
    c += vec3(.50,.015,.05)*fill*.4;
    // it glows a little from within, and pink runs along its edge
    c += vec3(.16,.0,.006)*pow(face,4.);
    c += vec3(1.,.12,.20)*pow(1.-face,3.)*.7;
    vec3 h1 = normalize(v+normalize(vec3(-.55,.85,.65)));
    vec3 h2 = normalize(v+normalize(vec3(.75,.55,.5)));
    float s1 = max(dot(n,h1),0.), s2 = max(dot(n,h2),0.);
    c += vec3(1.,.25,.30)*pow(s1,14.)*.3;
    c += vec3(1.)*smoothstep(.965,.985,s1)*.95;
    c += vec3(1.,.85,.88)*smoothstep(.985,.993,s2)*.55;
    gl_FragColor = vec4(mix(c,vec3(1.,.86,.90),white),1.);
  }
`,qr=`
  varying vec3 vN, vEye;
  void main() {
    vec4 eye = modelViewMatrix*vec4(position,1.);
    vN = normalMatrix*normal;
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`,jr=`
  attribute vec3 mid, whim;
  uniform float burst; // 0 whole, 1 gone
  varying vec3 vN, vEye;
  void main() {
    float away = 1.-pow(1.-burst,2.6);
    vec3 axis = normalize(whim+vec3(.01,.2,.03));
    float a = burst*(5.+4.*abs(whim.x)), s = sin(a), c = cos(a);
    vec3 p = (position-mid)*(1.-burst*burst)*1.02, n = normal;
    p = p*c+cross(axis,p)*s+axis*dot(axis,p)*(1.-c);
    n = n*c+cross(axis,n)*s+axis*dot(axis,n)*(1.-c);
    p += mid*(1.+away*1.9)+whim*away*vec3(26.,18.,26.)+vec3(0.,18.*away-62.*burst*burst,0.);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vN = normalMatrix*n;
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`,va=(e,t)=>{const o=new it({uniforms:t,vertexShader:e,fragmentShader:Br,transparent:!0,side:dt});return o.userData.graspDepth=!0,o};function hi(e,t=!1){const o=new Z,a={value:0},i={value:0},n=Nr(e),s=new j(n,va(qr,{white:a}));s.renderOrder=6,o.add(s);const r=t?new j(Gr(n),va(jr,{white:a,burst:i})):null;return r&&(r.renderOrder=6,r.frustumCulled=!1,r.visible=!1,o.add(r)),{root:o,white:a,shatter(l){r&&(i.value=l,s.visible=l<=0,r.visible=l>0&&l<1)}}}const{clamp:Pt,smoothstep:mt,lerp:ma}=X,Xr=Math.PI*2,pa=e=>1-(1-Pt(e,0,1))**3,oo=Be.drawSec,Yr=[{radius:35,grow:1.2,at:oo-.14,life:.56,x:xt+6,wait:.14,push:-24,width:7.4},{radius:24,grow:1.25,at:oo-.1,life:.5,x:xt+27,wait:.1,push:-26,width:5.6}],Zr=Array.from({length:16},(e,t)=>{const o=t*2.4,a=44+t*13%22,i=[xt+Math.cos(t*1.3)*22,Math.sin(o)*a,Math.cos(o)*a*.8];return{from:i,way:[(xt-i[0])*.9,-i[1]*.92,-i[2]*.92],at:.022*t,life:.26,length:17,width:1.5,hue:t*.37%1,bright:t%2}}),Kr={glow:se,release:oo,rings:Yr,streaks:[...Zr,{from:[36,0,0],way:[84,0,0],at:oo-.02,life:.24,length:170,width:3.4,hue:.4,bright:1}],hearts:!0,arrow:1.15,flash:1};function Qr(e){const t=si(e,se,1.1),o=hi(11);o.root.rotation.z=Math.PI/2,o.root.position.x=14,t.root.add(o.root);const{update:a}=t;return{...t,duration:e.life,update(i,n){a(i,n),o.root.rotation.x=i*9,o.white.value=1-mt(i,.02,.14)}}}const di=`
  float dot2(vec2 v) { return dot(v,v); }
  // distance to a heart that stands from 0 to 1 (Inigo Quilez)
  float heartAt(vec2 p) {
    p.x = abs(p.x);
    if (p.y+p.x > 1.) return sqrt(dot2(p-vec2(.25,.75)))-.35355;
    return sqrt(min(dot2(p-vec2(0.,1.)),dot2(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);
  }
`,Jr=`
  attribute vec3 start, way;
  attribute vec4 beat; // at, life, size, hue
  uniform float clock;
  varying vec2 vAt;
  varying float vAge, vHue;
  void main() {
    float age = (clock-beat.x)/beat.y;
    vAt = uv*2.-1.; vAge = age; vHue = beat.w;
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    vec3 p = start+way*(1.-(1.-age)*(1.-age));
    p.x += sin(age*6.+beat.w*9.)*3.*age;
    vec4 eye = modelViewMatrix*vec4(p,1.);
    float turn = sin(age*7.+beat.w*12.)*.45, s = sin(turn), c = cos(turn);
    eye.xy += mat2(c,s,-s,c)*vAt*beat.z*min(1.,age*8.)*(1.-.5*age)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`,ts=`
  uniform float power;
  varying vec2 vAt;
  varying float vAge, vHue;
  ${di}
  void main() {
    float d = heartAt(vAt*.72+vec2(0.,.56));
    float aa = fwidth(d);
    float inside = 1.-smoothstep(-aa,aa,d);
    float amount = max(inside*mix(.55,1.,smoothstep(0.,-.24,d)),exp(-max(d,0.)*13.)*.3*(1.-smoothstep(.12,.3,d)));
    gl_FragColor = glowOf(amount*(1.-smoothstep(.6,1.,vAge))*power,vHue,0.);
  }
`;function ga(e,t,o,a={value:1}){const i=he(t,1,1,{start:{size:3,of:n=>n.from},way:{size:3,of:n=>n.way},beat:{size:4,of:n=>[n.at,n.life,n.size,n.hue]}});return D(e,i,V(se,Jr,ts,{clock:o,power:a}),7)}const Io=1.16,es=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`,os=e=>`
  uniform float clock, open, power, wave, white;
  varying vec2 vUv;
  ${di}
  const float R = ${e.toFixed(1)};
  float line(float d, float wide) { float aa = fwidth(d); return 1.-smoothstep(wide-aa*.5,wide+aa,abs(d)); }
  void main() {
    vec2 p = (vUv*2.-1.)*R*${Io.toFixed(2)}/max(open,.01);
    float r = length(p), a = atan(p.y,p.x);
    if (r > R*${Io.toFixed(2)}) discard;
    // the edge: a stroke whose broad part travels round
    float press = .62+.38*sin(a*2.-clock*1.6);
    float edge = line(r-R,1.1+1.7*press);
    float amount = edge*(.72+.3*press);
    amount = max(amount,line(r-R*.915,.55)*.6);
    // glow outwards from the edge, and only a breath of it inwards
    float off = r-R;
    amount = max(amount,(off > 0. ? exp(-off*.17) : exp(off*.30))*.36*(1.-smoothstep(R*.1,R*.155,off)));
    // small hearts walk round inside it, tips to the middle
    const float N = 12.;
    float part = 6.28318/N, turn = a+clock*.22;
    float which = floor(turn/part);
    float mid = (which+.5)*part-clock*.22;
    vec2 outward = vec2(cos(mid),sin(mid));
    vec2 q = vec2(dot(p,vec2(-outward.y,outward.x)),dot(p,outward)-R*.755)/13.;
    float d = heartAt(q);
    float big = mod(which,2.);
    amount = max(amount,(1.-smoothstep(-fwidth(d),fwidth(d),d+big*.09))*mix(.5,.9,smoothstep(0.,-.22,d)));
    // one large outline around where the heart stands
    float h = heartAt(p/(R*.60)+vec2(0.,.53))*R*.60;
    amount = max(amount,line(h,1.15)*.82);
    amount = max(amount,line(h-5.5,.5)*.45);
    amount = max(amount,exp(-abs(h)*.28)*.2);
    // each turn of the heart sends a wave out
    float front = wave*R;
    float behind = front-r;
    float ring = wave > 0. && wave < 1. ? (behind > 0. ? exp(-behind*.11) : exp(behind*.9))*(1.-wave*wave) : 0.;
    amount = max(amount,ring*.72*(1.-smoothstep(R*.97,R,r)));
    gl_FragColor = glowOf(amount*power,.5-.5*p.y/R,white);
  }
`,as=29,Ye=64,is=.42,Et=.72,Ct=1.6,ns=.55,rs=.75;function ss(e){const t=Math.floor(e/Ct),o=Pt((e-t*Ct)/Et,0,1),a=1.1,i=o<.5?4*o*o*o:1+(a+1)*(2*o-2)**3*.5+a*(2*o-2)**2*.5;return(t+i)*Xr}const wa=(e,t,o,a,i=0)=>Array.from({length:e},(n,s)=>{const r=s*2.4,l=t*(.55+.45*(s*.618%1));return{from:[Math.cos(r)*8,Ye+Math.sin(r)*8,Math.sin(r*1.7)*8],way:[Math.cos(r)*l,Math.sin(r)*l*.7+o,Math.sin(r*1.7)*l*.6],at:i+.008*(s%4),life:.5+.09*(s%4),size:a*(.7+.5*(s*.37%1)),hue:s*.37%1}});function ls(e){const t=new Z,o={value:0},a={open:{value:0},power:{value:0},wave:{value:0},white:{value:0}},i=e.radius*2*Io,n=D(t,new G(i,i),V(se,es,os(e.radius),{clock:o,...a}),-2);n.rotation.x=-Math.PI/2,n.position.y=2.4;const s=hi(as,!0);t.add(s.root);const r=Ht(t,se,66,66);r.mesh.position.set(0,Ye,-18);const l={value:0},c={value:40},f=D(t,new G,V(se,Ce,Ue,{power:l,size:c,before:{value:34}}),8);f.position.y=Ye;const u=Array.from({length:Math.round(e.sec*3)},(y,x)=>{const O=x*2.4,W=e.radius*(.3+.6*(x*.618%1));return{from:[Math.cos(O)*W,4,Math.sin(O)*W],way:[0,46+x*17%26,0],at:.35+x/3,life:1.3,size:4.2+x%3*1.1,hue:x*.37%1}}),h={value:1};ga(t,[...wa(14,62,10,7),...u],o,h);const d={value:-1},v=ga(t,wa(20,80,22,8.5),d);let S=1/0,M=!1,m=0,g=-1;const T={root:t,duration:e.sec+2,floorLight:{color:new bt(1,.3,.42),radius:e.radius,power:0},update(y){var L;o.value=y;const x=(L=e.decoy)==null?void 0:L.call(e);x&&x.blows!==m&&(m=x.blows,g=y),S===1/0&&(x?x.end!==null:y>=e.sec)&&(S=y,M=(x==null?void 0:x.end)==="broken",T.duration=y+.95);const O=y-S,W=O>=0,A=Pt(y/is,0,1),C=A<1?1+2.2*(A-1)**3+1.2*(A-1)**2:1,k=g<0?1:Pt((y-g)/.24,0,1),z=Math.sin(k*Math.PI*2.5)*(1-k)*.16,R=(y%Ct-Et)/(Ct-Et),N=R>0?.045*Math.max(0,Math.sin(R*Math.PI*4)):0;let b=Math.max(0,C)*(1+N);if(s.white.value=Math.max(1-mt(y,.03,.26),(1-k)*.1),s.root.position.y=Ye+Math.sin(y*2.1)*2.4+(R<0&&y>Ct?Math.sin((R+Et/(Ct-Et))/(Et/(Ct-Et))*Math.PI)*5:0),s.root.rotation.y=ss(y),W&&M)s.shatter(Math.max(.001,Pt(O/rs,0,1)));else if(W){const K=Pt(O/.3,0,1);b*=K<.45?1+.18*(K/.45):1.18*(1-((K-.45)/.55)**2),s.white.value=Math.max(s.white.value,mt(K,0,.45)),s.root.visible=K<1}s.root.scale.set(b*(1+z),b*(1-z),b*(1+z));const w=W?1-mt(O,.05,ns):1;a.open.value=pa(y/.4)*(W&&!M?ma(1,1.06,pa(O/.4)):1),a.power.value=mt(y,0,.12)*w,a.white.value=(1-mt(y,.05,.4))*.8,a.wave.value=W?0:Pt((y%Ct-Et*.45)/.75,0,1),r.power.value=.3*mt(y,0,.2)*w*(1+N*4),T.floorLight.power=.3*mt(y,0,.3)*w,h.value=w;const F=1-mt(y,.02,.22),p=W?(1-mt(O,M?.02:.16,M?.2:.36))*mt(O,-.01,M?.01:.14):0;l.value=Math.max(F,p*.85),f.visible=l.value>0,c.value=F>0?ma(34,58,Pt(y/.2,0,1)):52,d.value=W?O-(M?0:.12):-1,v.visible=W}};return T}function cs(e){return e.kind==="cast"?Lo(e,Kr):e.kind==="projectile"?Qr(e):e.kind==="zone"?ls(e):null}const ke={left:-1.1,right:.46,under:.1,top:1.14,fine:440},ze={left:-1.16,right:.1,under:.06,top:.3,fine:800},le={x:-.25,y:.6},vi=-.9;function Ee(e,t,o){t(),e.globalCompositeOperation="destination-out",e.lineWidth=o*2,e.stroke(),e.globalCompositeOperation="source-over",e.fill()}function oe(e,t,o,a,i,n,s,r){e.save(),e.translate(t,o),e.rotate(a*Math.PI/180),Ee(e,()=>{e.beginPath(),e.moveTo(0,0),e.bezierCurveTo(i*.18,n*.95,i*.66,n*.9+s*.4,i,s),e.bezierCurveTo(i*.78,s*.5-n*.34,i*.34,-n*.72,0,0),e.closePath()},r),e.globalCompositeOperation="destination-out",e.lineWidth=r*.8,e.beginPath(),e.moveTo(i*.12,0),e.quadraticCurveTo(i*.5,s*.16,i*.84,s*.72),e.stroke(),e.restore()}function Wo(e,t){e.globalCompositeOperation="destination-out",t(),e.fill(),e.globalCompositeOperation="source-over"}const To=(e,t,o,a,i,n=0)=>()=>{e.beginPath(),e.ellipse(t,o,a,i,n,0,Math.PI*2)};function us(e){const t=(i,n,s)=>i+(n-i)*s;for(let i=0;i<9;i++){const n=i/8;oe(e,t(-.17,.13,n),t(.56,.4,n),t(150,78,n**.9),t(.86,.3,n**.85),t(.125,.07,n),t(.08,.02,n),.006)}const a=7;for(let i=0;i<a;i++){const n=i/(a-1);oe(e,t(-.15,.14,n),t(.52,.36,n),t(146,84,n),t(.4,.17,n),t(.08,.05,n),.02,.0055)}Ee(e,()=>{e.beginPath(),e.moveTo(.028,-.01),e.bezierCurveTo(.03,.09,.075,.13,.15,.19),e.bezierCurveTo(.235,.26,.235,.37,.14,.43),e.bezierCurveTo(.04,.49,-.1,.5,le.x-.02,le.y+.02),e.bezierCurveTo(-.13,.43,-.02,.41,.05,.35),e.bezierCurveTo(.12,.29,.085,.24,.03,.18),e.bezierCurveTo(-.03,.12,-.036,.06,-.03,-.01),e.closePath()},.01),Ee(e,()=>{e.beginPath(),e.moveTo(.05,.25),e.quadraticCurveTo(-.03,.27,-.1,.22),e.quadraticCurveTo(-.05,.32,.05,.34),e.closePath()},.006),e.lineCap="round",e.lineWidth=.017,e.beginPath(),e.moveTo(.19,.3),e.bezierCurveTo(.3,.3,.37,.38,.33,.45),e.bezierCurveTo(.3,.5,.23,.47,.262,.425),e.stroke(),e.lineCap="butt",Wo(e,To(e,.142,.315,.05,.072,-.35)),To(e,.142,.315,.034,.055,-.35)(),e.fill();for(const[i,n,s]of[[.012,.055,.012],[.04,.125,.014],[.09,.185,.013]])Wo(e,To(e,i,n,s*.7,s*1.5,-.5))}function fs(e){oe(e,-.8,.004,140,.235,.034,-.02,.0035),oe(e,-.845,.004,149,.245,.034,-.02,.0035),oe(e,-.885,.003,160,.235,.032,-.015,.0035),oe(e,-.9,.001,173,.215,.028,-.01,.0035),e.fillRect(-.9,-.0085,.68,.017);const t=(a,i,n)=>()=>{e.beginPath(),e.moveTo(a,0),e.bezierCurveTo(a+(i-a)*.35,n*.6,a+(i-a)*.6,n*1.35,i,0),e.bezierCurveTo(a+(i-a)*.6,-n*1.35,a+(i-a)*.35,-n*.6,a,0)};t(0,-.235,.05)(),e.fill(),Wo(e,t(-.07,-.2,.024));const o=(a,i,n)=>()=>{e.beginPath(),e.moveTo(a,0),e.bezierCurveTo(a+n*i*.5,i*.95,a-n*i*.6,i*1.25,a-n*i*1.9,0),e.closePath()};Ee(e,o(-.222,.036,1),.003),Ee(e,o(-.825,.046,-1),.003)}function xa(e,t,o,a){let i=e;const n=(s,r,l,c)=>{const f=new Float32Array(i.length);for(let u=0;u<s;u++){const h=v=>v<0||v>=r?0:i[u*l+v*c];let d=0;for(let v=-a;v<=a;v++)d+=h(v);for(let v=0;v<r;v++)f[u*l+v*c]=d/(a*2+1),d+=h(v+a+1)-h(v-a)}i=f};for(let s=0;s<2;s++)n(o,t,t,1),n(t,o,1,t);return i}function mi(e,t,o,a){const i=Math.round((e.right-e.left)*e.fine),n=Math.round((e.top+e.under)*e.fine),s=document.createElement("canvas");s.width=i,s.height=n;const r=s.getContext("2d",{willReadFrequently:!0});r.setTransform(e.fine,0,0,e.fine,-e.left*e.fine,e.under*e.fine),r.fillStyle=r.strokeStyle="#fff",t(r);const{data:l}=r.getImageData(0,0,i,n),c=Math.round(e.under*e.fine),f=new Float32Array(i*n);for(let S=0;S<n;S++){const M=S<c?2*c-1-S:S;for(let m=0;m<i;m++)f[S*i+m]=l[(M*i+m)*4+3]}const u=xa(f,i,n,Math.round(o*e.fine)),h=xa(f,i,n,Math.round(a*e.fine)),d=new Uint8Array(i*n*4);for(let S=0;S<f.length;S++)d.set([f[S],u[S],Math.min(255,h[S]*1.5),255],S*4);const v=new Ba(d,i,n);return v.magFilter=Yt,v.minFilter=Ji,v.generateMipmaps=!0,v.anisotropy=4,v.needsUpdate=!0,v}let hs=null,ds=null;const vs=()=>hs??(hs=mi(ke,us,.007,.05)),ms=()=>ds??(ds=mi(ze,fs,.0042,.026)),pi=(e,t)=>`
  vec3 ${e}(sampler2D art, vec2 p) {
    vec2 at = (vec2(p.x,abs(p.y))-vec2(${t.left.toFixed(3)},${(-t.under).toFixed(3)}))/vec2(${(t.right-t.left).toFixed(3)},${(t.top+t.under).toFixed(3)});
    return texture2D(art,at).rgb;
  }
`,{clamp:qt,smoothstep:ot,lerp:we}=X,ft=Ke.drawSec,H={x:66,y:100,size:112},ee=236,gi=78,be=(Ke.range-30)/Ke.speed,wi=H.x+le.x*H.size,ce=wi-gi-vi*ee,xi=Ke.range+50,Ho=(xi-ce)/be,ko=.16,Bo=`
  uniform float flying; // 0 on the bow, 1 in flight
  vec3 along_, up_;
  void pose(vec3 mid) {
    vec3 eye = normalize(-mid);
    vec3 way = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.)), up = normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.));
    vec3 near = normalize(eye-up*dot(eye,up)), right = cross(up,near);
    float deep = clamp(dot(way,near),-.55,.55);
    vec3 held = right*(dot(way,right) < 0. ? -1. : 1.)*sqrt(1.-deep*deep)+near*deep;
    vec3 face = normalize(eye-way*dot(eye,way)), rolled = cross(face,way);
    if (dot(rolled,up) < 0.) rolled = -rolled;
    along_ = normalize(mix(held,way,flying));
    up_ = normalize(mix(up,rolled,flying));
  }
`,ps=`
  uniform float bend;
  varying vec2 vAt;
  ${Bo}
  void main() {
    vec2 p = vec2(mix(${ke.left.toFixed(2)},${ke.right.toFixed(2)},uv.x),(uv.y*2.-1.)*${ke.top.toFixed(2)});
    vAt = p;
    // the limbs give as the string is drawn, and the wings with them
    p.x -= bend*p.y*p.y;
    p.y *= 1.-abs(bend)*.16;
    vec4 mid = modelViewMatrix*vec4(${H.x.toFixed(1)},${H.y.toFixed(1)},0.,1.);
    float unit = length(modelViewMatrix[1].xyz);
    pose(mid.xyz);
    // it stands behind the archer
    mid.xyz -= normalize(-mid.xyz)*16.*unit;
    vec3 at = mid.xyz+(along_*p.x+up_*p.y)*${H.size.toFixed(1)}*unit;
    gl_Position = projectionMatrix*vec4(at,1.);
    // the lower wing reaches into the floor: it is drawn where it is, but measured nearer, so that the floor does not cut it
    vec4 nearer = projectionMatrix*vec4(at-normalize(at)*60.*smoothstep(-.4,-.75,p.y)*unit,1.);
    gl_Position.z = nearer.z/nearer.w*gl_Position.w;
  }
`,yi=`
  // white inside, gold where it ends, and light around it
  float lightOf(vec3 art) { return max(art.r*mix(.52,1.06,smoothstep(.42,.93,art.g)),art.b*.58); }
`,gs=`
  uniform sampler2D art;
  uniform float clock, open, gone, white;
  varying vec2 vAt;
  ${pi("bowAt",ke)}
  ${yi}
  void main() {
    vec3 a = bowAt(art,vAt);
    float amount = lightOf(a);
    // it grows out of the grip to the tips of the wings, and goes the same way
    float d = length(vAt*vec2(.9,1.)), front = open*1.6;
    amount *= 1.-smoothstep(front-.16,front,d);
    amount = max(amount,a.b*exp(-abs(d-front)*9.)*1.2*step(open,.999));
    // light runs out along the feathers
    amount *= .90+.16*sin(d*16.-clock*9.);
    float torn = .5+.5*sin(vAt.x*23.+sin(vAt.y*17.)*2.);
    // the wing tips go first, the grip last
    amount *= smoothstep(gone*1.5-.5,gone*1.5,1.-d*.6-torn*.3);
    gl_FragColor = glowOf(amount,.25+.6*abs(vAt.y),white*a.r);
  }
`,ws=`
  attribute float limb;
  uniform vec2 tie;
  uniform float nock;
  varying vec2 vUv;
  ${Bo}
  void main() {
    vUv = uv;
    vec4 mid = modelViewMatrix*vec4(${H.x.toFixed(1)},${H.y.toFixed(1)},0.,1.);
    float unit = length(modelViewMatrix[1].xyz);
    pose(mid.xyz);
    mid.xyz -= normalize(-mid.xyz)*15.*unit;
    vec2 a = vec2(tie.x,tie.y*limb), b = vec2(nock,0.), way = normalize(b-a);
    vec2 p = mix(a,b,uv.x)+vec2(-way.y,way.x)*(uv.y*2.-1.)*3.4;
    gl_Position = projectionMatrix*vec4(mid.xyz+(along_*p.x+up_*p.y)*unit,1.);
  }
`,xs=`
  uniform float power;
  varying vec2 vUv;
  void main() {
    float x = abs(vUv.y*2.-1.);
    gl_FragColor = glowOf(max(1.-smoothstep(.16,.34,x),exp(-x*3.)*.5*(1.-smoothstep(.7,1.,x)))*power,.6,0.);
  }
`,ys=`
  uniform float tip;
  uniform vec2 size;
  varying vec2 vAt;
  ${Bo}
  void main() {
    vec2 p = vec2(mix(${ze.left.toFixed(2)},${ze.right.toFixed(2)},uv.x),(uv.y*2.-1.)*${ze.top.toFixed(2)});
    vAt = p;
    vec4 grip = modelViewMatrix*vec4(${H.x.toFixed(1)},${H.y.toFixed(1)},0.,1.);
    float unit = length(modelViewMatrix[1].xyz);
    pose(grip.xyz);
    vec3 held = grip.xyz+along_*(tip-${H.x.toFixed(1)})*unit, flown = (modelViewMatrix*vec4(tip,${H.y.toFixed(1)},0.,1.)).xyz;
    vec3 mid = mix(held,flown,flying);
    mid -= normalize(-mid)*mix(14.,-6.,flying)*unit;
    gl_Position = projectionMatrix*vec4(mid+(along_*p.x*size.x+up_*p.y*size.y)*unit,1.);
  }
`,bs=`
  uniform sampler2D art;
  uniform float clock, power, white, drawn;
  varying vec2 vAt;
  ${pi("arrowAt",ze)}
  ${yi}
  void main() {
    vec3 a = arrowAt(art,vAt);
    float amount = lightOf(a);
    // light makes it from the nock to the tip
    float front = mix(-1.25,.15,drawn);
    amount = amount*(1.-smoothstep(front-.06,front,vAt.x))+a.b*exp(-abs(vAt.x-front)*22.)*step(drawn,.999);
    amount *= .94+.10*sin(vAt.x*30.+clock*26.);
    gl_FragColor = glowOf(amount*power,.35-.5*vAt.x,white*a.r);
  }
`,Ms=`
  uniform float tip;
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    vUv = uv;
    float a = uv.x*6.28318, v = uv.y;
    float r = 2.+76.*pow(v,.66)*(1.+.08*sin(a*3.+v*9.-tip*.05));
    vec4 eye = modelViewMatrix*vec4(tip+2.-v*235.,${H.y.toFixed(1)}+cos(a)*r,sin(a)*r,1.);
    vN = mat3(modelViewMatrix)*vec3(.35,cos(a),sin(a));
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`,Ss=`
  uniform float clock, power;
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    float a = vUv.x*6.28318, v = vUv.y;
    float side = 1.-abs(dot(normalize(vN),normalize(vEye)));
    // hairs of wind that stream back
    float hair = .5+.5*sin(a*19.+2.5*sin(a*4.+v*5.)+sin(v*14.-clock*60.)*1.4);
    hair *= .55+.45*sin(a*7.-v*8.+clock*42.);
    float amount = (.03+.60*pow(side,2.6)+.50*max(0.,hair))*pow(1.-v,1.25)*smoothstep(0.,.05,v);
    gl_FragColor = glowOf(amount*power,v*1.1,0.);
  }
`,As=Array.from({length:9},(e,t)=>({angle:t*2.4,radius:16+t*11%38,width:3.4+t%3*2.2,seed:t*1.7,length:210+t*47%150})),_s=`
  attribute vec4 wisp; // angle, radius, width, seed
  attribute float long_;
  uniform float tip, clock, reach;
  varying vec2 vUv;
  vec3 at(float u) {
    float behind = u*min(long_,reach), wide = wisp.y*(.35+1.1*u), sway = sin(u*7.-clock*24.+wisp.w)*(3.+17.*u);
    vec2 out_ = vec2(cos(wisp.x),sin(wisp.x));
    return vec3(tip-26.-behind,${H.y.toFixed(1)}+out_.x*wide-out_.y*sway,out_.y*wide+out_.x*sway);
  }
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(at(uv.x),1.);
    vec3 along = normalize(mat3(modelViewMatrix)*(at(uv.x+.01)-at(uv.x-.01)));
    vec3 side = normalize(cross(along,normalize(eye.xyz)));
    eye.xyz += side*(uv.y*2.-1.)*wisp.z*(.5+1.6*uv.x)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`,Ts=`
  uniform float power;
  varying vec2 vUv;
  void main() {
    float u = vUv.x, v = vUv.y;
    // one edge bright, the other running out, like a veil
    float sheet = pow(v,1.6)*.55*(1.-smoothstep(.93,1.,v))+exp(-abs(v-.9)*22.)*.5;
    gl_FragColor = glowOf(sheet*smoothstep(0.,.08,u)*pow(1.-u,1.1)*power,.2+.8*u,0.);
  }
`,ks=`
  uniform float tip, wide;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(mix(${H.x.toFixed(1)},tip-30.,uv.x),${H.y.toFixed(1)},0.,1.);
    vec3 side = normalize(cross(normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.)),normalize(eye.xyz)));
    eye.xyz += side*(uv.y*2.-1.)*wide*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`,zs=`
  uniform float power;
  varying vec2 vUv;
  void main() {
    float x = abs(vUv.y*2.-1.);
    float amount = max(1.-smoothstep(.10,.26,x),exp(-x*3.2)*.55*(1.-smoothstep(.7,1.,x)));
    gl_FragColor = glowOf(amount*smoothstep(0.,.35,vUv.x)*power,vUv.x,0.);
  }
`,Rs=`
  varying vec2 vAt;
  void main() { vAt = position.xy*2.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`,Os=`
  uniform float age;
  varying vec2 vAt;
  void main() {
    float r = length(vAt), a = atan(vAt.y,vAt.x), front = 1.-pow(1.-age,2.6), left = 1.-age*age;
    float ring = r < front*.9 ? exp((r-front*.9)*(16.+14.*age)) : exp((front*.9-r)*60.);
    float hair = .82+.18*sin(a*13.+3.*sin(a*5.)-age*5.);
    gl_FragColor = glowOf(ring*hair*left*1.05*(1.-smoothstep(.93,1.,r)),r,0.);
  }
`,Fs=[{radius:78,grow:1.35,at:ft-.1,life:.62,x:H.x+20,wait:.1,push:-40,width:11},{radius:54,grow:1.4,at:ft-.06,life:.58,x:H.x+52,wait:.06,push:-44,width:8.5},{radius:34,grow:1.5,at:ft-.02,life:.54,x:H.x+80,wait:.02,push:-46,width:6.5},...Array.from({length:Math.floor((xi-ce-60)/84)+1},(e,t)=>{const o=ce+60+t*84;return{radius:42+t%2*14,grow:1.9,at:ft+(o-ce)/Ho,life:.46,x:o,wait:0,push:-34,width:7.6-t%2}})],ya=(e,t)=>[Math.sin(e*2.4)*t,Math.cos(e*2.4)*t],Es=[...Array.from({length:26},(e,t)=>{const[o,a]=ya(t,70+t*17%60),i=40-t*23%90;return{from:[H.x+40+i,H.y+o,a],way:[-i*.9,-o*.93,-a*.93],at:.2+.022*t,life:.3,length:30,width:1.9,hue:t*.37%1,bright:t%2}}),...Array.from({length:22},(e,t)=>{const[o,a]=ya(t,10+t*13%48);return{from:[20+t*31%110,H.y+o,a],way:[300+t*53%260,o*.5,a*.5],at:ft+.008*(t%9),life:.34+.05*(t%4),length:110+t*29%90,width:1.5+t%3*.7,hue:t*.37%1,bright:t%2}})],ba=22;function Ls(e){const t=new Z;t.scale.x=e.facing;const o={value:0},a={value:0},i={value:0},n={value:ce},s={value:0},r={value:0},l={value:0},c={value:0},f={value:0},u=D(t,new G(1,1,1,28),V(st,ps,gs,{art:{value:vs()},clock:o,open:r,bend:l,gone:c,white:f,flying:i}),1),h={value:new Wt},d={value:0},v={value:0},S=D(t,he([1,-1],1,1,{limb:{size:1,of:U=>[U]}}),V(st,ws,xs,{tie:h,nock:d,power:v,flying:i}),2),M={value:new Wt(ee,ee)},m={value:1},g={value:0},T={value:0},y=D(t,new G,V(st,ys,bs,{art:{value:ms()},clock:o,tip:n,size:M,power:m,white:g,drawn:T,flying:s}),6),x={value:0},O={value:0},W=D(t,new G(1,1,56,14),V(st,Ms,Ss,{clock:o,tip:n,power:x}),4),A=D(t,he(As,36,1,{wisp:{size:4,of:U=>[U.angle,U.radius,U.width,U.seed]},long_:{size:1,of:U=>[U.length]}}),V(st,_s,Ts,{clock:o,tip:n,reach:O,power:x}),5),C={value:0},k={value:10},z=D(t,new G(1,1,8,1),V(st,ks,zs,{tip:n,wide:k,power:C}),3),R=D(t,lo(Fs),V(st,ro,so,{clock:o,white:g,heart:i,gone:i}),3);R.position.y=H.y,D(t,No(Es),V(st,Vo,Do,{clock:o,white:a}),5);const N={value:0},b=D(t,new G,V(st,Rs,Os,{age:N}),-2);b.rotation.x=-Math.PI/2,b.position.set(H.x*.5,2.4,0),b.scale.setScalar(430);const w=Ht(t,st,170,150);w.mesh.position.set(H.x-20,H.y,-40);const F=Ht(t,st,260,66);F.mesh.position.y=H.y;const p={value:0},L={value:20},K=D(t,new G,V(st,Ce,Ue,{power:p,size:L,before:{value:10}}),7);K.position.y=H.y;const E=Wi(ba,!0);E.renderOrder=4,E.userData.keepsAim=!0,t.add(E);const I=new tn,J={color:new bt(1,.66,.26),radius:190,power:0};return{root:t,duration:ft+1.35,floorLight:J,update(U){o.value=U;const $=U-ft,rt=$>=0;r.value=1-(1-qt(U/.42,0,1))**2.4;const de=rt?0:ot(U,.3,ft-.08)+.03*Math.sin(U*70)*ot(U,ft-.25,ft);l.value=rt?.3*Math.exp(-$*7)*Math.cos($*34):.3*de,c.value=qt(($-.14)/.36,0,1),u.visible=c.value<1,h.value.set((le.x-l.value*le.y**2)*H.size,le.y*(1-Math.abs(l.value)*.16)*H.size),d.value=rt?h.value.x+16*Math.exp(-$*9)*Math.cos($*75):we(h.value.x,wi-H.x-gi,de),v.value=ot(U,.2,.34)*(1-ot($,.15,.35)),S.visible=v.value>0;const Tt=$-be;T.value=qt((U-.26)/.34,0,1),n.value=rt?ce+Ho*Math.min($,be+ko):H.x+d.value-vi*ee,s.value=ot($,0,.05),y.visible=U>.26&&Tt<ko,m.value=1-ot(Tt,0,ko),M.value.set(ee*we(1,1.2,s.value),ee*we(1,1.5,s.value));const ct=rt?1-ot($,.04,.2):ot($,-.07,0);g.value=ct*.9,f.value=ct*.8,x.value=rt?ot($,0,.05)*m.value:0,O.value=Math.max(0,$)*Ho+40,W.visible=A.visible=x.value>0,C.value=rt?1-ot($,.12,be+.25):0,k.value=we(17,4,qt($/(be+.15),0,1)),z.visible=C.value>0;const uo=Math.max(0,1-Math.abs(U-(ft-.16))/.09)*.8;p.value=Math.max(uo,ct),K.visible=p.value>0,K.position.x=rt||ct>uo?H.x+34:n.value-14,L.value=ct>uo?we(70,128,qt($/.16,0,1)):26;const qo=ot(U,.05,.6);w.power.value=qo*(.26+.3*ct)*(1-ot($,.2,.6)),F.mesh.position.x=rt?n.value-90:n.value-110,F.power.value=ot(U,.4,ft)*.34*m.value,J.power=(qo*.35+ct*.5)*(1-ot($,.1,.7)),N.value=qt($/.55,0,1),b.visible=N.value>0&&N.value<1,E.visible=$>0;for(let nt=0;nt<ba&&rt;nt++){const Si=.75+nt*.37%1*.5,ve=qt(($-.02*(nt%6))/Si,0,1),jo=nt%2?1:-1,fo=nt*.618%1*.75+.25,Xo=1-(1-ve)**3;I.position.set(H.x-70*fo+Xo*(70+nt*41%150),H.y+jo*fo*88+Math.sin(U*5+nt)*7-26*ve*ve,Math.sin(nt*2.4)*34*Xo-6),I.rotation.set(Math.sin(U*3+nt)*.7,Math.cos(U*2.3+nt*1.7)*.9,jo*(.9+fo)+U*(nt%3?1.6:-1.6)),I.scale.setScalar(Math.max(.001,(22+nt*7%5*5)*Math.min(1,ve*9)*(1-ot(ve,.55,1)))),I.updateMatrix(),E.setMatrixAt(nt,I.matrix)}E.instanceMatrix.needsUpdate=!0}}}function Ps(e){return e.kind==="cast"?Ls(e):e.kind==="projectile"?{root:new Z,duration:0,update(){}}:e.kind==="impact"?li(e,st,2.1):null}const{clamp:bi,smoothstep:zo,lerp:Ma}=X,Sa=e=>1-(1-bi(e,0,1))**3,Aa=Math.PI*2,Cs=`
  const vec3 WARM = vec3(1.,.57,.34);
  const vec3 CREAM = vec3(1.,.80,.56);
  const vec3 CORE = vec3(1.,.975,.90);
  vec4 airOf(float amount) {
    float a = clamp(amount,0.,1.);
    vec3 c = mix(WARM,CREAM,smoothstep(.04,.42,a));
    return vec4(mix(c,CORE,smoothstep(.55,1.,a)),a);
  }
`,Us=`
  uniform float power, spin;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv*2.-1.)*1.35;
    float r = length(p), aa = fwidth(r);
    float line = 1.-smoothstep(.016,.016+aa*1.4,abs(r-1.));
    float glow = exp(-abs(r-1.)*15.)*.42;
    // where the air passes, the line lights up
    float a = atan(p.y,p.x)+spin;
    float lit = .62+.38*pow(.5+.5*sin(a*3.),2.);
    gl_FragColor = airOf(max(line*.95,glow)*lit*power);
  }
`,Is=`
  attribute vec4 shape; // where on the circle, how much of it, height, radius
  attribute vec2 pace;  // turning speed, seed
  uniform float clock, radius, height;
  varying vec2 vUv;
  varying float vSeed, vEdge;
  void main() {
    vUv = uv;
    vSeed = pace.y;
    // a long low swell, a little higher towards its head, thin at both ends; its upper hem goes up and down
    float tall = pow(sin(3.14159*pow(uv.x,1.35)),.65);
    tall *= .84+.16*sin(uv.x*8.-clock*7.+pace.y*5.);
    float h = uv.y*tall;
    float a = shape.x+(uv.x-1.)*shape.y+clock*pace.x;
    float wave = sin(uv.x*8.+uv.y*2.4-clock*9.+pace.y*3.)*.6+sin(uv.x*14.-uv.y*3.-clock*6.)*.25;
    float r = radius*shape.w*(1.+.16*h+wave*.20*uv.y);
    vec3 p = vec3(cos(a)*r, h*height*shape.z, sin(a)*r);
    vec3 outward = normalize(vec3(cos(a),.15,sin(a))+vec3(-sin(a),0.,cos(a))*wave*.9);
    vec4 view = modelViewMatrix*vec4(p,1.);
    vEdge = 1.-abs(dot(normalize(mat3(modelViewMatrix)*outward),normalize(-view.xyz)));
    gl_Position = projectionMatrix*view;
  }
`,Ws=`
  uniform float power, clock, gone;
  varying vec2 vUv;
  varying float vSeed, vEdge;
  void main() {
    float u = vUv.x, v = vUv.y;
    // folds run along the sheet
    float fold = .5+.5*sin(v*9.+u*6.-clock*7.+vSeed*4.+sin(u*11.-clock*4.)*1.3);
    float ends = smoothstep(0.,.22,u)*(1.-smoothstep(.86,1.,u));
    float hem = smoothstep(.80,.97,v)*(1.-smoothstep(.985,1.,v));
    float foot = exp(-v*7.);
    float body = .24+.34*pow(fold,2.2)+.40*pow(vEdge,2.2);
    float amount = (body*(1.-.35*v)+hem*.45+foot*.40)*ends;
    // it is used up from the top down
    amount *= 1.-smoothstep(1.-gone*1.25,1.25-gone*1.25,v+.10*sin(u*17.+clock*5.));
    gl_FragColor = airOf(amount*power);
  }
`;function Hs(e){const a=[],i=[],n=[],s=[],r=[];for(const c of e){const f=a.length/3;for(let u=0;u<=44;u++)for(let h=0;h<=8;h++)a.push(u/44,h/8,0),i.push(u/44,h/8),n.push(c.at,c.span,c.height,c.radius),s.push(c.speed,c.seed);for(let u=0;u<44;u++)for(let h=0;h<8;h++){const d=f+u*9+h,v=d+8+1;r.push(d,v,d+1,d+1,v,v+1)}}const l=new Le;return l.setAttribute("position",new ht(a,3)),l.setAttribute("uv",new ht(i,2)),l.setAttribute("shape",new ht(n,4)),l.setAttribute("pace",new ht(s,2)),l.setIndex(r),l}const $s=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`,_a=(e,t,o)=>new it({uniforms:o,vertexShader:e,fragmentShader:Cs+t,transparent:!0,depthWrite:!1,side:dt}),Ta=28,$o=8.5,Vs=2.7,ka=.5,Ds=[0,1,2].flatMap(e=>[{at:e*Aa/3,span:2.9,height:[1,.62,.8][e],radius:1,speed:$o,seed:e*1.7},{at:e*Aa/3+1,span:2.4,height:1.15-e*.2,radius:.72,speed:$o*1.25,seed:e*2.3+.9}]);function Ns(e){const t=new Z;t.position.set(e.x,-e.y,0);const o=(f,u,h)=>{const d=new j(f,u);return d.renderOrder=h,d.frustumCulled=!1,t.add(d),d},a={value:0},i={value:0},n={value:0},s={value:0},r={value:Ta},l={value:1},c=o(new G,_a($s,Us,{power:i,spin:s}),-2);return c.rotation.x=-Math.PI/2,c.position.y=2.5,o(Hs(Ds),_a(Is,Ws,{clock:a,power:i,gone:n,radius:r,height:l}),3),{root:t,duration:ka,update(f){const u=bi(f/ka,0,1);a.value=f,s.value=-f*$o,r.value=Ta*Ma(.7,Vs,Sa(u)),l.value=Ma(25,9,Sa(u))*zo(f,-.02,.05),n.value=zo(u,.3,1),i.value=1-zo(u,.4,1),c.scale.setScalar(r.value*2*1.35)}}}const Gs={deep:4864812,mid:14203269,warm:16773317,core:16776693};function Bs(e){let t=0;return ti(e,Gs,en*.95,o=>{var a;return(((a=e.stillHeld)==null?void 0:a.call(e))??!0)&&(t=on(o)),t})}function qs(e){return"vfxId"in e&&(e.vfxId==="archer_shot"||e.vfxId==="archer_volley"||e.vfxId==="archer_double")?wr(e):"vfxId"in e&&e.vfxId==="archer_charm"?cs(e):"vfxId"in e&&e.vfxId==="archer_rain"?$r(e):"vfxId"in e&&e.vfxId==="archer_pierce"?Ps(e):e.kind!=="cast"?null:e.vfxId==="archer_slide"?Bs(e):e.vfxId==="archer_leap"?Ns(e):null}const za=1,Ra=2,js=.62,Oa=8,Xs=48,Fa=`
  varying vec2 tex;
  void main(){ tex = uv; gl_Position = vec4(position.xy, 0., 1.); }
`,Ys=new Ro;function Mi(e){e.computeBoundingBox();const t=e.boundingBox.getSize(new q);return Math.min(t.x,t.y,t.z)<1e-4}function Ea(e){e.traverse(t=>{if(t instanceof j){const o=Array.isArray(t.material)?t.material:[t.material];for(const a of o)a&&(a.depthTest=!0,a.depthWrite=a.userData.graspDepth===!0,a.forceSinglePass=Mi(t.geometry))}})}function La(e){e.traverse(t=>{t instanceof j&&t.material instanceof Xa&&(t.material.visible=t.material.opacity>0)})}class e0{constructor(t,o,a={}){B(this,"renderer");B(this,"vfxScene",new ta);B(this,"quadScene",new ta);B(this,"quadCamera",new nn(-1,1,1,-1,0,1));B(this,"quad");B(this,"target");B(this,"blurTargets");B(this,"blurMaterial");B(this,"compositeMaterial");B(this,"active",new Set);B(this,"worldScale");B(this,"originX");B(this,"originZ");B(this,"zStretch");B(this,"ctx3D");B(this,"heightAt");B(this,"cssW",1);B(this,"cssH",1);B(this,"disposed",!1);B(this,"towardCamera",new q(0,0,1));this.shaders=o,this.renderer=t,this.worldScale=a.worldScale??1/45,this.originX=a.originX??560,this.originZ=a.originZ??427.5,this.zStretch=a.zStretch??1.35;const i=a.laneDepth??155;this.heightAt=a.heightAt,this.ctx3D={laneTop:-i/2,laneBottom:i/2,viewTop:-300,is3D:!0},this.target=new Jo(1,1,{minFilter:Yt,magFilter:Yt,depthBuffer:!0,stencilBuffer:!1});const n=()=>new Jo(1,1,{minFilter:Yt,magFilter:Yt,depthBuffer:!1});this.blurTargets=[n(),n()],this.blurMaterial=new it({depthTest:!1,depthWrite:!1,blending:an,uniforms:{map:{value:this.target.texture},stepSize:{value:new Wt}},vertexShader:Fa,fragmentShader:`
        varying vec2 tex;
        uniform sampler2D map;
        uniform vec2 stepSize;
        void main(){
          vec4 value = texture2D(map, tex) * .227027;
          float weights[4] = float[4](.1945946, .1216216, .054054, .016216);
          for (int i = 1; i <= 4; i++) {
            vec2 offset = float(i) * stepSize;
            value += (texture2D(map, tex + offset) + texture2D(map, tex - offset)) * weights[i - 1];
          }
          gl_FragColor = value;
        }
      `}),this.compositeMaterial=new it({depthTest:!1,depthWrite:!1,transparent:!0,blending:$a,uniforms:{map:{value:this.target.texture},glowMap:{value:this.blurTargets[1].texture},strength:{value:js}},vertexShader:Fa,fragmentShader:`
        varying vec2 tex;
        uniform sampler2D map;
        uniform sampler2D glowMap;
        uniform float strength;
        void main(){
          vec4 sharp = texture2D(map, tex);
          vec3 glow = texture2D(glowMap, tex).rgb * strength;
          float glowA = clamp(max(glow.r, max(glow.g, glow.b)), 0., 1.);
          vec3 light = sharp.rgb + glow;
          float a = clamp(sharp.a + (1. - sharp.a) * glowA, 0., 1.);
          if (a < .003) discard;
          gl_FragColor = vec4(min(light / a, vec3(1.)), a);
          #include <colorspace_fragment>
        }
      `}),this.quad=new j(new G(2,2),this.compositeMaterial),this.quad.frustumCulled=!1,this.quadScene.add(this.quad)}get hasActive(){return this.active.size>0}setViewport(t,o){if(this.disposed)return;const a=Math.max(1,Math.round(t)),i=Math.max(1,Math.round(o));if(a===this.cssW&&i===this.cssH)return;this.cssW=a,this.cssH=i;const n=Math.max(1,Math.round(a/za)),s=Math.max(1,Math.round(i/za)),r=Math.max(1,Math.round(a/Ra)),l=Math.max(1,Math.round(i/Ra));this.target.setSize(n,s),this.blurTargets[0].setSize(r,l),this.blurTargets[1].setSize(r,l)}prepare(){const{renderer:t,vfxScene:o,quadScene:a,quadCamera:i,quad:n}=this,s=t.getRenderTarget(),r=[!0,!1].map(c=>new j(n.geometry,new Xa({transparent:!0,depthWrite:!1,side:dt,forceSinglePass:c})));o.add(...r),n.material=this.blurMaterial,t.setRenderTarget(this.target);const l=[...t.compile(o,i),...t.compile(a,i)];n.material=this.compositeMaterial,t.setRenderTarget(null),l.push(...t.compile(a,i)),t.setRenderTarget(s),o.remove(...r);for(const c of r)this.shaders.release(c.material);return l}combatToWorld(t,o,a=0){return new q((t-this.originX)*this.worldScale,a,(o-this.originZ)*this.worldScale*this.zStretch)}warmUp(t){const o=this.create(this.normalizeEvent(t),t.y);if(!o)return;const{renderer:a,vfxScene:i,quadCamera:n}=this,s=a.getRenderTarget();Ea(o.root),i.add(o.root),a.setRenderTarget(this.target),a.compile(i,n),a.setRenderTarget(s),o.root.traverse(r=>{if(!(!(r instanceof j)||!(r.material instanceof it)))for(const{value:l}of Object.values(r.material.uniforms))l instanceof rn&&a.initTexture(l)}),this.discard(o.root)}create(t,o){const a=(this.originZ+this.ctx3D.laneTop-o)*this.zStretch,i=(this.originZ-this.ctx3D.laneTop-o)*this.zStretch;return Hi(t,this.ctx3D)??An(t)??Xn(t,this.ctx3D)??$n(t,a)??nr(t,a)??qs(t)??$i(t,this.ctx3D,i,-a)??Vi(t,this.ctx3D)??Di(t,this.ctx3D)}cast(t,o=0){if(this.disposed)return!1;const a=t.kind==="projectile"?t.groundY:t.kind==="expire"?t.groundY??t.y:t.y,i=t.kind==="projectile"?t.aim:void 0,n=t.kind==="cast"?t.aim:void 0,s=i?this.aimedEvent(t,i):this.normalizeEvent(n?{...t,facing:n.x<0?-1:1}:t);let r=null;try{r=this.create(s,a)}catch(h){return console.warn("[vfx3d] effect failed",h),!1}if(!r)return!1;for(;this.active.size>=Xs;){const h=this.active.values().next().value;if(!h)break;this.remove(h)}const l=new Z,c=this.combatToWorld(t.x,a,o);if(l.position.copy(c),l.scale.setScalar(this.worldScale),i){const h=t;l.position.y+=(h.groundY-h.y)*this.worldScale,this.turnAlong(l,i)}else t.kind==="expire"&&t.groundY!==void 0&&(l.position.y+=Math.max(0,t.groundY-t.y)*this.worldScale);n&&this.yawAlong(l,r.root,n),Ea(r.root),l.add(r.root);const f=this.heightAt&&new Z;f&&(f.matrixAutoUpdate=!1,this.layOnGround(f,l.position.x),f.add(l)),this.vfxScene.add(f??l),r.update(0,0),La(r.root);const u=t.kind==="projectile"?t.vfxTag:void 0;return this.active.add({holder:l,slope:f,effect:r,time:0,tag:u}),!0}layOnGround(t,o){const a=this.heightAt,i=(a(o+1.5)-a(o-1.5))/3;t.matrix.set(1,0,0,0,i,1,0,a(o)-i*o,0,0,1,0,0,0,0,1),t.matrixWorldNeedsUpdate=!0}get lift(){let t=0;for(const{effect:o}of this.active)t=Math.max(t,o.lift??0);return t}floorLightAt(t,o){o.setRGB(0,0,0);let a=0;for(const{holder:i,effect:n}of this.active){const s=n.floorLight;if(!s||s.power<=0)continue;const r=Math.hypot(t.x-i.position.x,t.z-i.position.z)/this.worldScale,l=s.power*(1-X.smoothstep(r,s.radius*.86,s.radius+45));l<=a||(a=l,o.copy(s.color).multiplyScalar(l))}}cancel(t){if(!this.disposed){for(const o of this.active)if(o.tag===t){this.remove(o);return}}}syncProjectile(t,o,a,i,n,s){if(!this.disposed)for(const r of this.active){if(r.tag!==t)continue;r.effect.root.userData.synced=!0,r.effect.root.position.set(0,0,0);const l=Math.max(0,i-a)*this.worldScale;r.holder.position.copy(this.combatToWorld(o,i,l)),r.slope&&this.layOnGround(r.slope,r.holder.position.x);const c=s*this.zStretch;Math.hypot(n,c)>.001&&this.turnAlong(r.holder,{x:n,y:c});return}}aimedEvent(t,o){const a=o.x<0?-1:1;return{...t,x:0,y:0,groundY:0,vx:Math.abs(t.vx)*a,facing:a}}turnAlong(t,o){const a=o.x<0?-1:1,i=new q(o.x*a,0,o.y*a).normalize(),n=this.towardCamera.clone().addScaledVector(i,-this.towardCamera.dot(i)).normalize(),s=new q().crossVectors(n,i);t.quaternion.setFromRotationMatrix(new Wa().makeBasis(i,s,n))}yawAlong(t,o,a){const i=a.x<0?-1:1,n=-Math.atan2(a.y*i,a.x*i);t.rotation.y=n;const s=this.towardCamera.clone().applyQuaternion(t.quaternion.clone().invert()),r=new Ro().setFromAxisAngle(new q(1,0,0),Math.atan2(-s.y,s.z)),l=new Ro().setFromAxisAngle(new q(0,1,0),-n*i);for(const c of o.children){if(c.userData.keepsAim||new q(0,0,1).applyQuaternion(c.quaternion).z<.8)continue;let f=l;if(c instanceof j){const u=c.geometry;if(u.type==="BufferGeometry"||!Mi(u))continue;const h=u.boundingBox.getSize(new q);h.x>h.y*3&&(f=r)}c.updateMatrix=function(){this.matrix.compose(this.position,Ys.multiplyQuaternions(f,this.quaternion),this.scale),this.matrixWorldNeedsUpdate=!0}}}shiftX(t){for(const o of this.active)o.holder.position.x+=t*this.worldScale}normalizeEvent(t){switch(t.kind){case"projectile":return{...t,x:0,y:t.y-t.groundY,groundY:0};case"scatter":return{...t,x:0,y:0,toX:t.toX-t.x};case"lob":return{...t,x:0,y:0,toX:t.toX-t.x,toY:t.toY-t.y};case"expire":return{...t,x:0,y:0,groundY:0};default:return{...t,x:0,y:0}}}update(t){if(!(this.disposed||this.active.size===0))for(const o of this.active){if(o.time+=t,o.time>=o.effect.duration){this.remove(o);continue}try{o.effect.update(o.time,t),La(o.effect.root)}catch(a){console.warn("[vfx3d] effect stopped",a),this.remove(o)}}}render(t,o){if(this.disposed||(t.getWorldDirection(this.towardCamera).negate(),this.active.size===0))return;const a=this.renderer,i=a.getRenderTarget(),n=a.autoClear,s=a.getClearAlpha(),r=new bt;if(a.getClearColor(r),a.autoClear=!1,a.setRenderTarget(this.target),a.setClearColor(0,0),a.clear(!0,!0,!1),o){const f=o.background,u=[],h=[],d=new Set;o.background=null,o.traverse(M=>{if(M.userData.noVfxDepth===!0){M.visible&&(u.push(M),M.visible=!1);return}if(M instanceof j){const m=Array.isArray(M.material)?M.material:[M.material];for(const g of m)!g||d.has(g)||(d.add(g),h.push({mat:g,prev:g.colorWrite}),g.colorWrite=!1)}});const v=this.target,{colorSpace:S}=v.texture;v.isXRRenderTarget=!0,v.texture.colorSpace=a.outputColorSpace;try{a.render(o,t)}finally{v.isXRRenderTarget=!1,v.texture.colorSpace=S;for(const M of h)M.mat.colorWrite=M.prev;for(const M of u)M.visible=!0;o.background=f}}a.render(this.vfxScene,t),this.target.width,this.target.height;const l=Oa/Math.max(1,this.cssW),c=Oa/Math.max(1,this.cssH);this.quad.material=this.blurMaterial,this.blurMaterial.uniforms.map.value=this.target.texture,this.blurMaterial.uniforms.stepSize.value.set(l,0),a.setRenderTarget(this.blurTargets[0]),a.clear(!0,!1,!1),a.render(this.quadScene,this.quadCamera),this.blurMaterial.uniforms.map.value=this.blurTargets[0].texture,this.blurMaterial.uniforms.stepSize.value.set(0,c),a.setRenderTarget(this.blurTargets[1]),a.clear(!0,!1,!1),a.render(this.quadScene,this.quadCamera),a.setRenderTarget(null),this.quad.material=this.compositeMaterial,this.compositeMaterial.uniforms.map.value=this.target.texture,this.compositeMaterial.uniforms.glowMap.value=this.blurTargets[1].texture,a.render(this.quadScene,this.quadCamera),a.setClearColor(r,s),a.autoClear=n,a.setRenderTarget(i)}remove(t){this.active.delete(t),this.discard(t.slope??t.holder)}discard(t){this.vfxScene.remove(t);const o=new Set,a=new Set;t.traverse(i=>{if(i instanceof j){i.geometry&&o.add(i.geometry);const n=Array.isArray(i.material)?i.material:[i.material];for(const s of n)s&&a.add(s)}});for(const i of o)i.dispose();for(const i of a)this.shaders.release(i)}clear(){for(const t of Array.from(this.active))this.remove(t)}dispose(){this.disposed||(this.disposed=!0,this.clear(),this.target.dispose(),this.blurTargets[0].dispose(),this.blurTargets[1].dispose(),this.blurMaterial.dispose(),this.compositeMaterial.dispose(),this.quad.geometry.dispose())}}const Zs={shape:"box",rangeX:0,minX:0,halfZ:0};function o0(e,t,{x:o,y:a}){for(const{fx:n,hitbox:s}of sn(t).filter(r=>r!==null)){const{vfxId:r,zone:l}=n??{};(r==="priest_spirit_rend"||r==="priest_scripture")&&s&&(e.warmUp({kind:"cast",vfxId:r,x:o,y:a,facing:1,hitbox:s,hits:1,intervalSec:0,color:0}),n!=null&&n.healsWeakest&&e.warmUp({kind:"cast",vfxId:"priest_heal_light",x:o,y:a,facing:1,hitbox:s,hits:1,intervalSec:0,color:0})),!(!l||r!=="mage_rose_cathedral"&&r!=="priest_soul_judgment"&&r!=="priest_holy_ground")&&e.warmUp({kind:"zone",vfxId:r,x:o,y:a,radius:l.radius,radiusZ:l.radius/mo,sec:l.sec})}if(t==="mage"&&e.warmUp({kind:"projectile",vfxId:"mage_seeker_ball",x:o,y:a,groundY:a,vx:1,life:1,facing:1}),t==="healer"){const n={vfxId:"priest_cross_swing",x:o,y:a};e.warmUp({...n,kind:"cast",facing:1,hitbox:ln().hitbox,hits:1,intervalSec:0,color:0}),e.warmUp({...n,kind:"impact"})}if(t==="archer"){const n={vfxId:"archer_shot",x:o,y:a};e.warmUp({...n,kind:"projectile",groundY:a,vx:1,life:1,facing:1}),e.warmUp({...n,kind:"impact"}),e.warmUp({kind:"zone",vfxId:"archer_charm",x:o,y:a,radius:Be.radius,radiusZ:Be.radius/mo,sec:Be.sec});const s={vfxId:"archer_rain",x:o,y:a,radius:It.radius};e.warmUp({...s,kind:"lob",toX:o,toY:a,flightSec:It.drawSec,arcHeight:0}),e.warmUp({...s,kind:"zone",radiusZ:It.radius/mo,sec:It.sec})}t==="knight"&&(e.prepare(),e.warmUp({kind:"impact",vfxId:"knight_stage",x:o,y:a}));const i=t==="archer"?["archer_shot","archer_charm","archer_pierce","archer_slide","archer_leap"]:t==="knight"?["knight_slash","knight_first_light","knight_parry","knight_parry_hit","knight_slide","knight_horizon","knight_sunrise"]:[];for(const n of i)e.warmUp({kind:"cast",vfxId:n,x:o,y:a,facing:1,hitbox:{...Zs,rangeX:180},hits:1,intervalSec:0,color:0})}export{t0 as S,e0 as a,o0 as w};
