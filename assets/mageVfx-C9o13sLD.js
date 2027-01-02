import{a7 as F,a as j,K as Lt,V as Po,P as L,l as Se,bk as Tt,bl as Pt,d as at,D as st,a3 as rt,B as kt,Z as la,M as Ce,Q as zt,E as uo,_ as wn,bv as xn,dE as bs,F as tt,bx as xa,x as ba,C as Ma,bh as Ms,aL as bn,L as no,bz as Fo,bw as Ss,k as Z,dm as Mn,dn as La,g1 as Sn,dp as kn,by as fo,y as So,g2 as ca,g3 as zn,J as We,g4 as _n,g5 as _o,U as de,br as Cn,d2 as ua,i as ks,g6 as Tn,g7 as An,h as zs,g8 as On}from"./index-ul41qUiS.js";const Un={violetDark:3018853,purple:9647082,witch:11032055,pollen:12616956,lavender:14202110,white:16446975,ink:1380383,yellow:16044894,blue:5155038,wood:2759470,woodLight:4992855},U=Un,Va=[U.witch,U.yellow,U.blue],Te=Math.PI*2,St=rt.clamp,bt=t=>1-(1-St(t,0,1))**3,Vt=(t,o,e)=>1-St((t-o)/Math.max(1e-4,e-o),0,1);function Ue(t){let o=(Math.floor(t*9973)^1540483477)>>>0||1;return()=>(o^=o<<13,o>>>=0,o^=o>>>17,o^=o<<5,o>>>=0,o/4294967296)}function Pn(t,o=1){return new Ce({color:t,transparent:!0,opacity:o,depthTest:!1,depthWrite:!1,side:st})}function mt(t,o,e,a=1,s=0){const r=new j(o,Pn(e,a));return r.renderOrder=s,r.frustumCulled=!1,t.add(r),r}function Sa(t){const o=new Tt;return t.forEach(([e,a],s)=>s===0?o.moveTo(e,a):o.lineTo(e,a)),o.closePath(),new Pt(o)}const Io=(t,o)=>Sa([[0,o/2],[t/2,0],[0,-o/2],[-t/2,0]]);function Ba(t,o){const e=new Tt;return e.moveTo(0,0),e.quadraticCurveTo(o,t*.45,0,t),e.quadraticCurveTo(-o,t*.45,0,0),new Pt(e,6)}function Co(t){const o=new Tt;return o.moveTo(0,0),o.bezierCurveTo(t*.25,t*.95,t*1.15,t*1.05,t*.95,t*.2),o.bezierCurveTo(t*1,-.15*t,t*.7,-.85*t,t*.15,-.45*t),o.lineTo(0,0),new Pt(o,8)}const Fn=`
  varying vec2 vUv;
  void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`,fa=`
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;function To(t,o,e=Fn){return new at({transparent:!0,depthTest:!1,depthWrite:!1,side:st,uniforms:{opacity:{value:1},time:{value:0},...o},vertexShader:e,fragmentShader:t})}function pe(t,o,e,a,s,r=0){const n=new j(new L(o,e),To(a,s));return n.renderOrder=r,n.frustumCulled=!1,t.add(n),n}const et=t=>({value:new Se(t)});function _s(t,o,e){const a=t.length,s=new Float32Array(a*2*3),r=new Float32Array(a*2*2),n=[];for(let c=0;c<a;c++){const l=t[Math.max(0,c-1)],p=t[Math.min(a-1,c+1)],h=p.x-l.x,u=p.y-l.y,f=Math.hypot(h,u)||1,d=-u/f,m=h/f,v=c/(a-1),g=(o+(e-o)*v)/2;if(s.set([t[c].x+d*g,t[c].y+m*g,0,t[c].x-d*g,t[c].y-m*g,0],c*6),r.set([v,1,v,0],c*4),c<a-1){const x=c*2;n.push(x,x+1,x+2,x+1,x+3,x+2)}}const i=new kt;return i.setAttribute("position",new la(s,3)),i.setAttribute("uv",new la(r,2)),i.setIndex(n),i}const Do=`
  varying vec2 vUv;
  uniform float opacity, radius;
  uniform vec3 color, core;
  void main(){
    float d = abs(length(vUv) - radius);
    float c = 1. - smoothstep(.02, .045, d);
    float halo = exp(-pow(d / .08, 2.)) * .45;
    gl_FragColor = vec4(mix(color, core, c), max(c, halo) * opacity);
    #include <colorspace_fragment>
  }
`;function Cs(t,o,e,a,s,r){const n=new F;t.add(n);const i=[];for(const l of[1,-1]){const p=mt(n,o,a,1,r);p.scale.x=l;const h=mt(n,e,s,1,r+1);h.scale.x=l,h.position.z=.01,i.push(p,h)}const c=mt(n,Io(2.4,9),U.ink,1,r+2);return c.position.z=.02,i.push(c),{group:n,wings:i,phase:Math.random()*Te}}function Ts(t,o,e,a){const s=.2+.8*Math.abs(Math.cos(o*e+t.phase));for(let r=0;r<4;r++)t.wings[r].scale.x=(r<2?1:-1)*s;for(const r of t.wings)r.material.opacity=a}function In(t){const o=new F;o.position.set(t.x,-t.y,0);const e=Math.sign(t.vx)||1,a=mt(o,new Lt(17,20),U.purple,.38,1),s=mt(o,new Lt(9,16),U.lavender,1,2),r=mt(o,new Lt(4.5,12),U.white,1,3),n=Io(6,9),i=Array.from({length:8},(l,p)=>mt(o,n,[U.lavender,U.pollen,U.white][p%3],1,1)),c=Math.max(.1,t.life);return{root:o,duration:c,update(l,p){o.position.x+=t.vx*p;const h=Vt(l,c-.08,c),u=1+.14*Math.sin(l*34);s.scale.setScalar(u),a.scale.setScalar(u*(1+.1*Math.sin(l*21))),a.material.opacity=.38*h,s.material.opacity=h,r.material.opacity=h,i.forEach((f,d)=>{f.position.set(-e*(14+d*9),Math.sin(l*16+d*1.3)*(3+d*.8),0),f.rotation.z=l*9+d,f.scale.setScalar(1-d*.08),f.material.opacity=(1-d/8)*.9*h*St(l/.04,0,1)})}}}function Dn(t,o){const e=new F;e.position.set(t.x,-(t.y-42),o.is3D?6:0);const a=pe(e,60,60,Do,{radius:{value:.2},color:et(U.pollen),core:et(U.white)},1),s=mt(e,new Lt(10,14),U.white,1,3),r=Io(5,7),n=Ue(t.x+t.y),i=Array.from({length:10},(l,p)=>{const h=p/10*Te+n()*.5,u=70+n()*70;return{m:mt(e,r,[U.lavender,U.pollen,U.white][p%3],1,2),vx:Math.cos(h)*u,vy:Math.sin(h)*u,vz:o.is3D?(n()*2-1)*70:0}}),c=.42;return{root:e,duration:c,update(l){const p=l/c;a.material.uniforms.radius.value=.2+.7*bt(p),a.material.uniforms.opacity.value=(1-p)**1.3,s.scale.setScalar(1+p*1.5),s.material.opacity=Vt(l,0,.12);const h=1-Math.exp(-l*7);for(const u of i)u.m.position.set(u.vx*h/7,u.vy*h/7-l*l*40,u.vz*h/7),u.m.rotation.z=l*12,u.m.material.opacity=1-p}}}const Wa=`
  varying vec2 vUv;
  uniform float opacity, head, tail;
  uniform vec3 cCore, cEdge, cInk;
  void main(){
    float u = vUv.x;
    float v = abs(vUv.y * 2. - 1.);
    float on = smoothstep(tail - .02, tail + .1, u) * (1. - smoothstep(head - .08, head, u));
    float core = 1. - smoothstep(0., .5, v);
    vec3 c = mix(cEdge, cCore, core);
    c = mix(c, cInk, smoothstep(.72, .92, v));
    float a = on * (1. - smoothstep(.92, 1., v)) * (.5 + .5 * core) * opacity;
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }
`;function ka(t){const o=t.shape==="ellipse"?(t.offsetX??0)-t.rangeX:t.minX??-24,e=t.shape==="ellipse"?(t.offsetX??0)+t.rangeX:t.rangeX;return{minX:o,maxX:e,halfZ:t.halfZ==="ignore"?80:t.halfZ}}function Rn(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0),e.scale.x=t.facing;const{maxX:a,halfZ:s}=ka(t.hitbox),r=Math.max(1,t.hits),n=(r-1)*t.intervalSec,i=n+.75,c=(v,g,x)=>{const y=[];for(let w=0;w<=24;w++){const b=w/24;y.push(new Po(-10+b*(a+20),v+Math.sin(b*Math.PI)*x-b*20))}return _s(y,g*.4,g)},l=[{m:new j(c(46,40,70),To(Wa,{head:{value:0},tail:{value:0},cCore:et(U.white),cEdge:et(U.witch),cInk:et(U.ink)},fa)),delay:0},{m:new j(c(28,20,40),To(Wa,{head:{value:0},tail:{value:0},cCore:et(U.lavender),cEdge:et(U.ink),cInk:et(U.ink)},fa)),delay:.06}];l.forEach((v,g)=>{v.m.renderOrder=2+g,v.m.frustumCulled=!1,o.is3D&&(v.m.rotation.x=-Math.PI*.25,v.m.position.z=g===0?18:-18),e.add(v.m)});const p=Array.from({length:r},(v,g)=>{const x=pe(e,120,o.is3D?120:80,Do,{radius:{value:.2},color:et(U.witch),core:et(U.white)},4),y=a*(.45+.4*(g/Math.max(1,r-1)));return o.is3D?(x.rotation.x=-Math.PI/2,x.position.set(y,3,0)):x.position.set(y,50,0),{m:x,at:g*t.intervalSec}}),h=Co(16),u=Co(9),f=[[U.witch,U.white],[U.ink,U.lavender],[U.white,U.pollen],[U.purple,U.lavender]],d=Ue(t.x*.37+t.y),m=Array.from({length:14},(v,g)=>{const[x,y]=f[g%f.length],w=Cs(e,h,u,x,y,5),b=.75+d()*.55;return w.group.scale.setScalar(b),{b:w,delay:g%r*t.intervalSec+d()*.06,z:(d()*2-1)*s*.85,h:34+d()*56,endX:a*(.55+.45*d()),wob:d()*Te}});return{root:e,duration:i,update(v){const g=Vt(v,i-.25,i);for(const x of p){const y=v-x.at;x.m.visible=y>=0,x.m.material.uniforms.radius.value=.2+.7*bt(Math.max(0,y)/.25),x.m.material.uniforms.opacity.value=y<0?0:(1-St(y/.25,0,1))*g}for(const x of l){const y=St((v-x.delay)/(n+.3),0,1),w=x.m.material.uniforms;w.head.value=bt(y)*1.15,w.tail.value=St(bt(St((v-x.delay-.16)/(n+.32),0,1))*1.15,0,1.2),w.opacity.value=g}for(const x of m){const y=v-x.delay;if(y<0){x.b.group.visible=!1;continue}x.b.group.visible=!0;const w=bt(y/.34),b=6+(x.endX-6)*w+Math.max(0,y-.34)*60,S=Math.sin(y*9+x.wob)*9;o.is3D?x.b.group.position.set(b,x.h+S,x.z*1.35):x.b.group.position.set(b,-x.z+x.h+S,0),x.b.group.rotation.z=-.25+Math.sin(y*7+x.wob)*.2,Ts(x.b,y,34,St(y/.05,0,1)*Vt(y,.42,.62)*g)}}}}function En(t,o){const e=new F;e.position.set(t.x,-(t.y-56),0);const a=t.stacks>=3||t.resonance,s=1+.18*(t.stacks-1)+(a?.15:0),r=a?1.05:.85,n=mt(e,new Lt(16*s,20),U.white,1,6),i=pe(e,150*s,150*s,Do,{radius:{value:.1},color:et(t.resonance?U.yellow:U.witch),core:et(U.white)},1);o.is3D&&(i.rotation.x=-Math.PI/2,i.position.set(0,-54,0),n.position.z=6);const c=a?3:2,l=[];for(let f=0;f<c;f++){const d=new F;o.is3D&&(d.position.z=6),e.add(d);const m=6+f*2,v=Ba((26-f*6)*s,(10-f*2)*s),g=[];for(let x=0;x<m;x++){const y=t.resonance?Va[(x+f)%3]:[U.witch,U.lavender,U.white][f],w=mt(d,v,y,1,2+f);w.rotation.z=x/m*Te+f*.4,g.push(w)}l.push({group:d,petals:g,reach:(8+f*4)*s,spin:(f%2?-1:1)*(1.4+f*.5)})}const p=Ue(t.x+t.stacks),h=Ba(9,4),u=Array.from({length:8+t.stacks*4},(f,d)=>({m:mt(e,h,t.resonance?Va[d%3]:[U.lavender,U.white,U.pollen][d%3],1,5),x:(p()*2-1)*34*s,y:(p()*2-1)*14,z:o.is3D?(p()*2-1)*28:0,v:60+p()*80,w:p()*Te,d:p()*.18}));return{root:e,duration:r,update(f){const d=f/r,m=Vt(f,r*.55,r);n.material.opacity=Vt(f,.02,.16),n.scale.setScalar(1+f*4),i.material.uniforms.radius.value=.1+.8*bt(d*1.4),i.material.uniforms.opacity.value=(1-St(d*1.3,0,1))**1.2;const v=bt(f/.3);for(const g of l){g.group.rotation.z=f*g.spin,g.group.scale.setScalar(.3+.7*v+d*.25);for(const x of g.petals){const y=x.rotation.z+Math.PI/2;x.position.set(Math.cos(y)*g.reach*v,Math.sin(y)*g.reach*v,0),x.material.opacity=m*(a?1:.9)}}for(const g of u){const x=Math.max(0,f-g.d);g.m.position.set(g.x+Math.sin(x*5+g.w)*8,g.y+x*g.v,g.z),g.m.rotation.z=g.w+x*4,g.m.material.opacity=St(x/.06,0,1)*Vt(x,r*.45,r*.9)}}}}const $n=`
  varying vec2 vUv;
  uniform float opacity, reveal, time, flash;
  uniform vec3 cInk, cA, cB, cC, cCore;
  const float TAU = 6.2831853;
  vec3 glass(float i){ float m = mod(i, 3.); return m < .5 ? cA : (m < 1.5 ? cB : cC); }
  void main(){
    float r = length(vUv);
    if (r > 1.) discard;
    float ang = atan(vUv.y, vUv.x) + time * .12;
    float seg = 12.;
    float s = ang / TAU * seg;
    float cell = floor(s);
    float fs = fract(s);
    float lead = 0.;
    // radial leading between cells (thicker toward the rim)
    float arcD = min(fs, 1. - fs) * r * TAU / seg;
    lead = max(lead, 1. - smoothstep(.012, .024, arcD));
    // ring leading
    lead = max(lead, 1. - smoothstep(.01, .022, abs(r - .3)));
    lead = max(lead, 1. - smoothstep(.01, .022, abs(r - .64)));
    // outer frame
    float frame = smoothstep(.88, .9, r);
    // foils in the outer ring
    float ca = (cell + .5) / seg * TAU;
    vec2 fc = vec2(cos(ca - time * .12), sin(ca - time * .12)) * .77;
    float fd = length(vUv - fc);
    float foil = 1. - smoothstep(.095, .105, fd);
    lead = max(lead, (1. - smoothstep(.008, .02, abs(fd - .1))) * step(.64, r));
    // rose petals in the middle ring
    float rose = .47 + .15 * abs(cos((ang) * 6.));
    float petal = step(.3, r) * step(r, .64) * (1. - smoothstep(rose - .01, rose + .01, r));
    vec3 c;
    float ring = r < .3 ? 0. : (r < .64 ? 1. : 2.);
    c = glass(cell + ring);
    if (ring > 1.5) c = mix(c * .55, glass(cell + 1.), foil);
    if (ring > .5 && ring < 1.5) c = mix(c * .6, glass(cell + 2.), petal);
    if (ring < .5) c = mix(cCore, cA, smoothstep(.0, .3, r));
    float twinkle = .82 + .18 * sin(time * 7. + cell * 1.7);
    c *= twinkle;
    c = mix(c, cCore, flash * (1. - r) * .6);
    float shown = 1. - smoothstep(reveal - .06, reveal, r);
    float glassA = .5 + flash * .25;
    vec3 outC = mix(c, cInk, max(lead, frame));
    float a = mix(glassA, .92, max(lead, frame)) * shown * opacity;
    gl_FragColor = vec4(outC, a);
    #include <colorspace_fragment>
  }
`,Gn=`
  varying vec2 vUv;
  uniform float opacity, time;
  uniform vec3 color, core;
  void main(){
    if (vUv.y < 0.) discard;                // the plane is centred on the ground: nothing below it
    float x = abs(vUv.x);
    float y = vUv.y;                        // 0 = ground, 1 = top
    float body = exp(-pow(x * 1.7, 2.));
    float c = 1. - smoothstep(.1, .22, x);
    float streak = .82 + .18 * sin(y * 38. - time * 34.);
    float vfade = smoothstep(0., .04, y) * (1. - smoothstep(.62, 1., y));
    vec3 tint = mix(color, core, c);
    gl_FragColor = vec4(tint, max(body * .75, c) * streak * vfade * opacity);
    #include <colorspace_fragment>
  }
`;function Ln(t,o){const e=new F;e.position.set(t.x,0,0),e.scale.x=t.facing;const{minX:a,maxX:s}=ka(t.hitbox),r=t.hitbox.shape==="ellipse",n=Math.max(1,t.hits),i=(o.laneTop+o.laneBottom)/2,c=s-a,l=r?c/1.35:Math.max(60,o.laneBottom-o.laneTop),p=r?0:1,h=(a+s)/2,u=(n-1)*t.intervalSec+1.25,f=pe(e,c+70*p,l+60*p,$n,{reveal:{value:0},flash:{value:0},cInk:et(U.ink),cA:et(U.witch),cB:et(U.yellow),cC:et(U.blue),cCore:et(U.white)},1);o.is3D?(f.rotation.x=-Math.PI/2,f.scale.y=1.35,f.position.set(h,2,0)):f.position.set(h,-i,0);const d=o.viewTop-40,m=o.is3D?560:Math.max(200,i-d)*2,v=Ue(t.x*.61+t.y),g=5,x=Array.from({length:g},(b,S)=>{const z=[U.witch,U.yellow,U.blue,U.witch,U.yellow][S],T=30+v()*14,A=pe(e,T,m,Gn,{color:et(z),core:et(U.white)},3),M=a+26+(c-52)*(S+.5)/g+(v()-.5)*20,_=pe(e,T*2.4,o.is3D?T*2.4:T*.8,Do,{radius:{value:.3},color:et(z),core:et(U.white)},2);if(o.is3D){const k=(v()-.5)*l*.65*1.35;A.position.set(M,0,k),_.rotation.x=-Math.PI/2,_.position.set(M,2,k)}else{const k=-(i+(v()-.5)*l*.5);A.position.set(M,k,0),_.position.set(M,k,0)}return{m:A,foot:_,wave:S%n,w:T}}),y=Sa([[0,6],[3.5,-3],[-3,-4]]),w=Array.from({length:34},(b,S)=>({m:mt(e,y,[U.witch,U.yellow,U.blue,U.white][S%4],1,4),x:r?h+(v()-.5)*c*.75:a+v()*c,y0:o.is3D?260+v()*140:-(d+40+v()*(i-d)*.5),ground:o.is3D?2:-(i+(v()-.5)*l*.8),z:o.is3D?(v()-.5)*l*(r?.6:.8)*1.35:0,vx:(v()-.5)*40,spin:(v()-.5)*16,delay:S%n*t.intervalSec+.04+v()*.2}));return{root:e,duration:u,update(b){const S=Vt(b,u-.35,u);let z=0;for(let A=0;A<n;A++){const M=b-A*t.intervalSec;M>=0&&(z=Math.max(z,Math.exp(-M*9)))}const T=f.material.uniforms;T.reveal.value=bt(b/.32)*1.06,T.flash.value=z,T.time.value=b,T.opacity.value=S;for(const A of x){const M=b-A.wave*t.intervalSec,_=M<0?0:St(M/.05,0,1)*(.35+.65*Math.exp(-M*3.2));A.m.material.uniforms.opacity.value=_*S,A.m.material.uniforms.time.value=b,A.m.scale.x=.6+.4*bt(M/.12),A.foot.material.uniforms.radius.value=.3+.6*bt(Math.max(0,M)/.4),A.foot.material.uniforms.opacity.value=M<0?0:(1-St(M/.5,0,1))*S}for(const A of w){const M=b-A.delay;if(M<0){A.m.visible=!1;continue}A.m.visible=!0;const _=A.y0-260*M-420*M*M,k=_<=A.ground;A.m.position.set(A.x+A.vx*M,Math.max(_,A.ground),A.z),A.m.rotation.z=A.spin*M,A.m.material.opacity=(k?0:1)*S}}}}const Vn=`
  varying vec2 vUv;
  uniform float opacity, time;
  uniform vec3 color, core;
  void main(){
    float r = length(vUv);
    if (r > 1.) discard;
    float ang = atan(vUv.y, vUv.x);
    float rr = .78 + .05 * sin(ang * 7. + time * 3.1) + .03 * sin(ang * 13. - time * 4.4);
    float d = abs(r - rr);
    float ring = (1. - smoothstep(.01, .03, d)) * .8 + exp(-pow(d / .09, 2.)) * .35;
    float fill = (1. - smoothstep(.2, 1., r)) * .1;
    gl_FragColor = vec4(mix(color, core, ring * .35), (ring + fill) * opacity);
    #include <colorspace_fragment>
  }
`;function Bn(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=1.4,s=o.is3D?t.radius*2:t.radius*2*(1/1.35),r=pe(e,t.radius*2,s,Vn,{color:et(U.lavender),core:et(U.white)},0);o.is3D&&(r.rotation.x=-Math.PI/2,r.position.y=2);const n=Co(14),i=Co(8),c=Ue(t.x+t.y*.3),l=Math.sign(t.toX-t.x)||1,p=Array.from({length:10},(h,u)=>{const f=Cs(e,n,i,u%2?U.white:U.lavender,u%2?U.pollen:U.white,3),d=Math.PI/2+(c()*2-1)*1.3,m=90+c()*130;return f.group.scale.setScalar(.7+c()*.5),{b:f,vx:Math.cos(d)*m+l*30,vy:Math.sin(d)*m,vz:o.is3D?(c()*2-1)*90:0,h:30+c()*30}});return{root:e,duration:a,update(h){const u=r.material.uniforms;u.time.value=h,u.opacity.value=bt(h/.2)*Vt(h,.85,a),r.scale.setScalar(.6+.4*bt(h/.3));const f=(1-Math.exp(-h*2.6))/2.6;for(const d of p)d.b.group.position.set(d.vx*f,d.h+d.vy*f,d.vz*f),d.b.group.rotation.z=Math.sin(h*6+d.b.phase)*.3,Ts(d.b,h,30,Vt(h,.6,1.05))}}}const Wn=`
  varying vec2 vUv;
  uniform float opacity, grow;
  uniform vec3 cWood, cLight, cGlow;
  void main(){
    if (vUv.x > grow) discard;
    float v = abs(vUv.y * 2. - 1.);
    float bark = .5 + .5 * sin(vUv.x * 46. + vUv.y * 5.);
    vec3 c = mix(cWood, cLight, bark * .45 * (1. - v));
    float rim = smoothstep(.7, .95, v);
    c = mix(c, cGlow, rim * .35);
    float tip = smoothstep(grow - .08, grow, vUv.x);
    c = mix(c, cGlow, tip * .6);
    gl_FragColor = vec4(c, opacity * (1. - smoothstep(.95, 1., v) * .5));
    #include <colorspace_fragment>
  }
`;function Nn(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0),e.scale.x=t.facing;const{maxX:a,halfZ:s}=ka(t.hitbox),r=t.hitbox.shape==="ellipse",n=Math.max(1,t.hits),i=1.15+(n-1)*t.intervalSec,c=Ue(t.x*.13+t.y),l=9,p=Sa([[0,0],[10,3],[0,6]]),h=new Lt(7.5,12),u=new Lt(3.2,8),f=new Lt(1,16),d=Array.from({length:l},(m,v)=>{const g=v%n,x=.85*Math.sqrt((v+.5)/l),y=v*2.4+t.x,w=r?Math.cos(y)*x*a:26+(a-40)*(v+c()*.6)/l,b=r?Math.sin(y)*x*s:(c()*2-1)*s*.8,S=58+c()*58,z=c()*Te,T=(c()-.3)*24,A=[];for(let N=0;N<=12;N++){const q=N/12;A.push(new Po(Math.sin(q*3.2+z)*9*q+T*q*q,q*S))}const M=new F;o.is3D?M.position.set(w,0,b*1.35):M.position.set(w,-b,-b*.001),e.add(M);const _=mt(M,f,U.violetDark,.55,1);o.is3D?(_.rotation.x=-Math.PI/2,_.position.y=2,_.scale.set(18,18,1)):_.scale.set(18,6,1);const k=new j(_s(A,16,2.5),To(Wn,{grow:{value:0},cWood:et(U.wood),cLight:et(U.woodLight),cGlow:et(U.witch)},fa));k.renderOrder=3,k.frustumCulled=!1,M.add(k);const R=[.3,.5,.7].map((N,q)=>{const E=A[Math.round(N*12)],K=mt(M,p,U.ink,1,4);return K.position.set(E.x,E.y,0),K.scale.x=q%2?-1:1,K.rotation.z=(q%2?-1:1)*.5,{th:K,u:N}}),C=A[A.length-1],I=mt(M,h,U.witch,1,5);I.position.set(C.x,C.y,0);const D=mt(M,u,U.white,1,6);D.position.set(C.x,C.y,0);const H=A[7],X=mt(M,h,U.pollen,1,5);return X.position.set(H.x+4,H.y,0),X.scale.setScalar(.6),{delay:g*t.intervalSec+v/l*.14,stem:k,thorns:R,bud:I,budCore:D,bud2:X,crack:_}});return{root:e,duration:i,update(m){const v=Vt(m,i-.3,i);for(const g of d){const x=m-g.delay,y=x<0?0:bt(x/.16)*(1-St((m-(i-.4))/.3,0,1)*.6);g.stem.material.uniforms.grow.value=y,g.stem.material.uniforms.opacity.value=v,g.crack.material.opacity=(x<0?0:.55)*v;for(const{th:S,u:z}of g.thorns)S.visible=y>=z,S.material.opacity=v;const w=St((x-.12)/.1,0,1),b=.85+.15*Math.sin(m*18);g.bud.scale.setScalar(w*b*(1+.2*Math.exp(-Math.max(0,x-.12)*10))),g.budCore.scale.setScalar(w),g.bud2.scale.setScalar(.6*St((x-.09)/.1,0,1));for(const S of[g.bud,g.budCore,g.bud2])S.material.opacity=v}}}}const Hn=`
  varying vec2 vUv;
  uniform float opacity, time, pulse;
  uniform vec3 cDark, cPurple, cLav, cWhite;
  void main(){
    float r = length(vUv);
    if (r > 1.) discard;
    float ang = atan(vUv.y, vUv.x);
    float edge = 1. - smoothstep(.9, 1., r);
    vec3 base = mix(cDark, cPurple, smoothstep(.1, .95, r));
    float fill = .28 * edge;
    float ring = 0.;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float rr = .45 + fi * .2
        + .032 * sin(ang * 7. + time * (2.6 + fi * .4) + fi * 1.7)
        + .02 * sin(ang * 13. - time * (3.9 + fi * .3) + fi * 2.3)
        + .01 * sin(ang * 19. + time * 5.3 + fi);
      float d = abs(r - rr);
      ring = max(ring, (1. - smoothstep(.006, .022, d)) + exp(-pow(d / .045, 2.)) * .3);
    }
    float petal = (1. - smoothstep(.0, .06, r - (.32 + .14 * cos(ang * 6. + time * .5)))) * .22;
    float pd = abs(r - pulse);
    float pring = exp(-pow(pd / .05, 2.)) * (1. - pulse);
    vec3 c = mix(base, cLav, clamp(ring, 0., 1.));
    c = mix(c, cLav, petal);
    c = mix(c, cWhite, pring * .7);
    float a = (fill + petal + ring * .75 + pring * .7) * opacity * edge;
    gl_FragColor = vec4(c, clamp(a, 0., 1.));
    #include <colorspace_fragment>
  }
