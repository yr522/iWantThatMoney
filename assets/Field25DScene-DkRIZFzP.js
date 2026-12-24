var vh=Object.defineProperty;var xh=(s,t,e)=>t in s?vh(s,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):s[t]=e;var w=(s,t,e)=>xh(s,typeof t!="symbol"?t+"":t,e);import{Y as Ii,Z as Eo,_ as bo,$ as Mh,a0 as Tc,a1 as _e,a2 as Ye,a3 as Ae,a4 as Di,a5 as oi,a6 as yh,a7 as Va,a8 as rn,a9 as Sh,aa as Eh,ab as bn,ac as bh,ad as Th,ae as wh,af as Wa,ag as va,ah as ss,ai as Xa,aj as wc,ak as Ah,al as To,am as zn,an as kn,ao as Ch,ap as qa,aq as Rh,ar as Ya,as as Sr,at as $a,au as ar,av as Ph,aw as Ka,ax as Er,ay as Ac,az as Lh,aA as Za,aB as $i,aC as Ih,aD as ja,aE as Ja,aF as br,aG as Tr,aH as wr,aI as Ar,aJ as Cr,aK as Dh,aL as Uh,aM as Qa,aN as Fh}from"./index-C_npb07m.js";const dn=.5,tl=.14,el=new WeakMap;function Cc(s,t){const e=s.layout.floors[t],n=el.get(s)??[];if(el.set(s,n),n[t])return n[t];const i=e.cols/dn,r=e.rows/dn,a=new Uint8Array(i*r);for(let o=0;o<r;o++)for(let l=0;l<i;l++)a[o*i+l]=Mh(s,Math.round((e.minX+(l+.5)*dn)*s.units),Math.round((e.minZ+(o+.5)*dn)*s.units))?1:0;return n[t]={minX:e.minX,minZ:e.minZ,cols:i,rows:r,open:a}}function Nh(s,t){var e;(e=s.layout)!=null&&e.floors[t]&&Cc(s,t)}function ls(s,t,e){const n=s.units;return Tc(s,Math.round(t.x*n),Math.round(t.z*n),Math.round(e.x*n),Math.round(e.z*n))}function nl(s,t,e){const n=Math.hypot(e.x-t.x,e.z-t.z)||1,i=-(e.z-t.z)/n*tl,r=(e.x-t.x)/n*tl;return ls(s,t,e)&&ls(s,{x:t.x+i,z:t.z+r},{x:e.x+i,z:e.z+r})&&ls(s,{x:t.x-i,z:t.z-r},{x:e.x-i,z:e.z-r})}function Oh(s,t,e){const n=e.x-t.x,i=e.z-t.z,r=Math.max(0,Math.min(1,((s.x-t.x)*n+(s.z-t.z)*i)/(n*n+i*i||1)));return Math.hypot(t.x+n*r-s.x,t.z+i*r-s.z)}function Rr(s,t,e,n,i=()=>!0){const r=Math.floor((t-s.minX)/dn),a=Math.floor((e-s.minZ)/dn);let o=-1,l=1/0;for(let c=-n;c<=n;c++)for(let h=-n;h<=n;h++){const u=r+h,f=a+c;if(u<0||f<0||u>=s.cols||f>=s.rows||!s.open[f*s.cols+u])continue;const p={x:s.minX+(u+.5)*dn,z:s.minZ+(f+.5)*dn},g=Math.hypot(p.x-t,p.z-e);g<l&&i(p)&&(l=g,o=f*s.cols+u)}return o}function zh(s,t,e){if(!s.layout)return null;const n=Ii(s.layout,t.x,t.z);if(n<0||n!==Ii(s.layout,e.x,e.z))return null;const i=bo+.1,r=s.layout.warps.flatMap(a=>[a.a,a.b]).filter(a=>Ii(s.layout,a.x,a.z)===n&&[t,e].every(o=>Math.hypot(o.x-a.x,o.z-a.z)>i));return Bh(s,n,t,e,(a,o)=>r.every(l=>Oh(l,a,o)>i))}function Bh(s,t,e,n,i){const r=(y,x)=>i(y,x)&&ls(s,y,x),a=(y,x)=>i(y,x)&&nl(s,y,x);if(a(e,n))return[n];const o=r(e,n)?[n]:null,l=Cc(s,t),c=Rr(l,e.x,e.z,2,y=>r(e,y)),h=c<0?Rr(l,e.x,e.z,2):c,u=Rr(l,n.x,n.z,5,y=>i(y,y));if(h<0||u<0)return o;const f=y=>({x:l.minX+(y%l.cols+.5)*dn,z:l.minZ+(Math.floor(y/l.cols)+.5)*dn}),p=u%l.cols,g=Math.floor(u/l.cols),_=y=>{const x=Math.abs(y%l.cols-p),R=Math.abs(Math.floor(y/l.cols)-g);return Math.max(x,R)+.4142*Math.min(x,R)},m=new Float32Array(l.open.length).fill(1/0),d=new Int32Array(l.open.length).fill(-1),E=new Uint8Array(l.open.length),S=[],b=(y,x)=>{let R=S.push([y,x])-1;for(;R>0;){const X=R-1>>1;if(S[X][0]<=S[R][0])break;[S[X],S[R]]=[S[R],S[X]],R=X}},I=()=>{const y=S[0],x=S.pop();if(S.length){S[0]=x;for(let R=0;;){const X=2*R+1,G=X+1;let q=R;if(X<S.length&&S[X][0]<S[q][0]&&(q=X),G<S.length&&S[G][0]<S[q][0]&&(q=G),q===R)break;[S[q],S[R]]=[S[R],S[q]],R=q}}return y[1]};for(m[h]=0,b(_(h),h);S.length;){const y=I();if(E[y])continue;if(E[y]=1,y===u)break;const x=y%l.cols,R=Math.floor(y/l.cols);for(let X=-1;X<=1;X++)for(let G=-1;G<=1;G++){if(!X&&!G)continue;const q=x+G,J=R+X;if(q<0||J<0||q>=l.cols||J>=l.rows)continue;const Y=J*l.cols+q;if(!l.open[Y]||E[Y])continue;let rt=m[y]+(X&&G?1.4142:1);if(!(rt>=m[Y]||!r(f(y),f(Y)))){if(!nl(s,f(y),f(Y))){if(rt+3>=m[Y])continue;rt+=3}m[Y]=rt,d[Y]=y,b(rt+_(Y),Y)}}}if(!E[u])return o;const C=[];for(let y=u;y>=0;y=d[y])C.push(f(y));C.reverse(),r(C[C.length-1],n)&&C.push(n);const L=[];let N=e;for(let y=0;y<C.length;){let x=y;for(let R=y+1;R<C.length&&R<y+60;R++)a(N,C[R])&&(x=R);L.push(C[x]),N=C[x],y=x+1}return L}function kh(s,t,e,n){for(;e.length&&Math.hypot(e[0].x-t.x,e[0].z-t.z)<.02;){const c=e.shift();ls(s,t,c)&&(t=c)}if(!e.length)return{x:t.x,z:t.z,stuck:!1};const i=e[0].x-t.x,r=e[0].z-t.z,a=Math.hypot(i,r),o=Math.min(1,n/a),l=Eo(s,t.x,t.z,i*o,r*o);return{x:l.x,z:l.z,stuck:Math.hypot(l.x-t.x,l.z-t.z)<Math.min(a,n)*.1}}const Gh=4.6,Hh=7;function Pr(s,t,e,n){var m;const i=(m=s.layout)==null?void 0:m.floors[Ii(s.layout,t,e)];if(!i)return null;const r=_e(s,t,e),a=(d,E)=>d>=0&&E>=0&&d<i.cols&&E<i.rows?E*i.cols+d:-1,o=(d,E)=>{const S=a(d,E);return S>=0&&i.kind[S]===Ye&&!i.bridge[S]},l=(d,E)=>{const S=Math.ceil(Math.hypot(d-t,E-e)/.1);for(let b=1;b<S;b++){const I=t+(d-t)*b/S,C=e+(E-e)*b/S;if(i.kind[a(Math.floor(I-i.minX),Math.floor(C-i.minZ))]===Ae||_e(s,I,C)>r+.6)return!0}return!1},c=n?Hh:Gh;let h={x:t,z:e};if(n){const d=Math.min(1,(c-.5)/Math.max(.01,Math.hypot(n.x-t,n.z-e)));h={x:t+(n.x-t)*d,z:e+(n.z-e)*d}}const u=Math.floor(t-i.minX),f=Math.floor(e-i.minZ),p=Math.ceil(c),g=[];for(let d=f-p;d<=f+p;d++)for(let E=u-p;E<=u+p;E++){if(!o(E,d))continue;const S=i.waterY[a(E,d)],b={x:i.minX+E+.5,z:i.minZ+d+.5,waterY:S},I=Math.hypot(b.x-t,b.z-e);if(I>c||r<S||r-S>1)continue;const C=[[1,0],[-1,0],[0,1],[0,-1]].filter(([N,y])=>!o(E+N,d+y)).length,L=n?Math.hypot(b.x-h.x,b.z-h.z):Math.abs(I-2.6)+(d<f?1.4:0);n&&L>2.5||g.push({...b,score:L+C*(n?.15:.5)})}g.sort((d,E)=>d.score-E.score);const _=g.find(d=>!l(d.x,d.z));return _?{x:_.x,z:_.z,waterY:_.waterY}:null}/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const xa="171",Vh=0,il=1,Wh=2,Rc=1,Xh=2,En=3,Cn=0,Ge=1,se=2,Xn=0,li=1,Ni=2,sl=3,rl=4,qh=5,si=100,Yh=101,$h=102,Kh=103,Zh=104,jh=200,Jh=201,Qh=202,tu=203,wo=204,Ao=205,eu=206,nu=207,iu=208,su=209,ru=210,ou=211,au=212,lu=213,cu=214,Co=0,Ro=1,Po=2,Oi=3,Lo=4,Io=5,Do=6,Uo=7,Pc=0,hu=1,uu=2,qn=0,fu=1,du=2,pu=3,mu=4,gu=5,_u=6,vu=7,Lc=300,zi=301,Bi=302,Fo=303,No=304,mr=306,je=1e3,ai=1001,us=1002,ne=1003,xu=1004,Es=1005,Fe=1006,Lr=1007,pn=1008,Rn=1009,Ic=1010,Dc=1011,fs=1012,Ma=1013,ci=1014,mn=1015,ms=1016,ya=1017,Sa=1018,ki=1020,Uc=35902,Fc=1021,Nc=1022,Ze=1023,Oc=1024,zc=1025,Ui=1026,Gi=1027,Ea=1028,ba=1029,Bc=1030,Ta=1031,wa=1033,tr=33776,er=33777,nr=33778,ir=33779,Oo=35840,zo=35841,Bo=35842,ko=35843,Go=36196,Ho=37492,Vo=37496,Wo=37808,Xo=37809,qo=37810,Yo=37811,$o=37812,Ko=37813,Zo=37814,jo=37815,Jo=37816,Qo=37817,ta=37818,ea=37819,na=37820,ia=37821,sr=36492,sa=36494,ra=36495,kc=36283,oa=36284,aa=36285,la=36286,Mu=3200,yu=3201,Su=0,Eu=1,Gn="",ue="srgb",Hi="srgb-linear",lr="linear",ie="srgb",di=7680,ol=519,bu=512,Tu=513,wu=514,Gc=515,Au=516,Cu=517,Ru=518,Pu=519,al=35044,ll="300 es",Tn=2e3,cr=2001;class Wi{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;const n=this._listeners;return n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;const i=this._listeners[t];if(i!==void 0){const r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const n=this._listeners[t.type];if(n!==void 0){t.target=this;const i=n.slice(0);for(let r=0,a=i.length;r<a;r++)i[r].call(this,t);t.target=null}}}const Ie=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Ir=Math.PI/180,ca=180/Math.PI;function gs(){const s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ie[s&255]+Ie[s>>8&255]+Ie[s>>16&255]+Ie[s>>24&255]+"-"+Ie[t&255]+Ie[t>>8&255]+"-"+Ie[t>>16&15|64]+Ie[t>>24&255]+"-"+Ie[e&63|128]+Ie[e>>8&255]+"-"+Ie[e>>16&255]+Ie[e>>24&255]+Ie[n&255]+Ie[n>>8&255]+Ie[n>>16&255]+Ie[n>>24&255]).toLowerCase()}function Vt(s,t,e){return Math.max(t,Math.min(e,s))}function Lu(s,t){return(s%t+t)%t}function Dr(s,t,e){return(1-e)*s+e*t}function Ki(s,t){switch(t.constructor){case Float32Array:return s;case Uint32Array:return s/4294967295;case Uint16Array:return s/65535;case Uint8Array:return s/255;case Int32Array:return Math.max(s/2147483647,-1);case Int16Array:return Math.max(s/32767,-1);case Int8Array:return Math.max(s/127,-1);default:throw new Error("Invalid component type.")}}function ke(s,t){switch(t.constructor){case Float32Array:return s;case Uint32Array:return Math.round(s*4294967295);case Uint16Array:return Math.round(s*65535);case Uint8Array:return Math.round(s*255);case Int32Array:return Math.round(s*2147483647);case Int16Array:return Math.round(s*32767);case Int8Array:return Math.round(s*127);default:throw new Error("Invalid component type.")}}class Zt{constructor(t=0,e=0){Zt.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Vt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*i+t.x,this.y=r*i+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class zt{constructor(t,e,n,i,r,a,o,l,c){zt.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,o,l,c)}set(t,e,n,i,r,a,o,l,c){const h=this.elements;return h[0]=t,h[1]=i,h[2]=o,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],u=n[7],f=n[2],p=n[5],g=n[8],_=i[0],m=i[3],d=i[6],E=i[1],S=i[4],b=i[7],I=i[2],C=i[5],L=i[8];return r[0]=a*_+o*E+l*I,r[3]=a*m+o*S+l*C,r[6]=a*d+o*b+l*L,r[1]=c*_+h*E+u*I,r[4]=c*m+h*S+u*C,r[7]=c*d+h*b+u*L,r[2]=f*_+p*E+g*I,r[5]=f*m+p*S+g*C,r[8]=f*d+p*b+g*L,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8];return e*a*h-e*o*c-n*r*h+n*o*l+i*r*c-i*a*l}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],u=h*a-o*c,f=o*l-h*r,p=c*r-a*l,g=e*u+n*f+i*p;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/g;return t[0]=u*_,t[1]=(i*c-h*n)*_,t[2]=(o*n-i*a)*_,t[3]=f*_,t[4]=(h*e-i*l)*_,t[5]=(i*r-o*e)*_,t[6]=p*_,t[7]=(n*l-c*e)*_,t[8]=(a*e-n*r)*_,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,a,o){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+t,-i*c,i*l,-i*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return this.premultiply(Ur.makeScale(t,e)),this}rotate(t){return this.premultiply(Ur.makeRotation(-t)),this}translate(t,e){return this.premultiply(Ur.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Ur=new zt;function Hc(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function ds(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Iu(){const s=ds("canvas");return s.style.display="block",s}const cl={};function Ri(s){s in cl||(cl[s]=!0,console.warn(s))}function Du(s,t,e){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}function Uu(s){const t=s.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function Fu(s){const t=s.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const hl=new zt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ul=new zt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Nu(){const s={enabled:!0,workingColorSpace:Hi,spaces:{},convert:function(i,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ie&&(i.r=An(i.r),i.g=An(i.g),i.b=An(i.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ie&&(i.r=Fi(i.r),i.g=Fi(i.g),i.b=Fi(i.b))),i},fromWorkingColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},toWorkingColorSpace:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Gn?lr:this.spaces[i].transfer},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,a){return i.copy(this.spaces[r].toXYZ).multiply(this.spaces[a].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Hi]:{primaries:t,whitePoint:n,transfer:lr,toXYZ:hl,fromXYZ:ul,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:ue},outputColorSpaceConfig:{drawingBufferColorSpace:ue}},[ue]:{primaries:t,whitePoint:n,transfer:ie,toXYZ:hl,fromXYZ:ul,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:ue}}}),s}const Kt=Nu();function An(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Fi(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}let pi;class Ou{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{pi===void 0&&(pi=ds("canvas")),pi.width=t.width,pi.height=t.height;const n=pi.getContext("2d");t instanceof ImageData?n.putImageData(t,0,0):n.drawImage(t,0,0,t.width,t.height),e=pi}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=ds("canvas");e.width=t.width,e.height=t.height;const n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);const i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let a=0;a<r.length;a++)r[a]=An(r[a]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){const e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(An(e[n]/255)*255):e[n]=An(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let zu=0;class Vc{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:zu++}),this.uuid=gs(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let a=0,o=i.length;a<o;a++)i[a].isDataTexture?r.push(Fr(i[a].image)):r.push(Fr(i[a]))}else r=Fr(i);n.url=r}return e||(t.images[this.uuid]=n),n}}function Fr(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Ou.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Bu=0;class Re extends Wi{constructor(t=Re.DEFAULT_IMAGE,e=Re.DEFAULT_MAPPING,n=ai,i=ai,r=Fe,a=pn,o=Ze,l=Rn,c=Re.DEFAULT_ANISOTROPY,h=Gn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Bu++}),this.uuid=gs(),this.name="",this.source=new Vc(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Zt(0,0),this.repeat=new Zt(1,1),this.center=new Zt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new zt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Lc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case je:t.x=t.x-Math.floor(t.x);break;case ai:t.x=t.x<0?0:1;break;case us:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case je:t.y=t.y-Math.floor(t.y);break;case ai:t.y=t.y<0?0:1;break;case us:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}Re.DEFAULT_IMAGE=null;Re.DEFAULT_MAPPING=Lc;Re.DEFAULT_ANISOTROPY=1;class de{constructor(t=0,e=0,n=0,i=1){de.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*i+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*i+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*i+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*i+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r;const l=t.elements,c=l[0],h=l[4],u=l[8],f=l[1],p=l[5],g=l[9],_=l[2],m=l[6],d=l[10];if(Math.abs(h-f)<.01&&Math.abs(u-_)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+_)<.1&&Math.abs(g+m)<.1&&Math.abs(c+p+d-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const S=(c+1)/2,b=(p+1)/2,I=(d+1)/2,C=(h+f)/4,L=(u+_)/4,N=(g+m)/4;return S>b&&S>I?S<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(S),i=C/n,r=L/n):b>I?b<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(b),n=C/i,r=N/i):I<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(I),n=L/r,i=N/r),this.set(n,i,r,e),this}let E=Math.sqrt((m-g)*(m-g)+(u-_)*(u-_)+(f-h)*(f-h));return Math.abs(E)<.001&&(E=1),this.x=(m-g)/E,this.y=(u-_)/E,this.z=(f-h)/E,this.w=Math.acos((c+p+d-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this.z=Vt(this.z,t.z,e.z),this.w=Vt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this.z=Vt(this.z,t,e),this.w=Vt(this.w,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class ku extends Wi{constructor(t=1,e=1,n={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new de(0,0,t,e),this.scissorTest=!1,this.viewport=new de(0,0,t,e);const i={width:t,height:e,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Fe,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);const r=new Re(i,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];const a=n.count;for(let o=0;o<a;o++)this.textures[o]=r.clone(),this.textures[o].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=t,this.textures[i].image.height=e,this.textures[i].image.depth=n;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let n=0,i=t.textures.length;n<i;n++)this.textures[n]=t.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;const e=Object.assign({},t.texture.image);return this.texture.source=new Vc(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class hi extends ku{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}}class Wc extends Re{constructor(t=null,e=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=ne,this.minFilter=ne,this.wrapR=ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class Gu extends Re{constructor(t=null,e=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=ne,this.minFilter=ne,this.wrapR=ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class _s{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,a,o){let l=n[i+0],c=n[i+1],h=n[i+2],u=n[i+3];const f=r[a+0],p=r[a+1],g=r[a+2],_=r[a+3];if(o===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u;return}if(o===1){t[e+0]=f,t[e+1]=p,t[e+2]=g,t[e+3]=_;return}if(u!==_||l!==f||c!==p||h!==g){let m=1-o;const d=l*f+c*p+h*g+u*_,E=d>=0?1:-1,S=1-d*d;if(S>Number.EPSILON){const I=Math.sqrt(S),C=Math.atan2(I,d*E);m=Math.sin(m*C)/I,o=Math.sin(o*C)/I}const b=o*E;if(l=l*m+f*b,c=c*m+p*b,h=h*m+g*b,u=u*m+_*b,m===1-o){const I=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=I,c*=I,h*=I,u*=I}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,r,a){const o=n[i],l=n[i+1],c=n[i+2],h=n[i+3],u=r[a],f=r[a+1],p=r[a+2],g=r[a+3];return t[e]=o*g+h*u+l*p-c*f,t[e+1]=l*g+h*f+c*u-o*p,t[e+2]=c*g+h*p+o*f-l*u,t[e+3]=h*g-o*u-l*f-c*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const n=t._x,i=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(i/2),u=o(r/2),f=l(n/2),p=l(i/2),g=l(r/2);switch(a){case"XYZ":this._x=f*h*u+c*p*g,this._y=c*p*u-f*h*g,this._z=c*h*g+f*p*u,this._w=c*h*u-f*p*g;break;case"YXZ":this._x=f*h*u+c*p*g,this._y=c*p*u-f*h*g,this._z=c*h*g-f*p*u,this._w=c*h*u+f*p*g;break;case"ZXY":this._x=f*h*u-c*p*g,this._y=c*p*u+f*h*g,this._z=c*h*g+f*p*u,this._w=c*h*u-f*p*g;break;case"ZYX":this._x=f*h*u-c*p*g,this._y=c*p*u+f*h*g,this._z=c*h*g-f*p*u,this._w=c*h*u+f*p*g;break;case"YZX":this._x=f*h*u+c*p*g,this._y=c*p*u+f*h*g,this._z=c*h*g-f*p*u,this._w=c*h*u-f*p*g;break;case"XZY":this._x=f*h*u-c*p*g,this._y=c*p*u-f*h*g,this._z=c*h*g+f*p*u,this._w=c*h*u+f*p*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,n=e[0],i=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],h=e[6],u=e[10],f=n+o+u;if(f>0){const p=.5/Math.sqrt(f+1);this._w=.25/p,this._x=(h-l)*p,this._y=(r-c)*p,this._z=(a-i)*p}else if(n>o&&n>u){const p=2*Math.sqrt(1+n-o-u);this._w=(h-l)/p,this._x=.25*p,this._y=(i+a)/p,this._z=(r+c)/p}else if(o>u){const p=2*Math.sqrt(1+o-n-u);this._w=(r-c)/p,this._x=(i+a)/p,this._y=.25*p,this._z=(l+h)/p}else{const p=2*Math.sqrt(1+u-n-o);this._w=(a-i)/p,this._x=(r+c)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<Number.EPSILON?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Vt(this.dot(t),-1,1)))}rotateTowards(t,e){const n=this.angleTo(t);if(n===0)return this;const i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const n=t._x,i=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+a*o+i*c-r*l,this._y=i*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-i*o,this._w=a*h-n*o-i*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);const n=this._x,i=this._y,r=this._z,a=this._w;let o=a*t._w+n*t._x+i*t._y+r*t._z;if(o<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,o=-o):this.copy(t),o>=1)return this._w=a,this._x=n,this._y=i,this._z=r,this;const l=1-o*o;if(l<=Number.EPSILON){const p=1-e;return this._w=p*a+e*this._w,this._x=p*n+e*this._x,this._y=p*i+e*this._y,this._z=p*r+e*this._z,this.normalize(),this}const c=Math.sqrt(l),h=Math.atan2(c,o),u=Math.sin((1-e)*h)/c,f=Math.sin(e*h)/c;return this._w=a*u+this._w*f,this._x=n*u+this._x*f,this._y=i*u+this._y*f,this._z=r*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class z{constructor(t=0,e=0,n=0){z.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(fl.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(fl.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*a,this}applyQuaternion(t){const e=this.x,n=this.y,i=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*i-o*n),h=2*(o*e-r*i),u=2*(r*n-a*e);return this.x=e+l*c+a*u-o*h,this.y=n+l*h+o*c-r*u,this.z=i+l*u+r*h-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this.z=Vt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this.z=Vt(this.z,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const n=t.x,i=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=i*l-r*o,this.y=r*a-n*l,this.z=n*o-i*a,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Nr.copy(this).projectOnVector(t),this.sub(Nr)}reflect(t){return this.sub(Nr.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Vt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){const i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Nr=new z,fl=new _s;class ui{constructor(t=new z(1/0,1/0,1/0),e=new z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(on.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(on.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const n=on.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const n=t.geometry;if(n!==void 0){const r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,on):on.fromBufferAttribute(r,a),on.applyMatrix4(t.matrixWorld),this.expandByPoint(on);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),bs.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),bs.copy(n.boundingBox)),bs.applyMatrix4(t.matrixWorld),this.union(bs)}const i=t.children;for(let r=0,a=i.length;r<a;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,on),on.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Zi),Ts.subVectors(this.max,Zi),mi.subVectors(t.a,Zi),gi.subVectors(t.b,Zi),_i.subVectors(t.c,Zi),Ln.subVectors(gi,mi),In.subVectors(_i,gi),jn.subVectors(mi,_i);let e=[0,-Ln.z,Ln.y,0,-In.z,In.y,0,-jn.z,jn.y,Ln.z,0,-Ln.x,In.z,0,-In.x,jn.z,0,-jn.x,-Ln.y,Ln.x,0,-In.y,In.x,0,-jn.y,jn.x,0];return!Or(e,mi,gi,_i,Ts)||(e=[1,0,0,0,1,0,0,0,1],!Or(e,mi,gi,_i,Ts))?!1:(ws.crossVectors(Ln,In),e=[ws.x,ws.y,ws.z],Or(e,mi,gi,_i,Ts))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,on).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(on).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(vn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),vn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),vn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),vn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),vn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),vn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),vn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),vn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(vn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const vn=[new z,new z,new z,new z,new z,new z,new z,new z],on=new z,bs=new ui,mi=new z,gi=new z,_i=new z,Ln=new z,In=new z,jn=new z,Zi=new z,Ts=new z,ws=new z,Jn=new z;function Or(s,t,e,n,i){for(let r=0,a=s.length-3;r<=a;r+=3){Jn.fromArray(s,r);const o=i.x*Math.abs(Jn.x)+i.y*Math.abs(Jn.y)+i.z*Math.abs(Jn.z),l=t.dot(Jn),c=e.dot(Jn),h=n.dot(Jn);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}const Hu=new ui,ji=new z,zr=new z;class Xi{constructor(t=new z,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const n=this.center;e!==void 0?n.copy(e):Hu.setFromPoints(t).getCenter(n);let i=0;for(let r=0,a=t.length;r<a;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;ji.subVectors(t,this.center);const e=ji.lengthSq();if(e>this.radius*this.radius){const n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(ji,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(zr.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(ji.copy(t.center).add(zr)),this.expandByPoint(ji.copy(t.center).sub(zr))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const xn=new z,Br=new z,As=new z,Dn=new z,kr=new z,Cs=new z,Gr=new z;class Aa{constructor(t=new z,e=new z(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,xn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=xn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(xn.copy(this.origin).addScaledVector(this.direction,e),xn.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){Br.copy(t).add(e).multiplyScalar(.5),As.copy(e).sub(t).normalize(),Dn.copy(this.origin).sub(Br);const r=t.distanceTo(e)*.5,a=-this.direction.dot(As),o=Dn.dot(this.direction),l=-Dn.dot(As),c=Dn.lengthSq(),h=Math.abs(1-a*a);let u,f,p,g;if(h>0)if(u=a*l-o,f=a*o-l,g=r*h,u>=0)if(f>=-g)if(f<=g){const _=1/h;u*=_,f*=_,p=u*(u+a*f+2*o)+f*(a*u+f+2*l)+c}else f=r,u=Math.max(0,-(a*f+o)),p=-u*u+f*(f+2*l)+c;else f=-r,u=Math.max(0,-(a*f+o)),p=-u*u+f*(f+2*l)+c;else f<=-g?(u=Math.max(0,-(-a*r+o)),f=u>0?-r:Math.min(Math.max(-r,-l),r),p=-u*u+f*(f+2*l)+c):f<=g?(u=0,f=Math.min(Math.max(-r,-l),r),p=f*(f+2*l)+c):(u=Math.max(0,-(a*r+o)),f=u>0?r:Math.min(Math.max(-r,-l),r),p=-u*u+f*(f+2*l)+c);else f=a>0?-r:r,u=Math.max(0,-(a*f+o)),p=-u*u+f*(f+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),i&&i.copy(Br).addScaledVector(As,f),p}intersectSphere(t,e){xn.subVectors(t.center,this.origin);const n=xn.dot(this.direction),i=xn.dot(xn)-n*n,r=t.radius*t.radius;if(i>r)return null;const a=Math.sqrt(r-i),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){const n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,a,o,l;const c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return c>=0?(n=(t.min.x-f.x)*c,i=(t.max.x-f.x)*c):(n=(t.max.x-f.x)*c,i=(t.min.x-f.x)*c),h>=0?(r=(t.min.y-f.y)*h,a=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,a=(t.min.y-f.y)*h),n>a||r>i||((r>n||isNaN(n))&&(n=r),(a<i||isNaN(i))&&(i=a),u>=0?(o=(t.min.z-f.z)*u,l=(t.max.z-f.z)*u):(o=(t.max.z-f.z)*u,l=(t.min.z-f.z)*u),n>l||o>i)||((o>n||n!==n)&&(n=o),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,xn)!==null}intersectTriangle(t,e,n,i,r){kr.subVectors(e,t),Cs.subVectors(n,t),Gr.crossVectors(kr,Cs);let a=this.direction.dot(Gr),o;if(a>0){if(i)return null;o=1}else if(a<0)o=-1,a=-a;else return null;Dn.subVectors(this.origin,t);const l=o*this.direction.dot(Cs.crossVectors(Dn,Cs));if(l<0)return null;const c=o*this.direction.dot(kr.cross(Dn));if(c<0||l+c>a)return null;const h=-o*Dn.dot(Gr);return h<0?null:this.at(h/a,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class re{constructor(t,e,n,i,r,a,o,l,c,h,u,f,p,g,_,m){re.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,o,l,c,h,u,f,p,g,_,m)}set(t,e,n,i,r,a,o,l,c,h,u,f,p,g,_,m){const d=this.elements;return d[0]=t,d[4]=e,d[8]=n,d[12]=i,d[1]=r,d[5]=a,d[9]=o,d[13]=l,d[2]=c,d[6]=h,d[10]=u,d[14]=f,d[3]=p,d[7]=g,d[11]=_,d[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new re().fromArray(this.elements)}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){const e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){const e=this.elements,n=t.elements,i=1/vi.setFromMatrixColumn(t,0).length(),r=1/vi.setFromMatrixColumn(t,1).length(),a=1/vi.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,n=t.x,i=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){const f=a*h,p=a*u,g=o*h,_=o*u;e[0]=l*h,e[4]=-l*u,e[8]=c,e[1]=p+g*c,e[5]=f-_*c,e[9]=-o*l,e[2]=_-f*c,e[6]=g+p*c,e[10]=a*l}else if(t.order==="YXZ"){const f=l*h,p=l*u,g=c*h,_=c*u;e[0]=f+_*o,e[4]=g*o-p,e[8]=a*c,e[1]=a*u,e[5]=a*h,e[9]=-o,e[2]=p*o-g,e[6]=_+f*o,e[10]=a*l}else if(t.order==="ZXY"){const f=l*h,p=l*u,g=c*h,_=c*u;e[0]=f-_*o,e[4]=-a*u,e[8]=g+p*o,e[1]=p+g*o,e[5]=a*h,e[9]=_-f*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){const f=a*h,p=a*u,g=o*h,_=o*u;e[0]=l*h,e[4]=g*c-p,e[8]=f*c+_,e[1]=l*u,e[5]=_*c+f,e[9]=p*c-g,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){const f=a*l,p=a*c,g=o*l,_=o*c;e[0]=l*h,e[4]=_-f*u,e[8]=g*u+p,e[1]=u,e[5]=a*h,e[9]=-o*h,e[2]=-c*h,e[6]=p*u+g,e[10]=f-_*u}else if(t.order==="XZY"){const f=a*l,p=a*c,g=o*l,_=o*c;e[0]=l*h,e[4]=-u,e[8]=c*h,e[1]=f*u+_,e[5]=a*h,e[9]=p*u-g,e[2]=g*u-p,e[6]=o*h,e[10]=_*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Vu,t,Wu)}lookAt(t,e,n){const i=this.elements;return Xe.subVectors(t,e),Xe.lengthSq()===0&&(Xe.z=1),Xe.normalize(),Un.crossVectors(n,Xe),Un.lengthSq()===0&&(Math.abs(n.z)===1?Xe.x+=1e-4:Xe.z+=1e-4,Xe.normalize(),Un.crossVectors(n,Xe)),Un.normalize(),Rs.crossVectors(Xe,Un),i[0]=Un.x,i[4]=Rs.x,i[8]=Xe.x,i[1]=Un.y,i[5]=Rs.y,i[9]=Xe.y,i[2]=Un.z,i[6]=Rs.z,i[10]=Xe.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],u=n[5],f=n[9],p=n[13],g=n[2],_=n[6],m=n[10],d=n[14],E=n[3],S=n[7],b=n[11],I=n[15],C=i[0],L=i[4],N=i[8],y=i[12],x=i[1],R=i[5],X=i[9],G=i[13],q=i[2],J=i[6],Y=i[10],rt=i[14],W=i[3],ut=i[7],A=i[11],U=i[15];return r[0]=a*C+o*x+l*q+c*W,r[4]=a*L+o*R+l*J+c*ut,r[8]=a*N+o*X+l*Y+c*A,r[12]=a*y+o*G+l*rt+c*U,r[1]=h*C+u*x+f*q+p*W,r[5]=h*L+u*R+f*J+p*ut,r[9]=h*N+u*X+f*Y+p*A,r[13]=h*y+u*G+f*rt+p*U,r[2]=g*C+_*x+m*q+d*W,r[6]=g*L+_*R+m*J+d*ut,r[10]=g*N+_*X+m*Y+d*A,r[14]=g*y+_*G+m*rt+d*U,r[3]=E*C+S*x+b*q+I*W,r[7]=E*L+S*R+b*J+I*ut,r[11]=E*N+S*X+b*Y+I*A,r[15]=E*y+S*G+b*rt+I*U,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],h=t[2],u=t[6],f=t[10],p=t[14],g=t[3],_=t[7],m=t[11],d=t[15];return g*(+r*l*u-i*c*u-r*o*f+n*c*f+i*o*p-n*l*p)+_*(+e*l*p-e*c*f+r*a*f-i*a*p+i*c*h-r*l*h)+m*(+e*c*u-e*o*p-r*a*u+n*a*p+r*o*h-n*c*h)+d*(-i*o*h-e*l*u+e*o*f+i*a*u-n*a*f+n*l*h)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){const i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],u=t[9],f=t[10],p=t[11],g=t[12],_=t[13],m=t[14],d=t[15],E=u*m*c-_*f*c+_*l*p-o*m*p-u*l*d+o*f*d,S=g*f*c-h*m*c-g*l*p+a*m*p+h*l*d-a*f*d,b=h*_*c-g*u*c+g*o*p-a*_*p-h*o*d+a*u*d,I=g*u*l-h*_*l-g*o*f+a*_*f+h*o*m-a*u*m,C=e*E+n*S+i*b+r*I;if(C===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const L=1/C;return t[0]=E*L,t[1]=(_*f*r-u*m*r-_*i*p+n*m*p+u*i*d-n*f*d)*L,t[2]=(o*m*r-_*l*r+_*i*c-n*m*c-o*i*d+n*l*d)*L,t[3]=(u*l*r-o*f*r-u*i*c+n*f*c+o*i*p-n*l*p)*L,t[4]=S*L,t[5]=(h*m*r-g*f*r+g*i*p-e*m*p-h*i*d+e*f*d)*L,t[6]=(g*l*r-a*m*r-g*i*c+e*m*c+a*i*d-e*l*d)*L,t[7]=(a*f*r-h*l*r+h*i*c-e*f*c-a*i*p+e*l*p)*L,t[8]=b*L,t[9]=(g*u*r-h*_*r-g*n*p+e*_*p+h*n*d-e*u*d)*L,t[10]=(a*_*r-g*o*r+g*n*c-e*_*c-a*n*d+e*o*d)*L,t[11]=(h*o*r-a*u*r-h*n*c+e*u*c+a*n*p-e*o*p)*L,t[12]=I*L,t[13]=(h*_*i-g*u*i+g*n*f-e*_*f-h*n*m+e*u*m)*L,t[14]=(g*o*i-a*_*i-g*n*l+e*_*l+a*n*m-e*o*m)*L,t[15]=(a*u*i-h*o*i+h*n*l-e*u*l-a*n*f+e*o*f)*L,this}scale(t){const e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const n=Math.cos(e),i=Math.sin(e),r=1-n,a=t.x,o=t.y,l=t.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-i*l,c*l+i*o,0,c*o+i*l,h*o+n,h*l-i*a,0,c*l-i*o,h*l+i*a,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,a){return this.set(1,n,r,0,t,1,a,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){const i=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,h=a+a,u=o+o,f=r*c,p=r*h,g=r*u,_=a*h,m=a*u,d=o*u,E=l*c,S=l*h,b=l*u,I=n.x,C=n.y,L=n.z;return i[0]=(1-(_+d))*I,i[1]=(p+b)*I,i[2]=(g-S)*I,i[3]=0,i[4]=(p-b)*C,i[5]=(1-(f+d))*C,i[6]=(m+E)*C,i[7]=0,i[8]=(g+S)*L,i[9]=(m-E)*L,i[10]=(1-(f+_))*L,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){const i=this.elements;let r=vi.set(i[0],i[1],i[2]).length();const a=vi.set(i[4],i[5],i[6]).length(),o=vi.set(i[8],i[9],i[10]).length();this.determinant()<0&&(r=-r),t.x=i[12],t.y=i[13],t.z=i[14],an.copy(this);const c=1/r,h=1/a,u=1/o;return an.elements[0]*=c,an.elements[1]*=c,an.elements[2]*=c,an.elements[4]*=h,an.elements[5]*=h,an.elements[6]*=h,an.elements[8]*=u,an.elements[9]*=u,an.elements[10]*=u,e.setFromRotationMatrix(an),n.x=r,n.y=a,n.z=o,this}makePerspective(t,e,n,i,r,a,o=Tn){const l=this.elements,c=2*r/(e-t),h=2*r/(n-i),u=(e+t)/(e-t),f=(n+i)/(n-i);let p,g;if(o===Tn)p=-(a+r)/(a-r),g=-2*a*r/(a-r);else if(o===cr)p=-a/(a-r),g=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=c,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=h,l[9]=f,l[13]=0,l[2]=0,l[6]=0,l[10]=p,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,i,r,a,o=Tn){const l=this.elements,c=1/(e-t),h=1/(n-i),u=1/(a-r),f=(e+t)*c,p=(n+i)*h;let g,_;if(o===Tn)g=(a+r)*u,_=-2*u;else if(o===cr)g=r*u,_=-1*u;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-f,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-p,l[2]=0,l[6]=0,l[10]=_,l[14]=-g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}}const vi=new z,an=new re,Vu=new z(0,0,0),Wu=new z(1,1,1),Un=new z,Rs=new z,Xe=new z,dl=new re,pl=new _s;class Pn{constructor(t=0,e=0,n=0,i=Pn.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){const i=t.elements,r=i[0],a=i[4],o=i[8],l=i[1],c=i[5],h=i[9],u=i[2],f=i[6],p=i[10];switch(e){case"XYZ":this._y=Math.asin(Vt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Vt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Vt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Vt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,p),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(Vt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-Vt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return dl.makeRotationFromQuaternion(t),this.setFromRotationMatrix(dl,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return pl.setFromEuler(this),this.setFromQuaternion(pl,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Pn.DEFAULT_ORDER="XYZ";class Ca{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let Xu=0;const ml=new z,xi=new _s,Mn=new re,Ps=new z,Ji=new z,qu=new z,Yu=new _s,gl=new z(1,0,0),_l=new z(0,1,0),vl=new z(0,0,1),xl={type:"added"},$u={type:"removed"},Mi={type:"childadded",child:null},Hr={type:"childremoved",child:null};class He extends Wi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Xu++}),this.uuid=gs(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=He.DEFAULT_UP.clone();const t=new z,e=new Pn,n=new _s,i=new z(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new re},normalMatrix:{value:new zt}}),this.matrix=new re,this.matrixWorld=new re,this.matrixAutoUpdate=He.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=He.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ca,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return xi.setFromAxisAngle(t,e),this.quaternion.multiply(xi),this}rotateOnWorldAxis(t,e){return xi.setFromAxisAngle(t,e),this.quaternion.premultiply(xi),this}rotateX(t){return this.rotateOnAxis(gl,t)}rotateY(t){return this.rotateOnAxis(_l,t)}rotateZ(t){return this.rotateOnAxis(vl,t)}translateOnAxis(t,e){return ml.copy(t).applyQuaternion(this.quaternion),this.position.add(ml.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(gl,t)}translateY(t){return this.translateOnAxis(_l,t)}translateZ(t){return this.translateOnAxis(vl,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Mn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Ps.copy(t):Ps.set(t,e,n);const i=this.parent;this.updateWorldMatrix(!0,!1),Ji.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Mn.lookAt(Ji,Ps,this.up):Mn.lookAt(Ps,Ji,this.up),this.quaternion.setFromRotationMatrix(Mn),i&&(Mn.extractRotation(i.matrixWorld),xi.setFromRotationMatrix(Mn),this.quaternion.premultiply(xi.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(xl),Mi.child=t,this.dispatchEvent(Mi),Mi.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent($u),Hr.child=t,this.dispatchEvent(Hr),Hr.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Mn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Mn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Mn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(xl),Mi.child=t,this.dispatchEvent(Mi),Mi.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){const a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);const i=this.children;for(let r=0,a=i.length;r<a;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ji,t,qu),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ji,Yu,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){const n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){const i=this.children;for(let r=0,a=i.length;r<a;r++)i[r].updateWorldMatrix(!1,!0)}}toJSON(t){const e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.visibility=this._visibility,i.active=this._active,i.bounds=this._bounds.map(o=>({boxInitialized:o.boxInitialized,boxMin:o.box.min.toArray(),boxMax:o.box.max.toArray(),sphereInitialized:o.sphereInitialized,sphereRadius:o.sphere.radius,sphereCenter:o.sphere.center.toArray()})),i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.geometryCount=this._geometryCount,i.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere={center:i.boundingSphere.center.toArray(),radius:i.boundingSphere.radius}),this.boundingBox!==null&&(i.boundingBox={min:i.boundingBox.min.toArray(),max:i.boundingBox.max.toArray()}));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const u=l[c];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));i.material=o}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let o=0;o<this.children.length;o++)i.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let o=0;o<this.animations.length;o++){const l=this.animations[o];i.animations.push(r(t.animations,l))}}if(e){const o=a(t.geometries),l=a(t.materials),c=a(t.textures),h=a(t.images),u=a(t.shapes),f=a(t.skeletons),p=a(t.animations),g=a(t.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),p.length>0&&(n.animations=p),g.length>0&&(n.nodes=g)}return n.object=i,n;function a(o){const l=[];for(const c in o){const h=o[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){const i=t.children[n];this.add(i.clone())}return this}}He.DEFAULT_UP=new z(0,1,0);He.DEFAULT_MATRIX_AUTO_UPDATE=!0;He.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const ln=new z,yn=new z,Vr=new z,Sn=new z,yi=new z,Si=new z,Ml=new z,Wr=new z,Xr=new z,qr=new z,Yr=new de,$r=new de,Kr=new de;class cn{constructor(t=new z,e=new z,n=new z){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),ln.subVectors(t,e),i.cross(ln);const r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){ln.subVectors(i,e),yn.subVectors(n,e),Vr.subVectors(t,e);const a=ln.dot(ln),o=ln.dot(yn),l=ln.dot(Vr),c=yn.dot(yn),h=yn.dot(Vr),u=a*c-o*o;if(u===0)return r.set(0,0,0),null;const f=1/u,p=(c*l-o*h)*f,g=(a*h-o*l)*f;return r.set(1-p-g,g,p)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,Sn)===null?!1:Sn.x>=0&&Sn.y>=0&&Sn.x+Sn.y<=1}static getInterpolation(t,e,n,i,r,a,o,l){return this.getBarycoord(t,e,n,i,Sn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Sn.x),l.addScaledVector(a,Sn.y),l.addScaledVector(o,Sn.z),l)}static getInterpolatedAttribute(t,e,n,i,r,a){return Yr.setScalar(0),$r.setScalar(0),Kr.setScalar(0),Yr.fromBufferAttribute(t,e),$r.fromBufferAttribute(t,n),Kr.fromBufferAttribute(t,i),a.setScalar(0),a.addScaledVector(Yr,r.x),a.addScaledVector($r,r.y),a.addScaledVector(Kr,r.z),a}static isFrontFacing(t,e,n,i){return ln.subVectors(n,e),yn.subVectors(t,e),ln.cross(yn).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return ln.subVectors(this.c,this.b),yn.subVectors(this.a,this.b),ln.cross(yn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return cn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return cn.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return cn.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return cn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return cn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const n=this.a,i=this.b,r=this.c;let a,o;yi.subVectors(i,n),Si.subVectors(r,n),Wr.subVectors(t,n);const l=yi.dot(Wr),c=Si.dot(Wr);if(l<=0&&c<=0)return e.copy(n);Xr.subVectors(t,i);const h=yi.dot(Xr),u=Si.dot(Xr);if(h>=0&&u<=h)return e.copy(i);const f=l*u-h*c;if(f<=0&&l>=0&&h<=0)return a=l/(l-h),e.copy(n).addScaledVector(yi,a);qr.subVectors(t,r);const p=yi.dot(qr),g=Si.dot(qr);if(g>=0&&p<=g)return e.copy(r);const _=p*c-l*g;if(_<=0&&c>=0&&g<=0)return o=c/(c-g),e.copy(n).addScaledVector(Si,o);const m=h*g-p*u;if(m<=0&&u-h>=0&&p-g>=0)return Ml.subVectors(r,i),o=(u-h)/(u-h+(p-g)),e.copy(i).addScaledVector(Ml,o);const d=1/(m+_+f);return a=_*d,o=f*d,e.copy(n).addScaledVector(yi,a).addScaledVector(Si,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const Xc={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Fn={h:0,s:0,l:0},Ls={h:0,s:0,l:0};function Zr(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}class Lt{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){const i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=ue){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Kt.toWorkingColorSpace(this,e),this}setRGB(t,e,n,i=Kt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Kt.toWorkingColorSpace(this,i),this}setHSL(t,e,n,i=Kt.workingColorSpace){if(t=Lu(t,1),e=Vt(e,0,1),n=Vt(n,0,1),e===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=Zr(a,r,t+1/3),this.g=Zr(a,r,t),this.b=Zr(a,r,t-1/3)}return Kt.toWorkingColorSpace(this,i),this}setStyle(t,e=ue){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const a=i[1],o=i[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=i[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=ue){const n=Xc[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=An(t.r),this.g=An(t.g),this.b=An(t.b),this}copyLinearToSRGB(t){return this.r=Fi(t.r),this.g=Fi(t.g),this.b=Fi(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=ue){return Kt.fromWorkingColorSpace(De.copy(this),t),Math.round(Vt(De.r*255,0,255))*65536+Math.round(Vt(De.g*255,0,255))*256+Math.round(Vt(De.b*255,0,255))}getHexString(t=ue){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Kt.workingColorSpace){Kt.fromWorkingColorSpace(De.copy(this),e);const n=De.r,i=De.g,r=De.b,a=Math.max(n,i,r),o=Math.min(n,i,r);let l,c;const h=(o+a)/2;if(o===a)l=0,c=0;else{const u=a-o;switch(c=h<=.5?u/(a+o):u/(2-a-o),a){case n:l=(i-r)/u+(i<r?6:0);break;case i:l=(r-n)/u+2;break;case r:l=(n-i)/u+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=Kt.workingColorSpace){return Kt.fromWorkingColorSpace(De.copy(this),e),t.r=De.r,t.g=De.g,t.b=De.b,t}getStyle(t=ue){Kt.fromWorkingColorSpace(De.copy(this),t);const e=De.r,n=De.g,i=De.b;return t!==ue?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Fn),this.setHSL(Fn.h+t,Fn.s+e,Fn.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Fn),t.getHSL(Ls);const n=Dr(Fn.h,Ls.h,e),i=Dr(Fn.s,Ls.s,e),r=Dr(Fn.l,Ls.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const De=new Lt;Lt.NAMES=Xc;let Ku=0;class vs extends Wi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Ku++}),this.uuid=gs(),this.name="",this.type="Material",this.blending=li,this.side=Cn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=wo,this.blendDst=Ao,this.blendEquation=si,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Lt(0,0,0),this.blendAlpha=0,this.depthFunc=Oi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=ol,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=di,this.stencilZFail=di,this.stencilZPass=di,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}const i=this[e];if(i===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==li&&(n.blending=this.blending),this.side!==Cn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==wo&&(n.blendSrc=this.blendSrc),this.blendDst!==Ao&&(n.blendDst=this.blendDst),this.blendEquation!==si&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Oi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==ol&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==di&&(n.stencilFail=this.stencilFail),this.stencilZFail!==di&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==di&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){const a=[];for(const o in r){const l=r[o];delete l.metadata,a.push(l)}return a}if(e){const r=i(t.textures),a=i(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let n=null;if(e!==null){const i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Yt extends vs{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Pn,this.combine=Pc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Me=new z,Is=new Zt;class hn{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=al,this.updateRanges=[],this.gpuType=mn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Is.fromBufferAttribute(this,e),Is.applyMatrix3(t),this.setXY(e,Is.x,Is.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Me.fromBufferAttribute(this,e),Me.applyMatrix3(t),this.setXYZ(e,Me.x,Me.y,Me.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Me.fromBufferAttribute(this,e),Me.applyMatrix4(t),this.setXYZ(e,Me.x,Me.y,Me.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Me.fromBufferAttribute(this,e),Me.applyNormalMatrix(t),this.setXYZ(e,Me.x,Me.y,Me.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Me.fromBufferAttribute(this,e),Me.transformDirection(t),this.setXYZ(e,Me.x,Me.y,Me.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=Ki(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=ke(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Ki(e,this.array)),e}setX(t,e){return this.normalized&&(e=ke(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Ki(e,this.array)),e}setY(t,e){return this.normalized&&(e=ke(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Ki(e,this.array)),e}setZ(t,e){return this.normalized&&(e=ke(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Ki(e,this.array)),e}setW(t,e){return this.normalized&&(e=ke(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=ke(e,this.array),n=ke(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=ke(e,this.array),n=ke(n,this.array),i=ke(i,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=ke(e,this.array),n=ke(n,this.array),i=ke(i,this.array),r=ke(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==al&&(t.usage=this.usage),t}}class qc extends hn{constructor(t,e,n){super(new Uint16Array(t),e,n)}}class Yc extends hn{constructor(t,e,n){super(new Uint32Array(t),e,n)}}class ye extends hn{constructor(t,e,n){super(new Float32Array(t),e,n)}}let Zu=0;const tn=new re,jr=new He,Ei=new z,qe=new ui,Qi=new ui,Te=new z;class Ve extends Wi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Zu++}),this.uuid=gs(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Hc(t)?Yc:qc)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new zt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return tn.makeRotationFromQuaternion(t),this.applyMatrix4(tn),this}rotateX(t){return tn.makeRotationX(t),this.applyMatrix4(tn),this}rotateY(t){return tn.makeRotationY(t),this.applyMatrix4(tn),this}rotateZ(t){return tn.makeRotationZ(t),this.applyMatrix4(tn),this}translate(t,e,n){return tn.makeTranslation(t,e,n),this.applyMatrix4(tn),this}scale(t,e,n){return tn.makeScale(t,e,n),this.applyMatrix4(tn),this}lookAt(t){return jr.lookAt(t),jr.updateMatrix(),this.applyMatrix4(jr.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ei).negate(),this.translate(Ei.x,Ei.y,Ei.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const n=[];for(let i=0,r=t.length;i<r;i++){const a=t[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new ye(n,3))}else{const n=Math.min(t.length,e.count);for(let i=0;i<n;i++){const r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ui);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new z(-1/0,-1/0,-1/0),new z(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){const r=e[n];qe.setFromBufferAttribute(r),this.morphTargetsRelative?(Te.addVectors(this.boundingBox.min,qe.min),this.boundingBox.expandByPoint(Te),Te.addVectors(this.boundingBox.max,qe.max),this.boundingBox.expandByPoint(Te)):(this.boundingBox.expandByPoint(qe.min),this.boundingBox.expandByPoint(qe.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Xi);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new z,1/0);return}if(t){const n=this.boundingSphere.center;if(qe.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){const o=e[r];Qi.setFromBufferAttribute(o),this.morphTargetsRelative?(Te.addVectors(qe.min,Qi.min),qe.expandByPoint(Te),Te.addVectors(qe.max,Qi.max),qe.expandByPoint(Te)):(qe.expandByPoint(Qi.min),qe.expandByPoint(Qi.max))}qe.getCenter(n);let i=0;for(let r=0,a=t.count;r<a;r++)Te.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(Te));if(e)for(let r=0,a=e.length;r<a;r++){const o=e[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Te.fromBufferAttribute(o,c),l&&(Ei.fromBufferAttribute(t,c),Te.add(Ei)),i=Math.max(i,n.distanceToSquared(Te))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=e.position,i=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new hn(new Float32Array(4*n.count),4));const a=this.getAttribute("tangent"),o=[],l=[];for(let N=0;N<n.count;N++)o[N]=new z,l[N]=new z;const c=new z,h=new z,u=new z,f=new Zt,p=new Zt,g=new Zt,_=new z,m=new z;function d(N,y,x){c.fromBufferAttribute(n,N),h.fromBufferAttribute(n,y),u.fromBufferAttribute(n,x),f.fromBufferAttribute(r,N),p.fromBufferAttribute(r,y),g.fromBufferAttribute(r,x),h.sub(c),u.sub(c),p.sub(f),g.sub(f);const R=1/(p.x*g.y-g.x*p.y);isFinite(R)&&(_.copy(h).multiplyScalar(g.y).addScaledVector(u,-p.y).multiplyScalar(R),m.copy(u).multiplyScalar(p.x).addScaledVector(h,-g.x).multiplyScalar(R),o[N].add(_),o[y].add(_),o[x].add(_),l[N].add(m),l[y].add(m),l[x].add(m))}let E=this.groups;E.length===0&&(E=[{start:0,count:t.count}]);for(let N=0,y=E.length;N<y;++N){const x=E[N],R=x.start,X=x.count;for(let G=R,q=R+X;G<q;G+=3)d(t.getX(G+0),t.getX(G+1),t.getX(G+2))}const S=new z,b=new z,I=new z,C=new z;function L(N){I.fromBufferAttribute(i,N),C.copy(I);const y=o[N];S.copy(y),S.sub(I.multiplyScalar(I.dot(y))).normalize(),b.crossVectors(C,y);const R=b.dot(l[N])<0?-1:1;a.setXYZW(N,S.x,S.y,S.z,R)}for(let N=0,y=E.length;N<y;++N){const x=E[N],R=x.start,X=x.count;for(let G=R,q=R+X;G<q;G+=3)L(t.getX(G+0)),L(t.getX(G+1)),L(t.getX(G+2))}}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new hn(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,p=n.count;f<p;f++)n.setXYZ(f,0,0,0);const i=new z,r=new z,a=new z,o=new z,l=new z,c=new z,h=new z,u=new z;if(t)for(let f=0,p=t.count;f<p;f+=3){const g=t.getX(f+0),_=t.getX(f+1),m=t.getX(f+2);i.fromBufferAttribute(e,g),r.fromBufferAttribute(e,_),a.fromBufferAttribute(e,m),h.subVectors(a,r),u.subVectors(i,r),h.cross(u),o.fromBufferAttribute(n,g),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,m),o.add(h),l.add(h),c.add(h),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let f=0,p=e.count;f<p;f+=3)i.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),u.subVectors(i,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Te.fromBufferAttribute(t,e),Te.normalize(),t.setXYZ(e,Te.x,Te.y,Te.z)}toNonIndexed(){function t(o,l){const c=o.array,h=o.itemSize,u=o.normalized,f=new c.constructor(l.length*h);let p=0,g=0;for(let _=0,m=l.length;_<m;_++){o.isInterleavedBufferAttribute?p=l[_]*o.data.stride+o.offset:p=l[_]*h;for(let d=0;d<h;d++)f[g++]=c[p++]}return new hn(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new Ve,n=this.index.array,i=this.attributes;for(const o in i){const l=i[o],c=t(l,n);e.setAttribute(o,c)}const r=this.morphAttributes;for(const o in r){const l=[],c=r[o];for(let h=0,u=c.length;h<u;h++){const f=c[h],p=t(f,n);l.push(p)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,l=a.length;o<l;o++){const c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const n=this.attributes;for(const l in n){const c=n[l];t.data.attributes[l]=c.toJSON(t.data)}const i={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let u=0,f=c.length;u<f;u++){const p=c[u];h.push(p.toJSON(t.data))}h.length>0&&(i[l]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(t.data.boundingSphere={center:o.center.toArray(),radius:o.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const n=t.index;n!==null&&this.setIndex(n.clone(e));const i=t.attributes;for(const c in i){const h=i[c];this.setAttribute(c,h.clone(e))}const r=t.morphAttributes;for(const c in r){const h=[],u=r[c];for(let f=0,p=u.length;f<p;f++)h.push(u[f].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;const a=t.groups;for(let c=0,h=a.length;c<h;c++){const u=a[c];this.addGroup(u.start,u.count,u.materialIndex)}const o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());const l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const yl=new re,Qn=new Aa,Ds=new Xi,Sl=new z,Us=new z,Fs=new z,Ns=new z,Jr=new z,Os=new z,El=new z,zs=new z;class Pt extends He{constructor(t=new Ve,e=new Yt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){const o=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){const n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(i,t);const o=this.morphTargetInfluences;if(r&&o){Os.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=o[l],u=r[l];h!==0&&(Jr.fromBufferAttribute(u,t),a?Os.addScaledVector(Jr,h):Os.addScaledVector(Jr.sub(e),h))}e.add(Os)}return e}raycast(t,e){const n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Ds.copy(n.boundingSphere),Ds.applyMatrix4(r),Qn.copy(t.ray).recast(t.near),!(Ds.containsPoint(Qn.origin)===!1&&(Qn.intersectSphere(Ds,Sl)===null||Qn.origin.distanceToSquared(Sl)>(t.far-t.near)**2))&&(yl.copy(r).invert(),Qn.copy(t.ray).applyMatrix4(yl),!(n.boundingBox!==null&&Qn.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Qn)))}_computeIntersections(t,e,n){let i;const r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,p=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,_=f.length;g<_;g++){const m=f[g],d=a[m.materialIndex],E=Math.max(m.start,p.start),S=Math.min(o.count,Math.min(m.start+m.count,p.start+p.count));for(let b=E,I=S;b<I;b+=3){const C=o.getX(b),L=o.getX(b+1),N=o.getX(b+2);i=Bs(this,d,t,n,c,h,u,C,L,N),i&&(i.faceIndex=Math.floor(b/3),i.face.materialIndex=m.materialIndex,e.push(i))}}else{const g=Math.max(0,p.start),_=Math.min(o.count,p.start+p.count);for(let m=g,d=_;m<d;m+=3){const E=o.getX(m),S=o.getX(m+1),b=o.getX(m+2);i=Bs(this,a,t,n,c,h,u,E,S,b),i&&(i.faceIndex=Math.floor(m/3),e.push(i))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,_=f.length;g<_;g++){const m=f[g],d=a[m.materialIndex],E=Math.max(m.start,p.start),S=Math.min(l.count,Math.min(m.start+m.count,p.start+p.count));for(let b=E,I=S;b<I;b+=3){const C=b,L=b+1,N=b+2;i=Bs(this,d,t,n,c,h,u,C,L,N),i&&(i.faceIndex=Math.floor(b/3),i.face.materialIndex=m.materialIndex,e.push(i))}}else{const g=Math.max(0,p.start),_=Math.min(l.count,p.start+p.count);for(let m=g,d=_;m<d;m+=3){const E=m,S=m+1,b=m+2;i=Bs(this,a,t,n,c,h,u,E,S,b),i&&(i.faceIndex=Math.floor(m/3),e.push(i))}}}}function ju(s,t,e,n,i,r,a,o){let l;if(t.side===Ge?l=n.intersectTriangle(a,r,i,!0,o):l=n.intersectTriangle(i,r,a,t.side===Cn,o),l===null)return null;zs.copy(o),zs.applyMatrix4(s.matrixWorld);const c=e.ray.origin.distanceTo(zs);return c<e.near||c>e.far?null:{distance:c,point:zs.clone(),object:s}}function Bs(s,t,e,n,i,r,a,o,l,c){s.getVertexPosition(o,Us),s.getVertexPosition(l,Fs),s.getVertexPosition(c,Ns);const h=ju(s,t,e,n,Us,Fs,Ns,El);if(h){const u=new z;cn.getBarycoord(El,Us,Fs,Ns,u),i&&(h.uv=cn.getInterpolatedAttribute(i,o,l,c,u,new Zt)),r&&(h.uv1=cn.getInterpolatedAttribute(r,o,l,c,u,new Zt)),a&&(h.normal=cn.getInterpolatedAttribute(a,o,l,c,u,new z),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const f={a:o,b:l,c,normal:new z,materialIndex:0};cn.getNormal(Us,Fs,Ns,f.normal),h.face=f,h.barycoord=u}return h}class wn extends Ve{constructor(t=1,e=1,n=1,i=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:a};const o=this;i=Math.floor(i),r=Math.floor(r),a=Math.floor(a);const l=[],c=[],h=[],u=[];let f=0,p=0;g("z","y","x",-1,-1,n,e,t,a,r,0),g("z","y","x",1,-1,n,e,-t,a,r,1),g("x","z","y",1,1,t,n,e,i,a,2),g("x","z","y",1,-1,t,n,-e,i,a,3),g("x","y","z",1,-1,t,e,n,i,r,4),g("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new ye(c,3)),this.setAttribute("normal",new ye(h,3)),this.setAttribute("uv",new ye(u,2));function g(_,m,d,E,S,b,I,C,L,N,y){const x=b/L,R=I/N,X=b/2,G=I/2,q=C/2,J=L+1,Y=N+1;let rt=0,W=0;const ut=new z;for(let A=0;A<Y;A++){const U=A*R-G;for(let lt=0;lt<J;lt++){const ct=lt*x-X;ut[_]=ct*E,ut[m]=U*S,ut[d]=q,c.push(ut.x,ut.y,ut.z),ut[_]=0,ut[m]=0,ut[d]=C>0?1:-1,h.push(ut.x,ut.y,ut.z),u.push(lt/L),u.push(1-A/N),rt+=1}}for(let A=0;A<N;A++)for(let U=0;U<L;U++){const lt=f+U+J*A,ct=f+U+J*(A+1),k=f+(U+1)+J*(A+1),j=f+(U+1)+J*A;l.push(lt,ct,j),l.push(ct,k,j),W+=6}o.addGroup(p,W,y),p+=W,f+=rt}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new wn(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function Vi(s){const t={};for(const e in s){t[e]={};for(const n in s[e]){const i=s[e][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone():Array.isArray(i)?t[e][n]=i.slice():t[e][n]=i}}return t}function Oe(s){const t={};for(let e=0;e<s.length;e++){const n=Vi(s[e]);for(const i in n)t[i]=n[i]}return t}function Ju(s){const t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function $c(s){const t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Kt.workingColorSpace}const Qu={clone:Vi,merge:Oe};var tf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,ef=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class gn extends vs{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=tf,this.fragmentShader=ef,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Vi(t.uniforms),this.uniformsGroups=Ju(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const i in this.uniforms){const a=this.uniforms[i].value;a&&a.isTexture?e.uniforms[i]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[i]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[i]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[i]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[i]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[i]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[i]={type:"m4",value:a.toArray()}:e.uniforms[i]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}}class Kc extends He{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new re,this.projectionMatrix=new re,this.projectionMatrixInverse=new re,this.coordinateSystem=Tn}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const Nn=new z,bl=new Zt,Tl=new Zt;class en extends Kc{constructor(t=50,e=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=ca*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(Ir*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return ca*2*Math.atan(Math.tan(Ir*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Nn.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Nn.x,Nn.y).multiplyScalar(-t/Nn.z),Nn.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Nn.x,Nn.y).multiplyScalar(-t/Nn.z)}getViewSize(t,e){return this.getViewBounds(t,bl,Tl),e.subVectors(Tl,bl)}setViewOffset(t,e,n,i,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(Ir*.5*this.fov)/this.zoom,n=2*e,i=this.aspect*n,r=-.5*i;const a=this.view;if(this.view!==null&&this.view.enabled){const l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*i/l,e-=a.offsetY*n/c,i*=a.width/l,n*=a.height/c}const o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,e,e-n,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}const bi=-90,Ti=1;class nf extends He{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new en(bi,Ti,t,e);i.layers=this.layers,this.add(i);const r=new en(bi,Ti,t,e);r.layers=this.layers,this.add(r);const a=new en(bi,Ti,t,e);a.layers=this.layers,this.add(a);const o=new en(bi,Ti,t,e);o.layers=this.layers,this.add(o);const l=new en(bi,Ti,t,e);l.layers=this.layers,this.add(l);const c=new en(bi,Ti,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[n,i,r,a,o,l]=e;for(const c of e)this.remove(c);if(t===Tn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===cr)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,l,c,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),p=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;const _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,i),t.render(e,r),t.setRenderTarget(n,1,i),t.render(e,a),t.setRenderTarget(n,2,i),t.render(e,o),t.setRenderTarget(n,3,i),t.render(e,l),t.setRenderTarget(n,4,i),t.render(e,c),n.texture.generateMipmaps=_,t.setRenderTarget(n,5,i),t.render(e,h),t.setRenderTarget(u,f,p),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}}class Zc extends Re{constructor(t,e,n,i,r,a,o,l,c,h){t=t!==void 0?t:[],e=e!==void 0?e:zi,super(t,e,n,i,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class sf extends hi{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const n={width:t,height:t,depth:1},i=[n,n,n,n,n,n];this.texture=new Zc(i,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:Fe}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new wn(5,5,5),r=new gn({name:"CubemapFromEquirect",uniforms:Vi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ge,blending:Xn});r.uniforms.tEquirect.value=e;const a=new Pt(i,r),o=e.minFilter;return e.minFilter===pn&&(e.minFilter=Fe),new nf(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e,n,i){const r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,i);t.setRenderTarget(r)}}class Ra{constructor(t,e=1,n=1e3){this.isFog=!0,this.name="",this.color=new Lt(t),this.near=e,this.far=n}clone(){return new Ra(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class rf extends He{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Pn,this.environmentIntensity=1,this.environmentRotation=new Pn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}}class Pa extends Re{constructor(t=null,e=1,n=1,i,r,a,o,l,c=ne,h=ne,u,f){super(null,a,o,l,c,h,i,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class hr extends hn{constructor(t,e,n,i=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const wi=new re,wl=new re,ks=[],Al=new ui,of=new re,ts=new Pt,es=new Xi;class jc extends Pt{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new hr(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,of)}computeBoundingBox(){const t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new ui),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,wi),Al.copy(t.boundingBox).applyMatrix4(wi),this.boundingBox.union(Al)}computeBoundingSphere(){const t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Xi),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,wi),es.copy(t.boundingSphere).applyMatrix4(wi),this.boundingSphere.union(es)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){const n=e.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,a=t*r+1;for(let o=0;o<n.length;o++)n[o]=i[a+o]}raycast(t,e){const n=this.matrixWorld,i=this.count;if(ts.geometry=this.geometry,ts.material=this.material,ts.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),es.copy(this.boundingSphere),es.applyMatrix4(n),t.ray.intersectsSphere(es)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,wi),wl.multiplyMatrices(n,wi),ts.matrixWorld=wl,ts.raycast(t,ks);for(let a=0,o=ks.length;a<o;a++){const l=ks[a];l.instanceId=r,l.object=this,e.push(l)}ks.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new hr(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){const n=e.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new Pa(new Float32Array(i*this.count),i,this.count,Ea,mn));const r=this.morphTexture.source.data.data;let a=0;for(let c=0;c<n.length;c++)a+=n[c];const o=this.geometry.morphTargetsRelative?1:1-a,l=i*t;r[l]=o,r.set(n,l+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}const Qr=new z,af=new z,lf=new zt;class Bn{constructor(t=new z(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){const i=Qr.subVectors(n,e).cross(af.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){const n=t.delta(Qr),i=this.normal.dot(n);if(i===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const r=-(t.start.dot(this.normal)+this.constant)/i;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){const e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const n=e||lf.getNormalMatrix(t),i=this.coplanarPoint(Qr).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const ti=new Xi,Gs=new z;class Jc{constructor(t=new Bn,e=new Bn,n=new Bn,i=new Bn,r=new Bn,a=new Bn){this.planes=[t,e,n,i,r,a]}set(t,e,n,i,r,a){const o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(i),o[4].copy(r),o[5].copy(a),this}copy(t){const e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Tn){const n=this.planes,i=t.elements,r=i[0],a=i[1],o=i[2],l=i[3],c=i[4],h=i[5],u=i[6],f=i[7],p=i[8],g=i[9],_=i[10],m=i[11],d=i[12],E=i[13],S=i[14],b=i[15];if(n[0].setComponents(l-r,f-c,m-p,b-d).normalize(),n[1].setComponents(l+r,f+c,m+p,b+d).normalize(),n[2].setComponents(l+a,f+h,m+g,b+E).normalize(),n[3].setComponents(l-a,f-h,m-g,b-E).normalize(),n[4].setComponents(l-o,f-u,m-_,b-S).normalize(),e===Tn)n[5].setComponents(l+o,f+u,m+_,b+S).normalize();else if(e===cr)n[5].setComponents(o,u,_,S).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),ti.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),ti.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(ti)}intersectsSprite(t){return ti.center.set(0,0,0),ti.radius=.7071067811865476,ti.applyMatrix4(t.matrixWorld),this.intersectsSphere(ti)}intersectsSphere(t){const e=this.planes,n=t.center,i=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(t){const e=this.planes;for(let n=0;n<6;n++){const i=e[n];if(Gs.x=i.normal.x>0?t.max.x:t.min.x,Gs.y=i.normal.y>0?t.max.y:t.min.y,Gs.z=i.normal.z>0?t.max.z:t.min.z,i.distanceToPoint(Gs)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}class Qc extends vs{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Lt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const ur=new z,fr=new z,Cl=new re,ns=new Aa,Hs=new Xi,to=new z,Rl=new z;class cf extends He{constructor(t=new Ve,e=new Qc){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const e=t.attributes.position,n=[0];for(let i=1,r=e.count;i<r;i++)ur.fromBufferAttribute(e,i-1),fr.fromBufferAttribute(e,i),n[i]=n[i-1],n[i]+=ur.distanceTo(fr);t.setAttribute("lineDistance",new ye(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){const n=this.geometry,i=this.matrixWorld,r=t.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Hs.copy(n.boundingSphere),Hs.applyMatrix4(i),Hs.radius+=r,t.ray.intersectsSphere(Hs)===!1)return;Cl.copy(i).invert(),ns.copy(t.ray).applyMatrix4(Cl);const o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=n.index,f=n.attributes.position;if(h!==null){const p=Math.max(0,a.start),g=Math.min(h.count,a.start+a.count);for(let _=p,m=g-1;_<m;_+=c){const d=h.getX(_),E=h.getX(_+1),S=Vs(this,t,ns,l,d,E);S&&e.push(S)}if(this.isLineLoop){const _=h.getX(g-1),m=h.getX(p),d=Vs(this,t,ns,l,_,m);d&&e.push(d)}}else{const p=Math.max(0,a.start),g=Math.min(f.count,a.start+a.count);for(let _=p,m=g-1;_<m;_+=c){const d=Vs(this,t,ns,l,_,_+1);d&&e.push(d)}if(this.isLineLoop){const _=Vs(this,t,ns,l,g-1,p);_&&e.push(_)}}}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){const o=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}}function Vs(s,t,e,n,i,r){const a=s.geometry.attributes.position;if(ur.fromBufferAttribute(a,i),fr.fromBufferAttribute(a,r),e.distanceSqToSegment(ur,fr,to,Rl)>n)return;to.applyMatrix4(s.matrixWorld);const l=t.ray.origin.distanceTo(to);if(!(l<t.near||l>t.far))return{distance:l,point:Rl.clone().applyMatrix4(s.matrixWorld),index:i,face:null,faceIndex:null,barycoord:null,object:s}}class Vn extends He{constructor(){super(),this.isGroup=!0,this.type="Group"}}class Yn extends Re{constructor(t,e,n,i,r,a,o,l,c){super(t,e,n,i,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class th extends Re{constructor(t,e,n,i,r,a,o,l,c,h=Ui){if(h!==Ui&&h!==Gi)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===Ui&&(n=ci),n===void 0&&h===Gi&&(n=ki),super(null,i,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=o!==void 0?o:ne,this.minFilter=l!==void 0?l:ne,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}}class cs extends Ve{constructor(t=1,e=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:i},e=Math.max(3,e);const r=[],a=[],o=[],l=[],c=new z,h=new Zt;a.push(0,0,0),o.push(0,0,1),l.push(.5,.5);for(let u=0,f=3;u<=e;u++,f+=3){const p=n+u/e*i;c.x=t*Math.cos(p),c.y=t*Math.sin(p),a.push(c.x,c.y,c.z),o.push(0,0,1),h.x=(a[f]/t+1)/2,h.y=(a[f+1]/t+1)/2,l.push(h.x,h.y)}for(let u=1;u<=e;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new ye(a,3)),this.setAttribute("normal",new ye(o,3)),this.setAttribute("uv",new ye(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new cs(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class ze extends Ve{constructor(t=1,e=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:i};const r=t/2,a=e/2,o=Math.floor(n),l=Math.floor(i),c=o+1,h=l+1,u=t/o,f=e/l,p=[],g=[],_=[],m=[];for(let d=0;d<h;d++){const E=d*f-a;for(let S=0;S<c;S++){const b=S*u-r;g.push(b,-E,0),_.push(0,0,1),m.push(S/o),m.push(1-d/l)}}for(let d=0;d<l;d++)for(let E=0;E<o;E++){const S=E+c*d,b=E+c*(d+1),I=E+1+c*(d+1),C=E+1+c*d;p.push(S,b,C),p.push(b,I,C)}this.setIndex(p),this.setAttribute("position",new ye(g,3)),this.setAttribute("normal",new ye(_,3)),this.setAttribute("uv",new ye(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new ze(t.width,t.height,t.widthSegments,t.heightSegments)}}class La extends Ve{constructor(t=.5,e=1,n=32,i=1,r=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:i,thetaStart:r,thetaLength:a},n=Math.max(3,n),i=Math.max(1,i);const o=[],l=[],c=[],h=[];let u=t;const f=(e-t)/i,p=new z,g=new Zt;for(let _=0;_<=i;_++){for(let m=0;m<=n;m++){const d=r+m/n*a;p.x=u*Math.cos(d),p.y=u*Math.sin(d),l.push(p.x,p.y,p.z),c.push(0,0,1),g.x=(p.x/e+1)/2,g.y=(p.y/e+1)/2,h.push(g.x,g.y)}u+=f}for(let _=0;_<i;_++){const m=_*(n+1);for(let d=0;d<n;d++){const E=d+m,S=E,b=E+n+1,I=E+n+2,C=E+1;o.push(S,b,C),o.push(b,I,C)}}this.setIndex(o),this.setAttribute("position",new ye(l,3)),this.setAttribute("normal",new ye(c,3)),this.setAttribute("uv",new ye(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new La(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class hf extends vs{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Mu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class uf extends vs{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const Pl={enabled:!1,files:{},add:function(s,t){this.enabled!==!1&&(this.files[s]=t)},get:function(s){if(this.enabled!==!1)return this.files[s]},remove:function(s){delete this.files[s]},clear:function(){this.files={}}};class ff{constructor(t,e,n){const i=this;let r=!1,a=0,o=0,l;const c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.itemStart=function(h){o++,r===!1&&i.onStart!==void 0&&i.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,i.onProgress!==void 0&&i.onProgress(h,a,o),a===o&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){const u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=c.length;u<f;u+=2){const p=c[u],g=c[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return g}return null}}}const df=new ff;class Ia{constructor(t){this.manager=t!==void 0?t:df,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){const n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}}Ia.DEFAULT_MATERIAL_NAME="__DEFAULT";class pf extends Ia{constructor(t){super(t)}load(t,e,n,i){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const r=this,a=Pl.get(t);if(a!==void 0)return r.manager.itemStart(t),setTimeout(function(){e&&e(a),r.manager.itemEnd(t)},0),a;const o=ds("img");function l(){h(),Pl.add(t,this),e&&e(this),r.manager.itemEnd(t)}function c(u){h(),i&&i(u),r.manager.itemError(t),r.manager.itemEnd(t)}function h(){o.removeEventListener("load",l,!1),o.removeEventListener("error",c,!1)}return o.addEventListener("load",l,!1),o.addEventListener("error",c,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(o.crossOrigin=this.crossOrigin),r.manager.itemStart(t),o.src=t,o}}class Da extends Ia{constructor(t){super(t)}load(t,e,n,i){const r=new Re,a=new pf(this.manager);return a.setCrossOrigin(this.crossOrigin),a.setPath(this.path),a.load(t,function(o){r.image=o,r.needsUpdate=!0,e!==void 0&&e(r)},n,i),r}}class mf extends Kc{constructor(t=-1,e=1,n=1,i=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=i,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,i,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let r=n-t,a=n+t,o=i+e,l=i-e;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}class gf extends Ve{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){const t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}}class _f extends en{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}const Ll=new re;class vf{constructor(t,e,n=0,i=1/0){this.ray=new Aa(t,e),this.near=n,this.far=i,this.camera=null,this.layers=new Ca,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(e.near+e.far)/(e.near-e.far)).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):console.error("THREE.Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return Ll.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Ll),this}intersectObject(t,e=!0,n=[]){return ha(t,this,n,e),n.sort(Il),n}intersectObjects(t,e=!0,n=[]){for(let i=0,r=t.length;i<r;i++)ha(t[i],this,n,e);return n.sort(Il),n}}function Il(s,t){return s.distance-t.distance}function ha(s,t,e,n){let i=!0;if(s.layers.test(t.layers)&&s.raycast(t,e)===!1&&(i=!1),i===!0&&n===!0){const r=s.children;for(let a=0,o=r.length;a<o;a++)ha(r[a],t,e,!0)}}function Dl(s,t,e,n){const i=xf(n);switch(e){case Fc:return s*t;case Oc:return s*t;case zc:return s*t*2;case Ea:return s*t/i.components*i.byteLength;case ba:return s*t/i.components*i.byteLength;case Bc:return s*t*2/i.components*i.byteLength;case Ta:return s*t*2/i.components*i.byteLength;case Nc:return s*t*3/i.components*i.byteLength;case Ze:return s*t*4/i.components*i.byteLength;case wa:return s*t*4/i.components*i.byteLength;case tr:case er:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case nr:case ir:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case zo:case ko:return Math.max(s,16)*Math.max(t,8)/4;case Oo:case Bo:return Math.max(s,8)*Math.max(t,8)/2;case Go:case Ho:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case Vo:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Wo:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Xo:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case qo:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case Yo:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case $o:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case Ko:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case Zo:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case jo:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case Jo:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case Qo:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case ta:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case ea:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case na:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case ia:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case sr:case sa:case ra:return Math.ceil(s/4)*Math.ceil(t/4)*16;case kc:case oa:return Math.ceil(s/4)*Math.ceil(t/4)*8;case aa:case la:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function xf(s){switch(s){case Rn:case Ic:return{byteLength:1,components:1};case fs:case Dc:case ms:return{byteLength:2,components:1};case ya:case Sa:return{byteLength:2,components:4};case ci:case Ma:case mn:return{byteLength:4,components:1};case Uc:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:xa}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=xa);/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function eh(){let s=null,t=!1,e=null,n=null;function i(r,a){e(r,a),n=s.requestAnimationFrame(i)}return{start:function(){t!==!0&&e!==null&&(n=s.requestAnimationFrame(i),t=!0)},stop:function(){s.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function Mf(s){const t=new WeakMap;function e(o,l){const c=o.array,h=o.usage,u=c.byteLength,f=s.createBuffer();s.bindBuffer(l,f),s.bufferData(l,c,h),o.onUploadCallback();let p;if(c instanceof Float32Array)p=s.FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?p=s.HALF_FLOAT:p=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)p=s.SHORT;else if(c instanceof Uint32Array)p=s.UNSIGNED_INT;else if(c instanceof Int32Array)p=s.INT;else if(c instanceof Int8Array)p=s.BYTE;else if(c instanceof Uint8Array)p=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)p=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:f,type:p,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:u}}function n(o,l,c){const h=l.array,u=l.updateRanges;if(s.bindBuffer(c,o),u.length===0)s.bufferSubData(c,0,h);else{u.sort((p,g)=>p.start-g.start);let f=0;for(let p=1;p<u.length;p++){const g=u[f],_=u[p];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++f,u[f]=_)}u.length=f+1;for(let p=0,g=u.length;p<g;p++){const _=u[p];s.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const l=t.get(o);l&&(s.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:i,remove:r,update:a}}var yf=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Sf=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Ef=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,bf=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Tf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,wf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Af=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Cf=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Rf=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Pf=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Lf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,If=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Df=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Uf=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Ff=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Nf=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Of=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,zf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Bf=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,kf=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Gf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Hf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Vf=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Wf=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Xf=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,qf=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Yf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,$f=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Kf=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Zf=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,jf="gl_FragColor = linearToOutputTexel( gl_FragColor );",Jf=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Qf=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,td=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,ed=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,nd=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,id=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,sd=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,rd=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,od=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,ad=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ld=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,cd=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,hd=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ud=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,fd=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,dd=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,pd=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,md=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,gd=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,_d=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,vd=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,xd=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Md=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,yd=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Sd=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ed=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,bd=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Td=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,wd=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Ad=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Cd=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Rd=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Pd=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Ld=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Id=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Dd=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Ud=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Fd=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Nd=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Od=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,zd=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Bd=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,kd=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Gd=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Hd=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Vd=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Wd=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Xd=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,qd=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Yd=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,$d=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Kd=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Zd=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,jd=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Jd=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Qd=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,tp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ep=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,np=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,ip=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,sp=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,rp=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,op=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,ap=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,lp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,cp=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,hp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,up=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,fp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,dp=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,pp=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,mp=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,gp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,_p=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,vp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,xp=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Mp=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,yp=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Sp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ep=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,bp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Tp=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,wp=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Ap=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Cp=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Rp=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Pp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Lp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ip=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Dp=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Up=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Fp=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Np=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Op=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,zp=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Bp=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,kp=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Gp=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Hp=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Vp=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Wp=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Xp=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,qp=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Yp=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,$p=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Kp=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Zp=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,jp=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Jp=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Qp=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,kt={alphahash_fragment:yf,alphahash_pars_fragment:Sf,alphamap_fragment:Ef,alphamap_pars_fragment:bf,alphatest_fragment:Tf,alphatest_pars_fragment:wf,aomap_fragment:Af,aomap_pars_fragment:Cf,batching_pars_vertex:Rf,batching_vertex:Pf,begin_vertex:Lf,beginnormal_vertex:If,bsdfs:Df,iridescence_fragment:Uf,bumpmap_pars_fragment:Ff,clipping_planes_fragment:Nf,clipping_planes_pars_fragment:Of,clipping_planes_pars_vertex:zf,clipping_planes_vertex:Bf,color_fragment:kf,color_pars_fragment:Gf,color_pars_vertex:Hf,color_vertex:Vf,common:Wf,cube_uv_reflection_fragment:Xf,defaultnormal_vertex:qf,displacementmap_pars_vertex:Yf,displacementmap_vertex:$f,emissivemap_fragment:Kf,emissivemap_pars_fragment:Zf,colorspace_fragment:jf,colorspace_pars_fragment:Jf,envmap_fragment:Qf,envmap_common_pars_fragment:td,envmap_pars_fragment:ed,envmap_pars_vertex:nd,envmap_physical_pars_fragment:dd,envmap_vertex:id,fog_vertex:sd,fog_pars_vertex:rd,fog_fragment:od,fog_pars_fragment:ad,gradientmap_pars_fragment:ld,lightmap_pars_fragment:cd,lights_lambert_fragment:hd,lights_lambert_pars_fragment:ud,lights_pars_begin:fd,lights_toon_fragment:pd,lights_toon_pars_fragment:md,lights_phong_fragment:gd,lights_phong_pars_fragment:_d,lights_physical_fragment:vd,lights_physical_pars_fragment:xd,lights_fragment_begin:Md,lights_fragment_maps:yd,lights_fragment_end:Sd,logdepthbuf_fragment:Ed,logdepthbuf_pars_fragment:bd,logdepthbuf_pars_vertex:Td,logdepthbuf_vertex:wd,map_fragment:Ad,map_pars_fragment:Cd,map_particle_fragment:Rd,map_particle_pars_fragment:Pd,metalnessmap_fragment:Ld,metalnessmap_pars_fragment:Id,morphinstance_vertex:Dd,morphcolor_vertex:Ud,morphnormal_vertex:Fd,morphtarget_pars_vertex:Nd,morphtarget_vertex:Od,normal_fragment_begin:zd,normal_fragment_maps:Bd,normal_pars_fragment:kd,normal_pars_vertex:Gd,normal_vertex:Hd,normalmap_pars_fragment:Vd,clearcoat_normal_fragment_begin:Wd,clearcoat_normal_fragment_maps:Xd,clearcoat_pars_fragment:qd,iridescence_pars_fragment:Yd,opaque_fragment:$d,packing:Kd,premultiplied_alpha_fragment:Zd,project_vertex:jd,dithering_fragment:Jd,dithering_pars_fragment:Qd,roughnessmap_fragment:tp,roughnessmap_pars_fragment:ep,shadowmap_pars_fragment:np,shadowmap_pars_vertex:ip,shadowmap_vertex:sp,shadowmask_pars_fragment:rp,skinbase_vertex:op,skinning_pars_vertex:ap,skinning_vertex:lp,skinnormal_vertex:cp,specularmap_fragment:hp,specularmap_pars_fragment:up,tonemapping_fragment:fp,tonemapping_pars_fragment:dp,transmission_fragment:pp,transmission_pars_fragment:mp,uv_pars_fragment:gp,uv_pars_vertex:_p,uv_vertex:vp,worldpos_vertex:xp,background_vert:Mp,background_frag:yp,backgroundCube_vert:Sp,backgroundCube_frag:Ep,cube_vert:bp,cube_frag:Tp,depth_vert:wp,depth_frag:Ap,distanceRGBA_vert:Cp,distanceRGBA_frag:Rp,equirect_vert:Pp,equirect_frag:Lp,linedashed_vert:Ip,linedashed_frag:Dp,meshbasic_vert:Up,meshbasic_frag:Fp,meshlambert_vert:Np,meshlambert_frag:Op,meshmatcap_vert:zp,meshmatcap_frag:Bp,meshnormal_vert:kp,meshnormal_frag:Gp,meshphong_vert:Hp,meshphong_frag:Vp,meshphysical_vert:Wp,meshphysical_frag:Xp,meshtoon_vert:qp,meshtoon_frag:Yp,points_vert:$p,points_frag:Kp,shadow_vert:Zp,shadow_frag:jp,sprite_vert:Jp,sprite_frag:Qp},ht={common:{diffuse:{value:new Lt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new zt},alphaMap:{value:null},alphaMapTransform:{value:new zt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new zt}},envmap:{envMap:{value:null},envMapRotation:{value:new zt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new zt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new zt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new zt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new zt},normalScale:{value:new Zt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new zt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new zt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new zt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new zt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Lt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Lt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new zt},alphaTest:{value:0},uvTransform:{value:new zt}},sprite:{diffuse:{value:new Lt(16777215)},opacity:{value:1},center:{value:new Zt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new zt},alphaMap:{value:null},alphaMapTransform:{value:new zt},alphaTest:{value:0}}},un={basic:{uniforms:Oe([ht.common,ht.specularmap,ht.envmap,ht.aomap,ht.lightmap,ht.fog]),vertexShader:kt.meshbasic_vert,fragmentShader:kt.meshbasic_frag},lambert:{uniforms:Oe([ht.common,ht.specularmap,ht.envmap,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.fog,ht.lights,{emissive:{value:new Lt(0)}}]),vertexShader:kt.meshlambert_vert,fragmentShader:kt.meshlambert_frag},phong:{uniforms:Oe([ht.common,ht.specularmap,ht.envmap,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.fog,ht.lights,{emissive:{value:new Lt(0)},specular:{value:new Lt(1118481)},shininess:{value:30}}]),vertexShader:kt.meshphong_vert,fragmentShader:kt.meshphong_frag},standard:{uniforms:Oe([ht.common,ht.envmap,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.roughnessmap,ht.metalnessmap,ht.fog,ht.lights,{emissive:{value:new Lt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag},toon:{uniforms:Oe([ht.common,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.gradientmap,ht.fog,ht.lights,{emissive:{value:new Lt(0)}}]),vertexShader:kt.meshtoon_vert,fragmentShader:kt.meshtoon_frag},matcap:{uniforms:Oe([ht.common,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.fog,{matcap:{value:null}}]),vertexShader:kt.meshmatcap_vert,fragmentShader:kt.meshmatcap_frag},points:{uniforms:Oe([ht.points,ht.fog]),vertexShader:kt.points_vert,fragmentShader:kt.points_frag},dashed:{uniforms:Oe([ht.common,ht.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:kt.linedashed_vert,fragmentShader:kt.linedashed_frag},depth:{uniforms:Oe([ht.common,ht.displacementmap]),vertexShader:kt.depth_vert,fragmentShader:kt.depth_frag},normal:{uniforms:Oe([ht.common,ht.bumpmap,ht.normalmap,ht.displacementmap,{opacity:{value:1}}]),vertexShader:kt.meshnormal_vert,fragmentShader:kt.meshnormal_frag},sprite:{uniforms:Oe([ht.sprite,ht.fog]),vertexShader:kt.sprite_vert,fragmentShader:kt.sprite_frag},background:{uniforms:{uvTransform:{value:new zt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:kt.background_vert,fragmentShader:kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new zt}},vertexShader:kt.backgroundCube_vert,fragmentShader:kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:kt.cube_vert,fragmentShader:kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:kt.equirect_vert,fragmentShader:kt.equirect_frag},distanceRGBA:{uniforms:Oe([ht.common,ht.displacementmap,{referencePosition:{value:new z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:kt.distanceRGBA_vert,fragmentShader:kt.distanceRGBA_frag},shadow:{uniforms:Oe([ht.lights,ht.fog,{color:{value:new Lt(0)},opacity:{value:1}}]),vertexShader:kt.shadow_vert,fragmentShader:kt.shadow_frag}};un.physical={uniforms:Oe([un.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new zt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new zt},clearcoatNormalScale:{value:new Zt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new zt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new zt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new zt},sheen:{value:0},sheenColor:{value:new Lt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new zt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new zt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new zt},transmissionSamplerSize:{value:new Zt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new zt},attenuationDistance:{value:0},attenuationColor:{value:new Lt(0)},specularColor:{value:new Lt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new zt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new zt},anisotropyVector:{value:new Zt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new zt}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag};const Ws={r:0,b:0,g:0},ei=new Pn,tm=new re;function em(s,t,e,n,i,r,a){const o=new Lt(0);let l=r===!0?0:1,c,h,u=null,f=0,p=null;function g(S){let b=S.isScene===!0?S.background:null;return b&&b.isTexture&&(b=(S.backgroundBlurriness>0?e:t).get(b)),b}function _(S){let b=!1;const I=g(S);I===null?d(o,l):I&&I.isColor&&(d(I,1),b=!0);const C=s.xr.getEnvironmentBlendMode();C==="additive"?n.buffers.color.setClear(0,0,0,1,a):C==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,a),(s.autoClear||b)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function m(S,b){const I=g(b);I&&(I.isCubeTexture||I.mapping===mr)?(h===void 0&&(h=new Pt(new wn(1,1,1),new gn({name:"BackgroundCubeMaterial",uniforms:Vi(un.backgroundCube.uniforms),vertexShader:un.backgroundCube.vertexShader,fragmentShader:un.backgroundCube.fragmentShader,side:Ge,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(C,L,N){this.matrixWorld.copyPosition(N.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(h)),ei.copy(b.backgroundRotation),ei.x*=-1,ei.y*=-1,ei.z*=-1,I.isCubeTexture&&I.isRenderTargetTexture===!1&&(ei.y*=-1,ei.z*=-1),h.material.uniforms.envMap.value=I,h.material.uniforms.flipEnvMap.value=I.isCubeTexture&&I.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(tm.makeRotationFromEuler(ei)),h.material.toneMapped=Kt.getTransfer(I.colorSpace)!==ie,(u!==I||f!==I.version||p!==s.toneMapping)&&(h.material.needsUpdate=!0,u=I,f=I.version,p=s.toneMapping),h.layers.enableAll(),S.unshift(h,h.geometry,h.material,0,0,null)):I&&I.isTexture&&(c===void 0&&(c=new Pt(new ze(2,2),new gn({name:"BackgroundMaterial",uniforms:Vi(un.background.uniforms),vertexShader:un.background.vertexShader,fragmentShader:un.background.fragmentShader,side:Cn,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(c)),c.material.uniforms.t2D.value=I,c.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,c.material.toneMapped=Kt.getTransfer(I.colorSpace)!==ie,I.matrixAutoUpdate===!0&&I.updateMatrix(),c.material.uniforms.uvTransform.value.copy(I.matrix),(u!==I||f!==I.version||p!==s.toneMapping)&&(c.material.needsUpdate=!0,u=I,f=I.version,p=s.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null))}function d(S,b){S.getRGB(Ws,$c(s)),n.buffers.color.setClear(Ws.r,Ws.g,Ws.b,b,a)}function E(){h!==void 0&&(h.geometry.dispose(),h.material.dispose()),c!==void 0&&(c.geometry.dispose(),c.material.dispose())}return{getClearColor:function(){return o},setClearColor:function(S,b=1){o.set(S),l=b,d(o,l)},getClearAlpha:function(){return l},setClearAlpha:function(S){l=S,d(o,l)},render:_,addToRenderList:m,dispose:E}}function nm(s,t){const e=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=f(null);let r=i,a=!1;function o(x,R,X,G,q){let J=!1;const Y=u(G,X,R);r!==Y&&(r=Y,c(r.object)),J=p(x,G,X,q),J&&g(x,G,X,q),q!==null&&t.update(q,s.ELEMENT_ARRAY_BUFFER),(J||a)&&(a=!1,b(x,R,X,G),q!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(q).buffer))}function l(){return s.createVertexArray()}function c(x){return s.bindVertexArray(x)}function h(x){return s.deleteVertexArray(x)}function u(x,R,X){const G=X.wireframe===!0;let q=n[x.id];q===void 0&&(q={},n[x.id]=q);let J=q[R.id];J===void 0&&(J={},q[R.id]=J);let Y=J[G];return Y===void 0&&(Y=f(l()),J[G]=Y),Y}function f(x){const R=[],X=[],G=[];for(let q=0;q<e;q++)R[q]=0,X[q]=0,G[q]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:R,enabledAttributes:X,attributeDivisors:G,object:x,attributes:{},index:null}}function p(x,R,X,G){const q=r.attributes,J=R.attributes;let Y=0;const rt=X.getAttributes();for(const W in rt)if(rt[W].location>=0){const A=q[W];let U=J[W];if(U===void 0&&(W==="instanceMatrix"&&x.instanceMatrix&&(U=x.instanceMatrix),W==="instanceColor"&&x.instanceColor&&(U=x.instanceColor)),A===void 0||A.attribute!==U||U&&A.data!==U.data)return!0;Y++}return r.attributesNum!==Y||r.index!==G}function g(x,R,X,G){const q={},J=R.attributes;let Y=0;const rt=X.getAttributes();for(const W in rt)if(rt[W].location>=0){let A=J[W];A===void 0&&(W==="instanceMatrix"&&x.instanceMatrix&&(A=x.instanceMatrix),W==="instanceColor"&&x.instanceColor&&(A=x.instanceColor));const U={};U.attribute=A,A&&A.data&&(U.data=A.data),q[W]=U,Y++}r.attributes=q,r.attributesNum=Y,r.index=G}function _(){const x=r.newAttributes;for(let R=0,X=x.length;R<X;R++)x[R]=0}function m(x){d(x,0)}function d(x,R){const X=r.newAttributes,G=r.enabledAttributes,q=r.attributeDivisors;X[x]=1,G[x]===0&&(s.enableVertexAttribArray(x),G[x]=1),q[x]!==R&&(s.vertexAttribDivisor(x,R),q[x]=R)}function E(){const x=r.newAttributes,R=r.enabledAttributes;for(let X=0,G=R.length;X<G;X++)R[X]!==x[X]&&(s.disableVertexAttribArray(X),R[X]=0)}function S(x,R,X,G,q,J,Y){Y===!0?s.vertexAttribIPointer(x,R,X,q,J):s.vertexAttribPointer(x,R,X,G,q,J)}function b(x,R,X,G){_();const q=G.attributes,J=X.getAttributes(),Y=R.defaultAttributeValues;for(const rt in J){const W=J[rt];if(W.location>=0){let ut=q[rt];if(ut===void 0&&(rt==="instanceMatrix"&&x.instanceMatrix&&(ut=x.instanceMatrix),rt==="instanceColor"&&x.instanceColor&&(ut=x.instanceColor)),ut!==void 0){const A=ut.normalized,U=ut.itemSize,lt=t.get(ut);if(lt===void 0)continue;const ct=lt.buffer,k=lt.type,j=lt.bytesPerElement,st=k===s.INT||k===s.UNSIGNED_INT||ut.gpuType===Ma;if(ut.isInterleavedBufferAttribute){const K=ut.data,nt=K.stride,it=ut.offset;if(K.isInstancedInterleavedBuffer){for(let vt=0;vt<W.locationSize;vt++)d(W.location+vt,K.meshPerAttribute);x.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=K.meshPerAttribute*K.count)}else for(let vt=0;vt<W.locationSize;vt++)m(W.location+vt);s.bindBuffer(s.ARRAY_BUFFER,ct);for(let vt=0;vt<W.locationSize;vt++)S(W.location+vt,U/W.locationSize,k,A,nt*j,(it+U/W.locationSize*vt)*j,st)}else{if(ut.isInstancedBufferAttribute){for(let K=0;K<W.locationSize;K++)d(W.location+K,ut.meshPerAttribute);x.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=ut.meshPerAttribute*ut.count)}else for(let K=0;K<W.locationSize;K++)m(W.location+K);s.bindBuffer(s.ARRAY_BUFFER,ct);for(let K=0;K<W.locationSize;K++)S(W.location+K,U/W.locationSize,k,A,U*j,U/W.locationSize*K*j,st)}}else if(Y!==void 0){const A=Y[rt];if(A!==void 0)switch(A.length){case 2:s.vertexAttrib2fv(W.location,A);break;case 3:s.vertexAttrib3fv(W.location,A);break;case 4:s.vertexAttrib4fv(W.location,A);break;default:s.vertexAttrib1fv(W.location,A)}}}}E()}function I(){N();for(const x in n){const R=n[x];for(const X in R){const G=R[X];for(const q in G)h(G[q].object),delete G[q];delete R[X]}delete n[x]}}function C(x){if(n[x.id]===void 0)return;const R=n[x.id];for(const X in R){const G=R[X];for(const q in G)h(G[q].object),delete G[q];delete R[X]}delete n[x.id]}function L(x){for(const R in n){const X=n[R];if(X[x.id]===void 0)continue;const G=X[x.id];for(const q in G)h(G[q].object),delete G[q];delete X[x.id]}}function N(){y(),a=!0,r!==i&&(r=i,c(r.object))}function y(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:o,reset:N,resetDefaultState:y,dispose:I,releaseStatesOfGeometry:C,releaseStatesOfProgram:L,initAttributes:_,enableAttribute:m,disableUnusedAttributes:E}}function im(s,t,e){let n;function i(c){n=c}function r(c,h){s.drawArrays(n,c,h),e.update(h,n,1)}function a(c,h,u){u!==0&&(s.drawArraysInstanced(n,c,h,u),e.update(h,n,u))}function o(c,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,u);let p=0;for(let g=0;g<u;g++)p+=h[g];e.update(p,n,1)}function l(c,h,u,f){if(u===0)return;const p=t.get("WEBGL_multi_draw");if(p===null)for(let g=0;g<c.length;g++)a(c[g],h[g],f[g]);else{p.multiDrawArraysInstancedWEBGL(n,c,0,h,0,f,0,u);let g=0;for(let _=0;_<u;_++)g+=h[_]*f[_];e.update(g,n,1)}}this.setMode=i,this.render=r,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=l}function sm(s,t,e,n){let i;function r(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){const L=t.get("EXT_texture_filter_anisotropic");i=s.getParameter(L.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function a(L){return!(L!==Ze&&n.convert(L)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(L){const N=L===ms&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(L!==Rn&&n.convert(L)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE)&&L!==mn&&!N)}function l(L){if(L==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";L="mediump"}return L==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp";const h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const u=e.logarithmicDepthBuffer===!0,f=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),p=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),g=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=s.getParameter(s.MAX_TEXTURE_SIZE),m=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),d=s.getParameter(s.MAX_VERTEX_ATTRIBS),E=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),S=s.getParameter(s.MAX_VARYING_VECTORS),b=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),I=g>0,C=s.getParameter(s.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:u,reverseDepthBuffer:f,maxTextures:p,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:m,maxAttributes:d,maxVertexUniforms:E,maxVaryings:S,maxFragmentUniforms:b,vertexTextures:I,maxSamples:C}}function rm(s){const t=this;let e=null,n=0,i=!1,r=!1;const a=new Bn,o=new zt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){const p=u.length!==0||f||n!==0||i;return i=f,n=u.length,p},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,p){const g=u.clippingPlanes,_=u.clipIntersection,m=u.clipShadows,d=s.get(u);if(!i||g===null||g.length===0||r&&!m)r?h(null):c();else{const E=r?0:n,S=E*4;let b=d.clippingState||null;l.value=b,b=h(g,f,S,p);for(let I=0;I!==S;++I)b[I]=e[I];d.clippingState=b,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=E}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,p,g){const _=u!==null?u.length:0;let m=null;if(_!==0){if(m=l.value,g!==!0||m===null){const d=p+_*4,E=f.matrixWorldInverse;o.getNormalMatrix(E),(m===null||m.length<d)&&(m=new Float32Array(d));for(let S=0,b=p;S!==_;++S,b+=4)a.copy(u[S]).applyMatrix4(E,o),a.normal.toArray(m,b),m[b+3]=a.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,m}}function om(s){let t=new WeakMap;function e(a,o){return o===Fo?a.mapping=zi:o===No&&(a.mapping=Bi),a}function n(a){if(a&&a.isTexture){const o=a.mapping;if(o===Fo||o===No)if(t.has(a)){const l=t.get(a).texture;return e(l,a.mapping)}else{const l=a.image;if(l&&l.height>0){const c=new sf(l.height);return c.fromEquirectangularTexture(s,a),t.set(a,c),a.addEventListener("dispose",i),e(c.texture,a.mapping)}else return null}}return a}function i(a){const o=a.target;o.removeEventListener("dispose",i);const l=t.get(o);l!==void 0&&(t.delete(o),l.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}const Li=4,Ul=[.125,.215,.35,.446,.526,.582],ri=20,eo=new mf,Fl=new Lt;let no=null,io=0,so=0,ro=!1;const ii=(1+Math.sqrt(5))/2,Ai=1/ii,Nl=[new z(-ii,Ai,0),new z(ii,Ai,0),new z(-Ai,0,ii),new z(Ai,0,ii),new z(0,ii,-Ai),new z(0,ii,Ai),new z(-1,1,-1),new z(1,1,-1),new z(-1,1,1),new z(1,1,1)];class Ol{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,i=100){no=this._renderer.getRenderTarget(),io=this._renderer.getActiveCubeFace(),so=this._renderer.getActiveMipmapLevel(),ro=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,n,i,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=kl(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Bl(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(no,io,so),this._renderer.xr.enabled=ro,t.scissorTest=!1,Xs(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===zi||t.mapping===Bi?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),no=this._renderer.getRenderTarget(),io=this._renderer.getActiveCubeFace(),so=this._renderer.getActiveMipmapLevel(),ro=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:Fe,minFilter:Fe,generateMipmaps:!1,type:ms,format:Ze,colorSpace:Hi,depthBuffer:!1},i=zl(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=zl(t,e,n);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=am(r)),this._blurMaterial=lm(r,t,e)}return i}_compileMaterial(t){const e=new Pt(this._lodPlanes[0],t);this._renderer.compile(e,eo)}_sceneToCubeUV(t,e,n,i){const o=new en(90,1,e,n),l=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,u=h.autoClear,f=h.toneMapping;h.getClearColor(Fl),h.toneMapping=qn,h.autoClear=!1;const p=new Yt({name:"PMREM.Background",side:Ge,depthWrite:!1,depthTest:!1}),g=new Pt(new wn,p);let _=!1;const m=t.background;m?m.isColor&&(p.color.copy(m),t.background=null,_=!0):(p.color.copy(Fl),_=!0);for(let d=0;d<6;d++){const E=d%3;E===0?(o.up.set(0,l[d],0),o.lookAt(c[d],0,0)):E===1?(o.up.set(0,0,l[d]),o.lookAt(0,c[d],0)):(o.up.set(0,l[d],0),o.lookAt(0,0,c[d]));const S=this._cubeSize;Xs(i,E*S,d>2?S:0,S,S),h.setRenderTarget(i),_&&h.render(g,o),h.render(t,o)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=f,h.autoClear=u,t.background=m}_textureToCubeUV(t,e){const n=this._renderer,i=t.mapping===zi||t.mapping===Bi;i?(this._cubemapMaterial===null&&(this._cubemapMaterial=kl()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Bl());const r=i?this._cubemapMaterial:this._equirectMaterial,a=new Pt(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=t;const l=this._cubeSize;Xs(e,0,0,3*l,2*l),n.setRenderTarget(e),n.render(a,eo)}_applyPMREM(t){const e=this._renderer,n=e.autoClear;e.autoClear=!1;const i=this._lodPlanes.length;for(let r=1;r<i;r++){const a=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=Nl[(i-r-1)%Nl.length];this._blur(t,r-1,r,a,o)}e.autoClear=n}_blur(t,e,n,i,r){const a=this._pingPongRenderTarget;this._halfBlur(t,a,e,n,i,"latitudinal",r),this._halfBlur(a,t,n,n,i,"longitudinal",r)}_halfBlur(t,e,n,i,r,a,o){const l=this._renderer,c=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,u=new Pt(this._lodPlanes[i],c),f=c.uniforms,p=this._sizeLods[n]-1,g=isFinite(r)?Math.PI/(2*p):2*Math.PI/(2*ri-1),_=r/g,m=isFinite(r)?1+Math.floor(h*_):ri;m>ri&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${ri}`);const d=[];let E=0;for(let L=0;L<ri;++L){const N=L/_,y=Math.exp(-N*N/2);d.push(y),L===0?E+=y:L<m&&(E+=2*y)}for(let L=0;L<d.length;L++)d[L]=d[L]/E;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=d,f.latitudinal.value=a==="latitudinal",o&&(f.poleAxis.value=o);const{_lodMax:S}=this;f.dTheta.value=g,f.mipInt.value=S-n;const b=this._sizeLods[i],I=3*b*(i>S-Li?i-S+Li:0),C=4*(this._cubeSize-b);Xs(e,I,C,3*b,2*b),l.setRenderTarget(e),l.render(u,eo)}}function am(s){const t=[],e=[],n=[];let i=s;const r=s-Li+1+Ul.length;for(let a=0;a<r;a++){const o=Math.pow(2,i);e.push(o);let l=1/o;a>s-Li?l=Ul[a-s+Li-1]:a===0&&(l=0),n.push(l);const c=1/(o-2),h=-c,u=1+c,f=[h,h,u,h,u,u,h,h,u,u,h,u],p=6,g=6,_=3,m=2,d=1,E=new Float32Array(_*g*p),S=new Float32Array(m*g*p),b=new Float32Array(d*g*p);for(let C=0;C<p;C++){const L=C%3*2/3-1,N=C>2?0:-1,y=[L,N,0,L+2/3,N,0,L+2/3,N+1,0,L,N,0,L+2/3,N+1,0,L,N+1,0];E.set(y,_*g*C),S.set(f,m*g*C);const x=[C,C,C,C,C,C];b.set(x,d*g*C)}const I=new Ve;I.setAttribute("position",new hn(E,_)),I.setAttribute("uv",new hn(S,m)),I.setAttribute("faceIndex",new hn(b,d)),t.push(I),i>Li&&i--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function zl(s,t,e){const n=new hi(s,t,e);return n.texture.mapping=mr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Xs(s,t,e,n,i){s.viewport.set(t,e,n,i),s.scissor.set(t,e,n,i)}function lm(s,t,e){const n=new Float32Array(ri),i=new z(0,1,0);return new gn({name:"SphericalGaussianBlur",defines:{n:ri,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:Ua(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Xn,depthTest:!1,depthWrite:!1})}function Bl(){return new gn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Ua(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Xn,depthTest:!1,depthWrite:!1})}function kl(){return new gn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Ua(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Xn,depthTest:!1,depthWrite:!1})}function Ua(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function cm(s){let t=new WeakMap,e=null;function n(o){if(o&&o.isTexture){const l=o.mapping,c=l===Fo||l===No,h=l===zi||l===Bi;if(c||h){let u=t.get(o);const f=u!==void 0?u.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==f)return e===null&&(e=new Ol(s)),u=c?e.fromEquirectangular(o,u):e.fromCubemap(o,u),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),u.texture;if(u!==void 0)return u.texture;{const p=o.image;return c&&p&&p.height>0||h&&p&&i(p)?(e===null&&(e=new Ol(s)),u=c?e.fromEquirectangular(o):e.fromCubemap(o),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),o.addEventListener("dispose",r),u.texture):null}}}return o}function i(o){let l=0;const c=6;for(let h=0;h<c;h++)o[h]!==void 0&&l++;return l===c}function r(o){const l=o.target;l.removeEventListener("dispose",r);const c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function a(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:a}}function hm(s){const t={};function e(n){if(t[n]!==void 0)return t[n];let i;switch(n){case"WEBGL_depth_texture":i=s.getExtension("WEBGL_depth_texture")||s.getExtension("MOZ_WEBGL_depth_texture")||s.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":i=s.getExtension("EXT_texture_filter_anisotropic")||s.getExtension("MOZ_EXT_texture_filter_anisotropic")||s.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":i=s.getExtension("WEBGL_compressed_texture_s3tc")||s.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":i=s.getExtension("WEBGL_compressed_texture_pvrtc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:i=s.getExtension(n)}return t[n]=i,i}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){const i=e(n);return i===null&&Ri("THREE.WebGLRenderer: "+n+" extension not supported."),i}}}function um(s,t,e,n){const i={},r=new WeakMap;function a(u){const f=u.target;f.index!==null&&t.remove(f.index);for(const g in f.attributes)t.remove(f.attributes[g]);f.removeEventListener("dispose",a),delete i[f.id];const p=r.get(f);p&&(t.remove(p),r.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function o(u,f){return i[f.id]===!0||(f.addEventListener("dispose",a),i[f.id]=!0,e.memory.geometries++),f}function l(u){const f=u.attributes;for(const p in f)t.update(f[p],s.ARRAY_BUFFER)}function c(u){const f=[],p=u.index,g=u.attributes.position;let _=0;if(p!==null){const E=p.array;_=p.version;for(let S=0,b=E.length;S<b;S+=3){const I=E[S+0],C=E[S+1],L=E[S+2];f.push(I,C,C,L,L,I)}}else if(g!==void 0){const E=g.array;_=g.version;for(let S=0,b=E.length/3-1;S<b;S+=3){const I=S+0,C=S+1,L=S+2;f.push(I,C,C,L,L,I)}}else return;const m=new(Hc(f)?Yc:qc)(f,1);m.version=_;const d=r.get(u);d&&t.remove(d),r.set(u,m)}function h(u){const f=r.get(u);if(f){const p=u.index;p!==null&&f.version<p.version&&c(u)}else c(u);return r.get(u)}return{get:o,update:l,getWireframeAttribute:h}}function fm(s,t,e){let n;function i(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function l(f,p){s.drawElements(n,p,r,f*a),e.update(p,n,1)}function c(f,p,g){g!==0&&(s.drawElementsInstanced(n,p,r,f*a,g),e.update(p,n,g))}function h(f,p,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,p,0,r,f,0,g);let m=0;for(let d=0;d<g;d++)m+=p[d];e.update(m,n,1)}function u(f,p,g,_){if(g===0)return;const m=t.get("WEBGL_multi_draw");if(m===null)for(let d=0;d<f.length;d++)c(f[d]/a,p[d],_[d]);else{m.multiDrawElementsInstancedWEBGL(n,p,0,r,f,0,_,0,g);let d=0;for(let E=0;E<g;E++)d+=p[E]*_[E];e.update(d,n,1)}}this.setMode=i,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function dm(s){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case s.TRIANGLES:e.triangles+=o*(r/3);break;case s.LINES:e.lines+=o*(r/2);break;case s.LINE_STRIP:e.lines+=o*(r-1);break;case s.LINE_LOOP:e.lines+=o*r;break;case s.POINTS:e.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function i(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:i,update:n}}function pm(s,t,e){const n=new WeakMap,i=new de;function r(a,o,l){const c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=h!==void 0?h.length:0;let f=n.get(o);if(f===void 0||f.count!==u){let y=function(){L.dispose(),n.delete(o),o.removeEventListener("dispose",y)};f!==void 0&&f.texture.dispose();const p=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,_=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],d=o.morphAttributes.normal||[],E=o.morphAttributes.color||[];let S=0;p===!0&&(S=1),g===!0&&(S=2),_===!0&&(S=3);let b=o.attributes.position.count*S,I=1;b>t.maxTextureSize&&(I=Math.ceil(b/t.maxTextureSize),b=t.maxTextureSize);const C=new Float32Array(b*I*4*u),L=new Wc(C,b,I,u);L.type=mn,L.needsUpdate=!0;const N=S*4;for(let x=0;x<u;x++){const R=m[x],X=d[x],G=E[x],q=b*I*4*x;for(let J=0;J<R.count;J++){const Y=J*N;p===!0&&(i.fromBufferAttribute(R,J),C[q+Y+0]=i.x,C[q+Y+1]=i.y,C[q+Y+2]=i.z,C[q+Y+3]=0),g===!0&&(i.fromBufferAttribute(X,J),C[q+Y+4]=i.x,C[q+Y+5]=i.y,C[q+Y+6]=i.z,C[q+Y+7]=0),_===!0&&(i.fromBufferAttribute(G,J),C[q+Y+8]=i.x,C[q+Y+9]=i.y,C[q+Y+10]=i.z,C[q+Y+11]=G.itemSize===4?i.w:1)}}f={count:u,texture:L,size:new Zt(b,I)},n.set(o,f),o.addEventListener("dispose",y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",a.morphTexture,e);else{let p=0;for(let _=0;_<c.length;_++)p+=c[_];const g=o.morphTargetsRelative?1:1-p;l.getUniforms().setValue(s,"morphTargetBaseInfluence",g),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",f.texture,e),l.getUniforms().setValue(s,"morphTargetsTextureSize",f.size)}return{update:r}}function mm(s,t,e,n){let i=new WeakMap;function r(l){const c=n.render.frame,h=l.geometry,u=t.get(l,h);if(i.get(u)!==c&&(t.update(u),i.set(u,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",o)===!1&&l.addEventListener("dispose",o),i.get(l)!==c&&(e.update(l.instanceMatrix,s.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,s.ARRAY_BUFFER),i.set(l,c))),l.isSkinnedMesh){const f=l.skeleton;i.get(f)!==c&&(f.update(),i.set(f,c))}return u}function a(){i=new WeakMap}function o(l){const c=l.target;c.removeEventListener("dispose",o),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:a}}const nh=new Re,Gl=new th(1,1),ih=new Wc,sh=new Gu,rh=new Zc,Hl=[],Vl=[],Wl=new Float32Array(16),Xl=new Float32Array(9),ql=new Float32Array(4);function qi(s,t,e){const n=s[0];if(n<=0||n>0)return s;const i=t*e;let r=Hl[i];if(r===void 0&&(r=new Float32Array(i),Hl[i]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,s[a].toArray(r,o)}return r}function Se(s,t){if(s.length!==t.length)return!1;for(let e=0,n=s.length;e<n;e++)if(s[e]!==t[e])return!1;return!0}function Ee(s,t){for(let e=0,n=t.length;e<n;e++)s[e]=t[e]}function gr(s,t){let e=Vl[t];e===void 0&&(e=new Int32Array(t),Vl[t]=e);for(let n=0;n!==t;++n)e[n]=s.allocateTextureUnit();return e}function gm(s,t){const e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function _m(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Se(e,t))return;s.uniform2fv(this.addr,t),Ee(e,t)}}function vm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Se(e,t))return;s.uniform3fv(this.addr,t),Ee(e,t)}}function xm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Se(e,t))return;s.uniform4fv(this.addr,t),Ee(e,t)}}function Mm(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Se(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),Ee(e,t)}else{if(Se(e,n))return;ql.set(n),s.uniformMatrix2fv(this.addr,!1,ql),Ee(e,n)}}function ym(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Se(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),Ee(e,t)}else{if(Se(e,n))return;Xl.set(n),s.uniformMatrix3fv(this.addr,!1,Xl),Ee(e,n)}}function Sm(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Se(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),Ee(e,t)}else{if(Se(e,n))return;Wl.set(n),s.uniformMatrix4fv(this.addr,!1,Wl),Ee(e,n)}}function Em(s,t){const e=this.cache;e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function bm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Se(e,t))return;s.uniform2iv(this.addr,t),Ee(e,t)}}function Tm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Se(e,t))return;s.uniform3iv(this.addr,t),Ee(e,t)}}function wm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Se(e,t))return;s.uniform4iv(this.addr,t),Ee(e,t)}}function Am(s,t){const e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function Cm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Se(e,t))return;s.uniform2uiv(this.addr,t),Ee(e,t)}}function Rm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Se(e,t))return;s.uniform3uiv(this.addr,t),Ee(e,t)}}function Pm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Se(e,t))return;s.uniform4uiv(this.addr,t),Ee(e,t)}}function Lm(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?(Gl.compareFunction=Gc,r=Gl):r=nh,e.setTexture2D(t||r,i)}function Im(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture3D(t||sh,i)}function Dm(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTextureCube(t||rh,i)}function Um(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture2DArray(t||ih,i)}function Fm(s){switch(s){case 5126:return gm;case 35664:return _m;case 35665:return vm;case 35666:return xm;case 35674:return Mm;case 35675:return ym;case 35676:return Sm;case 5124:case 35670:return Em;case 35667:case 35671:return bm;case 35668:case 35672:return Tm;case 35669:case 35673:return wm;case 5125:return Am;case 36294:return Cm;case 36295:return Rm;case 36296:return Pm;case 35678:case 36198:case 36298:case 36306:case 35682:return Lm;case 35679:case 36299:case 36307:return Im;case 35680:case 36300:case 36308:case 36293:return Dm;case 36289:case 36303:case 36311:case 36292:return Um}}function Nm(s,t){s.uniform1fv(this.addr,t)}function Om(s,t){const e=qi(t,this.size,2);s.uniform2fv(this.addr,e)}function zm(s,t){const e=qi(t,this.size,3);s.uniform3fv(this.addr,e)}function Bm(s,t){const e=qi(t,this.size,4);s.uniform4fv(this.addr,e)}function km(s,t){const e=qi(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function Gm(s,t){const e=qi(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function Hm(s,t){const e=qi(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function Vm(s,t){s.uniform1iv(this.addr,t)}function Wm(s,t){s.uniform2iv(this.addr,t)}function Xm(s,t){s.uniform3iv(this.addr,t)}function qm(s,t){s.uniform4iv(this.addr,t)}function Ym(s,t){s.uniform1uiv(this.addr,t)}function $m(s,t){s.uniform2uiv(this.addr,t)}function Km(s,t){s.uniform3uiv(this.addr,t)}function Zm(s,t){s.uniform4uiv(this.addr,t)}function jm(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Se(n,r)||(s.uniform1iv(this.addr,r),Ee(n,r));for(let a=0;a!==i;++a)e.setTexture2D(t[a]||nh,r[a])}function Jm(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Se(n,r)||(s.uniform1iv(this.addr,r),Ee(n,r));for(let a=0;a!==i;++a)e.setTexture3D(t[a]||sh,r[a])}function Qm(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Se(n,r)||(s.uniform1iv(this.addr,r),Ee(n,r));for(let a=0;a!==i;++a)e.setTextureCube(t[a]||rh,r[a])}function tg(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Se(n,r)||(s.uniform1iv(this.addr,r),Ee(n,r));for(let a=0;a!==i;++a)e.setTexture2DArray(t[a]||ih,r[a])}function eg(s){switch(s){case 5126:return Nm;case 35664:return Om;case 35665:return zm;case 35666:return Bm;case 35674:return km;case 35675:return Gm;case 35676:return Hm;case 5124:case 35670:return Vm;case 35667:case 35671:return Wm;case 35668:case 35672:return Xm;case 35669:case 35673:return qm;case 5125:return Ym;case 36294:return $m;case 36295:return Km;case 36296:return Zm;case 35678:case 36198:case 36298:case 36306:case 35682:return jm;case 35679:case 36299:case 36307:return Jm;case 35680:case 36300:case 36308:case 36293:return Qm;case 36289:case 36303:case 36311:case 36292:return tg}}class ng{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=Fm(e.type)}}class ig{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=eg(e.type)}}class sg{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){const i=this.seq;for(let r=0,a=i.length;r!==a;++r){const o=i[r];o.setValue(t,e[o.id],n)}}}const oo=/(\w+)(\])?(\[|\.)?/g;function Yl(s,t){s.seq.push(t),s.map[t.id]=t}function rg(s,t,e){const n=s.name,i=n.length;for(oo.lastIndex=0;;){const r=oo.exec(n),a=oo.lastIndex;let o=r[1];const l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===i){Yl(e,c===void 0?new ng(o,s,t):new ig(o,s,t));break}else{let u=e.map[o];u===void 0&&(u=new sg(o),Yl(e,u)),e=u}}}class rr{constructor(t,e){this.seq=[],this.map={};const n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let i=0;i<n;++i){const r=t.getActiveUniform(e,i),a=t.getUniformLocation(e,r.name);rg(r,a,this)}}setValue(t,e,n,i){const r=this.map[e];r!==void 0&&r.setValue(t,n,i)}setOptional(t,e,n){const i=e[n];i!==void 0&&this.setValue(t,n,i)}static upload(t,e,n,i){for(let r=0,a=e.length;r!==a;++r){const o=e[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,i)}}static seqWithValue(t,e){const n=[];for(let i=0,r=t.length;i!==r;++i){const a=t[i];a.id in e&&n.push(a)}return n}}function $l(s,t,e){const n=s.createShader(t);return s.shaderSource(n,e),s.compileShader(n),n}const og=37297;let ag=0;function lg(s,t){const e=s.split(`
`),n=[],i=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=i;a<r;a++){const o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}const Kl=new zt;function cg(s){Kt._getMatrix(Kl,Kt.workingColorSpace,s);const t=`mat3( ${Kl.elements.map(e=>e.toFixed(4))} )`;switch(Kt.getTransfer(s)){case lr:return[t,"LinearTransferOETF"];case ie:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function Zl(s,t,e){const n=s.getShaderParameter(t,s.COMPILE_STATUS),i=s.getShaderInfoLog(t).trim();if(n&&i==="")return"";const r=/ERROR: 0:(\d+)/.exec(i);if(r){const a=parseInt(r[1]);return e.toUpperCase()+`

`+i+`

`+lg(s.getShaderSource(t),a)}else return i}function hg(s,t){const e=cg(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function ug(s,t){let e;switch(t){case fu:e="Linear";break;case du:e="Reinhard";break;case pu:e="Cineon";break;case mu:e="ACESFilmic";break;case _u:e="AgX";break;case vu:e="Neutral";break;case gu:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const qs=new z;function fg(){Kt.getLuminanceCoefficients(qs);const s=qs.x.toFixed(4),t=qs.y.toFixed(4),e=qs.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function dg(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(rs).join(`
`)}function pg(s){const t=[];for(const e in s){const n=s[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function mg(s,t){const e={},n=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const r=s.getActiveAttrib(t,i),a=r.name;let o=1;r.type===s.FLOAT_MAT2&&(o=2),r.type===s.FLOAT_MAT3&&(o=3),r.type===s.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:s.getAttribLocation(t,a),locationSize:o}}return e}function rs(s){return s!==""}function jl(s,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Jl(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const gg=/^[ \t]*#include +<([\w\d./]+)>/gm;function ua(s){return s.replace(gg,vg)}const _g=new Map;function vg(s,t){let e=kt[t];if(e===void 0){const n=_g.get(t);if(n!==void 0)e=kt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return ua(e)}const xg=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Ql(s){return s.replace(xg,Mg)}function Mg(s,t,e,n){let i="";for(let r=parseInt(t);r<parseInt(e);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function tc(s){let t=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?t+=`
#define HIGH_PRECISION`:s.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function yg(s){let t="SHADOWMAP_TYPE_BASIC";return s.shadowMapType===Rc?t="SHADOWMAP_TYPE_PCF":s.shadowMapType===Xh?t="SHADOWMAP_TYPE_PCF_SOFT":s.shadowMapType===En&&(t="SHADOWMAP_TYPE_VSM"),t}function Sg(s){let t="ENVMAP_TYPE_CUBE";if(s.envMap)switch(s.envMapMode){case zi:case Bi:t="ENVMAP_TYPE_CUBE";break;case mr:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Eg(s){let t="ENVMAP_MODE_REFLECTION";if(s.envMap)switch(s.envMapMode){case Bi:t="ENVMAP_MODE_REFRACTION";break}return t}function bg(s){let t="ENVMAP_BLENDING_NONE";if(s.envMap)switch(s.combine){case Pc:t="ENVMAP_BLENDING_MULTIPLY";break;case hu:t="ENVMAP_BLENDING_MIX";break;case uu:t="ENVMAP_BLENDING_ADD";break}return t}function Tg(s){const t=s.envMapCubeUVHeight;if(t===null)return null;const e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function wg(s,t,e,n){const i=s.getContext(),r=e.defines;let a=e.vertexShader,o=e.fragmentShader;const l=yg(e),c=Sg(e),h=Eg(e),u=bg(e),f=Tg(e),p=dg(e),g=pg(r),_=i.createProgram();let m,d,E=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(rs).join(`
`),m.length>0&&(m+=`
`),d=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(rs).join(`
`),d.length>0&&(d+=`
`)):(m=[tc(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(rs).join(`
`),d=[tc(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==qn?"#define TONE_MAPPING":"",e.toneMapping!==qn?kt.tonemapping_pars_fragment:"",e.toneMapping!==qn?ug("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",kt.colorspace_pars_fragment,hg("linearToOutputTexel",e.outputColorSpace),fg(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(rs).join(`
`)),a=ua(a),a=jl(a,e),a=Jl(a,e),o=ua(o),o=jl(o,e),o=Jl(o,e),a=Ql(a),o=Ql(o),e.isRawShaderMaterial!==!0&&(E=`#version 300 es
`,m=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,d=["#define varying in",e.glslVersion===ll?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===ll?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+d);const S=E+m+a,b=E+d+o,I=$l(i,i.VERTEX_SHADER,S),C=$l(i,i.FRAGMENT_SHADER,b);i.attachShader(_,I),i.attachShader(_,C),e.index0AttributeName!==void 0?i.bindAttribLocation(_,0,e.index0AttributeName):e.morphTargets===!0&&i.bindAttribLocation(_,0,"position"),i.linkProgram(_);function L(R){if(s.debug.checkShaderErrors){const X=i.getProgramInfoLog(_).trim(),G=i.getShaderInfoLog(I).trim(),q=i.getShaderInfoLog(C).trim();let J=!0,Y=!0;if(i.getProgramParameter(_,i.LINK_STATUS)===!1)if(J=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,_,I,C);else{const rt=Zl(i,I,"vertex"),W=Zl(i,C,"fragment");console.error("THREE.WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(_,i.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+X+`
`+rt+`
`+W)}else X!==""?console.warn("THREE.WebGLProgram: Program Info Log:",X):(G===""||q==="")&&(Y=!1);Y&&(R.diagnostics={runnable:J,programLog:X,vertexShader:{log:G,prefix:m},fragmentShader:{log:q,prefix:d}})}i.deleteShader(I),i.deleteShader(C),N=new rr(i,_),y=mg(i,_)}let N;this.getUniforms=function(){return N===void 0&&L(this),N};let y;this.getAttributes=function(){return y===void 0&&L(this),y};let x=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return x===!1&&(x=i.getProgramParameter(_,og)),x},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=ag++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=I,this.fragmentShader=C,this}let Ag=0;class Cg{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const e=t.vertexShader,n=t.fragmentShader,i=this._getShaderStage(e),r=this._getShaderStage(n),a=this._getShaderCacheForMaterial(t);return a.has(i)===!1&&(a.add(i),i.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){const e=this.shaderCache;let n=e.get(t);return n===void 0&&(n=new Rg(t),e.set(t,n)),n}}class Rg{constructor(t){this.id=Ag++,this.code=t,this.usedTimes=0}}function Pg(s,t,e,n,i,r,a){const o=new Ca,l=new Cg,c=new Set,h=[],u=i.logarithmicDepthBuffer,f=i.vertexTextures;let p=i.precision;const g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(y){return c.add(y),y===0?"uv":`uv${y}`}function m(y,x,R,X,G){const q=X.fog,J=G.geometry,Y=y.isMeshStandardMaterial?X.environment:null,rt=(y.isMeshStandardMaterial?e:t).get(y.envMap||Y),W=rt&&rt.mapping===mr?rt.image.height:null,ut=g[y.type];y.precision!==null&&(p=i.getMaxPrecision(y.precision),p!==y.precision&&console.warn("THREE.WebGLProgram.getParameters:",y.precision,"not supported, using",p,"instead."));const A=J.morphAttributes.position||J.morphAttributes.normal||J.morphAttributes.color,U=A!==void 0?A.length:0;let lt=0;J.morphAttributes.position!==void 0&&(lt=1),J.morphAttributes.normal!==void 0&&(lt=2),J.morphAttributes.color!==void 0&&(lt=3);let ct,k,j,st;if(ut){const ee=un[ut];ct=ee.vertexShader,k=ee.fragmentShader}else ct=y.vertexShader,k=y.fragmentShader,l.update(y),j=l.getVertexShaderID(y),st=l.getFragmentShaderID(y);const K=s.getRenderTarget(),nt=s.state.buffers.depth.getReversed(),it=G.isInstancedMesh===!0,vt=G.isBatchedMesh===!0,jt=!!y.map,Ht=!!y.matcap,oe=!!rt,P=!!y.aoMap,be=!!y.lightMap,Gt=!!y.bumpMap,Ft=!!y.normalMap,St=!!y.displacementMap,Jt=!!y.emissiveMap,Tt=!!y.metalnessMap,T=!!y.roughnessMap,v=y.anisotropy>0,B=y.clearcoat>0,Q=y.dispersion>0,et=y.iridescence>0,Z=y.sheen>0,bt=y.transmission>0,ft=v&&!!y.anisotropyMap,xt=B&&!!y.clearcoatMap,Xt=B&&!!y.clearcoatNormalMap,at=B&&!!y.clearcoatRoughnessMap,Mt=et&&!!y.iridescenceMap,Rt=et&&!!y.iridescenceThicknessMap,It=Z&&!!y.sheenColorMap,yt=Z&&!!y.sheenRoughnessMap,Wt=!!y.specularMap,Bt=!!y.specularColorMap,ae=!!y.specularIntensityMap,D=bt&&!!y.transmissionMap,dt=bt&&!!y.thicknessMap,$=!!y.gradientMap,tt=!!y.alphaMap,gt=y.alphaTest>0,mt=!!y.alphaHash,Ot=!!y.extensions;let pe=qn;y.toneMapped&&(K===null||K.isXRRenderTarget===!0)&&(pe=s.toneMapping);const Le={shaderID:ut,shaderType:y.type,shaderName:y.name,vertexShader:ct,fragmentShader:k,defines:y.defines,customVertexShaderID:j,customFragmentShaderID:st,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:p,batching:vt,batchingColor:vt&&G._colorsTexture!==null,instancing:it,instancingColor:it&&G.instanceColor!==null,instancingMorph:it&&G.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:K===null?s.outputColorSpace:K.isXRRenderTarget===!0?K.texture.colorSpace:Hi,alphaToCoverage:!!y.alphaToCoverage,map:jt,matcap:Ht,envMap:oe,envMapMode:oe&&rt.mapping,envMapCubeUVHeight:W,aoMap:P,lightMap:be,bumpMap:Gt,normalMap:Ft,displacementMap:f&&St,emissiveMap:Jt,normalMapObjectSpace:Ft&&y.normalMapType===Eu,normalMapTangentSpace:Ft&&y.normalMapType===Su,metalnessMap:Tt,roughnessMap:T,anisotropy:v,anisotropyMap:ft,clearcoat:B,clearcoatMap:xt,clearcoatNormalMap:Xt,clearcoatRoughnessMap:at,dispersion:Q,iridescence:et,iridescenceMap:Mt,iridescenceThicknessMap:Rt,sheen:Z,sheenColorMap:It,sheenRoughnessMap:yt,specularMap:Wt,specularColorMap:Bt,specularIntensityMap:ae,transmission:bt,transmissionMap:D,thicknessMap:dt,gradientMap:$,opaque:y.transparent===!1&&y.blending===li&&y.alphaToCoverage===!1,alphaMap:tt,alphaTest:gt,alphaHash:mt,combine:y.combine,mapUv:jt&&_(y.map.channel),aoMapUv:P&&_(y.aoMap.channel),lightMapUv:be&&_(y.lightMap.channel),bumpMapUv:Gt&&_(y.bumpMap.channel),normalMapUv:Ft&&_(y.normalMap.channel),displacementMapUv:St&&_(y.displacementMap.channel),emissiveMapUv:Jt&&_(y.emissiveMap.channel),metalnessMapUv:Tt&&_(y.metalnessMap.channel),roughnessMapUv:T&&_(y.roughnessMap.channel),anisotropyMapUv:ft&&_(y.anisotropyMap.channel),clearcoatMapUv:xt&&_(y.clearcoatMap.channel),clearcoatNormalMapUv:Xt&&_(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:at&&_(y.clearcoatRoughnessMap.channel),iridescenceMapUv:Mt&&_(y.iridescenceMap.channel),iridescenceThicknessMapUv:Rt&&_(y.iridescenceThicknessMap.channel),sheenColorMapUv:It&&_(y.sheenColorMap.channel),sheenRoughnessMapUv:yt&&_(y.sheenRoughnessMap.channel),specularMapUv:Wt&&_(y.specularMap.channel),specularColorMapUv:Bt&&_(y.specularColorMap.channel),specularIntensityMapUv:ae&&_(y.specularIntensityMap.channel),transmissionMapUv:D&&_(y.transmissionMap.channel),thicknessMapUv:dt&&_(y.thicknessMap.channel),alphaMapUv:tt&&_(y.alphaMap.channel),vertexTangents:!!J.attributes.tangent&&(Ft||v),vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!J.attributes.color&&J.attributes.color.itemSize===4,pointsUvs:G.isPoints===!0&&!!J.attributes.uv&&(jt||tt),fog:!!q,useFog:y.fog===!0,fogExp2:!!q&&q.isFogExp2,flatShading:y.flatShading===!0,sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:u,reverseDepthBuffer:nt,skinning:G.isSkinnedMesh===!0,morphTargets:J.morphAttributes.position!==void 0,morphNormals:J.morphAttributes.normal!==void 0,morphColors:J.morphAttributes.color!==void 0,morphTargetsCount:U,morphTextureStride:lt,numDirLights:x.directional.length,numPointLights:x.point.length,numSpotLights:x.spot.length,numSpotLightMaps:x.spotLightMap.length,numRectAreaLights:x.rectArea.length,numHemiLights:x.hemi.length,numDirLightShadows:x.directionalShadowMap.length,numPointLightShadows:x.pointShadowMap.length,numSpotLightShadows:x.spotShadowMap.length,numSpotLightShadowsWithMaps:x.numSpotLightShadowsWithMaps,numLightProbes:x.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:y.dithering,shadowMapEnabled:s.shadowMap.enabled&&R.length>0,shadowMapType:s.shadowMap.type,toneMapping:pe,decodeVideoTexture:jt&&y.map.isVideoTexture===!0&&Kt.getTransfer(y.map.colorSpace)===ie,decodeVideoTextureEmissive:Jt&&y.emissiveMap.isVideoTexture===!0&&Kt.getTransfer(y.emissiveMap.colorSpace)===ie,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===se,flipSided:y.side===Ge,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:Ot&&y.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ot&&y.extensions.multiDraw===!0||vt)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return Le.vertexUv1s=c.has(1),Le.vertexUv2s=c.has(2),Le.vertexUv3s=c.has(3),c.clear(),Le}function d(y){const x=[];if(y.shaderID?x.push(y.shaderID):(x.push(y.customVertexShaderID),x.push(y.customFragmentShaderID)),y.defines!==void 0)for(const R in y.defines)x.push(R),x.push(y.defines[R]);return y.isRawShaderMaterial===!1&&(E(x,y),S(x,y),x.push(s.outputColorSpace)),x.push(y.customProgramCacheKey),x.join()}function E(y,x){y.push(x.precision),y.push(x.outputColorSpace),y.push(x.envMapMode),y.push(x.envMapCubeUVHeight),y.push(x.mapUv),y.push(x.alphaMapUv),y.push(x.lightMapUv),y.push(x.aoMapUv),y.push(x.bumpMapUv),y.push(x.normalMapUv),y.push(x.displacementMapUv),y.push(x.emissiveMapUv),y.push(x.metalnessMapUv),y.push(x.roughnessMapUv),y.push(x.anisotropyMapUv),y.push(x.clearcoatMapUv),y.push(x.clearcoatNormalMapUv),y.push(x.clearcoatRoughnessMapUv),y.push(x.iridescenceMapUv),y.push(x.iridescenceThicknessMapUv),y.push(x.sheenColorMapUv),y.push(x.sheenRoughnessMapUv),y.push(x.specularMapUv),y.push(x.specularColorMapUv),y.push(x.specularIntensityMapUv),y.push(x.transmissionMapUv),y.push(x.thicknessMapUv),y.push(x.combine),y.push(x.fogExp2),y.push(x.sizeAttenuation),y.push(x.morphTargetsCount),y.push(x.morphAttributeCount),y.push(x.numDirLights),y.push(x.numPointLights),y.push(x.numSpotLights),y.push(x.numSpotLightMaps),y.push(x.numHemiLights),y.push(x.numRectAreaLights),y.push(x.numDirLightShadows),y.push(x.numPointLightShadows),y.push(x.numSpotLightShadows),y.push(x.numSpotLightShadowsWithMaps),y.push(x.numLightProbes),y.push(x.shadowMapType),y.push(x.toneMapping),y.push(x.numClippingPlanes),y.push(x.numClipIntersection),y.push(x.depthPacking)}function S(y,x){o.disableAll(),x.supportsVertexTextures&&o.enable(0),x.instancing&&o.enable(1),x.instancingColor&&o.enable(2),x.instancingMorph&&o.enable(3),x.matcap&&o.enable(4),x.envMap&&o.enable(5),x.normalMapObjectSpace&&o.enable(6),x.normalMapTangentSpace&&o.enable(7),x.clearcoat&&o.enable(8),x.iridescence&&o.enable(9),x.alphaTest&&o.enable(10),x.vertexColors&&o.enable(11),x.vertexAlphas&&o.enable(12),x.vertexUv1s&&o.enable(13),x.vertexUv2s&&o.enable(14),x.vertexUv3s&&o.enable(15),x.vertexTangents&&o.enable(16),x.anisotropy&&o.enable(17),x.alphaHash&&o.enable(18),x.batching&&o.enable(19),x.dispersion&&o.enable(20),x.batchingColor&&o.enable(21),y.push(o.mask),o.disableAll(),x.fog&&o.enable(0),x.useFog&&o.enable(1),x.flatShading&&o.enable(2),x.logarithmicDepthBuffer&&o.enable(3),x.reverseDepthBuffer&&o.enable(4),x.skinning&&o.enable(5),x.morphTargets&&o.enable(6),x.morphNormals&&o.enable(7),x.morphColors&&o.enable(8),x.premultipliedAlpha&&o.enable(9),x.shadowMapEnabled&&o.enable(10),x.doubleSided&&o.enable(11),x.flipSided&&o.enable(12),x.useDepthPacking&&o.enable(13),x.dithering&&o.enable(14),x.transmission&&o.enable(15),x.sheen&&o.enable(16),x.opaque&&o.enable(17),x.pointsUvs&&o.enable(18),x.decodeVideoTexture&&o.enable(19),x.decodeVideoTextureEmissive&&o.enable(20),x.alphaToCoverage&&o.enable(21),y.push(o.mask)}function b(y){const x=g[y.type];let R;if(x){const X=un[x];R=Qu.clone(X.uniforms)}else R=y.uniforms;return R}function I(y,x){let R;for(let X=0,G=h.length;X<G;X++){const q=h[X];if(q.cacheKey===x){R=q,++R.usedTimes;break}}return R===void 0&&(R=new wg(s,x,y,r),h.push(R)),R}function C(y){if(--y.usedTimes===0){const x=h.indexOf(y);h[x]=h[h.length-1],h.pop(),y.destroy()}}function L(y){l.remove(y)}function N(){l.dispose()}return{getParameters:m,getProgramCacheKey:d,getUniforms:b,acquireProgram:I,releaseProgram:C,releaseShaderCache:L,programs:h,dispose:N}}function Lg(){let s=new WeakMap;function t(a){return s.has(a)}function e(a){let o=s.get(a);return o===void 0&&(o={},s.set(a,o)),o}function n(a){s.delete(a)}function i(a,o,l){s.get(a)[o]=l}function r(){s=new WeakMap}return{has:t,get:e,remove:n,update:i,dispose:r}}function Ig(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.z!==t.z?s.z-t.z:s.id-t.id}function ec(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function nc(){const s=[];let t=0;const e=[],n=[],i=[];function r(){t=0,e.length=0,n.length=0,i.length=0}function a(u,f,p,g,_,m){let d=s[t];return d===void 0?(d={id:u.id,object:u,geometry:f,material:p,groupOrder:g,renderOrder:u.renderOrder,z:_,group:m},s[t]=d):(d.id=u.id,d.object=u,d.geometry=f,d.material=p,d.groupOrder=g,d.renderOrder=u.renderOrder,d.z=_,d.group=m),t++,d}function o(u,f,p,g,_,m){const d=a(u,f,p,g,_,m);p.transmission>0?n.push(d):p.transparent===!0?i.push(d):e.push(d)}function l(u,f,p,g,_,m){const d=a(u,f,p,g,_,m);p.transmission>0?n.unshift(d):p.transparent===!0?i.unshift(d):e.unshift(d)}function c(u,f){e.length>1&&e.sort(u||Ig),n.length>1&&n.sort(f||ec),i.length>1&&i.sort(f||ec)}function h(){for(let u=t,f=s.length;u<f;u++){const p=s[u];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:e,transmissive:n,transparent:i,init:r,push:o,unshift:l,finish:h,sort:c}}function Dg(){let s=new WeakMap;function t(n,i){const r=s.get(n);let a;return r===void 0?(a=new nc,s.set(n,[a])):i>=r.length?(a=new nc,r.push(a)):a=r[i],a}function e(){s=new WeakMap}return{get:t,dispose:e}}function Ug(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new z,color:new Lt};break;case"SpotLight":e={position:new z,direction:new z,color:new Lt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new z,color:new Lt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new z,skyColor:new Lt,groundColor:new Lt};break;case"RectAreaLight":e={color:new Lt,position:new z,halfWidth:new z,halfHeight:new z};break}return s[t.id]=e,e}}}function Fg(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Zt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Zt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Zt,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}let Ng=0;function Og(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function zg(s){const t=new Ug,e=Fg(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new z);const i=new z,r=new re,a=new re;function o(c){let h=0,u=0,f=0;for(let y=0;y<9;y++)n.probe[y].set(0,0,0);let p=0,g=0,_=0,m=0,d=0,E=0,S=0,b=0,I=0,C=0,L=0;c.sort(Og);for(let y=0,x=c.length;y<x;y++){const R=c[y],X=R.color,G=R.intensity,q=R.distance,J=R.shadow&&R.shadow.map?R.shadow.map.texture:null;if(R.isAmbientLight)h+=X.r*G,u+=X.g*G,f+=X.b*G;else if(R.isLightProbe){for(let Y=0;Y<9;Y++)n.probe[Y].addScaledVector(R.sh.coefficients[Y],G);L++}else if(R.isDirectionalLight){const Y=t.get(R);if(Y.color.copy(R.color).multiplyScalar(R.intensity),R.castShadow){const rt=R.shadow,W=e.get(R);W.shadowIntensity=rt.intensity,W.shadowBias=rt.bias,W.shadowNormalBias=rt.normalBias,W.shadowRadius=rt.radius,W.shadowMapSize=rt.mapSize,n.directionalShadow[p]=W,n.directionalShadowMap[p]=J,n.directionalShadowMatrix[p]=R.shadow.matrix,E++}n.directional[p]=Y,p++}else if(R.isSpotLight){const Y=t.get(R);Y.position.setFromMatrixPosition(R.matrixWorld),Y.color.copy(X).multiplyScalar(G),Y.distance=q,Y.coneCos=Math.cos(R.angle),Y.penumbraCos=Math.cos(R.angle*(1-R.penumbra)),Y.decay=R.decay,n.spot[_]=Y;const rt=R.shadow;if(R.map&&(n.spotLightMap[I]=R.map,I++,rt.updateMatrices(R),R.castShadow&&C++),n.spotLightMatrix[_]=rt.matrix,R.castShadow){const W=e.get(R);W.shadowIntensity=rt.intensity,W.shadowBias=rt.bias,W.shadowNormalBias=rt.normalBias,W.shadowRadius=rt.radius,W.shadowMapSize=rt.mapSize,n.spotShadow[_]=W,n.spotShadowMap[_]=J,b++}_++}else if(R.isRectAreaLight){const Y=t.get(R);Y.color.copy(X).multiplyScalar(G),Y.halfWidth.set(R.width*.5,0,0),Y.halfHeight.set(0,R.height*.5,0),n.rectArea[m]=Y,m++}else if(R.isPointLight){const Y=t.get(R);if(Y.color.copy(R.color).multiplyScalar(R.intensity),Y.distance=R.distance,Y.decay=R.decay,R.castShadow){const rt=R.shadow,W=e.get(R);W.shadowIntensity=rt.intensity,W.shadowBias=rt.bias,W.shadowNormalBias=rt.normalBias,W.shadowRadius=rt.radius,W.shadowMapSize=rt.mapSize,W.shadowCameraNear=rt.camera.near,W.shadowCameraFar=rt.camera.far,n.pointShadow[g]=W,n.pointShadowMap[g]=J,n.pointShadowMatrix[g]=R.shadow.matrix,S++}n.point[g]=Y,g++}else if(R.isHemisphereLight){const Y=t.get(R);Y.skyColor.copy(R.color).multiplyScalar(G),Y.groundColor.copy(R.groundColor).multiplyScalar(G),n.hemi[d]=Y,d++}}m>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ht.LTC_FLOAT_1,n.rectAreaLTC2=ht.LTC_FLOAT_2):(n.rectAreaLTC1=ht.LTC_HALF_1,n.rectAreaLTC2=ht.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;const N=n.hash;(N.directionalLength!==p||N.pointLength!==g||N.spotLength!==_||N.rectAreaLength!==m||N.hemiLength!==d||N.numDirectionalShadows!==E||N.numPointShadows!==S||N.numSpotShadows!==b||N.numSpotMaps!==I||N.numLightProbes!==L)&&(n.directional.length=p,n.spot.length=_,n.rectArea.length=m,n.point.length=g,n.hemi.length=d,n.directionalShadow.length=E,n.directionalShadowMap.length=E,n.pointShadow.length=S,n.pointShadowMap.length=S,n.spotShadow.length=b,n.spotShadowMap.length=b,n.directionalShadowMatrix.length=E,n.pointShadowMatrix.length=S,n.spotLightMatrix.length=b+I-C,n.spotLightMap.length=I,n.numSpotLightShadowsWithMaps=C,n.numLightProbes=L,N.directionalLength=p,N.pointLength=g,N.spotLength=_,N.rectAreaLength=m,N.hemiLength=d,N.numDirectionalShadows=E,N.numPointShadows=S,N.numSpotShadows=b,N.numSpotMaps=I,N.numLightProbes=L,n.version=Ng++)}function l(c,h){let u=0,f=0,p=0,g=0,_=0;const m=h.matrixWorldInverse;for(let d=0,E=c.length;d<E;d++){const S=c[d];if(S.isDirectionalLight){const b=n.directional[u];b.direction.setFromMatrixPosition(S.matrixWorld),i.setFromMatrixPosition(S.target.matrixWorld),b.direction.sub(i),b.direction.transformDirection(m),u++}else if(S.isSpotLight){const b=n.spot[p];b.position.setFromMatrixPosition(S.matrixWorld),b.position.applyMatrix4(m),b.direction.setFromMatrixPosition(S.matrixWorld),i.setFromMatrixPosition(S.target.matrixWorld),b.direction.sub(i),b.direction.transformDirection(m),p++}else if(S.isRectAreaLight){const b=n.rectArea[g];b.position.setFromMatrixPosition(S.matrixWorld),b.position.applyMatrix4(m),a.identity(),r.copy(S.matrixWorld),r.premultiply(m),a.extractRotation(r),b.halfWidth.set(S.width*.5,0,0),b.halfHeight.set(0,S.height*.5,0),b.halfWidth.applyMatrix4(a),b.halfHeight.applyMatrix4(a),g++}else if(S.isPointLight){const b=n.point[f];b.position.setFromMatrixPosition(S.matrixWorld),b.position.applyMatrix4(m),f++}else if(S.isHemisphereLight){const b=n.hemi[_];b.direction.setFromMatrixPosition(S.matrixWorld),b.direction.transformDirection(m),_++}}}return{setup:o,setupView:l,state:n}}function ic(s){const t=new zg(s),e=[],n=[];function i(h){c.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function a(h){n.push(h)}function o(){t.setup(e)}function l(h){t.setupView(e,h)}const c={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:i,state:c,setupLights:o,setupLightsView:l,pushLight:r,pushShadow:a}}function Bg(s){let t=new WeakMap;function e(i,r=0){const a=t.get(i);let o;return a===void 0?(o=new ic(s),t.set(i,[o])):r>=a.length?(o=new ic(s),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}const kg=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Gg=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function Hg(s,t,e){let n=new Jc;const i=new Zt,r=new Zt,a=new de,o=new hf({depthPacking:yu}),l=new uf,c={},h=e.maxTextureSize,u={[Cn]:Ge,[Ge]:Cn,[se]:se},f=new gn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Zt},radius:{value:4}},vertexShader:kg,fragmentShader:Gg}),p=f.clone();p.defines.HORIZONTAL_PASS=1;const g=new Ve;g.setAttribute("position",new hn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new Pt(g,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Rc;let d=this.type;this.render=function(C,L,N){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||C.length===0)return;const y=s.getRenderTarget(),x=s.getActiveCubeFace(),R=s.getActiveMipmapLevel(),X=s.state;X.setBlending(Xn),X.buffers.color.setClear(1,1,1,1),X.buffers.depth.setTest(!0),X.setScissorTest(!1);const G=d!==En&&this.type===En,q=d===En&&this.type!==En;for(let J=0,Y=C.length;J<Y;J++){const rt=C[J],W=rt.shadow;if(W===void 0){console.warn("THREE.WebGLShadowMap:",rt,"has no shadow.");continue}if(W.autoUpdate===!1&&W.needsUpdate===!1)continue;i.copy(W.mapSize);const ut=W.getFrameExtents();if(i.multiply(ut),r.copy(W.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/ut.x),i.x=r.x*ut.x,W.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/ut.y),i.y=r.y*ut.y,W.mapSize.y=r.y)),W.map===null||G===!0||q===!0){const U=this.type!==En?{minFilter:ne,magFilter:ne}:{};W.map!==null&&W.map.dispose(),W.map=new hi(i.x,i.y,U),W.map.texture.name=rt.name+".shadowMap",W.camera.updateProjectionMatrix()}s.setRenderTarget(W.map),s.clear();const A=W.getViewportCount();for(let U=0;U<A;U++){const lt=W.getViewport(U);a.set(r.x*lt.x,r.y*lt.y,r.x*lt.z,r.y*lt.w),X.viewport(a),W.updateMatrices(rt,U),n=W.getFrustum(),b(L,N,W.camera,rt,this.type)}W.isPointLightShadow!==!0&&this.type===En&&E(W,N),W.needsUpdate=!1}d=this.type,m.needsUpdate=!1,s.setRenderTarget(y,x,R)};function E(C,L){const N=t.update(_);f.defines.VSM_SAMPLES!==C.blurSamples&&(f.defines.VSM_SAMPLES=C.blurSamples,p.defines.VSM_SAMPLES=C.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),C.mapPass===null&&(C.mapPass=new hi(i.x,i.y)),f.uniforms.shadow_pass.value=C.map.texture,f.uniforms.resolution.value=C.mapSize,f.uniforms.radius.value=C.radius,s.setRenderTarget(C.mapPass),s.clear(),s.renderBufferDirect(L,null,N,f,_,null),p.uniforms.shadow_pass.value=C.mapPass.texture,p.uniforms.resolution.value=C.mapSize,p.uniforms.radius.value=C.radius,s.setRenderTarget(C.map),s.clear(),s.renderBufferDirect(L,null,N,p,_,null)}function S(C,L,N,y){let x=null;const R=N.isPointLight===!0?C.customDistanceMaterial:C.customDepthMaterial;if(R!==void 0)x=R;else if(x=N.isPointLight===!0?l:o,s.localClippingEnabled&&L.clipShadows===!0&&Array.isArray(L.clippingPlanes)&&L.clippingPlanes.length!==0||L.displacementMap&&L.displacementScale!==0||L.alphaMap&&L.alphaTest>0||L.map&&L.alphaTest>0){const X=x.uuid,G=L.uuid;let q=c[X];q===void 0&&(q={},c[X]=q);let J=q[G];J===void 0&&(J=x.clone(),q[G]=J,L.addEventListener("dispose",I)),x=J}if(x.visible=L.visible,x.wireframe=L.wireframe,y===En?x.side=L.shadowSide!==null?L.shadowSide:L.side:x.side=L.shadowSide!==null?L.shadowSide:u[L.side],x.alphaMap=L.alphaMap,x.alphaTest=L.alphaTest,x.map=L.map,x.clipShadows=L.clipShadows,x.clippingPlanes=L.clippingPlanes,x.clipIntersection=L.clipIntersection,x.displacementMap=L.displacementMap,x.displacementScale=L.displacementScale,x.displacementBias=L.displacementBias,x.wireframeLinewidth=L.wireframeLinewidth,x.linewidth=L.linewidth,N.isPointLight===!0&&x.isMeshDistanceMaterial===!0){const X=s.properties.get(x);X.light=N}return x}function b(C,L,N,y,x){if(C.visible===!1)return;if(C.layers.test(L.layers)&&(C.isMesh||C.isLine||C.isPoints)&&(C.castShadow||C.receiveShadow&&x===En)&&(!C.frustumCulled||n.intersectsObject(C))){C.modelViewMatrix.multiplyMatrices(N.matrixWorldInverse,C.matrixWorld);const G=t.update(C),q=C.material;if(Array.isArray(q)){const J=G.groups;for(let Y=0,rt=J.length;Y<rt;Y++){const W=J[Y],ut=q[W.materialIndex];if(ut&&ut.visible){const A=S(C,ut,y,x);C.onBeforeShadow(s,C,L,N,G,A,W),s.renderBufferDirect(N,null,G,A,C,W),C.onAfterShadow(s,C,L,N,G,A,W)}}}else if(q.visible){const J=S(C,q,y,x);C.onBeforeShadow(s,C,L,N,G,J,null),s.renderBufferDirect(N,null,G,J,C,null),C.onAfterShadow(s,C,L,N,G,J,null)}}const X=C.children;for(let G=0,q=X.length;G<q;G++)b(X[G],L,N,y,x)}function I(C){C.target.removeEventListener("dispose",I);for(const N in c){const y=c[N],x=C.target.uuid;x in y&&(y[x].dispose(),delete y[x])}}}const Vg={[Co]:Ro,[Po]:Do,[Lo]:Uo,[Oi]:Io,[Ro]:Co,[Do]:Po,[Uo]:Lo,[Io]:Oi};function Wg(s,t){function e(){let D=!1;const dt=new de;let $=null;const tt=new de(0,0,0,0);return{setMask:function(gt){$!==gt&&!D&&(s.colorMask(gt,gt,gt,gt),$=gt)},setLocked:function(gt){D=gt},setClear:function(gt,mt,Ot,pe,Le){Le===!0&&(gt*=pe,mt*=pe,Ot*=pe),dt.set(gt,mt,Ot,pe),tt.equals(dt)===!1&&(s.clearColor(gt,mt,Ot,pe),tt.copy(dt))},reset:function(){D=!1,$=null,tt.set(-1,0,0,0)}}}function n(){let D=!1,dt=!1,$=null,tt=null,gt=null;return{setReversed:function(mt){if(dt!==mt){const Ot=t.get("EXT_clip_control");dt?Ot.clipControlEXT(Ot.LOWER_LEFT_EXT,Ot.ZERO_TO_ONE_EXT):Ot.clipControlEXT(Ot.LOWER_LEFT_EXT,Ot.NEGATIVE_ONE_TO_ONE_EXT);const pe=gt;gt=null,this.setClear(pe)}dt=mt},getReversed:function(){return dt},setTest:function(mt){mt?K(s.DEPTH_TEST):nt(s.DEPTH_TEST)},setMask:function(mt){$!==mt&&!D&&(s.depthMask(mt),$=mt)},setFunc:function(mt){if(dt&&(mt=Vg[mt]),tt!==mt){switch(mt){case Co:s.depthFunc(s.NEVER);break;case Ro:s.depthFunc(s.ALWAYS);break;case Po:s.depthFunc(s.LESS);break;case Oi:s.depthFunc(s.LEQUAL);break;case Lo:s.depthFunc(s.EQUAL);break;case Io:s.depthFunc(s.GEQUAL);break;case Do:s.depthFunc(s.GREATER);break;case Uo:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}tt=mt}},setLocked:function(mt){D=mt},setClear:function(mt){gt!==mt&&(dt&&(mt=1-mt),s.clearDepth(mt),gt=mt)},reset:function(){D=!1,$=null,tt=null,gt=null,dt=!1}}}function i(){let D=!1,dt=null,$=null,tt=null,gt=null,mt=null,Ot=null,pe=null,Le=null;return{setTest:function(ee){D||(ee?K(s.STENCIL_TEST):nt(s.STENCIL_TEST))},setMask:function(ee){dt!==ee&&!D&&(s.stencilMask(ee),dt=ee)},setFunc:function(ee,nn,_n){($!==ee||tt!==nn||gt!==_n)&&(s.stencilFunc(ee,nn,_n),$=ee,tt=nn,gt=_n)},setOp:function(ee,nn,_n){(mt!==ee||Ot!==nn||pe!==_n)&&(s.stencilOp(ee,nn,_n),mt=ee,Ot=nn,pe=_n)},setLocked:function(ee){D=ee},setClear:function(ee){Le!==ee&&(s.clearStencil(ee),Le=ee)},reset:function(){D=!1,dt=null,$=null,tt=null,gt=null,mt=null,Ot=null,pe=null,Le=null}}}const r=new e,a=new n,o=new i,l=new WeakMap,c=new WeakMap;let h={},u={},f=new WeakMap,p=[],g=null,_=!1,m=null,d=null,E=null,S=null,b=null,I=null,C=null,L=new Lt(0,0,0),N=0,y=!1,x=null,R=null,X=null,G=null,q=null;const J=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let Y=!1,rt=0;const W=s.getParameter(s.VERSION);W.indexOf("WebGL")!==-1?(rt=parseFloat(/^WebGL (\d)/.exec(W)[1]),Y=rt>=1):W.indexOf("OpenGL ES")!==-1&&(rt=parseFloat(/^OpenGL ES (\d)/.exec(W)[1]),Y=rt>=2);let ut=null,A={};const U=s.getParameter(s.SCISSOR_BOX),lt=s.getParameter(s.VIEWPORT),ct=new de().fromArray(U),k=new de().fromArray(lt);function j(D,dt,$,tt){const gt=new Uint8Array(4),mt=s.createTexture();s.bindTexture(D,mt),s.texParameteri(D,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(D,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let Ot=0;Ot<$;Ot++)D===s.TEXTURE_3D||D===s.TEXTURE_2D_ARRAY?s.texImage3D(dt,0,s.RGBA,1,1,tt,0,s.RGBA,s.UNSIGNED_BYTE,gt):s.texImage2D(dt+Ot,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,gt);return mt}const st={};st[s.TEXTURE_2D]=j(s.TEXTURE_2D,s.TEXTURE_2D,1),st[s.TEXTURE_CUBE_MAP]=j(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),st[s.TEXTURE_2D_ARRAY]=j(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),st[s.TEXTURE_3D]=j(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),K(s.DEPTH_TEST),a.setFunc(Oi),Gt(!1),Ft(il),K(s.CULL_FACE),P(Xn);function K(D){h[D]!==!0&&(s.enable(D),h[D]=!0)}function nt(D){h[D]!==!1&&(s.disable(D),h[D]=!1)}function it(D,dt){return u[D]!==dt?(s.bindFramebuffer(D,dt),u[D]=dt,D===s.DRAW_FRAMEBUFFER&&(u[s.FRAMEBUFFER]=dt),D===s.FRAMEBUFFER&&(u[s.DRAW_FRAMEBUFFER]=dt),!0):!1}function vt(D,dt){let $=p,tt=!1;if(D){$=f.get(dt),$===void 0&&($=[],f.set(dt,$));const gt=D.textures;if($.length!==gt.length||$[0]!==s.COLOR_ATTACHMENT0){for(let mt=0,Ot=gt.length;mt<Ot;mt++)$[mt]=s.COLOR_ATTACHMENT0+mt;$.length=gt.length,tt=!0}}else $[0]!==s.BACK&&($[0]=s.BACK,tt=!0);tt&&s.drawBuffers($)}function jt(D){return g!==D?(s.useProgram(D),g=D,!0):!1}const Ht={[si]:s.FUNC_ADD,[Yh]:s.FUNC_SUBTRACT,[$h]:s.FUNC_REVERSE_SUBTRACT};Ht[Kh]=s.MIN,Ht[Zh]=s.MAX;const oe={[jh]:s.ZERO,[Jh]:s.ONE,[Qh]:s.SRC_COLOR,[wo]:s.SRC_ALPHA,[ru]:s.SRC_ALPHA_SATURATE,[iu]:s.DST_COLOR,[eu]:s.DST_ALPHA,[tu]:s.ONE_MINUS_SRC_COLOR,[Ao]:s.ONE_MINUS_SRC_ALPHA,[su]:s.ONE_MINUS_DST_COLOR,[nu]:s.ONE_MINUS_DST_ALPHA,[ou]:s.CONSTANT_COLOR,[au]:s.ONE_MINUS_CONSTANT_COLOR,[lu]:s.CONSTANT_ALPHA,[cu]:s.ONE_MINUS_CONSTANT_ALPHA};function P(D,dt,$,tt,gt,mt,Ot,pe,Le,ee){if(D===Xn){_===!0&&(nt(s.BLEND),_=!1);return}if(_===!1&&(K(s.BLEND),_=!0),D!==qh){if(D!==m||ee!==y){if((d!==si||b!==si)&&(s.blendEquation(s.FUNC_ADD),d=si,b=si),ee)switch(D){case li:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ni:s.blendFunc(s.ONE,s.ONE);break;case sl:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case rl:s.blendFuncSeparate(s.ZERO,s.SRC_COLOR,s.ZERO,s.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",D);break}else switch(D){case li:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ni:s.blendFunc(s.SRC_ALPHA,s.ONE);break;case sl:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case rl:s.blendFunc(s.ZERO,s.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",D);break}E=null,S=null,I=null,C=null,L.set(0,0,0),N=0,m=D,y=ee}return}gt=gt||dt,mt=mt||$,Ot=Ot||tt,(dt!==d||gt!==b)&&(s.blendEquationSeparate(Ht[dt],Ht[gt]),d=dt,b=gt),($!==E||tt!==S||mt!==I||Ot!==C)&&(s.blendFuncSeparate(oe[$],oe[tt],oe[mt],oe[Ot]),E=$,S=tt,I=mt,C=Ot),(pe.equals(L)===!1||Le!==N)&&(s.blendColor(pe.r,pe.g,pe.b,Le),L.copy(pe),N=Le),m=D,y=!1}function be(D,dt){D.side===se?nt(s.CULL_FACE):K(s.CULL_FACE);let $=D.side===Ge;dt&&($=!$),Gt($),D.blending===li&&D.transparent===!1?P(Xn):P(D.blending,D.blendEquation,D.blendSrc,D.blendDst,D.blendEquationAlpha,D.blendSrcAlpha,D.blendDstAlpha,D.blendColor,D.blendAlpha,D.premultipliedAlpha),a.setFunc(D.depthFunc),a.setTest(D.depthTest),a.setMask(D.depthWrite),r.setMask(D.colorWrite);const tt=D.stencilWrite;o.setTest(tt),tt&&(o.setMask(D.stencilWriteMask),o.setFunc(D.stencilFunc,D.stencilRef,D.stencilFuncMask),o.setOp(D.stencilFail,D.stencilZFail,D.stencilZPass)),Jt(D.polygonOffset,D.polygonOffsetFactor,D.polygonOffsetUnits),D.alphaToCoverage===!0?K(s.SAMPLE_ALPHA_TO_COVERAGE):nt(s.SAMPLE_ALPHA_TO_COVERAGE)}function Gt(D){x!==D&&(D?s.frontFace(s.CW):s.frontFace(s.CCW),x=D)}function Ft(D){D!==Vh?(K(s.CULL_FACE),D!==R&&(D===il?s.cullFace(s.BACK):D===Wh?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):nt(s.CULL_FACE),R=D}function St(D){D!==X&&(Y&&s.lineWidth(D),X=D)}function Jt(D,dt,$){D?(K(s.POLYGON_OFFSET_FILL),(G!==dt||q!==$)&&(s.polygonOffset(dt,$),G=dt,q=$)):nt(s.POLYGON_OFFSET_FILL)}function Tt(D){D?K(s.SCISSOR_TEST):nt(s.SCISSOR_TEST)}function T(D){D===void 0&&(D=s.TEXTURE0+J-1),ut!==D&&(s.activeTexture(D),ut=D)}function v(D,dt,$){$===void 0&&(ut===null?$=s.TEXTURE0+J-1:$=ut);let tt=A[$];tt===void 0&&(tt={type:void 0,texture:void 0},A[$]=tt),(tt.type!==D||tt.texture!==dt)&&(ut!==$&&(s.activeTexture($),ut=$),s.bindTexture(D,dt||st[D]),tt.type=D,tt.texture=dt)}function B(){const D=A[ut];D!==void 0&&D.type!==void 0&&(s.bindTexture(D.type,null),D.type=void 0,D.texture=void 0)}function Q(){try{s.compressedTexImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function et(){try{s.compressedTexImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Z(){try{s.texSubImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function bt(){try{s.texSubImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function ft(){try{s.compressedTexSubImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function xt(){try{s.compressedTexSubImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Xt(){try{s.texStorage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function at(){try{s.texStorage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Mt(){try{s.texImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Rt(){try{s.texImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function It(D){ct.equals(D)===!1&&(s.scissor(D.x,D.y,D.z,D.w),ct.copy(D))}function yt(D){k.equals(D)===!1&&(s.viewport(D.x,D.y,D.z,D.w),k.copy(D))}function Wt(D,dt){let $=c.get(dt);$===void 0&&($=new WeakMap,c.set(dt,$));let tt=$.get(D);tt===void 0&&(tt=s.getUniformBlockIndex(dt,D.name),$.set(D,tt))}function Bt(D,dt){const tt=c.get(dt).get(D);l.get(dt)!==tt&&(s.uniformBlockBinding(dt,tt,D.__bindingPointIndex),l.set(dt,tt))}function ae(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),a.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),h={},ut=null,A={},u={},f=new WeakMap,p=[],g=null,_=!1,m=null,d=null,E=null,S=null,b=null,I=null,C=null,L=new Lt(0,0,0),N=0,y=!1,x=null,R=null,X=null,G=null,q=null,ct.set(0,0,s.canvas.width,s.canvas.height),k.set(0,0,s.canvas.width,s.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:K,disable:nt,bindFramebuffer:it,drawBuffers:vt,useProgram:jt,setBlending:P,setMaterial:be,setFlipSided:Gt,setCullFace:Ft,setLineWidth:St,setPolygonOffset:Jt,setScissorTest:Tt,activeTexture:T,bindTexture:v,unbindTexture:B,compressedTexImage2D:Q,compressedTexImage3D:et,texImage2D:Mt,texImage3D:Rt,updateUBOMapping:Wt,uniformBlockBinding:Bt,texStorage2D:Xt,texStorage3D:at,texSubImage2D:Z,texSubImage3D:bt,compressedTexSubImage2D:ft,compressedTexSubImage3D:xt,scissor:It,viewport:yt,reset:ae}}function Xg(s,t,e,n,i,r,a){const o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Zt,h=new WeakMap;let u;const f=new WeakMap;let p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(T,v){return p?new OffscreenCanvas(T,v):ds("canvas")}function _(T,v,B){let Q=1;const et=Tt(T);if((et.width>B||et.height>B)&&(Q=B/Math.max(et.width,et.height)),Q<1)if(typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&T instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&T instanceof ImageBitmap||typeof VideoFrame<"u"&&T instanceof VideoFrame){const Z=Math.floor(Q*et.width),bt=Math.floor(Q*et.height);u===void 0&&(u=g(Z,bt));const ft=v?g(Z,bt):u;return ft.width=Z,ft.height=bt,ft.getContext("2d").drawImage(T,0,0,Z,bt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+et.width+"x"+et.height+") to ("+Z+"x"+bt+")."),ft}else return"data"in T&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+et.width+"x"+et.height+")."),T;return T}function m(T){return T.generateMipmaps}function d(T){s.generateMipmap(T)}function E(T){return T.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:T.isWebGL3DRenderTarget?s.TEXTURE_3D:T.isWebGLArrayRenderTarget||T.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function S(T,v,B,Q,et=!1){if(T!==null){if(s[T]!==void 0)return s[T];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+T+"'")}let Z=v;if(v===s.RED&&(B===s.FLOAT&&(Z=s.R32F),B===s.HALF_FLOAT&&(Z=s.R16F),B===s.UNSIGNED_BYTE&&(Z=s.R8)),v===s.RED_INTEGER&&(B===s.UNSIGNED_BYTE&&(Z=s.R8UI),B===s.UNSIGNED_SHORT&&(Z=s.R16UI),B===s.UNSIGNED_INT&&(Z=s.R32UI),B===s.BYTE&&(Z=s.R8I),B===s.SHORT&&(Z=s.R16I),B===s.INT&&(Z=s.R32I)),v===s.RG&&(B===s.FLOAT&&(Z=s.RG32F),B===s.HALF_FLOAT&&(Z=s.RG16F),B===s.UNSIGNED_BYTE&&(Z=s.RG8)),v===s.RG_INTEGER&&(B===s.UNSIGNED_BYTE&&(Z=s.RG8UI),B===s.UNSIGNED_SHORT&&(Z=s.RG16UI),B===s.UNSIGNED_INT&&(Z=s.RG32UI),B===s.BYTE&&(Z=s.RG8I),B===s.SHORT&&(Z=s.RG16I),B===s.INT&&(Z=s.RG32I)),v===s.RGB_INTEGER&&(B===s.UNSIGNED_BYTE&&(Z=s.RGB8UI),B===s.UNSIGNED_SHORT&&(Z=s.RGB16UI),B===s.UNSIGNED_INT&&(Z=s.RGB32UI),B===s.BYTE&&(Z=s.RGB8I),B===s.SHORT&&(Z=s.RGB16I),B===s.INT&&(Z=s.RGB32I)),v===s.RGBA_INTEGER&&(B===s.UNSIGNED_BYTE&&(Z=s.RGBA8UI),B===s.UNSIGNED_SHORT&&(Z=s.RGBA16UI),B===s.UNSIGNED_INT&&(Z=s.RGBA32UI),B===s.BYTE&&(Z=s.RGBA8I),B===s.SHORT&&(Z=s.RGBA16I),B===s.INT&&(Z=s.RGBA32I)),v===s.RGB&&B===s.UNSIGNED_INT_5_9_9_9_REV&&(Z=s.RGB9_E5),v===s.RGBA){const bt=et?lr:Kt.getTransfer(Q);B===s.FLOAT&&(Z=s.RGBA32F),B===s.HALF_FLOAT&&(Z=s.RGBA16F),B===s.UNSIGNED_BYTE&&(Z=bt===ie?s.SRGB8_ALPHA8:s.RGBA8),B===s.UNSIGNED_SHORT_4_4_4_4&&(Z=s.RGBA4),B===s.UNSIGNED_SHORT_5_5_5_1&&(Z=s.RGB5_A1)}return(Z===s.R16F||Z===s.R32F||Z===s.RG16F||Z===s.RG32F||Z===s.RGBA16F||Z===s.RGBA32F)&&t.get("EXT_color_buffer_float"),Z}function b(T,v){let B;return T?v===null||v===ci||v===ki?B=s.DEPTH24_STENCIL8:v===mn?B=s.DEPTH32F_STENCIL8:v===fs&&(B=s.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):v===null||v===ci||v===ki?B=s.DEPTH_COMPONENT24:v===mn?B=s.DEPTH_COMPONENT32F:v===fs&&(B=s.DEPTH_COMPONENT16),B}function I(T,v){return m(T)===!0||T.isFramebufferTexture&&T.minFilter!==ne&&T.minFilter!==Fe?Math.log2(Math.max(v.width,v.height))+1:T.mipmaps!==void 0&&T.mipmaps.length>0?T.mipmaps.length:T.isCompressedTexture&&Array.isArray(T.image)?v.mipmaps.length:1}function C(T){const v=T.target;v.removeEventListener("dispose",C),N(v),v.isVideoTexture&&h.delete(v)}function L(T){const v=T.target;v.removeEventListener("dispose",L),x(v)}function N(T){const v=n.get(T);if(v.__webglInit===void 0)return;const B=T.source,Q=f.get(B);if(Q){const et=Q[v.__cacheKey];et.usedTimes--,et.usedTimes===0&&y(T),Object.keys(Q).length===0&&f.delete(B)}n.remove(T)}function y(T){const v=n.get(T);s.deleteTexture(v.__webglTexture);const B=T.source,Q=f.get(B);delete Q[v.__cacheKey],a.memory.textures--}function x(T){const v=n.get(T);if(T.depthTexture&&(T.depthTexture.dispose(),n.remove(T.depthTexture)),T.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(v.__webglFramebuffer[Q]))for(let et=0;et<v.__webglFramebuffer[Q].length;et++)s.deleteFramebuffer(v.__webglFramebuffer[Q][et]);else s.deleteFramebuffer(v.__webglFramebuffer[Q]);v.__webglDepthbuffer&&s.deleteRenderbuffer(v.__webglDepthbuffer[Q])}else{if(Array.isArray(v.__webglFramebuffer))for(let Q=0;Q<v.__webglFramebuffer.length;Q++)s.deleteFramebuffer(v.__webglFramebuffer[Q]);else s.deleteFramebuffer(v.__webglFramebuffer);if(v.__webglDepthbuffer&&s.deleteRenderbuffer(v.__webglDepthbuffer),v.__webglMultisampledFramebuffer&&s.deleteFramebuffer(v.__webglMultisampledFramebuffer),v.__webglColorRenderbuffer)for(let Q=0;Q<v.__webglColorRenderbuffer.length;Q++)v.__webglColorRenderbuffer[Q]&&s.deleteRenderbuffer(v.__webglColorRenderbuffer[Q]);v.__webglDepthRenderbuffer&&s.deleteRenderbuffer(v.__webglDepthRenderbuffer)}const B=T.textures;for(let Q=0,et=B.length;Q<et;Q++){const Z=n.get(B[Q]);Z.__webglTexture&&(s.deleteTexture(Z.__webglTexture),a.memory.textures--),n.remove(B[Q])}n.remove(T)}let R=0;function X(){R=0}function G(){const T=R;return T>=i.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+T+" texture units while this GPU supports only "+i.maxTextures),R+=1,T}function q(T){const v=[];return v.push(T.wrapS),v.push(T.wrapT),v.push(T.wrapR||0),v.push(T.magFilter),v.push(T.minFilter),v.push(T.anisotropy),v.push(T.internalFormat),v.push(T.format),v.push(T.type),v.push(T.generateMipmaps),v.push(T.premultiplyAlpha),v.push(T.flipY),v.push(T.unpackAlignment),v.push(T.colorSpace),v.join()}function J(T,v){const B=n.get(T);if(T.isVideoTexture&&St(T),T.isRenderTargetTexture===!1&&T.version>0&&B.__version!==T.version){const Q=T.image;if(Q===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Q.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{k(B,T,v);return}}e.bindTexture(s.TEXTURE_2D,B.__webglTexture,s.TEXTURE0+v)}function Y(T,v){const B=n.get(T);if(T.version>0&&B.__version!==T.version){k(B,T,v);return}e.bindTexture(s.TEXTURE_2D_ARRAY,B.__webglTexture,s.TEXTURE0+v)}function rt(T,v){const B=n.get(T);if(T.version>0&&B.__version!==T.version){k(B,T,v);return}e.bindTexture(s.TEXTURE_3D,B.__webglTexture,s.TEXTURE0+v)}function W(T,v){const B=n.get(T);if(T.version>0&&B.__version!==T.version){j(B,T,v);return}e.bindTexture(s.TEXTURE_CUBE_MAP,B.__webglTexture,s.TEXTURE0+v)}const ut={[je]:s.REPEAT,[ai]:s.CLAMP_TO_EDGE,[us]:s.MIRRORED_REPEAT},A={[ne]:s.NEAREST,[xu]:s.NEAREST_MIPMAP_NEAREST,[Es]:s.NEAREST_MIPMAP_LINEAR,[Fe]:s.LINEAR,[Lr]:s.LINEAR_MIPMAP_NEAREST,[pn]:s.LINEAR_MIPMAP_LINEAR},U={[bu]:s.NEVER,[Pu]:s.ALWAYS,[Tu]:s.LESS,[Gc]:s.LEQUAL,[wu]:s.EQUAL,[Ru]:s.GEQUAL,[Au]:s.GREATER,[Cu]:s.NOTEQUAL};function lt(T,v){if(v.type===mn&&t.has("OES_texture_float_linear")===!1&&(v.magFilter===Fe||v.magFilter===Lr||v.magFilter===Es||v.magFilter===pn||v.minFilter===Fe||v.minFilter===Lr||v.minFilter===Es||v.minFilter===pn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(T,s.TEXTURE_WRAP_S,ut[v.wrapS]),s.texParameteri(T,s.TEXTURE_WRAP_T,ut[v.wrapT]),(T===s.TEXTURE_3D||T===s.TEXTURE_2D_ARRAY)&&s.texParameteri(T,s.TEXTURE_WRAP_R,ut[v.wrapR]),s.texParameteri(T,s.TEXTURE_MAG_FILTER,A[v.magFilter]),s.texParameteri(T,s.TEXTURE_MIN_FILTER,A[v.minFilter]),v.compareFunction&&(s.texParameteri(T,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(T,s.TEXTURE_COMPARE_FUNC,U[v.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(v.magFilter===ne||v.minFilter!==Es&&v.minFilter!==pn||v.type===mn&&t.has("OES_texture_float_linear")===!1)return;if(v.anisotropy>1||n.get(v).__currentAnisotropy){const B=t.get("EXT_texture_filter_anisotropic");s.texParameterf(T,B.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,i.getMaxAnisotropy())),n.get(v).__currentAnisotropy=v.anisotropy}}}function ct(T,v){let B=!1;T.__webglInit===void 0&&(T.__webglInit=!0,v.addEventListener("dispose",C));const Q=v.source;let et=f.get(Q);et===void 0&&(et={},f.set(Q,et));const Z=q(v);if(Z!==T.__cacheKey){et[Z]===void 0&&(et[Z]={texture:s.createTexture(),usedTimes:0},a.memory.textures++,B=!0),et[Z].usedTimes++;const bt=et[T.__cacheKey];bt!==void 0&&(et[T.__cacheKey].usedTimes--,bt.usedTimes===0&&y(v)),T.__cacheKey=Z,T.__webglTexture=et[Z].texture}return B}function k(T,v,B){let Q=s.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(Q=s.TEXTURE_2D_ARRAY),v.isData3DTexture&&(Q=s.TEXTURE_3D);const et=ct(T,v),Z=v.source;e.bindTexture(Q,T.__webglTexture,s.TEXTURE0+B);const bt=n.get(Z);if(Z.version!==bt.__version||et===!0){e.activeTexture(s.TEXTURE0+B);const ft=Kt.getPrimaries(Kt.workingColorSpace),xt=v.colorSpace===Gn?null:Kt.getPrimaries(v.colorSpace),Xt=v.colorSpace===Gn||ft===xt?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,v.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,v.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Xt);let at=_(v.image,!1,i.maxTextureSize);at=Jt(v,at);const Mt=r.convert(v.format,v.colorSpace),Rt=r.convert(v.type);let It=S(v.internalFormat,Mt,Rt,v.colorSpace,v.isVideoTexture);lt(Q,v);let yt;const Wt=v.mipmaps,Bt=v.isVideoTexture!==!0,ae=bt.__version===void 0||et===!0,D=Z.dataReady,dt=I(v,at);if(v.isDepthTexture)It=b(v.format===Gi,v.type),ae&&(Bt?e.texStorage2D(s.TEXTURE_2D,1,It,at.width,at.height):e.texImage2D(s.TEXTURE_2D,0,It,at.width,at.height,0,Mt,Rt,null));else if(v.isDataTexture)if(Wt.length>0){Bt&&ae&&e.texStorage2D(s.TEXTURE_2D,dt,It,Wt[0].width,Wt[0].height);for(let $=0,tt=Wt.length;$<tt;$++)yt=Wt[$],Bt?D&&e.texSubImage2D(s.TEXTURE_2D,$,0,0,yt.width,yt.height,Mt,Rt,yt.data):e.texImage2D(s.TEXTURE_2D,$,It,yt.width,yt.height,0,Mt,Rt,yt.data);v.generateMipmaps=!1}else Bt?(ae&&e.texStorage2D(s.TEXTURE_2D,dt,It,at.width,at.height),D&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,at.width,at.height,Mt,Rt,at.data)):e.texImage2D(s.TEXTURE_2D,0,It,at.width,at.height,0,Mt,Rt,at.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){Bt&&ae&&e.texStorage3D(s.TEXTURE_2D_ARRAY,dt,It,Wt[0].width,Wt[0].height,at.depth);for(let $=0,tt=Wt.length;$<tt;$++)if(yt=Wt[$],v.format!==Ze)if(Mt!==null)if(Bt){if(D)if(v.layerUpdates.size>0){const gt=Dl(yt.width,yt.height,v.format,v.type);for(const mt of v.layerUpdates){const Ot=yt.data.subarray(mt*gt/yt.data.BYTES_PER_ELEMENT,(mt+1)*gt/yt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,$,0,0,mt,yt.width,yt.height,1,Mt,Ot)}v.clearLayerUpdates()}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,$,0,0,0,yt.width,yt.height,at.depth,Mt,yt.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,$,It,yt.width,yt.height,at.depth,0,yt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Bt?D&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,$,0,0,0,yt.width,yt.height,at.depth,Mt,Rt,yt.data):e.texImage3D(s.TEXTURE_2D_ARRAY,$,It,yt.width,yt.height,at.depth,0,Mt,Rt,yt.data)}else{Bt&&ae&&e.texStorage2D(s.TEXTURE_2D,dt,It,Wt[0].width,Wt[0].height);for(let $=0,tt=Wt.length;$<tt;$++)yt=Wt[$],v.format!==Ze?Mt!==null?Bt?D&&e.compressedTexSubImage2D(s.TEXTURE_2D,$,0,0,yt.width,yt.height,Mt,yt.data):e.compressedTexImage2D(s.TEXTURE_2D,$,It,yt.width,yt.height,0,yt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Bt?D&&e.texSubImage2D(s.TEXTURE_2D,$,0,0,yt.width,yt.height,Mt,Rt,yt.data):e.texImage2D(s.TEXTURE_2D,$,It,yt.width,yt.height,0,Mt,Rt,yt.data)}else if(v.isDataArrayTexture)if(Bt){if(ae&&e.texStorage3D(s.TEXTURE_2D_ARRAY,dt,It,at.width,at.height,at.depth),D)if(v.layerUpdates.size>0){const $=Dl(at.width,at.height,v.format,v.type);for(const tt of v.layerUpdates){const gt=at.data.subarray(tt*$/at.data.BYTES_PER_ELEMENT,(tt+1)*$/at.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,tt,at.width,at.height,1,Mt,Rt,gt)}v.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,at.width,at.height,at.depth,Mt,Rt,at.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,It,at.width,at.height,at.depth,0,Mt,Rt,at.data);else if(v.isData3DTexture)Bt?(ae&&e.texStorage3D(s.TEXTURE_3D,dt,It,at.width,at.height,at.depth),D&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,at.width,at.height,at.depth,Mt,Rt,at.data)):e.texImage3D(s.TEXTURE_3D,0,It,at.width,at.height,at.depth,0,Mt,Rt,at.data);else if(v.isFramebufferTexture){if(ae)if(Bt)e.texStorage2D(s.TEXTURE_2D,dt,It,at.width,at.height);else{let $=at.width,tt=at.height;for(let gt=0;gt<dt;gt++)e.texImage2D(s.TEXTURE_2D,gt,It,$,tt,0,Mt,Rt,null),$>>=1,tt>>=1}}else if(Wt.length>0){if(Bt&&ae){const $=Tt(Wt[0]);e.texStorage2D(s.TEXTURE_2D,dt,It,$.width,$.height)}for(let $=0,tt=Wt.length;$<tt;$++)yt=Wt[$],Bt?D&&e.texSubImage2D(s.TEXTURE_2D,$,0,0,Mt,Rt,yt):e.texImage2D(s.TEXTURE_2D,$,It,Mt,Rt,yt);v.generateMipmaps=!1}else if(Bt){if(ae){const $=Tt(at);e.texStorage2D(s.TEXTURE_2D,dt,It,$.width,$.height)}D&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,Mt,Rt,at)}else e.texImage2D(s.TEXTURE_2D,0,It,Mt,Rt,at);m(v)&&d(Q),bt.__version=Z.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function j(T,v,B){if(v.image.length!==6)return;const Q=ct(T,v),et=v.source;e.bindTexture(s.TEXTURE_CUBE_MAP,T.__webglTexture,s.TEXTURE0+B);const Z=n.get(et);if(et.version!==Z.__version||Q===!0){e.activeTexture(s.TEXTURE0+B);const bt=Kt.getPrimaries(Kt.workingColorSpace),ft=v.colorSpace===Gn?null:Kt.getPrimaries(v.colorSpace),xt=v.colorSpace===Gn||bt===ft?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,v.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,v.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,xt);const Xt=v.isCompressedTexture||v.image[0].isCompressedTexture,at=v.image[0]&&v.image[0].isDataTexture,Mt=[];for(let tt=0;tt<6;tt++)!Xt&&!at?Mt[tt]=_(v.image[tt],!0,i.maxCubemapSize):Mt[tt]=at?v.image[tt].image:v.image[tt],Mt[tt]=Jt(v,Mt[tt]);const Rt=Mt[0],It=r.convert(v.format,v.colorSpace),yt=r.convert(v.type),Wt=S(v.internalFormat,It,yt,v.colorSpace),Bt=v.isVideoTexture!==!0,ae=Z.__version===void 0||Q===!0,D=et.dataReady;let dt=I(v,Rt);lt(s.TEXTURE_CUBE_MAP,v);let $;if(Xt){Bt&&ae&&e.texStorage2D(s.TEXTURE_CUBE_MAP,dt,Wt,Rt.width,Rt.height);for(let tt=0;tt<6;tt++){$=Mt[tt].mipmaps;for(let gt=0;gt<$.length;gt++){const mt=$[gt];v.format!==Ze?It!==null?Bt?D&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt,0,0,mt.width,mt.height,It,mt.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt,Wt,mt.width,mt.height,0,mt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Bt?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt,0,0,mt.width,mt.height,It,yt,mt.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt,Wt,mt.width,mt.height,0,It,yt,mt.data)}}}else{if($=v.mipmaps,Bt&&ae){$.length>0&&dt++;const tt=Tt(Mt[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,dt,Wt,tt.width,tt.height)}for(let tt=0;tt<6;tt++)if(at){Bt?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,0,0,Mt[tt].width,Mt[tt].height,It,yt,Mt[tt].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,Wt,Mt[tt].width,Mt[tt].height,0,It,yt,Mt[tt].data);for(let gt=0;gt<$.length;gt++){const Ot=$[gt].image[tt].image;Bt?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt+1,0,0,Ot.width,Ot.height,It,yt,Ot.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt+1,Wt,Ot.width,Ot.height,0,It,yt,Ot.data)}}else{Bt?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,0,0,It,yt,Mt[tt]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,Wt,It,yt,Mt[tt]);for(let gt=0;gt<$.length;gt++){const mt=$[gt];Bt?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt+1,0,0,It,yt,mt.image[tt]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+tt,gt+1,Wt,It,yt,mt.image[tt])}}}m(v)&&d(s.TEXTURE_CUBE_MAP),Z.__version=et.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function st(T,v,B,Q,et,Z){const bt=r.convert(B.format,B.colorSpace),ft=r.convert(B.type),xt=S(B.internalFormat,bt,ft,B.colorSpace),Xt=n.get(v),at=n.get(B);if(at.__renderTarget=v,!Xt.__hasExternalTextures){const Mt=Math.max(1,v.width>>Z),Rt=Math.max(1,v.height>>Z);et===s.TEXTURE_3D||et===s.TEXTURE_2D_ARRAY?e.texImage3D(et,Z,xt,Mt,Rt,v.depth,0,bt,ft,null):e.texImage2D(et,Z,xt,Mt,Rt,0,bt,ft,null)}e.bindFramebuffer(s.FRAMEBUFFER,T),Ft(v)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,Q,et,at.__webglTexture,0,Gt(v)):(et===s.TEXTURE_2D||et>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&et<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,Q,et,at.__webglTexture,Z),e.bindFramebuffer(s.FRAMEBUFFER,null)}function K(T,v,B){if(s.bindRenderbuffer(s.RENDERBUFFER,T),v.depthBuffer){const Q=v.depthTexture,et=Q&&Q.isDepthTexture?Q.type:null,Z=b(v.stencilBuffer,et),bt=v.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ft=Gt(v);Ft(v)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,ft,Z,v.width,v.height):B?s.renderbufferStorageMultisample(s.RENDERBUFFER,ft,Z,v.width,v.height):s.renderbufferStorage(s.RENDERBUFFER,Z,v.width,v.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,bt,s.RENDERBUFFER,T)}else{const Q=v.textures;for(let et=0;et<Q.length;et++){const Z=Q[et],bt=r.convert(Z.format,Z.colorSpace),ft=r.convert(Z.type),xt=S(Z.internalFormat,bt,ft,Z.colorSpace),Xt=Gt(v);B&&Ft(v)===!1?s.renderbufferStorageMultisample(s.RENDERBUFFER,Xt,xt,v.width,v.height):Ft(v)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Xt,xt,v.width,v.height):s.renderbufferStorage(s.RENDERBUFFER,xt,v.width,v.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function nt(T,v){if(v&&v.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(s.FRAMEBUFFER,T),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const Q=n.get(v.depthTexture);Q.__renderTarget=v,(!Q.__webglTexture||v.depthTexture.image.width!==v.width||v.depthTexture.image.height!==v.height)&&(v.depthTexture.image.width=v.width,v.depthTexture.image.height=v.height,v.depthTexture.needsUpdate=!0),J(v.depthTexture,0);const et=Q.__webglTexture,Z=Gt(v);if(v.depthTexture.format===Ui)Ft(v)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,et,0,Z):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,et,0);else if(v.depthTexture.format===Gi)Ft(v)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,et,0,Z):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,et,0);else throw new Error("Unknown depthTexture format")}function it(T){const v=n.get(T),B=T.isWebGLCubeRenderTarget===!0;if(v.__boundDepthTexture!==T.depthTexture){const Q=T.depthTexture;if(v.__depthDisposeCallback&&v.__depthDisposeCallback(),Q){const et=()=>{delete v.__boundDepthTexture,delete v.__depthDisposeCallback,Q.removeEventListener("dispose",et)};Q.addEventListener("dispose",et),v.__depthDisposeCallback=et}v.__boundDepthTexture=Q}if(T.depthTexture&&!v.__autoAllocateDepthBuffer){if(B)throw new Error("target.depthTexture not supported in Cube render targets");nt(v.__webglFramebuffer,T)}else if(B){v.__webglDepthbuffer=[];for(let Q=0;Q<6;Q++)if(e.bindFramebuffer(s.FRAMEBUFFER,v.__webglFramebuffer[Q]),v.__webglDepthbuffer[Q]===void 0)v.__webglDepthbuffer[Q]=s.createRenderbuffer(),K(v.__webglDepthbuffer[Q],T,!1);else{const et=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,Z=v.__webglDepthbuffer[Q];s.bindRenderbuffer(s.RENDERBUFFER,Z),s.framebufferRenderbuffer(s.FRAMEBUFFER,et,s.RENDERBUFFER,Z)}}else if(e.bindFramebuffer(s.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer===void 0)v.__webglDepthbuffer=s.createRenderbuffer(),K(v.__webglDepthbuffer,T,!1);else{const Q=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,et=v.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,et),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,et)}e.bindFramebuffer(s.FRAMEBUFFER,null)}function vt(T,v,B){const Q=n.get(T);v!==void 0&&st(Q.__webglFramebuffer,T,T.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),B!==void 0&&it(T)}function jt(T){const v=T.texture,B=n.get(T),Q=n.get(v);T.addEventListener("dispose",L);const et=T.textures,Z=T.isWebGLCubeRenderTarget===!0,bt=et.length>1;if(bt||(Q.__webglTexture===void 0&&(Q.__webglTexture=s.createTexture()),Q.__version=v.version,a.memory.textures++),Z){B.__webglFramebuffer=[];for(let ft=0;ft<6;ft++)if(v.mipmaps&&v.mipmaps.length>0){B.__webglFramebuffer[ft]=[];for(let xt=0;xt<v.mipmaps.length;xt++)B.__webglFramebuffer[ft][xt]=s.createFramebuffer()}else B.__webglFramebuffer[ft]=s.createFramebuffer()}else{if(v.mipmaps&&v.mipmaps.length>0){B.__webglFramebuffer=[];for(let ft=0;ft<v.mipmaps.length;ft++)B.__webglFramebuffer[ft]=s.createFramebuffer()}else B.__webglFramebuffer=s.createFramebuffer();if(bt)for(let ft=0,xt=et.length;ft<xt;ft++){const Xt=n.get(et[ft]);Xt.__webglTexture===void 0&&(Xt.__webglTexture=s.createTexture(),a.memory.textures++)}if(T.samples>0&&Ft(T)===!1){B.__webglMultisampledFramebuffer=s.createFramebuffer(),B.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,B.__webglMultisampledFramebuffer);for(let ft=0;ft<et.length;ft++){const xt=et[ft];B.__webglColorRenderbuffer[ft]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,B.__webglColorRenderbuffer[ft]);const Xt=r.convert(xt.format,xt.colorSpace),at=r.convert(xt.type),Mt=S(xt.internalFormat,Xt,at,xt.colorSpace,T.isXRRenderTarget===!0),Rt=Gt(T);s.renderbufferStorageMultisample(s.RENDERBUFFER,Rt,Mt,T.width,T.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ft,s.RENDERBUFFER,B.__webglColorRenderbuffer[ft])}s.bindRenderbuffer(s.RENDERBUFFER,null),T.depthBuffer&&(B.__webglDepthRenderbuffer=s.createRenderbuffer(),K(B.__webglDepthRenderbuffer,T,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if(Z){e.bindTexture(s.TEXTURE_CUBE_MAP,Q.__webglTexture),lt(s.TEXTURE_CUBE_MAP,v);for(let ft=0;ft<6;ft++)if(v.mipmaps&&v.mipmaps.length>0)for(let xt=0;xt<v.mipmaps.length;xt++)st(B.__webglFramebuffer[ft][xt],T,v,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+ft,xt);else st(B.__webglFramebuffer[ft],T,v,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+ft,0);m(v)&&d(s.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(bt){for(let ft=0,xt=et.length;ft<xt;ft++){const Xt=et[ft],at=n.get(Xt);e.bindTexture(s.TEXTURE_2D,at.__webglTexture),lt(s.TEXTURE_2D,Xt),st(B.__webglFramebuffer,T,Xt,s.COLOR_ATTACHMENT0+ft,s.TEXTURE_2D,0),m(Xt)&&d(s.TEXTURE_2D)}e.unbindTexture()}else{let ft=s.TEXTURE_2D;if((T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(ft=T.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(ft,Q.__webglTexture),lt(ft,v),v.mipmaps&&v.mipmaps.length>0)for(let xt=0;xt<v.mipmaps.length;xt++)st(B.__webglFramebuffer[xt],T,v,s.COLOR_ATTACHMENT0,ft,xt);else st(B.__webglFramebuffer,T,v,s.COLOR_ATTACHMENT0,ft,0);m(v)&&d(ft),e.unbindTexture()}T.depthBuffer&&it(T)}function Ht(T){const v=T.textures;for(let B=0,Q=v.length;B<Q;B++){const et=v[B];if(m(et)){const Z=E(T),bt=n.get(et).__webglTexture;e.bindTexture(Z,bt),d(Z),e.unbindTexture()}}}const oe=[],P=[];function be(T){if(T.samples>0){if(Ft(T)===!1){const v=T.textures,B=T.width,Q=T.height;let et=s.COLOR_BUFFER_BIT;const Z=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,bt=n.get(T),ft=v.length>1;if(ft)for(let xt=0;xt<v.length;xt++)e.bindFramebuffer(s.FRAMEBUFFER,bt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+xt,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,bt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+xt,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,bt.__webglMultisampledFramebuffer),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,bt.__webglFramebuffer);for(let xt=0;xt<v.length;xt++){if(T.resolveDepthBuffer&&(T.depthBuffer&&(et|=s.DEPTH_BUFFER_BIT),T.stencilBuffer&&T.resolveStencilBuffer&&(et|=s.STENCIL_BUFFER_BIT)),ft){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,bt.__webglColorRenderbuffer[xt]);const Xt=n.get(v[xt]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,Xt,0)}s.blitFramebuffer(0,0,B,Q,0,0,B,Q,et,s.NEAREST),l===!0&&(oe.length=0,P.length=0,oe.push(s.COLOR_ATTACHMENT0+xt),T.depthBuffer&&T.resolveDepthBuffer===!1&&(oe.push(Z),P.push(Z),s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,P)),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,oe))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),ft)for(let xt=0;xt<v.length;xt++){e.bindFramebuffer(s.FRAMEBUFFER,bt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+xt,s.RENDERBUFFER,bt.__webglColorRenderbuffer[xt]);const Xt=n.get(v[xt]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,bt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+xt,s.TEXTURE_2D,Xt,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,bt.__webglMultisampledFramebuffer)}else if(T.depthBuffer&&T.resolveDepthBuffer===!1&&l){const v=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[v])}}}function Gt(T){return Math.min(i.maxSamples,T.samples)}function Ft(T){const v=n.get(T);return T.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function St(T){const v=a.render.frame;h.get(T)!==v&&(h.set(T,v),T.update())}function Jt(T,v){const B=T.colorSpace,Q=T.format,et=T.type;return T.isCompressedTexture===!0||T.isVideoTexture===!0||B!==Hi&&B!==Gn&&(Kt.getTransfer(B)===ie?(Q!==Ze||et!==Rn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",B)),v}function Tt(T){return typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement?(c.width=T.naturalWidth||T.width,c.height=T.naturalHeight||T.height):typeof VideoFrame<"u"&&T instanceof VideoFrame?(c.width=T.displayWidth,c.height=T.displayHeight):(c.width=T.width,c.height=T.height),c}this.allocateTextureUnit=G,this.resetTextureUnits=X,this.setTexture2D=J,this.setTexture2DArray=Y,this.setTexture3D=rt,this.setTextureCube=W,this.rebindTextures=vt,this.setupRenderTarget=jt,this.updateRenderTargetMipmap=Ht,this.updateMultisampleRenderTarget=be,this.setupDepthRenderbuffer=it,this.setupFrameBufferTexture=st,this.useMultisampledRTT=Ft}function qg(s,t){function e(n,i=Gn){let r;const a=Kt.getTransfer(i);if(n===Rn)return s.UNSIGNED_BYTE;if(n===ya)return s.UNSIGNED_SHORT_4_4_4_4;if(n===Sa)return s.UNSIGNED_SHORT_5_5_5_1;if(n===Uc)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===Ic)return s.BYTE;if(n===Dc)return s.SHORT;if(n===fs)return s.UNSIGNED_SHORT;if(n===Ma)return s.INT;if(n===ci)return s.UNSIGNED_INT;if(n===mn)return s.FLOAT;if(n===ms)return s.HALF_FLOAT;if(n===Fc)return s.ALPHA;if(n===Nc)return s.RGB;if(n===Ze)return s.RGBA;if(n===Oc)return s.LUMINANCE;if(n===zc)return s.LUMINANCE_ALPHA;if(n===Ui)return s.DEPTH_COMPONENT;if(n===Gi)return s.DEPTH_STENCIL;if(n===Ea)return s.RED;if(n===ba)return s.RED_INTEGER;if(n===Bc)return s.RG;if(n===Ta)return s.RG_INTEGER;if(n===wa)return s.RGBA_INTEGER;if(n===tr||n===er||n===nr||n===ir)if(a===ie)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===tr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===er)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===nr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===ir)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===tr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===er)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===nr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===ir)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Oo||n===zo||n===Bo||n===ko)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Oo)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===zo)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Bo)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===ko)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Go||n===Ho||n===Vo)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Go||n===Ho)return a===ie?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Vo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Wo||n===Xo||n===qo||n===Yo||n===$o||n===Ko||n===Zo||n===jo||n===Jo||n===Qo||n===ta||n===ea||n===na||n===ia)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Wo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Xo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===qo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Yo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===$o)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Ko)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Zo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===jo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Jo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Qo)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===ta)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ea)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===na)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===ia)return a===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===sr||n===sa||n===ra)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===sr)return a===ie?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===sa)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===ra)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===kc||n===oa||n===aa||n===la)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===sr)return r.COMPRESSED_RED_RGTC1_EXT;if(n===oa)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===aa)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===la)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===ki?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:e}}const Yg={type:"move"};class ao{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Vn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Vn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new z,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new z),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Vn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new z,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new z),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let i=null,r=null,a=null;const o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(const _ of t.hand.values()){const m=e.getJointPose(_,n),d=this._getHandJoint(c,_);m!==null&&(d.matrix.fromArray(m.transform.matrix),d.matrix.decompose(d.position,d.rotation,d.scale),d.matrixWorldNeedsUpdate=!0,d.jointRadius=m.radius),d.visible=m!==null}const h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],f=h.position.distanceTo(u.position),p=.02,g=.005;c.inputState.pinching&&f>p+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&f<=p-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));o!==null&&(i=e.getPose(t.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(o.matrix.fromArray(i.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,i.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(i.linearVelocity)):o.hasLinearVelocity=!1,i.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(i.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Yg)))}return o!==null&&(o.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const n=new Vn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}}const $g=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Kg=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class Zg{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,n){if(this.texture===null){const i=new Re,r=t.properties.get(i);r.__webglTexture=e.texture,(e.depthNear!=n.depthNear||e.depthFar!=n.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,n=new gn({vertexShader:$g,fragmentShader:Kg,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Pt(new ze(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class jg extends Wi{constructor(t,e){super();const n=this;let i=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,u=null,f=null,p=null,g=null;const _=new Zg,m=e.getContextAttributes();let d=null,E=null;const S=[],b=[],I=new Zt;let C=null;const L=new en;L.viewport=new de;const N=new en;N.viewport=new de;const y=[L,N],x=new _f;let R=null,X=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(k){let j=S[k];return j===void 0&&(j=new ao,S[k]=j),j.getTargetRaySpace()},this.getControllerGrip=function(k){let j=S[k];return j===void 0&&(j=new ao,S[k]=j),j.getGripSpace()},this.getHand=function(k){let j=S[k];return j===void 0&&(j=new ao,S[k]=j),j.getHandSpace()};function G(k){const j=b.indexOf(k.inputSource);if(j===-1)return;const st=S[j];st!==void 0&&(st.update(k.inputSource,k.frame,c||a),st.dispatchEvent({type:k.type,data:k.inputSource}))}function q(){i.removeEventListener("select",G),i.removeEventListener("selectstart",G),i.removeEventListener("selectend",G),i.removeEventListener("squeeze",G),i.removeEventListener("squeezestart",G),i.removeEventListener("squeezeend",G),i.removeEventListener("end",q),i.removeEventListener("inputsourceschange",J);for(let k=0;k<S.length;k++){const j=b[k];j!==null&&(b[k]=null,S[k].disconnect(j))}R=null,X=null,_.reset(),t.setRenderTarget(d),p=null,f=null,u=null,i=null,E=null,ct.stop(),n.isPresenting=!1,t.setPixelRatio(C),t.setSize(I.width,I.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(k){r=k,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(k){o=k,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(k){c=k},this.getBaseLayer=function(){return f!==null?f:p},this.getBinding=function(){return u},this.getFrame=function(){return g},this.getSession=function(){return i},this.setSession=async function(k){if(i=k,i!==null){if(d=t.getRenderTarget(),i.addEventListener("select",G),i.addEventListener("selectstart",G),i.addEventListener("selectend",G),i.addEventListener("squeeze",G),i.addEventListener("squeezestart",G),i.addEventListener("squeezeend",G),i.addEventListener("end",q),i.addEventListener("inputsourceschange",J),m.xrCompatible!==!0&&await e.makeXRCompatible(),C=t.getPixelRatio(),t.getSize(I),i.renderState.layers===void 0){const j={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(i,e,j),i.updateRenderState({baseLayer:p}),t.setPixelRatio(1),t.setSize(p.framebufferWidth,p.framebufferHeight,!1),E=new hi(p.framebufferWidth,p.framebufferHeight,{format:Ze,type:Rn,colorSpace:t.outputColorSpace,stencilBuffer:m.stencil})}else{let j=null,st=null,K=null;m.depth&&(K=m.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,j=m.stencil?Gi:Ui,st=m.stencil?ki:ci);const nt={colorFormat:e.RGBA8,depthFormat:K,scaleFactor:r};u=new XRWebGLBinding(i,e),f=u.createProjectionLayer(nt),i.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),E=new hi(f.textureWidth,f.textureHeight,{format:Ze,type:Rn,depthTexture:new th(f.textureWidth,f.textureHeight,st,void 0,void 0,void 0,void 0,void 0,void 0,j),stencilBuffer:m.stencil,colorSpace:t.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}E.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await i.requestReferenceSpace(o),ct.setContext(i),ct.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function J(k){for(let j=0;j<k.removed.length;j++){const st=k.removed[j],K=b.indexOf(st);K>=0&&(b[K]=null,S[K].disconnect(st))}for(let j=0;j<k.added.length;j++){const st=k.added[j];let K=b.indexOf(st);if(K===-1){for(let it=0;it<S.length;it++)if(it>=b.length){b.push(st),K=it;break}else if(b[it]===null){b[it]=st,K=it;break}if(K===-1)break}const nt=S[K];nt&&nt.connect(st)}}const Y=new z,rt=new z;function W(k,j,st){Y.setFromMatrixPosition(j.matrixWorld),rt.setFromMatrixPosition(st.matrixWorld);const K=Y.distanceTo(rt),nt=j.projectionMatrix.elements,it=st.projectionMatrix.elements,vt=nt[14]/(nt[10]-1),jt=nt[14]/(nt[10]+1),Ht=(nt[9]+1)/nt[5],oe=(nt[9]-1)/nt[5],P=(nt[8]-1)/nt[0],be=(it[8]+1)/it[0],Gt=vt*P,Ft=vt*be,St=K/(-P+be),Jt=St*-P;if(j.matrixWorld.decompose(k.position,k.quaternion,k.scale),k.translateX(Jt),k.translateZ(St),k.matrixWorld.compose(k.position,k.quaternion,k.scale),k.matrixWorldInverse.copy(k.matrixWorld).invert(),nt[10]===-1)k.projectionMatrix.copy(j.projectionMatrix),k.projectionMatrixInverse.copy(j.projectionMatrixInverse);else{const Tt=vt+St,T=jt+St,v=Gt-Jt,B=Ft+(K-Jt),Q=Ht*jt/T*Tt,et=oe*jt/T*Tt;k.projectionMatrix.makePerspective(v,B,Q,et,Tt,T),k.projectionMatrixInverse.copy(k.projectionMatrix).invert()}}function ut(k,j){j===null?k.matrixWorld.copy(k.matrix):k.matrixWorld.multiplyMatrices(j.matrixWorld,k.matrix),k.matrixWorldInverse.copy(k.matrixWorld).invert()}this.updateCamera=function(k){if(i===null)return;let j=k.near,st=k.far;_.texture!==null&&(_.depthNear>0&&(j=_.depthNear),_.depthFar>0&&(st=_.depthFar)),x.near=N.near=L.near=j,x.far=N.far=L.far=st,(R!==x.near||X!==x.far)&&(i.updateRenderState({depthNear:x.near,depthFar:x.far}),R=x.near,X=x.far),L.layers.mask=k.layers.mask|2,N.layers.mask=k.layers.mask|4,x.layers.mask=L.layers.mask|N.layers.mask;const K=k.parent,nt=x.cameras;ut(x,K);for(let it=0;it<nt.length;it++)ut(nt[it],K);nt.length===2?W(x,L,N):x.projectionMatrix.copy(L.projectionMatrix),A(k,x,K)};function A(k,j,st){st===null?k.matrix.copy(j.matrixWorld):(k.matrix.copy(st.matrixWorld),k.matrix.invert(),k.matrix.multiply(j.matrixWorld)),k.matrix.decompose(k.position,k.quaternion,k.scale),k.updateMatrixWorld(!0),k.projectionMatrix.copy(j.projectionMatrix),k.projectionMatrixInverse.copy(j.projectionMatrixInverse),k.isPerspectiveCamera&&(k.fov=ca*2*Math.atan(1/k.projectionMatrix.elements[5]),k.zoom=1)}this.getCamera=function(){return x},this.getFoveation=function(){if(!(f===null&&p===null))return l},this.setFoveation=function(k){l=k,f!==null&&(f.fixedFoveation=k),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=k)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(x)};let U=null;function lt(k,j){if(h=j.getViewerPose(c||a),g=j,h!==null){const st=h.views;p!==null&&(t.setRenderTargetFramebuffer(E,p.framebuffer),t.setRenderTarget(E));let K=!1;st.length!==x.cameras.length&&(x.cameras.length=0,K=!0);for(let it=0;it<st.length;it++){const vt=st[it];let jt=null;if(p!==null)jt=p.getViewport(vt);else{const oe=u.getViewSubImage(f,vt);jt=oe.viewport,it===0&&(t.setRenderTargetTextures(E,oe.colorTexture,f.ignoreDepthValues?void 0:oe.depthStencilTexture),t.setRenderTarget(E))}let Ht=y[it];Ht===void 0&&(Ht=new en,Ht.layers.enable(it),Ht.viewport=new de,y[it]=Ht),Ht.matrix.fromArray(vt.transform.matrix),Ht.matrix.decompose(Ht.position,Ht.quaternion,Ht.scale),Ht.projectionMatrix.fromArray(vt.projectionMatrix),Ht.projectionMatrixInverse.copy(Ht.projectionMatrix).invert(),Ht.viewport.set(jt.x,jt.y,jt.width,jt.height),it===0&&(x.matrix.copy(Ht.matrix),x.matrix.decompose(x.position,x.quaternion,x.scale)),K===!0&&x.cameras.push(Ht)}const nt=i.enabledFeatures;if(nt&&nt.includes("depth-sensing")){const it=u.getDepthInformation(st[0]);it&&it.isValid&&it.texture&&_.init(t,it,i.renderState)}}for(let st=0;st<S.length;st++){const K=b[st],nt=S[st];K!==null&&nt!==void 0&&nt.update(K,j,c||a)}U&&U(k,j),j.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:j}),g=null}const ct=new eh;ct.setAnimationLoop(lt),this.setAnimationLoop=function(k){U=k},this.dispose=function(){}}}const ni=new Pn,Jg=new re;function Qg(s,t){function e(m,d){m.matrixAutoUpdate===!0&&m.updateMatrix(),d.value.copy(m.matrix)}function n(m,d){d.color.getRGB(m.fogColor.value,$c(s)),d.isFog?(m.fogNear.value=d.near,m.fogFar.value=d.far):d.isFogExp2&&(m.fogDensity.value=d.density)}function i(m,d,E,S,b){d.isMeshBasicMaterial||d.isMeshLambertMaterial?r(m,d):d.isMeshToonMaterial?(r(m,d),u(m,d)):d.isMeshPhongMaterial?(r(m,d),h(m,d)):d.isMeshStandardMaterial?(r(m,d),f(m,d),d.isMeshPhysicalMaterial&&p(m,d,b)):d.isMeshMatcapMaterial?(r(m,d),g(m,d)):d.isMeshDepthMaterial?r(m,d):d.isMeshDistanceMaterial?(r(m,d),_(m,d)):d.isMeshNormalMaterial?r(m,d):d.isLineBasicMaterial?(a(m,d),d.isLineDashedMaterial&&o(m,d)):d.isPointsMaterial?l(m,d,E,S):d.isSpriteMaterial?c(m,d):d.isShadowMaterial?(m.color.value.copy(d.color),m.opacity.value=d.opacity):d.isShaderMaterial&&(d.uniformsNeedUpdate=!1)}function r(m,d){m.opacity.value=d.opacity,d.color&&m.diffuse.value.copy(d.color),d.emissive&&m.emissive.value.copy(d.emissive).multiplyScalar(d.emissiveIntensity),d.map&&(m.map.value=d.map,e(d.map,m.mapTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.bumpMap&&(m.bumpMap.value=d.bumpMap,e(d.bumpMap,m.bumpMapTransform),m.bumpScale.value=d.bumpScale,d.side===Ge&&(m.bumpScale.value*=-1)),d.normalMap&&(m.normalMap.value=d.normalMap,e(d.normalMap,m.normalMapTransform),m.normalScale.value.copy(d.normalScale),d.side===Ge&&m.normalScale.value.negate()),d.displacementMap&&(m.displacementMap.value=d.displacementMap,e(d.displacementMap,m.displacementMapTransform),m.displacementScale.value=d.displacementScale,m.displacementBias.value=d.displacementBias),d.emissiveMap&&(m.emissiveMap.value=d.emissiveMap,e(d.emissiveMap,m.emissiveMapTransform)),d.specularMap&&(m.specularMap.value=d.specularMap,e(d.specularMap,m.specularMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest);const E=t.get(d),S=E.envMap,b=E.envMapRotation;S&&(m.envMap.value=S,ni.copy(b),ni.x*=-1,ni.y*=-1,ni.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(ni.y*=-1,ni.z*=-1),m.envMapRotation.value.setFromMatrix4(Jg.makeRotationFromEuler(ni)),m.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=d.reflectivity,m.ior.value=d.ior,m.refractionRatio.value=d.refractionRatio),d.lightMap&&(m.lightMap.value=d.lightMap,m.lightMapIntensity.value=d.lightMapIntensity,e(d.lightMap,m.lightMapTransform)),d.aoMap&&(m.aoMap.value=d.aoMap,m.aoMapIntensity.value=d.aoMapIntensity,e(d.aoMap,m.aoMapTransform))}function a(m,d){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,d.map&&(m.map.value=d.map,e(d.map,m.mapTransform))}function o(m,d){m.dashSize.value=d.dashSize,m.totalSize.value=d.dashSize+d.gapSize,m.scale.value=d.scale}function l(m,d,E,S){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,m.size.value=d.size*E,m.scale.value=S*.5,d.map&&(m.map.value=d.map,e(d.map,m.uvTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest)}function c(m,d){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,m.rotation.value=d.rotation,d.map&&(m.map.value=d.map,e(d.map,m.mapTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest)}function h(m,d){m.specular.value.copy(d.specular),m.shininess.value=Math.max(d.shininess,1e-4)}function u(m,d){d.gradientMap&&(m.gradientMap.value=d.gradientMap)}function f(m,d){m.metalness.value=d.metalness,d.metalnessMap&&(m.metalnessMap.value=d.metalnessMap,e(d.metalnessMap,m.metalnessMapTransform)),m.roughness.value=d.roughness,d.roughnessMap&&(m.roughnessMap.value=d.roughnessMap,e(d.roughnessMap,m.roughnessMapTransform)),d.envMap&&(m.envMapIntensity.value=d.envMapIntensity)}function p(m,d,E){m.ior.value=d.ior,d.sheen>0&&(m.sheenColor.value.copy(d.sheenColor).multiplyScalar(d.sheen),m.sheenRoughness.value=d.sheenRoughness,d.sheenColorMap&&(m.sheenColorMap.value=d.sheenColorMap,e(d.sheenColorMap,m.sheenColorMapTransform)),d.sheenRoughnessMap&&(m.sheenRoughnessMap.value=d.sheenRoughnessMap,e(d.sheenRoughnessMap,m.sheenRoughnessMapTransform))),d.clearcoat>0&&(m.clearcoat.value=d.clearcoat,m.clearcoatRoughness.value=d.clearcoatRoughness,d.clearcoatMap&&(m.clearcoatMap.value=d.clearcoatMap,e(d.clearcoatMap,m.clearcoatMapTransform)),d.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=d.clearcoatRoughnessMap,e(d.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),d.clearcoatNormalMap&&(m.clearcoatNormalMap.value=d.clearcoatNormalMap,e(d.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(d.clearcoatNormalScale),d.side===Ge&&m.clearcoatNormalScale.value.negate())),d.dispersion>0&&(m.dispersion.value=d.dispersion),d.iridescence>0&&(m.iridescence.value=d.iridescence,m.iridescenceIOR.value=d.iridescenceIOR,m.iridescenceThicknessMinimum.value=d.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=d.iridescenceThicknessRange[1],d.iridescenceMap&&(m.iridescenceMap.value=d.iridescenceMap,e(d.iridescenceMap,m.iridescenceMapTransform)),d.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=d.iridescenceThicknessMap,e(d.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),d.transmission>0&&(m.transmission.value=d.transmission,m.transmissionSamplerMap.value=E.texture,m.transmissionSamplerSize.value.set(E.width,E.height),d.transmissionMap&&(m.transmissionMap.value=d.transmissionMap,e(d.transmissionMap,m.transmissionMapTransform)),m.thickness.value=d.thickness,d.thicknessMap&&(m.thicknessMap.value=d.thicknessMap,e(d.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=d.attenuationDistance,m.attenuationColor.value.copy(d.attenuationColor)),d.anisotropy>0&&(m.anisotropyVector.value.set(d.anisotropy*Math.cos(d.anisotropyRotation),d.anisotropy*Math.sin(d.anisotropyRotation)),d.anisotropyMap&&(m.anisotropyMap.value=d.anisotropyMap,e(d.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=d.specularIntensity,m.specularColor.value.copy(d.specularColor),d.specularColorMap&&(m.specularColorMap.value=d.specularColorMap,e(d.specularColorMap,m.specularColorMapTransform)),d.specularIntensityMap&&(m.specularIntensityMap.value=d.specularIntensityMap,e(d.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,d){d.matcap&&(m.matcap.value=d.matcap)}function _(m,d){const E=t.get(d).light;m.referencePosition.value.setFromMatrixPosition(E.matrixWorld),m.nearDistance.value=E.shadow.camera.near,m.farDistance.value=E.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function t0(s,t,e,n){let i={},r={},a=[];const o=s.getParameter(s.MAX_UNIFORM_BUFFER_BINDINGS);function l(E,S){const b=S.program;n.uniformBlockBinding(E,b)}function c(E,S){let b=i[E.id];b===void 0&&(g(E),b=h(E),i[E.id]=b,E.addEventListener("dispose",m));const I=S.program;n.updateUBOMapping(E,I);const C=t.render.frame;r[E.id]!==C&&(f(E),r[E.id]=C)}function h(E){const S=u();E.__bindingPointIndex=S;const b=s.createBuffer(),I=E.__size,C=E.usage;return s.bindBuffer(s.UNIFORM_BUFFER,b),s.bufferData(s.UNIFORM_BUFFER,I,C),s.bindBuffer(s.UNIFORM_BUFFER,null),s.bindBufferBase(s.UNIFORM_BUFFER,S,b),b}function u(){for(let E=0;E<o;E++)if(a.indexOf(E)===-1)return a.push(E),E;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(E){const S=i[E.id],b=E.uniforms,I=E.__cache;s.bindBuffer(s.UNIFORM_BUFFER,S);for(let C=0,L=b.length;C<L;C++){const N=Array.isArray(b[C])?b[C]:[b[C]];for(let y=0,x=N.length;y<x;y++){const R=N[y];if(p(R,C,y,I)===!0){const X=R.__offset,G=Array.isArray(R.value)?R.value:[R.value];let q=0;for(let J=0;J<G.length;J++){const Y=G[J],rt=_(Y);typeof Y=="number"||typeof Y=="boolean"?(R.__data[0]=Y,s.bufferSubData(s.UNIFORM_BUFFER,X+q,R.__data)):Y.isMatrix3?(R.__data[0]=Y.elements[0],R.__data[1]=Y.elements[1],R.__data[2]=Y.elements[2],R.__data[3]=0,R.__data[4]=Y.elements[3],R.__data[5]=Y.elements[4],R.__data[6]=Y.elements[5],R.__data[7]=0,R.__data[8]=Y.elements[6],R.__data[9]=Y.elements[7],R.__data[10]=Y.elements[8],R.__data[11]=0):(Y.toArray(R.__data,q),q+=rt.storage/Float32Array.BYTES_PER_ELEMENT)}s.bufferSubData(s.UNIFORM_BUFFER,X,R.__data)}}}s.bindBuffer(s.UNIFORM_BUFFER,null)}function p(E,S,b,I){const C=E.value,L=S+"_"+b;if(I[L]===void 0)return typeof C=="number"||typeof C=="boolean"?I[L]=C:I[L]=C.clone(),!0;{const N=I[L];if(typeof C=="number"||typeof C=="boolean"){if(N!==C)return I[L]=C,!0}else if(N.equals(C)===!1)return N.copy(C),!0}return!1}function g(E){const S=E.uniforms;let b=0;const I=16;for(let L=0,N=S.length;L<N;L++){const y=Array.isArray(S[L])?S[L]:[S[L]];for(let x=0,R=y.length;x<R;x++){const X=y[x],G=Array.isArray(X.value)?X.value:[X.value];for(let q=0,J=G.length;q<J;q++){const Y=G[q],rt=_(Y),W=b%I,ut=W%rt.boundary,A=W+ut;b+=ut,A!==0&&I-A<rt.storage&&(b+=I-A),X.__data=new Float32Array(rt.storage/Float32Array.BYTES_PER_ELEMENT),X.__offset=b,b+=rt.storage}}}const C=b%I;return C>0&&(b+=I-C),E.__size=b,E.__cache={},this}function _(E){const S={boundary:0,storage:0};return typeof E=="number"||typeof E=="boolean"?(S.boundary=4,S.storage=4):E.isVector2?(S.boundary=8,S.storage=8):E.isVector3||E.isColor?(S.boundary=16,S.storage=12):E.isVector4?(S.boundary=16,S.storage=16):E.isMatrix3?(S.boundary=48,S.storage=48):E.isMatrix4?(S.boundary=64,S.storage=64):E.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",E),S}function m(E){const S=E.target;S.removeEventListener("dispose",m);const b=a.indexOf(S.__bindingPointIndex);a.splice(b,1),s.deleteBuffer(i[S.id]),delete i[S.id],delete r[S.id]}function d(){for(const E in i)s.deleteBuffer(i[E]);a=[],i={},r={}}return{bind:l,update:c,dispose:d}}class e0{constructor(t={}){const{canvas:e=Iu(),context:n=null,depth:i=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=a;const g=new Uint32Array(4),_=new Int32Array(4);let m=null,d=null;const E=[],S=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=ue,this.toneMapping=qn,this.toneMappingExposure=1;const b=this;let I=!1,C=0,L=0,N=null,y=-1,x=null;const R=new de,X=new de;let G=null;const q=new Lt(0);let J=0,Y=e.width,rt=e.height,W=1,ut=null,A=null;const U=new de(0,0,Y,rt),lt=new de(0,0,Y,rt);let ct=!1;const k=new Jc;let j=!1,st=!1;const K=new re,nt=new re,it=new z,vt=new de,jt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Ht=!1;function oe(){return N===null?W:1}let P=n;function be(M,F){return e.getContext(M,F)}try{const M={alpha:!0,depth:i,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${xa}`),e.addEventListener("webglcontextlost",tt,!1),e.addEventListener("webglcontextrestored",gt,!1),e.addEventListener("webglcontextcreationerror",mt,!1),P===null){const F="webgl2";if(P=be(F,M),P===null)throw be(F)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(M){throw console.error("THREE.WebGLRenderer: "+M.message),M}let Gt,Ft,St,Jt,Tt,T,v,B,Q,et,Z,bt,ft,xt,Xt,at,Mt,Rt,It,yt,Wt,Bt,ae,D;function dt(){Gt=new hm(P),Gt.init(),Bt=new qg(P,Gt),Ft=new sm(P,Gt,t,Bt),St=new Wg(P,Gt),Ft.reverseDepthBuffer&&f&&St.buffers.depth.setReversed(!0),Jt=new dm(P),Tt=new Lg,T=new Xg(P,Gt,St,Tt,Ft,Bt,Jt),v=new om(b),B=new cm(b),Q=new Mf(P),ae=new nm(P,Q),et=new um(P,Q,Jt,ae),Z=new mm(P,et,Q,Jt),It=new pm(P,Ft,T),at=new rm(Tt),bt=new Pg(b,v,B,Gt,Ft,ae,at),ft=new Qg(b,Tt),xt=new Dg,Xt=new Bg(Gt),Rt=new em(b,v,B,St,Z,p,l),Mt=new Hg(b,Z,Ft),D=new t0(P,Jt,Ft,St),yt=new im(P,Gt,Jt),Wt=new fm(P,Gt,Jt),Jt.programs=bt.programs,b.capabilities=Ft,b.extensions=Gt,b.properties=Tt,b.renderLists=xt,b.shadowMap=Mt,b.state=St,b.info=Jt}dt();const $=new jg(b,P);this.xr=$,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){const M=Gt.get("WEBGL_lose_context");M&&M.loseContext()},this.forceContextRestore=function(){const M=Gt.get("WEBGL_lose_context");M&&M.restoreContext()},this.getPixelRatio=function(){return W},this.setPixelRatio=function(M){M!==void 0&&(W=M,this.setSize(Y,rt,!1))},this.getSize=function(M){return M.set(Y,rt)},this.setSize=function(M,F,H=!0){if($.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}Y=M,rt=F,e.width=Math.floor(M*W),e.height=Math.floor(F*W),H===!0&&(e.style.width=M+"px",e.style.height=F+"px"),this.setViewport(0,0,M,F)},this.getDrawingBufferSize=function(M){return M.set(Y*W,rt*W).floor()},this.setDrawingBufferSize=function(M,F,H){Y=M,rt=F,W=H,e.width=Math.floor(M*H),e.height=Math.floor(F*H),this.setViewport(0,0,M,F)},this.getCurrentViewport=function(M){return M.copy(R)},this.getViewport=function(M){return M.copy(U)},this.setViewport=function(M,F,H,V){M.isVector4?U.set(M.x,M.y,M.z,M.w):U.set(M,F,H,V),St.viewport(R.copy(U).multiplyScalar(W).round())},this.getScissor=function(M){return M.copy(lt)},this.setScissor=function(M,F,H,V){M.isVector4?lt.set(M.x,M.y,M.z,M.w):lt.set(M,F,H,V),St.scissor(X.copy(lt).multiplyScalar(W).round())},this.getScissorTest=function(){return ct},this.setScissorTest=function(M){St.setScissorTest(ct=M)},this.setOpaqueSort=function(M){ut=M},this.setTransparentSort=function(M){A=M},this.getClearColor=function(M){return M.copy(Rt.getClearColor())},this.setClearColor=function(){Rt.setClearColor.apply(Rt,arguments)},this.getClearAlpha=function(){return Rt.getClearAlpha()},this.setClearAlpha=function(){Rt.setClearAlpha.apply(Rt,arguments)},this.clear=function(M=!0,F=!0,H=!0){let V=0;if(M){let O=!1;if(N!==null){const ot=N.texture.format;O=ot===wa||ot===Ta||ot===ba}if(O){const ot=N.texture.type,pt=ot===Rn||ot===ci||ot===fs||ot===ki||ot===ya||ot===Sa,_t=Rt.getClearColor(),Et=Rt.getClearAlpha(),Dt=_t.r,Ut=_t.g,At=_t.b;pt?(g[0]=Dt,g[1]=Ut,g[2]=At,g[3]=Et,P.clearBufferuiv(P.COLOR,0,g)):(_[0]=Dt,_[1]=Ut,_[2]=At,_[3]=Et,P.clearBufferiv(P.COLOR,0,_))}else V|=P.COLOR_BUFFER_BIT}F&&(V|=P.DEPTH_BUFFER_BIT),H&&(V|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),P.clear(V)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",tt,!1),e.removeEventListener("webglcontextrestored",gt,!1),e.removeEventListener("webglcontextcreationerror",mt,!1),Rt.dispose(),xt.dispose(),Xt.dispose(),Tt.dispose(),v.dispose(),B.dispose(),Z.dispose(),ae.dispose(),D.dispose(),bt.dispose(),$.dispose(),$.removeEventListener("sessionstart",Na),$.removeEventListener("sessionend",Oa),Kn.stop()};function tt(M){M.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),I=!0}function gt(){console.log("THREE.WebGLRenderer: Context Restored."),I=!1;const M=Jt.autoReset,F=Mt.enabled,H=Mt.autoUpdate,V=Mt.needsUpdate,O=Mt.type;dt(),Jt.autoReset=M,Mt.enabled=F,Mt.autoUpdate=H,Mt.needsUpdate=V,Mt.type=O}function mt(M){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",M.statusMessage)}function Ot(M){const F=M.target;F.removeEventListener("dispose",Ot),pe(F)}function pe(M){Le(M),Tt.remove(M)}function Le(M){const F=Tt.get(M).programs;F!==void 0&&(F.forEach(function(H){bt.releaseProgram(H)}),M.isShaderMaterial&&bt.releaseShaderCache(M))}this.renderBufferDirect=function(M,F,H,V,O,ot){F===null&&(F=jt);const pt=O.isMesh&&O.matrixWorld.determinant()<0,_t=dh(M,F,H,V,O);St.setMaterial(V,pt);let Et=H.index,Dt=1;if(V.wireframe===!0){if(Et=et.getWireframeAttribute(H),Et===void 0)return;Dt=2}const Ut=H.drawRange,At=H.attributes.position;let qt=Ut.start*Dt,Qt=(Ut.start+Ut.count)*Dt;ot!==null&&(qt=Math.max(qt,ot.start*Dt),Qt=Math.min(Qt,(ot.start+ot.count)*Dt)),Et!==null?(qt=Math.max(qt,0),Qt=Math.min(Qt,Et.count)):At!=null&&(qt=Math.max(qt,0),Qt=Math.min(Qt,At.count));const xe=Qt-qt;if(xe<0||xe===1/0)return;ae.setup(O,V,_t,H,Et);let me,$t=yt;if(Et!==null&&(me=Q.get(Et),$t=Wt,$t.setIndex(me)),O.isMesh)V.wireframe===!0?(St.setLineWidth(V.wireframeLinewidth*oe()),$t.setMode(P.LINES)):$t.setMode(P.TRIANGLES);else if(O.isLine){let Ct=V.linewidth;Ct===void 0&&(Ct=1),St.setLineWidth(Ct*oe()),O.isLineSegments?$t.setMode(P.LINES):O.isLineLoop?$t.setMode(P.LINE_LOOP):$t.setMode(P.LINE_STRIP)}else O.isPoints?$t.setMode(P.POINTS):O.isSprite&&$t.setMode(P.TRIANGLES);if(O.isBatchedMesh)if(O._multiDrawInstances!==null)$t.renderMultiDrawInstances(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount,O._multiDrawInstances);else if(Gt.get("WEBGL_multi_draw"))$t.renderMultiDraw(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount);else{const Ct=O._multiDrawStarts,we=O._multiDrawCounts,te=O._multiDrawCount,sn=Et?Q.get(Et).bytesPerElement:1,fi=Tt.get(V).currentProgram.getUniforms();for(let We=0;We<te;We++)fi.setValue(P,"_gl_DrawID",We),$t.render(Ct[We]/sn,we[We])}else if(O.isInstancedMesh)$t.renderInstances(qt,xe,O.count);else if(H.isInstancedBufferGeometry){const Ct=H._maxInstanceCount!==void 0?H._maxInstanceCount:1/0,we=Math.min(H.instanceCount,Ct);$t.renderInstances(qt,xe,we)}else $t.render(qt,xe)};function ee(M,F,H){M.transparent===!0&&M.side===se&&M.forceSinglePass===!1?(M.side=Ge,M.needsUpdate=!0,Ss(M,F,H),M.side=Cn,M.needsUpdate=!0,Ss(M,F,H),M.side=se):Ss(M,F,H)}this.compile=function(M,F,H=null){H===null&&(H=M),d=Xt.get(H),d.init(F),S.push(d),H.traverseVisible(function(O){O.isLight&&O.layers.test(F.layers)&&(d.pushLight(O),O.castShadow&&d.pushShadow(O))}),M!==H&&M.traverseVisible(function(O){O.isLight&&O.layers.test(F.layers)&&(d.pushLight(O),O.castShadow&&d.pushShadow(O))}),d.setupLights();const V=new Set;return M.traverse(function(O){if(!(O.isMesh||O.isPoints||O.isLine||O.isSprite))return;const ot=O.material;if(ot)if(Array.isArray(ot))for(let pt=0;pt<ot.length;pt++){const _t=ot[pt];ee(_t,H,O),V.add(_t)}else ee(ot,H,O),V.add(ot)}),S.pop(),d=null,V},this.compileAsync=function(M,F,H=null){const V=this.compile(M,F,H);return new Promise(O=>{function ot(){if(V.forEach(function(pt){Tt.get(pt).currentProgram.isReady()&&V.delete(pt)}),V.size===0){O(M);return}setTimeout(ot,10)}Gt.get("KHR_parallel_shader_compile")!==null?ot():setTimeout(ot,10)})};let nn=null;function _n(M){nn&&nn(M)}function Na(){Kn.stop()}function Oa(){Kn.start()}const Kn=new eh;Kn.setAnimationLoop(_n),typeof self<"u"&&Kn.setContext(self),this.setAnimationLoop=function(M){nn=M,$.setAnimationLoop(M),M===null?Kn.stop():Kn.start()},$.addEventListener("sessionstart",Na),$.addEventListener("sessionend",Oa),this.render=function(M,F){if(F!==void 0&&F.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(I===!0)return;if(M.matrixWorldAutoUpdate===!0&&M.updateMatrixWorld(),F.parent===null&&F.matrixWorldAutoUpdate===!0&&F.updateMatrixWorld(),$.enabled===!0&&$.isPresenting===!0&&($.cameraAutoUpdate===!0&&$.updateCamera(F),F=$.getCamera()),M.isScene===!0&&M.onBeforeRender(b,M,F,N),d=Xt.get(M,S.length),d.init(F),S.push(d),nt.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse),k.setFromProjectionMatrix(nt),st=this.localClippingEnabled,j=at.init(this.clippingPlanes,st),m=xt.get(M,E.length),m.init(),E.push(m),$.enabled===!0&&$.isPresenting===!0){const ot=b.xr.getDepthSensingMesh();ot!==null&&Mr(ot,F,-1/0,b.sortObjects)}Mr(M,F,0,b.sortObjects),m.finish(),b.sortObjects===!0&&m.sort(ut,A),Ht=$.enabled===!1||$.isPresenting===!1||$.hasDepthSensing()===!1,Ht&&Rt.addToRenderList(m,M),this.info.render.frame++,j===!0&&at.beginShadows();const H=d.state.shadowsArray;Mt.render(H,M,F),j===!0&&at.endShadows(),this.info.autoReset===!0&&this.info.reset();const V=m.opaque,O=m.transmissive;if(d.setupLights(),F.isArrayCamera){const ot=F.cameras;if(O.length>0)for(let pt=0,_t=ot.length;pt<_t;pt++){const Et=ot[pt];Ba(V,O,M,Et)}Ht&&Rt.render(M);for(let pt=0,_t=ot.length;pt<_t;pt++){const Et=ot[pt];za(m,M,Et,Et.viewport)}}else O.length>0&&Ba(V,O,M,F),Ht&&Rt.render(M),za(m,M,F);N!==null&&(T.updateMultisampleRenderTarget(N),T.updateRenderTargetMipmap(N)),M.isScene===!0&&M.onAfterRender(b,M,F),ae.resetDefaultState(),y=-1,x=null,S.pop(),S.length>0?(d=S[S.length-1],j===!0&&at.setGlobalState(b.clippingPlanes,d.state.camera)):d=null,E.pop(),E.length>0?m=E[E.length-1]:m=null};function Mr(M,F,H,V){if(M.visible===!1)return;if(M.layers.test(F.layers)){if(M.isGroup)H=M.renderOrder;else if(M.isLOD)M.autoUpdate===!0&&M.update(F);else if(M.isLight)d.pushLight(M),M.castShadow&&d.pushShadow(M);else if(M.isSprite){if(!M.frustumCulled||k.intersectsSprite(M)){V&&vt.setFromMatrixPosition(M.matrixWorld).applyMatrix4(nt);const pt=Z.update(M),_t=M.material;_t.visible&&m.push(M,pt,_t,H,vt.z,null)}}else if((M.isMesh||M.isLine||M.isPoints)&&(!M.frustumCulled||k.intersectsObject(M))){const pt=Z.update(M),_t=M.material;if(V&&(M.boundingSphere!==void 0?(M.boundingSphere===null&&M.computeBoundingSphere(),vt.copy(M.boundingSphere.center)):(pt.boundingSphere===null&&pt.computeBoundingSphere(),vt.copy(pt.boundingSphere.center)),vt.applyMatrix4(M.matrixWorld).applyMatrix4(nt)),Array.isArray(_t)){const Et=pt.groups;for(let Dt=0,Ut=Et.length;Dt<Ut;Dt++){const At=Et[Dt],qt=_t[At.materialIndex];qt&&qt.visible&&m.push(M,pt,qt,H,vt.z,At)}}else _t.visible&&m.push(M,pt,_t,H,vt.z,null)}}const ot=M.children;for(let pt=0,_t=ot.length;pt<_t;pt++)Mr(ot[pt],F,H,V)}function za(M,F,H,V){const O=M.opaque,ot=M.transmissive,pt=M.transparent;d.setupLightsView(H),j===!0&&at.setGlobalState(b.clippingPlanes,H),V&&St.viewport(R.copy(V)),O.length>0&&ys(O,F,H),ot.length>0&&ys(ot,F,H),pt.length>0&&ys(pt,F,H),St.buffers.depth.setTest(!0),St.buffers.depth.setMask(!0),St.buffers.color.setMask(!0),St.setPolygonOffset(!1)}function Ba(M,F,H,V){if((H.isScene===!0?H.overrideMaterial:null)!==null)return;d.state.transmissionRenderTarget[V.id]===void 0&&(d.state.transmissionRenderTarget[V.id]=new hi(1,1,{generateMipmaps:!0,type:Gt.has("EXT_color_buffer_half_float")||Gt.has("EXT_color_buffer_float")?ms:Rn,minFilter:pn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Kt.workingColorSpace}));const ot=d.state.transmissionRenderTarget[V.id],pt=V.viewport||R;ot.setSize(pt.z,pt.w);const _t=b.getRenderTarget();b.setRenderTarget(ot),b.getClearColor(q),J=b.getClearAlpha(),J<1&&b.setClearColor(16777215,.5),b.clear(),Ht&&Rt.render(H);const Et=b.toneMapping;b.toneMapping=qn;const Dt=V.viewport;if(V.viewport!==void 0&&(V.viewport=void 0),d.setupLightsView(V),j===!0&&at.setGlobalState(b.clippingPlanes,V),ys(M,H,V),T.updateMultisampleRenderTarget(ot),T.updateRenderTargetMipmap(ot),Gt.has("WEBGL_multisampled_render_to_texture")===!1){let Ut=!1;for(let At=0,qt=F.length;At<qt;At++){const Qt=F[At],xe=Qt.object,me=Qt.geometry,$t=Qt.material,Ct=Qt.group;if($t.side===se&&xe.layers.test(V.layers)){const we=$t.side;$t.side=Ge,$t.needsUpdate=!0,ka(xe,H,V,me,$t,Ct),$t.side=we,$t.needsUpdate=!0,Ut=!0}}Ut===!0&&(T.updateMultisampleRenderTarget(ot),T.updateRenderTargetMipmap(ot))}b.setRenderTarget(_t),b.setClearColor(q,J),Dt!==void 0&&(V.viewport=Dt),b.toneMapping=Et}function ys(M,F,H){const V=F.isScene===!0?F.overrideMaterial:null;for(let O=0,ot=M.length;O<ot;O++){const pt=M[O],_t=pt.object,Et=pt.geometry,Dt=V===null?pt.material:V,Ut=pt.group;_t.layers.test(H.layers)&&ka(_t,F,H,Et,Dt,Ut)}}function ka(M,F,H,V,O,ot){M.onBeforeRender(b,F,H,V,O,ot),M.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse,M.matrixWorld),M.normalMatrix.getNormalMatrix(M.modelViewMatrix),O.onBeforeRender(b,F,H,V,M,ot),O.transparent===!0&&O.side===se&&O.forceSinglePass===!1?(O.side=Ge,O.needsUpdate=!0,b.renderBufferDirect(H,F,V,O,M,ot),O.side=Cn,O.needsUpdate=!0,b.renderBufferDirect(H,F,V,O,M,ot),O.side=se):b.renderBufferDirect(H,F,V,O,M,ot),M.onAfterRender(b,F,H,V,O,ot)}function Ss(M,F,H){F.isScene!==!0&&(F=jt);const V=Tt.get(M),O=d.state.lights,ot=d.state.shadowsArray,pt=O.state.version,_t=bt.getParameters(M,O.state,ot,F,H),Et=bt.getProgramCacheKey(_t);let Dt=V.programs;V.environment=M.isMeshStandardMaterial?F.environment:null,V.fog=F.fog,V.envMap=(M.isMeshStandardMaterial?B:v).get(M.envMap||V.environment),V.envMapRotation=V.environment!==null&&M.envMap===null?F.environmentRotation:M.envMapRotation,Dt===void 0&&(M.addEventListener("dispose",Ot),Dt=new Map,V.programs=Dt);let Ut=Dt.get(Et);if(Ut!==void 0){if(V.currentProgram===Ut&&V.lightsStateVersion===pt)return Ha(M,_t),Ut}else _t.uniforms=bt.getUniforms(M),M.onBeforeCompile(_t,b),Ut=bt.acquireProgram(_t,Et),Dt.set(Et,Ut),V.uniforms=_t.uniforms;const At=V.uniforms;return(!M.isShaderMaterial&&!M.isRawShaderMaterial||M.clipping===!0)&&(At.clippingPlanes=at.uniform),Ha(M,_t),V.needsLights=mh(M),V.lightsStateVersion=pt,V.needsLights&&(At.ambientLightColor.value=O.state.ambient,At.lightProbe.value=O.state.probe,At.directionalLights.value=O.state.directional,At.directionalLightShadows.value=O.state.directionalShadow,At.spotLights.value=O.state.spot,At.spotLightShadows.value=O.state.spotShadow,At.rectAreaLights.value=O.state.rectArea,At.ltc_1.value=O.state.rectAreaLTC1,At.ltc_2.value=O.state.rectAreaLTC2,At.pointLights.value=O.state.point,At.pointLightShadows.value=O.state.pointShadow,At.hemisphereLights.value=O.state.hemi,At.directionalShadowMap.value=O.state.directionalShadowMap,At.directionalShadowMatrix.value=O.state.directionalShadowMatrix,At.spotShadowMap.value=O.state.spotShadowMap,At.spotLightMatrix.value=O.state.spotLightMatrix,At.spotLightMap.value=O.state.spotLightMap,At.pointShadowMap.value=O.state.pointShadowMap,At.pointShadowMatrix.value=O.state.pointShadowMatrix),V.currentProgram=Ut,V.uniformsList=null,Ut}function Ga(M){if(M.uniformsList===null){const F=M.currentProgram.getUniforms();M.uniformsList=rr.seqWithValue(F.seq,M.uniforms)}return M.uniformsList}function Ha(M,F){const H=Tt.get(M);H.outputColorSpace=F.outputColorSpace,H.batching=F.batching,H.batchingColor=F.batchingColor,H.instancing=F.instancing,H.instancingColor=F.instancingColor,H.instancingMorph=F.instancingMorph,H.skinning=F.skinning,H.morphTargets=F.morphTargets,H.morphNormals=F.morphNormals,H.morphColors=F.morphColors,H.morphTargetsCount=F.morphTargetsCount,H.numClippingPlanes=F.numClippingPlanes,H.numIntersection=F.numClipIntersection,H.vertexAlphas=F.vertexAlphas,H.vertexTangents=F.vertexTangents,H.toneMapping=F.toneMapping}function dh(M,F,H,V,O){F.isScene!==!0&&(F=jt),T.resetTextureUnits();const ot=F.fog,pt=V.isMeshStandardMaterial?F.environment:null,_t=N===null?b.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:Hi,Et=(V.isMeshStandardMaterial?B:v).get(V.envMap||pt),Dt=V.vertexColors===!0&&!!H.attributes.color&&H.attributes.color.itemSize===4,Ut=!!H.attributes.tangent&&(!!V.normalMap||V.anisotropy>0),At=!!H.morphAttributes.position,qt=!!H.morphAttributes.normal,Qt=!!H.morphAttributes.color;let xe=qn;V.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(xe=b.toneMapping);const me=H.morphAttributes.position||H.morphAttributes.normal||H.morphAttributes.color,$t=me!==void 0?me.length:0,Ct=Tt.get(V),we=d.state.lights;if(j===!0&&(st===!0||M!==x)){const Ne=M===x&&V.id===y;at.setState(V,M,Ne)}let te=!1;V.version===Ct.__version?(Ct.needsLights&&Ct.lightsStateVersion!==we.state.version||Ct.outputColorSpace!==_t||O.isBatchedMesh&&Ct.batching===!1||!O.isBatchedMesh&&Ct.batching===!0||O.isBatchedMesh&&Ct.batchingColor===!0&&O.colorTexture===null||O.isBatchedMesh&&Ct.batchingColor===!1&&O.colorTexture!==null||O.isInstancedMesh&&Ct.instancing===!1||!O.isInstancedMesh&&Ct.instancing===!0||O.isSkinnedMesh&&Ct.skinning===!1||!O.isSkinnedMesh&&Ct.skinning===!0||O.isInstancedMesh&&Ct.instancingColor===!0&&O.instanceColor===null||O.isInstancedMesh&&Ct.instancingColor===!1&&O.instanceColor!==null||O.isInstancedMesh&&Ct.instancingMorph===!0&&O.morphTexture===null||O.isInstancedMesh&&Ct.instancingMorph===!1&&O.morphTexture!==null||Ct.envMap!==Et||V.fog===!0&&Ct.fog!==ot||Ct.numClippingPlanes!==void 0&&(Ct.numClippingPlanes!==at.numPlanes||Ct.numIntersection!==at.numIntersection)||Ct.vertexAlphas!==Dt||Ct.vertexTangents!==Ut||Ct.morphTargets!==At||Ct.morphNormals!==qt||Ct.morphColors!==Qt||Ct.toneMapping!==xe||Ct.morphTargetsCount!==$t)&&(te=!0):(te=!0,Ct.__version=V.version);let sn=Ct.currentProgram;te===!0&&(sn=Ss(V,F,O));let fi=!1,We=!1,Yi=!1;const fe=sn.getUniforms(),Je=Ct.uniforms;if(St.useProgram(sn.program)&&(fi=!0,We=!0,Yi=!0),V.id!==y&&(y=V.id,We=!0),fi||x!==M){St.buffers.depth.getReversed()?(K.copy(M.projectionMatrix),Uu(K),Fu(K),fe.setValue(P,"projectionMatrix",K)):fe.setValue(P,"projectionMatrix",M.projectionMatrix),fe.setValue(P,"viewMatrix",M.matrixWorldInverse);const Be=fe.map.cameraPosition;Be!==void 0&&Be.setValue(P,it.setFromMatrixPosition(M.matrixWorld)),Ft.logarithmicDepthBuffer&&fe.setValue(P,"logDepthBufFC",2/(Math.log(M.far+1)/Math.LN2)),(V.isMeshPhongMaterial||V.isMeshToonMaterial||V.isMeshLambertMaterial||V.isMeshBasicMaterial||V.isMeshStandardMaterial||V.isShaderMaterial)&&fe.setValue(P,"isOrthographic",M.isOrthographicCamera===!0),x!==M&&(x=M,We=!0,Yi=!0)}if(O.isSkinnedMesh){fe.setOptional(P,O,"bindMatrix"),fe.setOptional(P,O,"bindMatrixInverse");const Ne=O.skeleton;Ne&&(Ne.boneTexture===null&&Ne.computeBoneTexture(),fe.setValue(P,"boneTexture",Ne.boneTexture,T))}O.isBatchedMesh&&(fe.setOptional(P,O,"batchingTexture"),fe.setValue(P,"batchingTexture",O._matricesTexture,T),fe.setOptional(P,O,"batchingIdTexture"),fe.setValue(P,"batchingIdTexture",O._indirectTexture,T),fe.setOptional(P,O,"batchingColorTexture"),O._colorsTexture!==null&&fe.setValue(P,"batchingColorTexture",O._colorsTexture,T));const Qe=H.morphAttributes;if((Qe.position!==void 0||Qe.normal!==void 0||Qe.color!==void 0)&&It.update(O,H,sn),(We||Ct.receiveShadow!==O.receiveShadow)&&(Ct.receiveShadow=O.receiveShadow,fe.setValue(P,"receiveShadow",O.receiveShadow)),V.isMeshGouraudMaterial&&V.envMap!==null&&(Je.envMap.value=Et,Je.flipEnvMap.value=Et.isCubeTexture&&Et.isRenderTargetTexture===!1?-1:1),V.isMeshStandardMaterial&&V.envMap===null&&F.environment!==null&&(Je.envMapIntensity.value=F.environmentIntensity),We&&(fe.setValue(P,"toneMappingExposure",b.toneMappingExposure),Ct.needsLights&&ph(Je,Yi),ot&&V.fog===!0&&ft.refreshFogUniforms(Je,ot),ft.refreshMaterialUniforms(Je,V,W,rt,d.state.transmissionRenderTarget[M.id]),rr.upload(P,Ga(Ct),Je,T)),V.isShaderMaterial&&V.uniformsNeedUpdate===!0&&(rr.upload(P,Ga(Ct),Je,T),V.uniformsNeedUpdate=!1),V.isSpriteMaterial&&fe.setValue(P,"center",O.center),fe.setValue(P,"modelViewMatrix",O.modelViewMatrix),fe.setValue(P,"normalMatrix",O.normalMatrix),fe.setValue(P,"modelMatrix",O.matrixWorld),V.isShaderMaterial||V.isRawShaderMaterial){const Ne=V.uniformsGroups;for(let Be=0,yr=Ne.length;Be<yr;Be++){const Zn=Ne[Be];D.update(Zn,sn),D.bind(Zn,sn)}}return sn}function ph(M,F){M.ambientLightColor.needsUpdate=F,M.lightProbe.needsUpdate=F,M.directionalLights.needsUpdate=F,M.directionalLightShadows.needsUpdate=F,M.pointLights.needsUpdate=F,M.pointLightShadows.needsUpdate=F,M.spotLights.needsUpdate=F,M.spotLightShadows.needsUpdate=F,M.rectAreaLights.needsUpdate=F,M.hemisphereLights.needsUpdate=F}function mh(M){return M.isMeshLambertMaterial||M.isMeshToonMaterial||M.isMeshPhongMaterial||M.isMeshStandardMaterial||M.isShadowMaterial||M.isShaderMaterial&&M.lights===!0}this.getActiveCubeFace=function(){return C},this.getActiveMipmapLevel=function(){return L},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(M,F,H){Tt.get(M.texture).__webglTexture=F,Tt.get(M.depthTexture).__webglTexture=H;const V=Tt.get(M);V.__hasExternalTextures=!0,V.__autoAllocateDepthBuffer=H===void 0,V.__autoAllocateDepthBuffer||Gt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),V.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(M,F){const H=Tt.get(M);H.__webglFramebuffer=F,H.__useDefaultFramebuffer=F===void 0},this.setRenderTarget=function(M,F=0,H=0){N=M,C=F,L=H;let V=!0,O=null,ot=!1,pt=!1;if(M){const Et=Tt.get(M);if(Et.__useDefaultFramebuffer!==void 0)St.bindFramebuffer(P.FRAMEBUFFER,null),V=!1;else if(Et.__webglFramebuffer===void 0)T.setupRenderTarget(M);else if(Et.__hasExternalTextures)T.rebindTextures(M,Tt.get(M.texture).__webglTexture,Tt.get(M.depthTexture).__webglTexture);else if(M.depthBuffer){const At=M.depthTexture;if(Et.__boundDepthTexture!==At){if(At!==null&&Tt.has(At)&&(M.width!==At.image.width||M.height!==At.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");T.setupDepthRenderbuffer(M)}}const Dt=M.texture;(Dt.isData3DTexture||Dt.isDataArrayTexture||Dt.isCompressedArrayTexture)&&(pt=!0);const Ut=Tt.get(M).__webglFramebuffer;M.isWebGLCubeRenderTarget?(Array.isArray(Ut[F])?O=Ut[F][H]:O=Ut[F],ot=!0):M.samples>0&&T.useMultisampledRTT(M)===!1?O=Tt.get(M).__webglMultisampledFramebuffer:Array.isArray(Ut)?O=Ut[H]:O=Ut,R.copy(M.viewport),X.copy(M.scissor),G=M.scissorTest}else R.copy(U).multiplyScalar(W).floor(),X.copy(lt).multiplyScalar(W).floor(),G=ct;if(St.bindFramebuffer(P.FRAMEBUFFER,O)&&V&&St.drawBuffers(M,O),St.viewport(R),St.scissor(X),St.setScissorTest(G),ot){const Et=Tt.get(M.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+F,Et.__webglTexture,H)}else if(pt){const Et=Tt.get(M.texture),Dt=F||0;P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,Et.__webglTexture,H||0,Dt)}y=-1},this.readRenderTargetPixels=function(M,F,H,V,O,ot,pt){if(!(M&&M.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let _t=Tt.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&pt!==void 0&&(_t=_t[pt]),_t){St.bindFramebuffer(P.FRAMEBUFFER,_t);try{const Et=M.texture,Dt=Et.format,Ut=Et.type;if(!Ft.textureFormatReadable(Dt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Ft.textureTypeReadable(Ut)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}F>=0&&F<=M.width-V&&H>=0&&H<=M.height-O&&P.readPixels(F,H,V,O,Bt.convert(Dt),Bt.convert(Ut),ot)}finally{const Et=N!==null?Tt.get(N).__webglFramebuffer:null;St.bindFramebuffer(P.FRAMEBUFFER,Et)}}},this.readRenderTargetPixelsAsync=async function(M,F,H,V,O,ot,pt){if(!(M&&M.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let _t=Tt.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&pt!==void 0&&(_t=_t[pt]),_t){const Et=M.texture,Dt=Et.format,Ut=Et.type;if(!Ft.textureFormatReadable(Dt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ft.textureTypeReadable(Ut))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(F>=0&&F<=M.width-V&&H>=0&&H<=M.height-O){St.bindFramebuffer(P.FRAMEBUFFER,_t);const At=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,At),P.bufferData(P.PIXEL_PACK_BUFFER,ot.byteLength,P.STREAM_READ),P.readPixels(F,H,V,O,Bt.convert(Dt),Bt.convert(Ut),0);const qt=N!==null?Tt.get(N).__webglFramebuffer:null;St.bindFramebuffer(P.FRAMEBUFFER,qt);const Qt=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await Du(P,Qt,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,At),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,ot),P.deleteBuffer(At),P.deleteSync(Qt),ot}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(M,F=null,H=0){M.isTexture!==!0&&(Ri("WebGLRenderer: copyFramebufferToTexture function signature has changed."),F=arguments[0]||null,M=arguments[1]);const V=Math.pow(2,-H),O=Math.floor(M.image.width*V),ot=Math.floor(M.image.height*V),pt=F!==null?F.x:0,_t=F!==null?F.y:0;T.setTexture2D(M,0),P.copyTexSubImage2D(P.TEXTURE_2D,H,0,0,pt,_t,O,ot),St.unbindTexture()};const gh=P.createFramebuffer(),_h=P.createFramebuffer();this.copyTextureToTexture=function(M,F,H=null,V=null,O=0,ot=null){M.isTexture!==!0&&(Ri("WebGLRenderer: copyTextureToTexture function signature has changed."),V=arguments[0]||null,M=arguments[1],F=arguments[2],ot=arguments[3]||0,H=null),ot===null&&(O!==0?(Ri("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),ot=O,O=0):ot=0);let pt,_t,Et,Dt,Ut,At,qt,Qt,xe;const me=M.isCompressedTexture?M.mipmaps[ot]:M.image;if(H!==null)pt=H.max.x-H.min.x,_t=H.max.y-H.min.y,Et=H.isBox3?H.max.z-H.min.z:1,Dt=H.min.x,Ut=H.min.y,At=H.isBox3?H.min.z:0;else{const Qe=Math.pow(2,-O);pt=Math.floor(me.width*Qe),_t=Math.floor(me.height*Qe),M.isDataArrayTexture?Et=me.depth:M.isData3DTexture?Et=Math.floor(me.depth*Qe):Et=1,Dt=0,Ut=0,At=0}V!==null?(qt=V.x,Qt=V.y,xe=V.z):(qt=0,Qt=0,xe=0);const $t=Bt.convert(F.format),Ct=Bt.convert(F.type);let we;F.isData3DTexture?(T.setTexture3D(F,0),we=P.TEXTURE_3D):F.isDataArrayTexture||F.isCompressedArrayTexture?(T.setTexture2DArray(F,0),we=P.TEXTURE_2D_ARRAY):(T.setTexture2D(F,0),we=P.TEXTURE_2D),P.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,F.flipY),P.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,F.premultiplyAlpha),P.pixelStorei(P.UNPACK_ALIGNMENT,F.unpackAlignment);const te=P.getParameter(P.UNPACK_ROW_LENGTH),sn=P.getParameter(P.UNPACK_IMAGE_HEIGHT),fi=P.getParameter(P.UNPACK_SKIP_PIXELS),We=P.getParameter(P.UNPACK_SKIP_ROWS),Yi=P.getParameter(P.UNPACK_SKIP_IMAGES);P.pixelStorei(P.UNPACK_ROW_LENGTH,me.width),P.pixelStorei(P.UNPACK_IMAGE_HEIGHT,me.height),P.pixelStorei(P.UNPACK_SKIP_PIXELS,Dt),P.pixelStorei(P.UNPACK_SKIP_ROWS,Ut),P.pixelStorei(P.UNPACK_SKIP_IMAGES,At);const fe=M.isDataArrayTexture||M.isData3DTexture,Je=F.isDataArrayTexture||F.isData3DTexture;if(M.isDepthTexture){const Qe=Tt.get(M),Ne=Tt.get(F),Be=Tt.get(Qe.__renderTarget),yr=Tt.get(Ne.__renderTarget);St.bindFramebuffer(P.READ_FRAMEBUFFER,Be.__webglFramebuffer),St.bindFramebuffer(P.DRAW_FRAMEBUFFER,yr.__webglFramebuffer);for(let Zn=0;Zn<Et;Zn++)fe&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,Tt.get(M).__webglTexture,O,At+Zn),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,Tt.get(F).__webglTexture,ot,xe+Zn)),P.blitFramebuffer(Dt,Ut,pt,_t,qt,Qt,pt,_t,P.DEPTH_BUFFER_BIT,P.NEAREST);St.bindFramebuffer(P.READ_FRAMEBUFFER,null),St.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(O!==0||M.isRenderTargetTexture||Tt.has(M)){const Qe=Tt.get(M),Ne=Tt.get(F);St.bindFramebuffer(P.READ_FRAMEBUFFER,gh),St.bindFramebuffer(P.DRAW_FRAMEBUFFER,_h);for(let Be=0;Be<Et;Be++)fe?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,Qe.__webglTexture,O,At+Be):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,Qe.__webglTexture,O),Je?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,Ne.__webglTexture,ot,xe+Be):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,Ne.__webglTexture,ot),O!==0?P.blitFramebuffer(Dt,Ut,pt,_t,qt,Qt,pt,_t,P.COLOR_BUFFER_BIT,P.NEAREST):Je?P.copyTexSubImage3D(we,ot,qt,Qt,xe+Be,Dt,Ut,pt,_t):P.copyTexSubImage2D(we,ot,qt,Qt,Dt,Ut,pt,_t);St.bindFramebuffer(P.READ_FRAMEBUFFER,null),St.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else Je?M.isDataTexture||M.isData3DTexture?P.texSubImage3D(we,ot,qt,Qt,xe,pt,_t,Et,$t,Ct,me.data):F.isCompressedArrayTexture?P.compressedTexSubImage3D(we,ot,qt,Qt,xe,pt,_t,Et,$t,me.data):P.texSubImage3D(we,ot,qt,Qt,xe,pt,_t,Et,$t,Ct,me):M.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,ot,qt,Qt,pt,_t,$t,Ct,me.data):M.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,ot,qt,Qt,me.width,me.height,$t,me.data):P.texSubImage2D(P.TEXTURE_2D,ot,qt,Qt,pt,_t,$t,Ct,me);P.pixelStorei(P.UNPACK_ROW_LENGTH,te),P.pixelStorei(P.UNPACK_IMAGE_HEIGHT,sn),P.pixelStorei(P.UNPACK_SKIP_PIXELS,fi),P.pixelStorei(P.UNPACK_SKIP_ROWS,We),P.pixelStorei(P.UNPACK_SKIP_IMAGES,Yi),ot===0&&F.generateMipmaps&&P.generateMipmap(we),St.unbindTexture()},this.copyTextureToTexture3D=function(M,F,H=null,V=null,O=0){return M.isTexture!==!0&&(Ri("WebGLRenderer: copyTextureToTexture3D function signature has changed."),H=arguments[0]||null,V=arguments[1]||null,M=arguments[2],F=arguments[3],O=arguments[4]||0),Ri('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(M,F,H,V,O)},this.initRenderTarget=function(M){Tt.get(M).__webglFramebuffer===void 0&&T.setupRenderTarget(M)},this.initTexture=function(M){M.isCubeTexture?T.setTextureCube(M,0):M.isData3DTexture?T.setTexture3D(M,0):M.isDataArrayTexture||M.isCompressedArrayTexture?T.setTexture2DArray(M,0):T.setTexture2D(M,0),St.unbindTexture()},this.resetState=function(){C=0,L=0,N=null,St.reset(),ae.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Tn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorspace=Kt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Kt._getUnpackColorSpace()}}const n0="#ff1f8f",i0=.2,s0=1.2,r0=3,Ys=.3,o0=2.54,sc=[16740277,16748487,16757721],a0=10,l0=.18,c0=1.5,h0=1.35;let lo=null,$s=null,Ks=null;function rc(s){s.beginPath(),s.moveTo(0,40),s.bezierCurveTo(-16,27,-50,6,-50,-18),s.bezierCurveTo(-50,-34,-38,-43,-25,-43),s.bezierCurveTo(-13,-43,-4,-35,0,-25),s.bezierCurveTo(4,-35,13,-43,25,-43),s.bezierCurveTo(38,-43,50,-34,50,-18),s.bezierCurveTo(50,6,16,27,0,40),s.closePath()}function oc(){if(lo||(lo=new ze(1,1)),!$s){const s=document.createElement("canvas");s.width=256,s.height=256;const t=s.getContext("2d");if(t){t.save(),t.translate(128,130),t.scale(2,2),t.lineJoin="round",t.lineCap="round",t.strokeStyle=n0;for(const[e,n]of[[9,.16],[5,.32],[2.2,1]])t.globalAlpha=n,t.lineWidth=e,rc(t),t.stroke();t.restore()}$s=new Yn(s),$s.colorSpace=ue}if(!Ks){const s=document.createElement("canvas");s.width=64,s.height=64;const t=s.getContext("2d");t&&(t.save(),t.translate(32,33),t.scale(.56,.56),t.fillStyle="#ffffff",rc(t),t.fill(),t.restore()),Ks=new Yn(s),Ks.colorSpace=ue}return{plane:lo,ringTex:$s,miniTex:Ks}}class u0{constructor(){w(this,"group",new Vn);w(this,"rings",[]);w(this,"minis",[]);w(this,"cooldown",0);w(this,"spawned",0);w(this,"miniCooldown",0);w(this,"miniSpawned",0)}restart(){this.cooldown=0,this.spawned=0,this.miniCooldown=0,this.miniSpawned=0}update(t,e){e?this.spawned<r0&&(this.cooldown-=t,this.cooldown<=0&&(this.cooldown=i0,this.spawned+=1,this.spawnRing())):this.restart(),e&&this.miniSpawned<a0&&(this.miniCooldown-=t,this.miniCooldown<=0&&(this.miniCooldown=l0,this.spawnMini()));for(const n of this.rings){if(!n.active)continue;n.age+=t;const i=n.age/s0;if(i>=1){n.active=!1,n.mesh.visible=!1;continue}const r=1-(1-i)*(1-i),a=Ys+(o0-Ys)*r;n.mesh.scale.set(a,a,1),n.mat.opacity=Math.pow(1-i,1.4)}for(const n of this.minis){if(!n.active)continue;n.age+=t;const i=n.age/c0;if(i>=1){n.active=!1,n.mesh.visible=!1;continue}const r=Math.sin(n.age*4.5+n.phase);n.mesh.position.set(n.x+r*.14,n.y+h0*i,.06),n.mesh.rotation.z=-r*.25;const a=n.size*(.7+.3*Math.min(1,i*4));n.mesh.scale.set(a,a,1),n.mat.opacity=Math.min(1,i*6)*(1-i*i)}}spawnRing(){let t=this.rings.find(e=>!e.active);if(!t){const{plane:e,ringTex:n}=oc(),i=new Yt({map:n,transparent:!0,depthWrite:!1,side:se}),r=new Pt(e,i);r.position.set(0,0,-.06),t={mesh:r,mat:i,age:0,active:!1},this.rings.push(t),this.group.add(r)}t.age=0,t.active=!0,t.mesh.scale.set(Ys,Ys,1),t.mat.opacity=1,t.mesh.visible=!0,t.mesh.renderOrder=10+this.spawned}spawnMini(){let t=this.minis.find(n=>!n.active);if(!t){const{plane:n,miniTex:i}=oc(),r=new Yt({map:i,transparent:!0,depthWrite:!1,side:se}),a=new Pt(n,r);a.position.set(0,0,.06),a.renderOrder=30,t={mesh:a,mat:r,age:0,active:!1,x:0,y:0,size:0,phase:0},this.minis.push(t),this.group.add(a)}const e=this.miniSpawned%2===0?-1:1;this.miniSpawned+=1,t.age=0,t.active=!0,t.x=e*(.12+Math.random()*.45),t.y=-(.22+Math.random()*.38),t.size=.16+Math.random()*.12,t.phase=Math.random()*Math.PI*2,t.mat.color.setHex(sc[Math.floor(Math.random()*sc.length)]),t.mat.opacity=0,t.mesh.position.set(t.x,t.y,.06),t.mesh.visible=!0}dispose(){this.group.removeFromParent();for(const t of this.rings)t.mat.dispose();for(const t of this.minis)t.mat.dispose();this.rings=[],this.minis=[]}}const Ke="#17141c",f0="#6fae4f";function Fa(s){let t=s>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function fa(s,t){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=s,e.height=t;const n=e.getContext("2d");return n?{canvas:e,ctx:n}:null}function xs(s,t=!1){const e=new Yn(s);return e.colorSpace=ue,e.magFilter=ne,e.minFilter=ne,e.generateMipmaps=!1,t&&(e.wrapS=je,e.wrapT=je),e.needsUpdate=!0,e}function d0(s,t,e){const n=s.getImageData(0,0,t,e),i=n.data;for(let r=3;r<i.length;r+=4)i[r]=i[r]>=110?255:0;s.putImageData(n,0,0)}function _r(s,t,e,n){const i=fa(s/e,t/e),r=fa(s,t);return!i||!r?null:(n(i.ctx,s/e,t/e),d0(i.ctx,s/e,t/e),r.ctx.imageSmoothingEnabled=!1,r.ctx.drawImage(i.canvas,0,0,s,t),r.canvas)}function wt(s,t,e,n,i,r){s.fillStyle=t,s.fillRect(e,n,i,r)}function os(s,t){const e=parseInt(s.slice(1),16),n=o=>Math.max(0,Math.min(255,Math.round(t<0?o*(1+t):o+(255-o)*t))),i=n(e>>16&255),r=n(e>>8&255),a=n(e&255);return`#${(1<<24|i<<16|r<<8|a).toString(16).slice(1)}`}function p0(){const s=fa(128,128);if(!s)return null;const{ctx:t}=s,e=Fa(31281);t.fillStyle="#7fb65a",t.fillRect(0,0,128,128);for(let i=0;i<16;i++)for(let r=0;r<16;r++){const a=Math.floor(e()*20);t.fillStyle=`rgb(${112+a},${176+a},${86+(a>>1)})`,t.fillRect(r*8,i*8,8,8)}for(let i=0;i<46;i++){const r=2+Math.floor(e()*122),a=2+Math.floor(e()*122);t.fillStyle=e()>.5?"#5f9a43":"#9bd070",t.fillRect(r,a,1,3),t.fillRect(r+2,a+1,1,2)}const n=["#fff3b8","#f7c6d9","#ffffff"];for(let i=0;i<7;i++){const r=3+Math.floor(e()*120),a=3+Math.floor(e()*120);t.fillStyle=n[i%n.length],t.fillRect(r,a,2,2),t.fillStyle="#e6a93a",t.fillRect(r,a,1,1)}return xs(s.canvas,!0)}function m0(){const s=_r(512,128,2,(t,e,n)=>{const i=Fa(20937);for(let a=0;a<n;a++){const o=a/n;t.fillStyle=`rgb(${Math.round(150+o*70)},${Math.round(204+o*34)},${Math.round(244-o*20)})`,t.fillRect(0,a,e,1)}for(let a=0;a<6;a++){const o=Math.floor(i()*e),l=6+Math.floor(i()*22);for(let c=0;c<4;c++)wt(t,"rgba(255,255,255,0.8)",o+c*6-6,l+c%2*-2,12,4)}for(let a=0;a<e;a++){const o=n*.52+Math.sin(a*.045)*6+Math.sin(a*.11)*3;wt(t,"#8fc572",a,Math.floor(o),1,n)}for(let a=0;a<e;a++){const o=n*.66+Math.sin(a*.07+1.3)*5;wt(t,"#6fae4f",a,Math.floor(o),1,n)}const r=n-26;wt(t,Ke,0,r+6,e,1),wt(t,"#b88a56",0,r+7,e,3),wt(t,Ke,0,r+15,e,1),wt(t,"#b88a56",0,r+16,e,3);for(let a=4;a<e;a+=22)wt(t,Ke,a-1,r,8,26),wt(t,"#d2a56e",a,r+1,6,24),wt(t,"#8a6238",a+4,r+1,2,24)});return s?xs(s):null}function g0(){const s=_r(128,160,2,(t,e,n)=>{for(const i of[8,e-18])wt(t,Ke,i-1,13,12,n-12),wt(t,"#9a6a38",i,14,10,n-14),wt(t,"#c99a5e",i+2,16,2,n-20),wt(t,"#5e3b1e",i+7,16,2,n-20);wt(t,Ke,3,7,e-6,15),wt(t,"#a97a44",4,8,e-8,13),wt(t,"#d7b27a",8,10,e-16,2),wt(t,Ke,e/2-12,21,1,8),wt(t,Ke,e/2+11,21,1,8),wt(t,Ke,e/2-21,28,42,22),wt(t,"#ead7a5",e/2-20,29,40,20),wt(t,"#4f8f46",e/2-3,40,6,6),wt(t,"#7fbf5c",e/2-8,35,6,5),wt(t,"#7fbf5c",e/2+2,33,6,5),wt(t,"#7a4e26",e/2-1,44,2,4),wt(t,"#ffcf6a",e/2-28,22,3,5),wt(t,"#ffcf6a",e/2+25,22,3,5)});return s?xs(s):null}function ac(s){const t=_r(64,64,2,(e,n,i)=>{const r=Fa(s?11153:27652),a=s?"#6b4528":"#9a7a4e";if(wt(e,os(a,-.45),0,0,n,i),wt(e,a,1,1,n-2,i-2),s)for(let o=4;o<i-3;o+=6)wt(e,"#4d2f18",3,o,n-6,2),wt(e,"#85603b",3,o+2,n-6,1);else{for(let o=0;o<22;o++){const l=2+Math.floor(r()*(n-5)),c=2+Math.floor(r()*(i-5));wt(e,r()>.5?"#b09468":"#82663f",l,c,2,1)}for(let o=0;o<5;o++){const l=3+Math.floor(r()*(n-8)),c=3+Math.floor(r()*(i-8));wt(e,"#5f9a43",l,c,1,3),wt(e,"#7fbf5c",l+1,c+1,1,2)}}});return t?xs(t):null}function _0(s,t){const e=_r(64,80,2,(n,i,r)=>{const a=i>>1,o=r-4;wt(n,"rgba(60,36,18,0.55)",a-11,o,22,3);const l=s==="crop_withered"?"#8a7a4a":s==="crop_needs_water"?"#7aa04a":"#4f9a46",c=s==="crop_withered"?"#b59f66":s==="crop_needs_water"?"#9bbd5c":"#7fcf62",h=os(c,-.3),u=s==="crop_withered"?5:s==="crop_needs_water"?3:0;wt(n,Ke,a-2,o-22,4,22),wt(n,l,a-1,o-22,2,22);for(const f of[-1,1]){const p=a+f*5,g=o-14+u;wt(n,Ke,p-4+(f>0,0),g-1,10,7),wt(n,c,p-3,g,8,5),wt(n,h,p-3,g+3,8,2)}if(wt(n,Ke,a-4,o-27+u,9,7),wt(n,c,a-3,o-26+u,7,5),s==="crop_ready"){const f=os(t,.45),p=os(t,-.35);for(const[g,_]of[[a-9,o-20],[a+3,o-22],[a-3,o-32]])wt(n,Ke,g-1,_-1,9,9),wt(n,t,g,_,7,7),wt(n,p,g,_+5,7,2),wt(n,f,g+1,_+1,2,2);wt(n,"#fff8c8",a+12,o-36,1,5),wt(n,"#fff8c8",a+10,o-34,5,1)}else s==="crop_growing"?(wt(n,t,a-1,o-30,3,3),wt(n,os(t,.4),a-1,o-30,1,1)):s==="crop_needs_water"?(wt(n,Ke,a-4,o-46,9,11),wt(n,"#e8f3ff",a-3,o-45,7,9),wt(n,"#4a9ee8",a-2,o-42,5,5),wt(n,"#4a9ee8",a-1,o-44,3,2),wt(n,"#ffffff",a-1,o-41,1,2)):(wt(n,"#6b5a36",a-7,o-3,14,2),wt(n,"#d8cfae",a-5,o-31,1,4))});return e?xs(e):null}const v0=["crop_growing","crop_needs_water","crop_withered","crop_ready"];function oh(s){const[t,e]=s.split(":");switch(t){case"farm_floor":return p0();case"farm_wall":return m0();case"farm_exit_gate":return g0();case"soil_untilled":return ac(!1);case"soil_tilled":return ac(!0);default:if(v0.includes(t)){const n=e&&Di(e)?oi[e].color:f0;return _0(t,n)}return null}}const Ce="#17141c";function ah(s){let t=s>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function lc(s,t){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=s,e.height=t;const n=e.getContext("2d");return n?{canvas:e,ctx:n}:null}function $n(s,t=!1){const e=new Yn(s);return e.colorSpace=ue,e.magFilter=ne,e.minFilter=ne,e.generateMipmaps=!1,t&&(e.wrapS=je,e.wrapT=je),e.needsUpdate=!0,e}function x0(s,t,e){const n=s.getImageData(0,0,t,e),i=n.data;for(let r=3;r<i.length;r+=4)i[r]=i[r]>=110?255:0;s.putImageData(n,0,0)}function Ms(s,t,e,n){const i=lc(s/e,t/e),r=lc(s,t);return!i||!r?null:(n(i.ctx,s/e,t/e),x0(i.ctx,s/e,t/e),r.ctx.imageSmoothingEnabled=!1,r.ctx.drawImage(i.canvas,0,0,s,t),r.canvas)}function le(s,t,e,n){s.beginPath(),t.forEach(([i,r],a)=>a?s.lineTo(i,r):s.moveTo(i,r)),s.closePath(),s.fillStyle=e,s.fill(),n&&(s.lineWidth=1,s.strokeStyle=n,s.stroke())}function M0(s){return/^(farm|soil|crop)_/.test(s)?oh(s):null}const y0={copper_vein:{seam:"#d98a54",hi:"#ffd2a0",glow:"rgba(217,138,84,0.5)"},iron_vein:{seam:"#8fa3b8",hi:"#e4f0ff",glow:"rgba(143,163,184,0.5)"},quartz_vein:{seam:"#e8b84b",hi:"#e6b8ff",glow:"rgba(200,140,242,0.5)"}};function S0(s,t){const e=y0[s],n=Ms(96,96,2,(i,r,a)=>{const o=ah(t),l=[[6,44],[9,26],[18,14],[28,8],[38,6],[48,11],[55,22],[60,34],[57,46],[4,46]];le(i,l,"#3a3c4c",Ce),le(i,[[9,26],[18,14],[28,8],[30,24],[14,34]],"#4d5066"),le(i,[[28,8],[38,6],[48,11],[55,22],[40,26],[30,24]],"#434659"),le(i,[[14,34],[30,24],[40,26],[60,34],[57,46],[4,46],[6,44]],"#2f3140"),le(i,l,"rgba(0,0,0,0)",Ce),i.strokeStyle=e.seam,i.lineWidth=2;const c=s==="copper_vein"?2:3;for(let h=0;h<c;h++){let u=14+o()*30,f=14+o()*10;i.beginPath(),i.moveTo(u,f);for(let p=0;p<4;p++)u+=(o()-.4)*7,f+=4+o()*4,i.lineTo(Math.min(54,Math.max(8,u)),Math.min(42,f));i.stroke()}i.fillStyle=e.hi;for(let h=0;h<5;h++)i.fillRect(Math.floor(14+o()*34),Math.floor(14+o()*26),2,2);s==="quartz_vein"&&(le(i,[[30,8],[34,-0],[38,8]],"#b678e6",Ce),le(i,[[22,12],[24,4],[28,11]],"#e8b84b",Ce))});return n?$n(n):null}function E0(){const s={};return["copper_vein","iron_vein","quartz_vein"].forEach((t,e)=>{s[t]=S0(t,20973+e*97)??$n(document.createElement("canvas"))}),s}function b0(s,t){const e=Ms(96,128,2,(n,i,r)=>{const a=ah(t),o=i/2,l=s==="pine_tree"?36:28,c=s==="sunwood_tree"?"#a8662c":s==="oak_tree"?"#6d4a2b":"#7c5632";if(le(n,[[o-5,r],[o-4,l],[o+4,l],[o+5,r]],c,Ce),n.fillStyle="rgba(255,255,255,0.18)",n.fillRect(o-3,l+2,2,r-l-4),n.fillStyle="rgba(0,0,0,0.25)",n.fillRect(o+2,l+2,2,r-l-4),s==="pine_tree"){const h=[[44,28,44],[34,16,32],[24,4,20]];for(const[u,f,p]of h){const g=u/2;le(n,[[o-g,p],[o,f],[o+g,p]],"#2f6b3b",Ce),le(n,[[o-g+3,p-2],[o,f+3],[o-1,p-2]],"#4d9a52")}n.fillStyle="#8ccf7a";for(let u=0;u<6;u++)n.fillRect(Math.floor(o-10+a()*12),Math.floor(12+a()*28),2,1)}else{const h=s==="oak_tree"?["#3f7d3f","#5ea254","#8ccf6c"]:["#c7912f","#e3b54b","#ffe49a"],u=[[o,20,16],[o-14,26,11],[o+14,26,11],[o-8,11,10],[o+9,12,10]];for(const[f,p,g]of u)n.fillStyle=Ce,n.beginPath(),n.arc(f,p,g+1,0,Math.PI*2),n.fill();for(const[f,p,g]of u)n.fillStyle=h[0],n.beginPath(),n.arc(f,p,g,0,Math.PI*2),n.fill();n.fillStyle=h[1];for(const[f,p,g]of u)n.beginPath(),n.arc(f-2,p-3,g*.6,0,Math.PI*2),n.fill();n.fillStyle=h[2];for(let f=0;f<10;f++)n.fillRect(Math.floor(o-18+a()*36),Math.floor(4+a()*28),2,2);if(s==="sunwood_tree"){n.fillStyle="#fff6c0";for(let f=0;f<6;f++)n.fillRect(Math.floor(o-20+a()*40),Math.floor(2+a()*32),1,1)}}n.fillStyle=Ce,n.fillRect(o-8,r-2,4,2),n.fillRect(o+4,r-2,4,2)});return e?$n(e):null}function T0(){const s={};return["pine_tree","oak_tree","sunwood_tree"].forEach((t,e)=>{s[t]=b0(t,31262+e*131)??$n(document.createElement("canvas"))}),s}function w0(s){const t=Ms(40,40,2,e=>{switch(s){case"copper_ore":le(e,[[3,13],[6,6],[13,3],[17,9],[16,16],[7,17]],"#d98a54",Ce),le(e,[[6,6],[13,3],[11,9]],"#ffd2a0"),e.fillStyle="#8a4a26",e.fillRect(9,12,5,3);break;case"iron_ore":le(e,[[3,12],[7,5],[14,4],[17,10],[15,16],[6,16]],"#8fa3b8",Ce),le(e,[[7,5],[14,4],[11,9]],"#e4f0ff"),e.fillStyle="#52647a",e.fillRect(8,11,6,3);break;case"amber_quartz":le(e,[[10,2],[16,7],[15,16],[10,18],[5,16],[4,7]],"#e8b84b",Ce),le(e,[[10,2],[16,7],[10,9],[4,7]],"#fff0a8"),e.fillStyle="#b8801c",e.fillRect(9,11,2,5);break;case"sun_crystal":le(e,[[10,1],[17,10],[10,19],[3,10]],"#c97cf2",Ce),le(e,[[10,1],[17,10],[10,10]],"#f0c8ff"),e.fillStyle="#ffffff",e.fillRect(9,5,2,2);break;case"pine_log":case"oak_log":{le(e,[[2,7],[15,7],[17,10],[15,14],[2,14],[1,10]],s==="pine_log"?"#b6834d":"#8a5b36",Ce),e.fillStyle="rgba(0,0,0,0.25)",e.fillRect(3,12,12,1),le(e,[[14,6],[18,8],[18,13],[14,15],[12,10]],"#e6c38a",Ce),e.fillStyle="#b98b52",e.fillRect(15,10,2,2);break}case"amber_sap":le(e,[[10,2],[15,9],[14,15],[10,18],[6,15],[5,9]],"#e3a43b",Ce),le(e,[[10,3],[13,8],[9,9]],"#ffe39a"),e.fillStyle="#a8701a",e.fillRect(9,13,3,3);break;case"sun_heartwood":le(e,[[3,8],[10,3],[17,8],[16,15],[10,18],[4,15]],"#d96b52",Ce),le(e,[[10,3],[17,8],[10,10],[3,8]],"#f6a58e"),e.fillStyle="#8f3a2a",e.fillRect(8,12,4,3),e.fillStyle="#ffe9b0",e.fillRect(9,6,2,2);break;default:le(e,[[4,10],[8,4],[14,4],[17,10],[13,16],[7,16]],"#7fd6c2",Ce),le(e,[[8,4],[14,4],[11,9]],"#d6fff3"),e.fillStyle="#2e8f7c",e.fillRect(9,11,3,3)}});return t?$n(t):null}function A0(){const s=[...yh,"enhance_stone"],t={};for(const e of s)t[e]=w0(e)??$n(document.createElement("canvas"));return t}function C0(){const s=Ms(64,64,2,(t,e,n)=>{const i=t.createLinearGradient(2,2,e-2,n-2);i.addColorStop(0,"rgba(255,255,255,0.95)"),i.addColorStop(.55,"rgba(255,214,110,0.95)"),i.addColorStop(1,"rgba(255,170,60,0.6)"),t.strokeStyle=i,t.lineCap="round",t.lineWidth=5,t.beginPath(),t.arc(e*.62,n*.62,e*.46,Math.PI*1.02,Math.PI*1.62),t.stroke(),t.lineWidth=2,t.strokeStyle="rgba(255,255,255,1)",t.beginPath(),t.arc(e*.62,n*.62,e*.5,Math.PI*1.1,Math.PI*1.55),t.stroke()});return $n(s??document.createElement("canvas"))}function R0(){const s=Ms(64,64,2,(t,e,n)=>{const i=t.createLinearGradient(2,2,e-2,n-2);i.addColorStop(0,"rgba(240,248,255,0.95)"),i.addColorStop(.5,"rgba(196,154,108,0.95)"),i.addColorStop(1,"rgba(127,168,91,0.6)"),t.strokeStyle=i,t.lineCap="round",t.lineWidth=5,t.beginPath(),t.arc(e*.62,n*.62,e*.46,Math.PI*1.02,Math.PI*1.62),t.stroke(),t.lineWidth=2,t.strokeStyle="rgba(255,255,255,1)",t.beginPath(),t.arc(e*.62,n*.62,e*.5,Math.PI*1.1,Math.PI*1.55),t.stroke()});return $n(s??document.createElement("canvas"))}const P0=48,L0=32,I0=12,or=.62,co=or/2,D0=-14.5,U0=.42,cc=.48,F0=.65,N0=.55,O0=2400,ho=.65,hc=.16,uc=.1,fc=.18,uo={copper_vein:{base:"./assets/maps/solaris_mine/vein_copper",aspect:1.273},iron_vein:{base:"./assets/maps/solaris_mine/vein_iron",aspect:1.253},quartz_vein:{base:"./assets/maps/solaris_mine/vein_quartz",aspect:1.184},pine_tree:{base:"./assets/maps/lumber/tree-pine",aspect:153/256,stumpRatio:26/256},oak_tree:{base:"./assets/maps/lumber/tree-oak",aspect:253/256,stumpRatio:26/256},sunwood_tree:{base:"./assets/maps/lumber/tree-sunwood",aspect:210/256,stumpRatio:26/256}},Ci=.28,Zs=.55,dc=1.4,pc=.45,fo=3.8,mc=.5,On=(s,t)=>s+Math.random()*(t-s);class z0{constructor(t){w(this,"o");w(this,"cfg");w(this,"activity");w(this,"veinTex");w(this,"dropTex",A0());w(this,"arcTex");w(this,"dropMats",new Map);w(this,"ownedGeos",[]);w(this,"ownedMats",[]);w(this,"nodes",new Map);w(this,"meshToId",new Map);w(this,"spriteTex",new Map);w(this,"fallingTrees",[]);w(this,"drops",[]);w(this,"particles",[]);w(this,"floaters",[]);w(this,"respawns",[]);w(this,"session",null);w(this,"arc",null);w(this,"ring");w(this,"ringMat");w(this,"ringTargetId",null);w(this,"idSeq",0);w(this,"lifeLevel");w(this,"lastSelf",{x:0,z:0});w(this,"recentDrop",null);w(this,"dropSeq",0);w(this,"lastHudKey","");w(this,"flushed",!1);w(this,"disposed",!1);w(this,"pulse",0);this.o=t,this.cfg=t.cfg,this.activity=t.cfg.activity??"mining";const e=this.activity==="logging";this.veinTex=e?T0():E0(),this.arcTex=e?R0():C0(),this.lifeLevel=t.initialLifeLevel,this.loadSprites();const n=new La(.78,1,40);n.rotateX(-Math.PI/2),this.ownedGeos.push(n),this.ringMat=new Yt({color:16769162,transparent:!0,opacity:.55,depthWrite:!1,side:se}),this.ownedMats.push(this.ringMat),this.ring=new Pt(n,this.ringMat),this.ring.visible=!1,this.ring.position.y=.03,t.scene.add(this.ring);const i=Va(t.map,this.cfg,[],this.cfg.maxNodes,{lifeLevel:t.initialLifeLevel,nextId:()=>`ore_c${++this.idSeq}`});for(const a of i)this.addNode(a);const r=Math.max(0,this.cfg.maxNodes-i.length);for(let a=0;a<r;a++)this.respawns.push({readyAtMs:performance.now()+this.cfg.respawnRetrySec*1e3});this.emitHud(!0)}loadSprites(){const t=new Da,e=n=>(n.colorSpace=ue,n.magFilter=ne,n.minFilter=pn,n.generateMipmaps=!0,n);for(const[n,i]of Object.entries(uo)){if(rn[n].activity!==this.activity)continue;const r={};this.spriteTex.set(n,r);const{base:a}=i;t.load(`${a}.png`,o=>{var l,c;if(this.disposed){o.dispose();return}r.full=e(o),(c=(l=this.o).onNodeSprite)==null||c.call(l,o);for(const h of this.nodes.values())h.state.tier===n&&(h.mat.map=r.full,h.mat.needsUpdate=!0)}),i.stumpRatio&&(t.load(`${a}-top.png`,o=>{if(this.disposed){o.dispose();return}r.top=e(o)}),t.load(`${a}-stump.png`,o=>{if(this.disposed){o.dispose();return}r.stump=e(o)}))}}addNode(t){var _;const e=rn[t.tier].heightWorld,n=e*uo[t.tier].aspect,i=(_=this.spriteTex.get(t.tier))==null?void 0:_.full,r=new Yt({map:i??this.veinTex[t.tier],alphaTest:.35,transparent:!1,depthWrite:!0,side:se}),a=_e(this.o.map,t.xWorld,t.zWorld),o=new Pt(this.o.unitPlane,r);o.scale.set(n,e,1),o.position.set(t.xWorld,a,t.zWorld),this.o.scene.add(o);const l=new Pt(this.o.shadowGeo,this.o.shadowMat);l.position.set(t.xWorld,a+.02,t.zWorld),l.scale.set(e*.5,1,e*.26),this.o.scene.add(l);const c=document.createElement("div");c.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:3px;";const h=document.createElement("div");h.style.cssText="display:none;padding:2px 8px;border-radius:3px;font:700 12px Pretendard,sans-serif;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;";const u=document.createElement("div");u.style.cssText="padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;background:var(--ui-panel-solid,#F4F1EA);color:var(--ui-text,#1E1E1E);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;",u.textContent=rn[t.tier].name;const f=document.createElement("div");f.className="ui-track",f.style.cssText="width:64px;height:6px;";const p=document.createElement("span");p.style.width="100%",f.appendChild(p),c.append(h,u,f),this.o.overlayEl.appendChild(c);const g={state:t,mesh:o,mat:r,shadow:l,rootEl:c,nameEl:u,barFill:p,badgeEl:h,shakeT:0,flashT:0,badgeText:""};this.nodes.set(t.id,g),this.meshToId.set(o,t.id)}removeNode(t){this.o.scene.remove(t.mesh),this.o.scene.remove(t.shadow),t.mat.dispose(),t.rootEl.remove(),this.meshToId.delete(t.mesh),this.nodes.delete(t.state.id),this.ringTargetId===t.state.id&&(this.ringTargetId=null)}getInteractiveMeshes(){return Array.from(this.nodes.values(),t=>t.mesh)}getNodeIdForMesh(t){return this.meshToId.get(t)??null}getVeinTextures(){return Object.values(this.veinTex)}isMining(){return this.session!==null}getActiveNodePos(){const t=this.session?this.nodes.get(this.session.nodeId):null;return t?{x:t.state.xWorld,z:t.state.zWorld}:null}getNodePos(t){const e=this.nodes.get(t);return e?{x:e.state.xWorld,z:e.state.zWorld}:null}getActiveNodeId(){var t;return((t=this.session)==null?void 0:t.nodeId)??null}getInteractRange(){return this.cfg.interactRangeWorld}canReach(t,e,n){const{map:i}=this.o;if(Math.hypot(n.xWorld-t,n.zWorld-e)>this.cfg.interactRangeWorld)return!1;if(!i.layout)return!0;if(Math.abs(_e(i,t,e)-_e(i,n.xWorld,n.zWorld))>.9)return!1;const r=i.units;return Tc(i,Math.round(t*r),Math.round(e*r),Math.round(n.xWorld*r),Math.round(n.zWorld*r))}nearestInRange(t,e){let n=null,i=this.cfg.interactRangeWorld;for(const r of this.nodes.values()){const a=Math.hypot(r.state.xWorld-t,r.state.zWorld-e);a<=i&&this.canReach(t,e,r.state)&&(i=a,n=r)}return n}tryStartMining(t,e,n,i){var o,l;this.lifeLevel=n,this.lastSelf={x:t,z:e};let r=null;if(i!==void 0){const c=this.nodes.get(i);if(!c||!this.canReach(t,e,c.state))return{started:!1};r=c}else r=this.nearestInRange(t,e);if(!r)return(l=(o=this.o).onNotice)==null||l.call(o,this.activity==="logging"?"나무 가까이에서 Z 키를 눌러 벌목하세요.":"광맥 가까이에서 Z 키를 눌러 채굴하세요."),{started:!1};const a=performance.now();return this.session={nodeId:r.state.id,nextSwingAtMs:a+this.cfg.firstSwingDelaySec*1e3,swingIntervalMs:rn[r.state.tier].swingIntervalSec*1e3,startedAtMs:a},this.emitHud(),{started:!0,faceX:r.state.xWorld}}cancelMining(){this.session&&(this.session=null,this.emitHud())}update(t,e,n,i){if(this.disposed)return;this.lifeLevel=i,this.lastSelf={x:e,z:n};const r=performance.now();if(this.pulse+=t,this.session){const a=this.nodes.get(this.session.nodeId);!a||!this.canReach(e,n,a.state)?this.cancelMining():r>=this.session.nextSwingAtMs&&this.swing(a,r,e,n)}this.updateNodeVisuals(t,e,n),this.updateFallingTrees(t),this.updateParticles(t),this.updateArc(t),this.updateDrops(t,e,n),this.updateFloaters(t),this.updateRespawns(r,e,n),this.recentDrop&&r>=this.recentDrop.untilMs&&(this.recentDrop=null),this.emitHud()}swing(t,e,n,i){var u,f,p,g;const r=this.session;if(!r)return;const{next:a,dealt:o,broken:l}=Sh(t.state,Eh(this.lifeLevel));t.state=a;const c=this.activity==="logging";c?bn.playChopHit():bn.playMineHit(),t.shakeT=hc,t.flashT=uc,this.spawnArc(n,i,t);const h=_e(this.o.map,t.state.xWorld,t.state.zWorld);if(this.burst(t.state.xWorld,h+.9,t.state.zWorld,7,c?12884588:14210248),this.spawnFloater(`-${Math.round(o)}`,t.state.xWorld,h+rn[t.state.tier].heightWorld+.2,t.state.zWorld,"#E9C46A"),l){c?bn.playChopBreak():bn.playMineBreak(),this.burst(t.state.xWorld,h+.9,t.state.zWorld,14,c?8366171:16769162);const{drops:_,lifeExp:m}=bh(t.state.tier,this.lifeLevel);(f=(u=this.o).onExpGain)==null||f.call(u,m,rn[t.state.tier].name),this.spawnFloater(`+${m} ${Th[this.activity].name} EXP`,t.state.xWorld,h+rn[t.state.tier].heightWorld+.7,t.state.zWorld,"#9BE3B0");for(const d of _){const E=((g=(p=this.o).onLootCollected)==null?void 0:g.call(p,{kind:d.kind,materialId:d.materialId,name:d.name,color:d.color,amount:d.amount}))??{credited:d.amount,capped:!1};this.spawnDrop(d,t.state.xWorld,t.state.zWorld,E)}c&&this.spawnFallingTree(t.state,n,h),this.removeNode(t),this.session=null,this.respawns.push({readyAtMs:e+this.cfg.respawnSec*1e3})}else r.nextSwingAtMs=e+r.swingIntervalMs;this.emitHud()}spawnFallingTree(t,e,n){const i=uo[t.tier],r=this.spriteTex.get(t.tier);if(!(i!=null&&i.stumpRatio)||!(r!=null&&r.top)||!(r!=null&&r.stump))return;const a=rn[t.tier].heightWorld,o=a*i.aspect,l=a*i.stumpRatio,c=a*(1-i.stumpRatio),h=new Yt({map:r.stump,alphaTest:.1,transparent:!0,depthWrite:!0,side:se}),u=new Pt(this.o.unitPlane,h);u.scale.set(o,l,1),u.position.set(t.xWorld,n,t.zWorld),this.o.scene.add(u);const f=new Yt({map:r.top,alphaTest:.1,transparent:!0,depthWrite:!0,side:se}),p=new Pt(this.o.unitPlane,f);p.scale.set(o,c,1),p.position.set(t.xWorld,n+l,t.zWorld+.02),this.o.scene.add(p);const g=new Pt(this.o.shadowGeo,this.o.shadowMat);g.position.set(t.xWorld,n+.02,t.zWorld),g.scale.set(a*.45,1,a*.24),this.o.scene.add(g),this.fallingTrees.push({stumpMesh:u,stumpMat:h,topMesh:p,topMat:f,shadow:g,baseX:t.xWorld,dir:t.xWorld>=e?-1:1,impacted:!1,age:0,x:t.xWorld,gy:n,z:t.zWorld})}disposeFallingTree(t){this.o.scene.remove(t.stumpMesh),t.stumpMat.dispose(),this.o.scene.remove(t.shadow),t.topMesh&&t.topMat&&(this.o.scene.remove(t.topMesh),t.topMat.dispose())}updateFallingTrees(t){if(!this.fallingTrees.length)return;const e=Ci+Zs+dc+pc,n=fo+mc;let i=!1;for(const r of this.fallingTrees){if(r.age+=t,r.topMesh&&r.topMat)if(r.age<Ci){const a=r.age/Ci;r.topMesh.position.x=r.baseX+Math.sin(r.age*55)*.04,r.topMesh.rotation.z=r.dir*a*.08}else if(r.age<Ci+Zs){const a=(r.age-Ci)/Zs;r.topMesh.position.x=r.baseX,r.topMesh.rotation.z=r.dir*(.08+a*a*1.42)}else{r.impacted||(r.impacted=!0,this.burst(r.x-r.dir*1.2,r.gy+.35,r.z,10,6130758)),r.topMesh.position.x=r.baseX,r.topMesh.rotation.z=r.dir*1.5;const a=Ci+Zs+dc;r.age>=e?(this.o.scene.remove(r.topMesh),r.topMat.dispose(),r.topMesh=null,r.topMat=null):r.age>a&&(r.topMat.opacity=Math.max(0,1-(r.age-a)/pc))}r.age>=n?(this.disposeFallingTree(r),i=!0):r.age>fo&&(r.stumpMat.opacity=Math.max(0,1-(r.age-fo)/mc))}i&&(this.fallingTrees=this.fallingTrees.filter(r=>r.age<n))}dropMaterial(t){let e=this.dropMats.get(t);return e||(e=new Yt({map:this.dropTex[t],alphaTest:.35,side:se}),this.dropMats.set(t,e)),e}spawnDrop(t,e,n,i){if(this.drops.length>=L0){const E=this.drops.find(S=>!S.collected);E&&this.collectDrop(E),this.drops=this.drops.filter(S=>!S.collected)}const r=t.kind==="enhance_stone"?"enhance_stone":t.materialId,a=new Pt(this.o.unitPlane,this.dropMaterial(r));a.scale.set(or,or,1),this.o.scene.add(a);const o=new Pt(this.o.shadowGeo,this.o.shadowMat);o.scale.set(.26,1,.16),this.o.scene.add(o);const l=document.createElement("div");l.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;padding:1px 7px;border-radius:999px;font:700 11px Pretendard,sans-serif;background:var(--ui-panel-solid,#F4F1EA);color:var(--ui-text,#1E1E1E);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;display:flex;align-items:center;gap:4px;";const c=document.createElement("i");c.style.cssText=`width:7px;height:7px;border-radius:50%;background:${t.color};display:inline-block;`;const h=document.createElement("span");h.textContent=`${t.name} ×${t.amount}`,l.append(c,h),this.o.overlayEl.appendChild(l);const u=this.o.map.bounds,f=this.o.map.units,p=Math.random()*Math.PI*2,g=On(1.6,3),_=E=>Math.max(u.minX/f+.3,Math.min(u.maxX/f-.3,E)),m=E=>Math.max(u.minZ/f+.3,Math.min(u.maxZ/f-.3,E)),d=_e(this.o.map,e,n);this.drops.push({reward:{kind:t.kind,materialId:t.materialId,name:t.name,color:t.color,amount:t.amount},textureKey:r,mesh:a,shadow:o,tagEl:l,x:_(e),y:d+.9,z:m(n),vx:Math.cos(p)*g,vy:On(4.2,5.5),vz:Math.sin(p)*g,age:0,magnetSpeed:On(10.5,14),collected:!1,result:i})}disposeDrop(t){this.o.scene.remove(t.mesh),this.o.scene.remove(t.shadow),t.tagEl.remove()}collectDrop(t){if(t.collected)return;t.collected=!0,this.disposeDrop(t);const{credited:e,capped:n}=t.result;this.recentDrop={id:`drop_${++this.dropSeq}`,text:e<=0?`${t.reward.name} (가득 참)`:n?`${t.reward.name} +${e} (상한)`:`${t.reward.name} +${e}`,color:t.reward.color,untilMs:performance.now()+O0}}settleDrops(){for(const t of this.drops)this.collectDrop(t);this.drops=[]}updateDrops(t,e,n){const i=this.o.map.bounds,r=this.o.map.units;let a=!1;for(const o of this.drops){if(o.collected)continue;if(o.age+=t,o.age>F0){const u=_e(this.o.map,e,n),f=e-o.x,p=u+1-o.y,g=n-o.z,_=Math.hypot(f,p,g);if(_<N0){this.collectDrop(o),bn.playCoin(),a=!0;continue}const m=Math.min(_,o.magnetSpeed*t);o.x+=f/_*m,o.y+=p/_*m,o.z+=g/_*m}else{o.vy+=D0*t,o.x+=o.vx*t,o.y+=o.vy*t,o.z+=o.vz*t,o.x=Math.max(i.minX/r+.3,Math.min(i.maxX/r-.3,o.x)),o.z=Math.max(i.minZ/r+.3,Math.min(i.maxZ/r-.3,o.z));const u=_e(this.o.map,o.x,o.z);o.y<=u+co&&o.vy<0&&(o.y=u+co,o.vy=-o.vy*U0,o.vx*=cc,o.vz*=cc,Math.abs(o.vy)<.6&&(o.vy=0))}const l=_e(this.o.map,o.x,o.z);o.mesh.position.set(o.x,o.y-or/2,o.z);const c=Math.max(0,o.y-(l+co));o.shadow.position.set(o.x,l+.025,o.z);const h=Math.max(.5,1-c*.12);o.shadow.scale.set(.26*h,1,.16*h)}a&&(this.drops=this.drops.filter(o=>!o.collected))}burst(t,e,n,i,r){for(let a=0;a<i;a++){let o=this.particles.find(h=>h.life<=0);if(!o){if(this.particles.length>=P0)return;const h=new Yt({color:r,transparent:!0,depthWrite:!1,side:se}),u=new Pt(this.o.unitPlane,h);u.visible=!1,this.o.scene.add(u),o={mesh:u,mat:h,life:0,maxLife:0,vx:0,vy:0,vz:0,size:.1},this.particles.push(o)}o.mat.color.setHex(r),o.maxLife=o.life=On(.28,.55);const l=Math.random()*Math.PI*2,c=On(1.2,3.4);o.vx=Math.cos(l)*c,o.vz=Math.sin(l)*c,o.vy=On(2.2,4.6),o.size=On(.07,.14),o.mesh.position.set(t,e,n),o.mesh.scale.set(o.size,o.size,1),o.mesh.visible=!0}}updateParticles(t){for(const e of this.particles)if(!(e.life<=0)){if(e.life-=t,e.life<=0){e.mesh.visible=!1;continue}e.vy-=11*t,e.mesh.position.x+=e.vx*t,e.mesh.position.y=Math.max(.02,e.mesh.position.y+e.vy*t),e.mesh.position.z+=e.vz*t,e.mat.opacity=Math.min(1,e.life/e.maxLife*1.4)}}spawnArc(t,e,n){if(!this.arc){const l=new Yt({map:this.arcTex,transparent:!0,depthWrite:!1,side:se}),c=new Pt(this.o.unitPlane,l);c.renderOrder=5,this.o.scene.add(c),this.arc={mesh:c,mat:l,age:0}}const i=(t+n.state.xWorld)/2,r=(e+n.state.zWorld)/2,a=_e(this.o.map,i,r);this.arc.mesh.position.set(i,a+.55,Math.max(r,e)+.05);const o=n.state.xWorld<t?-1:1;this.arc.mesh.scale.set(1.5*o,1.5,1),this.arc.age=1e-4,this.arc.mesh.visible=!0}updateArc(t){const e=this.arc;if(!(!e||e.age<=0)){if(e.age+=t,e.age>=fc){e.age=0,e.mesh.visible=!1;return}e.mat.opacity=1-e.age/fc}}spawnFloater(t,e,n,i,r){var o;this.floaters.length>=I0&&((o=this.floaters.shift())==null||o.el.remove());const a=document.createElement("div");a.textContent=t,a.style.cssText=`position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform,opacity;font:800 15px Pretendard,sans-serif;color:${r};text-shadow:0 1px 3px #1E1E1E,1px 0 0 #1E1E1E,-1px 0 0 #1E1E1E,0 -1px 0 #1E1E1E;white-space:nowrap;`,this.o.overlayEl.appendChild(a),this.floaters.push({el:a,x:e+On(-.2,.2),y:n,z:i,age:0})}updateFloaters(t){for(const e of this.floaters)e.age+=t;this.floaters.some(e=>e.age>=ho)&&(this.floaters=this.floaters.filter(e=>e.age<ho?!0:(e.el.remove(),!1)))}updateNodeVisuals(t,e,n){var o;const i=this.nearestInRange(e,n),r=((o=this.session)==null?void 0:o.nodeId)??(i==null?void 0:i.state.id)??null;for(const l of this.nodes.values()){l.shakeT>0&&(l.shakeT=Math.max(0,l.shakeT-t)),l.flashT>0&&(l.flashT=Math.max(0,l.flashT-t));const c=l.shakeT>0?Math.sin(l.shakeT*90)*.06*(l.shakeT/hc):0;l.mesh.position.x=l.state.xWorld+c;const h=l.flashT>0?1+l.flashT/uc*1.6:1;l.mat.color.setRGB(h,h,h)}this.ringTargetId=r;const a=r?this.nodes.get(r):null;if(a){const l=rn[a.state.tier].heightWorld*.8*(1+Math.sin(this.pulse*4)*.04),c=_e(this.o.map,a.state.xWorld,a.state.zWorld);this.ring.visible=!0,this.ring.position.set(a.state.xWorld,c+.03,a.state.zWorld),this.ring.scale.set(l,1,l*.55),this.ringMat.opacity=this.session?.8:.5}else this.ring.visible=!1}updateRespawns(t,e,n){if(this.respawns.length)for(const i of this.respawns.slice()){if(t<i.readyAtMs)continue;const r=Array.from(this.nodes.values(),o=>o.state),[a]=Va(this.o.map,this.cfg,r,1,{lifeLevel:this.lifeLevel,avoidPointWorld:{x:e,z:n},nextId:()=>`ore_c${++this.idSeq}`});a?(this.addNode(a),this.respawns.splice(this.respawns.indexOf(i),1)):i.readyAtMs=t+this.cfg.respawnRetrySec*1e3}}projectOverlay(t,e,n){var a;if(this.disposed)return;const i=this.nearestInRange(this.lastSelf.x,this.lastSelf.z),r=((a=this.session)==null?void 0:a.nodeId)??null;for(const o of this.nodes.values()){const l=o.state,c=l.id===r,h=!r&&(i==null?void 0:i.state.id)===l.id,u=l.hp<l.maxHp||c||h,f=u||h?t(l.xWorld,_e(this.o.map,l.xWorld,l.zWorld)+rn[l.tier].heightWorld+.2,l.zWorld,e,n):null;if(!f||!u){o.rootEl.style.visibility="hidden";continue}o.rootEl.style.visibility="visible",o.rootEl.style.transform=`translate3d(${f.sx.toFixed(1)}px, ${f.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,o.rootEl.style.zIndex=String(Math.round((1-f.depth)*1e3)+400),o.barFill.style.width=`${Math.max(0,l.hp/l.maxHp*100).toFixed(1)}%`;const p=this.activity==="logging",g=c?p?"벌목 중…":"채굴 중…":h?p?"[Z] 벌목":"[Z] 채굴":"";g!==o.badgeText&&(o.badgeText=g,o.badgeEl.textContent=g,o.badgeEl.style.display=g?"block":"none")}for(const o of this.drops){if(o.collected)continue;const l=t(o.x,o.y+.45,o.z,e,n);if(!l){o.tagEl.style.visibility="hidden";continue}o.tagEl.style.visibility="visible",o.tagEl.style.transform=`translate3d(${l.sx.toFixed(1)}px, ${l.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,o.tagEl.style.zIndex=String(Math.round((1-l.depth)*1e3)+450)}for(const o of this.floaters){const l=o.age/ho,c=t(o.x,o.y+l*.9,o.z,e,n);if(!c){o.el.style.visibility="hidden";continue}o.el.style.visibility="visible",o.el.style.opacity=String(Math.max(0,1-l*l).toFixed(2)),o.el.style.transform=`translate3d(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,o.el.style.zIndex=String(Math.round((1-c.depth)*1e3)+600)}}buildHud(){const t=i=>({id:i.state.id,name:rn[i.state.tier].name,tier:i.state.tier,hp:i.state.hp,maxHp:i.state.maxHp}),e=this.session?this.nodes.get(this.session.nodeId):null,n=this.nearestInRange(this.lastSelf.x,this.lastSelf.z);return{activity:this.activity,nearbyNode:n?t(n):null,activeNode:e?{...t(e),progressPct:Math.round((1-e.state.hp/e.state.maxHp)*100)}:null,activeCount:this.nodes.size,maxCount:this.cfg.maxNodes,recentDrop:this.recentDrop?{id:this.recentDrop.id,text:this.recentDrop.text,color:this.recentDrop.color}:null}}emitHud(t=!1){var i,r,a;const e=this.buildHud(),n=[e.nearbyNode?`${e.nearbyNode.id}:${e.nearbyNode.hp}`:"-",e.activeNode?`${e.activeNode.id}:${e.activeNode.hp}:${Math.floor(e.activeNode.progressPct/5)}`:"-",e.activeCount,((i=e.recentDrop)==null?void 0:i.id)??"-"].join("|");!t&&n===this.lastHudKey||(this.lastHudKey=n,(a=(r=this.o).onHudChange)==null||a.call(r,e))}flushLootOnDestroy(){this.flushed=!0}dispose(){var t,e,n;if(!this.disposed){this.disposed=!0,this.session=null;for(const i of Array.from(this.nodes.values()))this.removeNode(i);for(const i of this.fallingTrees)this.disposeFallingTree(i);this.fallingTrees=[];for(const i of this.drops)this.disposeDrop(i);this.drops=[];for(const i of this.particles)this.o.scene.remove(i.mesh),i.mat.dispose();this.particles=[];for(const i of this.floaters)i.el.remove();this.floaters=[],this.arc&&(this.o.scene.remove(this.arc.mesh),this.arc.mat.dispose(),this.arc=null),this.o.scene.remove(this.ring);for(const i of this.ownedGeos)i.dispose();for(const i of this.ownedMats)i.dispose();for(const i of this.dropMats.values())i.dispose();this.dropMats.clear();for(const i of Object.values(this.veinTex))i.dispose();for(const i of this.spriteTex.values())(t=i.full)==null||t.dispose(),(e=i.top)==null||e.dispose(),(n=i.stump)==null||n.dispose();this.spriteTex.clear();for(const i of Object.values(this.dropTex))i.dispose();this.arcTex.dispose()}}}const B0="#17141c";function gc(s,t){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=s,e.height=t;const n=e.getContext("2d");return n?{canvas:e,ctx:n}:null}function vr(s,t=!1,e=!1){const n=new Yn(s);return n.colorSpace=ue,n.magFilter=ne,n.minFilter=ne,n.generateMipmaps=!1,t&&(n.wrapS=je),e&&(n.wrapT=je),n.needsUpdate=!0,n}function k0(s,t,e){const n=s.getImageData(0,0,t,e),i=n.data;for(let r=3;r<i.length;r+=4)i[r]=i[r]>=110?255:0;s.putImageData(n,0,0)}function xr(s,t,e,n){const i=Math.floor(s/e),r=Math.floor(t/e),a=gc(i,r),o=gc(s,t);return!a||!o?null:(n(a.ctx,i,r),k0(a.ctx,i,r),o.ctx.imageSmoothingEnabled=!1,o.ctx.drawImage(a.canvas,0,0,s,t),o.canvas)}function G0(){const s=xr(64,128,2,(t,e,n)=>{t.fillStyle="#4f9fcb",t.fillRect(0,0,e,n);for(let i=0;i<e;i++){const r=(i*37+11)%17,a=r<4?"#3b84b2":r>13?"#6fbde3":null;a&&(t.fillStyle=a,t.fillRect(i,0,1,n));for(let o=0;o<3;o++){const l=(i*23+o*41)%n,c=4+(i*7+o*5)%9;t.fillStyle=o===0?"#e8f9ff":"#a6e4f7";for(let h=0;h<c;h++)t.fillRect(i,(l+h)%n,1,1)}}});return s?vr(s,!0,!0):null}function H0(){const s=xr(128,32,2,(t,e,n)=>{t.clearRect(0,0,e,n);const i=[[4,9,4],[12,7,5],[21,10,4],[29,8,5],[38,9,4],[46,7,5],[55,10,4],[62,8,3],[8,12,3],[25,12,3],[42,12,3],[58,12,3]];for(const[r,a,o]of i)for(let l=-o;l<=o;l++)for(let c=-o;c<=o;c++){const h=Math.hypot(c,l);h>o||(t.fillStyle=h>o-1.2?"#bfeaf7":"#f4fbff",t.fillRect(((r+c)%e+e)%e,a+l,1,1))}});return s?vr(s,!0,!1):null}function V0(){const s=xr(24,24,2,t=>{t.fillStyle=B0,t.fillRect(5,1,2,2),t.fillRect(4,3,4,8),t.fillRect(5,11,2,1),t.fillStyle="#d93636",t.fillRect(5,3,2,4),t.fillStyle="#ff6b6b",t.fillRect(5,3,1,2),t.fillStyle="#f4f1ea",t.fillRect(5,7,2,3)});return s?vr(s):null}function W0(){const s=xr(64,64,2,(t,e,n)=>{const i=e/2,r=n/2;for(let a=0;a<n;a++)for(let o=0;o<e;o++){const l=Math.hypot(o+.5-i,a+.5-r);l>=11&&l<=14&&(t.fillStyle=l>=12.2&&l<=13.2?"#e8f9ff":"#7ad3f0",t.fillRect(o,a,1,1))}});return s?vr(s):null}const _c=1.6;function X0(s){const e=[{y:s.topY+.012,z:s.z-.06},{y:s.topY-.1,z:s.z+.2},{y:s.bottomY+.01,z:s.z+.2}],n=[0];for(let c=1;c<e.length;c++)n.push(n[c-1]+Math.hypot(e[c].y-e[c-1].y,e[c].z-e[c-1].z));const i=n[n.length-1],r=s.maxX-s.minX,a=[],o=[];for(let c=0;c<e.length-1;c++){const h=e[c],u=e[c+1],f=(i-n[c])/_c,p=(i-n[c+1])/_c;for(const[g,_,m,d]of[[s.minX,u,0,p],[s.maxX,u,r,p],[s.maxX,h,r,f],[s.minX,u,0,p],[s.maxX,h,r,f],[s.minX,h,0,f]])a.push(g,_.y,_.z),o.push(m,d)}const l=new Ve;return l.setAttribute("position",new ye(a,3)),l.setAttribute("uv",new ye(o,2)),l.computeBoundingSphere(),l}const q0=2600,vc=.85,Y0=1.9;class $0{constructor(t){w(this,"o");w(this,"lifeLevel");w(this,"state","idle");w(this,"bobberX",0);w(this,"bobberZ",0);w(this,"castWaterY",0);w(this,"castAtMs",0);w(this,"biteAtMs",0);w(this,"biteExpireMs",0);w(this,"nearWater",!1);w(this,"checkedAt",{x:1/0,z:1/0});w(this,"seenAt",{x:1/0,z:1/0});w(this,"recentCatch",null);w(this,"catchSeq",0);w(this,"hudDirty",!0);w(this,"lastHudEmitMs",0);w(this,"sceneObjects",[]);w(this,"geometries",[]);w(this,"materials",[]);w(this,"textures",[]);w(this,"waterMeshes",[]);w(this,"solidMeshes",[]);w(this,"waterfalls",[]);w(this,"bobberMesh");w(this,"ringMesh");w(this,"ringMat");w(this,"ringAge",99);w(this,"lineGeo");w(this,"lineMesh");w(this,"biteBadgeEl");w(this,"floaters",[]);w(this,"disposed",!1);this.o=t,this.lifeLevel=t.initialLifeLevel;for(const a of t.cfg.waterfalls??[])this.buildWaterfall(a);const e=this.ownTex(V0()),n=this.ownMat(new Yt({map:e??void 0,color:e?16777215:14235190,transparent:!0,alphaTest:.1}));this.bobberMesh=this.add(new Pt(t.unitPlane,n)),this.bobberMesh.scale.set(.45,.45,1),this.bobberMesh.visible=!1;const i=this.ownTex(W0());this.ringMat=this.ownMat(new Yt({map:i??void 0,color:16777215,transparent:!0,opacity:0,depthWrite:!1})),this.ringMesh=this.add(new Pt(t.unitPlane,this.ringMat)),this.ringMesh.rotation.x=-Math.PI/2,this.ringMesh.visible=!1,this.lineGeo=this.ownGeo(new Ve().setFromPoints([new z,new z]));const r=this.ownMat(new Qc({color:15394003,transparent:!0,opacity:.85}));this.lineMesh=this.add(new cf(this.lineGeo,r)),this.lineMesh.visible=!1,this.lineMesh.frustumCulled=!1,this.biteBadgeEl=document.createElement("div"),this.biteBadgeEl.className="mine-node-tag",this.biteBadgeEl.style.display="none",this.biteBadgeEl.style.pointerEvents="none",this.biteBadgeEl.innerHTML='<span class="mine-node-badge" style="background:#b3262e;color:#f4f1ea;border-color:#1e1e1e;">! 입질! [Z / 클릭]</span>',t.overlayEl.appendChild(this.biteBadgeEl)}ownGeo(t){return this.geometries.push(t),t}ownMat(t){return this.materials.push(t),t}ownTex(t){return t&&this.textures.push(t),t}add(t){return this.o.scene.add(t),this.sceneObjects.push(t),t}buildWaterfall(t){const e=this.ownTex(G0()),n=this.ownMat(new Yt({map:e??void 0,color:e?16777215:7323107,transparent:!0,opacity:.94,side:se,depthWrite:!1})),i=this.add(new Pt(this.ownGeo(X0(t)),n));i.renderOrder=1,this.solidMeshes.push(i);const r=t.maxX-t.minX,a=(t.minX+t.maxX)/2,o=this.ownTex(H0()),l=this.ownTex(o?o.clone():null);o&&o.repeat.set(Math.max(1,Math.round(r+.8)),1),l&&(l.repeat.set(Math.max(1,Math.round(r+.4)),1),l.needsUpdate=!0);const c=m=>this.ownMat(new Yt({map:m??void 0,color:m?16777215:16055295,transparent:!0,opacity:.9,alphaTest:.05,depthWrite:!1,side:se})),h=c(o),u=c(l),f=this.ownGeo(new ze(r+.8,.9));f.rotateX(-Math.PI/2);const p=this.add(new Pt(f,h));p.position.set(a,t.bottomY+.015,t.z+.62),p.renderOrder=2;const g=this.ownGeo(new ze(r+.4,.5));g.translate(0,.25,0);const _=this.add(new Pt(g,u));_.position.set(a,t.bottomY-.04,t.z+.26),_.renderOrder=2,this.waterfalls.push({sheetTex:e,foamFlatTex:o,foamWallTex:l,foamFlat:p,foamWall:_,foamFlatMat:h,foamWallMat:u,phase:0})}setLifeLevel(t){this.lifeLevel=Math.max(1,Math.floor(t||1))}isActive(){return this.state!=="idle"}isBiting(){return this.state==="biting"}setWaterSurfaces(t){this.waterMeshes.splice(0,this.waterMeshes.length,...t)}pickWater(t,e){var r;const n=t.intersectObjects(this.waterMeshes,!1)[0];if(!n)return null;const i=((r=t.intersectObjects(this.solidMeshes,!1).find(a=>a.object.visible))==null?void 0:r.distance)??1/0;return n.distance<Math.min(e,i)-1e-4?{x:n.point.x,z:n.point.z}:null}handleZPress(t,e){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}if(this.state==="waiting"){this.cancel(!0);return}this.tryCast(t,e)}}handleLakeClick(t,e,n){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}this.state!=="waiting"&&this.tryCast(t,e,n)}}cancel(t=!1){var e,n;this.state!=="idle"&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.hudDirty=!0,t||(n=(e=this.o).onNotice)==null||n.call(e,"낚시를 중단했어요."))}tryCast(t,e,n){var o,l,c,h;if(!Pr(this.o.map,t,e)){(l=(o=this.o).onNotice)==null||l.call(o,"물가 가까이에서 낚싯대를 던져 주세요.");return}const i=Pr(this.o.map,t,e,n);if(!i){(h=(c=this.o).onNotice)==null||h.call(c,"거기까지는 줄이 안 닿아요. 조금 더 가까운 물을 눌러 주세요.");return}if(this.o.mayFish&&!this.o.mayFish())return;this.bobberX=i.x,this.bobberZ=i.z,this.castWaterY=i.waterY;const r=performance.now();this.castAtMs=r;const a=this.o.cfg.minWaitSec+Math.random()*Math.max(0,this.o.cfg.maxWaitSec-this.o.cfg.minWaitSec);this.biteAtMs=r+a*1e3,this.biteExpireMs=this.biteAtMs+this.o.cfg.biteWindowSec*1e3,this.state="waiting",this.bobberMesh.visible=!0,this.lineMesh.visible=!0,this.triggerRing(this.bobberX,this.bobberZ),bn.playMagic(),this.hudDirty=!0}reelIn(){var a,o,l,c,h,u;if(this.state!=="biting")return;if(this.o.mayFish&&!this.o.mayFish())return this.cancel(!0);const t=wh(this.lifeLevel,this.o.cfg.enhanceStoneChance);this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.triggerRing(this.bobberX,this.bobberZ);const e=(o=(a=this.o).onLootCollected)==null?void 0:o.call(a,{kind:"life_material",materialId:t.materialId,name:t.name,color:t.color,amount:1});t.enhanceStone&&((c=(l=this.o).onLootCollected)==null||c.call(l,{kind:"enhance_stone",name:"강화석",color:"#7FD6C2",amount:1})),(u=(h=this.o).onExpGain)==null||u.call(h,t.lifeExp,t.name),bn.playCoin();const n=e&&e.capped?" (가득 참)":"",i=t.enhanceStone?" + 강화석 1":"",r=`${t.name} 1마리${i}${n}`;this.recentCatch={id:`fish_${++this.catchSeq}`,text:r,color:t.color,atMs:performance.now()},this.spawnFloater(`+${t.name}`,this.bobberX,this.castWaterY+.75,this.bobberZ,t.color),this.hudDirty=!0}triggerRing(t,e){this.ringAge=0,this.ringMesh.position.set(t,this.castWaterY+.02,e),this.ringMesh.visible=!0}spawnFloater(t,e,n,i,r){const a=document.createElement("div");a.className="mine-floater",a.style.display="none",a.textContent=t,a.style.color=r,this.o.overlayEl.appendChild(a),this.floaters.push({el:a,x:e,y:n,z:i,age:0})}update(t,e,n,i){var l,c,h,u;if(this.disposed)return;const r=performance.now(),a=Math.hypot(e-this.checkedAt.x,n-this.checkedAt.z),o=e===this.seenAt.x&&n===this.seenAt.z;if(this.seenAt={x:e,z:n},a>.2||o&&a>0){this.checkedAt={x:e,z:n};const f=Pr(this.o.map,e,n)!==null;f!==this.nearWater&&(this.nearWater=f,this.hudDirty=!0)}this.recentCatch&&r-this.recentCatch.atMs>q0&&(this.recentCatch=null,this.hudDirty=!0),this.state==="waiting"&&r>=this.biteAtMs?(this.state="biting",this.triggerRing(this.bobberX,this.bobberZ),bn.playMagic(),this.hudDirty=!0):this.state==="biting"&&r>=this.biteExpireMs&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",(c=(l=this.o).onNotice)==null||c.call(l,"입질을 놓쳤어요! 다시 낚싯대를 던져 보세요."),this.hudDirty=!0);for(const f of this.waterfalls){f.phase+=t,f.sheetTex&&(f.sheetTex.offset.y=(f.sheetTex.offset.y+t*Y0)%1),f.foamFlatTex&&(f.foamFlatTex.offset.x=(f.foamFlatTex.offset.x+t*.35)%1),f.foamWallTex&&(f.foamWallTex.offset.x=(f.foamWallTex.offset.x-t*.55+1)%1);const p=Math.sin(f.phase*7.5);f.foamWall.scale.set(1,.85+p*.18,1),f.foamFlat.scale.set(1,1,.9+Math.sin(f.phase*4.3)*.12),f.foamWallMat.opacity=.78+p*.14,f.foamFlatMat.opacity=.72+Math.sin(f.phase*5.1+1.3)*.12}if(this.state!=="idle"){const f=(r-this.castAtMs)/1e3,p=this.castWaterY,g=this.state==="biting"?p-.03+Math.sin(f*26)*.1:p+.08+Math.sin(f*3.5)*.03;this.bobberMesh.position.set(this.bobberX,g,this.bobberZ);const _=this.lineGeo.getAttribute("position");_.setXYZ(0,e,i+1.15,n),_.setXYZ(1,this.bobberX,g+.12,this.bobberZ),_.needsUpdate=!0}if(this.ringMesh.visible){this.ringAge+=t;const f=.65;if(this.ringAge>=f)this.ringMesh.visible=!1;else{const p=this.ringAge/f,g=.55+p*1.45;this.ringMesh.scale.set(g,g,1),this.ringMat.opacity=(1-p)*.85}}for(const f of this.floaters)f.age+=t;if(this.hudDirty||this.state==="biting"&&r-this.lastHudEmitMs>60){this.hudDirty=!1,this.lastHudEmitMs=r;const f=this.state==="biting"?Math.max(0,Math.min(100,(this.biteExpireMs-r)/Math.max(1,this.biteExpireMs-this.biteAtMs)*100)):0;(u=(h=this.o).onHudChange)==null||u.call(h,{state:this.state,nearWater:this.nearWater,biteRemainPct:f,recentCatch:this.recentCatch?{id:this.recentCatch.id,text:this.recentCatch.text,color:this.recentCatch.color}:null})}}projectOverlay(t,e,n){if(!this.disposed){if(this.state==="biting"){const i=t(this.bobberX,this.castWaterY+.72,this.bobberZ,e,n);i?(this.biteBadgeEl.style.display="block",this.biteBadgeEl.style.left=`${i.sx}px`,this.biteBadgeEl.style.top=`${i.sy}px`):this.biteBadgeEl.style.display="none"}else this.biteBadgeEl.style.display="none";for(let i=this.floaters.length-1;i>=0;i--){const r=this.floaters[i];if(r.age>=vc){r.el.remove(),this.floaters.splice(i,1);continue}const a=t(r.x,r.y+r.age*1.1,r.z,e,n);a?(r.el.style.display="block",r.el.style.left=`${a.sx}px`,r.el.style.top=`${a.sy}px`,r.el.style.opacity=`${Math.max(0,1-r.age/vc)}`):r.el.style.display="none"}}}dispose(){if(!this.disposed){this.disposed=!0;for(const t of this.sceneObjects)this.o.scene.remove(t);this.sceneObjects.length=0,this.waterMeshes.length=0,this.solidMeshes.length=0,this.waterfalls.length=0;for(const t of this.geometries)t.dispose();for(const t of this.materials)t.dispose();for(const t of this.textures)t.dispose();this.geometries.length=0,this.materials.length=0,this.textures.length=0,this.biteBadgeEl.remove();for(const t of this.floaters)t.el.remove();this.floaters=[]}}}class lh extends Error{}const xc=6e3,K0=1500,da=1.5,pa=1.2,dr=.07,Z0=da*2+dr+.3,Mc=pa*2+dr+.3,j0=1.25,J0=64/80,js=236,po={empty:14206875,mine:15781748,other:10992088},is=s=>`${s.toLocaleString("ko-KR")}G`,Js=s=>{const t=Math.max(0,Math.ceil(s/1e3));return t>=3600?`${Math.floor(t/3600)}시간 ${Math.floor(t%3600/60)}분`:`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`};class Q0{constructor(t){w(this,"o");w(this,"ownedGeos",[]);w(this,"ownedMats",[]);w(this,"textures",new Map);w(this,"materials",new Map);w(this,"frameMats");w(this,"groundGeo");w(this,"frameGeo");w(this,"cursor");w(this,"cursorMat");w(this,"plots",[]);w(this,"meshToTile",new Map);w(this,"interactive",[]);w(this,"panelEl");w(this,"state",null);w(this,"clockOffset",0);w(this,"selection",null);w(this,"selectedCrop","sun_wheat");w(this,"busy",!1);w(this,"fetching",!1);w(this,"refreshSeq",0);w(this,"mutationSeq",0);w(this,"rev",0);w(this,"plotJson",[]);w(this,"liveText","");w(this,"pollTimer",xc/1e3);w(this,"lastFetchAt",0);w(this,"failedOnce",!1);w(this,"panelKey","");w(this,"panelSize",{w:js,h:140});w(this,"liveEl",null);w(this,"time",0);w(this,"disposed",!1);this.o=t,this.groundGeo=new ze(da,pa),this.groundGeo.rotateX(-Math.PI/2),this.frameGeo=new ze(Z0,Mc),this.frameGeo.rotateX(-Math.PI/2),this.ownedGeos.push(this.groundGeo,this.frameGeo);const e=(n,i={})=>{const r=new Yt({color:n,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,...i});return this.ownedMats.push(r),r};this.frameMats={empty:e(po.empty),mine:e(po.mine),other:e(po.other)},this.cursorMat=e(16773800,{transparent:!0,opacity:.55,depthWrite:!1,polygonOffsetFactor:-3}),this.cursor=new Pt(this.groundGeo,this.cursorMat),this.cursor.visible=!1,this.cursor.scale.set(1.04,1,1.06),t.scene.add(this.cursor);for(const n of Wa)this.plots.push(this.buildPlot(n.plotIndex,n.x,n.z));this.panelEl=document.createElement("div"),this.panelEl.className="ui-panel",this.panelEl.setAttribute("role","dialog"),this.panelEl.setAttribute("aria-label","농장 장부"),this.panelEl.style.cssText=`position:absolute;left:0;top:0;width:${js}px;box-sizing:border-box;padding:10px 12px;pointer-events:auto;visibility:hidden;z-index:20;max-height:calc(100% - 24px);overflow-y:auto;overscroll-behavior:contain;font-family:Pretendard,sans-serif;color:var(--ui-text,#1E1E1E);display:flex;flex-direction:column;gap:8px;`,t.overlayEl.appendChild(this.panelEl),this.refresh()}buildPlot(t,e,n){const i=new Pt(this.frameGeo,this.frameMats.empty);i.position.set(e,.015,n),this.o.scene.add(i);const r=[];for(let c=0;c<va;c++){const h=c%2,u=c>>1,f=e+(h-.5)*(da+dr),p=n+(u-.5)*(pa+dr),g="soil_untilled",_=new Pt(this.groundGeo,this.material(g));_.position.set(f,.03,p),this.o.scene.add(_);const m=new Pt(this.o.unitPlane,this.material("crop_growing"));m.position.set(f,0,p+.2),m.visible=!1,this.o.scene.add(m);const d={plotIndex:t,tileIndex:c,x:f,z:p,ground:_,crop:m,groundKey:g,cropKey:"",cropScale:1,phase:(t*7+c*3)%6.28,status:"untilled"};r.push(d),this.meshToTile.set(_,d),this.meshToTile.set(m,d),this.interactive.push(_,m)}const a=document.createElement("div");a.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:2px;";const o=document.createElement("span");o.style.cssText="padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;border:1px solid var(--ui-line-strong,#1E1E1E);";const l=document.createElement("span");return l.style.cssText="display:none;padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);",l.textContent="💧 물 필요",a.append(o,l),this.o.overlayEl.appendChild(a),{plotIndex:t,cx:e,cz:n,frame:i,tiles:r,badgeEl:a,ownerEl:o,waterEl:l,badgeKey:""}}material(t){const e=this.materials.get(t);if(e)return e;let n=this.textures.get(t);if(!n){const a=oh(t);a&&(this.textures.set(t,a),n=a)}const i=t.startsWith("crop_"),r=new Yt({map:n??null,color:n?16777215:9071168,alphaTest:i?.35:0,side:i?se:Cn,polygonOffset:!i,polygonOffsetFactor:-2,polygonOffsetUnits:-2});return this.materials.set(t,r),this.ownedMats.push(r),r}async refresh(){var n,i;if(this.fetching||this.disposed)return;this.fetching=!0,this.lastFetchAt=performance.now();const t=++this.refreshSeq,e=this.mutationSeq;try{const r=await this.o.backend.fetchState();if(this.disposed)return;if(t!==this.refreshSeq||e!==this.mutationSeq){this.pollTimer=Math.min(this.pollTimer,.5);return}this.failedOnce=!1,this.state=r,this.clockOffset=r.serverNow-Date.now(),this.applyState()}catch(r){!this.failedOnce&&!this.disposed&&((i=(n=this.o).onNotice)==null||i.call(n,r instanceof Error?r.message:"농장 정보를 불러오지 못했어요.")),this.failedOnce=!0}finally{this.fetching=!1}}now(){return Date.now()+this.clockOffset}applyState(){if(this.state){for(const t of this.state.plots)this.applyPlot(t);this.renderPanel()}}plotState(t){var e;return(e=this.state)==null?void 0:e.plots[t]}applyPlot(t){const e=this.plots[t.plotIndex];if(!e||!this.state)return;this.state.plots[t.plotIndex]=t;const n=JSON.stringify(t);n!==this.plotJson[t.plotIndex]&&(this.plotJson[t.plotIndex]=n,this.rev++),e.frame.material=t.isMine?this.frameMats.mine:t.ownerNickname?this.frameMats.other:this.frameMats.empty;let i=!1;for(const l of t.tiles){const c=e.tiles[l.tileIndex];if(!c)continue;c.status=l.status;const h=l.status==="untilled"?"soil_untilled":"soil_tilled";if(h!==c.groundKey&&(c.groundKey=h,c.ground.material=this.material(h)),(l.status==="growing"||l.status==="needs_water"||l.status==="withered"||l.status==="ready")&&Di(l.cropId)){const p=`${l.status==="withered"?"crop_withered":l.status==="ready"?"crop_ready":l.status==="needs_water"?"crop_needs_water":"crop_growing"}:${l.cropId}`;p!==c.cropKey&&(c.cropKey=p,c.crop.material=this.material(p));const g=l.totalStages>1?l.stage/(l.totalStages-1):1;c.cropScale=l.status==="ready"||l.status==="withered"?1:.55+.4*g,c.crop.visible=!0}else c.cropKey="",c.crop.visible=!1;l.status==="needs_water"&&(i=!0)}const r=this.state.nextPlotPrice,a=t.isMine?"내 밭":t.ownerNickname??`빈 땅 · ${r===null?"구매 한도":is(r)}`,o=`${a}|${t.isMine}|${t.ownerNickname===null}|${i}`;if(o!==e.badgeKey){e.badgeKey=o,e.ownerEl.textContent=a;const l=t.isMine;e.ownerEl.style.background=l?"var(--ui-text,#1E1E1E)":"var(--ui-panel-solid,#F4F1EA)",e.ownerEl.style.color=l?"var(--ui-panel-solid,#F4F1EA)":"var(--ui-text,#1E1E1E)",e.waterEl.style.display=i?"block":"none"}}getInteractiveMeshes(){return this.interactive}pick(t){const e=t.intersectObjects(this.interactive,!1);for(const n of e){if(!n.object.visible)continue;const i=this.meshToTile.get(n.object);if(i)return{plotIndex:i.plotIndex,tileIndex:i.tileIndex,distance:n.distance}}return null}select(t,e){var r;const n=(r=this.plots[t])==null?void 0:r.tiles[e];this.selection={plotIndex:t,tileIndex:e},n&&(this.cursor.position.set(n.x,.05,n.z),this.cursor.visible=!0),this.renderPanel(!0);const i=Wa[t];return{x:(n==null?void 0:n.x)??0,z:((i==null?void 0:i.z)??0)+(n&&i&&n.z<i.z?-2:2)}}closePanel(){this.selection&&(this.selection=null,this.cursor.visible=!1,this.panelKey="",this.panelEl.style.visibility="hidden")}async run(t,e,n){var i,r,a,o,l,c,h;if(!(this.busy||this.disposed||((r=(i=this.o).mayAct)==null?void 0:r.call(i))===!1)){this.busy=!0,this.mutationSeq++,this.renderPanel();try{const u=t==="buy"&&((a=this.state)==null?void 0:a.nextPlotPrice)!=null?{...e,expectedPrice:this.state.nextPlotPrice}:e,f=await this.o.backend.act(t,u);if(this.disposed)return;if(this.mutationSeq++,this.state&&f.myPlotCount!==void 0){this.state.myPlotCount=f.myPlotCount,this.state.nextPlotPrice=f.nextPlotPrice??null,this.rev++;for(const p of this.state.plots)this.applyPlot(p)}this.applyPlot(f.plot),(l=(o=this.o).onNotice)==null||l.call(o,n(f))}catch(u){if(this.disposed)return;this.mutationSeq++,(h=(c=this.o).onNotice)==null||h.call(c,u instanceof lh||u instanceof Error?u.message:"농장 일을 처리하지 못했어요."),this.refresh()}finally{this.busy=!1,this.disposed||this.renderPanel()}}}btn(t,e,n,i=!1){const r=document.createElement("button");return r.type="button",r.className=e==="cta"?"ui-btn-point":"ui-btn-sub",r.textContent=t,r.disabled=i||this.busy,r.style.cssText="min-height:44px;min-width:44px;width:100%;font-size:14px;",r.addEventListener("click",n),r}line(t,e=!1){const n=document.createElement("div");return n.textContent=t,n.style.cssText=`font-size:${e?15:13}px;font-weight:${e?800:500};line-height:1.35;`,n}renderPanel(t=!1){const e=this.selection,n=e?this.plotState(e.plotIndex):void 0;if(!e||!n||!this.state){this.panelEl.style.visibility="hidden";return}const i=n.tiles[e.tileIndex],r=this.o.host.getProfile().gold??0,a=`${this.rev}|${e.plotIndex}.${e.tileIndex}|${r}|${this.busy}|${this.selectedCrop}`;if(!t&&a===this.panelKey)return;this.panelKey=a,this.liveEl=null,this.liveText="";const o=[],l=n.isMine?`내 농장 ${e.plotIndex+1}번 · ${e.tileIndex+1}칸`:n.ownerNickname?`${n.ownerNickname} 님의 농장`:`빈 땅 ${e.plotIndex+1}번`;o.push(this.line(l,!0));const c=f=>{const p=this.line(f());this.liveEl={el:p,text:f},o.push(p)},h=f=>f===null?0:f-this.now();if(!n.isMine&&!n.ownerNickname){const f=this.state.nextPlotPrice;o.push(this.line(`내 부지 ${this.state.myPlotCount}/${ss}`)),f===null?o.push(this.line("부지를 모두 가졌어요.")):(o.push(this.line(`다음 부지 가격 ${is(f)} · 보유 ${is(r)}`)),o.push(this.btn(`땅 구매 (${is(f)})`,"cta",()=>void this.run("buy",{plotIndex:e.plotIndex},()=>`${e.plotIndex+1}번 부지를 샀어요.`),r<f)))}else if(n.isMine&&i){const f=Di(i.cropId)?oi[i.cropId]:null,p=Xa[i.grade]??Xa[0],g=`밭 등급 ${p.name}`;switch(i.status){case"untilled":case"withered":{i.status==="withered"&&o.push(this.line("작물이 시들었어요. 다시 갈아 주세요.")),o.push(this.line(p.pityCap>0?`${g} · 실패 ${i.failCount??0}/${p.pityCap}`:`${g} · 최고 등급`)),o.push(this.btn("개간하기","cta",()=>void this.run("till",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},()=>"밭을 갈았어요.")));break}case"tilled":{o.push(this.line(g));const _=document.createElement("div");_.style.cssText="display:flex;flex-direction:column;gap:4px;";for(const d of Ah){const E=oi[d],S=this.btn(`${E.name} ${is(E.seedPrice)}`,"sub",()=>{this.selectedCrop=d,this.renderPanel(!0)});S.setAttribute("aria-pressed",String(d===this.selectedCrop)),S.style.minHeight="44px",d===this.selectedCrop&&(S.style.borderColor="var(--ui-text,#1E1E1E)"),d===this.selectedCrop&&(S.style.fontWeight="800"),_.appendChild(S)}o.push(_);const m=oi[this.selectedCrop];o.push(this.btn("심기","cta",()=>void this.run("plant",{plotIndex:e.plotIndex,tileIndex:e.tileIndex,cropId:m.id},()=>`${m.name}을(를) 심었어요.`),r<m.seedPrice));break}case"growing":o.push(this.line(`${(f==null?void 0:f.name)??"작물"} · 성장 ${i.stage+1}/${i.totalStages}`)),c(()=>i.stage+1>=i.totalStages?`수확까지 ${Js(h(i.readyAtMs))}`:`다음 단계까지 ${Js(h(i.nextEventAtMs))}`);break;case"needs_water":o.push(this.line(`${(f==null?void 0:f.name)??"작물"} · 물이 필요해요`)),c(()=>`시들기까지 ${Js(h(i.witherAtMs))}`),o.push(this.btn("물주기","cta",()=>void this.run("water",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},()=>"물을 줬어요.")));break;case"ready":{const _=i.cropId?wc(i.cropId,i.grade):0;o.push(this.line(`${(f==null?void 0:f.name)??"작물"} 수확 가능 · ${g}`)),o.push(this.line(`예상 수확 ×${_} · 농사 EXP +${(f==null?void 0:f.lifeExp)??0}`)),o.push(this.btn("수확하기","cta",()=>void this.run("harvest",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},()=>`${(f==null?void 0:f.name)??"작물"} ×${_}을(를) 거뒀어요.`)));break}}}else if(i){const f=Di(i.cropId)?oi[i.cropId]:null;if(i.status==="needs_water")o.push(this.line(`${(f==null?void 0:f.name)??"작물"}이(가) 목말라요.`)),c(()=>`시들기까지 ${Js(h(i.witherAtMs))}`),o.push(this.btn(`물주기 도와주기 (+${To} 농사 EXP)`,"cta",()=>void this.run("water",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},p=>p.helperExp?`물을 줬어요. 농사 EXP +${p.helperExp}`:"물을 줬어요. (잠시 후에 다시 도우면 EXP를 받아요)")));else{const p=i.status==="growing"?`${(f==null?void 0:f.name)??"작물"}이(가) 자라는 중이에요.`:i.status==="ready"?`${(f==null?void 0:f.name)??"작물"}이(가) 다 익었어요.`:i.status==="withered"?"작물이 시들었어요.":"비어 있는 밭이에요.";o.push(this.line(p)),o.push(this.line("수확은 밭 주인만 할 수 있어요."))}}const u=this.btn("닫기","sub",()=>this.closePanel());u.style.minHeight="44px",o.push(u),this.panelEl.replaceChildren(...o),this.panelSize={w:js,h:0}}update(t){if(this.disposed)return;this.time+=t,this.pollTimer-=t;const e=performance.now()-this.lastFetchAt;let n=this.pollTimer<=0;if(!n&&this.state&&e>K0){const i=this.now();n=this.state.plots.some(r=>r.tiles.some(a=>a.nextEventAtMs!==null&&a.nextEventAtMs<=i))}n&&!this.busy&&!this.fetching&&!document.hidden?(this.pollTimer=xc/1e3,this.refresh()):this.pollTimer<=0&&(this.pollTimer=1);for(const i of this.plots)for(const r of i.tiles){if(!r.crop.visible)continue;const a=r.status==="needs_water"?Math.sin(this.time*6+r.phase)*.03:0,o=r.status==="ready"?1+Math.sin(this.time*3+r.phase)*.035:1,l=j0*r.cropScale*o;r.crop.scale.set(l*J0*(1+a),l,1)}if(this.cursor.visible&&(this.cursorMat.opacity=.4+Math.sin(this.time*5)*.15),this.liveEl){const i=this.liveEl.text();i!==this.liveText&&(this.liveText=i,this.liveEl.el.textContent=i)}this.selection&&this.renderPanel()}projectOverlay(t,e,n){var u;if(this.disposed)return;for(const f of this.plots){const p=t(f.cx,.15,f.cz-Mc/2-.05,e,n);if(!p||!this.state){f.badgeEl.style.visibility="hidden";continue}f.badgeEl.style.visibility="visible",f.badgeEl.style.transform=`translate(${p.sx.toFixed(1)}px,${p.sy.toFixed(1)}px) translate(-50%,-100%)`}const i=this.selection,r=i?(u=this.plots[i.plotIndex])==null?void 0:u.tiles[i.tileIndex]:null;if(!i||!r||!this.panelKey)return;const a=t(r.x,1.6,r.z,e,n);if(!a){this.panelEl.style.visibility="hidden";return}const o=this.panelEl.offsetWidth||js,l=this.panelEl.offsetHeight||this.panelSize.h||140,c=Math.max(8,Math.min(e-o-8,a.sx-o/2)),h=Math.max(8,Math.min(n-l-8,a.sy-l-10));this.panelEl.style.visibility="visible",this.panelEl.style.transform=`translate(${c.toFixed(0)}px,${h.toFixed(0)}px)`}dispose(){if(!this.disposed){this.disposed=!0;for(const t of this.plots){this.o.scene.remove(t.frame);for(const e of t.tiles)this.o.scene.remove(e.ground),this.o.scene.remove(e.crop);t.badgeEl.remove()}this.o.scene.remove(this.cursor),this.panelEl.remove();for(const t of this.ownedGeos)t.dispose();for(const t of this.ownedMats)t.dispose();for(const t of this.textures.values())t.dispose();this.textures.clear(),this.materials.clear(),this.meshToTile.clear(),this.interactive.length=0,this.plots.length=0}}}const t_={"solaris_mine/f1":{lantern:.55,lanternColor:"#ffb566"},"solaris_mine/f2":{lantern:.35,lanternColor:"#9fd8ff",caustics:.5,causticColor:"#4fe3ff"},"solaris_mine/f3":{lantern:.4,lanternColor:"#ffe0a0",beams:14,beamColor:"#ffd27a"},"solaris_lumber/f1":{lantern:0,canopy:.85,beams:26,beamColor:"#ffe9a8",sources:{sawdust:[[-5,-20]]}},"solaris_lumber/f2":{lantern:.35,lanternColor:"#b4ffe6",canopy:.5,beams:8,beamColor:"#7ff5d0"},"solaris_fishing/f1":{lantern:0,clouds:.35,caustics:.16,causticColor:"#fff4c8",beams:8,beamColor:"#fff2c4",sources:{spray:[[3.5,-13.5],[14.5,-13.5]]}},"solaris_fishing/f2":{lantern:.3,lanternColor:"#bcd8ff",caustics:.75,causticColor:"#5fb4ff",beams:9,beamColor:"#cfe4ff"},"solaris_farm/f1":{lantern:0,clouds:.45},"solaris_farm/f2":{lantern:.45,lanternColor:"#ffc987",beams:5,beamColor:"#ffdf9a"}},e_=14,n_={canopy:0,clouds:0,caustics:0,causticColor:"#6fd0ff",lantern:.5,lanternColor:"#ffd9a0"},i_=`
varying vec3 vFieldPos;
uniform float uTime;
#ifdef FIELD_SWAY
uniform float uSway;
#endif
`,s_=`
vec4 fieldPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
fieldPos = instanceMatrix * fieldPos;
#endif
fieldPos = modelMatrix * fieldPos;
vFieldPos = fieldPos.xyz;
`,r_=`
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
`,yc=`
varying vec3 vFieldPos;
uniform float uTime;
uniform vec3 uAmbient;
uniform vec3 uKey;
uniform vec4 uLampPos[MAX_LAMPS];
uniform vec3 uLampColor[MAX_LAMPS];
uniform vec3 uPlayer;
uniform vec4 uAir; // canopy, clouds, caustics, lantern
uniform vec3 uCausticColor;
uniform vec3 uLanternColor;
uniform sampler2D uNoise;
uniform float uCutaway;
uniform vec4 uRoom;
#ifdef FIELD_GLOW
uniform float uGlow;
#endif
#ifdef FIELD_CAP
uniform float uCap;
#endif
vec3 fieldLight(vec3 p) {
  vec3 q = (floor(p * 24.0) + 0.5) / 24.0;
  float key = 1.0;
  if (uAir.x > 0.0) {
    vec2 drift = vec2(sin(uTime * 0.31), cos(uTime * 0.23)) * 0.012;
    float leaves = texture2D(uNoise, (q.xz - q.y * vec2(0.35, 0.5)) * 0.055 + drift).r * 0.65
                 + texture2D(uNoise, (q.xz - q.y * vec2(0.35, 0.5)) * 0.17 - drift * 2.0).g * 0.35;
    float spot = smoothstep(0.47, 0.56, leaves);
    key *= mix(1.0, 0.36 + spot * 1.25, uAir.x);
  }
  if (uAir.y > 0.0) key *= 1.0 - uAir.y * smoothstep(0.45, 0.62, texture2D(uNoise, q.xz * 0.011 + uTime * vec2(0.006, 0.003)).b);
  vec3 sum = uAmbient + uKey * key;
  for (int i = 0; i < MAX_LAMPS; i++) {
    vec3 d = q - uLampPos[i].xyz;
    d.y *= 0.8;
    float k = clamp(1.0 - dot(d, d) / (uLampPos[i].w * uLampPos[i].w), 0.0, 1.0);
    sum += uLampColor[i] * k * k;
  }
  vec3 dp = q - uPlayer - vec3(0.0, 1.0, 0.0);
  float near = clamp(1.0 - dot(dp, dp) / 30.0, 0.0, 1.0);
  sum += uLanternColor * near * near * uAir.w;
  if (uAir.z > 0.0) {
    vec2 w = q.xz * 0.16 + q.y * vec2(0.1, 0.16);
    float a = texture2D(uNoise, w + uTime * vec2(0.013, 0.009)).r;
    float b = texture2D(uNoise, w * 1.3 - uTime * vec2(0.011, 0.014)).g;
    sum += uCausticColor * uAir.z * smoothstep(0.075, 0.0, abs(a - b));
  }
  return sum;
}
`,o_=`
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
fieldLit = max(fieldLit, vec3(uGlow));
#endif
#ifdef FIELD_CAP
fieldLit = mix(fieldLit, vec3(dot(fieldLit, vec3(0.333))), 0.35);
fieldLit *= min(1.0, uCap / max(fieldLit.r, max(fieldLit.g, fieldLit.b)));
#endif
diffuseColor.rgb *= fieldLit;
// Bright spots roll off softly instead of clipping to flat white.
diffuseColor.rgb = mix(diffuseColor.rgb, 1.0 - exp(-diffuseColor.rgb * 1.35), 0.55);
#endif
`;function a_(){const t=new Uint8Array(65536);for(let n=0;n<3;n++){let i=1234+n*777;const r=()=>(i=Math.imul(i,1664525)+1013904223>>>0,i/4294967296),a=new Float32Array(16384);let o=0;for(const[l,c]of[[8,.5],[16,.3],[32,.2]]){const h=Array.from({length:l*l},r);o+=c;for(let u=0;u<128;u++)for(let f=0;f<128;f++){const p=f/128*l,g=u/128*l,_=Math.floor(p),m=Math.floor(g),d=(p-_)**2*(3-2*(p-_)),E=(g-m)**2*(3-2*(g-m)),S=(I,C)=>h[C%l*l+I%l],b=(S(_,m)*(1-d)+S(_+1,m)*d)*(1-E)+(S(_,m+1)*(1-d)+S(_+1,m+1)*d)*E;a[u*128+f]+=b*c}}for(let l=0;l<a.length;l++)t[l*4+n]=Math.round(a[l]/o*255)}for(let n=3;n<t.length;n+=4)t[n]=255;const e=new Pa(t,128,128,Ze);return e.wrapS=e.wrapT=je,e.magFilter=e.minFilter=Fe,e.needsUpdate=!0,e}const l_=(s,t)=>({uTime:{value:0},uAmbient:{value:new Lt(1,1,1)},uKey:{value:new Lt(0,0,0)},uLampPos:{value:Array.from({length:s},()=>new de(0,-99,0,.01))},uLampColor:{value:Array.from({length:s},()=>new Lt(0,0,0))},uPlayer:{value:new z},uAir:{value:new de(0,0,0,0)},uCausticColor:{value:new Lt},uLanternColor:{value:new Lt},uNoise:{value:t},uCutaway:{value:1},uRoom:{value:new de(-1e4,-1e4,1e4,1e4)}}),c_=new z,h_=new z;class u_{constructor(t=e_){w(this,"lampCount");w(this,"noise",a_());w(this,"uniforms");w(this,"lamps",[]);w(this,"keyBase",new Lt);w(this,"ambientBase",new Lt);this.lampCount=t,this.uniforms=l_(t,this.noise)}seesThrough(t,e){const n=this.uniforms.uPlayer.value;if(!this.uniforms.uCutaway.value||t.z<=n.z+.25)return!1;const i=c_.set(n.x,n.y+1.1,n.z).sub(e),r=h_.copy(t).sub(e),a=r.dot(i)/i.dot(i);return a>0&&a<.97&&r.addScaledVector(i,-a).length()<1.55}patch(t,e={}){const n={MAX_LAMPS:String(this.lampCount)};e.cutaway&&(n.FIELD_CUTAWAY=""),e.sway&&(n.FIELD_SWAY=""),e.unlit&&(n.FIELD_UNLIT=""),e.glow&&(n.FIELD_GLOW=""),e.cap&&(n.FIELD_CAP=""),t.defines={...t.defines,...n};const i={uSway:{value:e.sway??0},uGlow:{value:e.glow??0},uCap:{value:e.cap??0}};return t.onBeforeCompile=r=>{Object.assign(r.uniforms,this.uniforms,i),r.vertexShader=i_+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
${r_}`).replace("#include <project_vertex>",`#include <project_vertex>
${s_}`),r.fragmentShader=yc+r.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
${o_}`)},t.customProgramCacheKey=()=>`field:${Object.keys(n).join(",")}`,t}waterMaterial(t){const e=/cave|rock_blue|ruin|cellar/.test(t.wall);return new gn({defines:{MAX_LAMPS:String(this.lampCount)},uniforms:{...this.uniforms,uDeep:{value:new Lt(e?"#0d3350":"#1f6d8c")},uShallow:{value:new Lt(e?"#2f8fb0":"#5fc0c8")},uFog:{value:new Lt(t.mood.fog)}},transparent:!0,side:se,vertexShader:"varying vec3 vFieldPos; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vFieldPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",fragmentShader:`uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFog;
${yc.replace("varying vec3 vFieldPos;","varying vec3 vFieldPos;")}
void main() {
  vec2 q = floor(vFieldPos.xz * 16.0) / 16.0;
  float a = texture2D(uNoise, q * 0.07 + uTime * vec2(0.012, 0.02)).r;
  float b = texture2D(uNoise, q * vec2(0.13, 0.2) - uTime * vec2(0.018, 0.011)).g;
  float wave = a * 0.6 + b * 0.4;
  vec3 col = mix(uDeep, uShallow, floor(smoothstep(0.3, 0.72, wave) * 4.0) / 4.0);
  vec3 lit = fieldLight(vFieldPos);
  float crest = step(0.0, 0.016 - abs(a - b)) * step(0.46, wave);
  col = col * (lit * 0.9 + 0.12) + crest * (lit * 0.45 + 0.08);
  gl_FragColor = vec4(col, 0.92);
  #include <colorspace_fragment>
}`})}setFloor(t,e={}){const n={...n_,...e};this.uniforms.uRoom.value.set(t.originX-t.w/2-3,t.originZ-t.d/2-3,t.originX+t.w/2+3,t.originZ+t.d/2+3),this.ambientBase.set(t.mood.ambient),this.keyBase.set(t.mood.key).multiplyScalar(t.mood.keyStrength),this.uniforms.uAir.value.set(n.canopy,n.clouds,n.caustics,n.lantern),this.uniforms.uCausticColor.value.set(n.causticColor),this.uniforms.uLanternColor.value.set(n.lanternColor),this.lamps=(t.lights??[]).map((i,r)=>({def:i,x:i.x+t.originX,y:i.y??zn(t,i.x,i.z,i.x,i.z)+1.6,z:i.z+t.originZ,color:new Lt(i.color),phase:r*2.399}))}update(t,e,n){const i=this.uniforms;i.uTime.value=t,i.uPlayer.value.set(e.x,e.y,e.z),i.uAmbient.value.copy(this.ambientBase).multiply(n),i.uKey.value.copy(this.keyBase).multiply(n);const r=o=>Math.hypot(o.x-e.x,(o.z-e.z+4)*.9)-o.def.r*.5,a=this.lamps.length>this.lampCount?[...this.lamps].sort((o,l)=>r(o)-r(l)).slice(0,this.lampCount):this.lamps;for(let o=0;o<this.lampCount;o++){const l=a[o];if(!l){i.uLampPos.value[o].set(0,-99,0,.01),i.uLampColor.value[o].setRGB(0,0,0);continue}const c=l.def.flicker?.88+.08*Math.sin(t*9+l.phase)+.06*Math.sin(t*23.7+l.phase*3):.95+.05*Math.sin(t*1.4+l.phase);i.uLampPos.value[o].set(l.x,l.y,l.z,l.def.r),i.uLampColor.value[o].copy(l.color).multiplyScalar((l.def.i??1)*c*1.25)}}dispose(){this.noise.dispose()}}const f_=new z(30,8,26),d_=new z(8,4,5),Pi=12,p_={leaf:[["......3.","...2333.","..22331.",".223312.",".23312..",".1312...","11......"],["........","..2233..",".223333.","12222222",".111111.","........"],[".3......",".3332...",".13322..",".213322.","..21332.","...2131.","......11"],["...3....","..233...","..233...","..123...","..123...","...1...."]],petal:[["..33..",".3443.",".3443.","..32.."],["......",".3443.","..32.."],[".33...","3443..",".3432.","..22.."],["..3...","..43..","..42..","..2..."]],butterfly:[["33...33","3431343",".34143.","..313..",".32123.",".2...2."],[".3...3.",".43134.","..414..","..313..","..212.."],["..3.3..","..414..","..414..","..313..","...1..."],[".3...3.",".43134.","..414..","..313..","..212.."]],dragonfly:[[".44..44.","..4334..","11223331","..4334.."],["........",".443344.","11223331","...33..."],["........","...44...","11223331","..4..4.."],["........",".443344.","11223331","...33..."]],mote:[[".2.","242",".2."],["232","343","232"],[".2.","242",".2."],["...",".3.","..."]],dust:[["3"],["3"],["2"],["2"]],ember:[["33","42"],["34","23"],["3.",".2"],["4"]],sparkle:[["..3..","..4..","34443","..4..","..3.."],[".....","..3..",".343.","..3.."],[".....",".....","..4.."],[".....","..3..",".343.","..3.."]],drop:[["3","3","4","4"],["2","3","4","4"],["3","3","4","4"],["2","3","3","4"]],chaff:[["..33","33.."],["3333"],["33..","..33"],[".3",".3","3."]],puff:[["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."],["...2222...","..222222..",".22222222.","2222222222",".22222222.","...2222..."]]},m_={leaf_green:{sprite:"leaf",count:46,drift:[.55,-.75,.2],swing:[.7,1.5],px:.032,fps:5,colors:["#7fb84f","#9ccc5e","#5e9a43","#c3d667"]},leaf_autumn:{sprite:"leaf",count:40,drift:[.6,-.7,.22],swing:[.8,1.3],px:.033,fps:5,colors:["#e0892f","#c9552a","#edb53f","#a63d2a"]},petal:{sprite:"petal",count:48,drift:[.8,-.5,.15],swing:[.6,1.7],px:.04,fps:6,colors:["#ffc4d8","#ffe1ea","#ffffff","#ffb0c9"]},butterfly:{sprite:"butterfly",count:9,drift:[.35,0,.1],swing:[1.3,.9],px:.045,fps:9,colors:["#ffd25e","#ff9ec4","#a9c8ff","#ffffff"],y:[.6,2.4]},dragonfly:{sprite:"dragonfly",count:8,drift:[.9,0,.12],swing:[1,.7],px:.05,fps:16,colors:["#58d3c7","#e05b4f","#6ea8ff"],y:[.5,1.9]},firefly:{sprite:"mote",count:44,drift:[.12,.04,.05],swing:[1,.8],px:.045,fps:4,colors:["#d8ff7a","#a8ffb0","#fff08a"],glow:!0,blink:1.1,y:[.4,3.6]},crystal_mote:{sprite:"sparkle",count:50,drift:[.03,.16,0],swing:[.3,.6],px:.036,fps:4,colors:["#8ff2ff","#d6a8ff","#ffffff"],glow:!0,blink:.8},ember:{sprite:"ember",count:46,drift:[.12,.8,0],swing:[.35,2.2],px:.036,fps:8,colors:["#ff9a3d","#ffd070","#ff6a2a"],glow:!0,blink:1.6},dust:{sprite:"dust",count:90,drift:[.1,-.03,.04],swing:[.3,.5],px:.032,fps:1,colors:["#ffe9c0","#e6d3b0"],glow:!0,blink:.5,alpha:.5},pollen:{sprite:"dust",count:90,drift:[.25,.05,.06],swing:[.5,.8],px:.04,fps:1,colors:["#fff3a8","#ffffff","#f4ffb0"],glow:!0,blink:.6,alpha:.75},sawdust:{sprite:"chaff",count:26,drift:[.4,-.35,.1],swing:[.4,2],px:.03,fps:7,colors:["#e2bd83","#f0d5a5"]},chaff:{sprite:"chaff",count:40,drift:[1.1,-.15,.1],swing:[.4,1.9],px:.036,fps:7,colors:["#f2d77e","#ffe9ac","#dfb552"]},drip:{sprite:"drop",count:26,drift:[0,-6.5,0],swing:[0,0],px:.032,fps:1,colors:["#9fd8f0","#c9f0ff"],alpha:.75},spray:{sprite:"dust",count:60,drift:[.15,.5,.2],swing:[.5,1.8],px:.036,fps:1,colors:["#ffffff","#d6f4ff"],blink:1.4,alpha:.8,y:[0,2.2]},mist:{sprite:"puff",count:20,drift:[.35,0,0],swing:[.8,.25],px:.42,fps:1,colors:["#dcefff","#ffffff"],alpha:.1,blink:.2,y:[.2,1.3]}};function g_(s){const t=document.createElement("canvas");t.width=Pi*4,t.height=Pi;const e=t.getContext("2d"),n={1:"#6a6a6a",2:"#b4b4b4",3:"#e2e2e2",4:"#ffffff"};p_[s].forEach((r,a)=>{const o=Math.max(...r.map(h=>h.length)),l=a*Pi+Math.floor((Pi-o)/2),c=Math.floor((Pi-r.length)/2);r.forEach((h,u)=>[...h].forEach((f,p)=>{n[f]&&(e.fillStyle=n[f],e.fillRect(l+p,c+u,1,1))}))});const i=new Yn(t);return i.colorSpace=ue,i.magFilter=i.minFilter=ne,i.generateMipmaps=!1,i}const __=`
attribute vec4 aSeed;
attribute vec3 aColor;
uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uBox;
uniform vec3 uDrift;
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
}`,v_=`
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
}`;class x_{constructor(t,e=1){w(this,"group",new Vn);w(this,"emitters",[]);w(this,"owned",[]);this.density=e,t.add(this.group)}setKinds(t,e=new Map){this.clear(),t.forEach((n,i)=>{const r=m_[n];if(!r)return;const a=Math.max(1,Math.round(r.count*this.density)),o=new gf,l=new ze(1,1);o.index=l.index,o.setAttribute("position",l.getAttribute("position")),o.setAttribute("uv",l.getAttribute("uv"));const c=new Float32Array(a*4),h=new Float32Array(a*3),u=new Lt;for(let _=0;_<a;_++){for(let m=0;m<4;m++)c[_*4+m]=Math.random();u.set(r.colors[(_+i)%r.colors.length]).toArray(h,_*3)}o.setAttribute("aSeed",new hr(c,4)),o.setAttribute("aColor",new hr(h,3)),o.instanceCount=a;const f=g_(r.sprite),p=new gn({uniforms:{uTime:{value:0},uCenter:{value:new z},uBox:{value:e.has(n)?d_:f_},uDrift:{value:new z(...r.drift)},uSwing:{value:new Zt(...r.swing)},uBand:{value:new Zt(...r.y??[0,0])},uSize:{value:r.px*Pi},uFps:{value:r.fps},uBlink:{value:r.blink??0},uMap:{value:f},uLight:{value:new Lt(1,1,1)},uAlpha:{value:r.alpha??1}},vertexShader:__,fragmentShader:v_,transparent:!0,depthWrite:!1,blending:r.glow?Ni:li}),g=new Pt(o,p);g.frustumCulled=!1,g.renderOrder=6,this.group.add(g),this.emitters.push({mesh:g,mat:p,glow:r.glow??!1,sources:e.get(n)}),this.owned.push(o,l,p,f)})}update(t,e,n){var i;for(const r of this.emitters){r.mat.uniforms.uTime.value=t;const a=(i=r.sources)==null?void 0:i.reduce((o,l)=>Math.hypot(l.x-e.x,l.z-e.z)<Math.hypot(o.x-e.x,o.z-e.z)?l:o);a?r.mat.uniforms.uCenter.value.set(a.x,0,a.z):r.mat.uniforms.uCenter.value.set(e.x,e.y,e.z),r.glow||r.mat.uniforms.uLight.value.copy(n)}}clear(){this.group.clear();for(const t of this.owned)t.dispose();this.owned=[],this.emitters=[]}dispose(){this.clear(),this.group.removeFromParent()}}const Nt=96,$e=24,Ue=Nt/$e,Pe=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];function he(s,t,e=0){let n=Math.imul(s|0,374761393)^Math.imul(t|0,668265263)^Math.imul(e|0,1274126177);return n=Math.imul(n^n>>>13,1103515245),((n^n>>>16)>>>0)/4294967296}function mo(s,t,e,n){const i=Nt/e,r=s/e,a=t/e,o=Math.floor(r),l=Math.floor(a),c=(r-o)**2*(3-2*(r-o)),h=(a-l)**2*(3-2*(a-l)),u=(g,_)=>he((g%i+i)%i,(_%i+i)%i,n),f=u(o,l)+(u(o+1,l)-u(o,l))*c,p=u(o,l+1)+(u(o+1,l+1)-u(o,l+1))*c;return f+(p-f)*h}const ma=(s,t,e)=>mo(s,t,24,e)*.5+mo(s,t,12,e+1)*.3+mo(s,t,4,e+2)*.2;function ge(s,t,e,n){const i=(((e|0)%Nt+Nt)%Nt*Nt+((t|0)%Nt+Nt)%Nt)*4;s[i]=n[0],s[i+1]=n[1],s[i+2]=n[2],s[i+3]=255}function ve(s,t,e=1.5){const n=new Uint8ClampedArray(Nt*Nt*4),i=s.map(Pe);for(let r=0;r<Nt;r++)for(let a=0;a<Nt;a++){const o=(ma(a,r,t)-.5)*e+.5+(he(a,r,t+9)-.5)*.12;ge(n,a,r,i[Math.max(0,Math.min(i.length-1,Math.floor(o*i.length)))])}return n}function fn(s,t,e,n,i=1){const r=new Uint8ClampedArray(Nt*Nt*4),a=s.map(Pe),o=Pe(t),l=Nt/e;for(let c=0;c<Nt;c++)for(let h=0;h<Nt;h++){let u=9e9,f=9e9,p=0,g=0;const _=Math.floor(h/e),m=Math.floor(c*i/e),d=Math.round(l*i);for(let S=-1;S<=1;S++)for(let b=-1;b<=1;b++){const I=_+b,C=m+S,L=(I%l+l)%l,N=(C%d+d)%d,y=(I+.2+he(L,N,n)*.6)*e,x=(C+.2+he(L,N,n+1)*.6)*e,R=Math.hypot(h-y,c*i-x);R<u?(f=u,u=R,p=he(L,N,n+2),g=c*i-x):R<f&&(f=R)}if(f-u<e*.12)ge(r,h,c,o);else{const S=g<-e*.16?1:g>e*.22?-1:0,b=Math.floor(p*(a.length-2))+1+S;ge(r,h,c,a[Math.max(0,Math.min(a.length-1,b))])}}return r}function Hn(s,t,e,n,i,r,a=!1){const o=new Uint8ClampedArray(Nt*Nt*4),l=s.map(Pe),c=Pe(t);for(let h=0;h<Nt;h++){const u=Math.floor(h/n),f=h%n;for(let p=0;p<Nt;p++){const g=(p+(u%2?i:0))%Nt,_=Math.floor(g/e),m=g%e;if(f===n-1||m===e-1){ge(o,p,h,c);continue}let d=1+Math.floor(he(_,u,r)*(l.length-2));f===0||m===0?d++:(f===n-2||(a?he(Math.floor(p/7),h,r+4)<.2:he(p,h,r+4)<.07))&&d--,ge(o,p,h,l[Math.max(0,Math.min(l.length-1,d))])}}return o}function ce(s,t,e,n){for(let i=0;i<t;i++)n(s,Math.floor(he(i,1,e)*Nt),Math.floor(he(i,2,e)*Nt),he(i,3,e));return s}const ps=(s,t)=>(e,n,i,r)=>{const a=3+Math.floor(r*3);for(let o=0;o<a;o++)ge(e,n,i-o,Pe(o<2?s:t)),o<a-1&&(ge(e,n-2,i-o,Pe(s)),ge(e,n+2,i-o+1,Pe(o?t:s)))},go=(s,t,e)=>(n,i,r,a)=>{const o=2+Math.floor(a*3);for(let l=0;l<o;l++)ge(n,i+l,r-1,Pe(e)),ge(n,i+l,r,Pe(t)),ge(n,i+l,r+1,Pe(s))},ch=(...s)=>(t,e,n,i)=>{const r=Pe(s[Math.floor(i*s.length)]);ge(t,e-1,n,r),ge(t,e+1,n,r),ge(t,e,n-1,r),ge(t,e,n+1,r),ge(t,e,n,Pe("#fff3b8"))},Wn=(...s)=>(t,e,n,i)=>{const r=Pe(s[Math.floor(i*s.length)]);ge(t,e,n,r),ge(t,e+1,n,r),i>.5&&ge(t,e,n+1,r)},hs=s=>(t,e,n,i)=>{for(let r=0;r<7+i*9;r++)ge(t,e,n,Pe(s)),e+=Math.floor(he(e,n,r)*3)-1,n+=he(n,e,r)<.6?1:0},ga=(s,t)=>(e,n,i,r)=>{const a=3+Math.floor(r*4);for(let o=0;o<a;o++)ge(e,n,i-o,Pe(t)),ge(e,n+1,i-o,Pe(s))},Sc=["#35592f","#3f6a35","#4b7a3b","#588944","#669850"],_o={dirt:{make:()=>ce(ce(ve(["#3d2e25","#4a382c","#574233","#644d3b"],11),26,12,go("#2c211b","#6e5644","#8a6f58")),7,13,hs("#33261e"))},gravel:{make:()=>fn(["#3a3634","#4c4744","#5f5955","#746d67","#8a827a"],"#2b2725",8,21)},plank:{crisp:!0,make:()=>ce(Hn(["#4d3421","#64452b","#7a5636","#8f6841","#a57b4e"],"#2d1e13",48,12,24,31,!0),14,32,Wn("#2d1e13","#b98d5b"))},rail:{make:()=>fn(["#35302d","#443e3a","#564f4a","#69615a"],"#27221f",8,41)},crystal_floor:{make:()=>ce(ce(ve(["#1b2440","#222d50","#2a3761","#334373","#3d5088"],51),16,52,ga("#4a7bd0","#a7f0ff")),8,53,ga("#7c4fc9","#e3b7ff"))},ruin_tile:{crisp:!0,make:()=>ce(Hn(["#8a7550","#a08a60","#b49c6e","#c7ae7d","#dcc592"],"#54452d",32,32,0,61),9,62,hs("#6b5836"))},puddle:{make:()=>ve(["#1d3545","#234254","#2b5166","#3a6a82","#6ba3b8"],71,1.2)},grass:{make:()=>ce(ve(Sc,81),70,82,ps("#335a2d","#7fb35c"))},moss:{make:()=>ce(ve(["#22423a","#2a5145","#34614f","#40735a","#55896a"],91),40,92,Wn("#79b58a","#1c372f"))},dirt_road:{make:()=>ce(ce(ve(["#7c6040","#8d6f4b","#9d7e56","#ae8f64"],101,1.2),30,102,go("#6b5236","#b49a72","#cdb58c")),5,103,hs("#745a3c"))},leaf_litter:{make:()=>ce(ve(["#4a3a26","#57452c","#665234","#75603d"],111),190,112,Wn("#c9772f","#a4531f","#d9a441","#6e7d38","#8a3f22"))},root:{make:()=>Hn(["#33261f","#443329","#564134","#6a5141","#806451"],"#231914",96,16,40,121,!0)},sand:{make:()=>ce(ve(["#c4a878","#d0b586","#dbc295","#e6cfa5"],131,1.1),24,132,Wn("#f4e4c2","#ae9365"))},pebble:{make:()=>fn(["#6d6f70","#828586","#989b9a","#aeb1ad","#c5c7c0"],"#5a5247",12,141)},flower_grass:{make:()=>ce(ce(ve(Sc.slice(1).concat("#76a85a"),151),60,152,ps("#3c6a33","#8fc468")),34,153,ch("#ffffff","#ffd2e0","#ffc94d","#b7a4f5"))},cave_floor:{make:()=>ce(ve(["#1d2a3a","#253548","#2e4157","#394f67"],161),14,162,go("#172230","#466080","#6b89a8"))},cobble:{crisp:!0,make:()=>fn(["#6a5f55","#80746a","#968a7e","#aca093","#c2b7a8"],"#4b4239",16,171)},field_soil:{make:()=>Hn(["#4a3021","#5a3b29","#6b4731","#7c543b"],"#3a2519",96,12,0,181)},cellar_stone:{crisp:!0,make:()=>Hn(["#4b4741","#5b564f","#6b655d","#7b756c","#8c867c"],"#35312c",48,24,24,191)}},M_=()=>ce(ve(["#1c3a24","#23472b","#2b5532","#35633a"],201),80,202,ps("#1a3521","#4c8547")),Ec={rock_brown:{height:4.6,face:()=>ce(fn(["#2e231d","#3d2f26","#4e3c30","#604b3c","#75604e"],"#1e1612",24,211,1.5),6,212,hs("#1e1612")),top:()=>ve(["#120e0c","#1a1411","#231b17"],213)},rock_blue:{height:5,face:()=>ce(fn(["#1c2440","#263154","#32406a","#405182","#53689e"],"#121829",24,221,1.5),9,222,ga("#4a7bd0","#a7f0ff")),top:()=>ve(["#0b0f1c","#101628","#172036"],223)},ruin_brick:{height:4.2,crisp:!0,face:()=>ce(Hn(["#6f5a3a","#87704a","#9d855b","#b39a6d","#c9b184"],"#43361f",32,16,16,231),8,232,hs("#54452d")),top:()=>ve(["#1f180e","#2a2114","#362b1b"],233)},forest:{height:.9,face:()=>ce(ve(["#2a2118","#372b1f","#28442a","#33563a"],241),60,242,ps("#1a3521","#4c8547")),top:M_},mossy_rock:{height:2.8,face:()=>ce(fn(["#39413a","#4a534a","#5d675b","#727d6e","#8b9686"],"#262c26",24,251,1.5),90,252,Wn("#4d7a42","#639152")),top:()=>ce(ve(["#2c4a2e","#365a36","#426a3f","#507b49"],253),40,254,ps("#28452a","#6a9a57"))},giant_root:{height:3.6,face:()=>{const s=Hn(["#2b201a","#3b2c23","#4d3a2e","#60493a","#775d4a"],"#1a130f",96,16,40,261,!0),t=new Uint8ClampedArray(s.length);for(let e=0;e<Nt;e++)for(let n=0;n<Nt;n++)for(let i=0;i<4;i++)t[(e*Nt+n)*4+i]=s[(n*Nt+e)*4+i];return t},top:()=>ce(ve(["#1a2b27","#213832","#2a463d","#355548"],262),30,263,Wn("#6fd8b0","#3b7a66"))},cave_blue:{height:4.8,face:()=>fn(["#16243a","#1f314b","#2a405f","#385476","#4b6c90"],"#0e1827",24,271,1.5),top:()=>ve(["#090f19","#0d1624","#132032"],272)},hedge:{height:1.5,crisp:!0,face:()=>ce(ve(["#254c28","#2e5d30","#3a7039","#488444","#5a9a50"],281,2),24,282,ch("#ffffff","#ffd2e0")),top:()=>ce(ve(["#3a7039","#488444","#5a9a50","#6eae60"],283,1.8),40,284,Wn("#8fcb7a","#2e5d30"))},stone_wall:{height:2.2,crisp:!0,face:()=>fn(["#5b534b","#71685e","#887e72","#a09587","#b9ae9f"],"#3f3831",16,291),top:()=>fn(["#71685e","#887e72","#a09587","#b9ae9f"],"#4a4239",16,292)},cellar_brick:{height:3.6,crisp:!0,face:()=>ce(Hn(["#4a2f26","#5f3c30","#74493b","#895847","#9f6a57"],"#2c1c16",24,12,12,301),50,302,Wn("#2c1c16","#b07c67")),top:()=>ve(["#140d0a","#1c1310","#251a15"],303)}},_a=s=>Ec[s]??Ec.rock_brown;function y_(s){const t=document.createElement("canvas");return t.width=t.height=Nt,t.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(s),Nt,Nt),0,0),t}function hh(s,t=!1){const e=new Yn(s);return e.colorSpace=ue,e.magFilter=ne,e.minFilter=pn,e.anisotropy=4,t&&(e.wrapS=e.wrapT=je),e}const S_=(s,t)=>hh(y_(_a(s)[t]()),!0);function E_(s,t){const e=[...t.def.carve,...t.def.paint??[]].filter(n=>n.t==="path"&&n.tile==="rail");for(const n of e){if(n.t!=="path")continue;const i=n.pts.map(([a,o])=>[(a+t.cols/2)*$e,(o+t.rows/2)*$e]),r=()=>{s.beginPath(),i.forEach(([a,o],l)=>l?s.lineTo(a,o):s.moveTo(a,o)),s.stroke()};s.lineJoin="round",s.setLineDash([6,11]),s.lineWidth=34,s.strokeStyle="#2a1b12",r(),s.lineWidth=32,s.strokeStyle="#5e4129",r(),s.setLineDash([]);for(const a of[-1,1])for(const[o,l,c]of[[5,"#1c1a1b",1],[3,"#8d8a88",0],[1,"#d8d2c8",-1]])s.lineWidth=o,s.strokeStyle=l,s.beginPath(),i.forEach(([h,u],f)=>{const p=i[Math.max(0,f-1)],g=i[Math.min(i.length-1,f+1)],_=Math.hypot(g[0]-p[0],g[1]-p[1])||1,m=-(g[1]-p[1])/_*10*a,d=(g[0]-p[0])/_*10*a+c;f?s.lineTo(h+m,u+d):s.moveTo(h+m,u+d)}),s.stroke()}}function b_(s){const t=s.cols*$e,e=s.rows*$e,n=document.createElement("canvas");n.width=t,n.height=e;const i=n.getContext("2d"),r=i.createImageData(t,e),a=r.data,o=s.tiles.map(g=>(_o[g]??_o.dirt).make()),l=s.tiles.map(g=>{var _;return((_=_o[g])==null?void 0:_.crisp)??!1}),c=new Float32Array(Nt*Nt*2);for(let g=0;g<Nt;g++)for(let _=0;_<Nt;_++)c[(g*Nt+_)*2]=(ma(_,g,7)-.5)*40,c[(g*Nt+_)*2+1]=(ma(_,g,17)-.5)*40;const h=Uint8Array.from(s.tile);for(let g=0;g<s.rows;g++)for(let _=0;_<s.cols;_++)if(s.kind[g*s.cols+_]!==kn)for(const[m,d]of[[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const E=_+m,S=g+d;if(!(E<0||S<0||E>=s.cols||S>=s.rows||s.kind[S*s.cols+E]!==kn)){h[g*s.cols+_]=s.tile[S*s.cols+E];break}}const u=g=>{const _=new Float32Array((s.cols+1)*(s.rows+1));for(let m=0;m<=s.rows;m++)for(let d=0;d<=s.cols;d++){let E=0;for(const[S,b]of[[-1,-1],[0,-1],[-1,0],[0,0]]){const I=d+S,C=m+b;(I<0||C<0||I>=s.cols||C>=s.rows?g===Ae:s.kind[C*s.cols+I]===g)&&E++}_[m*(s.cols+1)+d]=Math.min(1,E/2)}return _},f=u(Ae),p=u(Ye);for(let g=0;g<e;g++){const _=g/$e|0,m=g%Nt,d=g%$e/$e;for(let E=0;E<t;E++){const S=E/$e|0,b=E%Nt,I=_*s.cols+S;let C=h[I];if(!l[C]){const J=(m*Nt+b)*2,Y=Math.max(0,Math.min(s.cols-1,(E+c[J])/$e|0)),rt=Math.max(0,Math.min(s.rows-1,(g+c[J+1])/$e|0)),W=h[rt*s.cols+Y];l[W]||(C=W)}const L=o[C],N=(m*Nt+b)*4,y=E%$e/$e,x=_*(s.cols+1)+S,R=J=>(J[x]*(1-y)+J[x+1]*y)*(1-d)+(J[x+s.cols+1]*(1-y)+J[x+s.cols+2]*y)*d,X=R(f),G=1-Math.floor(Math.max(X,0)*5)*.09-Math.floor(R(p)*4)*.06,q=(g*t+E)*4;a[q]=L[N]*G,a[q+1]=L[N+1]*G,a[q+2]=L[N+2]*G,a[q+3]=255}}return i.putImageData(r,0,0),E_(i,s),n}const Qs=.45,T_=.03,pr=13,w_=.45,A_=.42;class vo{constructor(){w(this,"pos",[]);w(this,"uv",[]);w(this,"shade",[]);w(this,"index",[])}add(t,e,n){const i=this.pos.length/3;for(let r=0;r<4;r++)this.pos.push(...t[r]),this.uv.push(...e[r]),this.shade.push(n[r],n[r],n[r]);this.index.push(i,i+1,i+2,i,i+2,i+3)}geometry(){const t=new Ve;return t.setAttribute("position",new ye(this.pos,3)),t.setAttribute("uv",new ye(this.uv,2)),t.setAttribute("color",new ye(this.shade,3)),t.setIndex(this.index),t}}function C_(s){const t=new Uint8Array(s.kind.length).fill(pr+1);let e=[];s.kind.forEach((n,i)=>{n!==Ae&&(t[i]=0,e.push(i))});for(let n=1;n<=pr&&e.length;n++){const i=[];for(const r of e){const a=r%s.cols,o=Math.floor(r/s.cols);for(const[l,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const h=a+l,u=o+c;if(h<0||u<0||h>=s.cols||u>=s.rows)continue;const f=u*s.cols+h;t[f]<=n||(t[f]=n,i.push(f))}}e=i}return t}function R_(s,t){const{cols:e,rows:n,def:i}=s,r=new Vn,a=[],o=A=>(a.push(A),A),l=(A,U)=>A<0||U<0||A>=e||U>=n?Ae:s.kind[U*e+A],c=(A,U)=>s.wallTiles[s.wall[Math.max(0,Math.min(n-1,U))*e+Math.max(0,Math.min(e-1,A))]],h=C_(s),u=A=>A-e/2,f=A=>A-n/2,p=(A,U)=>U*(e+1)+A,g=(e+1)*(n+1),_=new Float32Array(g),m=new Float32Array(g);for(let A=1;A<n;A++)for(let U=1;U<e;U++){const lt=[[U-1,A-1],[U,A-1],[U-1,A],[U,A]],ct=lt.map(([it,vt])=>l(it,vt));if(ct.every(it=>it===ct[0])||lt.some(([it,vt])=>l(it,vt)===Ae&&_a(c(it,vt)).crisp)||lt.some(([it,vt])=>s.bridge[vt*e+it]||zn(i,u(it)+.5,f(vt)+.5,u(U),f(A))!==0))continue;let k=0,j=0,st=0;const K=(it,vt,jt)=>{it&&(k+=vt,j+=jt,st++)};K(ct[0]!==ct[1],0,-1),K(ct[2]!==ct[3],0,1),K(ct[0]!==ct[2],-1,0),K(ct[1]!==ct[3],1,0);const nt=p(U,A);_[nt]=(st?k/st:0)*.55+(he(U,A,3)-.5)*.3,m[nt]=(st?j/st:0)*.55+(he(U,A,5)-.5)*.3}const d=(A,U)=>u(A)+_[p(A,U)],E=(A,U)=>f(U)+m[p(A,U)],S=new Float32Array(g);for(let A=0;A<=e;A++){let U=99;for(let lt=0;lt<=n;lt++){lt>0&&(U=l(A-1,lt-1)!==Ae||l(A,lt-1)!==Ae?0:U+1);const ct=[[A-1,lt-1],[A,lt-1],[A-1,lt],[A,lt]].filter(([st,K])=>l(st,K)===Ae).map(([st,K])=>_a(c(st,K)));if(!ct.length)continue;const k=Math.min(...ct.map(st=>st.height)),j=ct.some(st=>st.crisp)?0:(he(A,lt,11)-.5)*Math.min(1.1,k*.35);S[p(A,lt)]=Math.max(.3,Math.min(k+j,w_+U*A_+(he(A,lt,13)-.5)*.12))}}const b=new vo,I=new vo,C=new Map,L=new Map,N=new Map,y=(A,U)=>A.get(U)??A.set(U,new vo).get(U),x=(A,U)=>[(A+e/2)/e,1-(U+n/2)/n];for(let A=0;A<n;A++)for(let U=0;U<e;U++){const lt=A*e+U,ct=s.kind[lt],k=[[U,A],[U,A+1],[U+1,A+1],[U+1,A]],j=ct===Ye||s.bridge[lt]===1;if(!j&&(ct===kn||h[lt]<=3)){const K=(nt,it)=>ct===kn?zn(i,u(U)+.5,f(A)+.5,nt,it):0;b.add(k.map(([nt,it])=>[d(nt,it),K(u(nt),f(it)),E(nt,it)]),k.map(([nt,it])=>x(d(nt,it),E(nt,it))),[1,1,1,1])}s.bridge[lt]&&b.add(k.map(([K,nt])=>[u(K),T_,f(nt)]),k.map(([K,nt])=>x(u(K),f(nt))),[1,1,1,1]);let st=j?s.waterY[lt]:NaN;if(!j){for(const[K,nt]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])if(l(U+K,A+nt)===Ye){const it=s.waterY[(A+nt)*e+U+K],vt=ct===kn?zn(i,u(U)+.5,f(A)+.5,u(U)+.5,f(A)+.5):0;it<vt-.05&&(st=Number.isNaN(st)?it:Math.min(st,it))}}if(!Number.isNaN(st)){const K=st;y(N,K).add(k.map(([nt,it])=>[u(nt),K,f(it)]),k.map(([nt,it])=>[u(nt)/Ue,-f(it)/Ue]),[1,1,1,1])}if(ct===Ae&&h[lt]<=pr){const K=Math.max(.25,1-Math.max(0,h[lt]-2)*.09);y(L,c(U,A)).add(k.map(([nt,it])=>[d(nt,it),S[p(nt,it)],E(nt,it)]),k.map(([nt,it])=>[d(nt,it)/Ue,-E(nt,it)/Ue]),[K,K,K,K])}for(const[K,nt,it,vt]of[[U,A+1,[U,A+1],[U+1,A+1]],[U+1,A,[U+1,A],[U+1,A+1]]]){const jt=l(K,nt);if(ct===Ae==(jt===Ae))continue;const[Ht,oe,P,be]=ct===Ae?[U,A,K,nt]:[K,nt,U,A],Gt=c(Ht,oe),Ft=l(P,be)===Ye?s.waterY[be*e+P]-Qs:0,St=nt!==A,Tt=St&&ct===Ae?1:St?.5:.74,[T,v,B,Q]=[d(it[0],it[1]),E(it[0],it[1]),d(vt[0],vt[1]),E(vt[0],vt[1])],[et,Z]=[S[p(it[0],it[1])],S[p(vt[0],vt[1])]],bt=(St?T:v)/Ue,ft=(St?B:Q)/Ue;y(C,Gt).add([[T,Ft,v],[B,Ft,Q],[B,Z,Q],[T,et,v]],[[bt,Ft/Ue],[ft,Ft/Ue],[ft,Z/Ue],[bt,et/Ue]],[Tt*.62,Tt*.62,Tt,Tt])}}const R=(A,U,lt,ct,k,j,st,K,nt)=>{const it=(A===lt?U:A)/Ue,vt=(A===lt?ct:lt)/Ue;I.add([[A,st,U],[lt,K,ct],[lt,j,ct],[A,k,U]],[[it,st/Ue],[vt,K/Ue],[vt,j/Ue],[it,k/Ue]],[nt*.62,nt*.62,nt,nt])};for(const A of Ch(s)){if(s.kind[A.a]===Ye||s.kind[A.b]===Ye)continue;const U=A.z0===A.z1&&A.a0+A.a1>A.b0+A.b1;R(A.x0,A.z0,A.x1,A.z1,Math.max(A.a0,A.b0),Math.max(A.a1,A.b1),Math.min(A.a0,A.b0),Math.min(A.a1,A.b1),U?1:.72)}for(let A=0;A<n;A++)for(let U=0;U<e;U++)if(l(U,A)===kn)for(const[lt,ct,k,j]of[[0,1,[U,A+1],[U+1,A+1]],[0,-1,[U,A],[U+1,A]],[1,0,[U+1,A],[U+1,A+1]],[-1,0,[U,A],[U,A+1]]]){if(l(U+lt,A+ct)!==Ae)continue;const st=zn(i,u(U)+.5,f(A)+.5,u(k[0]),f(k[1])),K=zn(i,u(U)+.5,f(A)+.5,u(j[0]),f(j[1])),nt=Math.min(st,S[p(k[0],k[1])]),it=Math.min(K,S[p(j[0],j[1])]);st-nt+K-it>.05&&R(d(k[0],k[1]),E(k[0],k[1]),d(j[0],j[1]),E(j[0],j[1]),st,K,nt,it,ct>0?1:.72)}for(let A=0;A<n;A++)for(let U=0;U<e;U++)for(const[lt,ct,k,j]of[[U,A+1,[U,A+1],[U+1,A+1]],[U+1,A,[U+1,A],[U+1,A+1]]]){if(lt>=e||ct>=n)continue;const st=A*e+U,K=ct*e+lt,nt=s.kind[st]===Ye||s.bridge[st]===1,it=s.kind[K]===Ye||s.bridge[K]===1,vt=[d(k[0],k[1]),E(k[0],k[1]),d(j[0],j[1]),E(j[0],j[1])];if(nt&&it){const St=Math.max(s.waterY[st],s.waterY[K]),Jt=Math.min(s.waterY[st],s.waterY[K]);St-Jt>.2&&R(...vt,St-.06,St-.06,Jt-Qs,Jt-Qs,ct!==A?1:.7);continue}if(nt===it||s.kind[nt?K:st]!==kn)continue;const[jt,Ht,oe]=nt?[K,lt,ct]:[st,U,A],P=nt?st:K,be=zn(i,u(Ht)+.5,f(oe)+.5,u(k[0]),f(k[1])),Gt=zn(i,u(Ht)+.5,f(oe)+.5,u(j[0]),f(j[1])),Ft=Math.min(s.waterY[P]-Qs,Math.min(be,Gt)-.1);R(...vt,be,Gt,Ft,Ft,ct!==A&&jt===st?.9:.62)}const X=(A,U)=>{const lt=new Pt(o(A.geometry()),U);return r.add(lt),lt},G=o(t.patch(new Yt({map:o(hh(b_(s))),side:se}),{ground:!0})),q=[X(b,G)],J=[],Y=(A,U)=>o(t.patch(new Yt({map:o(S_(A,U)),vertexColors:!0,side:se}),{cutaway:!0}));for(const[A,U]of C)J.push(X(U,Y(A,"face")));for(const[A,U]of L)J.push(X(U,Y(A,"top")));I.index.length&&J.push(X(I,Y(i.wall==="hedge"?"stone_wall":i.wall==="forest"?"mossy_rock":i.wall,"face")));const rt=[];if(N.size){const A=o(t.waterMaterial(i));for(const[U,lt]of N){const ct=X(lt,A);ct.renderOrder=1,ct.userData.waterY=U,rt.push(ct)}}const W=[];for(let A=0;A<n;A++)for(let U=0;U<e;U++)s.bridge[A*e+U]&&(l(U,A-1)===Ye&&W.push([u(U)+.5,f(A)+.06,!0]),l(U,A+1)===Ye&&W.push([u(U)+.5,f(A)+.94,!0]),l(U-1,A)===Ye&&W.push([u(U)+.06,f(A)+.5,!1]),l(U+1,A)===Ye&&W.push([u(U)+.94,f(A)+.5,!1]));if(W.length){const A=o(t.patch(new Yt({color:9069632}),{})),U=o(t.patch(new Yt({color:5913894}),{})),lt=[[o(new wn(1,.08,.08)),A,.62],[o(new wn(1,.06,.06)),A,.34],[o(new wn(.12,.72,.12)),U,.36],[o(new wn(1,.2,.12)),U,-.08]],ct=new re;for(const[k,j,st]of lt){const K=o(new jc(k,j,W.length));W.forEach(([nt,it,vt],jt)=>K.setMatrixAt(jt,(vt?ct.identity():ct.makeRotationY(Math.PI/2)).setPosition(nt,st,it))),K.computeBoundingSphere(),r.add(K),J.push(K)}}const ut=[];for(let A=0;A<n;A++)for(let U=0;U<e;U++){const lt=A*e+U;if(s.kind[lt]!==Ae||h[lt]>pr)continue;let ct=0;for(;ct<16&&l(U,A-1-ct)===Ae;)ct++;const k=(S[p(U,A)]+S[p(U+1,A)]+S[p(U,A+1)]+S[p(U+1,A+1)])/4;ut.push({x:u(U)+.5+i.originX,y:k,z:f(A)+.5+i.originZ,room:ct,wall:c(U,A),edge:h[lt]})}return r.position.set(i.originX,0,i.originZ),r.updateMatrixWorld(!0),{group:r,walkable:q,water:rt,solid:J,perches:ut,dispose:()=>{r.removeFromParent();for(const A of a)A.dispose()}}}const P_={glow:.58,cap:1.12},L_=1500;function xo(s,t,e){const n=new Uint8Array(s*t*4);for(let r=0;r<t;r++)for(let a=0;a<s;a++){const o=Math.max(0,Math.min(1,e((a+.5)/s,(r+.5)/t)));n.fill(255,(r*s+a)*4,(r*s+a)*4+3),n[(r*s+a)*4+3]=Math.round(Math.round(o*14)/14*255)}const i=new Pa(n,s,t,Ze);return i.magFilter=ne,i.minFilter=Fe,i.needsUpdate=!0,i}const Mo={conifer:{aspect:.648,height:7.2,sway:.14},oak:{aspect:1.041,height:6,sway:.16},birch:{aspect:.706,height:6.4,sway:.18},maple:{aspect:1.013,height:5.8,sway:.16},sapling:{aspect:.619,height:3.2,sway:.14},bush:{aspect:1.392,height:1.5,sway:.05},blossom:{aspect:1.373,height:1.5,sway:.05},boulder:{aspect:1.51,height:1.5},rock_pillar:{aspect:.711,height:2.4},rock_pile:{aspect:1.863,height:1.3},crystal_cyan:{aspect:.688,height:2.4,glow:.95},crystal_violet:{aspect:1.273,height:1.9,glow:.95},stalagmite:{aspect:.812,height:2.6},ruin_column:{aspect:.458,height:3},giant_trunk:{aspect:1.01,height:9.5},giant_tree:{aspect:1.064,height:8.5,sway:.12}},I_={forest:{tall:["conifer","conifer","oak","oak","birch","maple"],low:["bush","bush","blossom","boulder","sapling"],edge:.5,deep:.3},hedge:{tall:["oak","birch","oak","sapling"],low:["blossom","bush"],edge:.1,deep:.2},mossy_rock:{tall:["conifer","birch","oak"],low:["boulder","bush","sapling"],edge:.32,deep:.26},giant_root:{tall:["giant_tree","giant_trunk","conifer"],low:["boulder","bush"],edge:.16,deep:.12},rock_brown:{tall:["rock_pillar","rock_pile"],low:["rock_pile"],edge:.13,deep:.03},rock_blue:{tall:["crystal_cyan","crystal_violet","stalagmite","stalagmite"],low:["stalagmite","crystal_cyan"],edge:.12,deep:.03},cave_blue:{tall:["stalagmite","stalagmite","crystal_cyan"],low:["stalagmite"],edge:.12,deep:.03},ruin_brick:{tall:["ruin_column"],low:["ruin_column"],edge:.07,deep:.02}};class D_{constructor(t,e,n,i,r,a,o){w(this,"light");w(this,"particles");w(this,"floors");w(this,"lit",new WeakSet);w(this,"owned",[]);w(this,"halo",this.own(xo(32,32,(t,e)=>(1-Math.hypot(t-.5,e-.5)*2)**2)));w(this,"shaft",this.own(xo(24,48,(t,e)=>Math.sin(Math.PI*t)**1.6*Math.min(1,e*2.2)*(1-e*.35))));w(this,"ring",this.own(xo(48,48,(t,e)=>{const n=Math.hypot(t-.5,e-.5)*2;return Math.max(0,1-Math.abs(n-.8)*9)+Math.max(0,1-Math.abs(n-.5)*14)*.7+Math.max(0,.35-n*.4)})));w(this,"plane",this.own(new ze(1,1)));w(this,"standing",this.own(new ze(1,1).translate(0,.5,0)));w(this,"plantMats",new Map);w(this,"labels",[]);w(this,"pulsing",[]);w(this,"armed",!1);w(this,"askedAt",0);w(this,"air",new Lt);w(this,"index",-1);this.scene=t,this.layout=e,this.fieldId=n,this.weak=r,this.heightAt=a,this.light=new u_(r?8:void 0),this.floors=e.floors.map(()=>{}),this.particles=new x_(t,r?.5:1);for(const l of e.warps)for(const[c,h]of[[l.a,l.labelA],[l.b,l.labelB]]){const u=document.createElement("div");u.className="field-warp-label",u.textContent=h,u.addEventListener("click",()=>o(c.x,c.z)),i.appendChild(u);const f=c.landZ<c.z;this.labels.push({el:u,x:c.x,y:a(c.x,c.z)+(f?.3:2.9),z:c.z+(f?1.5:0),floor:Ii(e,c.x,c.z)})}}own(t){return this.owned.push(t),t}get current(){return this.floors[this.index]}get mood(){return this.layout.floors[Math.max(0,this.index)].def.mood}floorAt(t,e){return Ii(this.layout,t,e)}enterAt(t,e){var o;const n=this.floorAt(t,e);if(n<0||n===this.index)return;this.index=n,this.armed=!1,this.askedAt=0;const i=(o=this.floors)[n]??(o[n]=this.build(this.layout.floors[n]));this.floors.forEach((l,c)=>{if(l){l.group.visible=c===n;for(const h of l.extras)h.visible=c===n}}),this.light.setFloor(this.layout.floors[n].def,i.look);const{def:r}=this.layout.floors[n],a=Object.entries(i.look.sources??{}).map(([l,c])=>[l,c.map(([h,u])=>({x:h+r.originX,z:u+r.originZ}))]);this.particles.setKinds(r.particles??[],new Map(a))}patch(t,e){return this.lit.has(t)?t:(this.lit.add(t),this.light.patch(t,e))}lightNewcomers(){this.scene.traverse(t=>{const e=t.material;if(e)for(const n of Array.isArray(e)?e:[e])!(n instanceof Yt)||this.lit.has(n)||this.patch(n,n.blending===Ni?{unlit:!0}:n.map?P_:{})})}build(t){const e=t_[`${this.fieldId}/${t.def.id}`]??{},n=R_(t,this.light);this.scene.add(n.group);const i={...n,look:e,extras:[]},r=o=>(this.scene.add(o),i.extras.push(o),o);this.plant(n,r);const a=(o,l,c,h=!0)=>{const u=this.own(new Yt({map:o,color:l,transparent:!0,opacity:c,depthWrite:!1,blending:Ni,fog:!1,side:se}));return h&&this.pulsing.push({mat:u,base:c,phase:this.pulsing.length*1.7}),u};for(const o of t.def.lights??[]){const l=o.x+t.def.originX,c=o.z+t.def.originZ,h=Math.min(5,o.r*.62),u=r(new Pt(this.plane,a(this.halo,o.color,.26*Math.min(1.3,o.i??1))));u.position.set(l,o.y??this.heightAt(l,c)+1.6,c+.12),u.scale.set(h,h,1),u.renderOrder=4}if(e.beams){const o=[];for(let l=0;o.length<e.beams&&l<e.beams*40;l++){const c=Math.floor(he(l,1,77)*t.cols),h=Math.floor(he(l,2,77)*t.rows);if(t.kind[h*t.cols+c]!==kn)continue;const u=t.minX+c+.5,f=t.minZ+h+.5;o.every(([p,g])=>Math.hypot(p-u,g-f)>5)&&o.push([u,f])}o.forEach(([l,c],h)=>{const u=r(new Pt(this.standing,a(this.shaft,e.beamColor??"#fff0c0",.17)));u.position.set(l,this.heightAt(l,c),c),u.rotation.z=-.32,u.scale.set(1.6+he(h,3,77)*1.8,9.5,1),u.renderOrder=5})}for(const o of this.layout.warps)for(const l of[o.a,o.b]){if(this.floorAt(l.x,l.z)!==this.layout.floors.indexOf(t))continue;const c=this.heightAt(l.x,l.z),h=r(new Pt(this.plane,a(this.ring,"#ffd98a",.85)));h.rotation.x=-Math.PI/2,h.position.set(l.x,c+.03,l.z),h.scale.set(2.5,2.5,1),h.renderOrder=3;const u=r(new Pt(this.standing,a(this.shaft,"#ffe2a0",.42)));u.position.set(l.x,c,l.z),u.scale.set(2,4.2,1),u.renderOrder=5}return i}plantMat(t){const e=this.plantMats.get(t);if(e)return e;const n=this.own(new Da().load(`./assets/maps/life-common/${t}.png`));n.colorSpace=ue,n.magFilter=ne;const{sway:i,glow:r}=Mo[t],a=this.own(this.patch(new Yt({map:n,alphaTest:.35,side:se}),{sway:i,glow:r,cutaway:!0}));return this.plantMats.set(t,a),a}plant(t,e){const n=new Map;for(const i of t.perches){const r=I_[i.wall];if(!r)continue;const[a,o]=[Math.round(i.x*2),Math.round(i.z*2)];if(he(a,o,41)>(i.edge<=2?r.edge:this.weak?r.deep*.6:r.deep))continue;const c=.7+i.room*.44,h=c>2.6?r.tall:r.low,u=h[Math.floor(he(a,o,53)*h.length)],f=Math.min(Mo[u].height,c)*(.8+he(a,o,43)*.35),p=f*Mo[u].aspect*(he(a,o,47)>.5?-1:1),g=new re().makeScale(p,f,1).setPosition(i.x+(he(a,o,59)-.5)*.7,i.y-.15,i.z+(he(a,o,61)-.5)*.7);n.set(u,[...n.get(u)??[],g])}for(const[i,r]of n){r.sort((o,l)=>l.elements[14]-o.elements[14]);const a=this.own(new jc(this.standing,this.plantMat(i),r.length));r.forEach((o,l)=>a.setMatrixAt(l,o)),a.computeBoundingSphere(),e(a)}}stepInto(t,e){const n=qa(this.layout,t,e),i=n?Math.hypot(t-n.from.x,e-n.from.z):1/0;return(i>bo+.35||this.askedAt&&performance.now()-this.askedAt>L_)&&(this.armed=!0),!n||i>bo||!this.armed?null:(this.armed=!1,this.askedAt=performance.now(),n.id)}seesThrough(t,e){return this.light.seesThrough(t,e)}exitOf(t,e,n){var i;return((i=qa(this.layout,e,n,t))==null?void 0:i.to)??null}update(t,e,n){this.lightNewcomers(),this.light.update(t,e,n);const i=this.mood;this.air.set(i.key).multiplyScalar(.35+i.keyStrength*.65).multiply(n),this.particles.update(t,e,this.air);for(const r of this.pulsing)r.mat.opacity=r.base*(.86+.14*Math.sin(t*1.6+r.phase))}projectOverlay(t,e,n,i){for(const r of this.labels){const o=r.floor===this.index&&Math.hypot(i.x-r.x,i.z-r.z)<Rh*5?t(r.x,r.y,r.z,e,n):null;r.el.style.visibility=o?"visible":"hidden",o&&(r.el.style.transform=`translate3d(${o.sx.toFixed(1)}px, ${o.sy.toFixed(1)}px, 0) translate(-50%, -100%)`)}}dispose(){for(const t of this.floors){t==null||t.dispose();for(const e of(t==null?void 0:t.extras)??[])e.removeFromParent()}this.particles.dispose(),this.light.dispose();for(const t of this.owned)t.dispose();for(const t of this.labels)t.el.remove()}}const uh="moratorium_farm_demo_v1",U_="이웃 농부 보리",F_=1,as=()=>({tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0,grade:0,failCount:0}),fh=()=>({owner:null,lastActionAt:0,tiles:Array.from({length:va},as)});function N_(s){const t=Array.from({length:Ac},fh);return t[F_]={owner:"npc",lastActionAt:s,tiles:[{...as(),tilled:!0,cropId:"sun_wheat",plantedAt:s-36e5,grade:1},{...as(),tilled:!0,cropId:"amber_carrot",plantedAt:s-36e5},{...as(),tilled:!0},as()]},t}function O_(s){try{const t=JSON.parse(localStorage.getItem(uh)??"null");if(Array.isArray(t)&&t.length===Ac&&t.every(e=>Array.isArray(e==null?void 0:e.tiles)&&e.tiles.length===va))return t}catch{}return N_(s)}function z_(s){let t=O_(Date.now());const e=()=>{try{localStorage.setItem(uh,JSON.stringify(t))}catch{}},n=()=>t.filter(o=>o.owner==="me").length,i=(o,l)=>{const c=t[o],h=c.owner==="me";return{plotIndex:o,ownerNickname:c.owner==="npc"?U_:c.owner==="me"?s.getProfile().nickname:null,isMine:h,tiles:c.tiles.map((u,f)=>({tileIndex:f,grade:u.grade,cropId:u.cropId,...Ya(u,l),...h?{failCount:u.failCount}:{}}))}},r=o=>{const l=n();return{serverNow:o,myPlotCount:l,nextPlotPrice:l<ss?Er[l]:null,plots:t.map((c,h)=>i(h,o))}},a=o=>new lh(o);return{async fetchState(){return r(Date.now())},async act(o,l){var m;const c=Date.now(),h=t[l.plotIndex];if(!h)throw a("그런 농장 부지는 없습니다.");const u=s.getProfile().gold??0,f=l.tileIndex===void 0?void 0:h.tiles[l.tileIndex],p=f?Ya(f,c).status:null;let g;if(o==="buy"){if(h.owner)throw a("이미 다른 분이 산 부지입니다.");const d=n();if(d>=ss)throw a(`농장 부지는 최대 ${ss}곳까지 살 수 있어요.`);const E=Er[d];if(l.expectedPrice!==void 0&&l.expectedPrice!==E)throw a("부지 가격이 바뀌었어요. 다시 확인해 주세요.");if(u<E)throw a("골드가 부족합니다.");t[l.plotIndex]={...fh(),owner:"me",lastActionAt:c},s.patchProfile(S=>({...S,gold:(S.gold??0)-E}))}else{if(!f)throw a("그런 밭은 없습니다.");const d=h.owner==="me";if(o==="water"){if(!h.owner)throw a("주인이 없는 부지예요.");if(p!=="needs_water")throw a("지금은 물이 필요하지 않아요.");f.lastWateredAt=c,f.waterCount+=1,d?h.lastActionAt=c:(g=To,s.patchProfile(E=>{const S=Sr(E);return{...S,lifeLicenses:$a(ar(S),"farming",To).licenses}}))}else{if(!d)throw a("내 농장 부지가 아닙니다.");if(h.lastActionAt=c,o==="till"){if(p!=="untilled"&&p!=="withered")throw a("이미 갈아 둔 밭이에요.");const E=Ph(f.grade,f.failCount);Object.assign(f,{tilled:!0,grade:E.grade,failCount:E.failCount,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0})}else if(o==="plant"){if(!Di(l.cropId))throw a("심을 수 없는 작물입니다.");const E=oi[l.cropId];if(p!=="tilled")throw a("먼저 밭을 갈아야 해요.");if(u<E.seedPrice)throw a("골드가 부족합니다.");Object.assign(f,{cropId:E.id,plantedAt:c,lastWateredAt:null,waterCount:0}),s.patchProfile(S=>({...S,gold:(S.gold??0)-E.seedPrice}))}else{if(p!=="ready"||!Di(f.cropId))throw a("아직 수확할 수 없어요.");const E=oi[f.cropId],S=wc(E.id,f.grade);if((((m=Sr(s.getProfile()).lifeMaterials)==null?void 0:m[E.materialId])??0)+S>Ka)throw a(`재료 보유 상한(${Ka.toLocaleString("en-US")})을 초과해 수확할 수 없습니다.`);Object.assign(f,{tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0}),s.patchProfile(I=>{var N;const C=Sr(I),L=((N=C.lifeMaterials)==null?void 0:N[E.materialId])??0;return{...C,lifeLicenses:$a(ar(C),"farming",E.lifeExp).licenses,lifeMaterials:{...C.lifeMaterials,[E.materialId]:L+S}}})}}}e();const _=n();return{plot:i(l.plotIndex,c),helperExp:g,...o==="buy"?{myPlotCount:_,nextPlotPrice:_<ss?Er[_]:null}:{}}}}}const B_=new Set(["reed","fern","flowers","sun","apple"]),bc={idle:"new_idle_woman",walk1:"walk1_woman",walk2:"walk2_woman",walk3:"walk3_woman",heart:"heart_woman",hello1:"new_hello1_woman",hello2:"new_hello2_woman",hello3:"new_hello3_woman",sit:"new_sit_woman"},k_={wave:{frames:["hello1","hello2","hello3","hello2"],fps:8},heart:{frames:["heart"],fps:1},sit:{frames:["sit"],fps:1}},yo=["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"],G_=4.2,H_=s=>s==="sit"?1/0:G_,V_=new Bn(new z(0,1,0),0),W_=2.65,X_=512/768,q_=2.25,Y_=64/96,$_=16,K_=150,So=90,Z_=96;class Q_{constructor(t,e,n="solaris_plaza"){w(this,"host");w(this,"opts");w(this,"map");w(this,"placeSeq");w(this,"renderer");w(this,"scene");w(this,"camera");w(this,"unitPlane");w(this,"shadowGeo");w(this,"shadowMat");w(this,"ownedGeometries",[]);w(this,"ownedMaterials",[]);w(this,"ownedTextures",[]);w(this,"alphaMasks",new Map);w(this,"customTextures",null);w(this,"raycaster",new vf);w(this,"pointerNdc",new Zt);w(this,"projVec",new z);w(this,"props",[]);w(this,"interactiveMeshes",[]);w(this,"walkableMeshes",[]);w(this,"terrainSolidMeshes",[]);w(this,"hitTargets",new Map);w(this,"actors",new Map);w(this,"actorSnapshots",new Map);w(this,"renderFailedIds",new Set);w(this,"blockedIds",new Set);w(this,"selfActor");w(this,"mineCtrl",null);w(this,"mineAlphaTextures",[]);w(this,"fishingCtrl",null);w(this,"farmCtrl",null);w(this,"latestProfile");w(this,"selfLifeLevel",1);w(this,"portalGlowMesh",null);w(this,"portalPulse",0);w(this,"sunMesh",null);w(this,"handGroup",null);w(this,"sunsetActive",!1);w(this,"sunsetElapsed",0);w(this,"manualLighting","day");w(this,"activeTint",new Lt(16777215));w(this,"skyColor",new Lt(7648238));w(this,"fog");w(this,"overlayEl",null);w(this,"keys",new Set);w(this,"clickTarget",null);w(this,"route",[]);w(this,"walkGoal",{x:0,z:0});w(this,"replans",0);w(this,"heldThrough",new Set);w(this,"floors",null);w(this,"fadeEl",null);w(this,"fieldTime",0);w(this,"inputPaused",!1);w(this,"camTargetX",0);w(this,"camTargetY",0);w(this,"camTargetZ",0);w(this,"camDist");w(this,"camTargetDist");w(this,"camPitchDeg");w(this,"camLookY");w(this,"syncTimer",0);w(this,"lastSyncedWire",{x:0,z:0});w(this,"pendingMoves",[]);w(this,"pendingCorrection",null);w(this,"lastTimeMs",0);w(this,"rafId",0);w(this,"destroyed",!1);w(this,"disposed",!1);w(this,"contextLost",!1);w(this,"contextLostTimer",0);w(this,"consecutiveFrameErrors",0);w(this,"lastResize",{w:0,h:0,dpr:0});w(this,"pointerDownPos",null);w(this,"activePointers",new Map);w(this,"primaryPointerId",null);w(this,"pinchActive",!1);w(this,"pinchIds",null);w(this,"pinchStartSpan",0);w(this,"pinchStartCamDist",0);w(this,"suppressNextTap",!1);w(this,"onKeyDownBound");w(this,"onKeyUpBound");w(this,"onBlurBound");w(this,"onVisibilityBound");w(this,"onPointerDownBound");w(this,"onPointerUpBound");w(this,"onPointerMoveBound");w(this,"onPointerCancelBound");w(this,"onGestureStartBound");w(this,"onWheelBound");w(this,"onContextLostBound");w(this,"onContextRestoredBound");w(this,"loop",t=>{var n,i;if(this.destroyed||(this.rafId=window.requestAnimationFrame(this.loop),this.contextLost))return;const e=Math.min(.05,Math.max(.001,(t-this.lastTimeMs)/1e3));this.lastTimeMs=t;try{this.update(e),this.renderer.render(this.scene,this.camera),this.projectOverlay(),this.consecutiveFrameErrors=0}catch(r){this.consecutiveFrameErrors++,console.error("[field25d] frame error",r),this.consecutiveFrameErrors>=3&&(this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),(i=(n=this.opts).onContextLost)==null||i.call(n))}});this.host=t,this.opts=e,this.latestProfile=e.profile,this.map=Lh[n],this.placeSeq=e.placeSeq??0;const i=Za(this.map.camera,this.map.camera.defaultDist);this.camDist=i.dist,this.camTargetDist=i.dist,this.camPitchDeg=i.pitchDeg,this.camLookY=i.lookY,this.blockedIds=new Set(e.profile.blockedIds??[]),this.skyColor.setHex(this.map.lighting.day.sky),this.selfLifeLevel=ar(e.profile)[this.lifeSkill].level,this.onKeyDownBound=this.handleKeyDown.bind(this),this.onKeyUpBound=this.handleKeyUp.bind(this),this.onBlurBound=()=>this.clearHeldInput(),this.onVisibilityBound=()=>{document.hidden?(this.clearHeldInput(),window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0):this.contextLost&&this.scheduleContextLostFallback()},this.onPointerDownBound=this.handlePointerDown.bind(this),this.onPointerUpBound=this.handlePointerUp.bind(this),this.onPointerMoveBound=this.handlePointerMove.bind(this),this.onPointerCancelBound=this.handlePointerCancel.bind(this),this.onGestureStartBound=r=>r.preventDefault(),this.onWheelBound=this.handleWheel.bind(this),this.onContextLostBound=r=>{r.preventDefault(),this.contextLost=!0,this.scheduleContextLostFallback()},this.onContextRestoredBound=()=>{this.contextLost=!1,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,this.lastTimeMs=performance.now()}}get lifeSkill(){return this.map.mining?this.map.mining.activity??"mining":this.map.fishing?"fishing":"farming"}getEffectiveDpr(){var e;const t=typeof window<"u"&&(((e=window.matchMedia)==null?void 0:e.call(window,"(pointer: coarse)").matches)||window.innerWidth<=820);return Math.min(window.devicePixelRatio||1,t?1.5:2)}scheduleContextLostFallback(){window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,!(this.destroyed||!this.contextLost||document.hidden)&&(this.contextLostTimer=window.setTimeout(()=>{var t,e;!this.destroyed&&this.contextLost&&!document.hidden&&((e=(t=this.opts).onContextLost)==null||e.call(t))},1e4))}async init(){var l;const t=Math.max(1,this.host.clientWidth||1280),e=Math.max(1,this.host.clientHeight||720),n=this.getEffectiveDpr(),i=new e0({antialias:!0,alpha:!1,powerPreference:"high-performance"});i.setPixelRatio(n),i.setSize(t,e,!1),this.lastResize={w:t,h:e,dpr:n},i.outputColorSpace=ue,i.localClippingEnabled=!0,i.domElement.style.cssText="display:block;width:100%;height:100%;touch-action:none;",i.domElement.style.cursor=$i.default,this.renderer=i;const{lighting:r}=this.map;if(this.scene=new rf,this.scene.background=this.skyColor.clone(),this.fog=new Ra(r.day.fog,r.fogNear,r.fogFar),this.scene.fog=this.fog,this.camera=new en(this.map.camera.fov,t/e,.2,220),this.unitPlane=new ze(1,1),this.unitPlane.translate(0,.5,0),this.ownedGeometries.push(this.unitPlane),this.shadowGeo=new cs(1,20),this.shadowGeo.rotateX(-Math.PI/2),this.ownedGeometries.push(this.shadowGeo),this.shadowMat=new Yt({color:2503250,transparent:!0,opacity:.24,depthWrite:!1}),this.ownedMaterials.push(this.shadowMat),this.destroyed){this.disposeResources();return}this.host.innerHTML="",this.host.appendChild(i.domElement);const a=document.createElement("div");if(a.setAttribute("data-plaza-text-overlay","true"),a.style.cssText="position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:10;user-select:none;",this.host.appendChild(a),this.overlayEl=a,this.map.layout){const c=document.createElement("div");c.className="field-vignette",this.fadeEl=document.createElement("div"),this.fadeEl.className="field-warp-fade",a.append(c,this.fadeEl);const h=window.matchMedia("(pointer: coarse)").matches;this.floors=new D_(this.scene,this.map.layout,this.map.id,a,h,(u,f)=>_e(this.map,u,f),(u,f)=>{var p,g;this.inputPaused||((p=this.mineCtrl)==null||p.cancelMining(),(g=this.fishingCtrl)==null||g.cancel(),this.walkTo(u,f))})}if(this.buildSkyAndHand(),await Promise.all([this.buildFloorAndBackdrop(),this.buildProps(),this.loadCustomSprites()]),this.destroyed){this.disposeResources();return}if(this.buildSelfActor(this.opts.profile),this.pendingCorrection){const c=this.pendingCorrection;this.pendingCorrection=null,this.applyServerPosition(c)}if(this.syncFloor(),this.camTargetX=this.selfActor.x,this.camTargetY=_e(this.map,this.selfActor.x,this.selfActor.z),this.camTargetZ=this.selfActor.z,this.updateCamera(1),this.map.mining&&this.overlayEl){this.mineCtrl=new z0({scene:this.scene,unitPlane:this.unitPlane,shadowGeo:this.shadowGeo,shadowMat:this.shadowMat,overlayEl:this.overlayEl,map:this.map,cfg:this.map.mining,initialLifeLevel:this.selfLifeLevel,onNodeSprite:c=>this.maskNodeSprite(c),onHudChange:c=>{var h,u;return(u=(h=this.opts).onMiningHudChange)==null?void 0:u.call(h,c)},onLootCollected:c=>{var h,u;return(u=(h=this.opts).onMiningLoot)==null?void 0:u.call(h,c)},onExpGain:c=>{var h,u;return(u=(h=this.opts).onLifeExp)==null?void 0:u.call(h,this.lifeSkill,c)},onNotice:c=>{var h,u;return(u=(h=this.opts).onFieldNotice)==null?void 0:u.call(h,c)}});for(const c of this.mineCtrl.getVeinTextures())this.maskNodeSprite(c)}if(this.map.fishing&&this.overlayEl&&(this.fishingCtrl=new $0({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,map:this.map,cfg:this.map.fishing,initialLifeLevel:this.selfLifeLevel,mayFish:()=>this.opts.mayGather(),onHudChange:c=>{var h,u;return(u=(h=this.opts).onFishingHudChange)==null?void 0:u.call(h,c)},onLootCollected:c=>{var h,u;return(u=(h=this.opts).onMiningLoot)==null?void 0:u.call(h,c)},onExpGain:c=>{var h,u;return(u=(h=this.opts).onLifeExp)==null?void 0:u.call(h,this.lifeSkill,c)},onNotice:c=>{var h,u;return(u=(h=this.opts).onFieldNotice)==null?void 0:u.call(h,c)}}),(l=this.floors)!=null&&l.current&&this.fishingCtrl.setWaterSurfaces(this.floors.current.water)),this.map.id==="solaris_farm"&&this.overlayEl){const c=this.opts.farm??{getProfile:()=>this.latestProfile,patchProfile:()=>{}};this.farmCtrl=new Q0({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,backend:c.remote??z_({getProfile:()=>this.latestProfile,patchProfile:h=>c.patchProfile(h)}),host:{getProfile:()=>this.latestProfile},mayAct:c.mayAct,onNotice:h=>{var u,f;return(f=(u=this.opts).onFieldNotice)==null?void 0:f.call(u,h)}})}for(const c of this.map.npcs){const h=Ih.find(u=>u.id===c.id);h&&this.upsertActor({...h,x:c.x,y:c.z,facing:c.facing})}window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("keyup",this.onKeyUpBound),window.addEventListener("blur",this.onBlurBound),document.addEventListener("visibilitychange",this.onVisibilityBound);const o=i.domElement;o.addEventListener("pointerdown",this.onPointerDownBound),window.addEventListener("pointermove",this.onPointerMoveBound),window.addEventListener("pointerup",this.onPointerUpBound),window.addEventListener("pointercancel",this.onPointerCancelBound),o.addEventListener("lostpointercapture",this.onPointerCancelBound),o.addEventListener("gesturestart",this.onGestureStartBound,{passive:!1}),o.addEventListener("gesturechange",this.onGestureStartBound,{passive:!1}),o.addEventListener("wheel",this.onWheelBound,{passive:!1}),o.addEventListener("webglcontextlost",this.onContextLostBound),o.addEventListener("webglcontextrestored",this.onContextRestoredBound),this.lastTimeMs=performance.now(),this.rafId=window.requestAnimationFrame(this.loop)}async loadTexture(t,e=!1){if(t.startsWith("procedural:")){const n=M0(t.slice(11));if(!n)return console.warn(`[field25d] unknown procedural texture: ${t}`),null;n.colorSpace=ue,n.magFilter=e?Fe:ne,n.minFilter=e?Fe:ne,this.ownedTextures.push(n);const i=this.buildAlphaMask(n);return i&&this.alphaMasks.set(n,i),n}return new Promise(n=>{new Da().load(t,r=>{if(this.destroyed){r.dispose(),n(null);return}r.colorSpace=ue,r.magFilter=e?Fe:ne,r.minFilter=e?pn:Fe,this.ownedTextures.push(r);const a=this.buildAlphaMask(r);a&&this.alphaMasks.set(r,a),n(r)},void 0,()=>{console.warn(`[field25d] failed to load texture: ${t}`),n(null)})})}buildAlphaMask(t){try{const e=t.image,n=(e==null?void 0:e.naturalWidth)||(e==null?void 0:e.width)||0,i=(e==null?void 0:e.naturalHeight)||(e==null?void 0:e.height)||0;if(!(n>0&&i>0))return null;const r=Math.min(1,Z_/Math.max(n,i)),a=Math.max(1,Math.round(n*r)),o=Math.max(1,Math.round(i*r)),l=document.createElement("canvas");l.width=a,l.height=o;const c=l.getContext("2d",{willReadFrequently:!0});if(!c)return null;c.drawImage(e,0,0,a,o);const h=c.getImageData(0,0,a,o).data,u=new Uint8Array(a*o);for(let f=0;f<u.length;f++)u[f]=h[f*4+3];return{w:a,h:o,alpha:u}}catch{return null}}async loadCustomSprites(){const t=Object.keys(bc),e=await Promise.all(t.map(n=>this.loadTexture(`./assets/sprites/user-temp/${bc[n]}.png`,!0)));this.destroyed||e.every(n=>n!==null)&&(this.customTextures=Object.fromEntries(t.map((n,i)=>[n,e[i]])))}buildSkyAndHand(){if(!this.map.lighting.hasSunsetHand)return;const t=this.map.lighting.sunPos??{x:1.5,y:22,z:-46},e=new cs(4.2,32),n=new Yt({color:16774084,fog:!1,depthWrite:!1});this.ownedGeometries.push(e),this.ownedMaterials.push(n);const i=new Pt(e,n);i.position.set(t.x,t.y,t.z),this.scene.add(i),this.sunMesh=i;const r=new Vn,a=new Yt({color:1448236,transparent:!0,opacity:.94,fog:!1}),o=new Yt({color:15777872,transparent:!0,opacity:.72,fog:!1});this.ownedMaterials.push(a,o);const l=(h,u,f,p,g,_,m=0)=>{const d=new ze(h,u);this.ownedGeometries.push(d);const E=new Pt(d,_);E.position.set(f,p,g),E.rotation.z=m,r.add(E)};l(5.6,12,0,10,0,a),l(5.9,12,0,10,-.05,o),l(7.8,5.4,0,2.2,.05,a),l(8.1,5.7,0,2.2,-.05,o);const c=[[-3.1,-2.5,.2],[-1.55,-3.2,.08],[0,-3.5,0],[1.55,-3.1,-.08],[3.1,-2.2,-.2]];for(const[h,u,f]of c)l(1.15,5,h,u,.05,a,f),l(1.3,5.15,h,u,-.05,o,f);r.position.set(t.x,t.y+20,t.z+1),r.visible=!1,this.scene.add(r),this.handGroup=r}async buildFloorAndBackdrop(){if(this.map.layout)return;const{floor:t,backdrop:e}=this.map,n=new ze(t.width,t.depth);n.rotateX(-Math.PI/2),this.ownedGeometries.push(n);const i=await this.loadTexture(t.texture,!1);if(this.destroyed)return;i&&(i.wrapS=t.mirrored?us:je,i.wrapT=t.mirrored?us:je,i.repeat.set(t.repeatX,t.repeatZ),i.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy()));const r=new Yt({map:i??void 0,color:i?16777215:15195334});this.ownedMaterials.push(r);const a=new Pt(n,r);this.scene.add(a),this.walkableMeshes.push(a);const o=await this.loadTexture(e.texture,!0);if(!this.destroyed&&o){const l=new Yt({map:o,transparent:!0,alphaTest:.05,depthWrite:!1});this.ownedMaterials.push(l);const c=new Pt(this.unitPlane,l);c.scale.set(e.width,e.height,1),c.position.set(0,-.05,e.z),this.scene.add(c)}}wallDistance(t=!1){const e=t?[...this.walkableMeshes,...this.terrainSolidMeshes]:this.terrainSolidMeshes,n=this.raycaster.intersectObjects(e,!1).find(i=>{var r;return i.object.visible&&!((r=this.floors)!=null&&r.seesThrough(i.point,this.camera.position))});return(n==null?void 0:n.distance)??1/0}maskNodeSprite(t){const e=this.buildAlphaMask(t);e&&(this.alphaMasks.set(t,e),this.mineAlphaTextures.push(t))}async buildProps(){var n;const t=Array.from(new Set(this.map.props.map(i=>i.tex))),e=new Map;if(await Promise.all(t.map(async i=>{const r=await this.loadTexture(i,!1);r&&e.set(i,r)})),!this.destroyed)for(const i of this.map.props){const r=e.get(i.tex);if(!r)continue;const a=i.height*i.aspect,{x:o,z:l}=i,c=new Yt({map:r,alphaTest:.35,transparent:!1,depthWrite:!0,side:se});if(this.ownedMaterials.push(c),this.floors){const g=(n=this.map.layout)==null?void 0:n.def.propKinds.find(_=>i.tex.endsWith(`/${_.k}.png`));this.floors.patch(c,{glow:g!=null&&g.glow?.9:i.action?.7:0,sway:B_.has((g==null?void 0:g.k)??"")?.09:0})}const h=_e(this.map,o,l),u=new Pt(this.unitPlane,c);if(u.scale.set(i.flip?-a:a,i.height,1),u.position.set(o,h,l),this.scene.add(u),i.shadowRx&&i.shadowRz){const g=new Pt(this.shadowGeo,this.shadowMat);g.position.set(o,h+.015,l),g.scale.set(i.shadowRx,1,i.shadowRz),this.scene.add(g)}const f={def:i,mesh:u,material:c,width:a,occluded:!1};if(i.action&&(this.interactiveMeshes.push(u),this.hitTargets.set(u,{kind:"prop",id:i.id,action:i.action,prop:f})),i.portalGlow){const g=new cs(1.15,24),_=new Yt({color:8177406,transparent:!0,opacity:.45,blending:Ni,depthWrite:!1});this.ownedGeometries.push(g),this.ownedMaterials.push(_);const m=new Pt(g,_);m.position.set(i.x,h+i.height*.42,i.z+.08),this.scene.add(m),this.portalGlowMesh=m}let p;i.label&&this.overlayEl&&(p=document.createElement("div"),p.textContent=i.label,p.style.cssText=["position:absolute","left:0","top:0","font-family:Pretendard,sans-serif","font-size:13px","font-weight:700","color:#FFF8E7","text-shadow:0 1px 3px #1E2944,1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","white-space:nowrap","will-change:transform","visibility:hidden"].join(";"),i.action&&(p.style.pointerEvents="auto",p.style.cursor=$i.pointer,p.addEventListener("pointerdown",g=>{g.stopPropagation(),this.inputPaused||this.runTownAction(i.action)})),this.overlayEl.appendChild(p)),f.labelEl=p,this.props.push(f)}}createActor(t,e){var E;const n=!t.isNpc&&this.customTextures!==null,i=n?W_:q_,r=i*(n?X_:Y_);let a,o,l,c;n&&this.customTextures?c=this.customTextures.idle:(a=document.createElement("canvas"),a.width=64,a.height=96,o=a.getContext("2d",{willReadFrequently:!0}),o&&ja(o,t.appearance,"idle",0,null),l=new Yn(a),l.colorSpace=ue,l.magFilter=ne,l.minFilter=ne,c=l);const h=new Yt({map:c,alphaTest:.35,transparent:!1,depthWrite:!0,side:se}),u=new Pt(this.unitPlane,h),f=(e==null?void 0:e.x)??t.x,p=(e==null?void 0:e.z)??t.y,g=Ja(this.map,f,p);u.position.set(f,g.y-(g.onRamp?.05:0),p),u.scale.set(t.facing*r,i,1),this.scene.add(u);const _=new Pt(this.shadowGeo,this.shadowMat);_.position.set(f,g.y+.025,p),_.rotation.set(Math.atan(-g.slopeZ),0,Math.atan(g.slopeX)),_.scale.set(.42,1,.24),this.scene.add(_),t.id!==this.opts.profile.id&&(this.interactiveMeshes.push(u),this.hitTargets.set(u,{kind:t.isNpc?"npc":"player",id:t.id,action:t.action})),this.actorSnapshots.set(t.id,t);const m=document.createElement("div");m.textContent=t.isNpc?`${t.nickname}${t.title?`
${t.title}`:""}`:br(t),m.style.cssText=["position:absolute","left:0","top:0","font-family:var(--font-editorial)","font-size:13px","font-weight:700","line-height:1.2",`white-space:${t.isNpc?"pre":"nowrap"}`,`text-align:${t.isNpc?"center":"left"}`,`color:${t.isNpc?"#FFF3C4":"#FFFFFF"}`,"text-shadow:0 1px 3px rgba(30,41,68,0.95),1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","will-change:transform","visibility:hidden"].join(";");const d=document.createElement("div");return d.style.cssText=["position:absolute","left:0","top:0","display:none","font-family:var(--font-editorial)","font-size:13px","line-height:1.4","color:#1A2238","background:rgba(255,253,248,0.96)","border:1.5px solid #C9963B","border-radius:10px","padding:6px 12px","max-width:220px","text-align:center","word-break:keep-all","overflow-wrap:break-word","box-shadow:0 4px 12px rgba(26,34,56,0.18)","will-change:transform"].join(";"),(E=this.overlayEl)==null||E.append(m,d),{id:t.id,mesh:u,material:h,shadow:_,nameEl:m,bubbleEl:d,bubbleTimer:0,x:f,z:p,targetX:f,targetZ:p,facing:t.facing,moving:t.moving,emote:t.emote==="sit"?"sit":null,emoteTimer:t.emote==="sit"?1/0:0,emoteElapsed:0,appearanceKey:JSON.stringify(t.appearance),appearance:t.appearance,animTimer:Math.random()*10,frame:0,isNpc:t.isNpc,npcLineTimer:2+Math.random()*5,npcLines:t.lines,npcAction:t.action,npcGreet:t.greet,isCustomSprite:n,charHeight:i,charWidth:r,canvas:a,ctx:o,ownTexture:l,lastRenderKey:"idle:0::",visible:!0}}walkTo(t,e,n=0){const{bounds:i,units:r}=this.map;this.replans=n;const a={x:Math.max(i.minX/r,Math.min(i.maxX/r,t)),z:Math.max(i.minZ/r,Math.min(i.maxZ/r,e))},o=this.map.layout&&this.selfActor?zh(this.map,this.selfActor,a):null;this.walkGoal=a,this.clickTarget=(o==null?void 0:o[0])??a,this.route=(o==null?void 0:o.slice(1))??[]}syncFloor(){var r,a,o,l,c,h,u,f;const t=this.floors,e=this.selfActor;if(!t||!e)return;const n=t.index>=0?t.stepInto(e.x,e.z):null;if(n){this.clickTarget=null;for(const p of this.keys)this.heldThrough.add(p);if(this.keys.clear(),e.moving=!1,(r=this.mineCtrl)==null||r.cancelMining(),(a=this.fishingCtrl)==null||a.cancel(!0),this.opts.onFieldWarp)this.emitMoveSync(!1),this.opts.onFieldWarp(n);else{const p=t.exitOf(n,e.x,e.z);p&&(e.x=p.x,e.z=p.z)}}const i=t.index;t.enterAt(e.x,e.z),t.index!==i&&(this.clickTarget=null,this.camTargetX=e.x,this.camTargetY=_e(this.map,e.x,e.z),this.camTargetZ=e.z,this.walkableMeshes=[...((o=t.current)==null?void 0:o.walkable)??[]],this.terrainSolidMeshes=[...((l=t.current)==null?void 0:l.solid)??[]],(h=this.fishingCtrl)==null||h.setWaterSurfaces(((c=t.current)==null?void 0:c.water)??[]),i>=0&&((u=this.mineCtrl)==null||u.settleDrops()),Nh(this.map,t.index),i>=0&&((f=this.fadeEl)==null||f.animate([{opacity:1},{opacity:1,offset:.3},{opacity:0}],{duration:650,easing:"ease-out"})))}onThisFloor(t,e){return!this.floors||this.floors.floorAt(t,e)===this.floors.index}buildSelfActor(t){var i;const e=this.opts.initialSelf?Tr(this.map,{x:this.opts.initialSelf.x,z:this.opts.initialSelf.z}):this.opts.fromInn?Tr(this.map,this.map.spawns.fromInn):Tr(this.map,this.map.spawns.default),n=wr(e.x,e.z,this.map.units);this.lastSyncedWire={x:e.x,z:e.z},this.selfActor=this.createActor({id:t.id,nickname:t.nickname,title:t.title,classId:t.classId,level:t.level,x:e.x,y:e.z,facing:((i=this.opts.initialSelf)==null?void 0:i.facing)??1,moving:!1,appearance:t.appearance},n),this.actors.set(t.id,this.selfActor),this.setSelfFighting(this.opts.fighting)}upsertActor(t){var i;if(t.id===((i=this.selfActor)==null?void 0:i.id))return;this.actorSnapshots.set(t.id,t);const e=t.isNpc?{x:t.x,z:t.y}:wr(t.x,t.y,this.map.units),n=this.actors.get(t.id);if(!n){const r=this.createActor(t,e);r.visible=!this.blockedIds.has(t.id),r.mesh.visible=r.visible,r.shadow.visible=r.visible,this.actors.set(t.id,r),Ar(r,!!t.fighting,this.overlayEl);return}if(!t.isNpc){const r=br(t);n.nameEl.textContent!==r&&(n.nameEl.textContent=r)}if(Ar(n,!!t.fighting,this.overlayEl),n.targetX=e.x,n.targetZ=e.z,n.facing=t.facing,n.moving=t.moving,!n.isCustomSprite){const r=JSON.stringify(t.appearance);r!==n.appearanceKey&&(n.appearance=t.appearance,n.appearanceKey=r,n.lastRenderKey="")}}syncRemotePlayers(t){if(!this.selfActor||this.destroyed)return;const e=new Set(this.map.npcs.map(i=>i.id)),n=new Set([this.selfActor.id,...e]);for(const i of t){n.add(i.id);try{this.upsertActor(i)}catch(r){this.renderFailedIds.has(i.id)||(this.renderFailedIds.add(i.id),console.warn(`[field25d] failed to render player ${i.id}`,r))}}for(const[i,r]of this.actors.entries())n.has(i)||(this.removeActor(r),this.actors.delete(i))}removeActor(t){var n,i,r;const e=this.interactiveMeshes.indexOf(t.mesh);e>=0&&this.interactiveMeshes.splice(e,1),this.hitTargets.delete(t.mesh),this.actorSnapshots.delete(t.id),this.renderFailedIds.delete(t.id),this.scene.remove(t.mesh),this.scene.remove(t.shadow),t.material.dispose(),(n=t.ownTexture)==null||n.dispose(),t.nameEl.remove(),(i=t.markEl)==null||i.remove(),t.bubbleEl.remove(),(r=t.heartFx)==null||r.dispose()}setSelfFighting(t){this.selfActor&&Ar(this.selfActor,t,this.overlayEl)}updateSelfProfile(t){var n;if(this.latestProfile=t,this.selfLifeLevel=ar(t)[this.lifeSkill].level,(n=this.fishingCtrl)==null||n.setLifeLevel(this.selfLifeLevel),!this.selfActor)return;this.selfActor.nameEl.textContent=br(t),this.blockedIds=new Set(t.blockedIds??[]);for(const[i,r]of this.actors.entries())i!==this.selfActor.id&&(r.visible=!this.blockedIds.has(i),r.mesh.visible=r.visible,r.shadow.visible=r.visible);const e=JSON.stringify(t.appearance);e!==this.selfActor.appearanceKey&&!this.selfActor.isCustomSprite&&(this.selfActor.appearance=t.appearance,this.selfActor.appearanceKey=e,this.selfActor.lastRenderKey="")}showChatBubble(t,e){const n=this.actors.get(t);!n||this.blockedIds.has(t)||(n.bubbleEl.textContent=e.slice(0,48),n.bubbleEl.style.display="block",n.bubbleTimer=5)}emitMoveSync(t){const e=this.selfActor;if(!e)return;const n=Cr(this.map,e.x,e.z),i=this.opts.onMoveSync(n.x,n.z,e.facing,t,this.placeSeq);if(typeof i=="number"){const r=(n.x-this.lastSyncedWire.x)/this.map.units,a=(n.z-this.lastSyncedWire.z)/this.map.units;this.pendingMoves.push({seq:i,dx:r,dz:a}),this.pendingMoves.length>$_&&this.pendingMoves.shift(),this.lastSyncedWire=n}}playSelfEmote(t){var i,r;const e=this.selfActor;if(!e||yo.some(a=>this.keys.has(a)))return null;(i=this.mineCtrl)==null||i.cancelMining(),(r=this.fishingCtrl)==null||r.cancel(!0),this.clickTarget=null,e.moving=!1,this.emitMoveSync(!1);const n=t==="sit"&&e.emote==="sit"?null:t;return this.setEmote(e,n),n}playRemoteEmote(t,e){const n=this.actors.get(t);!n||n===this.selfActor||(e&&(n.moving=!1),this.setEmote(n,e))}setEmote(t,e){t.emote=e,t.emoteTimer=e?H_(e):0,t.emoteElapsed=0,e==="heart"&&(t.heartFx||(t.heartFx=new u0,this.scene.add(t.heartFx.group)),t.heartFx.restart())}triggerGiantHandSunset(){this.sunsetActive||!this.map.lighting.hasSunsetHand||(this.sunsetActive=!0,this.sunsetElapsed=0,this.opts.onSunsetStateChange(!0),bn.playSunsetBell())}setLightingMode(t){this.manualLighting=t}setZoom(t){const n=(Math.max(1,Math.min(1.6,t))-1)/.6,{minDist:i,maxDist:r,defaultDist:a}=this.map.camera;this.camTargetDist=Math.max(i,Math.min(r,a-n*(a-i)))}resize(t,e){if(this.destroyed||!this.renderer||!this.camera)return;const n=Math.max(1,t),i=Math.max(1,e),r=this.getEffectiveDpr();this.lastResize.w===n&&this.lastResize.h===i&&this.lastResize.dpr===r||(this.lastResize={w:n,h:i,dpr:r},this.renderer.setPixelRatio(r),this.renderer.setSize(n,i,!1),this.camera.aspect=n/i,this.camera.updateProjectionMatrix())}captureCanvasDataUrl(){return this.destroyed||!this.renderer?"":(this.renderer.render(this.scene,this.camera),this.renderer.domElement.toDataURL("image/png"))}setPlaceSeq(t){this.placeSeq=t,this.pendingMoves=[]}applyServerPosition(t){var o,l;if(!this.selfActor){(t.placeSeq===this.placeSeq||t.reason==="welcome"||t.reason==="place")&&(this.pendingCorrection=t);return}if(t.placeSeq!==this.placeSeq)return;const e=this.selfActor,n=wr(t.x,t.y,this.map.units),i=Cr(this.map,e.x,e.z),r=Math.hypot(i.x-t.x,i.z-t.y);this.pendingMoves=this.pendingMoves.filter(c=>c.seq>t.ackSeq);const a=t.reason==="welcome"||t.reason==="place";if(a)e.x=n.x,e.z=n.z,this.pendingMoves=[],this.clickTarget=null,this.camTargetX=e.x,this.camTargetZ=e.z;else if(r>K_&&this.pendingMoves.length===0)e.x=n.x,e.z=n.z,this.clickTarget=null;else{let c=n.x,h=n.z;for(const u of this.pendingMoves){const f=Eo(this.map,c,h,u.dx,u.dz);c=f.x,h=f.z}e.x=c,e.z=h}if((o=this.mineCtrl)!=null&&o.isMining()){const c=this.mineCtrl.getActiveNodePos(),h=((l=this.map.mining)==null?void 0:l.interactRangeWorld)??0;(a||!c||Math.hypot(c.x-e.x,c.z-e.z)>h)&&this.mineCtrl.cancelMining()}e.facing=t.facing,t.moving||(e.moving=!1),this.lastSyncedWire=Cr(this.map,e.x,e.z)}setInputPaused(t){this.inputPaused=t,t&&this.clearHeldInput()}clearHeldInput(){var t,e;this.keys.clear(),this.activePointers.clear(),this.primaryPointerId=null,this.pointerDownPos=null,this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0,this.suppressNextTap=!1,(t=this.mineCtrl)==null||t.cancelMining(),(e=this.fishingCtrl)==null||e.cancel(!0),this.clickTarget=null,this.selfActor&&this.selfActor.moving&&(this.selfActor.moving=!1,this.emitMoveSync(!1))}handleKeyDown(t){if(this.inputPaused)return;const e=t.target,n=e==null?void 0:e.tagName;if(!(n==="INPUT"||n==="TEXTAREA")&&!t.isComposing){if(this.heldThrough.has(t.code)){if(t.repeat)return;this.heldThrough.delete(t.code)}if(this.mineCtrl){if(this.canUseMineKey(t,e)){this.triggerMineAction();return}if(t.code==="KeyZ")return;yo.includes(t.code)&&this.mineCtrl.cancelMining()}if(this.fishingCtrl){if(this.canUseMineKey(t,e)){this.triggerFishingAction();return}if(t.code==="KeyZ")return;yo.includes(t.code)&&this.fishingCtrl.cancel()}this.keys.add(t.code)}}canUseMineKey(t,e){if(t.code!=="KeyZ"||this.inputPaused||t.isComposing||t.repeat||t.ctrlKey||t.metaKey||t.altKey||t.shiftKey)return!1;const n=e==null?void 0:e.tagName;return!(n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||e!=null&&e.isContentEditable)}triggerMineAction(){const t=this.mineCtrl,e=this.selfActor;!t||!e||this.inputPaused||t.isMining()||this.beginMining(e.x,e.z)}beginMining(t,e,n){var o,l;const i=this.mineCtrl,r=this.selfActor;if(!i||!r||!this.opts.mayGather())return!1;const a=i.tryStartMining(t,e,this.selfLifeLevel,n);return a.started?(r.emote==="sit"&&(this.setEmote(r,null),(l=(o=this.opts).onEmoteClear)==null||l.call(o)),this.clickTarget=null,this.keys.clear(),typeof a.faceX=="number"&&Math.abs(a.faceX-r.x)>.05&&(r.facing=a.faceX>=r.x?1:-1),r.moving&&(r.moving=!1,this.emitMoveSync(!1)),!0):!1}cancelMining(){var t;(t=this.mineCtrl)==null||t.cancelMining()}triggerFishingAction(){var n,i;const t=this.fishingCtrl,e=this.selfActor;!t||!e||this.inputPaused||(e.emote==="sit"&&(this.setEmote(e,null),(i=(n=this.opts).onEmoteClear)==null||i.call(n)),this.clickTarget=null,this.keys.clear(),e.moving&&(e.moving=!1,this.emitMoveSync(!1)),t.handleZPress(e.x,e.z))}cancelFishing(){var t;(t=this.fishingCtrl)==null||t.cancel()}handleKeyUp(t){this.keys.delete(t.code),this.heldThrough.delete(t.code)}setPointerFromEvent(t){const e=this.renderer.domElement.getBoundingClientRect();this.pointerNdc.x=(t.clientX-e.left)/Math.max(1,e.width)*2-1,this.pointerNdc.y=-((t.clientY-e.top)/Math.max(1,e.height))*2+1}syncPinchAnchor(){const t=Array.from(this.activePointers.entries());if(t.length<2)return;const[e,n]=t[0],[i,r]=t[1];this.pinchIds!==null&&this.pinchIds[0]===e&&this.pinchIds[1]===i||(this.pinchIds=[e,i],this.pinchStartSpan=Math.max(12,Math.hypot(n.x-r.x,n.y-r.y)),this.pinchStartCamDist=this.camTargetDist)}handlePointerDown(t){if(!(this.inputPaused||t.target!==this.renderer.domElement)&&!(t.pointerType==="mouse"&&t.button!==0)){if(t.pointerType==="touch"){this.activePointers.set(t.pointerId,{x:t.clientX,y:t.clientY}),this.activePointers.size===1?(this.primaryPointerId=t.pointerId,this.pointerDownPos=this.suppressNextTap?null:{x:t.clientX,y:t.clientY}):this.activePointers.size>=2&&(this.pinchActive=!0,this.suppressNextTap=!0,this.pointerDownPos=null,this.primaryPointerId=null,this.pinchIds=null,this.syncPinchAnchor());return}this.pinchActive||this.activePointers.size>0||(this.primaryPointerId=null,this.pointerDownPos=null,this.handleGroundOrTargetClick(t))}}handlePointerCancel(t){this.activePointers.delete(t.pointerId),this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.pinchActive&&this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),t.pointerId===this.primaryPointerId&&(this.primaryPointerId=null,this.pointerDownPos=null)}pickVisibleHit(){var t;return((t=this.pickVisibleHitEntry())==null?void 0:t.target)??null}pickVisibleHitEntry(){var e,n;const t=this.raycaster.intersectObjects(this.interactiveMeshes,!1);for(const i of t){if(!i.object.visible||!i.uv||!this.onThisFloor(i.object.position.x,i.object.position.z))continue;const r=this.hitTargets.get(i.object);if(!r)continue;const{x:a,y:o}=i.uv;if(r.kind==="prop"){if((e=r.prop)!=null&&e.occluded)continue;const f=(n=r.prop)==null?void 0:n.def.hitRect;if(f&&(a<f.minU||a>f.maxU||o<f.minV||o>f.maxV))continue}else if(this.blockedIds.has(r.id))continue;const l=i.object,c=Array.isArray(l.material)?l.material[0]:l.material,h=c&&"map"in c?c.map:null,u=h?this.alphaMasks.get(h):void 0;if(u){const f=Math.max(0,Math.min(u.w-1,Math.floor(a*u.w))),p=Math.max(0,Math.min(u.h-1,Math.floor((1-o)*u.h)));if(u.alpha[p*u.w+f]<So)continue}else if(r.kind==="player"||r.kind==="npc"){const f=this.actors.get(r.id);if(f!=null&&f.ctx){const p=Math.max(0,Math.min(63,Math.floor(a*64))),g=Math.max(0,Math.min(95,Math.floor((1-o)*96)));try{if(f.ctx.getImageData(p,g,1,1).data[3]<So)continue}catch{}}}return{target:r,distance:i.distance}}return null}handlePointerMove(t){var e;if(this.activePointers.has(t.pointerId)&&this.activePointers.set(t.pointerId,{x:t.clientX,y:t.clientY}),this.pinchActive&&this.activePointers.size>=2){if(this.inputPaused||this.destroyed)return;if(this.syncPinchAnchor(),this.pinchStartSpan>0&&this.pinchIds){const n=this.activePointers.get(this.pinchIds[0]),i=this.activePointers.get(this.pinchIds[1]);if(n&&i){const r=Math.max(12,Math.hypot(n.x-i.x,n.y-i.y)),a=this.pinchStartCamDist*(this.pinchStartSpan/r),{minDist:o,maxDist:l}=this.map.camera,c=Math.max(o,Math.min(l,a));this.camTargetDist=c,c!==a&&(this.pinchStartSpan=r,this.pinchStartCamDist=c)}}return}if(t.pointerType==="mouse"){if(this.inputPaused||t.target!==this.renderer.domElement||this.destroyed){(e=this.renderer)!=null&&e.domElement&&(this.renderer.domElement.style.cursor=$i.default);return}this.setPointerFromEvent(t),this.raycaster.setFromCamera(this.pointerNdc,this.camera),this.renderer.domElement.style.cursor=this.pickVisibleHit()||this.pickMineNode()||this.pickFarmTile()?$i.pointer:$i.default}}pickFarmTile(){const t=this.farmCtrl;if(!t)return null;const e=t.pick(this.raycaster);if(!e||this.floors&&this.floors.index!==0)return null;const n=this.pickVisibleHitEntry();return Math.min((n==null?void 0:n.distance)??1/0,this.wallDistance())<e.distance?null:e}pickMineNode(){const t=this.mineCtrl;if(!t)return null;const e=this.raycaster.intersectObjects(t.getInteractiveMeshes(),!1);for(const n of e){if(!n.object.visible||!n.uv||!this.onThisFloor(n.object.position.x,n.object.position.z))continue;const i=n.object.material,r=i.map?this.alphaMasks.get(i.map):void 0;if(r){const l=Math.max(0,Math.min(r.w-1,Math.floor(n.uv.x*r.w))),c=Math.max(0,Math.min(r.h-1,Math.floor((1-n.uv.y)*r.h)));if(r.alpha[c*r.w+l]<So)continue}const a=t.getNodeIdForMesh(n.object);if(!a)continue;const o=this.pickVisibleHitEntry();return o&&o.distance<n.distance?null:a}return null}handlePointerUp(t){if(t.pointerType==="touch"){const n=this.activePointers.delete(t.pointerId);if(this.pinchActive){this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(this.suppressNextTap){this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(!n||t.pointerId!==this.primaryPointerId)return}else return;const e=this.pointerDownPos;this.pointerDownPos=null,this.primaryPointerId=null,!(!e||this.inputPaused||t.target!==this.renderer.domElement)&&(Math.hypot(t.clientX-e.x,t.clientY-e.y)>14||this.handleGroundOrTargetClick(t))}handleGroundOrTargetClick(t){var a;this.setPointerFromEvent(t),this.raycaster.setFromCamera(this.pointerNdc,this.camera);const e=this.pickVisibleHit();if(this.farmCtrl){const o=this.pickFarmTile();if(o){const l=this.farmCtrl.select(o.plotIndex,o.tileIndex);this.walkTo(l.x,l.z);return}e||this.farmCtrl.closePanel()}if(this.mineCtrl){const o=this.pickMineNode();if(o){if(this.mineCtrl.getActiveNodeId()===o)return;this.mineCtrl.cancelMining();const l=this.selfActor;if(l&&this.beginMining(l.x,l.z,o))return;const c=this.mineCtrl.getNodePos(o);if(c&&l){const u=Dh(this.map,c.x,c.z)??{x:c.x+Math.sign(l.x-c.x||1)*.9,z:c.z};this.walkTo(u.x,u.z)}return}this.mineCtrl.cancelMining()}if(e){if(e.kind==="prop"&&e.action){this.runTownAction(e.action);return}if(e.kind==="npc"){const o=this.actors.get(e.id);if(o&&(o.npcLineTimer=10),o&&e.action&&e.action!=="dungeon"&&Uh.has(e.id)){const l=this.actorSnapshots.get(o.id);this.opts.onNpcTalk({id:o.id,name:(l==null?void 0:l.nickname)??"집배원 포코",lines:[o.npcGreet,...(o.npcLines??[]).slice(0,2)].filter(c=>!!c),appearance:o.appearance,action:e.action});return}o!=null&&o.npcGreet&&this.showChatBubble(o.id,o.npcGreet),e.action&&this.runTownAction(e.action);return}if(e.kind==="player"){const o=this.actorSnapshots.get(e.id);o&&this.opts.onSelectPlayer(o);return}}if(this.fishingCtrl&&this.selfActor){if(this.fishingCtrl.isBiting()){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,{x:this.selfActor.x,z:this.selfActor.z});return}const o=this.fishingCtrl.pickWater(this.raycaster,this.wallDistance(!0));if(o){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,o);return}}const n=new z,i=this.walkableMeshes.length?this.raycaster.intersectObjects(this.walkableMeshes,!1):[];if(i.length>0?(n.copy(i[0].point),!0):!!this.raycaster.ray.intersectPlane(V_,n)){(a=this.fishingCtrl)==null||a.cancel();const{bounds:o,units:l,backdrop:c}=this.map,h=o.minX/l,u=o.maxX/l,f=o.minZ/l,p=o.maxZ/l,g=2.5;if(n.z<c.z||n.x<h-g||n.x>u+g||n.z<f-g||n.z>p+g)return;this.onThisFloor(n.x,n.z)&&this.walkTo(n.x,n.z)}}handleWheel(t){if(this.inputPaused||t.target!==this.renderer.domElement)return;t.preventDefault();const{minDist:e,maxDist:n}=this.map.camera;this.camTargetDist=Math.max(e,Math.min(n,this.camTargetDist+Math.sign(t.deltaY)*1.15))}triggerTownAction(t){this.runTownAction(t)}runTownAction(t){t==="dungeon"?this.opts.onEnterDungeon():this.opts.onTownAction(t)}update(t){var e,n,i;if(this.updateLightingAndSunset(t),this.updateSelfMovement(t),this.syncFloor(),this.updateActors(t),this.updateCamera(t),this.updateOcclusion(),(e=this.mineCtrl)==null||e.update(t,this.selfActor.x,this.selfActor.z,this.selfLifeLevel),(n=this.fishingCtrl)==null||n.update(t,this.selfActor.x,this.selfActor.z,_e(this.map,this.selfActor.x,this.selfActor.z)),(i=this.farmCtrl)==null||i.update(t),this.floors){this.fieldTime+=t;const{x:r,z:a}=this.selfActor;this.floors.update(this.fieldTime,{x:r,y:_e(this.map,r,a),z:a},this.activeTint)}if(this.portalGlowMesh){this.portalPulse+=t*3;const r=.92+Math.sin(this.portalPulse)*.14;this.portalGlowMesh.scale.set(r,r,1),this.portalGlowMesh.material.opacity=.36+Math.sin(this.portalPulse)*.14}}updateLightingAndSunset(t){const{lighting:e}=this.map,n=e.sunPos??{x:1.5,y:22,z:-46};let i=this.manualLighting==="day"?0:this.manualLighting==="sunset"?.52:.94;if(this.sunsetActive&&e.hasSunsetHand)if(this.sunsetElapsed+=t,this.sunsetElapsed<3){const a=this.sunsetElapsed/3,o=1-Math.pow(1-a,3);this.handGroup&&(this.handGroup.visible=!0,this.handGroup.position.set(n.x,n.y+20-o*19,n.z+1)),this.sunMesh&&this.sunMesh.position.set(n.x,n.y,n.z),i=a*.45}else if(this.sunsetElapsed<6.2){const a=(this.sunsetElapsed-3)/3.2;this.handGroup&&this.handGroup.position.set(n.x,n.y+1-a*16,n.z+1),this.sunMesh&&this.sunMesh.position.set(n.x,n.y-a*16,n.z),i=.45+a*.55}else if(this.sunsetElapsed<9.5)this.handGroup&&(this.handGroup.visible=!1),i=.95;else if(this.sunsetElapsed<11.5){const a=(this.sunsetElapsed-9.5)/2;this.sunMesh&&this.sunMesh.position.set(n.x,n.y-16+a*16,n.z),i=.95*(1-a)}else this.sunsetActive=!1,this.handGroup&&(this.handGroup.visible=!1),this.sunMesh&&this.sunMesh.position.set(n.x,n.y,n.z),this.opts.onSunsetStateChange(!1);else if(this.handGroup&&(this.handGroup.visible=!1),this.sunMesh){const a=i>.72?-16:i>.25?-8:0;this.sunMesh.position.set(n.x,n.y+a,n.z)}const r=i>.72?e.twilight:i>.25?e.sunset:e.day;if(this.skyColor.setHex(r.sky),this.fog.color.setHex(r.fog),this.activeTint.setHex(r.tint),this.scene.background=this.skyColor,this.floors){this.skyColor.set(this.floors.mood.sky).multiply(this.activeTint),this.fog.color.set(this.floors.mood.fog).multiply(this.activeTint);return}for(const a of this.props)a.material.color.copy(this.activeTint)}updateSelfMovement(t){const e=this.selfActor;if(!e)return;let n=0,i=0;(this.keys.has("KeyA")||this.keys.has("ArrowLeft"))&&(n-=1),(this.keys.has("KeyD")||this.keys.has("ArrowRight"))&&(n+=1),(this.keys.has("KeyW")||this.keys.has("ArrowUp"))&&(i-=1),(this.keys.has("KeyS")||this.keys.has("ArrowDown"))&&(i+=1);const r=this.map.walkSpeed;if(n!==0||i!==0){this.clickTarget=null,e.emote=null;const a=Math.hypot(n,i),o=Eo(this.map,e.x,e.z,n/a*r*t,i/a*r*t);e.x=o.x,e.z=o.z,n!==0&&(e.facing=n>0?1:-1),e.moving=!0}else if(this.clickTarget){const a=this.clickTarget.x-e.x,o=this.clickTarget.z-e.z;if(Math.hypot(a,o)<.02&&!this.route.length)this.clickTarget=null,e.moving=!1;else{const c=[this.clickTarget,...this.route],h=kh(this.map,e,c,r*t);this.clickTarget=c[0]??null,this.route=c.slice(1),e.x=h.x,e.z=h.z,Math.abs(a)>.02&&(e.facing=a>=0?1:-1),e.moving=!0,e.emote=null,h.stuck&&t>0&&(this.map.layout&&this.replans<2?this.walkTo(this.walkGoal.x,this.walkGoal.z,this.replans+1):(this.clickTarget=null,e.moving=!1))}}else e.moving=!1;this.syncTimer+=t,this.syncTimer>=.1&&(this.syncTimer=0,this.emitMoveSync(e.moving))}updateActors(t){var e;for(const n of this.actors.values()){if(n!==this.selfActor&&!n.isNpc)if(Math.hypot(n.targetX-n.x,n.targetZ-n.z)>6)n.x=n.targetX,n.z=n.targetZ;else{const o=Math.min(1,t*10);n.x+=(n.targetX-n.x)*o,n.z+=(n.targetZ-n.z)*o}if(n.isNpc&&((e=n.npcLines)!=null&&e.length)&&(n.npcLineTimer=(n.npcLineTimer??4)-t,n.npcLineTimer<=0&&(n.npcLineTimer=8+Math.random()*7,this.showChatBubble(n.id,n.npcLines[Math.floor(Math.random()*n.npcLines.length)]))),n.moving&&(n.emote=null),n.emoteTimer>0&&(n.emoteElapsed+=t,n.emoteTimer-=t,n.emoteTimer<=0&&(n.emote=null)),n.bubbleTimer>0&&(n.bubbleTimer-=t,n.bubbleTimer<=0&&(n.bubbleEl.style.display="none")),n.animTimer+=t*(n.moving?n.isCustomSprite?7.5:8:2.6),n.frame=Math.floor(n.animTimer),n.isCustomSprite&&this.customTextures){const a=n.emote&&!n.moving?k_[n.emote]:void 0;let o;if(a)o=this.customTextures[a.frames[Math.floor(n.emoteElapsed*a.fps)%a.frames.length]];else if(n.moving){const l=["walk1","walk2","walk3","walk2"];o=this.customTextures[l[n.frame%4]]}else o=this.customTextures.idle;n.material.map!==o&&(n.material.map=o,n.material.needsUpdate=!0)}else if(n.ctx&&n.ownTexture){const a=n.moving?"walk":n.emote?"emote":"idle",o=n.moving?n.frame%4:n.frame%2,l=n.moving?null:n.emote,c=`${a}:${o}:${l??""}:${n.appearanceKey}`;c!==n.lastRenderKey&&(ja(n.ctx,n.appearance,a,o,l),n.ownTexture.needsUpdate=!0,n.lastRenderKey=c)}this.floors||n.material.color.copy(this.activeTint);const i=n.isCustomSprite&&!n.moving?Math.sin(n.animTimer*1.4)*.018:0;n.mesh.scale.set(n.facing*n.charWidth*(1-i*.45),n.charHeight*(1+i),1);const r=Ja(this.map,n.x,n.z);n.mesh.position.set(n.x,r.y-(r.onRamp?.05:0),n.z),n.heartFx&&(n.heartFx.group.visible=n.visible,n.heartFx.group.position.set(n.x,r.y+n.charHeight*.56,n.z),n.heartFx.update(t,n.emote==="heart"&&!n.moving&&n.visible)),n.shadow.position.set(n.x,r.y+.025,n.z),n.shadow.rotation.set(Math.atan(-r.slopeZ),0,Math.atan(r.slopeX))}}updateCamera(t){if(!this.selfActor)return;const e=t>=1?1:1-Math.exp(-this.map.camera.followRate*t);this.camTargetX+=(this.selfActor.x-this.camTargetX)*e,this.camTargetY+=(_e(this.map,this.selfActor.x,this.selfActor.z)-this.camTargetY)*e,this.camTargetZ+=(this.selfActor.z-this.camTargetZ)*e;const n=t>=1?1:1-Math.exp(-12*t);this.camDist+=(this.camTargetDist-this.camDist)*n;const i=Za(this.map.camera,this.camDist);this.camPitchDeg=i.pitchDeg,this.camLookY=i.lookY;const r=this.camPitchDeg*Math.PI/180,a=this.camTargetY+this.camLookY+Math.sin(r)*this.camDist,o=Math.cos(r)*this.camDist;this.camera.position.set(this.camTargetX,a,this.camTargetZ+o),this.camera.lookAt(this.camTargetX,this.camTargetY+this.camLookY,this.camTargetZ)}updateOcclusion(){if(!this.selfActor)return;const t=this.selfActor.x,e=this.selfActor.z;for(const n of this.props){if(!n.def.occludePlayer)continue;const i=e<n.def.z-.15&&e>n.def.z-n.def.height*1.25&&Math.abs(t-n.def.x)<n.width*.52;i!==n.occluded&&(n.occluded=i,i?(n.material.alphaTest=.02,n.material.transparent=!0,n.material.depthWrite=!1,n.material.opacity=.34):(n.material.alphaTest=.35,n.material.transparent=!1,n.material.depthWrite=!0,n.material.opacity=1),n.material.needsUpdate=!0)}}projectPoint(t,e,n,i,r){if(!this.onThisFloor(t,n)||(this.projVec.set(t,e,n).project(this.camera),this.projVec.z<-1||this.projVec.z>1))return null;const a=(this.projVec.x*.5+.5)*i,o=(-this.projVec.y*.5+.5)*r;return a<-260||a>i+260||o<-200||o>r+200?null:{sx:a,sy:o,depth:this.projVec.z}}projectOverlay(){var n,i,r,a;if(!this.overlayEl)return;const t=this.renderer.domElement.clientWidth||1,e=this.renderer.domElement.clientHeight||1;(n=this.mineCtrl)==null||n.projectOverlay((o,l,c,h,u)=>this.projectPoint(o,l,c,h,u),t,e),(i=this.fishingCtrl)==null||i.projectOverlay((o,l,c,h,u)=>this.projectPoint(o,l,c,h,u),t,e),(r=this.farmCtrl)==null||r.projectOverlay((o,l,c,h,u)=>this.projectPoint(o,l,c,h,u),t,e),(a=this.floors)==null||a.projectOverlay((o,l,c,h,u)=>this.projectPoint(o,l,c,h,u),t,e,this.selfActor);for(const o of this.actors.values()){if(!o.visible){o.nameEl.style.visibility="hidden",o.bubbleEl.style.visibility="hidden",o.markEl&&Qa(o.markEl,null,0);continue}const l=this.floors?_e(this.map,o.x,o.z):0,c=this.projectPoint(o.x,l-.05,o.z,t,e);if(c?(o.nameEl.style.visibility="visible",o.nameEl.style.transform=`translate3d(${c.sx.toFixed(1)}px, ${(c.sy+4).toFixed(1)}px, 0) translate(-50%, 0)`,o.nameEl.style.zIndex=String(Math.round((1-c.depth)*1e3))):o.nameEl.style.visibility="hidden",!o.markEl&&o.bubbleTimer<=0)continue;const h=o.emote==="sit"&&o.isCustomSprite?o.charHeight*.68:o.charHeight+.28,u=this.projectPoint(o.x,l+h,o.z,t,e);o.markEl&&Qa(o.markEl,u&&{x:u.sx,y:u.sy},u?Math.round((1-u.depth)*1e3)+1100:0),o.bubbleTimer>0&&(u?(o.bubbleEl.style.visibility="visible",o.bubbleEl.style.transform=`translate3d(${u.sx.toFixed(1)}px, ${(u.sy-(o.markEl?Fh:0)).toFixed(1)}px, 0) translate(-50%, -100%)`,o.bubbleEl.style.zIndex=String(Math.round((1-u.depth)*1e3)+1200)):o.bubbleEl.style.visibility="hidden")}for(const o of this.props){if(!o.labelEl)continue;const l=this.projectPoint(o.def.x,o.mesh.position.y+o.def.height+.35,o.def.z,t,e);l?(o.labelEl.style.visibility="visible",o.labelEl.style.transform=`translate3d(${l.sx.toFixed(1)}px, ${l.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,o.labelEl.style.zIndex=String(Math.round((1-l.depth)*1e3)+500)):o.labelEl.style.visibility="hidden"}}getDebugState(){return{fieldId:this.map.id,placeSeq:this.placeSeq,self:this.selfActor?{x:Number(this.selfActor.x.toFixed(2)),z:Number(this.selfActor.z.toFixed(2))}:null,occludedProps:this.props.filter(t=>t.occluded).map(t=>t.def.id),camDist:Number(this.camDist.toFixed(2)),camTargetDist:Number(this.camTargetDist.toFixed(2)),camPitchDeg:Number(this.camPitchDeg.toFixed(2)),camLookY:Number(this.camLookY.toFixed(2))}}disposeResources(){var t,e,n,i,r,a;if(!this.disposed){this.disposed=!0,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0;for(const o of this.actors.values())o.material.dispose(),(t=o.ownTexture)==null||t.dispose(),o.nameEl.remove(),(e=o.markEl)==null||e.remove(),o.bubbleEl.remove(),(n=o.heartFx)==null||n.dispose();this.actors.clear(),this.actorSnapshots.clear(),this.renderFailedIds.clear();for(const o of this.props)(i=o.labelEl)==null||i.remove();this.props=[],(r=this.floors)==null||r.dispose(),this.floors=null,this.interactiveMeshes=[],this.hitTargets.clear();for(const o of this.ownedGeometries)o.dispose();this.ownedGeometries=[];for(const o of this.ownedMaterials)o.dispose();this.ownedMaterials=[];for(const o of this.ownedTextures)o.dispose();this.ownedTextures=[],this.terrainSolidMeshes=[],this.walkableMeshes=[];for(const o of this.mineAlphaTextures)this.alphaMasks.delete(o);if(this.mineAlphaTextures=[],this.alphaMasks.clear(),this.customTextures=null,(a=this.overlayEl)==null||a.remove(),this.overlayEl=null,this.renderer){this.renderer.domElement.remove();try{this.renderer.forceContextLoss()}catch{}this.renderer.dispose()}}}destroy(){var t,e,n,i;if(!this.destroyed){if(this.destroyed=!0,this.sunsetActive&&this.opts.onSunsetStateChange(!1),this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("keyup",this.onKeyUpBound),window.removeEventListener("blur",this.onBlurBound),window.removeEventListener("pointermove",this.onPointerMoveBound),window.removeEventListener("pointerup",this.onPointerUpBound),window.removeEventListener("pointercancel",this.onPointerCancelBound),document.removeEventListener("visibilitychange",this.onVisibilityBound),this.renderer){const r=this.renderer.domElement;r.removeEventListener("pointerdown",this.onPointerDownBound),r.removeEventListener("lostpointercapture",this.onPointerCancelBound),r.removeEventListener("gesturestart",this.onGestureStartBound),r.removeEventListener("gesturechange",this.onGestureStartBound),r.removeEventListener("wheel",this.onWheelBound),r.removeEventListener("webglcontextlost",this.onContextLostBound),r.removeEventListener("webglcontextrestored",this.onContextRestoredBound)}this.mineCtrl&&(this.mineCtrl.flushLootOnDestroy(),this.mineCtrl.dispose(),this.mineCtrl=null,(e=(t=this.opts).onMiningHudChange)==null||e.call(t,null)),this.fishingCtrl&&(this.fishingCtrl.dispose(),this.fishingCtrl=null,(i=(n=this.opts).onFishingHudChange)==null||i.call(n,null)),this.farmCtrl&&(this.farmCtrl.dispose(),this.farmCtrl=null),this.disposeResources()}}}export{Q_ as Field25DScene};