`;function qn(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=Math.max(.3,t.sec),s=t.tickSec&&t.tickSec>0?t.tickSec:.8,r=pe(e,t.radius*2,o.is3D?t.radiusZ*2*1.35:t.radiusZ*2,Hn,{pulse:{value:0},cDark:et(U.violetDark),cPurple:et(U.purple),cLav:et(U.lavender),cWhite:et(U.white)},0);o.is3D&&(r.rotation.x=-Math.PI/2,r.position.y=2);const n=Ue(t.x+t.y*.7),i=Io(4,6),c=Array.from({length:20},(l,p)=>{const h=n()*Te,u=Math.sqrt(n())*.85;return{m:mt(e,i,[U.lavender,U.white,U.pollen][p%3],1,2),x:Math.cos(h)*u*t.radius,y:Math.sin(h)*u*t.radiusZ,off:n(),rise:50+n()*40}});return{root:e,duration:a,update(l){const p=bt(l/.25)*Vt(l,a-.4,a),h=r.material.uniforms;h.time.value=l,h.opacity.value=p,h.pulse.value=bt(l%s/s)*1,r.scale.setScalar(.85+.15*bt(l/.3));for(const u of c){const f=(l*.55+u.off)%1;o.is3D?u.m.position.set(u.x+Math.sin(f*6+u.off*9)*4,f*u.rise,u.y*1.35):u.m.position.set(u.x+Math.sin(f*6+u.off*9)*4,u.y+f*u.rise,0),u.m.rotation.z=f*6,u.m.material.opacity=Math.sin(f*Math.PI)*.9*p}}}}function dl(t,o){switch(t.kind){case"projectile":return t.vfxId==="witch_pollen"?In(t):null;case"impact":return t.vfxId==="witch_pollen"?Dn(t,o):null;case"bloom":return En(t,o);case"cast":return t.vfxId==="witch_butterfly"?Rn(t,o):t.vfxId==="witch_stained_glass"?Ln(t,o):t.vfxId==="witch_vines"?Nn(t,o):null;case"scatter":return t.vfxId==="witch_scatter"?Bn(t,o):null;case"zone":return t.vfxId==="witch_pool"?qn(t,o):null;default:return null}}const Zn={crimson:14753096,rose:16007006,coral:16478597,pink:16361684,blush:16574451,gold:15976843,white:16775418},O=Zn,vt=Math.PI*2,Xt=1.35,lt=rt.clamp,ct=t=>1-(1-lt(t,0,1))**3,As=t=>{const o=lt(t,0,1);return o<.5?4*o*o*o:1-(-2*o+2)**3/2},Gt=(t,o,e)=>1-lt((t-o)/Math.max(1e-4,e-o),0,1);function Os(t){let o=(Math.floor(t*7919)^2654435769)>>>0||1;return()=>(o^=o<<13,o>>>=0,o^=o>>>17,o^=o<<5,o>>>=0,o/4294967296)}function jn(t,o=1){return new Ce({color:t,transparent:!0,opacity:o,depthTest:!1,depthWrite:!1,side:st})}function nt(t,o,e,a=1,s=0){const r=new j(o,jn(e,a));return r.renderOrder=s,r.frustumCulled=!1,t.add(r),r}function Y(t,o){t.material.opacity=lt(o,0,1)}function ve(t,o=!1){const e=new Tt,a=t;return o?(e.moveTo(a*.65,0),e.bezierCurveTo(a*.1,a*.62,-a*.55,a*.55,-a*.3,0),e.bezierCurveTo(-a*.55,-a*.55,a*.1,-a*.62,a*.65,0)):(e.moveTo(0,-a*.55),e.bezierCurveTo(a*.62,-a*.05,a*.55,a*.55,0,a*.25),e.bezierCurveTo(-a*.55,a*.55,-a*.62,-a*.05,0,-a*.55)),new Pt(e,8)}function Xn(t){const o=new Tt,e=t,a=t*.24;return o.moveTo(0,e),o.quadraticCurveTo(a*.6,a*.6,e*.92,0),o.quadraticCurveTo(a*.6,-a*.6,0,-e),o.quadraticCurveTo(-a*.6,-a*.6,-e*.92,0),o.quadraticCurveTo(-a*.6,a*.6,0,e),new Pt(o,4)}function da(t,o){const e=new Tt;return e.moveTo(0,0),e.quadraticCurveTo(o,t*.45,0,t),e.quadraticCurveTo(-o*.65,t*.5,0,0),new Pt(e,6)}const ge=(t,o)=>o*Math.sin(lt(t,0,1)*Math.PI)**.55;function Mt(t,o,e,a=.92,s=3){const r=o+1,n=new Float32Array(r*2*3),i=[];for(let u=0;u<o;u++){const f=u*2,d=f+1,m=f+2,v=f+3;i.push(f,d,m,d,v,m)}const c=new kt,l=new la(n,3);l.setUsage(wn),c.setAttribute("position",l),c.setIndex(i);const p=nt(t,c,e,a,s);return{mesh:p,setCurve:(u,f,d)=>{for(let m=0;m<r;m++){const v=m/o,[g,x,y]=u(v),w=f(v);let b=0,S=1,z=0;if(d){[b,S,z]=d(v);const A=Math.hypot(b,S,z)||1;b/=A,S/=A,z/=A}const T=m*6;n[T]=g-b*w,n[T+1]=x-S*w,n[T+2]=y-z*w,n[T+3]=g+b*w,n[T+4]=x+S*w,n[T+5]=y+z*w}l.needsUpdate=!0},setOpacity:u=>Y(p,u)}}function he(t,o,e,a,s,r,n=-2){const i=nt(t,new zt(o,e,36),a,s,n);return r?(i.rotation.x=-Math.PI/2,i.position.y=2):i.scale.y=1/Xt,i}function Us(t,o,e,a,s,r=-3){const n=nt(t,new Lt(o,32),e,a,r);return s?(n.rotation.x=-Math.PI/2,n.position.y=1.5):n.scale.y=1/Xt,n}function Pe(t,o,e,a,s){const r=Os(e),n=[];for(let i=0;i<o;i++){const c=s(i,r),l=!c.isHeart,p=c.size??(l?8+r()*5:9+r()*5),h=c.color??(l?i%2===0?O.white:O.gold:i%2===0?O.rose:O.pink),u=nt(t,l?Xn(p):ve(p),h,.95,5);u.position.set(c.x,c.y,a?c.z:0),n.push({m:u,x0:c.x,y0:c.y,z0:a?c.z:0,vx:c.vx??0,vy:c.vy??24+r()*28,vz:a?c.vz??0:0,phase:r()*vt,freq:6+r()*6,baseScale:.9+r()*.35,isSparkle:l})}return n}function Fe(t,o,e,a){for(const s of t){s.m.position.set(s.x0+s.vx*e+Math.sin(o*2.5+s.phase)*5,s.y0+s.vy*e,s.z0+s.vz*e);const r=s.isSparkle?.45+.85*Math.abs(Math.sin(o*s.freq+s.phase)):.78+.28*Math.sin(o*5+s.phase);s.m.scale.setScalar(s.baseScale*r),s.isSparkle||(s.m.rotation.z=Math.sin(o*3.2+s.phase)*.25),Y(s.m,(s.isSparkle?.98:.92)*a)}}function Kn(t,o){const e=new F;e.position.set(t.x,-t.y,0),e.scale.x=t.facing;const a=!!o.is3D,s=t.vfxId==="cupid_red_knot",r=s?58:38,n=new F;e.add(n);const i=nt(n,new L(r,s?6.5:4.5),s?O.crimson:O.gold,.96,2);i.position.x=-r*.45;const c=nt(n,new L(r+18,s?18:11),s?O.rose:O.pink,.48,1);c.position.x=-r*.5;const l=nt(n,ve(s?22:15,!0),s?O.crimson:O.rose,1,3);l.position.x=7;const p=nt(n,ve(s?12:8,!0),O.white,.95,4);p.position.x=8;const h=nt(n,da(15,5.5),O.blush,.92,2);h.position.set(-r+10,2,0),h.rotation.z=Math.PI*.62;const u=nt(n,da(15,5.5),O.pink,.92,2);u.position.set(-r+10,-2,0),u.rotation.z=Math.PI*.38;const f=s?165:82,d=Mt(e,s?30:18,s?O.crimson:O.pink,.9,2),m=Mt(e,s?24:14,s?O.gold:O.blush,.85,3),v=Pe(e,s?10:6,t.x+t.y,a,(b,S)=>({x:-b*(s?16:12),y:(S()-.5)*(s?28:18),z:(S()-.5)*(s?24:12),vy:14+S()*20,size:b%3===0?10:7.5,isHeart:b%3===0,color:b%3===0?O.rose:b%2===0?O.white:O.gold})),g=Math.abs(t.vx),x=t.x,y=Math.max(.14,t.life),w=y+.34;return{root:e,duration:w,update(b){const z=Math.min(y,b)*g;n.position.x=z;const T=Gt(b,y-.04,y+.14);Y(i,.96*T),Y(c,.48*T),Y(l,T),Y(p,.95*T),Y(h,.92*T),Y(u,.92*T);const A=Gt(b,y-.02,w),M=s?13:7;d.setCurve(_=>{const k=_*f,R=z-10-k,C=b*11-_*5.2;return[R,Math.sin(C)*M*(.25+_*.85),a?Math.cos(C)*M*.9*(.2+_*.9):0]},_=>ge(_,s?7.5:4.2)*(.35+(1-_)*.65),_=>{const k=b*11-_*5.2;return[0,Math.cos(k),a?-Math.sin(k):0]}),d.setOpacity(.9*A),m.setCurve(_=>{const k=_*f*.82,R=z-6-k,C=b*13-_*6+Math.PI*.85;return[R,Math.sin(C)*(M*.8)*(.2+_*.9),a?Math.cos(C)*(M*.75)*(.2+_*.9):0]},_=>ge(_,s?3.8:2.5),()=>[0,1,0]),m.setOpacity(.84*A),e.position.x=x;for(let _=0;_<v.length;_++){const k=v[_],R=_/Math.max(1,v.length),C=Math.max(0,z-R*f*.85);k.x0=C}Fe(v,b,lt(b/w,0,1),A)}}}function Yn(t,o){const e=new F;e.position.set(t.x,o.is3D?44:-t.y+44,0);const a=!!o.is3D,s=t.vfxId==="cupid_red_knot",r=nt(e,new zt(10,s?18:13,24),s?O.crimson:O.pink,.95,2),n=nt(e,ve(s?26:19),s?O.rose:O.coral,.95,4),i=nt(e,ve(s?14:10),O.white,.92,5),c=[0,1].map(h=>Mt(e,16,h===0?s?O.crimson:O.rose:O.gold,.9,3)),l=Pe(e,s?12:8,t.x*1.3+t.y*2.1,a,(h,u)=>{const f=h/(s?12:8)*vt+u()*.35,d=s?65+u()*45:48+u()*35;return{x:Math.cos(f)*10,y:Math.sin(f)*10,z:Math.sin(f*2)*14,vx:Math.cos(f)*d,vy:Math.sin(f)*d+22,vz:Math.cos(f*1.5)*45,size:h%3===0?11:8,isHeart:h%3===0,color:h%3===0?s?O.crimson:O.pink:h%2===0?O.white:O.gold}}),p=.62;return{root:e,duration:p,update(h){const u=lt(h/p,0,1),f=Gt(h,.2,p);r.scale.setScalar(.5+ct(u)*(s?2.6:1.9)),Y(r,f*.92),n.scale.setScalar(.65+ct(u)*1.25),i.scale.setScalar(.55+ct(u)*.95),Y(n,f),Y(i,Gt(h,.14,.48)),c.forEach((d,m)=>{const v=m===0?1:-1;d.setCurve(g=>{const x=g*Math.PI*1.35+u*3.8+(m===1?Math.PI:0),y=(14+ct(u)*(s?48:34))*(.4+g*.65);return[Math.cos(x)*y,Math.sin(x)*y*.85+v*g*10,a?Math.sin(x*1.2)*y*.85:0]},g=>ge(g,s?5.5:4),()=>[0,1,0]),d.setOpacity(.9*f)}),Fe(l,h,ct(u),f)}}}function Jn(t,o){const e=new F;e.position.set(t.x,-t.y,0),e.scale.x=t.facing;const a=!!o.is3D,s=t.hitbox.rangeX,r=t.hitbox.halfZ==="ignore"?95:t.hitbox.halfZ,n=a?r*Xt:r,i=Math.max(.12,t.intervalSec),c=48,l=he(e,44,58,O.gold,.92,a,-1),p=he(e,26,33,O.pink,.85,a,-1),h=nt(e,new L(s,n*1.65),O.crimson,.14,-3);h.position.x=s/2,a&&(h.rotation.x=-Math.PI/2,h.position.y=2);let u=null;if(a){const z=new uo(36,52,s,24,1,!0);z.rotateZ(-Math.PI/2),u=nt(e,z,O.pink,.08,0),u.position.set(s/2,c,0)}const f=nt(e,new L(s+40,10),O.white,.96,4);f.position.set(s/2,c,0);const d=nt(e,new L(s+40,30),O.rose,.42,2);d.position.set(s/2,c,0);const m=Mt(e,44,O.crimson,.94,3),v=Mt(e,44,O.gold,.92,3),g=Mt(e,38,O.pink,.88,3),x=nt(e,ve(50,!0),O.rose,.96,4);x.position.set(48,c,0);const y=nt(e,ve(28,!0),O.blush,.95,5);y.position.set(48,c,0);const w=[.35,.65,.9].map(z=>{const T=he(e,20,30,z>.6?O.gold:O.rose,.88,a,-1);return T.position.x=s*z,T}),b=Pe(e,18,t.x+17,a,(z,T)=>({x:24+z/18*(s-36)+(T()-.5)*20,y:c+(T()-.5)*58,z:(T()-.5)*n*.95,vy:18+T()*34,size:z%3===0?12+T()*5:9+T()*5,isHeart:z%3===0,color:z%3===0?z%6===0?O.crimson:O.pink:z%2===0?O.white:O.gold})),S=1.25;return{root:e,duration:S,update(z){const T=ct(lt(z/.24,0,1)),A=As(lt((z-i*1.4)/.55,0,1)),M=Gt(z,.62,S);l.scale.setScalar(.55+ct(lt(z/.55,0,1))*1.85),p.scale.setScalar(.45+ct(lt(z/.45,0,1))*1.45),Y(l,.9*M),Y(p,.82*M),Y(h,.15*M),u&&(u.scale.set(T,1+A*.35,1+A*.35),Y(u,.085*M)),f.scale.set(T,.75+(1-A)*.6,1),d.scale.set(T,.65+A*1.1,1),Y(f,.96*Gt(z,.42,1.05)),Y(d,.46*M);const _=(C,I,D,H,X,N)=>{C.setCurve(q=>{const E=16+q*(s-10)*T,K=(H+q*18)*(1+A*.65),yt=q*vt*I+D-z*5.2;return[E,c+Math.sin(yt)*K,a?Math.cos(yt)*K*Xt*.85:0]},q=>ge(q,X)*(1-A*.25),q=>{const E=q*vt*I+D-z*5.2;return[0,Math.cos(E),a?-Math.sin(E):0]}),C.setOpacity(N*M)};_(m,2.3,0,30,8.5,.95),_(v,2.3,Math.PI,32,6.2,.92),_(g,1.8,Math.PI*.5,42,5.4,.82);const k=42+ct(lt(z/.38,0,1))*(s-76);x.position.x=k,y.position.x=k;const R=.72+ct(A)*.85;x.scale.setScalar(R),y.scale.setScalar(R),Y(x,.96*Gt(z,.52,1.12)),Y(y,.95*Gt(z,.44,.96)),w.forEach((C,I)=>{const D=lt((z-i*(.6+I*.4))/.48,0,1);C.scale.setScalar(.35+ct(D)*2.3),Y(C,D>0?(1-D)*.88:0)}),Fe(b,z,ct(lt(z/S,0,1)),M)}}}function Qn(t,o){const e=new F;e.position.set(t.x,-t.y,0);const a=!!o.is3D,s=t.toX-t.x,r=Us(e,48,O.pink,.24,a,-3),n=he(e,38,48,O.gold,.94,a,-2),i=he(e,20,26,O.blush,.82,a,-2),c=Mt(e,34,O.pink,.94,3),l=Mt(e,34,O.gold,.9,3),p=Os(t.x*.7+t.toX*1.1),h=Array.from({length:7},(d,m)=>{const v=nt(e,da(17,6.5),m%2===0?O.white:O.pink,.92,3),g=m/7*vt;return{m:v,x0:Math.cos(g)*22,z0:a?Math.sin(g)*28:0,vy:38+p()*42,sway:14+p()*16,phase:p()*vt}}),u=Pe(e,12,t.x+t.toX,a,(d,m)=>({x:s*(d/11),y:26+Math.sin(d/11*Math.PI)*44+(m()-.5)*16,z:(m()-.5)*34,vy:20+m()*22,size:d%3===0?11:8,isHeart:d%3===0,color:d%3===0?O.rose:d%2===0?O.white:O.gold})),f=.95;return{root:e,duration:f,update(d){const m=lt(d/f,0,1),v=Gt(d,.42,f),g=ct(lt(d/.36,0,1));r.scale.setScalar(.55+ct(m)*1.25),n.scale.setScalar(.5+ct(m)*1.65),i.scale.setScalar(.4+ct(m)*1.35),Y(r,.24*v),Y(n,.92*v),Y(i,.8*v);const x=(y,w,b,S)=>{y.setCurve(z=>{const T=z*g,A=s*T,M=Math.sin(T*Math.PI)*52,_=T*vt*1.1+w+d*4;return[A,24+M+Math.sin(_)*16,a?Math.cos(_)*26*Xt*.8:0]},z=>ge(z,b),z=>{const T=z*vt*1.1+w+d*4;return[0,Math.cos(T),a?-Math.sin(T):0]}),y.setOpacity(S*v)};x(c,0,7.2,.94),x(l,Math.PI,4.8,.9);for(const y of h)y.m.position.set(y.x0+Math.sin(d*5.2+y.phase)*y.sway,16+y.vy*ct(m),y.z0),y.m.rotation.z=Math.sin(d*4.5+y.phase)*.65,Y(y.m,v);Fe(u,d,ct(m),v)}}}function tr(t,o){const e=new F;e.position.set(t.x,-t.y,0),e.scale.x=t.facing;const a=!!o.is3D,s=t.hitbox.rangeX*.45,r=t.hitbox.halfZ==="ignore"?95:t.hitbox.halfZ,n=Math.min(108,r*(a?Xt*.78:1)),i=Us(e,n,O.crimson,.18,a,-3);i.position.x=s;const c=he(e,n-9,n,O.rose,.92,a,-2);c.position.x=s;let l=null;if(a){const m=new uo(n*.68,n*.96,86,28,1,!0);l=nt(e,m,O.pink,.09,0),l.position.set(s,45,0)}const p=Mt(e,40,O.crimson,.95,3),h=Mt(e,40,O.pink,.92,3),u=Mt(e,36,O.gold,.9,4),f=Pe(e,14,t.x+53,a,(m,v)=>{const g=m/14*vt,x=n*(.45+v()*.5);return{x:s+Math.cos(g)*x,y:16+v()*68,z:Math.sin(g)*x,vy:28+v()*26,size:m%3===0?12:8.5,isHeart:m%3===0,color:m%3===0?O.rose:m%2===0?O.white:O.gold}}),d=1.05;return{root:e,duration:d,update(m){const v=lt(m/d,0,1),g=Gt(m,.56,d),x=ct(lt(m/.34,0,1)),y=1-As(lt((m-.14)/.45,0,1))*.38,w=ct(lt((m-.58)/.47,0,1))*28;i.scale.setScalar(y+.12),c.scale.setScalar(y+.16),Y(i,.2*g),Y(c,.92*g),l&&(l.scale.set(y,.95+w*.008,y),Y(l,.095*g));const b=(S,z,T,A,M,_,k)=>{S.setCurve(R=>{const C=R*x,I=A+(M-A)*C+w,D=1-.28*C,H=n*D*y,X=C*vt*T+z+m*4.8;return[s+Math.cos(X)*H,I,a?Math.sin(X)*H:0]},R=>ge(R,_),()=>[0,1,0]),S.setOpacity(k*g)};b(p,0,1.85,10,86,8.2,.95),b(h,vt*1/3,1.65,22,92,6.8,.92),b(u,vt*2/3,1.75,14,78,4.6,.9),Fe(f,m,ct(v),g)}}}function er(t,o){const e=new F;e.position.set(t.x,-t.y,0),e.scale.x=t.facing;const a=!!o.is3D,s=t.hitbox.rangeX,r=Math.max(.14,t.intervalSec),n=Math.max(1,t.hits),i=r*n+.55,c=he(e,44,56,O.pink,.9,a,-2),l=he(e,20,27,O.gold,.92,a,-1);let p=null;if(a){const v=new uo(28,62,68,28,1,!0);p=nt(e,v,O.blush,.085,0),p.position.y=38}const h=Mt(e,40,O.rose,.95,3),u=Mt(e,40,O.pink,.92,3),f=Mt(e,36,O.gold,.92,4),d=Array.from({length:n},(v,g)=>{const x=nt(e,new L(s,g===n-1?11:7),g===n-1?O.crimson:O.pink,0,4),y=40+(g%3-1)*14,w=a?(g%3-1)*26:0;x.position.set(s/2+12,y,w);const b=nt(e,ve(g===n-1?28:18,!0),g===n-1?O.gold:O.rose,0,5);return b.position.set(30,y,w),{line:x,tip:b,fireAt:g*r+.04,isFinal:g===n-1}}),m=Pe(e,14,t.x+101,a,(v,g)=>{const x=v/14*vt,y=52+g()*18;return{x:Math.cos(x)*y,y:22+v%4*18,z:Math.sin(x)*y*Xt*.8,vy:14+g()*18,size:v%3===0?11:8.5,isHeart:v%3===0,color:v%3===0?O.rose:v%2===0?O.white:O.gold}});return{root:e,duration:i,update(v){const g=Gt(v,i-.36,i);c.scale.setScalar(.88+Math.sin(v*9.5)*.12),l.scale.setScalar(.82+Math.cos(v*11.5)*.16),Y(c,.88*g),Y(l,.92*g),p&&Y(p,.085*g);const x=(y,w,b,S)=>{y.setCurve(z=>{const T=8+z*84,M=34+(Math.abs(z-.52)*2)**1.4*34,_=z*vt*1.9+w+v*7.2;return[Math.cos(_)*M,T,a?Math.sin(_)*M*Xt*.85:0]},z=>ge(z,b),()=>[0,1,0]),y.setOpacity(S*g)};x(h,0,7.6,.95),x(u,vt*1/3,6.2,.92),x(f,vt*2/3,4.4,.92);for(const y of d){const w=v-y.fireAt,b=y.isFinal?.56:.42;if(w<0||w>b){Y(y.line,0),Y(y.tip,0);continue}const S=lt(w/.2,0,1),z=1-lt((w-.12)/(b-.12),0,1);y.line.scale.set(ct(S),y.isFinal?1.5:1,1),y.tip.position.x=24+ct(S)*(s-40),Y(y.line,(y.isFinal?.95:.72)*z),Y(y.tip,z)}for(let y=0;y<m.length;y++){const w=m[y],b=y/m.length*vt+v*2.2,S=52+y%3*14;w.x0=Math.cos(b)*S,w.z0=a?Math.sin(b)*S*Xt*.8:0}Fe(m,v,lt(v/i,0,1),g)}}}function or(t,o){const e=new F;e.position.set(t.x,o.is3D?48:-t.y+48,0);const a=!!o.is3D,s=.88+t.stacks*.2,r=nt(e,new zt(16,26,28),O.crimson,.95,3),n=nt(e,new zt(9,14,28),O.gold,.95,4),i=Mt(e,28,O.crimson,.95,4),c=Mt(e,28,O.gold,.92,4),l=Pe(e,12+t.stacks*3,t.x*1.9+t.stacks*13,a,(h,u)=>{const f=12+t.stacks*3,d=h/f*vt+u()*.25,m=(68+u()*48)*s;return{x:Math.cos(d)*12,y:Math.sin(d)*12,z:Math.sin(d*2)*16,vx:Math.cos(d)*m,vy:Math.sin(d)*m+20,vz:Math.cos(d)*58*s,size:h%2===0?11+t.stacks*1.5:8.5+t.stacks,isHeart:h%2===0,color:h%2===0?h%4===0?O.crimson:O.pink:h%3===0?O.white:O.gold}}),p=.9;return{root:e,duration:p,update(h){const u=lt(h/p,0,1),f=Gt(h,.36,p),d=ct(u);r.scale.setScalar((.5+d*2.7)*s),n.scale.setScalar((.4+d*2)*s),Y(r,f*.95),Y(n,f*.92);const m=(v,g,x,y)=>{v.setCurve(w=>{const b=(w-.5)*Math.PI*.95,S=w*vt*1.15+h*3.8*g+(g>0?0:Math.PI),z=(28+d*54)*s,T=Math.cos(b)*Math.cos(S)*z+g*d*24,A=Math.sin(b)*z*Math.cos(x)+d*12*g,M=a?Math.cos(b)*Math.sin(S)*z*Xt*.85:0;return[T,A,M]},w=>ge(w,7.2*s),()=>[0,1,0]),v.setOpacity(y*f)};m(i,1,.35,.95),m(c,-1,-.45,.92),Fe(l,h,d,f)}}}function pl(t,o){switch(t.kind){case"projectile":return t.vfxId==="cupid_heart_volley"||t.vfxId==="cupid_red_knot"?Kn(t,o):null;case"impact":return t.vfxId==="cupid_heart_volley"||t.vfxId==="cupid_red_knot"?Yn(t,o):null;case"cast":return t.vfxId==="cupid_heart_pierce"?Jn(t,o):t.vfxId==="cupid_ribbon_wrap"?tr(t,o):t.vfxId==="cupid_pirouette"?er(t,o):null;case"scatter":return t.vfxId==="cupid_ballet_step"?Qn(t,o):null;case"bloom":return t.markId==="red_knot"?or(t,o):null;default:return null}}const Wt=`
  uniform float clock, fade, bite;
  float hash21(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float grain(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    // Triangular interpolation leaves angular facets at the flame tips.
    float a = hash21(cell), b = hash21(cell+vec2(1.,0.));
    float c = hash21(cell+vec2(0.,1.)), d = hash21(cell+1.);
    return a + (b-a)*f.x + (c-a)*f.y + (a+d-b-c)*max(0., f.x+f.y-1.);
  }
  // Black flame: keep the broad shapes dark, concentrate green in the torn folds.
  vec3 fireColor(float heat) {
    vec3 c = mix(vec3(.001,.0015,.004),vec3(.004,.023,.025),smoothstep(.08,.47,heat));
    c = mix(c,vec3(.003,.135,.082),smoothstep(.40,.74,heat));
    c = mix(c,vec3(.014,.52,.23),smoothstep(.68,.94,heat));
    return mix(c,vec3(.25,.96,.54),smoothstep(.92,1.12,heat));
  }
  #ifndef CLAW_VERTEX
  float coverage(float d) {
    float aa = clamp(fwidth(d)*.6,.012,.065);
    return smoothstep(-aa,aa,d);
  }
  #endif
  // Discrete tongues have a fixed root, a pointed crown and irregular bites
  // moving up through their sides. Each has its own lifetime and lean.
  float tongue(vec2 p, float seed) {
    float id = floor(p.x);
    float u = fract(p.x)-.5;
    float rand = hash21(vec2(id,seed));
    float h = p.y / (.58 + .42*rand);
    vec2 flow = vec2(id*7.3+seed, h*2.7-clock*(4.6+rand*2.3));
    float bend = grain(flow)*.72-.36;
    float x = u + h*(bend+.35*(rand-.5));
    float notch = grain(flow*1.91 + vec2(x*3.6,0.));
    float body = .50*(1.-h) - abs(x) + .40*(notch-.54) + .09;
    float cut = length(vec2(x+.14, h-.53+(.46-notch)*.66))-.11;
    return min(body,cut*1.8);
  }
`;function ar(t,o,e,a,s){const r=new at({uniforms:s,transparent:!0,depthWrite:!1,side:st,vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,fragmentShader:`
      varying vec2 vUv;
      ${Wt}
      void main() {
        float u = vUv.x;
        float lit = clock / .46;
        float height = vUv.y / mix(.26,.95,u);
        float s = u + .42*u*(1.-u);
        float mainFlame = tongue(vec2(s*26.,height),3.);
        float fork = tongue(vec2(s*39.+.34,height*1.55),14.);
        float d = max(mainFlame, fork);
        float alpha = coverage(d)*smoothstep(0.,.023,lit-u)*fade;
        float front = 1.-smoothstep(.0,.1,abs(lit-u));
        float fold = grain(vec2(s*37.,height*3.8-clock*4.));
        float lip = 1.-smoothstep(.025,.18,d);
        float heat = .05+.46*fold + lip*(.24+.34*fold) + .14*front+.09*bite;
        vec3 color = fireColor(heat);
        gl_FragColor = vec4(color,alpha*(.68+.08*bite)*(1.-smoothstep(.82,1.,height)));
      }
    `}),n=new F;n.position.x=o,a||(n.rotation.x=Math.asin(1/1.35)),t.add(n);const i=new j(new uo(e*.91,e*.945,1,96,1,!0),r);i.scale.y=e*.8,i.position.y=1.5+i.scale.y*.5,i.renderOrder=1,n.add(i)}const Na=36,ze=8,sr=2.32,Ps=t=>Math.min(1,Math.max(0,t));function nr(t,o,e,a,s,r){const n=t*.5+.5*rt.clamp(t-.56,0,.11),i=e>=0?1:-1;let c,l,p;if(n<.17){const h=1-(1-n/.17)**3;c=s*(.72+.42*h),l=-i*(.08+.34*h),p=.04+h}else if(n<.28)c=s*1.14+Math.sin(n*91+o*1.7)*3.5,l=-i*.42+Math.sin(n*78+o*2.1)*.042+Math.sin(n*119+o)*.016,p=1.04+.07*(n-.17)/.11;else if(n<.39){const h=((n-.28)/.11)**2.2;c=s*(1.14-h*.88),l=i*(.94*h-.42),p=1.11-h*.09}else{const h=Ps((n-.39)/.06),u=Math.sin(h*Math.PI);c=s*(.26+u*.0112),l=i*(.52+u*.05),p=.98+.04*h}r.set(e*c,a*c,l,p)}function Ha(t){const o=[],e=[],a=[],s=t?ze+1:5;for(const n of t?[-1,1]:[0])for(let i=0;i<=Na;i++){const c=i/Na;for(let l=0;l<s;l++){const p=o.length/3,h=t?n:[-1,0,1,0,-1][l],u=t?0:[0,1,0,-1,0][l];o.push(h,c,u),e.push(t?l/ze:(h+1)*.5,c),i&&l&&a.push(p-s-1,p-s,p,p-s-1,p,p-1)}}const r=new kt;return r.setAttribute("position",new tt(o,3)),r.setAttribute("uv",new tt(e,2)),r.setIndex(a),r}const za=`
  varying vec2 vUv;
  varying float side;
  uniform float seed;
`,rr=`
  ${za}
  #define CLAW_VERTEX
  ${Wt}
  uniform vec4 poses[${ze+1}];
  uniform float hook, lengthY;

  vec3 place(vec3 p, vec4 pose) {
    float c = cos(pose.z), s = sin(pose.z);
    p.y *= pose.w;
    return vec3(pose.x + c*p.x - s*p.y, s*p.x + c*p.y, pose.y + p.z);
  }

  float edge(float signX,float h) {
    bool left = signX < 0.;
    float a = left ? .42 : .34;
    float b = left ? .72 : .66;
    float x0 = left ? -17.6 : 15.36;
    float x1 = left ? -11.52 : 11.2;
    float x2 = left ? -5.76+.35*hook : 5.76+.55*hook;
    float x = h < a ? mix(x0,x1,h/a) : h < b ? mix(x1,x2,(h-a)/(b-a)) : mix(x2,hook,(h-b)/(1.-b));
    float phase = h*8.-clock*5.;
    float cut = grain(vec2(seed + signX*5.,phase))*2.-1.;
    // Displace actual vertices. The trail and the body share the same seam.
    return x + signX * cut * 5.2 * (1.-h) * smoothstep(0.,.12,h);
  }

  void main() {
    float h = position.y;
    vUv = uv;
    side = position.x;
    float x = mix(edge(-1.,h),edge(1.,h),.5+.5*side);
    vec3 local = vec3(x,h*lengthY,position.z*8.*(1.-h));
    vec3 here = place(local,poses[0]);
    #ifdef TRAIL
      float lag = uv.x;
      vec3 past = place(local,poses[int(lag*float(${ze})+.5)]);
      vec3 drift = past - here;
      // Do not turn a fast close into a solid wall of green across the target.
      drift *= min(1., 54./max(length(drift),.01));
      float trailing = smoothstep(-5.,6.,side*drift.x);
      float spread = (12.+9.*h) * (.65+.55*trailing);
      here += drift * (.18+.82*trailing);
      here.x += side * spread * lag;
      here.y += (20.+13.*h) * lag * min(1.,poses[0].w);
      here.z -= 1.4*lag;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(here,1.);
  }
`,Fs=`
  // Keep both sides of the claw/fire seam at the same opacity.
  float ghostOpacity(float across) {
    return mix(.81,.36,smoothstep(0.,2.,abs(across))) + .10*bite;
  }
  float attachment(float h) {
    return smoothstep(.0,.12,h)*(1.-smoothstep(.85,1.,h));
  }
  vec3 shade(float across, float h, float lip) {
    vec2 p = vec2(across*1.36 + seed, h*4.3 - clock*2.8);
    float fold = grain(p);
    float curl = grain(p*2.25 + vec2(fold*.85,seed));
    float face = smoothstep(.0,1.6,abs(across));
    float heat = .04 + .22*face + (.24*fold+.31*curl)*(.45+.55*face);
    heat += .07*across + .10*bite + lip*(.26+.23*fold);
    return fireColor(heat);
  }
`,ir=`
  ${za}
  ${Wt}
  ${Fs}
  void main() {
    float h = vUv.y;
    vec2 flow = vec2(vUv.x*3.+seed,h*9.-clock*6.);
    float crack = grain(flow) + .36*grain(flow*2.31);
    float notch = abs(side) + (crack-.68)*.58;
    // Do not cut transparent slots between the solid and an attached tongue.
    float alpha = fade*ghostOpacity(side)*mix(coverage(1.14-notch),1.,attachment(h));
    if (alpha < .02) discard;
    vec3 color = shade(side,h,0.);
    gl_FragColor = vec4(color,alpha);
  }
`,lr=`
  ${za}
  ${Wt}
  ${Fs}
  void main() {
    float lag = vUv.x;
    float h = vUv.y;
    float s = seed+side*13.;
    float flow = h*6. - clock*3.8;
    float curl = grain(vec2(s+lag*2.,flow));
    float shift = (curl-.5)*lag*1.5;
    float d = tongue(vec2(h*5.+shift+s,lag),s);
    float fleck = grain(vec2(flow*2.2+shift,lag*5.+s));
    // Thin necks break first; detached lobes travel up and burn away.
    d += (.55-fleck)*.52 + .12*bite - .10;
    d = max(d,.18-lag*1.45);
    float ends = attachment(h);
    float visible = coverage(d)*ends*(1.-smoothstep(.65,.99,lag));
    float lip = (1.-smoothstep(.015,.17,d))*smoothstep(.02,.34,lag);
    vec3 color = shade(side*(1.+lag),h,lip);
    gl_FragColor = vec4(color,fade*visible*ghostOpacity(1.+lag));
  }
`;function cr(t,o){const e=new F;e.position.set(t.x,-t.y,0),e.scale.x=t.facing;const a=t.hitbox.shape==="ellipse",s=a?0:t.hitbox.rangeX*.52,r=t.hitbox.halfZ==="ignore"?85:t.hitbox.halfZ,n=a?t.hitbox.rangeX:Math.min(108,r*(o.is3D?1.35*.76:1)),i=Ha(!1),c=Ha(!0),l={clock:{value:0},fade:{value:1},bite:{value:0}};ar(e,s,n,!!o.is3D,l);const p=Array.from({length:5},(h,u)=>{const f=u*Math.PI*2/5+.28,d=Math.cos(f),m=o.is3D?Math.sin(f):0,v=Array.from({length:ze+1},()=>new xn),g={...l,poses:{value:v},seed:{value:3.17+u*8.41},hook:{value:-d*30},lengthY:{value:108+u%2*18}};for(const x of[!1,!0]){const y=new at({uniforms:g,defines:x?{TRAIL:1}:{},vertexShader:rr,fragmentShader:x?lr:ir,transparent:!0,depthWrite:!x,side:x?st:bs});y.userData.graspDepth=!x;const w=new j(x?c:i,y);w.position.x=s,w.frustumCulled=!1,w.renderOrder=x?3:2,e.add(w)}return{index:u,dx:d,dz:m,poses:v}});return{root:e,duration:sr,update(h){l.clock.value=h,l.bite.value=Math.exp(-Math.abs(h-.67)*16),l.fade.value=1-Ps((h-1.56)/.76);for(const{index:u,dx:f,dz:d,poses:m}of p)for(let v=0;v<=ze;v++){const g=Math.max(0,h-.18*v/ze);nr(g,u,f,d,n*.78,m[v])}}}}const te={w:192,h:512},_a=3;function ur(t){let o=t;return()=>((o=o*16807%2147483647)-1)/2147483646}const fr=[{bend:.16,left:.3,right:.38,splits:[[.3,1],[.46,.8],[.63,1.1],[.8,.6]],down:1,seed:11},{bend:-.1,left:.22,right:.3,splits:[[.36,.7],[.7,.9]],down:.7,seed:47},{bend:.24,left:.34,right:.34,splits:[[.24,.9],[.42,1.2],[.55,.7],[.74,1]],down:1.3,seed:83}];function dr(t,o){const e=ur(o.seed),{w:a,h:s}=te,r=i=>({x:a/2+o.bend*a*((i-.45)**2*2.2-.3),y:s-14-i*(s-34)}),n=(i,c)=>`rgba(${i},${i},${i},${c})`;t.lineCap="round";for(const i of[-1,1]){const c=(i<0?o.left:o.right)*a,l=o.splits.filter((h,u)=>(u%2?1:-1)===i||u===2),p=300;for(let h=0;h<p;h++){const u=h/(p-1),f=r(.15+u*.84),d=c*Math.min(1,(u/.2)**.6)*Math.sqrt(Math.max(0,1-u**3.2))*(.96+e()*.06);let m=0;for(const[w,b]of l){const S=u-w;m+=Math.sign(S||1)*b*20*Math.exp(-Math.abs(S)*17)}const v=d*(.72+u*.75)+m,g=190+42*Math.sin(h*.55+Math.sin(h*.17)*2)*.5+e()*40,x={x:f.x+i*d,y:f.y-v},y=t.createLinearGradient(f.x,f.y,x.x,x.y);y.addColorStop(0,n(g*.72,.62)),y.addColorStop(.3,n(g,.5)),y.addColorStop(.85,n(g+20,.52)),y.addColorStop(1,n(255,.2)),t.strokeStyle=y,t.lineWidth=1.5,t.beginPath(),t.moveTo(f.x,f.y),t.quadraticCurveTo(f.x+i*d*.55,f.y-v*.34,x.x,x.y),t.stroke()}}for(let i=0;i<70*o.down;i++){const c=r(.11+e()*.13),l=e()<.5?-1:1,p=(8+e()*17)*o.down,h=(e()-.35)*p;t.strokeStyle=n(245,.2+e()*.15),t.lineWidth=1,t.beginPath(),t.moveTo(c.x,c.y),t.quadraticCurveTo(c.x+l*p*.6,c.y-h*.2,c.x+l*p,c.y-h-e()*10),t.stroke()}for(let i=0;i<60;i++){const c=r(i/60*.97),l=r((i+1)/60*.97);t.strokeStyle=n(255,.95),t.lineWidth=5.2*(1-i/60)**.8+.8,t.beginPath(),t.moveTo(c.x,c.y),t.lineTo(l.x,l.y),t.stroke()}}let ne=null;function pr(){if(ne)return ne;const t=document.createElement("canvas");t.width=te.w*_a,t.height=te.h;const o=t.getContext("2d");return fr.forEach((e,a)=>{o.save(),o.beginPath(),o.rect(a*te.w,0,te.w,te.h),o.clip(),o.translate(a*te.w,0),dr(o,e),o.restore()}),ne=new Ma(t),ne.premultiplyAlpha=!0,ne.generateMipmaps=!0,ne.minFilter=Ms,ne.anisotropy=4,ne}const hr=`
  attribute vec2 kind; // which feather, how much it curls
  varying vec2 vUv;
  varying float vFace;
  void main() {
    vUv = vec2((uv.x+kind.x)/${_a.toFixed(1)},uv.y);
    vec3 p = position;
    // curled along the quill, and arched across it
    p.z += kind.y*(p.y*p.y*1.5-.12) - p.x*p.x*.5;
    vec3 n = normalize(vec3(p.x,-kind.y*3.*p.y,1.));
    mat4 m = modelViewMatrix*instanceMatrix;
    vFace = abs(normalize(mat3(m)*n).z);
    gl_Position = projectionMatrix*m*vec4(p,1.);
  }
`,mr=`
  uniform sampler2D feathers;
  uniform float golden;
  varying vec2 vUv;
  varying float vFace;
  void main() {
    vec4 t = texture2D(feathers,vUv);
    if (t.a < .01) discard;
    float shade = t.r/t.a;
    // thin parts let the gold light through; where it is seen from the side there is more feather to look through
    vec3 c = mix(vec3(.86,.60,.34),vec3(1.),smoothstep(.55,.88,shade)*(.35+.65*smoothstep(.1,.7,t.a)));
    // made of light: gold where it is thin, white along the middle
    c = mix(c,mix(vec3(1.,.46,.09),vec3(1.,.88,.66),smoothstep(.35,.85,t.a*shade))*1.5,golden);
    float quill = smoothstep(.93,.99,t.a);
    gl_FragColor = vec4(c,min(1.,t.a*(1.+.9*golden))*mix(mix(.96,.80,vFace),1.,max(quill,golden)));
  }
`;function Is(t,o=!1){const e=new L(te.w/te.h,1,4,10),a=new Float32Array(t*2);for(let r=0;r<t;r++)a[r*2]=r%_a,a[r*2+1]=(r%2?-1:1)*(.25+r*.37%1*.35);e.setAttribute("kind",new xa(a,2));const s=new ba(e,new at({uniforms:{feathers:{value:pr()},golden:{value:o?1:0}},vertexShader:hr,fragmentShader:mr,transparent:!0,depthWrite:!1,side:st}),t);return e.addEventListener("dispose",()=>s.dispose()),s.frustumCulled=!1,s}const Ge=1.2,gt=512,qa=.96,vr=.868,Ze=7,Ca=Math.PI*2,pa=(t,o)=>[t,o],ha=(t,o)=>[o,t],ut=(t,o)=>[t*Math.cos(o*Math.PI/180),t*Math.sin(o*Math.PI/180)];function ee(t,o,e,a){return s=>{const r=1-s,n=i=>r*r*r*t[i]+3*r*r*s*o[i]+3*r*s*s*e[i]+s*s*s*a[i];return[n(0),n(1)]}}function It(t,o,e,a,s=40){const r=[],n=[];for(let i=0;i<=s;i++){const c=i/s,[l,p]=e(c),[h,u]=e(Math.max(0,c-.01)),[f,d]=e(Math.min(1,c+.01)),m=Math.hypot(f-h,d-u)||1,v=-(d-u)/m*a(c),g=(f-h)/m*a(c);r.push(o(l+v,p+g)),n.push(o(l-v,p-g))}t.beginPath();for(const[i,c]of[...r,...n.reverse()])t.lineTo(i,c);t.fill()}const Lo=(t,o=0)=>e=>o+(t-o)*Math.sin(Math.PI*e),vo=(t,o)=>e=>t+(o-t)*e;function ke(t,o,e){t.beginPath();for(const a of e)for(let s=0;s<=24;s++)t.lineTo(...o(...a(s/24)));t.closePath(),t.fill()}const Re=(t,o)=>e=>[t[0]+(o[0]-t[0])*e,t[1]+(o[1]-t[1])*e],gr=t=>o=>t(1-o);function je(t,[o,e],a){t.beginPath(),t.arc(o,e,a,0,Ca),t.fill()}function yr(t,[o,e],a){t.beginPath();for(let s=0;s<=8;s++){const r=s*Ca/8,n=s%2?a*.2:a;t.lineTo(o+Math.cos(r)*n,e+Math.sin(r)*n)}t.fill()}const ie={low:ee([.63,0],[.74,.012],[.85,.05],[.915,.128]),high:ee([.915,.128],[.96,.055],[1.06,.018],[1.185,0])},wr=(t,o)=>[(t+o)*Math.SQRT1_2,(t-o)*Math.SQRT1_2],xr=.6;function ro(t,o,e,a,s=xr){const r=n=>{const i=(p,h)=>wr(s+(n-s)*p,o*h),c=.3333333333333333-a*.22,l=2/3-a*.34;return ee(i(1,0),i(l,c),i(c,l),i(0,1))};return[r(t),gr(r(e))]}const Ds=ro(.265,.33,.85,1.15),Rs=ro(.37,.215,.775,1.15),br=ro(.43,.15,.745,1.35,.59),Mr=[ro(.975,.036,1.15,.5,1.02),ro(.865,.024,.945,.5,.915)];function Sr(t){for(const o of[pa,ha])t.globalAlpha=.45,ke(t,o,Ds),t.globalAlpha=.85,ke(t,o,Rs),ke(t,o,[ie.low,ie.high,Re([1.185,0],[.63,0])]);t.globalAlpha=1}function kr(t){const o=(e,a)=>{t.lineWidth=a*2,t.beginPath(),t.arc(0,0,e,0,Ca),t.stroke()};o(qa,.0085),o(vr,.0045),o(.245,.003),t.globalCompositeOperation="destination-out";for(const e of[pa,ha])ke(t,e,[ie.low,ie.high,Re([1.185,0],[.63,0])]);je(t,ut(qa,45),.034),t.globalCompositeOperation="source-over";for(const e of[pa,ha]){ke(t,e,[Re([0,0],[.47,0]),ee([.47,0],[.22,.006],[.12,.022],ut(.085,24)),ee(ut(.085,24),ut(.1,34),ut(.14,42),ut(.215,45))]),It(t,e,Re([.34,0],[.64,0]),vo(.004,.007)),It(t,e,ie.low,vo(.006,.0115)),It(t,e,ie.high,vo(.0115,.002));const a=s=>r=>{const[n,i]=s(r);return[.915+(n-.915)*.66,i*.66]};It(t,e,a(ie.low),()=>.0028),It(t,e,a(ie.high),()=>.0028),ke(t,e,[ee([.845,0],[.88,.012],[.9,.03],[.915,.052]),ee([.915,.052],[.93,.03],[.96,.012],[1.015,0])]),It(t,e,ee(ut(.74,17.5),ut(.83,10),ut(.95,7.5),ut(1.085,14)),Lo(.0135)),It(t,e,ee(ut(.93,9.5),ut(.9,14),ut(.91,20),ut(.935,25)),vo(.0095,0));for(const s of Ds)It(t,e,s,Lo(.0125,.0015));for(const s of Rs)It(t,e,s,Lo(.0045,.0015));ke(t,e,br),It(t,e,Re(ut(.25,21),ut(.6,14.5)),s=>.014*Math.min(s/.62,(1-s)/.38)),It(t,e,Re(ut(.69,15.5),ut(.845,30)),s=>.011*Math.min(s/.5,(1-s)/.5));for(const s of Mr)for(const r of s)It(t,e,r,()=>.006);je(t,e(...ut(.914,30)),.0085),je(t,e(...ut(.914,34.5)),.006),je(t,e(...ut(.914,38)),.004),yr(t,e(...ut(1.065,27)),.034),je(t,e(...ut(1.03,34)),.005)}}function zr(t){let o=t,e=new Float32Array(t.length);const a=(s,r)=>{for(let n=0;n<gt;n++){const i=l=>l>=gt?0:o[n*r+(l<0?-1-l:l)*s];let c=0;for(let l=-Ze;l<=Ze;l++)c+=i(l);for(let l=0;l<gt;l++)e[n*r+l*s]=c/(Ze*2+1),c+=i(l+Ze+1)-i(l-Ze)}[o,e]=[e,o===t?new Float32Array(t.length):o]};for(let s=0;s<2;s++)a(1,gt),a(gt,1);return o}let Yt=null;function _r(){if(Yt)return Yt;const t=document.createElement("canvas");t.width=t.height=gt;const o=t.getContext("2d",{willReadFrequently:!0}),e=i=>{o.setTransform(1,0,0,1,0,0),o.clearRect(0,0,gt,gt),o.setTransform(gt/Ge,0,0,gt/Ge,0,0),o.fillStyle=o.strokeStyle="#fff",i(o);const{data:c}=o.getImageData(0,0,gt,gt);return Float32Array.from({length:gt*gt},(l,p)=>c[p*4+3])},a=e(kr),s=e(Sr),r=zr(a),n=new Uint8Array(gt*gt*4);for(let i=0;i<a.length;i++)n.set([a[i],s[i],Math.min(255,r[i]*1.6),255],i*4);return Yt=new bn(n,gt,gt),Yt.magFilter=no,Yt.minFilter=Ms,Yt.generateMipmaps=!0,Yt.anisotropy=4,Yt.needsUpdate=!0,Yt}const Vo={from:.14,sec:.5},Za=.55,ja=10,Xa=Math.PI*2,{clamp:ko,smoothstep:Ka}=rt,Cr=t=>1-(1-ko(t,0,1))**3,Tr=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 p = vec4(position,1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * p;
  }
`,Ta=`
  const vec3 AMBER = vec3(1.,.43,.075);
  const vec3 PALE = vec3(1.,.72,.31);
  vec4 lightOf(float amount) {
    float a = clamp(amount,0.,1.);
    vec3 c = mix(AMBER,PALE,smoothstep(.10,.6,a));
    return vec4(mix(c,vec3(1.),smoothstep(.5,.95,a)),a);
  }
`;function oe(t,o){return new at({uniforms:o,vertexShader:Tr,fragmentShader:Ta+t,transparent:!0,depthWrite:!1,side:st})}const Aa=`
  float thrice(float a) { float left = 1.-a; return 1.-left*left*left; }
`,Es=Ge+.1,Ar=`
  ${Aa}
  uniform float open, clock;
  uniform sampler2D seal;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv*2.-1.)*${Ge.toFixed(2)};
    float r = length(p);
    // everything keeps its place; the light only uncovers it
    float front = open*${Es.toFixed(2)};
    float shown = 1.-smoothstep(front-.09,front,r);
    if (shown <= 0.) discard;
    // a quarter is drawn; the rest is its mirror image
    vec3 art = texture2D(seal,abs(p)/${Ge.toFixed(2)}).rgb;
    float pool = (.055+.035*smoothstep(1.,.2,r))*(1.-smoothstep(.94,.965,r));
    // gold leaf: the lines catch the light here and there, and that wanders slowly
    float leaf = .5+.5*sin(p.x*4.3-p.y*3.1+clock*.5+1.6*sin(p.y*2.7+p.x*1.9-clock*.35));
    float amount = pool + art.g*(.085+.035*leaf) + art.b*.20;
    amount = max(amount,art.r*(.80+.20*smoothstep(.15,.7,leaf+.5*smoothstep(.45,.1,r))));
    float edge = exp(-abs(r-front)*22.)*(1.-smoothstep(.9,1.,open))*(1.-smoothstep(.96,1.02,r));
    // dimmed before it is coloured: thin white would look grey
    vec4 c = lightOf((amount+edge*.8)*shown);
    gl_FragColor = vec4(c.rgb,thrice(c.a));
  }
`;function $s(t,o,e){const a=new j(new L,oe(Ar,{open:o,clock:e,seal:{value:_r()}}));return a.rotation.x=-Math.PI/2,a.position.y=1.5,a.scale.setScalar(t*2*Ge),a.renderOrder=-3,a}const Gs=t=>Math.min(1,t*Es),Ls=new Se(1,.72,.34),Or=`
  ${Aa}
  uniform float open, clock;
  varying vec2 vUv;
  void main() {
    float w = .8+.2*sin(vUv.x*${(Xa*6).toFixed(4)}+clock*1.3)*sin(vUv.x*${(Xa*11).toFixed(4)}-clock*.9);
    vec4 c = lightOf(pow(1.-vUv.y,2.4)*.42*w*open);
    gl_FragColor = vec4(c.rgb,thrice(c.a));
  }
`,Ur=`
  uniform vec2 cut;
  uniform float power;
  varying vec2 vUv;
  void main() {
    float h = vUv.y;
    float x = abs(vUv.x*2.-1.);
    float body = 1.-smoothstep(.40,.62,x);
    float rim = exp(-max(x-.46,0.)*7.)*(1.-smoothstep(.8,1.,x));
    float ends = smoothstep(cut.x-.001,cut.x+.10*step(.001,cut.x),h)*(1.-smoothstep(cut.y-.08,cut.y,h));
    gl_FragColor = lightOf((body+rim*.62)*ends*power);
  }
`,Pr=`
  uniform float power, clock;
  varying vec2 vUv;
  void main() {
    float half_ = mix(.92,.44,vUv.y);
    float x = abs(vUv.x*2.-1.)/half_;
    float strands = .82+.18*sin(vUv.x*31.+clock*.7);
    float amount = (1.-smoothstep(.15,1.,x))*strands*smoothstep(0.,.10,vUv.y)*(1.-smoothstep(.62,1.,vUv.y));
    vec4 c = lightOf(amount*.40*power);
    gl_FragColor = vec4(mix(c.rgb,PALE,.6),c.a);
  }
`,Fr=`
  ${Aa}
  uniform float power, clock;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv*2.-1.;
    float r = length(p), a = atan(p.y,p.x)+clock*.7;
    float aa = fwidth(r);
    float ring = 1.-smoothstep(.028-aa,.028+aa,abs(r-.74));
    // four points on the ring, like the ends of a cross
    float turn = abs(mod(a+.7854,1.5708)-.7854);
    float point = 1.-smoothstep(-.02,.02,abs(r-.74)*.55+turn*r-.13);
    float glow = exp(-abs(r-.74)*11.)*.34 + .16*(1.-smoothstep(.1,.74,r));
    vec4 c = lightOf((max(max(ring,point)*.95,glow))*power*(1.-smoothstep(.92,1.,r)));
    gl_FragColor = vec4(c.rgb,thrice(c.a));
  }
`,Bo=()=>new L;function Ir(t){const o=new F;o.position.set(t.x,-t.y,0);const e=t.radius,a=t.sec+.3,s={value:0},r={value:0},n=(w,b,S,z)=>{const T=new j(b,S);return T.renderOrder=z,w.add(T),T},i=$s(e,r,s);o.add(i);const c=n(o,new uo(e*.975,e*.975,1,72,1,!0),oe(Or,{open:r,clock:s}),1);c.scale.y=30,c.position.y=16;const l={value:new Po(1,1)},p={value:1},h=n(o,Bo(),oe(Ur,{cut:l,power:p}),4),u=480;h.position.set(0,u/2,-6);const f=Is(ja);f.renderOrder=5,o.add(f);const d=new Fo,m=new F;o.add(m);const v={value:0},g=n(m,Bo(),oe(Pr,{power:v,clock:s}),2);g.scale.set(96,230,1),g.position.set(0,115,-6);const x=n(m,Bo(),oe(Fr,{power:v,clock:s}),-2);x.rotation.x=-Math.PI/2,x.position.y=3,x.scale.setScalar(82);const y={color:Ls,radius:e,power:0};return{root:o,duration:a,floorLight:y,update(w,b){var _;const S=ko((w-(t.sec-Za*.5))/Za,0,1);s.value=w,r.value=Cr((w-Vo.from)/Vo.sec)*(1-S**1.6);const z=Gs(r.value);y.radius=e*z,y.power=Ka(r.value,0,.35),i.visible=c.visible=r.value>.001,c.scale.x=c.scale.z=Math.max(.001,z);const T=ko((w-t.sec+.04)/.34,0,1);T>0?(l.value.set(T**1.4,1),h.scale.set(40*(1-T*.6),u,1)):(l.value.set(Math.max(0,1-w/.13),1),h.scale.set(96*(1-Ka(w,.16,.6)),u,1)),h.visible=h.scale.x>.5&&T<1;for(let k=0;k<ja;k++){const R=3+k%3*.6,C=(w-.3-k*.3)/R,I=C-Math.floor(C),D=Math.floor(C)*1.9+k*2.4,H=e*(.25+.65*(k*.618%1)),X=w*2.1+k*2.1,N=Math.sin(X),q=C<0||w-I*R>t.sec-R*.7?0:Math.min(1,I*8,(1-I)*6)*(1-S);d.position.set(Math.cos(D)*H+N*16,165*(1-I)+10-Math.abs(N)*5,Math.sin(D)*H),d.rotation.set(.5*Math.cos(X*.7+k),.9*Math.sin(w*.9+k*1.7),(k%2?1:-1)*(.6+k%4*.35)+N*.45),d.scale.setScalar((38+k*7%5*5)*q),d.updateMatrix(),f.setMatrixAt(k,d.matrix)}f.instanceMatrix.needsUpdate=!0;const A=S>0?null:((_=t.standing)==null?void 0:_.call(t))??null;A&&m.position.set(A.x,0,A.y);const M=A&&w>Vo.from+.12?1:0;v.value+=ko(M-v.value,-b*5,b*5),m.visible=v.value>.001}}}const Dr=1.6,Rr=.7,Wo={from:.08,to:.36},Xe={from:1.18,to:1.46},No=.8,Zt={up:160,rise:50,width:34,height:46,lean:-.78},Le={reach:92,out:.16,outSec:.2,shut:{from:1.14,to:1.38}},{clamp:Er,smoothstep:go}=rt,Ho=t=>1-(1-Er(t,0,1))**3,Vs=5,$r=4,qo=14;function Gr(){const t=[],o=[],e=[],a=(r,n,i)=>{const c=t.length/3;for(let l=0;l<=qo;l++)for(const p of[0,1])t.push(l/qo,p,n*.01),o.push(r,n,i);for(let l=0;l<qo;l++)e.push(c+l*2,c+l*2+2,c+l*2+1,c+l*2+1,c+l*2+2,c+l*2+3)};for(const r of[1,-1]){a(r,0,0);for(let n=1;n<=Vs;n++)a(r,n,1)}for(let r=0;r<$r;r++)a(1,r,2);const s=new kt;return s.setAttribute("position",new tt(t,3)),s.setAttribute("sheet",new tt(o,3)),s.setIndex(e),s}const Lr=`
  attribute vec3 sheet;
  uniform float open, leaf;
  varying vec2 vUv;
  varying float vKind;
  void main() {
    float kind = sheet.z, layer = sheet.y;
    float s = position.x;
    vUv = vec2(s,position.y);
    vKind = kind;
    // how far this leaf has gone over: 0 = on the right, 1 = on the left
    float over = kind > 1.5 ? smoothstep(0.,1.,(leaf-layer*.15)/.38) : 0.;
    // a page rises from the spine and lies down again; a cover is flat
    float rise = kind < .5 ? .10 : .62;
    float bow = kind < .5 ? .001 : -.86;
    float from = mix(1.5708,rise,open);
    float bend = mix(.001,bow,open);
    from = mix(from,3.14159-from,over);
    bend = mix(bend,-bend,over);
    // a turning leaf lags behind its spine
    bend += sin(over*3.14159)*-1.5*step(1.5,kind);
    if (abs(bend) < .002) bend = .002;
    vec2 q = vec2(sin(from+bend*s)-sin(from),cos(from)-cos(from+bend*s))/bend;
    float w = kind < .5 ? 1.11 : 1.;
    q *= ${Zt.width.toFixed(1)}*w;
    // the pages of a stack lie on one another, a little apart
    float lift = kind < .5 ? -2.5 : kind < 1.5 ? layer*1.15 : ${(Vs*1.15).toFixed(2)};
    vec3 p = vec3(q.x*sheet.x, (position.y-.5)*${Zt.height.toFixed(1)}*(kind < .5 ? 1.13 : 1.), q.y+lift*open);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`,Vr=`
  varying vec2 vUv;
  varying float vKind;
  void main() {
    vec2 uv = vUv;
    vec2 e = min(uv,1.-uv)*vec2(${Zt.width.toFixed(1)},${Zt.height.toFixed(1)});
    if (vKind < .5) {
      float d = min(e.y,(1.-uv.x)*${Zt.width.toFixed(1)});
      vec3 leather = mix(vec3(.060,.018,.002),vec3(.105,.034,.004),uv.x);
      float gilt = step(abs(d-1.5),.55);
      gl_FragColor = vec4(mix(leather,vec3(.52,.25,.010),gilt),1.);
      return;
    }
    // burnt white: the writing is gone in the light, and only a gold line at the rim keeps the leaves apart
    float d = min(e.y,(1.-uv.x)*${Zt.width.toFixed(1)});
    float line = max(1.-smoothstep(.5,1.5,d),.8*(1.-smoothstep(.3,1.3,uv.x*${Zt.width.toFixed(1)})));
    vec3 col = mix(vec3(1.,.985,.93),vec3(.92,.34,.02),line);
    gl_FragColor = vec4(col,1.);
  }
`,Br=[{at:108,toward:-.2,long:.94,from:7,to:34,power:.5},{at:40,toward:-.3,long:.98,from:6,to:27,power:.56},{at:187,toward:-.1,long:.9,from:7,to:36,power:.5},{at:334,toward:-.2,long:.86,from:5,to:24,power:.5},{at:247,toward:-.1,long:.74,from:5,to:22,power:.5},{at:296,toward:.1,long:.76,from:6,to:26,power:.48},{at:141,toward:.1,long:1,from:3,to:11,power:.86},{at:99,toward:.2,long:.8,from:3,to:9,power:.8},{at:63,toward:-.1,long:1,from:3,to:10,power:.88},{at:33,toward:.2,long:.84,from:3,to:8,power:.84},{at:11,toward:.1,long:1,from:3,to:10,power:.84},{at:201,toward:.2,long:.96,from:3,to:10,power:.84},{at:169,toward:0,long:.8,from:2.5,to:7,power:.8},{at:264,toward:.2,long:.72,from:2.5,to:8,power:.8,front:!0},{at:311,toward:.3,long:.84,from:2.5,to:8,power:.82,front:!0},{at:226,toward:.3,long:.84,from:2.5,to:7,power:.8,front:!0},{at:124,toward:.2,long:1.08,from:2.2,to:.6,power:1},{at:86,toward:.1,long:1.02,from:2,to:.6,power:1},{at:74,toward:.3,long:.84,from:1.6,to:.5,power:1,front:!0},{at:51,toward:0,long:1.1,from:2.2,to:.6,power:1},{at:22,toward:.3,long:1.04,from:1.8,to:.6,power:1,front:!0},{at:352,toward:.1,long:1.08,from:2,to:.6,power:1},{at:155,toward:.3,long:1.1,from:2,to:.6,power:1,front:!0},{at:214,toward:0,long:1.06,from:2,to:.6,power:1},{at:238,toward:.2,long:.92,from:1.6,to:.5,power:1,front:!0},{at:279,toward:.1,long:.86,from:2,to:.6,power:1,front:!0},{at:322,toward:.2,long:1.02,from:2,to:.6,power:1,front:!0}];function Wr(t){const o=[],e=[],a=[],s=[],r=[];Br.forEach((i,c)=>{if(!!i.front!==t)return;const l=rt.degToRad(i.at),p=o.length/3;for(const h of[0,1])for(const u of[-1,1])o.push(h,u,0),e.push(Math.cos(l),Math.sin(l),i.toward),a.push(i.long*Le.reach,i.from/2,i.to/2),s.push(i.power,c*.618%1);r.push(p,p+2,p+1,p+1,p+2,p+3)});const n=new kt;return n.setAttribute("position",new tt(o,3)),n.setAttribute("way",new tt(e,3)),n.setAttribute("span",new tt(a,3)),n.setAttribute("look",new tt(s,2)),n.setIndex(r),n}const Nr=`
  attribute vec3 way, span;
  attribute vec2 look;
  uniform float clock, wide, back, nearer;
  varying float vU, vAcross, vHalf, vPower, vSeed;
  void main() {
    vSeed = look.y; vPower = look.x; vU = position.x;
    // out fast and a little too far, then back to its length
    float t = clamp((clock-${Le.out.toFixed(2)}-look.y*.07)/${Le.outSec.toFixed(2)},0.,1.);
    float s = t-1.;
    float reach = (1.+2.6*s*s*s+1.6*s*s)*back;
    // they wander a little, each at its own pace
    float turn = (look.y-.5)*.16*clock;
    vec3 d = normalize(vec3(way.x*cos(turn)-way.y*sin(turn),way.x*sin(turn)+way.y*cos(turn),way.z));
    vec4 at = modelViewMatrix*vec4(d*span.x*reach*position.x,1.);
    vec3 along = mat3(modelViewMatrix)*d;
    float unit = length(modelViewMatrix[0].xyz);
    float half_ = mix(span.y,span.z,position.x)*wide*step(.001,t);
    vHalf = half_;
    // a little room beside it, for a smooth side
    float room = half_+.8*step(.001,half_);
    vAcross = position.y*room;
    at.xyz += normalize(cross(along,at.xyz))*position.y*room*unit;
    gl_Position = projectionMatrix*at;
    gl_Position.z -= nearer*gl_Position.w;
  }
`,Hr=`
  varying float vU, vAcross, vHalf, vPower, vSeed;
  void main() {
    float d = abs(vAcross), aa = max(fwidth(vAcross),.35);
    float side = 1.-smoothstep(vHalf-aa*.5,vHalf+aa*.5,d);
    float mid = 1.-clamp(d/max(vHalf,.001),0.,1.);
    // finer threads of light inside the wide ones
    float x = vAcross/max(vHalf,.001);
    float threads = .84+.16*sin(x*5.3+vSeed*40.)*sin(x*2.1+vSeed*17.);
    float end = 1.-smoothstep(.5,1.,vU);
    float amount = vPower*threads*(.78+.22*mid)*(.55+.45*(1.-vU))*end*1.45;
    vec4 c = lightOf(amount);
    gl_FragColor = vec4(c.rgb,c.a*side);
  }
`;function Bs(t,{clock:o,wide:e,back:a},s=0){for(const r of[!1,!0]){const n=oe(Hr,{clock:o,wide:e,back:a,nearer:{value:r?s+.02:s}});n.vertexShader=Nr;const i=new j(Wr(r),n);i.renderOrder=r?5:2,i.frustumCulled=!1,t.add(i)}}const qr=`
  uniform float wide;
  varying vec2 vUv;
  void main() {
    float r = length(vUv*2.-1.);
    gl_FragColor = lightOf((exp(-r*3.4)*1.25-.042)*wide);
  }
`;function Zr(t){const o=new F;o.position.set(t.x,-t.y,0);const e=new F;o.add(e);const a=(u,f,d)=>{const m=new j(u,f);return m.renderOrder=d,m.frustumCulled=!1,e.add(m),m},s={value:0},r={value:0},n={value:0},i={value:0},c={value:1},l=a(Gr(),new at({uniforms:{open:s,leaf:r},vertexShader:Lr,fragmentShader:Vr,side:st,transparent:!0}),3);l.material.userData.graspDepth=!0;const p=new F;p.scale.setScalar(No),e.add(p);const h=a(new L(190,150),oe(qr,{wide:i}),1);return p.add(h),Bs(p,{clock:n,wide:i,back:c}),{root:o,duration:Dr,update(u){var v;const f=(v=t.follow)==null?void 0:v.call(t);f&&e.position.set(f.x,0,f.y);const d=go(u,Xe.from,Xe.to);s.value=Ho((u-Wo.from)/(Wo.to-Wo.from))*(1-d),r.value=(u-.3)/.8,n.value=u,i.value=go(u,.14,.24)*(1-go(u,Le.shut.from,Le.shut.to)),l.scale.setScalar(No*Math.max(.001,Ho(u/.2)*(1-go(u,Xe.to-.12,Xe.to))));const m=Zt.up-Zt.rise*(1-Ho(u/Rr))+Math.sin(u*4)*1.5;l.position.set(0,m,4),l.rotation.set(Zt.lean,Math.sin(u*2.2)*.07,0),l.visible=u<Xe.to,c.value=u>1?.25+.75*i.value:1,p.position.set(0,m+4*No,2),p.visible=i.value>0}}}const Jt={up:46,from:8,to:32,delay:.12,sec:.85},jr=.6,Xr=.72,Ws=1.5,{clamp:Kr,smoothstep:be,lerp:Ya}=rt,Yr=`
  uniform float radius;
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.*${Ws.toFixed(2)};
    vec4 at = modelViewMatrix*vec4(0.,0.,0.,1.);
    at.xy += vAt*radius*length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix*at;
    gl_Position.z -= .03*gl_Position.w;
  }
`,Jr=`
  uniform float full, rim, thin;
  varying vec2 vAt;
  void main() {
    float r = length(vAt), aa = fwidth(r);
    float ball = 1.-smoothstep(1.-aa,1.+aa,r);
    // the light inside, leaving from the middle outwards
    float inner = full*smoothstep(1.-full*1.5,1.45-full,r+.3);
    // what the eye looks through at the edge of a ball
    float edge = rim*exp(-(1.-min(r,1.))*thin);
    float glow = (rim*.55+full*.3)*exp(-max(r-1.,0.)*9.)*(1.-smoothstep(1.2,${Ws.toFixed(2)},r));
    float a = clamp(mix(glow,max(inner,edge),ball),0.,1.);
    // round: bright where it bulges toward the eye, a deeper yellow where it turns away
    float bulge = sqrt(max(0.,1.-min(r,1.)*min(r,1.)));
    vec3 c = mix(vec3(1.,.36,.03),vec3(1.,.58,.10),smoothstep(.05,.5,a));
    c = mix(c,vec3(1.,.98,.90),smoothstep(.3,.8,full)*smoothstep(.22,.72,bulge)*ball);
    c = mix(c,vec3(1.,.84,.44),smoothstep(.6,.9,edge)*ball*.8);
    gl_FragColor = vec4(c,a);
  }
`;function Qr(t){const o=new F;o.position.set(t.x,-t.y,0);const e={value:Jt.from},a={value:0},s={value:0},r={value:4},n=new j(new L,new at({uniforms:{radius:e,full:a,rim:s,thin:r},vertexShader:Yr,fragmentShader:Jr,transparent:!0,depthWrite:!1}));n.renderOrder=4,n.frustumCulled=!1;const i=new F;i.scale.setScalar(jr),i.add(n),o.add(i);const c={value:0},l={value:0},p={value:1},h=new F;return h.scale.setScalar(Xr),Bs(h,{clock:c,wide:l,back:p},.03),i.add(h),{root:o,duration:Jt.delay+Jt.sec,update(u){var m;const f=(m=t.follow)==null?void 0:m.call(t);i.position.set((f==null?void 0:f.x)??0,Jt.up,(f==null?void 0:f.y)??0);const d=Kr((u-Jt.delay)/Jt.sec,0,1);e.value=Ya(Jt.from,Jt.to,1-(1-d)**3),a.value=.97*be(d,0,.08)*(1-be(d,.46,.68)),s.value=.9*be(d,0,.1)*(1-be(d,.6,1)),r.value=Ya(5,16,be(d,.4,.95)),n.visible=d>0&&d<1,c.value=u-Jt.delay+Le.out,l.value=be(d,0,.12)*(1-be(d,.28,.5)),p.value=d>.25?.3+.7*l.value:1,h.visible=l.value>0}}}const ti=`
  attribute vec3 start, way;
  attribute vec4 spec; // when, how long, how large, which
  uniform float clock;
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float age = (clock-spec.x)/spec.y;
    vAge = age;
    vAt = position.xy;
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float gone = 1.-(1.-age)*(1.-age);
    vec3 p = start+way*gone;
    p.x += sin(age*5.+spec.w*2.1)*6.*age;
    vec4 eye = modelViewMatrix*vec4(p,1.);
    float turn = spec.w*1.7+age*(mod(spec.w,2.)*2.-1.)*2.4;
    float flicker = .72+.28*sin(age*17.+spec.w*3.);
    float size = spec.z*min(1.,age*9.)*pow(1.-age,.7)*flicker*length(modelViewMatrix[0].xyz);
    eye.xy += mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy*vec2(.62,1.)*size;
    gl_Position = projectionMatrix*eye;
  }
`,ei=`
  varying vec2 vAt;
  varying float vAge;
  ${Ta}
  void main() {
    vec2 a = abs(vAt);
    float d = 1.-pow(pow(a.x,.72)+pow(a.y,.72),1.39);
    float aa = fwidth(d);
    float body = smoothstep(0.,aa,d);
    if (body < .01) discard;
    vec4 c = lightOf(mix(.55,1.,smoothstep(.0,.45,d))*(1.-.45*vAge));
    gl_FragColor = vec4(c.rgb,body);
  }
`;function Oa(t,o){const e=new Ss;e.setAttribute("position",new tt([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),e.setIndex([0,1,2,0,2,3]);const a=(r,n,i)=>e.setAttribute(r,new xa(new Float32Array(t.flatMap(i)),n));a("start",3,r=>r.from.toArray()),a("way",3,r=>r.way.toArray()),a("spec",4,(r,n)=>[r.at,r.life,r.size,n]),e.instanceCount=t.length;const s=new j(e,new at({uniforms:{clock:o},vertexShader:ti,fragmentShader:ei,transparent:!0,depthWrite:!1}));return s.frustumCulled=!1,s}const yo={from:32.4,to:38.5,sec:.42},oi=8,to=64,{clamp:ai,smoothstep:Ja}=rt,si=`
  uniform float ring, wide, power;
  varying vec2 vUv;
  void main() {
    float r = length(vUv*2.-1.)*${to.toFixed(1)};
    float off = r-ring;
    float aa = fwidth(r);
    float line = 1.-smoothstep(wide-aa,wide+aa,abs(off));
    // the glow goes outward; inward only as much as the line needs to look lit
    float glow = off > 0. ? exp(-off*.13)*.8 : exp(off*.5)*.62;
    glow *= 1.-smoothstep(${(to*.8).toFixed(1)},${(to*.98).toFixed(1)},r);
    gl_FragColor = lightOf(max(line,glow)*power);
  }
`;function ni(t){const o=new F;o.position.set(t.x,-t.y,0);const e={value:yo.from},a={value:0},s={value:0},r={value:0},n=new j(new L(to*2,to*2),oe(si,{ring:e,wide:a,power:s}));n.rotation.x=-Math.PI/2,n.position.y=2.2,n.renderOrder=-1,o.add(n);const i=Array.from({length:oi},(l,p)=>{const h=p*2.4+.5,u=8+24*(p*.618%1);return{from:new Z(Math.cos(h)*u,8+p*29%52,Math.sin(h)*u),way:new Z(Math.cos(h)*9,20+p*7%16,Math.sin(h)*9),at:.01*(p%4),life:.4+.05*(p%4),size:6.5+p%3*2}}),c=Oa(i,r);return c.renderOrder=4,o.add(c),{root:o,duration:.6,update(l){r.value=l;const p=ai(l/yo.sec,0,1);e.value=rt.lerp(yo.from,yo.to,1-(1-p)**3),a.value=2.6*(1-p)**.8,s.value=Ja(l,0,.03)*(1-Ja(p,.55,.95)),n.visible=p<1}}}function Ua(){const t={age:{value:0},alpha:{value:0},charge:{value:0},impact:{value:0},echo:{value:0},travel:{value:0}};function o(p,h=!0){return new at({uniforms:t,transparent:!0,depthWrite:!1,blending:h?kn:fo,blendSrc:Sn,blendDst:La,blendSrcAlpha:La,blendDstAlpha:Mn,vertexShader:`
        varying vec3 p, n, eye;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          p = position;
          n = normalMatrix * normal;
          eye = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,fragmentShader:`
        varying vec3 p, n, eye;
        uniform float age, alpha, charge, impact, echo, travel;
        const vec3 gold = vec3(1., .46, .07);
        const vec3 pearl = vec3(1., .94, .72);
        float beam(float x) { return 1. / (1. + x*x); }
        void main() {
          ${p}
          ${h?`
          // Color is warm (red is the brightest channel). Zero energy must leave no dark quad.
          float energy = clamp(gl_FragColor.r, 0., 1.);
          gl_FragColor.rgb /= max(energy, .0001);
          gl_FragColor.a = clamp(gl_FragColor.a * energy, 0., 1.);`:""}
        }`})}const e=o(`
    vec2 a = abs(p.xy - vec2(0.,100.));
    float d = min(a.x,a.y);
    float rim = pow(1.-clamp(dot(normalize(n),normalize(eye)),0.,1.), 2.5);
    float glint = beam((p.y + p.x*.55 - 90. - 320.*(age+.2))*.12);
    float spine = 1.-smoothstep(.8,2.1,d);
    float face = smoothstep(5.9,6.,abs(p.z));
    vec3 bronze = vec3(.095,.026,.009) + gold * (.15 + rim*.48);
    vec3 enamel = mix(gold*.91, pearl, beam(d*.43));
    enamel *= 1.-.76*beam((d-5.1)*2.1);
    vec3 col = mix(bronze, enamel, face);
    col += glint * pearl * .62 + spine * pearl * (.5+charge+echo) + impact * gold;
    gl_FragColor = vec4(col,alpha);
  `,!1),a=o(`
    vec2 a = abs(p.xy);
    float r = length(a);
    float halo = pow(max(0.,1.-r*2.),3.);
    float star = beam(a.x*90.)*beam(a.y*8.) + beam(a.y*125.)*beam(a.x*6.);
    float spark = (.17+charge*.48+impact+echo*.4)*star;
    float mask = 1.-smoothstep(.36,.5,r);
    gl_FragColor = vec4(gold * halo*(.24+charge*.36) + pearl*spark, alpha*mask);
  `),s=o(`
    float h = p.y+.5;
    float x = abs(p.x);
    float ribbons = beam(x*14.) + .27*beam((x-.22)*54.);
    gl_FragColor = vec4(mix(gold,pearl,beam(x*45.)), ribbons*pow(1.-h,2.)*travel);
  `),r=o(`
    float r = length(p.xy)*2.;
    gl_FragColor = vec4(.038,.013,.045, .65*alpha*(1.-smoothstep(.58,1.,r)));
  `,!1),n=o(`
    vec3 ivory = mix(pearl,vec3(1.),.32 + .28*echo);
    gl_FragColor = vec4(ivory,alpha*(.83+.17*impact));
  `),i=o(`
    vec2 v = p.xy*2.7;
    float r = length(v);
    float rings = beam((r-.975)*16.) + .72*beam((r-.78)*20.);
    float spoke = beam(min(min(abs(v.x),abs(v.y)),abs(abs(v.x)-abs(v.y))*.707)*18.);
    float halo = (.30*rings + .19*spoke)*(1.-smoothstep(.99,1.24,r));
    gl_FragColor = vec4(mix(gold,pearl,.68), halo*alpha*(1.+.45*echo));
  `),c=o(`
    vec2 v = p.xy*2.;
    float r = length(v);
    float a = atan(v.y,v.x+.00001);
    float arc = .5+.5*cos(8.*a+age*5.);
    float d = r - .83;
    float edge = max(.035, fwidth(r));
    float crest = .68*beam(d/edge);
    float fringe = .42*beam((d-.069)*36.) * arc;
    float wash = beam(d*10.)*(.17+.32*arc);
    float fade = 1.-smoothstep(.08,.36,age);
    vec3 color = mix(gold,pearl,.38)*(wash+fringe) + pearl*crest;
    color += (impact+.24*echo)*beam(r*3.)*pearl;
    gl_FragColor = vec4(color,fade*(1.-smoothstep(.94,1.,r)));
  `),l=o(`
    vec2 a = abs(p.xy);
    float r = length(a);
    float burst = beam(a.x*10.)*beam(a.y*6.) + beam(a.y*60.)*beam(a.x*4.);
    float spike = beam(a.x*108.)*beam(a.y*4.);
    float mask = 1.-smoothstep(.27,.5,r);
    gl_FragColor = vec4(gold*burst + pearl*(spike+burst*.45), mask*(impact*.86+.22*echo));
  `);return{uniforms:t,metal:e,aura:a,wake:s,backing:r,seal:n,sealGlow:i,wave:c,strike:l}}const io=Math.PI*2,Qe=t=>Math.min(1,Math.max(0,t)),re=t=>1-(1-Qe(t))**3;function Ns(){const t=new Tt;t.moveTo(-6,6);for(let e=0;e<4;e++){const a=e===2?100:46,s=Math.round(Math.cos(e*io/4)),r=Math.round(Math.sin(e*io/4)),n=(i,c)=>[s*i+r*c,s*c-r*i];t.lineTo(...n(-6,a-30)),t.quadraticCurveTo(...n(-6,a-16),...n(-13,a-11));for(const[i,c]of[[-6,a-8],[0,a],[6,a-8],[13,a-11]])t.lineTo(...n(i,c));t.quadraticCurveTo(...n(6,a-16),...n(6,a-30)),t.lineTo(...n(6,6))}const o=new zn(t,{depth:6,curveSegments:5,bevelThickness:3,bevelSize:2.5,bevelSegments:1});return o.translate(0,100,-3),o}function ri(){const t=[],o=[];function e(r,n){t.push(Math.cos(n)*r,Math.sin(n)*r,0)}function a(r,n,i,c,l=!1){const p=t.length/3,h=(i+c)/2;e(r,l?h:i),e(l?(r+n)/2:n,i),e(n,l?h:c),e(l?(r+n)/2:r,c),o.push(p,p+1,p+2,p,p+2,p+3)}for(let r=0;r<96;r++){const n=io*r/96,i=io*(r+1)/96;a(.96,.99,n,i),a(.77,.79,n,i),r%12!==0?a(.85,r%3?.9:.94,n-.012,n+.012):(a(.69,r%24?1.07:1.17,n-.073,n+.073,!0),a(.12,.69,n-.09,n+.09,!0))}const s=new kt;return s.setAttribute("position",new tt(t,3)),s.setIndex(o),s}function Hs(t,o,{size:e=1,stands:a=0,spread:s=3.02,height:r,seal:n=!0}={}){const i=new F;i.position.set(t.x,-t.y,0);const c=t.hitbox.rangeX,l=Ua(),p=l.uniforms,h=new L;function u(C,I,D,H){const X=new j(I,D);return X.renderOrder=H,C.add(X),X}const f=C=>new Ce({color:C,transparent:!0,depthWrite:!1}),d=new F,m=r??Math.max(108,(t.targetHeight??0)+16);d.scale.setScalar(.68*.8*e),i.add(d),u(d,Ns(),l.metal,3);const v=u(d,new So(10),f(9648650),4);v.position.set(0,100,6);const g=u(d,new So(5),f(16776421),5);g.position.set(0,100,12);const x=u(d,h,l.aura,6);x.position.set(0,100,18),x.scale.set(184,164,1);const y=u(d,h,l.wake,2);y.position.set(0,161,-8),y.scale.set(72,156,1);const w=u(i,h,l.strike,7);w.position.set(0,14,12),w.scale.set(c*3.8,c*2.2,1);const b=new F;i.add(b),o.is3D?(b.rotation.x=-io/4,b.position.y=2):b.scale.y=1/1.35;const S=u(b,h,l.backing,-2),z=u(b,h,l.sealGlow,-1),T=u(b,ri(),l.seal,0);S.visible=z.visible=T.visible=n;const A=u(b,h,l.wave,1);o.is3D&&(A.position.z=12);const M=new ba(new So(1),new Ce({color:16773038,transparent:!0,depthWrite:!1}),18);M.geometry.addEventListener("dispose",()=>M.dispose()),M.frustumCulled=!1,M.renderOrder=6,i.add(M);const _=new Fo,k=new Z(0,1,0),R=new Z;return{root:i,duration:ca+.57+a,update(C){const I=C-ca,D=re(C/.24),H=Qe(1+I/.18)**2.8,X=re(C/.15)*(1-Qe((I-.3-a)/.25));if(d.position.y=m+8*D-(m+12)*H,d.rotation.y=.21+.24*(1-D),v.material.opacity=g.material.opacity=p.alpha.value=X,p.age.value=I,p.charge.value=re((C-.14)/.2)*(1-re(I/.14)),p.travel.value=I<0?H*1.8:1.8*(1-re(I/.13)),y.visible=p.travel.value>.01,b.visible=M.visible=w.visible=I>=0,I<0)return;const N=re(I/.34);p.impact.value=1-re((I-.035)/.13),p.echo.value=Math.max(0,1-Math.abs(I-t.intervalSec)/.08),w.visible=I<t.intervalSec+.08,T.scale.setScalar(c*(.84+.16*re(I/.09))),T.rotation.z=N*.15,S.scale.setScalar(T.scale.x*2.7),z.scale.copy(S.scale),z.rotation.z=T.rotation.z,A.visible=I<.36,A.scale.setScalar(c*(.72+s*N)),M.material.opacity=1-Qe((I-.12)/.29);for(let q=0;q<M.count;q++){const E=q*2.4,K=(.45+q%5*.18)*c;_.position.set(Math.cos(E)*K*N,4+I*(235+q%7*36-630*I),Math.sin(E)*K*N);const yt=K*3*(1-Qe(I/.34))**2/.34;R.set(Math.cos(E)*yt,235+q%7*36-1260*I,Math.sin(E)*yt),_.quaternion.setFromUnitVectors(k,R.normalize()),_.scale.set(1.15,2+16*(1-N),1.15),_.updateMatrix(),M.setMatrixAt(q,_.matrix)}M.instanceMatrix.needsUpdate=!0}}}const Qa=rt.degToRad,qs=[...Array.from({length:8},(t,o)=>{const e=o/7;return{x:9+e*15,y:9-e*13,z:-o*.35,angle:Qa(3-e*27),long:268-160*e**.85,wide:9-2*e,bow:20-24*e,late:e*.35}}),...Array.from({length:6},(t,o)=>{const e=o/5;return{x:7+e*9,y:12-e*15,z:2-o*.3,angle:Qa(9-e*34),long:136-74*e,wide:8.5-2*e,bow:9-12*e,late:.1+e*.3}})],ts=22,es=.5,ii=t=>Math.min(1,t/.16)**.7*(1-t)**.62,Zs=(t,o)=>t.bow*4*o*(1-o)*(.6+o*.4);function li(){const t=[],o=[],e=[],a=[],s=[];for(const n of[1,-1])qs.forEach((i,c)=>{for(let l=0;l<=ts;l++)for(const p of[-1,0,1]){const h=l/ts,u=t.length/3;t.push(h*i.long,Zs(i,h)+p*i.wide*ii(h),0),o.push(h,p),e.push(i.x,i.y,i.z),a.push(i.angle,i.late,n,c),l&&p>-1&&s.push(u-4,u-3,u,u-4,u,u-1)}});const r=new kt;return r.setAttribute("position",new tt(t,3)),r.setAttribute("uv",new tt(o,2)),r.setAttribute("root",new tt(e,3)),r.setAttribute("turn",new tt(a,4)),r.setIndex(s),r}const ci=`
  attribute vec3 root;
  attribute vec4 turn; // angle, how late, which wing, which blade
  uniform float spread;
  varying vec2 vUv;
  varying float vBlade;
  void main() {
    vUv = uv;
    vBlade = turn.w;
    float own = clamp((spread-turn.y*.45)/(1.-turn.y*.45),0.,1.);
    // a little past its place and back
    float e = 1.-exp(-5.5*own)*cos(own*6.6)*(1.-own);
    float a = mix(1.32,turn.x,e);
    vec2 p = position.xy*vec2(mix(.25,1.,e),mix(.5,1.,e));
    p = mat2(cos(a),sin(a),-sin(a),cos(a))*p + root.xy*e;
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p.x*turn.z,p.y,root.z,1.);
  }
`,ui=`
  uniform float spread, gone;
  varying vec2 vUv;
  varying float vBlade;
  ${Ta}
  float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  void main() {
    float u = vUv.x, v = abs(vUv.y);
    // breaks up in slanted splinters, from the tip
    float cell = hash(vec2(floor(u*26.+vUv.y*1.5),vBlade));
    float left = u + gone*1.5 - 1. + (cell-.5)*.36;
    if (gone > 0. && left > 0.) discard;
    float aa = fwidth(v);
    float body = 1.-smoothstep(1.-aa*1.5,1.,v);
    // each blade keeps a gold edge, so that they do not melt into one another
    float amount = mix(1.,.06,smoothstep(.34,.86,v));
    amount = mix(amount,.4,.6*smoothstep(.2,.0,u));
    amount = max(amount,gone > 0. ? smoothstep(-.10,0.,left) : 0.);
    vec4 c = lightOf(amount);
    gl_FragColor = vec4(c.rgb,body*smoothstep(0.,.12,spread)*.97);
  }
`;function fi(t,o){const e=new F,a={value:0},s={value:0},r=new j(li(),new at({uniforms:{spread:a,gone:s},vertexShader:ci,fragmentShader:ui,transparent:!0,depthWrite:!1,side:st}));r.frustumCulled=!1,r.renderOrder=3,e.add(r);const n=[];for(const c of[1,-1])qs.forEach((l,p)=>{const h=Math.round(l.long/17);for(let u=0;u<h;u++){const f=(u+.7)/(h+.4),d=(p*7.3+u*3.1+c)*.618,m=d-Math.floor(d),v=f*l.long,g=Zs(l,f)+(m-.5)*l.wide,x=Math.cos(l.angle),y=Math.sin(l.angle);n.push({from:new Z((l.x+v*x-g*y)*c,l.y+v*y+g*x,3),way:new Z(c*(10+34*m+20*f),26-78*m,(m-.5)*50),at:o+(1-f)/1.5*es,life:.55+.6*m,size:4+6.5*(1-m)})}});const i=Oa(n,t);return i.renderOrder=8,e.add(i),{group:e,update(c){a.value=c,s.value=Math.max(0,(t.value-o)/es),r.visible=c>0&&s.value<1.2,i.visible=s.value>0}}}const me={long:178,wide:66},Ao={x:me.long*2.5,z:me.wide*4.4},js=.96,{clamp:di,smoothstep:pi}=rt,ma=Math.PI*2,po=`
  uniform float drawn, open, shiver;
  float lidLong() { return max(1.,${me.long.toFixed(1)}*drawn); }
  // the ground is wrung as it opens: the line bends into an S
  float middle(float s) {
    float q = 1.-s*s;
    return q*(sin(s*2.7+.5)*13.*open + shiver*(grain(vec2(s*7.,clock*34.))-.5)*17.);
  }
  float lid(float s, float side) {
    float q = max(0.,1.-s*s);
    // at first only the middle parts
    float eye = pow(q,mix(3.2,1.,smoothstep(.16,.5,open)));
    float torn = (grain(vec2(s*6.3+side*3.7,side*5.+9.))-.5)*.50 + (grain(vec2(s*19.+side,side*3.+4.))-.5)*.24;
    return open*${me.wide.toFixed(1)}*eye*(side > 0. ? ${js.toFixed(2)} : 1.)*(1.+torn) + 2.6*sqrt(q)*(1.+shiver*.9);
  }
  vec3 holyFire(float heat) {
    vec3 c = mix(vec3(.10,.028,.004),vec3(1.,.42,.07),smoothstep(.10,.62,heat));
    return mix(c,vec3(1.,.95,.80),smoothstep(.60,1.,heat));
  }
`,hi=`
  varying vec2 vUv;
  uniform float purge;
  ${Wt}
  ${po}
  void main() {
    vec2 p = (vUv-.5)*vec2(${Ao.x.toFixed(1)},-${Ao.z.toFixed(1)});
    float s = p.x/lidLong();
    float in_ = clamp(s,-1.,1.);
    float side = p.y-middle(in_) > 0. ? 1. : -1.;
    float off = abs(p.y-middle(in_));
    float beyond = max(0.,abs(p.x)-lidLong());
    float d = lid(in_,side)-off-beyond*1.4; // > 0: inside
    float aa = max(.6,fwidth(off));
    float inside = smoothstep(-aa,aa,d)*step(abs(s),1.);

    // the lids glow where they tear, more so while it is still only a line
    float shut = 1.-smoothstep(.02,.35,open);
    float glow = exp(-max(-d,0.)/mix(7.,13.,shut))*(1.-inside);
    float lip = inside*(1.-smoothstep(1.,mix(4.5,9.,shut),d));
    // below the far lid the broken ground goes down a little way before it is lost in the dark
    float deep = (side < 0. ? d : 1e3)/max(6.,30.*open);
    float strata = grain(vec2(p.x*.045,deep*3.5))*.6+grain(vec2(p.x*.16,deep*9.))*.4;
    float wall = inside*(1.-smoothstep(.0,1.,deep))*(.35+.75*strata)*(1.-shut);

    // cracks run out from the lids
    float run = -d;
    float id = floor(p.x/21.+grain(vec2(run*.05,side*7.))*1.6);
    float across = abs(fract(p.x/21.+grain(vec2(run*.05,side*7.))*1.6)-.5)*21.;
    float reach = (20.+66.*hash21(vec2(id,side+3.)))*smoothstep(.1,.9,open)*(1.-in_*in_);
    float crack = (1.-smoothstep(.5,2.1,across*1.05+run/max(reach,1.)*1.6))*step(0.,run)*step(run,reach)*(1.-inside);
    float soot = (1.-inside)*exp(-max(run,0.)/26.)*.62*smoothstep(0.,.4,open);

    float heat = max(max(glow*1.02,lip*1.25),crack*(.98-.35*run/max(reach,1.)));
    vec3 lit = mix(fireColor(heat),holyFire(heat),purge);
    vec3 pit = mix(fireColor(.30+.55*wall),holyFire(wall*.5),purge)*wall;
    vec3 c = mix(lit,mix(pit,lit,max(lip,0.)),inside);
    float a = max(inside,max(soot,smoothstep(.25,.95,heat)));
    if (a*fade < .01) discard;
    gl_FragColor = vec4(c,a*fade);
  }
`,mi=`
  #define CLAW_VERTEX
  varying vec2 vUv;
  varying float vRoot;
  ${Wt}
  ${po}
  void main() {
    float u = uv.x;
    float side = u < .5 ? 1. : -1.;
    float s = side > 0. ? u*4.-1. : 3.-u*4.;
    float q = max(0.,1.-s*s);
    vUv = uv;
    vRoot = smoothstep(.0,.16,q);
    float tall = (side > 0. ? 24. : 52.)*(.40+.60*q)*smoothstep(.06,.7,open);
    vec3 p = vec3(s*lidLong(),1.5+uv.y*tall,middle(s)+side*(lid(s,side)*.97+uv.y*tall*.10));
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`,vi=`
  varying vec2 vUv;
  varying float vRoot;
  uniform float purge;
  ${Wt}
  ${po}
  void main() {
    float u = vUv.x, height = vUv.y;
    float d = max(tongue(vec2(u*46.,height),3.),tongue(vec2(u*69.+.34,height*1.45),14.));
    float a = coverage(d)*fade*vRoot;
    if (a < .01) discard;
    float fold = grain(vec2(u*64.,height*3.8-clock*4.));
    float lip = 1.-smoothstep(.025,.18,d);
    float heat = .12+.46*fold+lip*(.30+.34*fold)+.20*(1.-height)*(1.-height)+.12*bite;
    gl_FragColor = vec4(mix(fireColor(heat),holyFire(heat),purge),a*.86*(1.-smoothstep(.82,1.,height)));
  }
`;function gi(){const t=new L(1,1,180,1);return t.translate(.5,.5,0),t}function yi(){const t=[[-.5,.16],[-.3,-.05],[-.08,.1],[.14,-.1],[.36,.08],[.52,.02],[.44,.58],[.2,1.02],[-.16,.86],[-.44,.94]],o=[],e=([s,r])=>[s*.84,.12+r*.8];for(let s=0;s<t.length;s++){const r=t[s],n=t[(s+1)%t.length],i=e(r),c=e(n);o.push(0,0,.46,n[0],0,n[1],r[0],0,r[1]),o.push(r[0],0,r[1],n[0],0,n[1],c[0],-1,c[1],r[0],0,r[1],c[0],-1,c[1],i[0],-1,i[1])}const a=new kt;return a.setAttribute("position",new tt(o,3)),a.computeVertexNormals(),a}const wi=`
  varying vec3 vAt, vRest, vN;
  void main() {
    vRest = position;
    vec4 at = instanceMatrix*vec4(position,1.);
    vAt = at.xyz;
    vN = normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
    gl_Position = projectionMatrix*modelViewMatrix*at;
  }
`,xi=`
  varying vec3 vAt, vRest, vN;
  uniform float purge;
  ${Wt}
  ${po}
  void main() {
    float s = clamp(vAt.x/lidLong(),-1.,1.);
    vec3 in_ = normalize(vec3(0.,-.55,middle(s)-vAt.z+.001));
    float faces = max(0.,dot(normalize(vN),in_));
    float near = exp(-abs(vAt.z-middle(s))/75.);
    float rough = grain(vRest.xz*5.+vAt.x*.03);
    vec3 stone = vec3(.021,.022,.040)*(.45+.75*max(0.,vN.y)+.35*rough);
    float edge = (1.-smoothstep(.0,.16,vRest.z+.06*rough))*step(.5,vN.y);
    float heat = faces*(.55+.55*rough)*(.4+near) + edge*.80;
    vec3 lit = mix(fireColor(heat),holyFire(heat),purge);
    gl_FragColor = vec4(stone+lit*min(1.,heat*1.3),fade);
  }
`,wo=26,Zo=54,At=t=>{const o=Math.sin(t*127.1+31.7)*43758.5453;return o-Math.floor(o)},bi=`
  varying vec2 vUv;
  uniform float grown, hot, purge, front;
  uniform vec2 reachOf;
  ${Wt}
  ${po}
  void main() {
    vec2 p = vUv*2.-1.;
    if (-p.y*reachOf.y > front) discard; // the floor ends here
    float r = length(p);
    float a = atan(p.y,p.x)/${ma.toFixed(5)}*13.;
    a += (grain(vec2(r*7.,floor(a+.5)*3.))-.5)*.62;
    float id = mod(floor(a+.5),13.);
    float off = abs(a-floor(a+.5))*r*${(ma/13).toFixed(4)};
    float reach = grown*(.45+.55*hash21(vec2(id,5.)));
    float w = .030*(1.-r/max(reach,.001));
    float aa = fwidth(r)*.7;
    float crack = smoothstep(-aa,aa,w-off)*step(r,reach);
    float core = smoothstep(-aa,aa,w*.45-off)*step(r,reach);
    float heat = core*(.35+.85*hot)+.2*crack;
    gl_FragColor = vec4(mix(fireColor(heat),holyFire(heat),purge),crack*fade*.95);
  }
`,Xs=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;function Mi(t,o){const e=new F,a=(p,h,u)=>{const f=new j(p,h);return f.frustumCulled=!1,f.renderOrder=u,e.add(f),f},s=a(new L(Ao.x,Ao.z),new at({uniforms:{...t},vertexShader:Xs,fragmentShader:hi,transparent:!0,depthWrite:!1}),-5);s.rotation.x=-Math.PI/2,s.position.y=1.2;const r=a(gi(),new at({uniforms:{...t},vertexShader:mi,fragmentShader:vi,transparent:!0,depthWrite:!1,side:st}),1),n=new at({uniforms:{...t},vertexShader:wi,fragmentShader:xi,transparent:!0,side:st});n.userData.graspDepth=!0;const i=new ba(yi(),n,wo+Zo);i.geometry.addEventListener("dispose",()=>i.dispose()),i.frustumCulled=!1,i.renderOrder=0,e.add(i);const c=o.flatMap((p,h)=>Array.from({length:p.count},(u,f)=>{const d=h*40+f,m=At(d)*ma;return{at:p.at,x:p.x+(At(d+7)-.5)*p.wide,z:p.z+Math.sin(m)*12,vx:Math.cos(m)*p.force*(.35+At(d+1)),vz:Math.sin(m)*p.force*(.35+At(d+2)),vy:p.force*(1.5+At(d+3)*1.5),size:5+At(d+4)*9,spin:4+At(d+5)*9}})).slice(0,Zo),l=new Fo;return l.rotation.order="YXZ",{group:e,update(p){const h=t.open.value;r.visible=h>.05,s.visible=t.drawn.value>.001;for(let u=0;u<wo;u++){const f=u%2?1:-1,d=Math.floor(u/2),m=wo/2,v=(d+.5)/m*1.84-.92+(At(u)-.5)*.05,g=1-v*v,x=g*Math.sin(v*2.7+.5)*13*h,y=h*me.wide*g*(f>0?js:1),w=(24+22*At(u+50))*(.55+.45*g)*(f>0?.8:1),b=pi(h,.1+.25*(1-g),.75+.2*At(u+9)),S=b*(.34+.42*At(u+20))*(f>0?.72:1)+.035*Math.sin(p*23+u*2.1)*b*t.bite.value,z=Math.sin(S),T=Math.cos(S);l.position.set(v*me.long,2+z*w,x+f*(y+w*(1-T)-2)),l.rotation.set(S,f>0?0:Math.PI,0),l.rotation.y+=(At(u+30)-.5)*.5*b,l.scale.set(me.long*2/m*(.92+.3*At(u+40)),9*b+.01,w).multiplyScalar(b>.02?1:0),l.updateMatrix(),i.setMatrixAt(u,l.matrix)}for(let u=0;u<Zo;u++){const f=c[u],d=f?p-f.at:-1,m=f?4+f.vy*d-620*d*d:0;f&&d>0&&m>-2?(l.position.set(f.x+f.vx*d,m,f.z+f.vz*d),l.rotation.set(f.spin*d,u,f.spin*.7*d),l.scale.set(f.size,f.size*.6,f.size)):l.scale.setScalar(0),l.updateMatrix(),i.setMatrixAt(wo+u,l.matrix)}i.instanceMatrix.needsUpdate=!0}}}function Si(t,o,e,a){const s={value:0},r={value:0},n=new j(new L,new at({uniforms:{...t,grown:s,hot:r,front:{value:a},reachOf:{value:new Po(o,e)}},vertexShader:Xs,fragmentShader:bi,transparent:!0,depthWrite:!1}));return n.rotation.x=-Math.PI/2,n.scale.set(o*2,e*2,1),n.renderOrder=-6,{mesh:n,grown:s,hot:r}}const ki=t=>{const o=di(t,0,1);return 1-Math.exp(-5.2*o)*Math.cos(o*8.2)*(1-o)},os=([t,o,e])=>{const a=Math.hypot(t,o,e);return[t/a,o/a,e/a]},xo=(t,o,e,a,s)=>({base:t,dir:os(o),axis:os(e),lengths:a,radii:s}),Ae=[xo([35,1,-14],[1,0,-.24],[.24,0,1],[22,19,23],[6.4,5.2,4.2,2.2]),xo([39,2,0],[1,0,0],[0,0,1],[25,21,26],[6.7,5.4,4.4,2.2]),xo([35,1,14],[1,0,.26],[-.26,0,1],[22,19,24],[6.4,5.2,4.2,2.2]),xo([12,-1,13],[.62,-.12,.8],[-.62,.45,.62],[18,17,21],[6.6,5.2,4.2,2.2])],ae=Ae.length,le={y:8.5,z:11.5},as=40,zi=`
  attribute vec4 joint;
  uniform vec3 pivots[${ae*3}];
  uniform vec3 axes[${ae}];
  uniform vec3 curls[${ae}];
  vec3 spin(vec3 v, vec3 k, float a) {
    float c = cos(a), s = sin(a);
    return v*c + cross(k,v)*s + k*dot(k,v)*(1.-c);
  }
  void bend(inout vec3 p, inout vec3 n) {
    int f = int(joint.x+.5);
    for (int j = 2; j >= 0; j--) {
      float a = -curls[f][j]*joint[j+1];
      vec3 pivot = pivots[f*3+j];
      p = pivot + spin(p-pivot,axes[f],a);
      n = spin(n,axes[f],a);
    }
  }
`,Ks=(t,o)=>{const e=t.lengths.slice(0,o).reduce((a,s)=>a+s,0);return new Z(...t.base).addScaledVector(new Z(...t.dir),e)},lo=Ae.flatMap(t=>[0,1,2].map(o=>Ks(t,o))),Pa=Ae.map(t=>new Z(...t.axis));function _i(t,o,e,a){const s=Ae[t];a.copy(Ks(s,3)).addScaledVector(new Z(...s.dir),-0);for(let r=2;r>=0;r--)a.sub(lo[t*3+r]).applyAxisAngle(Pa[t],-o.getComponent(r)).add(lo[t*3+r]);return a}function Ci(t,o,e){const a=o[0];for(let s=2;s>=0;s--)t.sub(lo[a*3+s]).applyAxisAngle(Pa[a],-e[a].getComponent(s)*o[s+1]).add(lo[a*3+s]);return t}const Ti=(t,o,e)=>{const a=Math.max(e-Math.abs(t-o),0)/e;return Math.min(t,o)-a*a*e*.25};function ss(t,o,e){const a=Math.min(1,Math.max(0,t/as)),s=le.y+1.2*Math.sin(a*Math.PI)-1.4*a,r=le.z+9.5*a**.8,n=Math.max(0,t-as+6);let i=(Math.hypot(o/s,e/r,n/8)-1)*Math.min(s,r),c=1,l=1/0;for(let p=0;p<Ae.length;p++){const{base:h,dir:u,lengths:f,radii:d}=Ae[p],m=t-h[0],v=o-h[1],g=e-h[2],x=m*u[0]+v*u[1]+g*u[2],y=f[0]+f[1]+f[2],w=Math.min(y,Math.max(0,x));let b;w<f[0]?b=rt.lerp(d[0],d[1],w/f[0]):w<f[0]+f[1]?b=rt.lerp(d[1],d[2],(w-f[0])/f[1]):b=rt.lerp(d[2],d[3],(w-f[0]-f[1])/f[2]);for(const z of[f[0],f[0]+f[1]])b+=.9*Math.exp(-(((w-z)/3.4)**2));const S=Math.hypot(m-u[0]*w,v-u[1]*w,g-u[2]*w)-b;S<l&&(l=S,c=p),i=Ti(i,S,6)}return[i,c]}let jo=null;function Ys(){if(jo)return jo;const t=1.7,o=[-4,-17,-37],e=[122,34,106].map(d=>Math.ceil(d/t)+1),[a,s,r]=e,n=new Float32Array(a*s*r),i=(d,m,v)=>d+a*(m+s*v);for(let d=0;d<r;d++)for(let m=0;m<s;m++)for(let v=0;v<a;v++)n[i(v,m,d)]=ss(o[0]+v*t,o[1]+m*t,o[2]+d*t)[0];const c=[],l=[],p=[],h=new Int32Array(a*s*r).fill(-1);for(let d=0;d<r-1;d++)for(let m=0;m<s-1;m++)for(let v=0;v<a-1;v++){let g=0,x=0,y=0,w=0;for(let D=0;D<8;D++)for(const H of[1,2,4]){if(D&H)continue;const X=D|H,N=n[i(v+(D&1),m+(D>>1&1),d+(D>>2))],q=n[i(v+(X&1),m+(X>>1&1),d+(X>>2))];if(N<0==q<0)continue;const E=N/(N-q);x+=(D&1)+(H===1?E:0),y+=(D>>1&1)+(H===2?E:0),w+=(D>>2)+(H===4?E:0),g++}if(!g)continue;h[i(v,m,d)]=c.length/3;const b=new Z(o[0]+(v+x/g)*t,o[1]+(m+y/g)*t,o[2]+(d+w/g)*t),S=ss(b.x,b.y,b.z)[1],{base:z,dir:T,lengths:A}=Ae[S],M=new Z(...z),_=new Z(...T),k=b.clone().sub(M).dot(_),R=A[0]+A[1],C=R+A[2];if(k>R){const D=Math.min(1,(k-R)/(A[2]+2.2)),H=M.clone().addScaledVector(_,k);b.sub(H).multiplyScalar(1-D**1.6).add(H.addScaledVector(_,(C-R-2.2)*.12*D*D))}c.push(b.x,b.y,b.z);const I=D=>rt.smoothstep(k,D-4.5,D+4.5);l.push(S,I(0),I(A[0]),I(R))}const u=(d,m,v,g,x)=>{Math.min(d,m,v,g)<0||[d,m,v,g].some(y=>c[y*3]<0)||(x?p.push(d,v,m,d,g,v):p.push(d,m,v,d,v,g))};for(let d=1;d<r-1;d++)for(let m=1;m<s-1;m++)for(let v=1;v<a-1;v++){const g=n[i(v,m,d)]<0;g!==n[i(v+1,m,d)]<0&&u(h[i(v,m-1,d-1)],h[i(v,m,d-1)],h[i(v,m,d)],h[i(v,m-1,d)],!g),g!==n[i(v,m+1,d)]<0&&u(h[i(v-1,m,d-1)],h[i(v-1,m,d)],h[i(v,m,d)],h[i(v,m,d-1)],!g),g!==n[i(v,m,d+1)]<0&&u(h[i(v-1,m-1,d)],h[i(v,m-1,d)],h[i(v,m,d)],h[i(v-1,m,d)],!g)}const f=new kt;return f.setAttribute("position",new tt(c,3)),f.setAttribute("joint",new tt(l,4)),f.setIndex(p),f.computeVertexNormals(),jo=f}function Ai(t){const o=Ys(),e=o.getAttribute("position"),a=o.getAttribute("joint"),s=e.count/t;return Array.from({length:t},(r,n)=>{const i=Math.floor((n+.5)*s),c=new Z().fromBufferAttribute(e,i),l=[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)];return{along:c.x,at:p=>Ci(c.clone(),l,p)}})}const Oi=`
  ${zi}
  varying vec3 vRest, vNormal, vEye;
  void main() {
    vRest = position;
    vec3 p = position, n = normal;
    bend(p,n);
    vec4 eye = modelViewMatrix * vec4(p,1.);
    vEye = -eye.xyz;
    vNormal = normalMatrix * n;
    gl_Position = projectionMatrix * eye;
  }
`,Js=`
  varying vec3 vRest, vNormal, vEye;
  uniform float purge, tipsFirst;
  #ifdef ARM
  varying float lit_;
  #endif
  ${Wt}
  void main() {
    float torn = grain(vRest.xz*.21 + vRest.y*.17);
    // the cloth ends in rags at the wrist, and burns from there
    float whole = fade*1.5 - .25 - torn*.6 + (vRest.x-40.)*mix(.004,-.007,tipsFirst);
    #ifndef ARM
    if (vRest.x < 1.5+torn*6.) discard;
    #endif
    if (whole < 0.) discard;

    float rim = pow(1.-abs(dot(normalize(vNormal),normalize(vEye))),1.5);
    #ifdef ARM
    // lit again from below, where it comes out of the rift
    float away = .16 + .55*lit_;
    #else
    float away = smoothstep(14.,82.,length(vRest-vec3(25.,0.,2.)));
    #endif
    // slanted windings, each lying over the next
    float wind = (vRest.x + .5*vRest.z + (grain(vRest.zx*.13)-.5)*7.)/11.;
    float turn = floor(wind), e = fract(wind);
    float gap = .34*step(.42,hash21(vec2(turn,7.)))*(1.-smoothstep(18.,40.,vRest.x));
    bool inside = !gl_FrontFacing;
    if (!inside && e > 1.-gap*smoothstep(.25,.6,grain(vec2(turn*3.1,vRest.z*.16)))) discard;

    float smoke = grain(vRest.xz*.12 + vec2(-clock*1.7,vRest.y*.2));
    float lip = 1.-smoothstep(.0,.16,e);
    float under = smoothstep(.72,1.,e);
    float light = .5+.5*normalize(vNormal).y;
    float heat = -.02 + .50*rim + .34*away + .24*smoke*(.25+.75*away) + .12*light + lip*(.07+.16*max(rim,away)) - .18*under + .12*bite;
    float a = mix(.96,.72,clamp(max(rim,away*.8),0.,1.));
    if (inside) {
      heat = .02 + .20*rim*smoothstep(26.,0.,vRest.x) + .08*smoke;
      a = .93;
    }
    vec3 color = fireColor(heat);
    float ember = (1.-smoothstep(0.,.13,whole))*(1.-smoothstep(.85,1.,fade));
    color = mix(color,fireColor(1.05),ember);
    // from the fingers down
    float holy = smoothstep(0.,.35,purge*1.5-(1.-vRest.x/105.)+(torn-.5)*.3);
    // white inside, gold where it ends and in the folds
    vec3 lit = mix(vec3(1.,.96,.84),vec3(1.,.52,.12),clamp(smoothstep(.06,.5,rim)+.75*under+.35*smoke-.10*light,0.,1.));
    color = mix(color,inside ? vec3(.80,.36,.08) : lit,holy);
    // a bright front runs ahead of it, so that green and gold never mix to grey
    color = mix(color,vec3(1.,.86,.55),4.*holy*(1.-holy));
    gl_FragColor = vec4(color,a);
  }
`,Qs=4,ns=44,eo=6,Ui=.2;function Pi(){const t=[],o=[],e=[];for(let s=0;s<Qs;s++)for(let r=0;r<=ns;r++)for(const n of[-1,1]){const i=t.length/3;t.push(s,n,0),o.push(r/ns,n*.5+.5),r&&n>0&&e.push(i-3,i-2,i,i-3,i,i-1)}const a=new kt;return a.setAttribute("position",new tt(t,3)),a.setAttribute("uv",new tt(o,2)),a.setIndex(e),a}const Fi=`
  uniform mat4 past[${eo}];
  uniform float clock, loose;
  varying vec2 vUv;
  varying float vStrip;
  vec3 line(float s, float id) {
    float turn = id*${(Math.PI*2/Qs).toFixed(4)} + s*(4.3+id*.6) + clock*.5*s;
    float open = s*s*(3.-2.*s);
    float r = 1. + open*(1.7+.45*sin(id*2.3)+loose*1.3);
    float wave = sin(clock*4.2 + s*8. + id*2.1)*s;
    return vec3(7.-s*(38.+id*7.+loose*20.), (cos(turn)*r+wave*.22)*${le.y.toFixed(1)}*1.12, (sin(turn)*r+wave*.16)*${le.z.toFixed(1)}*1.05);
  }
  void main() {
    vUv = uv;
    vStrip = position.x;
    float s = uv.x;
    vec3 p = line(s,position.x);
    float w = 8.6*(1.-.45*s)*sqrt(max(0.,1.-pow(s,4.)));
    p += position.y*w*normalize(vec3(1.,.28*sin(s*6.+position.x),.28*cos(s*5.)));
    float at = s*float(${eo-1});
    int k = min(int(at),${eo-2});
    vec3 q = mix((past[k]*vec4(p,1.)).xyz,(past[k+1]*vec4(p,1.)).xyz,at-float(k));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q,1.);
  }
`,Ii=`
  varying vec2 vUv;
  varying float vStrip;
  uniform float purge;
  ${Wt}
  void main() {
    float s = vUv.x, across = abs(vUv.y*2.-1.);
    float n = grain(vec2(s*9.+vStrip*5.,vUv.y*2.2)-vec2(clock*1.1,0.));
    float whole = fade*1.6 - .3 - n*.6 - s*.25*(1.-fade);
    float worn = 1.06 - across - (n-.35)*.5*smoothstep(.35,1.,s);
    float d = min(whole,worn);
    if (d < 0.) discard;
    float heat = .30 + .26*smoothstep(.45,1.,across) + .22*s + .26*n + .10*bite;
    if (!gl_FrontFacing) heat = heat*.55;
    vec3 color = mix(fireColor(heat),mix(vec3(1.,.95,.80),vec3(1.,.52,.12),smoothstep(.35,.95,across)),smoothstep(.55,1.,purge));
    gl_FragColor = vec4(color,coverage(d)*mix(.94,.42,smoothstep(.3,1.,s)));
  }
`,Di=`
  uniform vec3 way[4];
  uniform vec3 thumb;
  uniform float scale;
  varying vec3 vRest, vNormal, vEye;
  varying float lit_;
  void main() {
    float k = position.x, a = position.y, h = 1.-k;
    vec3 c = h*h*h*way[0]+3.*h*h*k*way[1]+3.*h*k*k*way[2]+k*k*k*way[3];
    vec3 t = normalize(h*h*(way[1]-way[0])+2.*h*k*(way[2]-way[1])+k*k*(way[3]-way[2])+vec3(0.,.001,0.));
    vec3 side = normalize(thumb-t*dot(thumb,t));
    vec3 up = cross(side,t);
    // it thickens toward the root, with a bony elbow on the way
    float r = scale*(mix(1.5,.93,smoothstep(0.,1.,k))+.20*exp(-pow((k-.50)/.09,2.)));
    vec2 o = vec2(cos(a)*${le.y.toFixed(1)},sin(a)*${le.z.toFixed(1)});
    vec3 p = c+(up*o.x+side*o.y)*r;
    float long_ = length(way[3]-way[2])+length(way[2]-way[1])+length(way[1]-way[0]);
    vRest = vec3(-h*long_/scale*.85+7.,o.x,o.y);
    lit_ = 1.-smoothstep(4.,95.,p.y);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vEye = -eye.xyz;
    vNormal = normalMatrix*normalize(up*cos(a)/${le.y.toFixed(1)}+side*sin(a)/${le.z.toFixed(1)});
    gl_Position = projectionMatrix*eye;
  }
`,Ke={rows:36,sides:22};function Ri(){const t=[],o=[];for(let a=0;a<=Ke.rows;a++)for(let s=0;s<=Ke.sides;s++){const r=t.length/3,n=Ke.sides+1;t.push(a/Ke.rows,s/Ke.sides*Math.PI*2,0),a&&s&&o.push(r-n-1,r-n,r,r-n-1,r,r-1)}const e=new kt;return e.setAttribute("position",new tt(t,3)),e.setIndex(o),e}function Ei(t,o,e){const a=[o.clone(),new Z,new Z,new Z],s=new Z,r=new Z,n=new at({defines:{ARM:""},uniforms:{purge:{value:0},tipsFirst:{value:0},...t,way:{value:a},thumb:{value:s},scale:{value:e}},vertexShader:Di,fragmentShader:Js,transparent:!0,side:st});n.userData.graspDepth=!0;const i=new j(Ri(),n);return i.frustumCulled=!1,i.renderOrder=2,{mesh:i,update(c){const l=c.elements;r.set(l[0],l[1],l[2]).normalize(),s.set(l[8],l[9],l[10]).normalize(),a[3].set(l[12],l[13],l[14]).addScaledVector(r,7*e);const p=a[3].distanceTo(o);a[1].set(o.x,o.y+p*.5,o.z),a[2].copy(a[3]).addScaledVector(r,-p*.42),a[2].y=Math.max(a[2].y,24)}}}function tn(t){const o=new F,e=Array.from({length:ae},()=>new Z),a=Array.from({length:eo},()=>new We),s={value:0},r={purge:{value:0},tipsFirst:{value:0},...t},n=(c,l,p)=>{l.userData.graspDepth=!0;const h=new j(c,l);return h.frustumCulled=!1,h.renderOrder=p,o.add(h),h},i=n(Ys(),new at({uniforms:{...r,pivots:{value:lo},axes:{value:Pa},curls:{value:e}},vertexShader:Oi,fragmentShader:Js,transparent:!0,side:st}),3);return i.matrixAutoUpdate=!1,n(Pi(),new at({uniforms:{...r,past:{value:a},loose:s},vertexShader:Fi,fragmentShader:Ii,transparent:!0,side:st}),2),{group:o,update(c,l,p){i.matrix.copy(c(0)),i.matrixWorldNeedsUpdate=!0,a.forEach((h,u)=>h.copy(c(u/(eo-1)*Ui))),l.forEach((h,u)=>e[u].copy(h)),s.value=p}}}const{tear:Ht,grab:Et,fist:_t,cross:it}=_n,{clamp:Rt,smoothstep:ft,degToRad:Xo}=rt,en=2.365,ht=-34,qt={x:2,z:18},rs=1.85,is=200,$i=38,on=.55,Ko=it-ca-on,wt={from:it+.02,sec:2.1,full:.82,none:.02,bow:.8},Gi=t=>t<wt.from?1:Math.max(0,rt.lerp(wt.full,wt.none,Rt((t-wt.from)/wt.sec,0,1)**wt.bow)),Nt=wt.from+wt.sec,Li=it-.18,Dt=t=>t*t*(3-2*t),jt=t=>1-(1-t)**3,ls=t=>t**2.6,Yo=[{t:0,x:0,y:-275,z:ht-6,yaw:90,pitch:92,roll:-6,curl:.3,fist:0,ease:Dt},{t:Ht-.02,x:0,y:-258,z:ht-6,yaw:90,pitch:92,roll:-6,curl:.3,fist:0,ease:Dt},{t:Ht+.26,x:-6,y:-98,z:ht-14,yaw:92,pitch:80,roll:-8,curl:.26,fist:0,ease:jt},{t:Et,x:0,y:-14,z:ht-22,yaw:86,pitch:33,roll:0,curl:.6,fist:0,ease:ls},{t:Et+.1,x:0,y:-20,z:ht-20,yaw:86,pitch:30,roll:0,curl:.68,fist:0,ease:jt},{t:Et+.4,x:2,y:-7,z:ht-12,yaw:88,pitch:36,roll:5,curl:.84,fist:0,ease:Dt},{t:Et+.68,x:-18,y:-4,z:ht,yaw:116,pitch:70,roll:24,curl:.4,fist:0,ease:Dt},{t:Et+.9,x:16,y:-2,z:ht,yaw:62,pitch:80,roll:-26,curl:.3,fist:0,ease:Dt},{t:_t-.3,x:-4,y:0,z:ht,yaw:90,pitch:96,roll:-48,curl:.2,fist:.94,ease:Dt},{t:_t-.13,x:-4,y:2,z:ht-4,yaw:82,pitch:112,roll:-76,curl:.2,fist:1,ease:Dt},{t:_t,x:-14,y:2,z:2,yaw:76,pitch:25,roll:-90,curl:.2,fist:1,ease:ls},{t:_t+.07,x:-14,y:4,z:0,yaw:76,pitch:33,roll:-86,curl:.2,fist:1,ease:jt},{t:_t+.2,x:-14,y:2,z:2,yaw:76,pitch:25,roll:-90,curl:.2,fist:.98,ease:Dt},{t:it-.03,x:-14,y:3,z:0,yaw:77,pitch:28,roll:-88,curl:.22,fist:.94,ease:Dt},{t:it+.05,x:-10,y:-6,z:-2,yaw:78,pitch:21,roll:-84,curl:.2,fist:.9,ease:jt},{t:it+.26,x:0,y:-2,z:ht+6,yaw:96,pitch:86,roll:-14,curl:-.1,fist:0,ease:jt},{t:it+.62,x:6,y:0,z:ht+2,yaw:78,pitch:98,roll:12,curl:.52,fist:0,ease:Dt},{t:it+1.1,x:-8,y:-6,z:ht+2,yaw:104,pitch:90,roll:-12,curl:.66,fist:0,ease:Dt},{t:Nt,x:2,y:-34,z:ht,yaw:86,pitch:99,roll:4,curl:.95,fist:.1,ease:Dt}],Vi=["x","y","z","yaw","pitch","roll","curl","fist"],cs={};function an(t){const o=Rt(t,0,Nt),e=Math.max(1,Yo.findIndex(n=>n.t>=o)),a=Yo[e-1],s=Yo[e],r=s.ease(Rt((o-a.t)/(s.t-a.t),0,1));for(const n of Vi)cs[n]=a[n]+(s[n]-a[n])*r;return cs}const sn=t=>.75*ft(t,Et+.06,Et+.2)*(1-ft(t,Et+.45,Et+.6))+1.5*ft(t,_t-.48,_t-.25)*(1-ft(t,_t-.12,_t-.05))+.8*ft(t,_t+.12,_t+.3)*(1-ft(t,it-.1,it))+1.5*ft(t,it,it+.06)*(1-ft(t,it+.3,Nt-.5)),bo=new Z,Jo=new Z,us=new Z,Bi=new Z;function va(t,o){const e=Math.max(0,t),a=an(e),s=sn(e),r=Xo(a.yaw+Math.sin(e*43)*1.1*s),n=Xo(a.pitch+Math.sin(e*51+1)*1.1*s),i=Xo(a.roll+Math.sin(e*37+2)*2.2*s);return bo.set(Math.cos(n)*Math.cos(r),Math.sin(n),Math.cos(n)*Math.sin(r)),Jo.set(-Math.sin(n)*Math.cos(r),Math.cos(n),-Math.sin(n)*Math.sin(r)).applyAxisAngle(bo,i),us.crossVectors(bo,Jo),o.makeBasis(bo,Jo,us).scale(Bi.setScalar(en)),o.setPosition(a.x+Math.sin(e*47)*2*s,a.y+Math.sin(e*59+1)*1.6*s,a.z)}function nn(t,o){const e=Math.max(0,t),{curl:a,fist:s}=an(e),r=sn(e);o.forEach((n,i)=>{const c=i===ae-1,l=(a+(Math.sin(e*5.3+i*1.9)*.07+(i-1)*.05)*(1-s))*(c?.6:1)+Math.sin(e*61+i*2.3)*.035*r,p=c?.62:1;n.set(l*.5+s*1.3*p,l*1.1+s*1.55*p,l*.9+s*.95*p)})}const rn=()=>Array.from({length:ae},()=>new Z),Qt=t=>{const o=Math.sin(t*91.7+13.3)*43758.5453;return o-Math.floor(o)},Wi=560;let Qo=null;function Ni(){if(Qo)return Qo;const t=new We,o=rn();return Qo=Ai(Wi).map(({along:e,at:a},s)=>{const r=Rt((.25+Qt(s)*.6+(e-40)*.007)/1.5,wt.none,wt.full),n=wt.from+((wt.full-r)/(wt.full-wt.none))**(1/wt.bow)*wt.sec+.12*Qt(s+50);va(n,t),nn(n,o);const i=Qt(s+500)*Math.PI*2,c=14+46*Qt(s+900);return{from:a(o).applyMatrix4(t),way:new Z(Math.cos(i)*c,46+120*Qt(s+300),Math.sin(i)*c),at:n-.05,life:.7+.9*Qt(s+700),size:2.6+6.4*Qt(s+200)**2}})}const Hi=`
  uniform float front, power;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv*2.-1.;
    float r = length(p), a = atan(p.y,p.x);
    float d = front-r;
    float aa = fwidth(r);
    float crest = smoothstep(-aa,aa,d)*(1.-smoothstep(.010,.034,d));
    float rays = .5+.5*sin(a*36.+sin(a*11.)*2.);
    float wash = step(0.,d)*exp(-max(d,0.)*26.)*(.5+.4*rays);
    float second = smoothstep(-aa,aa,d-.15)*(1.-smoothstep(.155,.168,d));
    gl_FragColor = lightOf((crest+wash+second*.55)*power*(1.-smoothstep(.93,1.,r)));
  }
`,qi=330,fs=[{count:20,from:.05,reach:255},{count:16,from:.17,reach:190},{count:12,from:.3,reach:120}],ds=1.9,Zi=[{at:Ht+.04,x:0,z:ht,count:16,force:105,wide:me.long*1.3},{at:Et,x:0,z:70,count:11,force:80,wide:130},{at:_t,x:0,z:80,count:18,force:130,wide:100},{at:Ht-.4,x:0,z:ht,count:4,force:42,wide:120},{at:Ht-.16,x:0,z:ht,count:5,force:62,wide:190}];function ji(t,o,e){const a=new F;a.position.set(t.x,-t.y,0);const s={value:0},r={value:0},n={value:0},i={clock:s,bite:r,purge:n,fade:{value:1},tipsFirst:{value:1}},c={clock:s,bite:r,purge:{value:0},fade:{value:1},drawn:{value:0},open:{value:0},shiver:{value:0}},l=Mi(c,Zi.map(k=>({...k,z:k.z-ht})));l.group.position.z=ht,a.add(l.group);const p=[{z:92,wide:120,deep:90},{z:78,wide:330,deep:230}].map(({z:k,wide:R,deep:C},I)=>{const D=Si(c,R,C,e-k);return D.mesh.position.set(0,1.6+I*.2,k),D});a.add(...p.map(k=>k.mesh));const h=tn(i);a.add(h.group);const u=Ei(i,new Z(0,-80,ht),en);a.add(u.mesh);const f=Oa(Ni(),s);f.renderOrder=8,a.add(f);const d=Hs({x:0,y:0,hitbox:{shape:"ellipse",rangeX:t.radius*.8,halfZ:t.radius*.6,offsetX:0},intervalSec:.14,targetHeight:0},o,{size:rs,height:is,stands:Nt-it-.45,spread:.75,seal:!1}),m=new F;m.position.set(qt.x,0,qt.z),m.add(d.root),a.add(m);const v=fi(s,Li),g=is+8+100*.68*.8*rs;v.group.position.set(qt.x,g,qt.z-10),v.group.scale.setScalar(.86),a.add(v.group);const x={value:0},y=$s(t.radius,x,s);y.position.set(qt.x,2.4,qt.z),a.add(y);const w={color:Ls,radius:t.radius,power:0},b={value:0},S={value:0},z=new j(new L,oe(Hi,{front:b,power:S}));z.rotation.x=-Math.PI/2,z.position.set(qt.x,5,qt.z),z.scale.setScalar(qi*2),z.renderOrder=1,a.add(z);const T=Is(fs.reduce((k,R)=>k+R.count,0));T.renderOrder=6,T.position.set(qt.x,0,qt.z),a.add(T);const A=new Fo;A.rotation.order="YXZ";const M=rn(),_=new We;return{root:a,duration:Nt+1.1,lift:0,floorLight:w,update(k,R){this.lift=ft(k,Ko-.2,Ko+.3)*(1-ft(k,it-.14,it+.5)),s.value=k,r.value=Math.max(Math.exp(-Math.abs(k-Ht)*9),Math.exp(-Math.abs(k-Et)*10),Math.exp(-Math.abs(k-_t)*8)),n.value=ft(k,it-.02,it+.45),i.fade.value=Gi(k),c.drawn.value=jt(Rt(k/.3,0,1));const C=Rt((k-.35)/(Ht-.35),0,1);c.shiver.value=(.12*ft(k,.2,.4)+1.5*C**2.2)*(1-ft(k,Ht+.02,Ht+.16));const I=.1*ft(k,.35,.7)+.09*C**2+.022*Math.sin(k*57)*C**2,D=ki((k-Ht)/.5),H=ft(k,it+1,Nt-.1);c.open.value=(I*(1-Math.min(1,D))+D)*(1-H)*(1+.05*Math.sin(k*2.6)),c.purge.value=ft(k,it,it+.4),c.fade.value=1-ft(k,Nt-.15,Nt+.25),l.group.visible=c.fade.value>0,l.group.visible&&l.update(k),p.forEach(({mesh:we,grown:xe,hot:Ne},He)=>{const qe=He?_t:Et;xe.value=jt(Rt((k-qe)/.16,0,1))*(1-ft(k,it,it+.3)),we.visible=xe.value>.001,Ne.value=Math.exp(-Math.max(0,k-qe)*2.6)});const X=k>Ht-.02&&k<Nt;h.group.visible=u.mesh.visible=X,X&&(nn(k,M),u.update(va(k,_)),h.update(we=>va(k-we,_),M,-.75+.5*r.value)),f.visible=k>wt.from-.1;const N=k-Ko,q=N<.3?N:Math.max(.3,N-on);d.root.visible=N>=0,N>=0&&d.update(q,R);const E=$i*(1-jt(Rt(N/.75,0,1)));d.root.position.y=-E,v.group.position.y=g-E,v.update(Rt((N-.1)/.42,0,1));const K=k-it;if(x.value=jt(Rt(K/.4,0,1))*(1-ft(k,Nt-.25,Nt+.25)),y.visible=x.value>.001,w.radius=t.radius*Gs(x.value),w.power=ft(x.value,0,.35),z.visible=K>0&&K<.75,b.value=jt(Rt(K/.75,0,1)),S.value=1-ft(K,.3,.75),T.visible=K>0&&K<ds+.4,!T.visible)return;let yt=0;for(const[we,xe]of fs.entries())for(let Ne=0;Ne<xe.count;Ne++,yt++){const He=Qt(yt+40),qe=Qt(yt+80),Ft=Rt((K-xe.from)/(ds*(.8+.2*He)),0,1),Go=(Ne+(He-.5)*.5+we*.37)/xe.count*Math.PI*2,Ga=26+(xe.reach*(.88+.24*qe)-26)*(1-(1-Ft)**3.2),gn=9+74*(.6+.6*qe)*Math.sin(Math.PI*Math.min(1,Ft*1.02)**.55)*(1-Ft*.35);A.position.set(Math.cos(Go)*Ga,gn,Math.sin(Go)*Ga),A.rotation.set(1.05-.9*Ft+.25*Math.sin(Ft*7+yt),Math.PI/2-Go+.5*Math.sin(Ft*4+yt*1.3)*Ft,.6*Math.sin(Ft*5+yt*2.1)*Ft);const yn=Ft<=0?0:Math.min(1,Ft*14)*Math.min(1,(1-Ft)*4.5);A.scale.setScalar((40+20*He)*yn),A.updateMatrix(),T.setMatrixAt(yt,A.matrix)}T.instanceMatrix.needsUpdate=!0}}}const oo=1.3,ao={from:_o-.09,to:_o+.09},so={from:_o-.035,to:ao.to+.01},Xi=.8,Mo=rt.degToRad,ta=t=>t*t*(3-2*t),Ki=t=>1-(1-t)**3,Ye=[{t:0,turn:-46,out:40,up:82,drop:12,cock:-8,twist:58,curl:.6,ease:ta},{t:ao.from,turn:-60,out:40,up:96,drop:-30,cock:-30,twist:62,curl:.12,ease:ta},{t:ao.to,turn:34,out:54,up:78,drop:48,cock:14,twist:0,curl:.48,ease:t=>t**1.25},{t:ao.to+.16,turn:42,out:58,up:80,drop:66,cock:16,twist:-8,curl:.8,ease:Ki},{t:oo,turn:44,out:60,up:96,drop:80,cock:4,twist:-24,curl:.5,ease:ta}];function ln(t){const o=Math.max(1,Ye.findIndex(n=>n.t>=t)),e=Ye[t>=oo?Ye.length-1:o],a=Ye[Ye.indexOf(e)-1],s=e.ease(rt.clamp((t-a.t)/(e.t-a.t),0,1)),r=n=>a[n]+(e[n]-a[n])*s;return{turn:Mo(r("turn")),out:r("out"),up:r("up"),drop:Mo(r("drop")),cock:Mo(r("cock")),twist:Mo(r("twist")),curl:r("curl")}}const Yi=new Z(0,1,0);function cn(t,o){const e=Math.max(0,t),a=ln(e),s=new Z(Math.cos(a.turn),0,Math.sin(a.turn)),r=new Z(-Math.sin(a.turn),0,Math.cos(a.turn)),n=s.clone().multiplyScalar(Math.cos(a.drop)).addScaledVector(Yi,-Math.sin(a.drop)),i=n.clone().multiplyScalar(Math.cos(a.cock)).addScaledVector(r,Math.sin(a.cock)),c=r.clone().multiplyScalar(-Math.cos(a.cock)).addScaledVector(n,Math.sin(a.cock));c.applyAxisAngle(i,a.twist);const l=new Z().crossVectors(i,c);return o.makeBasis(i,c,l).scale(new Z().setScalar(Xi)),o.setPosition(s.x*a.out,a.up+Math.sin(e*5)*1.6,s.z*a.out)}function un(t,o){const{curl:e}=ln(Math.max(0,t));o.forEach((a,s)=>{const r=e+Math.sin(t*6+s*1.7)*.03+(s-1)*.05;a.set(r*.55,r*1.25,r*.95)})}const ps=40;let ea=null;function Ji(){if(ea)return ea;const t=[],o=[],e=[],a=[],s=[],r=new We,n=new Z,i=new Z,c=Array.from({length:ae},()=>new Z);for(let p=0;p<ae;p++)for(let h=0;h<=ps;h++){const u=h/ps,f=rt.lerp(so.from,so.to,u),d=(m,v)=>{cn(m,r),un(m,c),_i(p,c[p],0,v).applyMatrix4(r),v.y=Math.max(3,v.y)};d(f,n),d(f+.002,i),i.sub(n).normalize();for(const m of[0,1]){const v=t.length/3;t.push(n.x,n.y,n.z),o.push(i.x,i.y,i.z),e.push(u,m),a.push(p),h&&m&&s.push(v-3,v-2,v,v-3,v,v-1)}}const l=new kt;return l.setAttribute("position",new tt(t,3)),l.setAttribute("way",new tt(o,3)),l.setAttribute("uv",new tt(e,2)),l.setAttribute("seed",new tt(a,1)),l.setIndex(s),ea=l}const Qi=`
  uniform float head, burn;
  varying vec2 vUv;
  varying float vSeed;
  ${Wt}
  void main() {
    float u = vUv.x, v = vUv.y;
    if (u > head) discard;
    float n = grain(vec2(u*13.+vSeed*9.,v*2.6-clock*3.));
    float ends = smoothstep(0.,.2,u)*(1.-smoothstep(.86,1.,u));
    // burns from the finger side out, so that the thin line of the claw stays last
    float d = v - (1.-ends)*.9 - burn*1.25 - (n-.45)*.55*(1.-v*.6) - .12;
    float a = coverage(d);
    if (a < .02) discard;
    float edge = smoothstep(.74,.97,v)*ends;
    float heat = .16 + .30*v + .30*n + edge*.55*(1.-burn) + .10*bite;
    gl_FragColor = vec4(fireColor(heat),a*mix(.42,.92,v)*(1.-smoothstep(.75,1.,burn)));
  }
`;function t0(t){const o=new F;o.position.set(t.x,-t.y,0),o.scale.x=t.facing;const e={clock:{value:0},fade:{value:0},bite:{value:0}},a=tn(e);a.group.userData.keepsAim=!0,o.add(a.group);const s={value:0},r={value:0},n=new j(Ji(),new at({uniforms:{...e,head:s,burn:r},vertexShader:`
      attribute float seed;
      attribute vec3 way;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = seed;
        vec4 eye = modelViewMatrix * vec4(position,1.);
        vec3 along = (modelViewMatrix * vec4(way,0.)).xyz;
        // the hollow of the arc is on the priest's side; a mirrored cast turns the other way
        vec2 side = normalize(vec2(along.y,-along.x)+vec2(1e-5,0.)) * sign(determinant(mat3(modelViewMatrix)));
        eye.xy += side * length(modelViewMatrix[1].xyz) * (1.-uv.y) * 13. * pow(sin(3.1416*(uv.x*.92+.04)),.8);
        gl_Position = projectionMatrix * eye;
      }
    `,fragmentShader:Qi,transparent:!0,side:st}));n.frustumCulled=!1,n.renderOrder=4,n.userData.keepsAim=!0,o.add(n);const i=Array.from({length:ae},()=>new Z),c=new We,{clamp:l,smoothstep:p}=rt;return{root:o,duration:oo,update(h){e.clock.value=h,e.fade.value=p(h,-.03,.17)*(1-p(h,.74,oo)),e.bite.value=Math.exp(-Math.abs(h-_o)*14),s.value=l((h-so.from)/(so.to-so.from),0,1),r.value=l((h-ao.to-.04)/.42,0,1),n.visible=s.value>0&&r.value<1,un(h,i),a.update(u=>cn(h-u,c),i,p(h,.6,oo))}}}const e0=Math.PI*2,hl=[{deep:2303551,mid:12154655,warm:16233529,core:16773327},{deep:396066,mid:1916840,warm:6263807,core:14871807},{deep:1385054,mid:4880608,warm:16751964,core:16772294}],Ie=`
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03;
      a *= 0.5;
    }
    return v / 0.875;
  }
`,De=`
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uWarm;
  uniform vec3 uCore;
  /** 0 = night side, 1 = white-hot */
  vec3 dawnRamp(float t) {
    vec3 c = mix(uDeep, uMid, smoothstep(0.08, 0.42, t));
    c = mix(c, uWarm, smoothstep(0.38, 0.72, t));
    return mix(c, uCore, smoothstep(0.7, 0.96, t));
  }
`,Oo=`
  attribute float aFade;
  varying vec2 vUv;
  varying float vFade;
  void main() {
    vUv = uv;
    vFade = aFade;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,o0=`
  varying vec2 vUv;
  uniform float uViewZ;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(modelViewMatrix[0].xyz);
    float sy = length(modelViewMatrix[1].xyz);
    at.xy += vec2(position.x * sx, position.y * sy);
    at.z += uViewZ * sx;
    gl_Position = projectionMatrix * at;
  }
`,fn=`
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,a0=`
  varying vec2 vUv;
  varying float vFade;
  uniform float uTime;
  uniform float uHead;
  uniform float uTail;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uSeed;
  ${Ie}
  ${De}
  void main() {
    float behind = uHead - vUv.x;
    if (behind < 0.0) discard;
    float age = clamp(behind / uTail, 0.0, 1.0);
    float grain = vnoise(vec2(vUv.x * 5.0 - uTime * 5.0, vUv.y * 13.0 + uSeed));
    float cloud = fbm(vec2(vUv.x * 6.0 - uTime * 3.2, vUv.y * 2.6 + uSeed * 3.1));
    float worn = age * 0.85 + uErode;
    float body = cloud * 0.55 + grain * 0.2 + vUv.y * 0.5;
    float mask = smoothstep(worn, worn + 0.22, body + 0.12);
    float edge = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.95, 1.0, vUv.y));
    // long fibres along the blade keep the body from turning into one flat colour
    float fibre = vnoise(vec2(vUv.x * 2.2 - uTime * 2.5, vUv.y * 26.0 + uSeed * 2.0));
    float heat = pow(vUv.y, 1.9) * 0.82 + (grain - 0.4) * 0.22 + (fibre - 0.35) * 0.34 - age * 0.24 + (1.0 - smoothstep(0.0, 0.1, behind)) * 0.3;
    // the edge that is being eaten glows once more
    float ember = mask * (1.0 - smoothstep(worn + 0.2, worn + 0.34, body + 0.12)) * step(0.02, worn);
    vec3 color = mix(dawnRamp(heat), uWarm, ember * 0.6);
    float a = mask * edge * vFade * uOpacity * mix(0.78, 1.0, smoothstep(0.15, 0.6, heat));
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`,s0=`
  varying vec2 vUv;
  varying float vFade;
  uniform float uHead;
  uniform float uTail;
  uniform float uOpacity;
  uniform vec3 uCore;
  void main() {
    float behind = uHead - vUv.x;
    if (behind < 0.0) discard;
    float age = clamp(behind / uTail, 0.0, 1.0);
    float width = mix(0.11, 0.03, age);
    float line = exp(-pow((vUv.y - 0.9) / width, 2.0));
    float tip = exp(-behind * 26.0) * smoothstep(0.2, 0.75, vUv.y);
    float a = max(line * pow(1.0 - age, 1.5), tip) * vFade * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uCore, a);
    #include <colorspace_fragment>
  }
`,n0=`
  varying vec2 vUv;
  varying float vFade;
  uniform float uTime;
  uniform float uHead;
  uniform float uRise;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uRays;
  uniform float uSeed;
  ${Ie}
  ${De}
  void main() {
    if (vUv.x > uHead) discard;
    float tall = vnoise(vec2(vUv.x * uRays + uSeed, uTime * 1.6)) * 0.6 + vnoise(vec2(vUv.x * uRays * 2.7 - uSeed, uTime * 2.4)) * 0.4;
    float top = max(0.001, uRise * (0.35 + 0.75 * tall));
    float h = vUv.y / top;
    if (h > 1.0) discard;
    float flow = fbm(vec2(vUv.x * uRays * 0.8 + uSeed, vUv.y * 2.4 - uTime * 3.4));
    float body = (1.0 - h) * (0.55 + 0.6 * flow);
    float mask = smoothstep(uErode, uErode + 0.3, body + 0.08);
    float heat = pow(1.0 - h, 1.5) * 0.95 + flow * 0.16;
    float foot = 1.0 - smoothstep(0.0, 0.07, vUv.y);
    float a = (mask * (0.25 + 0.75 * (1.0 - h)) + foot * (1.0 - smoothstep(0.5, 0.95, uErode))) * vFade * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(dawnRamp(heat), uCore, foot * 0.8), min(a, 1.0));
    #include <colorspace_fragment>
  }
`,r0=`
  varying vec2 vUv;
  uniform float uHead;
  uniform float uGlow;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uLength;
  ${Ie}
  ${De}
  void main() {
    float u = vUv.x * 0.5 + 0.5;
    if (u > uHead) discard;
    float ends = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.86, 1.0, u));
    float along = u * uLength;
    float bend = (vnoise(vec2(along * 0.06, uSeed)) - 0.5) * 0.24 + (vnoise(vec2(along * 0.23, uSeed + 9.0)) - 0.5) * 0.14;
    float d = abs(vUv.y - bend);
    float branch = abs(vUv.y - bend - (fract(along * 0.021 + uSeed) - 0.5) * 1.5 * sign(vnoise(vec2(floor(along * 0.021 + uSeed), 3.0)) - 0.5));
    float crack = 1.0 - smoothstep(0.03, 0.11 * ends + 0.031, d);
    float twig = (1.0 - smoothstep(0.02, 0.07, branch)) * (1.0 - smoothstep(0.1, 0.62, d)) * 0.7;
    float burn = exp(-d * d * 7.0) * (0.55 + 0.45 * fbm(vec2(along * 0.05, vUv.y * 4.0)));
    float light = max(crack, twig) * uGlow + exp(-d * d * 16.0) * uGlow * 0.5;
    vec3 color = mix(uDeep * 0.35, dawnRamp(0.45 + light * 0.55), clamp(light, 0.0, 1.0));
    float a = max(burn * 0.62, clamp(light + max(crack, twig) * 0.8, 0.0, 1.0)) * ends * uOpacity * (1.0 - smoothstep(0.75, 1.0, abs(vUv.y)));
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`,i0=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uFill;
  uniform float uRing;
  uniform float uRingWidth;
  uniform float uOpacity;
  uniform float uNight;
  /** how dark the pool gets at full night */
  uniform float uNightAlpha;
  ${Ie}
  ${De}
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float edge = 1.0 - smoothstep(0.8, 1.0, r);
    // day spreads from the middle and the night is pushed to the rim
    float dawn = 1.0 - smoothstep(0.0, 1.0, r / max(0.001, 1.25 * (1.0 - uNight)));
    float mist = fbm(vUv * 3.4 + vec2(uTime * 0.12, -uTime * 0.08));
    // never up to the core colour: thin white over a dark floor only looks grey
    vec3 pool = mix(uDeep * 0.5, dawnRamp(dawn * 0.74), 1.0 - uNight);
    float poolA = uFill * edge * (0.6 + 0.4 * mist) * mix(0.55 + 0.35 * dawn, uNightAlpha, uNight);
    vec2 cell = vUv * 15.0;
    float star = step(0.93, hash21(floor(cell))) * exp(-dot(fract(cell) - 0.5, fract(cell) - 0.5) * 60.0);
    float starA = star * uNight * uFill * edge * (0.6 + 0.4 * sin(uTime * 7.0 + hash21(floor(cell) + 4.0) * 40.0));
    float d = abs(r - uRing);
    float ring = (exp(-pow(d / uRingWidth, 2.0)) + exp(-pow(d / (uRingWidth * 3.2), 2.0)) * 0.4) * step(0.001, uRing) * (1.0 - smoothstep(0.92, 1.0, r));
    float a = clamp(max(poolA, starA) + ring, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    vec3 color = mix(pool, mix(uWarm, uCore, uOpacity), clamp(starA + ring * 0.9, 0.0, 1.0));
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`,l0=`
  varying vec2 vUv;
  varying float vHeight;
  uniform float uPull;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vHeight = (modelMatrix * vec4(position, 1.0)).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 near = projectionMatrix * modelViewMatrix * vec4(position.xy, position.z + uPull, 1.0);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }
`,dn=.46,c0=`
  varying vec2 vUv;
  varying float vHeight;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uHeat;
  /** 0 = whole, 1 = gone: it comes apart into bands of evening haze from its foot up */
  uniform float uGone;
  ${Ie}
  ${De}
  void main() {
    float r = length(vUv);
    if (r > 1.0 || vHeight < 0.02) discard;
    const float DISC = ${dn};
    float disc = 1.0 - smoothstep(DISC - 0.012, DISC + 0.012, r);
    float haze = sin(vUv.y / DISC * 21.0 + vnoise(vec2(vUv.x * 5.0 + uTime * 0.5, vUv.y * 9.0)) * 3.0);
    float bands = smoothstep(0.35, 0.95, haze) * smoothstep(0.22, -0.91, vUv.y / DISC);
    float ang = atan(vUv.y, vUv.x);
    float rays = pow(0.5 + 0.5 * sin(ang * 14.0 + uTime * 0.5), 5.0) * 0.55 + pow(0.5 + 0.5 * sin(ang * 23.0 - uTime * 0.8), 8.0) * 0.45;
    float reach = max(0.0, r - DISC);
    float corona = exp(-reach * 9.0) * 0.6;
    float beams = rays * exp(-reach * 4.2) * (1.0 - smoothstep(0.7, 1.0, r)) * uHeat;
    float left = (vUv.y / DISC * 0.5 + 0.5) * 0.62 + (0.5 - 0.5 * haze) * 0.38;
    float gone = uGone * 1.16 - 0.14;
    float whole = smoothstep(gone, gone + 0.13, left);
    float out_ = (corona + beams * 0.8) * (1.0 - disc) * (1.0 - uGone) * (1.0 - uGone);
    float level = mix(0.62, 1.0, smoothstep(-0.98, 0.91, vUv.y / DISC)) + uHeat * 0.12 - bands * 0.3;
    // fading cream turns grey, so the disc sinks to orange as it goes
    vec3 color = mix(uWarm, dawnRamp(level - uGone * 0.22), disc * smoothstep(0.35, 0.95, uOpacity));
    float a = clamp(disc * (1.0 - bands * 0.4) * whole + out_, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`,u0=`
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec3 uWarm;
  uniform vec3 uCore;
  void main() {
    float level = exp(-abs(vUv.y) * 34.0) * pow(max(0.0, 1.0 - abs(vUv.x)), 1.8);
    float upright = exp(-abs(vUv.x) * 40.0) * pow(max(0.0, 1.0 - abs(vUv.y) * 1.9), 2.0) * 0.7;
    float r2 = dot(vUv, vUv);
    float middle = exp(-r2 * 46.0);
    float halo = exp(-r2 * 9.0) * 0.3 * (1.0 - smoothstep(0.7, 1.0, sqrt(r2)));
    float hot = clamp(level + upright + middle, 0.0, 1.0);
    float a = clamp(hot + halo, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uWarm, uCore, hot), a);
    #include <colorspace_fragment>
  }
`,f0=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uErode;
  uniform float uSeed;
  ${Ie}
  ${De}
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float n = fbm(vUv * 1.9 + vec2(uSeed * 7.0, uSeed * 3.0 - uTime * 0.5));
    float body = exp(-r * r * 2.6) * (0.5 + 0.8 * n) * (1.0 - smoothstep(0.6, 1.0, r));
    float a = smoothstep(uErode * 0.8, uErode * 0.8 + 0.4, body) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uDeep, uWarm, clamp(0.25 + vUv.y * 0.35 + n * 0.45, 0.0, 1.0)), a);
    #include <colorspace_fragment>
  }
`,d0=`
  varying vec2 vUv;
  varying float vFade;
  uniform float uTime;
  uniform float uOpen;
  uniform float uFlash;
  uniform float uOpacity;
  ${Ie}
  ${De}
  void main() {
    vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
    float side = mix(0.02, 0.86, pow(clamp(p.y / 0.62, 0.0, 1.0), 0.62));
    float inside = min(side - abs(p.x), 0.965 - p.y - p.x * p.x * 0.07);
    if (inside < 0.0 || abs(p.y - 0.5) > 0.5 * uOpen) discard;
    float rim = 1.0 - smoothstep(0.035, 0.085, inside);
    float seam = 1.0 - smoothstep(0.0, 0.02, abs(inside - 0.15));
    float band = smoothstep(0.71, 0.725, p.y) * (1.0 - smoothstep(0.815, 0.83, p.y));
    float sheen = pow(0.5 + 0.5 * sin((p.x + p.y * 1.4) * 5.0 - uTime * 9.0), 8.0);
    float grain = fbm(vec2(p.x * 3.0, p.y * 4.0 - uTime * 1.3));
    float heat = 0.5 + grain * 0.18 + sheen * 0.2 + uFlash * 0.5;
    vec3 color = mix(dawnRamp(heat), uDeep, band * 0.8 * (1.0 - uFlash));
    color = mix(color, uCore, clamp(rim + seam * 0.5, 0.0, 1.0));
    float a = clamp(0.4 + band * 0.25 + sheen * 0.22 + uFlash * 0.4 + rim + seam * 0.35, 0.0, 1.0) * uOpacity * vFade;
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`,p0=`
  attribute vec3 aFrom;
  attribute vec3 aVel;
  /** delay, life, size, tone */
  attribute vec4 aLook;
  uniform float uTime;
  uniform float uDrag;
  uniform float uLift;
  uniform float uStretch;
  varying vec2 vUv;
  varying float vLight;
  varying float vTone;
  void main() {
    float t = uTime - aLook.x;
    float age = t / aLook.y;
    vUv = position.xy * 2.0;
    vTone = aLook.w;
    if (age <= 0.0 || age >= 1.0) {
      vLight = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float slow = exp(-uDrag * t);
    vec3 at = aFrom + aVel * (1.0 - slow) / uDrag + vec3(0.0, 0.5 * uLift * t * t, 0.0);
    vec3 vel = aVel * slow + vec3(0.0, uLift * t, 0.0);
    vec4 view = modelViewMatrix * vec4(at, 1.0);
    vec2 way = (modelViewMatrix * vec4(vel, 0.0)).xy;
    float scale = length(modelViewMatrix[0].xyz);
    float speed = length(way) / scale;
    vec2 dir = speed > 1.0 ? normalize(way) : vec2(0.0, 1.0);
    vLight = smoothstep(0.0, 0.08, age) * pow(1.0 - age, 1.3);
    float size = aLook.z * scale * (0.5 + 0.5 * vLight);
    view.xy += dir * position.x * size * (1.0 + min(7.0, speed * uStretch)) + vec2(-dir.y, dir.x) * position.y * size;
    gl_Position = projectionMatrix * view;
  }
`,h0=`
  varying vec2 vUv;
  varying float vLight;
  varying float vTone;
  uniform float uOpacity;
  uniform vec3 uMid;
  uniform vec3 uWarm;
  uniform vec3 uCore;
  void main() {
    // a sliver: pointed at both ends
    float d = abs(vUv.x) + abs(vUv.y) * 1.15;
    float body = 1.0 - smoothstep(0.45, 1.0, d);
    float a = body * vLight * uOpacity;
    if (a < 0.004) discard;
    vec3 tint = mix(uWarm, uMid, smoothstep(0.75, 1.0, vTone));
    gl_FragColor = vec4(mix(tint, uCore, (1.0 - smoothstep(0.0, 0.5, d)) * (1.0 - vTone * 0.5)), a);
    #include <colorspace_fragment>
  }
`;function Ro(t,o,e,a){const s=[],r=[],n=[],i=[];for(let l=0;l<=t;l++)for(let p=0;p<=o;p++){const h=l/t,u=p/o;if(s.push(...e(h,u)),r.push(h,u),n.push(a(h,u)),l<t&&p<o){const f=l*(o+1)+p,d=f+o+1;i.push(f,d,f+1,d,d+1,f+1)}}const c=new kt;return c.setAttribute("position",new tt(s,3)),c.setAttribute("uv",new tt(r,2)),c.setAttribute("aFade",new tt(n,1)),c.setIndex(i),c}const _e=(t,o,e)=>rt.smoothstep(e,t,o);function hs(t){const{inner:o,outer:e,from:a,to:s,arch:r=6}=t;return Ro(44,4,(n,i)=>{const c=a+(s-a)*n,l=(e-o)*(.1+.9*_e(0,.7,n))*(1-.75*_e(.9,1,n)),p=e-l*(1-i);return[Math.cos(c)*p,Math.sin(i*Math.PI)*r,Math.sin(c)*p]},n=>_e(0,.12,n))}function ml(t){const{x0:o,x1:e,height:a,lean:s=0,z:r=0}=t;return Ro(48,6,(n,i)=>[o+(e-o)*n,i*a,r+s*i],n=>_e(0,.06,n)*(1-_e(.88,1,n)))}function vl(t){const{radius:o,from:e,to:a,height:s,flare:r=0}=t,n=Math.abs(a-e)>=e0-.001;return Ro(72,6,(i,c)=>{const l=e+(a-e)*i,p=o+r*c;return[Math.cos(l)*p,c*s,Math.sin(l)*p]},i=>n?1:_e(0,.08,i)*(1-_e(.92,1,i)))}function m0(t,o,e){return Ro(24,8,(a,s)=>{const r=(.5-a)*o;return[Math.cos(r)*t,s*e,Math.sin(r)*t]},()=>1)}const Kt=t=>({uDeep:{value:new Se(t.deep)},uMid:{value:new Se(t.mid)},uWarm:{value:new Se(t.warm)},uCore:{value:new Se(t.core)}});function se(t,o,e,a,s,r,n=!1){const i=new at({transparent:!0,depthWrite:!1,side:st,blending:n?de:fo,uniforms:{uTime:{value:0},uOpacity:{value:1},...s},vertexShader:e,fragmentShader:a}),c=new j(o,i);return c.renderOrder=r,c.frustumCulled=!1,c.userData.keepsAim=!0,t.add(c),c}function ce(t,o){const{uniforms:e}=t.material;for(const[a,s]of Object.entries(o))e[a].value=s;t.visible=e.uOpacity.value>.003}function ms(t,o,e,a=0){const s={uHead:{value:0},uTail:{value:1}},r=se(t,o,Oo,a0,{...Kt(e),...s,uErode:{value:0},uSeed:{value:a}},3),n=se(t,o,Oo,s0,{uCore:Kt(e).uCore,uHead:{value:0},uTail:{value:1}},5,!0);return{body:r,line:n}}function v0(t,o){o(t.body),o(t.line)}function gl(t,o,e,a,s=1){if(o<0||o>=a){t.body.visible=t.line.visible=!1;return}const n=1.02*(1-(1-Math.min(1,o/e))**2.4),i=Math.max(0,(o-e)/(a-e)),c=s*(1-i**3);ce(t.body,{uTime:o,uHead:n,uTail:1.05,uErode:i*.95,uOpacity:c}),ce(t.line,{uHead:n,uTail:Math.max(.05,.8*(1-i)),uOpacity:s*(1-i)**1.6})}function yl(t,o,e,a){return se(t,o,Oo,n0,{...Kt(e),uHead:{value:1.01},uRise:{value:0},uErode:{value:0},uRays:{value:a.rays},uSeed:{value:a.seed??0}},a.order??4)}function wl(t,o,e,a,s){const r=new L(o,e);r.rotateX(-Math.PI/2);const n=se(t,r,fn,r0,{...Kt(a),uHead:{value:0},uGlow:{value:1},uSeed:{value:s},uLength:{value:o}},1);return n.position.set(o/2,2.4,0),n}function xl(t,o,e,a=0){const s=new L(o*2,o*2);s.rotateX(-Math.PI/2);const r=se(t,s,fn,i0,{...Kt(e),uFill:{value:0},uRing:{value:0},uRingWidth:{value:.03},uNight:{value:0},uNightAlpha:{value:.94}},a);return r.position.y=2+a*.3,r}function pn(t,o,e,a,s,r,n,i){return se(t,new L(o,e),o0,a,{uViewZ:{value:i},...s},r,n)}function bl(t,o,e,a){const s=o*2/dn,r=se(t,new L(s,s),l0,c0,{...Kt(e),uHeat:{value:0},uGone:{value:0},uPull:{value:a-24}},1);return r.position.z=-a,r}function hn(t,o,e,a=30){const{uWarm:s,uCore:r}=Kt(e);return pn(t,o,o,u0,{uWarm:s,uCore:r},8,!0,a)}const Ml=(t,o,e,a)=>pn(t,o,o,f0,{...Kt(e),uErode:{value:0},uSeed:{value:a}},2,!1,0);function Sl(t,o,e){return se(t,m0(e.radius,e.spread,e.height),Oo,d0,{...Kt(o),uOpen:{value:0},uFlash:{value:0}},4)}function mn(t,o,e,a={}){const s=new Ss;s.setAttribute("position",new tt([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),s.setIndex([0,1,2,0,2,3]);const r=(l,p)=>new xa(new Float32Array(l),p);s.setAttribute("aFrom",r(e.flatMap(l=>l.from),3)),s.setAttribute("aVel",r(e.flatMap(l=>l.vel),3)),s.setAttribute("aLook",r(e.flatMap((l,p)=>[l.delay??0,l.life,l.size,p*.618%1]),4)),s.instanceCount=e.length;const{uMid:n,uWarm:i,uCore:c}=Kt(o);return se(t,s,p0,h0,{uMid:n,uWarm:i,uCore:c,uDrag:{value:a.drag??5},uLift:{value:a.lift??0},uStretch:{value:a.stretch??.016}},7,!0)}const{clamp:Ee,lerp:zo,smoothstep:Me}=rt,g0=Math.PI*2,$e={deep:15904344,mid:16763782,warm:16770754,core:16777215},ue=.07,Uo=.2,oa=.54,ga=1.35,Fa=-1.3,Je={from:ga+.1,to:Fa-.6},y0=20,w0=.84,x0=50,b0=.34,M0={px:60};function vs(t){if(t<ue)return ga+.22*Math.sin(Ee(t/ue,0,1)*Math.PI/2);const o=Ee((t-ue)/(Uo-ue),0,1);return zo(ga+.22,Fa,1-(1-o)**1.9)-.16*(1-Math.exp(-Math.max(0,t-Uo)*14))}const S0=`
  varying vec2 at;
  void main() {
    at = vec2(position.x,position.z);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`,k0=`
  uniform float head, light, open, reach;
  varying vec2 at;
  float line(float d, float w) { return 1.-smoothstep(w,w+1.2,abs(d)); }
  void main() {
    float r = length(at), a = atan(at.y,at.x);
    float behind = a-head;
    if (behind < 0. || abs(a) > open || r > reach+4.) discard;
    float ends = 1.-smoothstep(open-.22,open,abs(a));
    float outer = line(r-reach,1.5)+.8*line(r-reach+16.,.8);
    float cell = open*2./9.;
    vec2 q = vec2((fract((a+open)/cell)-.5)*cell*(reach-8.),r-reach+8.);
    outer += 1.-smoothstep(.75,1.,abs(q.x)/8.+abs(q.y)/4.6);
    float fresh = exp(-behind*2.2);
    float wash = smoothstep(reach*.2,reach,r)*.34*fresh;
    float lit = clamp(outer,0.,1.)*(.45+.55*fresh)+wash;
    gl_FragColor = vec4(mix(vec3(1.,.50,.10),vec3(1.,.95,.76),clamp(outer,0.,1.)),lit*ends*light);
  }
`;function z0(t){const o=rt.degToRad(ua.fanDeg)+.1,e=ua.reach+6,a=new zt(24,e+5,40,1,-o,o*2);a.rotateX(Math.PI/2);const s={head:{value:9},light:{value:0},open:{value:o},reach:{value:e}},r=new j(a,new at({uniforms:s,vertexShader:S0,fragmentShader:k0,transparent:!0,depthWrite:!1,side:st,blending:de}));return r.position.y=2,r.userData.keepsAim=!0,t.add(r),s}function gs(t){t.polygonOffset=!0,t.polygonOffsetUnits=-12e3}const _0=[{ago:.014,light:.34},{ago:.03,light:.2},{ago:.048,light:.1}];function C0(t,o=1/0){const e=new F;e.scale.x=t.facing;const a=z0(e),s=new F;s.userData.keepsAim=!0,s.position.y=x0,s.rotation.x=b0;const r=Ee((o+M0.px)/140,.5,1),n=t.aim??{x:t.facing,y:0};s.scale.set(zo(1,r,Math.max(0,-n.y)),1,zo(1,r,Math.abs(n.x))),e.add(s);const i=new Cn().setFromRotationMatrix(new We().makeBasis(new Z(0,0,1),new Z(1,0,0),new Z(0,1,0))),c=Ns(),l=(g,x)=>{gs(g);const y=new F,w=new j(c,g);return w.quaternion.copy(i),w.position.x=y0,w.scale.setScalar(w0),w.renderOrder=x,y.add(w),s.add(y),{turn:y,cross:w}},p=Ua(),h=l(p.metal,6),u=hn(h.cross,150,$e,24);u.position.set(0,100,8);const f=_0.map(g=>({...g,...l(new Ce({color:16769704,transparent:!0,depthWrite:!1}),4)})),d=ms(s,hs({inner:64,outer:142,...Je,arch:8}),$e,5.3),m=ms(s,hs({inner:50,outer:66,...Je,arch:3}),$e,1.9);for(const g of[d,m])v0(g,x=>{x.position.y=-2,gs(x.material)});const v=mn(s,$e,Array.from({length:13},(g,x)=>{const y=(x+.5)/13,w=zo(.9,Fa,y),b=112+x*17%32,S=150+x*53%130;return{from:[Math.cos(w)*b,3,Math.sin(w)*b],vel:[Math.sin(w)*S+Math.cos(w)*70,20+x*31%60,-Math.cos(w)*S+Math.sin(w)*70],delay:ue+.03+y*.08,life:.22+x*7%5*.03,size:4+x*5%4}}),{drag:5,lift:50});return{root:e,duration:oa,update(g){const x=vs(g),y=g-ua.hitSec,w=Me(g,0,.05)*(1-Me(g,.3,.44));h.turn.rotation.y=-x,p.uniforms.alpha.value=w,p.uniforms.age.value=y,p.uniforms.charge.value=Me(g,0,ue)*(1-Me(y,.02,.2)),p.uniforms.impact.value=Math.exp(-Math.abs(y)*22)*.7,ce(u,{uOpacity:w*(.35+.65*Math.exp(-Math.abs(y)*12))});for(const z of f){const T=vs(g-z.ago);z.turn.rotation.y=-T,z.cross.material.opacity=z.light*w*Ee((T-x)*5,0,1)}const b=Ee((g-Uo)/(oa-Uo),0,1),S=Ee((Je.from-x-.07)/(Je.from-Je.to),0,1)*(g>ue?1:0);for(const[z,T]of[[d,.84],[m,.6]])ce(z.body,{uTime:g,uHead:S,uTail:1.05,uErode:b*.95,uOpacity:T*(1-b**3)}),ce(z.line,{uHead:S,uTail:Math.max(.05,.85*(1-b)),uOpacity:T*(1-b)**1.6});ce(v,{uTime:g}),a.head.value=g>ue?x:9,a.light.value=1-Me(g,.3,oa)}}}function T0(t){const o=new F,e=t.aim??{x:1,y:0},a=Ua(),s=new j(new L(250,250),a.strike);s.position.set(0,58,46),s.renderOrder=8,o.add(s);const r=hn(o,170,$e,60);r.position.y=52;const n=mn(o,$e,Array.from({length:10},(i,c)=>{const l=c*g0/10+.3,p=150+c*67%150;return{from:[0,52,8],vel:[Math.cos(l)*p*.7+e.x*90+e.y*130,Math.sin(l)*p*.7+60,e.y*90-e.x*130],life:.2+c*3%4*.04,size:5+c%3*1.5}}),{drag:6,lift:-160});return{root:o,duration:.36,update(i){a.uniforms.impact.value=1-Me(i,.03,.26),s.scale.setScalar(.7+.5*(1-Math.exp(-i*22))),ce(r,{uOpacity:1-Me(i,.05,.2)}),ce(n,{uTime:i})}}}const A0={pitchBlack:329224,ink:921621,charcoal:1908776,silver:13357786,ivory:15330802,parchment:14275269,goldMuted:12099956,goldPale:14471086,spiritAbyss:860445,spiritDark:1916983,spirit:3436125,spiritGlow:7321758},P=A0,Ct=Math.PI*2,$t=1.35,Q=rt.clamp,dt=t=>1-(1-Q(t,0,1))**3,Ia=t=>Q(t,0,1)**2.4,xt=(t,o,e)=>1-Q((t-o)/Math.max(1e-4,e-o),0,1);function vn(t){let o=(Math.floor(t*6151)^2246822507)>>>0||1;return()=>(o^=o<<13,o>>>=0,o^=o>>>17,o^=o<<5,o>>>=0,o/4294967296)}function O0(t,o=1){return new Ce({color:t,transparent:!0,opacity:o,depthTest:!1,depthWrite:!1,side:st})}function $(t,o,e,a=1,s=0){const r=new j(o,O0(e,a));return r.renderOrder=s,r.frustumCulled=!1,t.add(r),r}function G(t,o){return t.userData.baseOpacity=o,t.material.opacity=o,t}function B(t,o){const e=Q(o,0,1);t.traverse(a=>{a instanceof j&&(a.material.opacity=(a.userData.baseOpacity??1)*e)})}function Ve(t,o){const e=new Tt;for(let s=0;s<=8;s++){const r=s/8*Ct+Math.PI/8,n=Math.cos(r)*o,i=Math.sin(r)*o;s===0?e.moveTo(n,i):e.lineTo(n,i)}const a=new Tn;for(let s=0;s<=8;s++){const r=s/8*Ct+Math.PI/8,n=Math.cos(r)*t,i=Math.sin(r)*t;s===0?a.moveTo(n,i):a.lineTo(n,i)}return e.holes.push(a),new Pt(e)}function ya(t){const o=new Tt;for(let e=0;e<8;e++){const a=e/8*Ct+Math.PI/8;e===0?o.moveTo(Math.cos(a)*t,Math.sin(a)*t):o.lineTo(Math.cos(a)*t,Math.sin(a)*t)}return o.closePath(),new Pt(o)}function aa(t,o,e,a=.68){const s=o/2,r=o*.52,n=t*a,i=new Tt;return i.moveTo(0,0),i.lineTo(s*.9,t*.08),i.lineTo(s,n-r),i.lineTo(e*.92,n-r),i.lineTo(e,n),i.lineTo(e*.92,n+r),i.lineTo(s,n+r),i.lineTo(s,t*.94),i.lineTo(0,t),i.lineTo(-s,t*.94),i.lineTo(-s,n+r),i.lineTo(-e*.92,n+r),i.lineTo(-e,n),i.lineTo(-e*.92,n-r),i.lineTo(-s,n-r),i.lineTo(-s*.9,t*.08),i.closePath(),new Pt(i)}function Da(t,o,e=1,a=4){const s=new F,r=o*e,n=12*e,i=36*e;G($(s,aa(r+8*e,n+7*e,i+5*e),P.ink,.96,a),.96).position.set(0,-4*e,-.35);const l=G($(s,aa(r,n,i),P.goldMuted,.98,a+1),.98);l.position.z=0,G($(s,aa(r*.92,n*.36,i*.78),P.goldPale,.95,a+2),.95).position.set(0,r*.05,.25);const h=G($(s,new So(.1),P.ivory,.96,a+3),.96);return h.scale.setScalar(.1),G($(s,ya(8*e),P.silver,.95,a+3),.95).position.set(0,r*.68,.45),G($(s,ya(4.2*e),P.ink,.95,a+4),.95).position.set(0,r*.68,.55),s.remove(h),h.geometry.dispose(),h.material.dispose(),t.add(s),s}function sa(t,o,e=.14){const a=new Tt;return a.moveTo(0,-o*.25),a.quadraticCurveTo(t*.45,o*.68,t,t*e),a.quadraticCurveTo(t*.58,-o*.52,0,-o*.25),new Pt(a,6)}function ys(t,o,e=1,a=2){const s=new F;s.scale.x=o;const r=[{len:162,wid:34,angle:.58,y:20,col:P.ink,droop:.08},{len:148,wid:30,angle:.4,y:12,col:P.charcoal,droop:.02},{len:128,wid:26,angle:.22,y:4,col:P.silver,droop:-.06},{len:108,wid:23,angle:.04,y:-4,col:P.ivory,droop:-.14},{len:86,wid:20,angle:-.16,y:-12,col:P.charcoal,droop:-.2},{len:64,wid:16,angle:-.34,y:-18,col:P.goldMuted,droop:-.25}],n=G($(s,sa(142*e,10*e,.28),P.goldMuted,.94,a+2),.94);return n.position.set(0,26*e,.5),n.rotation.z=.62,r.forEach((i,c)=>{const l=G($(s,sa(i.len*e,i.wid*e,i.droop),P.ink,.96,a),.96);l.position.set(0,i.y*e,-.3-c*.05),l.rotation.z=i.angle;const p=G($(s,sa((i.len-10)*e,(i.wid-6)*e,i.droop),i.col,.95,a+1),.95);p.position.set(2*e,i.y*e,0-c*.04),p.rotation.z=i.angle}),t.add(s),s}function U0(t,o,e){const a=new Tt;return a.moveTo(-o*.55,0),a.lineTo(-o*.36,t*.42),a.lineTo(-o*.18+e*.35,t*.72),a.lineTo(e,t),a.lineTo(o*.18+e*.55,t*.66),a.lineTo(o*.35,t*.34),a.lineTo(o*.48,0),a.closePath(),new Pt(a)}function na(t,o){const e=new Tt;return e.moveTo(-t*.42,0),e.lineTo(-t*.62,o*.35),e.lineTo(-t*.16,o*.55),e.lineTo(-t*.36,o*.78),e.lineTo(0,o),e.lineTo(t*.3,o*.72),e.lineTo(t*.12,o*.48),e.lineTo(t*.52,o*.26),e.lineTo(t*.3,0),e.closePath(),new Pt(e)}function co(t){const o=new Tt,e=t,a=t*.22;return o.moveTo(0,e),o.quadraticCurveTo(a*.6,a*.6,e*.9,0),o.quadraticCurveTo(a*.6,-a*.6,0,-e),o.quadraticCurveTo(-a*.6,-a*.6,-e*.9,0),o.quadraticCurveTo(-a*.6,a*.6,0,e),new Pt(o,4)}function Ra(t,o=1,e=5){const a=new F,s=G($(a,new L(46*o,26*o),P.ink,.96,e),.96),r=G($(a,new L(42*o,22*o),P.goldMuted,.92,e+1),.92),n=G($(a,new L(18*o,20*o),P.ivory,.98,e+2),.98);n.position.set(-10.5*o,1*o,.3),n.rotation.z=.06;const i=G($(a,new L(18*o,20*o),P.parchment,.98,e+2),.98);i.position.set(10.5*o,1*o,.3),i.rotation.z=-.06;const c=G($(a,new L(3*o,22*o),P.goldPale,.95,e+3),.95);c.position.z=.5;for(let l=0;l<3;l++){const p=(6-l*5)*o;G($(a,new L(11*o,1.8*o),P.charcoal,.72,e+3),.72).position.set(-10.5*o,p,.5),G($(a,new L(11*o,1.8*o),P.charcoal,.72,e+3),.72).position.set(10.5*o,p,.5)}return s.position.z=-.2,r.position.z=0,t.add(a),a}function Eo(t,o,e,a,s,r,n=-2){const i=new F,c=G($(i,ya(o),s,.3,n-1),.3),l=G($(i,Ve(o-9,o),e,.94,n),.94),p=G($(i,Ve(o*.62,o*.69),a,.82,n),.82),h=G($(i,new L(Math.max(4,o*.07),o*1.72),a,.68,n),.68),u=G($(i,new L(o*1.72,Math.max(4,o*.07)),a,.68,n),.68);return c.position.z=-.3,l.position.z=0,p.position.z=.1,h.position.z=.15,u.position.z=.15,r?(i.rotation.x=-Math.PI/2,i.position.y=2.2):i.scale.y=1/$t,t.add(i),i}function ho(t,o,e,a,s,r=!1){const n=vn(e);return Array.from({length:o},(i,c)=>{const l=c/o*Ct+n()*.3,p=a*(.25+n()*.72),h=c%3===0?"page":c%3===1?"sparkle":"shard",u=h==="page"?new L(7+n()*3,10+n()*3):h==="sparkle"?co(6+n()*3.5):new L(5+n()*2,5+n()*2),f=r?c%2===0?P.spiritGlow:P.silver:h==="page"?P.ivory:c%2===0?P.goldPale:P.goldMuted,d=G($(t,u,f,.86,5),.86),m=Math.cos(l)*p,v=12+n()*64,g=s?Math.sin(l)*p*$t*.75:0;return d.position.set(m,v,g),{m:d,x0:m,y0:v,z0:g,vy:10+n()*18,phase:n()*Ct,kind:h}})}function P0(t,o){const e=new F;e.position.set(t.x,-t.y,0);const a=!!o.is3D,s=t.hitbox.rangeX||72,r=Math.max(.14,t.intervalSec),n=Eo(e,s,P.goldMuted,P.silver,P.charcoal,a,-2),i=G($(e,Ve(s*.78,s*.96),P.goldPale,.95,-1),.95);a?(i.rotation.x=-Math.PI/2,i.position.y=3):i.scale.y=1/$t;const c=G($(e,new L(42,230),P.goldPale,.24,1),.24);c.position.set(0,115,0);const l=Da(e,128,1,4);l.position.set(0,235,a?4:0);const p=Ra(e,.85,5);p.position.set(0,152,0);const h=ho(e,10,t.x+t.y,s*.85,a,!1),u=.14,f=1.05;return{root:e,duration:f,update(d){const m=xt(d,.62,f),v=Ia(Q(d/u,0,1)),g=d>=u,x=Math.max(0,d-u),y=Q(x/.34,0,1);l.position.y=g?0:235*(1-v),B(l,m),n.scale.setScalar(g?.96+dt(y)*.12:.72+v*.24),B(n,m),i.scale.setScalar(g?.45+dt(y)*1.35:.01),B(i,g?(1-y)*.92:0);const w=Q((d-r)/.18,0,1),b=1+(w>0?Math.sin(w*Math.PI)*.35:0);c.scale.set(b,1,1),B(c,xt(d,.42,.95)*(g?1:.5)),p.scale.setScalar(.88+dt(Q(d/.2,0,1))*.12),B(p,xt(d,.56,f));for(const S of h)S.m.position.y=S.y0+S.vy*Q(d/f,0,1),B(S.m,m)}}}function F0(t,o){const e=new F;e.position.set(t.x,-t.y,0),e.scale.x=t.facing;const a=!!o.is3D,s=t.hitbox.rangeX,r=t.hitbox.shape==="ellipse",n=r?0:s*.48,i=r?s:Math.min(150,(o.laneBottom-o.laneTop)*.72),c=new F;c.position.set(n,a?2.2:0,0),a?c.rotation.x=-Math.PI/2:c.scale.y=1/$t,G($(c,new Lt(i,36),P.pitchBlack,.34,-3),.34).position.z=-.35;const l=new F;G($(l,new zt(i*.9,i,40),P.goldMuted,.94,-2),.94).position.z=-.1,G($(l,new zt(i*.7,i*.75,36),P.silver,.78,-2),.78).position.z=-.05;for(let M=0;M<8;M++){const _=M/8*Ct,k=G($(l,new L(8,8),P.goldPale,.9,-2),.9);k.position.set(Math.cos(_)*i*.82,Math.sin(_)*i*.82,.05),k.rotation.z=_+Math.PI/4}c.add(l),e.add(c);const p=Eo(e,i*.46,P.spirit,P.spiritGlow,P.spiritAbyss,a,-1);p.position.x=n;const h=Array.from({length:8},(M,_)=>{const k=_/8*Ct+Math.PI/8,R=n+Math.cos(k)*i*.86,C=a?Math.sin(k)*i*.86:-.4,I=new F;I.position.set(R,85,C);const D=G($(I,new L(9,170),P.spirit,.42,0),.42),H=G($(I,new L(9,170),P.goldPale,.36,1),.36);return H.position.z=.05,e.add(I),{wrap:I,teal:D,gold:H}}),u=Array.from({length:8},(M,_)=>{const k=_/8*Ct+.12,R=i*.5,C=new F;C.position.set(n+Math.cos(k)*R,2,a?Math.sin(k)*R:0);const I=Math.cos(k)>=0?1:-1;return G($(C,na(38,138),P.pitchBlack,.96,1),.96).position.z=-.2,G($(C,na(20,108),P.spirit,.9,2),.9).position.z=0,G($(C,na(9,76),P.spiritGlow,.84,3),.84).position.z=.2,e.add(C),{wrap:C,dirX:I,phase:_*.85,baseX:n+Math.cos(k)*R,baseZ:a?Math.sin(k)*R:0}}),f=Ra(e,1.85,6);f.position.set(n,128,a?4:.6);const d=G($(e,co(58),P.spirit,.72,4),.72);d.position.set(n,128,a?-2:.35);const m=G($(e,co(72),P.goldPale,.9,5),.9);m.position.set(n,128,a?-1:.45),m.scale.setScalar(.01);const v=ys(e,-1,1.38,2);v.position.set(n-16,114,a?-14:-.6);const g=ys(e,1,1.38,2);g.position.set(n+16,114,a?-14:-.6);const x=new F;x.position.set(n,128,a?-8:-.3),G($(x,new zt(72,79,40),P.goldMuted,.95,3),.95).position.z=0,G($(x,new zt(50,53.5,36),P.goldPale,.9,3),.9).position.z=.1;for(let M=0;M<12;M++){const _=M/12*Ct,k=G($(x,new L(5,28),M%2===0?P.goldPale:P.ivory,.85,3),.85);k.position.set(Math.cos(_)*64,Math.sin(_)*64,.15),k.rotation.z=_-Math.PI/2}x.scale.setScalar(.2),B(x,0),e.add(x);const y=new F;y.position.set(n,210,0),G($(y,new zt(i*.8,i*.94,40),P.goldPale,.96,4),.96),a?y.rotation.x=-Math.PI/2:y.scale.y=1/$t,B(y,0),e.add(y);const w=G($(e,Ve(i*.78,i*.96),P.goldPale,.94,-1),.94);w.position.set(n,a?3:0,0),a?w.rotation.x=-Math.PI/2:w.scale.y=1/$t,w.scale.setScalar(.01),B(w,0);const b=new F;b.position.set(n,a?2:0,0),a?(G($(b,new ks(i*.88,16,10,0,Ct,0,Math.PI*.5),P.goldPale,.13,1),.13),[0,Math.PI/3,2*Math.PI/3].forEach((M,_)=>{const k=G($(b,new zt(i*.85,i*.89,24,1,0,Math.PI),_===1?P.goldPale:P.goldMuted,.62,4),.62);k.rotation.y=M})):(G($(b,new Lt(i*.86,24,0,Math.PI),P.goldPale,.12,1),.12),G($(b,new zt(i*.85,i*.89,24,1,0,Math.PI),P.goldMuted,.62,4),.62)),b.scale.setScalar(.25),B(b,0),e.add(b);const S=ho(e,24,t.x+109,i*1.05,a,!1);S.forEach(M=>{M.x0+=n,M.m.position.x=M.x0});const z=.68,T=1.92,A=2.65;return{root:e,duration:A,update(M){const _=xt(M,T,A),k=M>=z,R=Math.max(0,M-z),C=dt(Q(M/.3,0,1));if(a)c.scale.setScalar(.52+C*.5);else{const E=.52+C*.5;c.scale.set(E,E/$t,1)}l.rotation.z=M*.22,B(c,_),p.scale.setScalar(.55+C*.48),p.rotation.z=k?-z*.45:-M*.45,B(p,_*xt(M,.78,1.45));const I=dt(Q(M/.26,0,1));for(const E of h){E.wrap.scale.set(1,.15+I*.85,1);const K=k?xt(R,0,.28):1,yt=k?.5+.5*xt(R,0,.35):0;E.teal.material.opacity=.42*K*_,E.gold.material.opacity=.36*yt*_}for(const E of u)if(k){const K=dt(Q(R/.16,0,1));E.wrap.scale.set(1+K*.28,Math.max(.08,1-K*.92),1),E.wrap.rotation.z=E.dirX*K*.22,B(E.wrap,xt(R,.06,.36)*_)}else{const K=dt(Q(M/.28,0,1)),yt=M>.2?Math.sin(M*14+E.phase)*.14:0,we=M>.2?Math.sin(M*19+E.phase*1.3)*.08:0;E.wrap.scale.set(1,.1+K*(.9+we),1),E.wrap.rotation.z=yt,B(E.wrap,_)}const D=.25+dt(Q(M/.32,0,1))*.75;if(f.scale.setScalar(D),B(f,_),d.scale.setScalar(.4+dt(Q(M/.3,0,1))*.75),d.rotation.z=M*.6,B(d,k?xt(R,0,.22)*.72*_:.72*_),k){const E=Q(R/.28,0,1);m.scale.setScalar(.4+dt(E)*.95),m.rotation.z=-M*.35,B(m,_*(.55+.45*xt(R,.1,.55)))}else m.scale.setScalar(.01),B(m,0);const H=dt(Q((M-.32)/.56,0,1)),X=Q((M-.26)/.18,0,1);v.rotation.z=-.62*(1-H),g.rotation.z=.62*(1-H);const N=.22+H*.82,q=.62+H*.4;if(v.scale.set(N,q,1),g.scale.set(-N,q,1),B(v,_*X),B(g,_*X),M>=.52){const E=dt(Q((M-.56)/.28,0,1));x.scale.setScalar(.2+E*.85),x.rotation.z=M*.38,B(x,_*Q((M-.52)/.14,0,1))}else x.scale.setScalar(.2),B(x,0);if(M>=.46&&M<z+.28){const E=Ia(Q((M-.46)/(z-.46),0,1));y.position.y=k?a?3:0:210*(1-E);const K=k?xt(R,0,.28):Q((M-.46)/.08,0,1);B(y,K*_)}else B(y,0);if(k){const E=Q(R/.55,0,1),K=.45+dt(E)*1.1;a?w.scale.setScalar(K):w.scale.set(K,K/$t,1),B(w,(1-E)*.94*_)}else w.scale.setScalar(.01),B(w,0);if(k){const E=dt(Q(R/.28,0,1)),K=.92+Math.sin(R*6)*.08;b.scale.setScalar(.25+E*.75),B(b,_*K*Q(R/.14,0,1))}else b.scale.setScalar(.25),B(b,0);for(const E of S)E.m.position.y=E.y0+E.vy*Q(M/A,0,1),B(E.m,_)}}}function I0(t,o){const e=new F;e.position.set(t.x,-t.y,0);const a=!!o.is3D,s=t.toX-t.x,r=new F;r.position.set(0,a?2.2:0,0),a?r.rotation.x=-Math.PI/2:r.scale.y=1/$t,G($(r,new Lt(56,32),P.goldMuted,.16,-2),.16).position.z=-.2,G($(r,new zt(52,57,36),P.goldMuted,.9,-1),.9).position.z=-.05;const n=new F;G($(n,new zt(36,39,32),P.goldPale,.82,0),.82).position.z=.05,G($(n,new L(72,2.2),P.goldPale,.45,0),.45).position.z=.08,G($(n,new L(2.2,72),P.goldPale,.45,0),.45).position.z=.08,r.add(n),e.add(r);const i=vn(t.x+t.toX+37),c=Array.from({length:16},(p,h)=>{const u=h/16*Ct+i()*.35,f=12+i()*42,m=h%2===0?co(4.5+i()*3):new L(4+i()*1.5,4+i()*1.5),v=h%3===0?P.ivory:h%3===1?P.goldPale:P.goldMuted,g=G($(e,m,v,.92,4),.92),x=Math.cos(u)*f,y=6+i()*20,w=a?Math.sin(u)*f:0;return g.position.set(x,y,w),{m:g,x0:x,y0:y,z0:w,vy:26+i()*32,drift:s*(.15+i()*.4),spin:(i()-.5)*1.4}}),l=.85;return{root:e,duration:l,update(p){const h=Q(p/l,0,1),u=xt(p,.42,l),f=.55+dt(Q(p/.22,0,1))*.53;a?r.scale.set(f,f,f):r.scale.set(f,f/$t,1),n.rotation.z=p*.65,B(r,u);for(const d of c){const m=dt(h);d.m.position.set(d.x0+d.drift*m,d.y0+d.vy*h,d.z0),d.m.rotation.z=d.spin*h,B(d.m,u)}}}}function D0(t,o){const e=new F;e.position.set(t.x,-t.y,0);const a=!!o.is3D,s=100,r=Eo(e,s,P.goldMuted,P.goldPale,P.charcoal,a,-2),n=Ra(e,1,5);n.position.set(0,134,0);const i=Array.from({length:6},(p,h)=>{const u=h/6*Ct+Math.PI/6,f=s*.72,d=165+h%2*32,m=G($(e,new L(18+h%2*8,d),h%2===0?P.goldPale:P.ivory,.28,2),.28);return m.position.set(Math.cos(u)*f,d/2,a?Math.sin(u)*f*$t*.72:0),m}),c=ho(e,12,t.x+151,s*.85,a,!1),l=1.25;return{root:e,duration:l,update(p){const h=xt(p,.72,l),u=dt(Q(p/.3,0,1));r.scale.setScalar(.75+u*.28),B(r,h),n.scale.setScalar(.85+u*.18),B(n,h),i.forEach(f=>{f.scale.set(1,u,1),B(f,h)});for(const f of c)f.m.position.y=f.y0+f.vy*Q(p/l,0,1),B(f.m,h)}}}function R0(t,o){const e=new F;e.position.set(t.x,-t.y,0);const a=!!o.is3D,s=t.radius,r=Eo(e,s,P.goldMuted,P.silver,P.charcoal,a,-2),n=Array.from({length:8},(l,p)=>{const h=p/8*Ct+Math.PI/8,u=new F;return u.position.set(Math.cos(h)*s,0,a?Math.sin(h)*s:0),Da(u,52,.85,3),e.add(u),u}),i=ho(e,12,t.x+199,s*.88,a,!1),c=t.sec;return{root:e,duration:c,update(l){const p=dt(Q(l/.35,0,1)),h=xt(l,c-.6,c),u=p*h;B(r,u);for(const f of n)f.scale.y=p,B(f,u);for(const f of i)f.m.position.y=f.y0+l*6%28,B(f.m,u*.78)}}}function E0(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=!!o.is3D,s=G($(e,Ve(28,44),P.goldPale,.95,3),.95);a?(s.rotation.x=-Math.PI/2,s.position.y=3):s.scale.y=1/$t;const r=Da(e,120,1,4);r.position.y=140;const n=ho(e,12,t.x*1.7+t.y,130,a,!1),i=.9;return{root:e,duration:i,update(c){const l=Q(c/i,0,1),p=xt(c,.35,i),h=Ia(Q(c/.14,0,1));r.position.y=c>=.14?0:140*(1-h),s.scale.setScalar(.5+dt(l)*3.8),B(s,p),B(r,p);for(const u of n)u.m.position.y=u.y0+u.vy*dt(l)*1.5,B(u.m,p)}}}function $0(t,o){const e=new F;e.position.set(t.x,o.is3D?52:-t.y+52,0);const a=!!o.is3D,s=G($(e,Ve(18,28),P.goldMuted,.92,2),.92),r=G($(e,co(24),P.spiritGlow,.95,4),.95),n=G($(e,new L(5.5,24),P.ink,.98,5),.98),i=Array.from({length:8},(l,p)=>{const h=p/8*Ct,u=G($(e,U0(24,9,4),p%2===0?P.spiritDark:P.ink,.94,3),.94);return u.rotation.z=h-Math.PI/2,{m:u,vx:Math.cos(h)*90,vy:Math.sin(h)*90,vz:a?Math.sin(h*2)*44:0}}),c=.82;return{root:e,duration:c,update(l){const p=Q(l/c,0,1),h=xt(l,.34,c),u=dt(p);s.scale.setScalar(.6+u*2),r.scale.setScalar(.6+u*1.4),n.scale.set(1-u*.55,.85+u*.7,1),B(s,h),B(r,h),B(n,xt(l,.16,.52));for(const f of i)f.m.position.set(f.vx*u,f.vy*u,f.vz*u),B(f.m,h)}}}function kl(t,o,e=1/0,a=1/0){switch(t.kind){case"cast":return t.vfxId==="priest_cross"?Hs(t,o):t.vfxId==="priest_cross_swing"?C0(t,a):t.vfxId==="priest_verse"?P0(t,o):t.vfxId==="priest_grasp"?cr(t,o):t.vfxId==="priest_spirit_rend"?t0(t):t.vfxId==="priest_seal_rite"?F0(t,o):t.vfxId==="priest_scripture"?Zr(t):t.vfxId==="priest_heal_light"?Qr(t):t.vfxId==="priest_prayer"?D0(t,o):null;case"scatter":return t.vfxId==="priest_bandage"?I0(t,o):t.vfxId==="priest_light_step"?ni(t):null;case"zone":return t.vfxId==="priest_sanctuary"?R0(t,o):t.vfxId==="priest_holy_ground"?Ir(t):t.vfxId==="priest_soul_judgment"?ji(t,o,e):null;case"impact":return t.vfxId==="priest_cross_swing"?T0(t):t.vfxId==="priest_sanctuary"?E0(t,o):null;case"bloom":return t.markId==="spirit_brand"?$0(t,o):null;default:return null}}const pt=Math.PI*2,W=rt.clamp,Oe=t=>1-(1-W(t,0,1))**3,Ot=(t,o,e)=>1-W((t-o)/Math.max(1e-4,e-o),0,1),ot=[16777215,16766287,12616956,3718648],J={deepPlum:3543129,amethyst:8137448,orchid:11032055,lavender:12616956,milkyPink:15317247,skyBlue:3718648,warmYellow:16766287,white:16777215,darkBacking:1443115},V=t=>({value:new Se(t)});function Be(t,o){const e=Math.sin(t*12.9898+o*78.233)*43758.5453;return e-Math.floor(e)}const G0=`
  varying vec2 vUv;
  uniform float uRot;
  uniform float uViewZ;
  void main() {
    vUv = uv * 2.0 - 1.0;
    float c = cos(uRot);
    float s = sin(uRot);
    vec2 p = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(modelViewMatrix[0].xyz);
    float sy = length(modelViewMatrix[1].xyz);
    mvCenter.xy += vec2(p.x * sx, p.y * sy);
    mvCenter.z += uViewZ * sx;
    gl_Position = projectionMatrix * mvCenter;
  }
`,ye=`
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = m * p * 2.02;
      a *= 0.5;
    }
    return v;
  }
  /** Sharp concave 4-point cross-star SDF (exact crystal-ball sparkle silhouette). */
  float sharpCrossStar(vec2 p, float r, float pinch) {
    vec2 q = abs(p) / max(r, 0.0001);
    float d = pow(q.x, pinch) + pow(q.y, pinch);
    return 1.0 - smoothstep(0.68, 1.0, d);
  }
`,$o=`
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec3 uColor;
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float soft = exp(-r * r * 3.4) * (1.0 - smoothstep(0.65, 1.0, r));
    gl_FragColor = vec4(uColor, soft * uOpacity);
    #include <colorspace_fragment>
  }
`,L0=`
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`,V0=`
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uMilky;
  uniform vec3 uSky;
  uniform vec3 uGold;

  ${ye}

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.5);

    // Camera-aligned spherical coords: sp.y > 0 deep violet upper dome, sp.y < 0 milky lavender stardust crescent
    vec2 sp = N.xy;
    float rad = length(sp);

    // Refracted interior parallax coordinates for lustrous depth
    vec2 parallaxUv = sp * 1.45 - V.xy * 0.24;
    float swirlA = fbm(parallaxUv * 2.5 + vec2(uTime * 0.5, -uTime * 0.3));
    float swirlB = fbm(parallaxUv * 5.0 - vec2(uTime * 0.75, uTime * 0.4));

    // Faithful to crystal ball reference: rich deep plum-violet upper 55%, vibrant amethyst midtone
    float upperMask = smoothstep(-0.22, 0.55, sp.y + (swirlA - 0.5) * 0.18);
    vec3 bodyCol = mix(uMid, uDeep, upperMask);

    // Curved milky lavender-pink stardust arc sweeping across the lower-left interior
    float curve = sp.y + 0.38 - 0.24 * sp.x + 0.06 * sin(sp.x * 4.0 + uTime * 2.2);
    float milkyBelt = exp(-pow(curve / 0.29, 2.0)) * (0.68 + 0.36 * swirlB);
    float bottomMist = smoothstep(-0.08, -0.88, sp.y) * 0.52;
    float nebulaAmt = clamp(milkyBelt * 0.85 + bottomMist, 0.0, 1.0);
    bodyCol = mix(bodyCol, uMilky, nebulaAmt * 0.76);

    // Fine granular glittering stardust grains concentrated along the lower milky arc
    vec2 dustGrid = floor(parallaxUv * 22.0 + vec2(uTime * 0.7, -uTime * 0.4));
    float dustSeed = hash21(dustGrid);
    float dustTwinkle = 0.5 + 0.5 * sin(uTime * 11.0 + dustSeed * 40.0);
    float dustGrain = smoothstep(0.72, 0.97, dustSeed) * dustTwinkle * (0.18 + 0.95 * nebulaAmt);
    vec3 dustCol = mix(vec3(1.0), mix(uSky, uGold, step(0.86, dustSeed)), 0.42);
    bodyCol += dustCol * dustGrain * 0.85;

    // 4 razor-sharp 4-point cross-stars suspended inside the crystal ball (high contrast against deep plum upper dome!)
    float drift = sin(uTime * 2.2) * 0.025;
    float s1 = sharpCrossStar(sp - vec2(-0.18 + drift, 0.32 + drift * 0.5), 0.185, 0.42);
    float s2 = sharpCrossStar(sp - vec2(0.11 - drift * 0.6, 0.04 + drift * 0.4), 0.145, 0.42);
    float s3 = sharpCrossStar(sp - vec2(0.52 + drift * 0.4, 0.40 - drift * 0.4), 0.095, 0.44);
    float s4 = sharpCrossStar(sp - vec2(-0.56 - drift * 0.3, 0.15 + drift * 0.6), 0.085, 0.44);
    float tw1 = 0.84 + 0.16 * sin(uTime * 8.5);
    float tw2 = 0.78 + 0.22 * sin(uTime * 10.2 + 1.8);
    float tw3 = 0.75 + 0.25 * sin(uTime * 12.6 + 3.4);
    bodyCol = mix(bodyCol, vec3(1.0, 0.99, 1.0), clamp(s1 * tw1 + s2 * tw2, 0.0, 1.0));
    bodyCol = mix(bodyCol, mix(vec3(1.0), uSky, 0.45), clamp(s3 * tw3, 0.0, 1.0));
    bodyCol = mix(bodyCol, mix(vec3(1.0), uGold, 0.45), clamp(s4 * tw2, 0.0, 1.0));

    // Glossy crystal-glass curved specular crescent on left/upper-left edge (from reference)
    vec3 lightDir = normalize(vec3(-0.56, 0.58, 0.58));
    vec3 H = normalize(lightDir + V);
    float specTight = pow(max(dot(N, H), 0.0), 56.0) * 0.85;
    float crescentSpec = smoothstep(0.60, 0.88, rad) * smoothstep(-0.20, -0.82, sp.x) * smoothstep(-0.42, 0.45, sp.y) * 0.58;
    bodyCol += vec3(1.0, 0.97, 1.0) * (specTight + crescentSpec);

    // Subtle iridescent glass rim along the sphere boundary (clean, never washing out interior)
    vec3 rimCol = mix(vec3(1.0), mix(uMilky, uSky, 0.35), 0.45);
    bodyCol += rimCol * fresnel * 0.82;

    // Gentle crystal-orb translucency: see-through glass center (~0.64), denser reflective rim (~0.88), crisp stars/specular
    float starBoost = clamp(s1 + s2 + s3 + s4 + specTight + crescentSpec * 0.7, 0.0, 1.0);
    float glassAlpha = mix(0.64, 0.88, fresnel);
    float alpha = smoothstep(0.0, 0.11, ndv) * max(glassAlpha, 0.92 * starBoost) * uOpacity;
    gl_FragColor = vec4(bodyCol, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`,B0=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uPurple;
  uniform vec3 uLavender;
  uniform vec3 uSky;
  uniform vec3 uGold;

  ${ye}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float ang = atan(vUv.y, vUv.x);

    // Strictly circular silhouette with ultra-gentle breathing (sphere r=15 inside 64px quad -> r0 ≈ 0.47)
    float breath = 0.004 * sin(uTime * 5.2);
    float r0 = 0.472 + breath;
    float d = r - r0;

    // Keep sphere interior unobstructed while softly bleeding thicker white light outward from the exact circular rim
    float outsideMask = smoothstep(0.415, 0.47, r);
    float crispRim = exp(-pow(d / 0.048, 2.0)) * outsideMask;
    float whiteBleed = exp(-pow(max(0.0, d) / 0.21, 2.0)) * outsideMask;
    float softAura = exp(-pow(max(0.0, d) / 0.34, 2.0)) * outsideMask * 0.45;

    // Gentle even shimmer around the circle
    float shimmer = 0.90 + 0.10 * sin(ang * 4.0 + uTime * 4.5);
    float edgeFade = 1.0 - smoothstep(0.84, 1.0, r);

    vec3 outerTint = mix(uLavender, uSky, 0.25 * (0.5 + 0.5 * sin(ang * 2.0 - uTime * 3.0)));
    vec3 rimCol = mix(outerTint, vec3(1.0, 0.995, 1.0), clamp(crispRim * 0.96 + whiteBleed * 0.80, 0.0, 1.0));
    rimCol += vec3(1.0) * (crispRim * 0.42 + whiteBleed * 0.18);

    float alpha = (crispRim * 0.95 + whiteBleed * 0.64 + softAura) * shimmer * edgeFade * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(rimCol, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`,W0=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,N0=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uPurple;
  uniform vec3 uLavender;
  uniform vec3 uSky;

  ${ye}

  void main() {
    // vUv.x: 0 at tail, 1 at orb; vUv.y: 0..1 across width
    float u = vUv.x;
    float v = abs(vUv.y * 2.0 - 1.0);
    float n = fbm(vec2(u * 4.5 - uTime * 5.0, vUv.y * 3.2));
    float widthMask = 1.0 - smoothstep(0.05, 0.88 * (0.35 + 0.65 * u), v + (n - 0.5) * 0.22);
    float lenMask = smoothstep(0.0, 0.68, u) * (1.0 - smoothstep(0.92, 1.0, u));
    float core = exp(-v * v * 9.0) * u;
    vec3 col = mix(uPurple, mix(uLavender, uSky, 0.35 * n), clamp(u * 0.85 + core * 0.4, 0.0, 1.0));
    col += vec3(1.0) * core * 0.45;
    float a = widthMask * lenMask * (0.55 + 0.45 * n) * uOpacity;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`,H0=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPhase;
  uniform vec3 uColor;

  ${ye}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float twinkle = 0.78 + 0.22 * sin(uTime * 16.0 + uPhase);

    // Primary sharp concave 4-point cross-star
    float mainStar = sharpCrossStar(vUv, 0.93, 0.40);
    // Crisp inner needle spine along X & Y axes
    float needleH = exp(-abs(vUv.y) * 15.0) * (1.0 - smoothstep(0.0, 0.94, abs(vUv.x)));
    float needleV = exp(-abs(vUv.x) * 15.0) * (1.0 - smoothstep(0.0, 0.94, abs(vUv.y)));
    float needles = max(needleH, needleV) * 0.88;

    // Subtle 45-degree inner diamond glint
    vec2 diag = vec2(vUv.x + vUv.y, vUv.y - vUv.x) * 0.7071;
    float subStar = sharpCrossStar(diag, 0.34, 0.48) * 0.48;

    // Bright pinpoint core + soft colored halo
    float core = exp(-r * r * 24.0);
    float halo = exp(-r * r * 4.6) * 0.42;

    float shape = clamp(max(mainStar, max(needles, subStar)) + core * 0.82, 0.0, 1.0);
    vec3 col = mix(uColor, vec3(1.0), clamp(core * 0.78, 0.0, 1.0));
    float a = clamp(shape + halo, 0.0, 1.0) * twinkle * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`,Ea=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uRadius;
  uniform float uWidth;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform vec3 uCore;
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float ang = atan(vUv.y, vUv.x);
    float shimmer = 0.82 + 0.18 * sin(ang * 8.0 + uTime * 12.0);
    float d = abs(r - uRadius);
    float sharp = 1.0 - smoothstep(uWidth * 0.35, uWidth, d);
    float glow = exp(-pow(d / (uWidth * 1.9), 2.0)) * 0.48;
    float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
    vec3 col = mix(uColor, uCore, clamp(sharp * 0.85, 0.0, 1.0));
    float a = max(sharp, glow) * shimmer * edgeFade * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`,wa=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uTint;

  ${ye}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    vec2 p = vUv * 2.0 + vec2(uSeed * 7.3, uSeed * 4.1);
    float n1 = fbm(p - vec2(0.0, uTime * 0.55));
    float n2 = fbm(p * 2.1 + vec2(uTime * 0.35, -uTime * 0.45));
    float gauss = exp(-r * r * 3.2) * (1.0 - smoothstep(0.62, 1.0, r));
    float billow = gauss * (0.55 + 0.60 * n1) * (0.72 + 0.38 * n2);

    float mist = smoothstep(uErode * 0.72, uErode * 0.72 + 0.42, billow);
    vec3 col = mix(uDeep, uMid, clamp(n1 * 0.85 + 0.20, 0.0, 1.0));
    col = mix(col, uTint, clamp(n2 * 0.42 * (1.0 - r * 0.35), 0.0, 0.50));

    float a = clamp(mist * 0.58, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;function Bt(t,o,e,a,s={}){const r=new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,blending:s.additive?de:fo,uniforms:{uTime:{value:0},uOpacity:{value:1},uRot:{value:s.rot??0},uViewZ:{value:s.viewZ??0},...a},vertexShader:G0,fragmentShader:e}),n=new j(new L(o,o),r);return n.renderOrder=s.order??0,n.frustumCulled=!1,t.add(n),n}function Ut(t,o,e,a,s={}){return Bt(t,o,H0,{uColor:V(e),uPhase:{value:a}},{additive:!0,order:s.order??6,viewZ:s.viewZ??0,rot:s.rot??0})}function ws(t,o=1,e){const a=new F,s=!e;a.position.set(t.x,-t.y,0);const r=Math.sign(t.vx)||1,n=Math.max(.12,t.life),i=new F;a.add(i);const c=Bt(i,56,$o,{uColor:V(J.darkBacking)},{additive:!1,order:1,viewZ:-16}),l=new at({transparent:!0,depthTest:!0,depthWrite:!1,side:bs,blending:fo,uniforms:{uTime:{value:0},uOpacity:{value:1},uDeep:V((e==null?void 0:e.deep)??J.deepPlum),uMid:V((e==null?void 0:e.mid)??J.amethyst),uMilky:V((e==null?void 0:e.milky)??J.milkyPink),uSky:V(J.skyBlue),uGold:V(J.warmYellow)},vertexShader:L0,fragmentShader:V0}),p=new j(new ks(15,32,24),l);p.renderOrder=3,p.frustumCulled=!1,i.add(p);const h=Bt(i,64,B0,{uPurple:V(J.amethyst),uLavender:V((e==null?void 0:e.rim)??J.lavender),uSky:V(J.skyBlue),uGold:V(J.warmYellow)},{additive:!0,order:2,viewZ:-2}),u=new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,blending:de,uniforms:{uTime:{value:0},uOpacity:{value:.65},uPurple:V(J.amethyst),uLavender:V(J.lavender),uSky:V(J.skyBlue)},vertexShader:W0,fragmentShader:N0}),f=new L(66,22),d=new j(f,u);d.position.set(-r*34,0,-2),r<0&&(d.scale.x=-1),d.renderOrder=2,d.frustumCulled=!1,d.visible=s,i.add(d);const m=(s?[{dist:19,yOff:6.5,size:11.5,color:ot[0],phase:.2},{dist:28,yOff:-7.5,size:10,color:ot[2],phase:1.5},{dist:38,yOff:4.5,size:9,color:ot[1],phase:2.9},{dist:47,yOff:-5,size:8.5,color:ot[3],phase:4.1},{dist:56,yOff:3,size:7,color:ot[0],phase:5.3},{dist:24,yOff:-1.5,size:8,color:ot[3],phase:3.6}]:[]).map(g=>({...g,mesh:Ut(i,g.size,g.color,g.phase,{order:5,viewZ:3})})),v=Ut(i,36,J.white,0,{order:7,viewZ:16});return{root:a,duration:n,update(g,x){a.userData.synced||(a.position.x+=t.vx*x);const y=W(g/.09,0,1),w=y<.6?.45+y/.6*.67:1.12-(y-.6)/.4*.12,b=o>1,S=b?1:Ot(g,n-.06,n),z=b?W((g-(n-.35))/.35,0,1)**2:0;if(b){const M=.3+.7*Oe(W(g/.35,0,1));i.scale.setScalar(o*M*(1+.02*Math.sin(g*5)+z*(.2+.05*Math.sin(g*60))))}else i.scale.setScalar(w);c.material.uniforms.uOpacity.value=.24*S,l.uniforms.uTime.value=g,l.uniforms.uOpacity.value=S,h.material.uniforms.uTime.value=g,h.material.uniforms.uOpacity.value=(.9+.1*Math.sin(g*16))*S;const T=W(g/.06,0,1);u.uniforms.uTime.value=g,u.uniforms.uOpacity.value=(b?.3:.58)*T*S;for(let M=0;M<m.length;M++){const _=m[M],k=(g*(b?.9:2.4)+M*.19)%1,R=14+k*(_.dist+18),C=Math.sin(g*10+_.phase)*3.5+_.yOff*(.4+.6*k);_.mesh.position.set(-r*R,C,0);const I=Math.sin(k*Math.PI);_.mesh.scale.setScalar(.55+.55*I),_.mesh.material.uniforms.uTime.value=g,_.mesh.material.uniforms.uOpacity.value=I*.92*T*S}const A=Ot(g,0,.13);v.scale.setScalar(.5+(1-A)*.95),v.material.uniforms.uTime.value=g,v.material.uniforms.uOpacity.value=A*.95}}}function q0(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=.48,s=(Be(t.x,t.y)-.5)*.65,r=Bt(e,42,Ea,{uRadius:{value:.24},uWidth:{value:.11},uColor:V(J.amethyst),uCore:V(J.lavender)},{additive:!0,order:3,viewZ:6}),n=Ut(e,22,J.lavender,.1,{order:5,viewZ:10}),c=[{ang:.35,dist:24,yLift:6,zSpread:5,size:15,color:ot[0],phase:.4,delay:0},{ang:1.55,dist:21,yLift:9,zSpread:-4,size:13.5,color:ot[1],phase:1.7,delay:.01},{ang:2.75,dist:25,yLift:5,zSpread:4,size:14,color:ot[2],phase:2.8,delay:0},{ang:4.1,dist:22,yLift:3,zSpread:-5,size:13,color:ot[3],phase:4.1,delay:.02},{ang:5.35,dist:17,yLift:7,zSpread:4,size:11,color:ot[0],phase:5.2,delay:.01},{ang:2.1,dist:14,yLift:8,zSpread:-3,size:10.5,color:ot[2],phase:3.1,delay:.02}].map(l=>{const p=l.ang+s;return{...l,dx:Math.cos(p)*l.dist,dy:Math.sin(p)*l.dist*.85+l.yLift,dz:o.is3D?l.zSpread:0,mesh:Ut(e,l.size,l.color,l.phase,{order:6,viewZ:8})}});return{root:e,duration:a,update(l){const p=W(l/.2,0,1);r.material.uniforms.uTime.value=l,r.material.uniforms.uRadius.value=.22+.56*Oe(p),r.material.uniforms.uWidth.value=.11*(1-p*.55),r.material.uniforms.uOpacity.value=(1-p)**1.5*.48;const h=Ot(l,0,.11);n.scale.setScalar(.55+(1-h)*.55),n.material.uniforms.uTime.value=l,n.material.uniforms.uOpacity.value=h*.65;for(const u of c){const f=Math.max(0,l-u.delay),d=W(f/(a-u.delay),0,1),m=1-Math.exp(-5.8*d);u.mesh.position.set(u.dx*m,u.dy*m+d*4,u.dz*m);const v=W(d/.14,0,1)*(1-Math.max(0,d-.5)/.5*.5);u.mesh.scale.setScalar(v),u.mesh.material.uniforms.uTime.value=l,u.mesh.material.uniforms.uOpacity.value=.85*(1-d**1.65)*W(d/.08,0,1)}}}}function ra(t,o){const e=new F;e.position.set(t.x,o.is3D?50:-(t.y-50),o.is3D?10:0);const a=.86,s=(Be(t.x,t.y)-.5)*.45,r=Bt(e,98,$o,{uColor:V(J.darkBacking)},{additive:!1,order:1,viewZ:-8}),i=[{ang:0,dist:0,size:74,tint:J.orchid,seed:.13,delay:0,zOff:2},{ang:.85,dist:11,size:56,tint:J.lavender,seed:.41,delay:.015,zOff:3},{ang:3.95,dist:11,size:58,tint:J.amethyst,seed:.73,delay:.01,zOff:2}].map(f=>{const d=f.ang+s;return{...f,tx:Math.cos(d)*f.dist,ty:Math.sin(d)*f.dist*.85+4,tz:o.is3D?f.zOff:0,mesh:Bt(e,f.size,wa,{uErode:{value:0},uSeed:{value:f.seed},uDeep:V(J.deepPlum),uMid:V(J.amethyst),uTint:V(f.tint)},{additive:!0,order:2,viewZ:f.zOff})}}),c=Ut(e,68,J.white,0,{order:8,viewZ:14}),l=Ut(e,44,J.warmYellow,1.2,{order:7,viewZ:13,rot:Math.PI/4}),p=Bt(e,88,Ea,{uRadius:{value:.16},uWidth:{value:.08},uColor:V(J.amethyst),uCore:V(J.lavender)},{additive:!0,order:4,viewZ:6}),u=[{ang:0,r0:0,r1:3,lift:2,size:52,color:ot[0],phase:0,delay:0,zOff:13},{ang:.52,r0:13,r1:16,lift:5,size:44,color:ot[2],phase:1.5,delay:.02,zOff:12},{ang:2.15,r0:14,r1:17,lift:6,size:42,color:ot[1],phase:2.9,delay:.03,zOff:11},{ang:3.72,r0:13,r1:16,lift:2,size:40,color:ot[3],phase:4.2,delay:.02,zOff:12},{ang:5.2,r0:12,r1:15,lift:3,size:43,color:ot[0],phase:5.4,delay:.04,zOff:11},{ang:.2,r0:11,r1:42,lift:8,size:24,color:ot[1],phase:.6,delay:.01,zOff:10},{ang:.92,r0:10,r1:38,lift:12,size:21,color:ot[3],phase:1.8,delay:.02,zOff:9},{ang:1.62,r0:11,r1:43,lift:11,size:23,color:ot[0],phase:2.7,delay:.01,zOff:10},{ang:2.38,r0:10,r1:37,lift:8,size:20,color:ot[2],phase:3.6,delay:.03,zOff:9},{ang:3.05,r0:11,r1:40,lift:5,size:22,color:ot[3],phase:4.5,delay:.02,zOff:10},{ang:3.68,r0:10,r1:36,lift:2,size:19.5,color:ot[1],phase:5.1,delay:.02,zOff:8},{ang:4.35,r0:11,r1:39,lift:3,size:21.5,color:ot[0],phase:.9,delay:.01,zOff:10},{ang:4.98,r0:10,r1:38,lift:5,size:20.5,color:ot[2],phase:2.2,delay:.03,zOff:9},{ang:5.62,r0:11,r1:41,lift:7,size:22.5,color:ot[3],phase:3.4,delay:.02,zOff:10},{ang:1.28,r0:8,r1:30,lift:13,size:17,color:ot[2],phase:4.8,delay:.04,zOff:11}].map(f=>{const d=f.ang+s;return{...f,ca:Math.cos(d),sa:Math.sin(d),mesh:Ut(e,f.size,f.color,f.phase,{order:6,viewZ:f.zOff})}});return{root:e,duration:a,update(f){const d=W(f/a,0,1),m=.45+.72*(1-Math.exp(-6.5*d));r.scale.setScalar(m),r.material.uniforms.uOpacity.value=.76*W(d/.08,0,1)*Ot(f,.28,a);for(const w of i){const b=Math.max(0,f-w.delay),S=W(b/(a-w.delay),0,1),z=1-Math.exp(-6.2*S);w.mesh.position.set(w.tx*z,w.ty*z+S*10,w.tz);const T=(.38+.88*z)*(1+S*.14);w.mesh.scale.setScalar(T),w.mesh.material.uniforms.uTime.value=f,w.mesh.material.uniforms.uErode.value=.06+Math.max(0,S-.28)/.72*.88,w.mesh.material.uniforms.uOpacity.value=W(S/.08,0,1)*(1-S**2.2)}const v=W(f/.22,0,1),g=v<.3?.35+v/.3*.9:1.25-(v-.3)/.7*.55;c.scale.setScalar(g),c.material.uniforms.uTime.value=f,c.material.uniforms.uOpacity.value=Ot(f,.04,.22);const x=Ot(f,.02,.19);l.scale.setScalar(.5+(1-x)*.7),l.material.uniforms.uTime.value=f,l.material.uniforms.uOpacity.value=x*.85;const y=W(f/.34,0,1);p.material.uniforms.uTime.value=f,p.material.uniforms.uRadius.value=.18+.7*Oe(y),p.material.uniforms.uWidth.value=.12*(1-y*.55),p.material.uniforms.uOpacity.value=(1-y)**1.35*.88;for(const w of u){const b=Math.max(0,f-w.delay),S=W(b/(a-w.delay),0,1),z=1-Math.exp(-5*S),T=w.r0+(w.r1-w.r0)*z;w.mesh.position.set(w.ca*T,w.sa*T*.9+w.lift*S,o.is3D?(w.zOff-8)*z:0);const A=W(S/.12,0,1),M=1-Math.max(0,S-.58)/.42*.48;w.mesh.scale.setScalar(A*M),w.mesh.material.uniforms.uTime.value=f,w.mesh.material.uniforms.uOpacity.value=A*(1-S**1.8)}}}}const fe=[{dark:1443115,deep:5774520,mid:11032055,bright:14860031,core:16511743,liquidHex:"#a855f7",liquidDark:"#5b21b6",liquidLight:"#f3d8ff",sparkles:[16777215,12616956,15317247,16766287]},{dark:400179,deep:223649,mid:3718648,bright:12248829,core:15792639,liquidHex:"#38bdf8",liquidDark:"#0369a1",liquidLight:"#e0f2fe",sparkles:[16777215,3718648,12248829,16766287]},{dark:2824196,deep:11817737,mid:16498468,bright:16707722,core:16776171,liquidHex:"#fbbf24",liquidDark:"#b45309",liquidLight:"#fef9c3",sparkles:[16777215,16766287,16707722,12616956]}];function $a(t){const o=(Math.floor(t??0)%fe.length+fe.length)%fe.length;return fe[o]}const xs=new Map;function Z0(t){const o=(Math.floor(t)%fe.length+fe.length)%fe.length,e=xs.get(o);if(e)return e;const a=fe[o],s=64,r=document.createElement("canvas");r.width=s,r.height=s;const n=r.getContext("2d");n.clearRect(0,0,s,s);const i=32,c=39,l=16,p=n.createRadialGradient(i,c,4,i,c,26);p.addColorStop(0,a.liquidLight),p.addColorStop(.55,a.liquidHex+"55"),p.addColorStop(1,"rgba(0,0,0,0)"),n.fillStyle=p,n.beginPath(),n.arc(i,c,26,0,pt),n.fill(),n.fillStyle="#181124",n.beginPath(),n.roundRect(i-6,7,12,10,3),n.fill(),n.fillStyle="#c48a52",n.beginPath(),n.roundRect(i-4.5,8.5,9,7.5,2),n.fill(),n.fillStyle="#e6b885",n.fillRect(i-3,9.5,3,5.5),n.fillStyle="#181124",n.beginPath(),n.roundRect(i-7.5,14,15,5,2.5),n.roundRect(i-5.5,17,11,9,2),n.arc(i,c,l+2.2,0,pt),n.fill(),n.fillStyle="#252942",n.beginPath(),n.roundRect(i-3.5,17.5,7,9,1.5),n.arc(i,c,l,0,pt),n.fill(),n.save(),n.beginPath(),n.arc(i,c,l-.8,0,pt),n.clip();const h=n.createLinearGradient(i,c-6,i,c+l);h.addColorStop(0,a.liquidLight),h.addColorStop(.32,a.liquidHex),h.addColorStop(1,a.liquidDark),n.fillStyle=h,n.fillRect(i-l,c-5.5,l*2,l*2),n.fillStyle=a.liquidLight,n.beginPath(),n.ellipse(i,c-5.2,l-2.2,3.2,0,0,pt),n.fill();const u=n.createRadialGradient(i-2,c+4,1,i,c+4,11);u.addColorStop(0,"rgba(255,255,255,0.62)"),u.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=u,n.beginPath(),n.arc(i,c+4,11,0,pt),n.fill(),n.fillStyle="#ffffff",n.beginPath(),n.arc(i+4.5,c+3,2.2,0,pt),n.arc(i-3.5,c+7.5,1.6,0,pt),n.arc(i+1.5,c-.5,1.2,0,pt),n.fill(),n.restore(),n.fillStyle="#dbeafe",n.beginPath(),n.roundRect(i-5.8,15.2,11.6,2.6,1.3),n.fill(),n.strokeStyle="rgba(255,255,255,0.88)",n.lineWidth=2.4,n.lineCap="round",n.beginPath(),n.arc(i,c,l-3.5,Math.PI*1.08,Math.PI*1.44),n.stroke(),n.fillStyle="#ffffff",n.beginPath(),n.arc(i-8.5,c+4.5,1.6,0,pt),n.fill();const f=new Ma(r);return f.colorSpace=zs,f.minFilter=no,f.magFilter=no,f.needsUpdate=!0,xs.set(o,f),f}const j0=`
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uTint;
  void main() {
    vec2 uv01 = vUv * 0.5 + 0.5;
    if (uv01.x < 0.0 || uv01.x > 1.0 || uv01.y < 0.0 || uv01.y > 1.0) discard;
    vec4 tex = texture2D(uMap, uv01);
    if (tex.a < 0.01) discard;
    vec3 col = tex.rgb + uTint * 0.14 * tex.a;
    gl_FragColor = vec4(col, tex.a * uOpacity);
    #include <colorspace_fragment>
  }
`,X0=`
  varying vec2 vUv;
  uniform float uOpacity;
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float a = (1.0 - smoothstep(0.25, 1.0, r)) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(0.03, 0.02, 0.08, a);
    #include <colorspace_fragment>
  }
`,mo=`
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,K0=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uFlash;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uCore;

  ${ye}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    // Multi-lobe billowing silhouette with smooth soft falloff (never a hard outline)
    vec2 p = vUv * 2.25 + vec2(uSeed * 9.7, uSeed * 5.3);
    float n1 = fbm(p - vec2(0.0, uTime * 0.95));
    float n2 = fbm(p * 2.05 + vec2(uTime * 0.5, -uTime * 0.7));
    float radial = exp(-r * r * 2.35) * (1.0 - smoothstep(0.58, 1.0, r));
    float density = radial * (0.58 + 0.56 * n1) * (0.76 + 0.36 * n2);

    // Alpha erosion dissolve as smoke dissipates
    float thresh = uErode * 0.78;
    float smokeMask = smoothstep(thresh, thresh + 0.34, density);
    if (smokeMask < 0.005) discard;

    // Volumetric top-lit cloud shading (bright pastel crest, saturated body, deep under-belly)
    float lit = clamp(vUv.y * 0.42 + 0.52 + (n1 - 0.5) * 0.46 + (1.0 - r) * 0.22, 0.0, 1.0);
    vec3 col = mix(uDeep, uMid, smoothstep(0.14, 0.60, lit));
    col = mix(col, uBright, smoothstep(0.54, 0.95, lit));

    // Luminous reaction shimmer inside the billowing cloud + initial flash boost
    float glowCore = exp(-r * r * 4.5) * (0.35 + 0.65 * n2);
    col = mix(col, uCore, clamp(glowCore * (0.35 + uFlash * 0.65), 0.0, 0.92));

    float alpha = clamp(smokeMask * 0.86, 0.0, 0.94) * uOpacity;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;function Y0(t,o,e,a=20,s=6){const r=[],n=[],i=[],c=[];for(let h=0;h<=s;h++){const u=h/s,f=t+(o-t)*Math.pow(u,.85),d=u*e,m=Math.sin(u*Math.PI);for(let v=0;v<=a;v++){const g=v/a,x=g*pt;r.push(Math.cos(x)*f,d,Math.sin(x)*f),n.push(g,u),i.push(m)}}const l=a+1;for(let h=0;h<s;h++)for(let u=0;u<a;u++){const f=h*l+u,d=f+1,m=(h+1)*l+u,v=m+1;c.push(f,m,d,d,m,v)}const p=new kt;return p.setAttribute("position",new tt(r,3)),p.setAttribute("uv",new tt(n,2)),p.setAttribute("aVertexAlpha",new tt(i,1)),p.setIndex(c),p.computeVertexNormals(),p}const J0=`
  attribute float aVertexAlpha;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vUv = uv;
    vAlpha = aVertexAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Q0=`
  varying vec2 vUv;
  varying float vAlpha;
  uniform float uTime;
  uniform float uErode;
  uniform float uOpacity;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uCore;

  ${ye}

  void main() {
    // Seamless wrap around cylinder using cos/sin of U
    float ang = vUv.x * 6.2831853;
    vec2 flow = vec2(cos(ang) * 1.8, sin(ang) * 1.8) + vec2(0.0, vUv.y * 3.2 - uTime * 5.2);
    float n1 = fbm(flow);
    float n2 = fbm(flow * 2.1 + vec2(2.4, -uTime * 3.6));
    float streak = smoothstep(uErode, uErode + 0.36, n1 * 0.72 + n2 * 0.42);
    float a = streak * vAlpha * uOpacity;
    if (a < 0.005) discard;
    vec3 col = mix(uMid, uBright, clamp(n2 + (1.0 - vUv.y) * 0.35, 0.0, 1.0));
    col = mix(col, uCore, clamp(pow(1.0 - vUv.y, 2.0) * 0.75 + streak * 0.25, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`,tl=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uExpand;
  uniform float uDry;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uDark;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uCore;

  ${ye}

  void main() {
    float expand = max(0.05, uExpand);
    vec2 q = vUv / expand;
    float r = length(q);
    if (r > 1.05) discard;

    float ang = atan(q.y, q.x);
    float nShape = fbm(q * 2.2 + vec2(uSeed * 6.1, uSeed * 3.7));
    float nFlow = fbm(q * 3.4 + vec2(uTime * 0.38, -uTime * 0.31) + uSeed * 2.0);
    float nCaustic = fbm(q * 5.6 - vec2(uTime * 0.55, uTime * 0.42));

    // Organic splattered puddle contour (matches gameplay circle ~0.82 radius inside 2.3x quad)
    float puddleEdge = 0.77
      + 0.068 * sin(ang * 3.0 + uSeed * 6.28)
      + 0.044 * cos(ang * 5.0 - uSeed * 4.1)
      + 0.026 * sin(ang * 8.0 + uSeed * 2.7)
      + (nShape - 0.5) * 0.11;

    float field = puddleEdge - r;
    // Crisp liquid boundary + dry-out erosion (no dark outline, no satellite dots)
    float dryCut = uDry * (0.55 + 0.55 * nShape);
    float mask = smoothstep(dryCut - 0.008, dryCut + 0.018, field);
    if (mask < 0.005) discard;

    // Brighten smoothly toward the outer edge, blending softly with the interior liquid
    float outerBright = smoothstep(0.18, 0.78, r) * (1.0 - smoothstep(0.84, 1.0, r) * 0.25);
    float softRim = smoothstep(dryCut + 0.16, dryCut + 0.02, field) * mask;
    float ripple = 0.5 + 0.5 * sin(r * 18.0 - uTime * 3.8 + nFlow * 3.2);
    float caustic = smoothstep(0.50, 0.82, nCaustic * 0.72 + ripple * 0.35) * (1.0 - smoothstep(0.68, 0.90, r));

    // Delicate thin-line simmering surface bubbles (3 deterministic cycling rings)
    float bubbles = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float cyc = fract(uTime * (0.68 + fi * 0.16) + fi * 0.37 + uSeed);
      vec2 bc = vec2(
        cos(fi * 2.1 + uSeed * 5.0 + floor(uTime * (0.68 + fi * 0.16) + fi * 0.37) * 1.7),
        sin(fi * 2.1 + uSeed * 5.0 + floor(uTime * (0.68 + fi * 0.16) + fi * 0.37) * 2.3)
      ) * (0.18 + 0.34 * fract(fi * 0.618 + uSeed));
      float bd = abs(length(q - bc) - (0.018 + cyc * 0.068));
      bubbles += exp(-pow(bd / 0.0042, 2.0)) * sin(cyc * 3.14159) * (1.0 - cyc * 0.4);
    }

    vec3 col = mix(uDeep, uMid, clamp(0.38 + nFlow * 0.48 + outerBright * 0.35, 0.0, 1.0));
    col = mix(col, uBright, clamp(caustic * 0.48 + outerBright * 0.52 + softRim * 0.38, 0.0, 1.0));
    col = mix(col, uCore, clamp(softRim * 0.24 + bubbles * 0.72, 0.0, 1.0));

    float alpha = mask * (0.68 + (1.0 - outerBright) * 0.12) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
    #include <colorspace_fragment>
  }
`;function el(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=Math.max(.14,t.flightSec),s=$a(t.variant),r=t.toX-t.x,n=t.toY-t.y,i=r>=0?-1:1,c=54,l=8,p=new L(34,o.is3D?34:20),h=new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,uniforms:{uOpacity:{value:.45}},vertexShader:mo,fragmentShader:X0}),u=new j(p,h);o.is3D&&(u.rotation.x=-Math.PI/2),u.renderOrder=1,u.frustumCulled=!1,e.add(u);const f=Z0(t.variant??0),d=Bt(e,38,j0,{uMap:{value:f},uTint:V(s.bright)},{additive:!1,order:5,viewZ:4}),m=Bt(e,46,$o,{uColor:V(s.mid)},{additive:!0,order:4,viewZ:-2}),v=Array.from({length:5},(y,w)=>({lag:.04+w*.032,yJitter:(w%2===0?1:-1)*(4+w*1.4),size:13-w*1.3,mesh:Ut(e,13-w*1.3,s.sparkles[w%s.sparkles.length],w*1.35,{order:6,viewZ:5})})),g=y=>{const w=W(y,0,1);return W(w+.095*Math.sin(w*pt),0,1)},x=y=>{const w=g(y),b=r*w,S=c*(1-w)+l*w+4*t.arcHeight*w*(1-w);return o.is3D?{x:b,y:S,z:n*w*1.35}:{x:b,y:-n*w+S,z:0}};return{root:e,duration:a,update(y){const w=W(y/a,0,1),b=g(w),S=x(w),z=w<.14?.65+w/.14*.42:1.07-Math.min(1,(w-.14)/.18)*.07;d.position.set(S.x,S.y,S.z),d.scale.setScalar(z),d.material.uniforms.uRot.value=i*(.25+b*pt*1.55),d.material.uniforms.uOpacity.value=1,m.position.set(S.x,S.y,S.z),m.scale.setScalar(z*(.85+.15*Math.sin(y*22))),m.material.uniforms.uOpacity.value=.34;const T=4*b*(1-b);o.is3D?u.position.set(r*b,1.5,n*b*1.35):u.position.set(r*b,-n*b,0),u.scale.setScalar(1.05-T*.42),h.uniforms.uOpacity.value=.46-T*.22;for(const A of v){const M=w-A.lag;if(M<=0){A.mesh.visible=!1;continue}A.mesh.visible=!0;const _=x(M);A.mesh.position.set(_.x,_.y+A.yJitter*(1-M*.5),_.z);const k=Math.sin(W(M/Math.max(.01,w),0,1)*Math.PI);A.mesh.scale.setScalar(.55+.5*k),A.mesh.material.uniforms.uTime.value=y,A.mesh.material.uniforms.uOpacity.value=.85*k}}}}function ol(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=1.45,s=t.radius??110,r=$a(t.variant),n=(Be(t.x,t.y)-.5)*.7,i=Bt(e,s*1.9,$o,{uColor:V(r.dark)},{additive:!1,order:1,viewZ:-12});i.position.set(0,44,0);const c=new j(new L(s*2.15,o.is3D?s*2.15:s*2.15*(1/1.35)),new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,blending:de,uniforms:{uTime:{value:0},uRadius:{value:.14},uWidth:{value:.12},uOpacity:{value:.95},uColor:V(r.mid),uCore:V(r.core)},vertexShader:mo,fragmentShader:Ea}));o.is3D&&(c.rotation.x=-Math.PI/2,c.position.y=3.5),c.renderOrder=2,c.frustumCulled=!1,e.add(c);const l=new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,blending:de,uniforms:{uTime:{value:0},uErode:{value:.12},uOpacity:{value:.9},uMid:V(r.mid),uBright:V(r.bright),uCore:V(r.core)},vertexShader:J0,fragmentShader:Q0}),p=new j(Y0(s*.36,s*.82,132,20,6),l);p.position.y=2,p.renderOrder=4,p.frustumCulled=!1,e.add(p);const u=[{ang:.25,r0:14,r1:s*.62,y0:14,y1:40,size:78,delay:0,seed:.11,order:3,viewZ:2},{ang:1.5,r0:14,r1:s*.58,y0:16,y1:44,size:74,delay:.01,seed:.23,order:3,viewZ:1},{ang:2.75,r0:14,r1:s*.64,y0:14,y1:38,size:80,delay:0,seed:.37,order:3,viewZ:2},{ang:4.02,r0:14,r1:s*.6,y0:15,y1:42,size:76,delay:.015,seed:.49,order:3,viewZ:3},{ang:5.28,r0:14,r1:s*.56,y0:16,y1:40,size:72,delay:.01,seed:.61,order:3,viewZ:3},{ang:.78,r0:8,r1:s*.38,y0:26,y1:76,size:84,delay:.02,seed:.73,order:4,viewZ:4},{ang:2.35,r0:8,r1:s*.36,y0:28,y1:82,size:86,delay:.015,seed:.84,order:4,viewZ:4},{ang:3.92,r0:8,r1:s*.39,y0:24,y1:74,size:82,delay:.025,seed:.92,order:4,viewZ:5},{ang:5.48,r0:8,r1:s*.34,y0:28,y1:80,size:84,delay:.02,seed:.19,order:4,viewZ:5},{ang:0,r0:2,r1:12,y0:40,y1:126,size:96,delay:.02,seed:.55,order:5,viewZ:6},{ang:1.95,r0:6,r1:30,y0:36,y1:112,size:82,delay:.035,seed:.67,order:5,viewZ:6},{ang:4.35,r0:6,r1:28,y0:38,y1:108,size:80,delay:.035,seed:.31,order:5,viewZ:6}].map(y=>{const w=y.ang+n;return{...y,ca:Math.cos(w),sa:Math.sin(w),mesh:Bt(e,y.size,K0,{uErode:{value:0},uSeed:{value:y.seed},uFlash:{value:1},uDeep:V(r.deep),uMid:V(r.mid),uBright:V(r.bright),uCore:V(r.core)},{additive:!1,order:y.order,viewZ:y.viewZ})}}),f=Ut(e,102,r.core,0,{order:9,viewZ:16});f.position.set(0,34,0);const d=Ut(e,68,r.sparkles[1],1.1,{order:8,viewZ:15,rot:Math.PI/4});d.position.set(0,34,0);const v=[{ang:.1,r0:6,r1:14,y0:42,y1:68,size:46,color:r.sparkles[0],phase:.2,delay:.01},{ang:1.4,r0:20,r1:30,y0:54,y1:86,size:40,color:r.sparkles[1],phase:1.4,delay:.03},{ang:2.7,r0:22,r1:34,y0:36,y1:66,size:38,color:r.sparkles[2],phase:2.6,delay:.02},{ang:4.1,r0:18,r1:28,y0:62,y1:98,size:42,color:r.sparkles[3],phase:3.9,delay:.04},{ang:5.3,r0:24,r1:34,y0:44,y1:78,size:36,color:r.sparkles[0],phase:5.1,delay:.03},{ang:.3,r0:22,r1:s*.88,y0:20,y1:66,size:25,color:r.sparkles[1],phase:.5,delay:.01},{ang:.88,r0:20,r1:s*.76,y0:28,y1:94,size:22,color:r.sparkles[0],phase:1.7,delay:.02},{ang:1.42,r0:18,r1:s*.68,y0:40,y1:128,size:26,color:r.sparkles[2],phase:2.4,delay:.03},{ang:2.02,r0:22,r1:s*.84,y0:22,y1:74,size:21,color:r.sparkles[3],phase:3.2,delay:.01},{ang:2.58,r0:18,r1:s*.72,y0:34,y1:112,size:24,color:r.sparkles[0],phase:4.1,delay:.04},{ang:3.16,r0:24,r1:s*.9,y0:18,y1:58,size:23,color:r.sparkles[1],phase:4.8,delay:.02},{ang:3.74,r0:18,r1:s*.74,y0:36,y1:108,size:20,color:r.sparkles[2],phase:5.5,delay:.03},{ang:4.3,r0:22,r1:s*.82,y0:24,y1:80,size:25,color:r.sparkles[0],phase:.9,delay:.01},{ang:4.88,r0:16,r1:s*.62,y0:46,y1:138,size:22,color:r.sparkles[3],phase:1.9,delay:.05},{ang:5.44,r0:22,r1:s*.86,y0:20,y1:64,size:24,color:r.sparkles[1],phase:2.9,delay:.02},{ang:5.96,r0:16,r1:s*.56,y0:48,y1:132,size:19,color:r.sparkles[2],phase:3.7,delay:.05},{ang:1.12,r0:12,r1:s*.42,y0:56,y1:146,size:21,color:r.sparkles[0],phase:4.6,delay:.06},{ang:3.45,r0:14,r1:s*.46,y0:52,y1:142,size:18,color:r.sparkles[3],phase:5.8,delay:.06}].map(y=>{const w=y.ang+n;return{...y,ca:Math.cos(w),sa:Math.sin(w),mesh:Ut(e,y.size,y.color,y.phase,{order:7,viewZ:11})}}),g=new kt;g.setAttribute("position",new tt([0,6.5,0,3.2,0,0,0,-5.5,0,-3.2,0,0],3)),g.setIndex([0,1,2,0,2,3]);const x=Array.from({length:8},(y,w)=>{const b=w/8*pt+n+.3,S=w%2===0,z=new Ce({color:S?r.core:r.bright,transparent:!0,opacity:.95,depthTest:!0,depthWrite:!1,side:st,blending:de}),T=new j(g,z);T.renderOrder=8,T.frustumCulled=!1,e.add(T);const A=s*(.72+w%3*.18);return{m:T,vx:Math.cos(b)*A,vz:Math.sin(b)*A,vy0:145+w%3*42,spin:(w%2===0?1:-1)*(10+w*1.6)}});return{root:e,duration:a,update(y){const w=W(y/a,0,1),b=.35+.78*(1-Math.exp(-12*w));i.scale.setScalar(b),i.material.uniforms.uOpacity.value=.62*W(w/.05,0,1)*Ot(y,.32,a);const S=W(y/.28,0,1);c.material.uniforms.uTime.value=y,c.material.uniforms.uRadius.value=.16+.78*Oe(S),c.material.uniforms.uWidth.value=.12*(1-S*.55),c.material.uniforms.uOpacity.value=(1-S)**1.45*.92;const z=W(y/.26,0,1),T=1-Math.exp(-14*z);p.scale.set(.45+.65*T,.2+.95*T,.45+.65*T),p.rotation.y=y*2.2,l.uniforms.uTime.value=y,l.uniforms.uErode.value=.1+z*.82,l.uniforms.uOpacity.value=(1-z**1.6)*.82;for(const C of u){const I=Math.max(0,y-C.delay),D=W(I/(a-C.delay),0,1),H=1-Math.exp(-16*D),X=W((D-.5)/.5,0,1),N=C.r0+(C.r1-C.r0)*H+X*10,q=C.y0+(C.y1-C.y0)*H+X*14;o.is3D?C.mesh.position.set(C.ca*N,q,C.sa*N):C.mesh.position.set(C.ca*N,q-C.sa*N*.45,0);const E=D<.08?.18+D/.08*.92:D<.5?1.1-Math.min(1,(D-.08)/.12)*.04:1.06+X*.13;C.mesh.scale.setScalar(E),C.mesh.material.uniforms.uTime.value=y,C.mesh.material.uniforms.uFlash.value=Ot(I,0,.16),C.mesh.material.uniforms.uErode.value=.04+X*.52,C.mesh.material.uniforms.uOpacity.value=W(D/.04,0,1)*(1-X**1.35)}const A=W(y/.2,0,1),M=A<.25?.35+A/.25*.95:1.3-(A-.25)/.75*.65;f.scale.setScalar(M),f.material.uniforms.uTime.value=y,f.material.uniforms.uOpacity.value=Ot(y,.03,.2);const _=Ot(y,.02,.18);d.scale.setScalar(.45+(1-_)*.85),d.material.uniforms.uTime.value=y,d.material.uniforms.uOpacity.value=_*.9;for(const C of v){const I=Math.max(0,y-C.delay),D=W(I/(a-C.delay),0,1),H=1-Math.exp(-7.5*D),X=C.r0+(C.r1-C.r0)*H,N=C.y0+(C.y1-C.y0)*(.65*H+.35*D);o.is3D?C.mesh.position.set(C.ca*X,N,C.sa*X):C.mesh.position.set(C.ca*X,N-C.sa*X*.45,0);const q=W(D/.07,0,1),E=1-Math.max(0,D-.56)/.44*.55;C.mesh.scale.setScalar(q*E),C.mesh.material.uniforms.uTime.value=y,C.mesh.material.uniforms.uOpacity.value=q*(1-D**1.75)}const R=W(y/.46,0,1);for(const C of x){if(R>=1){C.m.visible=!1;continue}C.m.visible=!0;const I=(1-Math.exp(-5*y))/5,D=Math.max(2,16+C.vy0*y-520*y*y);o.is3D?C.m.position.set(C.vx*I*2.2,D,C.vz*I*2.2):C.m.position.set(C.vx*I*2.2,D-C.vz*I*.9,0),C.m.rotation.z=C.spin*y,C.m.scale.setScalar(1-R*.45),C.m.material.opacity=(1-R**1.8)*.95}}}}function al(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=Math.max(.5,t.sec),s=$a(t.variant),r=Be(t.x*.37,t.y*.71),n=t.radius*2.35,i=o.is3D?t.radius*2.35:t.radiusZ*2.35,c=new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,blending:fo,uniforms:{uTime:{value:0},uExpand:{value:.1},uDry:{value:0},uOpacity:{value:1},uSeed:{value:r},uDark:V(s.dark),uDeep:V(s.deep),uMid:V(s.mid),uBright:V(s.bright),uCore:V(s.core)},vertexShader:mo,fragmentShader:tl}),l=new j(new L(n,i),c);o.is3D&&(l.rotation.x=-Math.PI/2,l.position.y=2.4),l.renderOrder=1,l.frustumCulled=!1,e.add(l);const p=Array.from({length:8},(h,u)=>{const f=u/8*pt+r*pt,d=(.22+.54*Be(u*3.1,r*17.3))*t.radius;return{x:Math.cos(f)*d,z:Math.sin(f)*d,off:u*.17+r,rise:34+u%3*14,mesh:Ut(e,12+u%3*3.5,s.sparkles[u%s.sparkles.length],u*1.4,{order:3,viewZ:3})}});return{root:e,duration:a,update(h){const u=.24+.76*Oe(W(h/.14,0,1)),f=W((h-(a-.72))/.72,0,1),d=W(h/.05,0,1)*Ot(h,a-.48,a);c.uniforms.uTime.value=h,c.uniforms.uExpand.value=u,c.uniforms.uDry.value=f,c.uniforms.uOpacity.value=d;for(const m of p){const v=(h*.58+m.off)%1,g=Math.sin(v*pt+m.off*7)*5;o.is3D?m.mesh.position.set(m.x+g,4+v*m.rise,m.z):m.mesh.position.set(m.x+g,-m.z*(1/1.35)+4+v*m.rise,0);const x=Math.sin(v*Math.PI);m.mesh.scale.setScalar(.55+.55*x),m.mesh.material.uniforms.uTime.value=h,m.mesh.material.uniforms.uOpacity.value=x*.82*d}}}}let ia=null;function sl(t){t.beginPath(),t.moveTo(3,62),t.bezierCurveTo(16,36,48,12,74,14),t.bezierCurveTo(88,16,90,34,82,50),t.bezierCurveTo(74,64,52,70,3,68),t.closePath()}function nl(t){t.beginPath(),t.moveTo(3,67),t.bezierCurveTo(36,68,66,70,72,82),t.bezierCurveTo(77,92,70,104,60,109),t.bezierCurveTo(50,114,38,118,28,112),t.bezierCurveTo(16,104,8,88,3,73),t.closePath()}function rl(){if(ia)return ia;const t=96,o=128,e=document.createElement("canvas");e.width=t,e.height=o;const a=e.getContext("2d");a.clearRect(0,0,t,o);const s=()=>sl(a),r=()=>nl(a);a.save(),r(),a.clip();const n=a.createRadialGradient(14,78,4,34,88,64);n.addColorStop(0,"rgba(255, 252, 255, 0.96)"),n.addColorStop(.36,"rgba(218, 176, 255, 0.94)"),n.addColorStop(.75,"rgba(154, 88, 242, 0.94)"),n.addColorStop(1,"rgba(98, 42, 188, 0.96)"),a.fillStyle=n,a.fillRect(0,58,t,70),a.restore(),a.save(),s(),a.clip();const i=a.createRadialGradient(16,58,4,42,46,76);i.addColorStop(0,"rgba(255, 255, 255, 0.98)"),i.addColorStop(.32,"rgba(226, 192, 255, 0.96)"),i.addColorStop(.68,"rgba(168, 85, 247, 0.95)"),i.addColorStop(1,"rgba(108, 46, 204, 0.96)"),a.fillStyle=i,a.fillRect(0,0,t,82);const c=a.createRadialGradient(34,44,2,38,44,28);c.addColorStop(0,"rgba(255, 255, 255, 0.72)"),c.addColorStop(.6,"rgba(210, 240, 255, 0.28)"),c.addColorStop(1,"rgba(210, 240, 255, 0)"),a.fillStyle=c,a.fillRect(0,10,t,66),a.restore(),a.strokeStyle="rgba(246, 232, 255, 0.72)",a.lineWidth=2,r(),a.stroke(),s(),a.stroke();const l=new Ma(e);return l.colorSpace=zs,l.minFilter=no,l.magFilter=no,l.needsUpdate=!0,ia=l,l}const il=`
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uTint;
  void main() {
    vec2 uv01 = vUv * 0.5 + 0.5;
    vec4 tex = texture2D(uMap, uv01);
    if (tex.a < 0.02) discard;
    vec3 col = tex.rgb * uTint;
    gl_FragColor = vec4(col, tex.a * uOpacity);
    #include <colorspace_fragment>
  }
`;function ll(t,o,e={}){const a=!!e.is3D,s=e.order??6,r=rl(),n=new F;t.add(n);const i=o*.72,c=o,l=new L(i,c);l.translate(i*.5,0,0);const p=f=>{const d=new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,uniforms:{uMap:{value:r},uOpacity:{value:1},uTint:V(e.tint??16777215)},vertexShader:mo,fragmentShader:il}),m=new j(l,d);return m.scale.x=f,m.renderOrder=s,m.frustumCulled=!1,n.add(m),m},h=p(1),u=p(-1);return{group:n,leftWing:u,rightWing:h,phase:e.phase??Math.random()*pt,is3D:a}}function cl(t,o,e,a){const s=Math.sin(o*e+t.phase);if(t.is3D){const r=.18+(.5+.5*s)*.95;t.rightWing.rotation.y=r,t.leftWing.rotation.y=-r}else{const r=.22+.78*Math.abs(Math.cos(o*e*.5+t.phase));t.rightWing.scale.x=r,t.leftWing.scale.x=-r}t.rightWing.material.uniforms.uOpacity.value=a,t.leftWing.material.uniforms.uOpacity.value=a}function ul(t,o){const e=new F;e.position.set(t.x,o.is3D?0:-t.y,0);const a=.72,s=Math.sign(t.toX-t.x)||1,r=Be(t.x*.43,t.y*.29),n=62,i=new j(new L(n,o.is3D?n:n*.65),new at({transparent:!0,depthTest:!0,depthWrite:!1,side:st,blending:de,uniforms:{uTime:{value:0},uErode:{value:.05},uOpacity:{value:.9},uSeed:{value:r},uDeep:V(J.deepPlum),uMid:V(J.amethyst),uTint:V(J.skyBlue)},vertexShader:mo,fragmentShader:wa}));o.is3D&&(i.rotation.x=-Math.PI/2,i.position.y=2.2),i.renderOrder=1,i.frustumCulled=!1,e.add(i);const c=[{x:0,y0:26,y1:56,size:62,tint:J.lavender,seed:.17,delay:0},{x:-11,y0:40,y1:72,size:50,tint:J.skyBlue,seed:.53,delay:.02},{x:12,y0:34,y1:66,size:52,tint:J.orchid,seed:.81,delay:.015}].map(u=>({...u,mesh:Bt(e,u.size,wa,{uErode:{value:.08},uSeed:{value:u.seed},uDeep:V(J.deepPlum),uMid:V(J.amethyst),uTint:V(u.tint)},{additive:!0,order:2,viewZ:2})})),l=[16777215,15257855,13430527,15917823],p=Array.from({length:4},(u,f)=>{const d=f/4*pt+r*pt,m=64+f%3*26,v=11+f%3*2.2,g=ll(e,v,{is3D:o.is3D,tint:l[f%l.length],order:6,phase:f*1.45+r*6});return o.is3D&&(g.group.rotation.x=-.32-f%2*.12),{b:g,vx:Math.cos(d)*m-s*(10+f%3*8),vy:64+f%3*24,vz:o.is3D?Math.sin(d)*m*.8:0,h0:26+f*11,swayAmp:6+f%3*2.5,swayFreq:7.5+f%3*1.5,flapRate:32+f%3*4.5,delay:f%3*.018}}),h=Array.from({length:10},(u,f)=>{const d=f/10*pt+r*4.1,m=16+f%4*13;return{dx:Math.cos(d)*m,dz:o.is3D?Math.sin(d)*m:0,y0:18+f%5*16,rise:32+f%3*18,delay:f%3*.03,mesh:Ut(e,14+f%3*5,ot[f%ot.length],f*1.4,{order:7,viewZ:8})}});return{root:e,duration:a,update(u){const f=.55+.45*Oe(W(u/.14,0,1));i.scale.setScalar(f);const d=i.material.uniforms;d.uTime.value=u,d.uErode.value=.05+W((u-.22)/.48,0,1)*.85,d.uOpacity.value=W(u/.05,0,1)*Ot(u,.28,a)*.88;for(const m of c){const v=Math.max(0,u-m.delay),g=W(v/.52,0,1),x=Oe(g);m.mesh.position.set(m.x*(.6+.5*x),m.y0+(m.y1-m.y0)*x,0),m.mesh.scale.setScalar(.55+.62*x),m.mesh.material.uniforms.uTime.value=u,m.mesh.material.uniforms.uErode.value=.08+g*.86,m.mesh.material.uniforms.uOpacity.value=W(g/.1,0,1)*(1-g**1.7)*.72}for(const m of p){const v=Math.max(0,u-m.delay),g=W(v/(a-m.delay),0,1),x=(1-Math.exp(-v*3))/3,y=Math.sin(v*m.swayFreq+m.b.phase)*m.swayAmp,w=Math.cos(v*m.swayFreq*.8+m.b.phase)*4.5;m.b.group.position.set(m.vx*x+y,m.h0+m.vy*x+w,m.vz*x),m.b.group.rotation.z=Math.sin(v*6.5+m.b.phase)*.28+(m.vx>=0?-.14:.14);const b=W(g/.08,0,1),S=b*Ot(g,.4,.96);m.b.group.scale.setScalar(.6+.45*b),cl(m.b,u,m.flapRate,S)}for(const m of h){const v=Math.max(0,u-m.delay),g=W(v/.62,0,1),x=1-Math.exp(-4.5*g);m.mesh.position.set(m.dx*x,m.y0+m.rise*g,m.dz*x);const y=W(g/.12,0,1)*(1-g**1.65);m.mesh.scale.setScalar(.55+.55*y),m.mesh.material.uniforms.uTime.value=u,m.mesh.material.uniforms.uOpacity.value=y*.92}}}}function zl(t,o){switch(t.kind){case"projectile":return t.vfxId==="mage_giant_ball"?ws(t,On):t.vfxId==="mage_magic_ball"?ws(t):null;case"expire":if(t.vfxId==="mage_giant_ball"){const e=ra({vfxId:t.vfxId,x:t.x,y:t.y},o);return e.root.position.set(0,0,0),e.root.scale.setScalar(An/42),e}return t.vfxId==="mage_magic_ball"?q0(t,o):null;case"lob":return t.vfxId==="mage_potion_toss"?el(t,o):null;case"impact":if(t.vfxId==="mage_magic_ball")return ra(t,o);if(t.vfxId==="mage_giant_ball"){const e=ra(t,o);return e.root.scale.setScalar(.6),e}return t.vfxId==="mage_potion_toss"?ol(t,o):null;case"zone":return t.vfxId==="mage_potion_toss"?al(t,o):null;case"scatter":return t.vfxId==="witch_scatter"?ul(t,o):null;default:return null}}export{wl as A,ml as B,Ml as C,hl as D,Sl as E,Is as F,ye as G,J as M,wa as S,kl as a,pl as b,zl as c,dl as d,V as e,ll as f,nl as g,q0 as h,ra as i,ws as j,Ut as k,ot as l,Bt as m,xl as n,yl as o,vl as p,mn as q,bl as r,ce as s,sl as t,cl as u,ms as v,hs as w,v0 as x,hn as y,gl as z};
