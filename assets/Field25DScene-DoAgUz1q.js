var Mh=Object.defineProperty;var yh=(s,t,e)=>t in s?Mh(s,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):s[t]=e;var L=(s,t,e)=>yh(s,typeof t!="symbol"?t+"":t,e);import{Q as wi,U as Zn,V as Sh,W as Ua,X as on,Y as Ne,Z as Eh,_ as bh,$ as _n,a0 as Th,a1 as wh,a2 as Na,a3 as Ah,a4 as Ch,a5 as Rh,a6 as Ph,a7 as aa,a8 as Ji,a9 as Fa,aa as Sc,ab as Lh,ac as mo,ad as Oa,ae as Mr,af as za,ag as ar,ah as Ih,ai as Ba,aj as yr,ak as Ec,al as Dh,am as ka,an as Hi,ao as Uh,ap as Nh,aq as Ga,ar as Ha,as as Sr,at as Er,au as br,av as Tr,aw as wr,ax as Ar,ay as Fh,az as Oh,aA as Va,aB as zh}from"./index-DNGeQHdQ.js";/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const la="171",Bh=0,Wa=1,kh=2,bc=1,Gh=2,gn=3,yn=0,Oe=1,Zt=2,Dn=0,Ai=1,go=2,Xa=3,Ya=4,Hh=5,Yn=100,Vh=101,Wh=102,Xh=103,Yh=104,qh=200,$h=201,Zh=202,Kh=203,_o=204,vo=205,Jh=206,jh=207,Qh=208,tu=209,eu=210,nu=211,iu=212,su=213,ru=214,xo=0,Mo=1,yo=2,Pi=3,So=4,Eo=5,bo=6,To=7,Tc=0,ou=1,au=2,Un=0,lu=1,cu=2,hu=3,uu=4,fu=5,du=6,pu=7,wc=300,Li=301,Ii=302,wo=303,Ao=304,dr=306,Ze=1e3,In=1001,as=1002,ae=1003,mu=1004,Ms=1005,Fe=1006,Cr=1007,vn=1008,Sn=1009,Ac=1010,Cc=1011,ls=1012,ca=1013,Jn=1014,ln=1015,ps=1016,ha=1017,ua=1018,Di=1020,Rc=35902,Pc=1021,Lc=1022,sn=1023,Ic=1024,Dc=1025,Ci=1026,Ui=1027,fa=1028,da=1029,Uc=1030,pa=1031,ma=1033,Qs=33776,tr=33777,er=33778,nr=33779,Co=35840,Ro=35841,Po=35842,Lo=35843,Io=36196,Do=37492,Uo=37496,No=37808,Fo=37809,Oo=37810,zo=37811,Bo=37812,ko=37813,Go=37814,Ho=37815,Vo=37816,Wo=37817,Xo=37818,Yo=37819,qo=37820,$o=37821,ir=36492,Zo=36494,Ko=36495,Nc=36283,Jo=36284,jo=36285,Qo=36286,gu=3200,_u=3201,vu=0,xu=1,Ln="",he="srgb",Ni="srgb-linear",lr="linear",ie="srgb",oi=7680,qa=519,Mu=512,yu=513,Su=514,Fc=515,Eu=516,bu=517,Tu=518,wu=519,$a=35044,Za="300 es",xn=2e3,cr=2001;class Oi{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;const n=this._listeners;return n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;const i=this._listeners[t];if(i!==void 0){const r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const n=this._listeners[t.type];if(n!==void 0){t.target=this;const i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,t);t.target=null}}}const Ae=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let Ka=1234567;const es=Math.PI/180,cs=180/Math.PI;function ei(){const s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ae[s&255]+Ae[s>>8&255]+Ae[s>>16&255]+Ae[s>>24&255]+"-"+Ae[t&255]+Ae[t>>8&255]+"-"+Ae[t>>16&15|64]+Ae[t>>24&255]+"-"+Ae[e&63|128]+Ae[e>>8&255]+"-"+Ae[e>>16&255]+Ae[e>>24&255]+Ae[n&255]+Ae[n>>8&255]+Ae[n>>16&255]+Ae[n>>24&255]).toLowerCase()}function Bt(s,t,e){return Math.max(t,Math.min(e,s))}function ga(s,t){return(s%t+t)%t}function Au(s,t,e,n,i){return n+(s-t)*(i-n)/(e-t)}function Cu(s,t,e){return s!==t?(e-s)/(t-s):0}function ns(s,t,e){return(1-e)*s+e*t}function Ru(s,t,e,n){return ns(s,t,1-Math.exp(-e*n))}function Pu(s,t=1){return t-Math.abs(ga(s,t*2)-t)}function Lu(s,t,e){return s<=t?0:s>=e?1:(s=(s-t)/(e-t),s*s*(3-2*s))}function Iu(s,t,e){return s<=t?0:s>=e?1:(s=(s-t)/(e-t),s*s*s*(s*(s*6-15)+10))}function Du(s,t){return s+Math.floor(Math.random()*(t-s+1))}function Uu(s,t){return s+Math.random()*(t-s)}function Nu(s){return s*(.5-Math.random())}function Fu(s){s!==void 0&&(Ka=s);let t=Ka+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Ou(s){return s*es}function zu(s){return s*cs}function Bu(s){return(s&s-1)===0&&s!==0}function ku(s){return Math.pow(2,Math.ceil(Math.log(s)/Math.LN2))}function Gu(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Hu(s,t,e,n,i){const r=Math.cos,o=Math.sin,a=r(e/2),l=o(e/2),c=r((t+n)/2),h=o((t+n)/2),u=r((t-n)/2),f=o((t-n)/2),d=r((n-t)/2),g=o((n-t)/2);switch(i){case"XYX":s.set(a*h,l*u,l*f,a*c);break;case"YZY":s.set(l*f,a*h,l*u,a*c);break;case"ZXZ":s.set(l*u,l*f,a*h,a*c);break;case"XZX":s.set(a*h,l*g,l*d,a*c);break;case"YXY":s.set(l*d,a*h,l*g,a*c);break;case"ZYZ":s.set(l*g,l*d,a*h,a*c);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+i)}}function Si(s,t){switch(t.constructor){case Float32Array:return s;case Uint32Array:return s/4294967295;case Uint16Array:return s/65535;case Uint8Array:return s/255;case Int32Array:return Math.max(s/2147483647,-1);case Int16Array:return Math.max(s/32767,-1);case Int8Array:return Math.max(s/127,-1);default:throw new Error("Invalid component type.")}}function Pe(s,t){switch(t.constructor){case Float32Array:return s;case Uint32Array:return Math.round(s*4294967295);case Uint16Array:return Math.round(s*65535);case Uint8Array:return Math.round(s*255);case Int32Array:return Math.round(s*2147483647);case Int16Array:return Math.round(s*32767);case Int8Array:return Math.round(s*127);default:throw new Error("Invalid component type.")}}const Vu={DEG2RAD:es,RAD2DEG:cs,generateUUID:ei,clamp:Bt,euclideanModulo:ga,mapLinear:Au,inverseLerp:Cu,lerp:ns,damp:Ru,pingpong:Pu,smoothstep:Lu,smootherstep:Iu,randInt:Du,randFloat:Uu,randFloatSpread:Nu,seededRandom:Fu,degToRad:Ou,radToDeg:zu,isPowerOfTwo:Bu,ceilPowerOfTwo:ku,floorPowerOfTwo:Gu,setQuaternionFromProperEuler:Hu,normalize:Pe,denormalize:Si};class xt{constructor(t=0,e=0){xt.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Bt(this.x,t.x,e.x),this.y=Bt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Bt(this.x,t,e),this.y=Bt(this.y,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Bt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Bt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*i+t.x,this.y=r*i+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Ft{constructor(t,e,n,i,r,o,a,l,c){Ft.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,l,c)}set(t,e,n,i,r,o,a,l,c){const h=this.elements;return h[0]=t,h[1]=i,h[2]=a,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],f=n[2],d=n[5],g=n[8],_=i[0],m=i[3],p=i[6],b=i[1],S=i[4],y=i[7],R=i[2],w=i[5],A=i[8];return r[0]=o*_+a*b+l*R,r[3]=o*m+a*S+l*w,r[6]=o*p+a*y+l*A,r[1]=c*_+h*b+u*R,r[4]=c*m+h*S+u*w,r[7]=c*p+h*y+u*A,r[2]=f*_+d*b+g*R,r[5]=f*m+d*S+g*w,r[8]=f*p+d*y+g*A,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8];return e*o*h-e*a*c-n*r*h+n*a*l+i*r*c-i*o*l}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],u=h*o-a*c,f=a*l-h*r,d=c*r-o*l,g=e*u+n*f+i*d;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/g;return t[0]=u*_,t[1]=(i*c-h*n)*_,t[2]=(a*n-i*o)*_,t[3]=f*_,t[4]=(h*e-i*l)*_,t[5]=(i*r-a*e)*_,t[6]=d*_,t[7]=(n*l-c*e)*_,t[8]=(o*e-n*r)*_,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,o,a){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+t,-i*c,i*l,-i*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(Rr.makeScale(t,e)),this}rotate(t){return this.premultiply(Rr.makeRotation(-t)),this}translate(t,e){return this.premultiply(Rr.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Rr=new Ft;function Oc(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function hs(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Wu(){const s=hs("canvas");return s.style.display="block",s}const Ja={};function Ei(s){s in Ja||(Ja[s]=!0,console.warn(s))}function Xu(s,t,e){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}function Yu(s){const t=s.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function qu(s){const t=s.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const ja=new Ft().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Qa=new Ft().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function $u(){const s={enabled:!0,workingColorSpace:Ni,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===ie&&(i.r=Mn(i.r),i.g=Mn(i.g),i.b=Mn(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===ie&&(i.r=Ri(i.r),i.g=Ri(i.g),i.b=Ri(i.b))),i},fromWorkingColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},toWorkingColorSpace:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Ln?lr:this.spaces[i].transfer},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Ni]:{primaries:t,whitePoint:n,transfer:lr,toXYZ:ja,fromXYZ:Qa,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:he},outputColorSpaceConfig:{drawingBufferColorSpace:he}},[he]:{primaries:t,whitePoint:n,transfer:ie,toXYZ:ja,fromXYZ:Qa,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:he}}}),s}const Jt=$u();function Mn(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Ri(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}let ai;class Zu{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{ai===void 0&&(ai=hs("canvas")),ai.width=t.width,ai.height=t.height;const n=ai.getContext("2d");t instanceof ImageData?n.putImageData(t,0,0):n.drawImage(t,0,0,t.width,t.height),e=ai}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=hs("canvas");e.width=t.width,e.height=t.height;const n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);const i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=Mn(r[o]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){const e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Mn(e[n]/255)*255):e[n]=Mn(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let Ku=0;class zc{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Ku++}),this.uuid=ei(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?r.push(Pr(i[o].image)):r.push(Pr(i[o]))}else r=Pr(i);n.url=r}return e||(t.images[this.uuid]=n),n}}function Pr(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Zu.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Ju=0;class Te extends Oi{constructor(t=Te.DEFAULT_IMAGE,e=Te.DEFAULT_MAPPING,n=In,i=In,r=Fe,o=vn,a=sn,l=Sn,c=Te.DEFAULT_ANISOTROPY,h=Ln){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Ju++}),this.uuid=ei(),this.name="",this.source=new zc(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new xt(0,0),this.repeat=new xt(1,1),this.center=new xt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ft,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==wc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ze:t.x=t.x-Math.floor(t.x);break;case In:t.x=t.x<0?0:1;break;case as:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ze:t.y=t.y-Math.floor(t.y);break;case In:t.y=t.y<0?0:1;break;case as:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}Te.DEFAULT_IMAGE=null;Te.DEFAULT_MAPPING=wc;Te.DEFAULT_ANISOTROPY=1;class me{constructor(t=0,e=0,n=0,i=1){me.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*i+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r;const l=t.elements,c=l[0],h=l[4],u=l[8],f=l[1],d=l[5],g=l[9],_=l[2],m=l[6],p=l[10];if(Math.abs(h-f)<.01&&Math.abs(u-_)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+_)<.1&&Math.abs(g+m)<.1&&Math.abs(c+d+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const S=(c+1)/2,y=(d+1)/2,R=(p+1)/2,w=(h+f)/4,A=(u+_)/4,P=(g+m)/4;return S>y&&S>R?S<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(S),i=w/n,r=A/n):y>R?y<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(y),n=w/i,r=P/i):R<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(R),n=A/r,i=P/r),this.set(n,i,r,e),this}let b=Math.sqrt((m-g)*(m-g)+(u-_)*(u-_)+(f-h)*(f-h));return Math.abs(b)<.001&&(b=1),this.x=(m-g)/b,this.y=(u-_)/b,this.z=(f-h)/b,this.w=Math.acos((c+d+p-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Bt(this.x,t.x,e.x),this.y=Bt(this.y,t.y,e.y),this.z=Bt(this.z,t.z,e.z),this.w=Bt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Bt(this.x,t,e),this.y=Bt(this.y,t,e),this.z=Bt(this.z,t,e),this.w=Bt(this.w,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Bt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class ju extends Oi{constructor(t=1,e=1,n={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new me(0,0,t,e),this.scissorTest=!1,this.viewport=new me(0,0,t,e);const i={width:t,height:e,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Fe,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);const r=new Te(i,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];const o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=t,this.textures[i].image.height=e,this.textures[i].image.depth=n;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let n=0,i=t.textures.length;n<i;n++)this.textures[n]=t.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;const e=Object.assign({},t.texture.image);return this.texture.source=new zc(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class jn extends ju{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}}class Bc extends Te{constructor(t=null,e=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=ae,this.minFilter=ae,this.wrapR=In,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class Qu extends Te{constructor(t=null,e=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=ae,this.minFilter=ae,this.wrapR=In,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class ms{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,o,a){let l=n[i+0],c=n[i+1],h=n[i+2],u=n[i+3];const f=r[o+0],d=r[o+1],g=r[o+2],_=r[o+3];if(a===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u;return}if(a===1){t[e+0]=f,t[e+1]=d,t[e+2]=g,t[e+3]=_;return}if(u!==_||l!==f||c!==d||h!==g){let m=1-a;const p=l*f+c*d+h*g+u*_,b=p>=0?1:-1,S=1-p*p;if(S>Number.EPSILON){const R=Math.sqrt(S),w=Math.atan2(R,p*b);m=Math.sin(m*w)/R,a=Math.sin(a*w)/R}const y=a*b;if(l=l*m+f*y,c=c*m+d*y,h=h*m+g*y,u=u*m+_*y,m===1-a){const R=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=R,c*=R,h*=R,u*=R}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,r,o){const a=n[i],l=n[i+1],c=n[i+2],h=n[i+3],u=r[o],f=r[o+1],d=r[o+2],g=r[o+3];return t[e]=a*g+h*u+l*d-c*f,t[e+1]=l*g+h*f+c*u-a*d,t[e+2]=c*g+h*d+a*f-l*u,t[e+3]=h*g-a*u-l*f-c*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const n=t._x,i=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(i/2),u=a(r/2),f=l(n/2),d=l(i/2),g=l(r/2);switch(o){case"XYZ":this._x=f*h*u+c*d*g,this._y=c*d*u-f*h*g,this._z=c*h*g+f*d*u,this._w=c*h*u-f*d*g;break;case"YXZ":this._x=f*h*u+c*d*g,this._y=c*d*u-f*h*g,this._z=c*h*g-f*d*u,this._w=c*h*u+f*d*g;break;case"ZXY":this._x=f*h*u-c*d*g,this._y=c*d*u+f*h*g,this._z=c*h*g+f*d*u,this._w=c*h*u-f*d*g;break;case"ZYX":this._x=f*h*u-c*d*g,this._y=c*d*u+f*h*g,this._z=c*h*g-f*d*u,this._w=c*h*u+f*d*g;break;case"YZX":this._x=f*h*u+c*d*g,this._y=c*d*u+f*h*g,this._z=c*h*g-f*d*u,this._w=c*h*u-f*d*g;break;case"XZY":this._x=f*h*u-c*d*g,this._y=c*d*u-f*h*g,this._z=c*h*g+f*d*u,this._w=c*h*u+f*d*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,n=e[0],i=e[4],r=e[8],o=e[1],a=e[5],l=e[9],c=e[2],h=e[6],u=e[10],f=n+a+u;if(f>0){const d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-l)*d,this._y=(r-c)*d,this._z=(o-i)*d}else if(n>a&&n>u){const d=2*Math.sqrt(1+n-a-u);this._w=(h-l)/d,this._x=.25*d,this._y=(i+o)/d,this._z=(r+c)/d}else if(a>u){const d=2*Math.sqrt(1+a-n-u);this._w=(r-c)/d,this._x=(i+o)/d,this._y=.25*d,this._z=(l+h)/d}else{const d=2*Math.sqrt(1+u-n-a);this._w=(o-i)/d,this._x=(r+c)/d,this._y=(l+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<Number.EPSILON?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Bt(this.dot(t),-1,1)))}rotateTowards(t,e){const n=this.angleTo(t);if(n===0)return this;const i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const n=t._x,i=t._y,r=t._z,o=t._w,a=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+o*a+i*c-r*l,this._y=i*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-i*a,this._w=o*h-n*a-i*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);const n=this._x,i=this._y,r=this._z,o=this._w;let a=o*t._w+n*t._x+i*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=i,this._z=r,this;const l=1-a*a;if(l<=Number.EPSILON){const d=1-e;return this._w=d*o+e*this._w,this._x=d*n+e*this._x,this._y=d*i+e*this._y,this._z=d*r+e*this._z,this.normalize(),this}const c=Math.sqrt(l),h=Math.atan2(c,a),u=Math.sin((1-e)*h)/c,f=Math.sin(e*h)/c;return this._w=o*u+this._w*f,this._x=n*u+this._x*f,this._y=i*u+this._y*f,this._z=r*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class N{constructor(t=0,e=0,n=0){N.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(tl.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(tl.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(t){const e=this.x,n=this.y,i=this.z,r=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*i-a*n),h=2*(a*e-r*i),u=2*(r*n-o*e);return this.x=e+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=i+l*u+r*h-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Bt(this.x,t.x,e.x),this.y=Bt(this.y,t.y,e.y),this.z=Bt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Bt(this.x,t,e),this.y=Bt(this.y,t,e),this.z=Bt(this.z,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Bt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const n=t.x,i=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=i*l-r*a,this.y=r*o-n*l,this.z=n*a-i*o,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Lr.copy(this).projectOnVector(t),this.sub(Lr)}reflect(t){return this.sub(Lr.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Bt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){const i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Lr=new N,tl=new ms;class ni{constructor(t=new N(1/0,1/0,1/0),e=new N(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(je.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(je.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const n=je.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const n=t.geometry;if(n!==void 0){const r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,je):je.fromBufferAttribute(r,o),je.applyMatrix4(t.matrixWorld),this.expandByPoint(je);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),ys.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ys.copy(n.boundingBox)),ys.applyMatrix4(t.matrixWorld),this.union(ys)}const i=t.children;for(let r=0,o=i.length;r<o;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,je),je.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Vi),Ss.subVectors(this.max,Vi),li.subVectors(t.a,Vi),ci.subVectors(t.b,Vi),hi.subVectors(t.c,Vi),bn.subVectors(ci,li),Tn.subVectors(hi,ci),Bn.subVectors(li,hi);let e=[0,-bn.z,bn.y,0,-Tn.z,Tn.y,0,-Bn.z,Bn.y,bn.z,0,-bn.x,Tn.z,0,-Tn.x,Bn.z,0,-Bn.x,-bn.y,bn.x,0,-Tn.y,Tn.x,0,-Bn.y,Bn.x,0];return!Ir(e,li,ci,hi,Ss)||(e=[1,0,0,0,1,0,0,0,1],!Ir(e,li,ci,hi,Ss))?!1:(Es.crossVectors(bn,Tn),e=[Es.x,Es.y,Es.z],Ir(e,li,ci,hi,Ss))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,je).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(je).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(un[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),un[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),un[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),un[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),un[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),un[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),un[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),un[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(un),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const un=[new N,new N,new N,new N,new N,new N,new N,new N],je=new N,ys=new ni,li=new N,ci=new N,hi=new N,bn=new N,Tn=new N,Bn=new N,Vi=new N,Ss=new N,Es=new N,kn=new N;function Ir(s,t,e,n,i){for(let r=0,o=s.length-3;r<=o;r+=3){kn.fromArray(s,r);const a=i.x*Math.abs(kn.x)+i.y*Math.abs(kn.y)+i.z*Math.abs(kn.z),l=t.dot(kn),c=e.dot(kn),h=n.dot(kn);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}const tf=new ni,Wi=new N,Dr=new N;class zi{constructor(t=new N,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const n=this.center;e!==void 0?n.copy(e):tf.setFromPoints(t).getCenter(n);let i=0;for(let r=0,o=t.length;r<o;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Wi.subVectors(t,this.center);const e=Wi.lengthSq();if(e>this.radius*this.radius){const n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Wi,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Dr.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Wi.copy(t.center).add(Dr)),this.expandByPoint(Wi.copy(t.center).sub(Dr))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const fn=new N,Ur=new N,bs=new N,wn=new N,Nr=new N,Ts=new N,Fr=new N;class _a{constructor(t=new N,e=new N(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,fn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=fn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(fn.copy(this.origin).addScaledVector(this.direction,e),fn.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){Ur.copy(t).add(e).multiplyScalar(.5),bs.copy(e).sub(t).normalize(),wn.copy(this.origin).sub(Ur);const r=t.distanceTo(e)*.5,o=-this.direction.dot(bs),a=wn.dot(this.direction),l=-wn.dot(bs),c=wn.lengthSq(),h=Math.abs(1-o*o);let u,f,d,g;if(h>0)if(u=o*l-a,f=o*a-l,g=r*h,u>=0)if(f>=-g)if(f<=g){const _=1/h;u*=_,f*=_,d=u*(u+o*f+2*a)+f*(o*u+f+2*l)+c}else f=r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*l)+c;else f=-r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*l)+c;else f<=-g?(u=Math.max(0,-(-o*r+a)),f=u>0?-r:Math.min(Math.max(-r,-l),r),d=-u*u+f*(f+2*l)+c):f<=g?(u=0,f=Math.min(Math.max(-r,-l),r),d=f*(f+2*l)+c):(u=Math.max(0,-(o*r+a)),f=u>0?r:Math.min(Math.max(-r,-l),r),d=-u*u+f*(f+2*l)+c);else f=o>0?-r:r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),i&&i.copy(Ur).addScaledVector(bs,f),d}intersectSphere(t,e){fn.subVectors(t.center,this.origin);const n=fn.dot(this.direction),i=fn.dot(fn)-n*n,r=t.radius*t.radius;if(i>r)return null;const o=Math.sqrt(r-i),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){const n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,o,a,l;const c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return c>=0?(n=(t.min.x-f.x)*c,i=(t.max.x-f.x)*c):(n=(t.max.x-f.x)*c,i=(t.min.x-f.x)*c),h>=0?(r=(t.min.y-f.y)*h,o=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,o=(t.min.y-f.y)*h),n>o||r>i||((r>n||isNaN(n))&&(n=r),(o<i||isNaN(i))&&(i=o),u>=0?(a=(t.min.z-f.z)*u,l=(t.max.z-f.z)*u):(a=(t.max.z-f.z)*u,l=(t.min.z-f.z)*u),n>l||a>i)||((a>n||n!==n)&&(n=a),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,fn)!==null}intersectTriangle(t,e,n,i,r){Nr.subVectors(e,t),Ts.subVectors(n,t),Fr.crossVectors(Nr,Ts);let o=this.direction.dot(Fr),a;if(o>0){if(i)return null;a=1}else if(o<0)a=-1,o=-o;else return null;wn.subVectors(this.origin,t);const l=a*this.direction.dot(Ts.crossVectors(wn,Ts));if(l<0)return null;const c=a*this.direction.dot(Nr.cross(wn));if(c<0||l+c>o)return null;const h=-a*wn.dot(Fr);return h<0?null:this.at(h/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class se{constructor(t,e,n,i,r,o,a,l,c,h,u,f,d,g,_,m){se.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,a,l,c,h,u,f,d,g,_,m)}set(t,e,n,i,r,o,a,l,c,h,u,f,d,g,_,m){const p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=i,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=f,p[3]=d,p[7]=g,p[11]=_,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new se().fromArray(this.elements)}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){const e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){const e=this.elements,n=t.elements,i=1/ui.setFromMatrixColumn(t,0).length(),r=1/ui.setFromMatrixColumn(t,1).length(),o=1/ui.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,n=t.x,i=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){const f=o*h,d=o*u,g=a*h,_=a*u;e[0]=l*h,e[4]=-l*u,e[8]=c,e[1]=d+g*c,e[5]=f-_*c,e[9]=-a*l,e[2]=_-f*c,e[6]=g+d*c,e[10]=o*l}else if(t.order==="YXZ"){const f=l*h,d=l*u,g=c*h,_=c*u;e[0]=f+_*a,e[4]=g*a-d,e[8]=o*c,e[1]=o*u,e[5]=o*h,e[9]=-a,e[2]=d*a-g,e[6]=_+f*a,e[10]=o*l}else if(t.order==="ZXY"){const f=l*h,d=l*u,g=c*h,_=c*u;e[0]=f-_*a,e[4]=-o*u,e[8]=g+d*a,e[1]=d+g*a,e[5]=o*h,e[9]=_-f*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){const f=o*h,d=o*u,g=a*h,_=a*u;e[0]=l*h,e[4]=g*c-d,e[8]=f*c+_,e[1]=l*u,e[5]=_*c+f,e[9]=d*c-g,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){const f=o*l,d=o*c,g=a*l,_=a*c;e[0]=l*h,e[4]=_-f*u,e[8]=g*u+d,e[1]=u,e[5]=o*h,e[9]=-a*h,e[2]=-c*h,e[6]=d*u+g,e[10]=f-_*u}else if(t.order==="XZY"){const f=o*l,d=o*c,g=a*l,_=a*c;e[0]=l*h,e[4]=-u,e[8]=c*h,e[1]=f*u+_,e[5]=o*h,e[9]=d*u-g,e[2]=g*u-d,e[6]=a*h,e[10]=_*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(ef,t,nf)}lookAt(t,e,n){const i=this.elements;return ke.subVectors(t,e),ke.lengthSq()===0&&(ke.z=1),ke.normalize(),An.crossVectors(n,ke),An.lengthSq()===0&&(Math.abs(n.z)===1?ke.x+=1e-4:ke.z+=1e-4,ke.normalize(),An.crossVectors(n,ke)),An.normalize(),ws.crossVectors(ke,An),i[0]=An.x,i[4]=ws.x,i[8]=ke.x,i[1]=An.y,i[5]=ws.y,i[9]=ke.y,i[2]=An.z,i[6]=ws.z,i[10]=ke.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],f=n[9],d=n[13],g=n[2],_=n[6],m=n[10],p=n[14],b=n[3],S=n[7],y=n[11],R=n[15],w=i[0],A=i[4],P=i[8],E=i[12],x=i[1],C=i[5],B=i[9],O=i[13],W=i[2],Y=i[6],H=i[10],J=i[14],V=i[3],nt=i[7],ct=i[11],ft=i[15];return r[0]=o*w+a*x+l*W+c*V,r[4]=o*A+a*C+l*Y+c*nt,r[8]=o*P+a*B+l*H+c*ct,r[12]=o*E+a*O+l*J+c*ft,r[1]=h*w+u*x+f*W+d*V,r[5]=h*A+u*C+f*Y+d*nt,r[9]=h*P+u*B+f*H+d*ct,r[13]=h*E+u*O+f*J+d*ft,r[2]=g*w+_*x+m*W+p*V,r[6]=g*A+_*C+m*Y+p*nt,r[10]=g*P+_*B+m*H+p*ct,r[14]=g*E+_*O+m*J+p*ft,r[3]=b*w+S*x+y*W+R*V,r[7]=b*A+S*C+y*Y+R*nt,r[11]=b*P+S*B+y*H+R*ct,r[15]=b*E+S*O+y*J+R*ft,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],o=t[1],a=t[5],l=t[9],c=t[13],h=t[2],u=t[6],f=t[10],d=t[14],g=t[3],_=t[7],m=t[11],p=t[15];return g*(+r*l*u-i*c*u-r*a*f+n*c*f+i*a*d-n*l*d)+_*(+e*l*d-e*c*f+r*o*f-i*o*d+i*c*h-r*l*h)+m*(+e*c*u-e*a*d-r*o*u+n*o*d+r*a*h-n*c*h)+p*(-i*a*h-e*l*u+e*a*f+i*o*u-n*o*f+n*l*h)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){const i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],u=t[9],f=t[10],d=t[11],g=t[12],_=t[13],m=t[14],p=t[15],b=u*m*c-_*f*c+_*l*d-a*m*d-u*l*p+a*f*p,S=g*f*c-h*m*c-g*l*d+o*m*d+h*l*p-o*f*p,y=h*_*c-g*u*c+g*a*d-o*_*d-h*a*p+o*u*p,R=g*u*l-h*_*l-g*a*f+o*_*f+h*a*m-o*u*m,w=e*b+n*S+i*y+r*R;if(w===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const A=1/w;return t[0]=b*A,t[1]=(_*f*r-u*m*r-_*i*d+n*m*d+u*i*p-n*f*p)*A,t[2]=(a*m*r-_*l*r+_*i*c-n*m*c-a*i*p+n*l*p)*A,t[3]=(u*l*r-a*f*r-u*i*c+n*f*c+a*i*d-n*l*d)*A,t[4]=S*A,t[5]=(h*m*r-g*f*r+g*i*d-e*m*d-h*i*p+e*f*p)*A,t[6]=(g*l*r-o*m*r-g*i*c+e*m*c+o*i*p-e*l*p)*A,t[7]=(o*f*r-h*l*r+h*i*c-e*f*c-o*i*d+e*l*d)*A,t[8]=y*A,t[9]=(g*u*r-h*_*r-g*n*d+e*_*d+h*n*p-e*u*p)*A,t[10]=(o*_*r-g*a*r+g*n*c-e*_*c-o*n*p+e*a*p)*A,t[11]=(h*a*r-o*u*r-h*n*c+e*u*c+o*n*d-e*a*d)*A,t[12]=R*A,t[13]=(h*_*i-g*u*i+g*n*f-e*_*f-h*n*m+e*u*m)*A,t[14]=(g*a*i-o*_*i-g*n*l+e*_*l+o*n*m-e*a*m)*A,t[15]=(o*u*i-h*a*i+h*n*l-e*u*l-o*n*f+e*a*f)*A,this}scale(t){const e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const n=Math.cos(e),i=Math.sin(e),r=1-n,o=t.x,a=t.y,l=t.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-i*l,c*l+i*a,0,c*a+i*l,h*a+n,h*l-i*o,0,c*l-i*a,h*l+i*o,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,o){return this.set(1,n,r,0,t,1,o,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){const i=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,c=r+r,h=o+o,u=a+a,f=r*c,d=r*h,g=r*u,_=o*h,m=o*u,p=a*u,b=l*c,S=l*h,y=l*u,R=n.x,w=n.y,A=n.z;return i[0]=(1-(_+p))*R,i[1]=(d+y)*R,i[2]=(g-S)*R,i[3]=0,i[4]=(d-y)*w,i[5]=(1-(f+p))*w,i[6]=(m+b)*w,i[7]=0,i[8]=(g+S)*A,i[9]=(m-b)*A,i[10]=(1-(f+_))*A,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){const i=this.elements;let r=ui.set(i[0],i[1],i[2]).length();const o=ui.set(i[4],i[5],i[6]).length(),a=ui.set(i[8],i[9],i[10]).length();this.determinant()<0&&(r=-r),t.x=i[12],t.y=i[13],t.z=i[14],Qe.copy(this);const c=1/r,h=1/o,u=1/a;return Qe.elements[0]*=c,Qe.elements[1]*=c,Qe.elements[2]*=c,Qe.elements[4]*=h,Qe.elements[5]*=h,Qe.elements[6]*=h,Qe.elements[8]*=u,Qe.elements[9]*=u,Qe.elements[10]*=u,e.setFromRotationMatrix(Qe),n.x=r,n.y=o,n.z=a,this}makePerspective(t,e,n,i,r,o,a=xn){const l=this.elements,c=2*r/(e-t),h=2*r/(n-i),u=(e+t)/(e-t),f=(n+i)/(n-i);let d,g;if(a===xn)d=-(o+r)/(o-r),g=-2*o*r/(o-r);else if(a===cr)d=-o/(o-r),g=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=c,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=h,l[9]=f,l[13]=0,l[2]=0,l[6]=0,l[10]=d,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,i,r,o,a=xn){const l=this.elements,c=1/(e-t),h=1/(n-i),u=1/(o-r),f=(e+t)*c,d=(n+i)*h;let g,_;if(a===xn)g=(o+r)*u,_=-2*u;else if(a===cr)g=r*u,_=-1*u;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-f,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-d,l[2]=0,l[6]=0,l[10]=_,l[14]=-g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}}const ui=new N,Qe=new se,ef=new N(0,0,0),nf=new N(1,1,1),An=new N,ws=new N,ke=new N,el=new se,nl=new ms;class En{constructor(t=0,e=0,n=0,i=En.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){const i=t.elements,r=i[0],o=i[4],a=i[8],l=i[1],c=i[5],h=i[9],u=i[2],f=i[6],d=i[10];switch(e){case"XYZ":this._y=Math.asin(Bt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Bt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Bt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Bt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Bt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Bt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return el.makeRotationFromQuaternion(t),this.setFromRotationMatrix(el,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return nl.setFromEuler(this),this.setFromQuaternion(nl,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}En.DEFAULT_ORDER="XYZ";class va{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let sf=0;const il=new N,fi=new ms,dn=new se,As=new N,Xi=new N,rf=new N,of=new ms,sl=new N(1,0,0),rl=new N(0,1,0),ol=new N(0,0,1),al={type:"added"},af={type:"removed"},di={type:"childadded",child:null},Or={type:"childremoved",child:null};class ze extends Oi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:sf++}),this.uuid=ei(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=ze.DEFAULT_UP.clone();const t=new N,e=new En,n=new ms,i=new N(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new se},normalMatrix:{value:new Ft}}),this.matrix=new se,this.matrixWorld=new se,this.matrixAutoUpdate=ze.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=ze.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new va,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return fi.setFromAxisAngle(t,e),this.quaternion.multiply(fi),this}rotateOnWorldAxis(t,e){return fi.setFromAxisAngle(t,e),this.quaternion.premultiply(fi),this}rotateX(t){return this.rotateOnAxis(sl,t)}rotateY(t){return this.rotateOnAxis(rl,t)}rotateZ(t){return this.rotateOnAxis(ol,t)}translateOnAxis(t,e){return il.copy(t).applyQuaternion(this.quaternion),this.position.add(il.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(sl,t)}translateY(t){return this.translateOnAxis(rl,t)}translateZ(t){return this.translateOnAxis(ol,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(dn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?As.copy(t):As.set(t,e,n);const i=this.parent;this.updateWorldMatrix(!0,!1),Xi.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?dn.lookAt(Xi,As,this.up):dn.lookAt(As,Xi,this.up),this.quaternion.setFromRotationMatrix(dn),i&&(dn.extractRotation(i.matrixWorld),fi.setFromRotationMatrix(dn),this.quaternion.premultiply(fi.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(al),di.child=t,this.dispatchEvent(di),di.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(af),Or.child=t,this.dispatchEvent(Or),Or.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),dn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),dn.multiply(t.parent.matrixWorld)),t.applyMatrix4(dn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(al),di.child=t,this.dispatchEvent(di),di.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){const o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Xi,t,rf),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Xi,of,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){const n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].updateWorldMatrix(!1,!0)}}toJSON(t){const e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.visibility=this._visibility,i.active=this._active,i.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.geometryCount=this._geometryCount,i.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere={center:i.boundingSphere.center.toArray(),radius:i.boundingSphere.radius}),this.boundingBox!==null&&(i.boundingBox={min:i.boundingBox.min.toArray(),max:i.boundingBox.max.toArray()}));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const u=l[c];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(t.materials,this.material[l]));i.material=a}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){const l=this.animations[a];i.animations.push(r(t.animations,l))}}if(e){const a=o(t.geometries),l=o(t.materials),c=o(t.textures),h=o(t.images),u=o(t.shapes),f=o(t.skeletons),d=o(t.animations),g=o(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),g.length>0&&(n.nodes=g)}return n.object=i,n;function o(a){const l=[];for(const c in a){const h=a[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){const i=t.children[n];this.add(i.clone())}return this}}ze.DEFAULT_UP=new N(0,1,0);ze.DEFAULT_MATRIX_AUTO_UPDATE=!0;ze.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const tn=new N,pn=new N,zr=new N,mn=new N,pi=new N,mi=new N,ll=new N,Br=new N,kr=new N,Gr=new N,Hr=new me,Vr=new me,Wr=new me;class nn{constructor(t=new N,e=new N,n=new N){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),tn.subVectors(t,e),i.cross(tn);const r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){tn.subVectors(i,e),pn.subVectors(n,e),zr.subVectors(t,e);const o=tn.dot(tn),a=tn.dot(pn),l=tn.dot(zr),c=pn.dot(pn),h=pn.dot(zr),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;const f=1/u,d=(c*l-a*h)*f,g=(o*h-a*l)*f;return r.set(1-d-g,g,d)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,mn)===null?!1:mn.x>=0&&mn.y>=0&&mn.x+mn.y<=1}static getInterpolation(t,e,n,i,r,o,a,l){return this.getBarycoord(t,e,n,i,mn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,mn.x),l.addScaledVector(o,mn.y),l.addScaledVector(a,mn.z),l)}static getInterpolatedAttribute(t,e,n,i,r,o){return Hr.setScalar(0),Vr.setScalar(0),Wr.setScalar(0),Hr.fromBufferAttribute(t,e),Vr.fromBufferAttribute(t,n),Wr.fromBufferAttribute(t,i),o.setScalar(0),o.addScaledVector(Hr,r.x),o.addScaledVector(Vr,r.y),o.addScaledVector(Wr,r.z),o}static isFrontFacing(t,e,n,i){return tn.subVectors(n,e),pn.subVectors(t,e),tn.cross(pn).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return tn.subVectors(this.c,this.b),pn.subVectors(this.a,this.b),tn.cross(pn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return nn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return nn.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return nn.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return nn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return nn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const n=this.a,i=this.b,r=this.c;let o,a;pi.subVectors(i,n),mi.subVectors(r,n),Br.subVectors(t,n);const l=pi.dot(Br),c=mi.dot(Br);if(l<=0&&c<=0)return e.copy(n);kr.subVectors(t,i);const h=pi.dot(kr),u=mi.dot(kr);if(h>=0&&u<=h)return e.copy(i);const f=l*u-h*c;if(f<=0&&l>=0&&h<=0)return o=l/(l-h),e.copy(n).addScaledVector(pi,o);Gr.subVectors(t,r);const d=pi.dot(Gr),g=mi.dot(Gr);if(g>=0&&d<=g)return e.copy(r);const _=d*c-l*g;if(_<=0&&c>=0&&g<=0)return a=c/(c-g),e.copy(n).addScaledVector(mi,a);const m=h*g-d*u;if(m<=0&&u-h>=0&&d-g>=0)return ll.subVectors(r,i),a=(u-h)/(u-h+(d-g)),e.copy(i).addScaledVector(ll,a);const p=1/(m+_+f);return o=_*p,a=f*p,e.copy(n).addScaledVector(pi,o).addScaledVector(mi,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const kc={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Cn={h:0,s:0,l:0},Cs={h:0,s:0,l:0};function Xr(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}class kt{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){const i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=he){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Jt.toWorkingColorSpace(this,e),this}setRGB(t,e,n,i=Jt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Jt.toWorkingColorSpace(this,i),this}setHSL(t,e,n,i=Jt.workingColorSpace){if(t=ga(t,1),e=Bt(e,0,1),n=Bt(n,0,1),e===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=Xr(o,r,t+1/3),this.g=Xr(o,r,t),this.b=Xr(o,r,t-1/3)}return Jt.toWorkingColorSpace(this,i),this}setStyle(t,e=he){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=he){const n=kc[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Mn(t.r),this.g=Mn(t.g),this.b=Mn(t.b),this}copyLinearToSRGB(t){return this.r=Ri(t.r),this.g=Ri(t.g),this.b=Ri(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=he){return Jt.fromWorkingColorSpace(Ce.copy(this),t),Math.round(Bt(Ce.r*255,0,255))*65536+Math.round(Bt(Ce.g*255,0,255))*256+Math.round(Bt(Ce.b*255,0,255))}getHexString(t=he){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Jt.workingColorSpace){Jt.fromWorkingColorSpace(Ce.copy(this),e);const n=Ce.r,i=Ce.g,r=Ce.b,o=Math.max(n,i,r),a=Math.min(n,i,r);let l,c;const h=(a+o)/2;if(a===o)l=0,c=0;else{const u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(i-r)/u+(i<r?6:0);break;case i:l=(r-n)/u+2;break;case r:l=(n-i)/u+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=Jt.workingColorSpace){return Jt.fromWorkingColorSpace(Ce.copy(this),e),t.r=Ce.r,t.g=Ce.g,t.b=Ce.b,t}getStyle(t=he){Jt.fromWorkingColorSpace(Ce.copy(this),t);const e=Ce.r,n=Ce.g,i=Ce.b;return t!==he?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Cn),this.setHSL(Cn.h+t,Cn.s+e,Cn.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Cn),t.getHSL(Cs);const n=ns(Cn.h,Cs.h,e),i=ns(Cn.s,Cs.s,e),r=ns(Cn.l,Cs.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Ce=new kt;kt.NAMES=kc;let lf=0;class gs extends Oi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:lf++}),this.uuid=ei(),this.name="",this.type="Material",this.blending=Ai,this.side=yn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=_o,this.blendDst=vo,this.blendEquation=Yn,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new kt(0,0,0),this.blendAlpha=0,this.depthFunc=Pi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=qa,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=oi,this.stencilZFail=oi,this.stencilZPass=oi,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}const i=this[e];if(i===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==Ai&&(n.blending=this.blending),this.side!==yn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==_o&&(n.blendSrc=this.blendSrc),this.blendDst!==vo&&(n.blendDst=this.blendDst),this.blendEquation!==Yn&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Pi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==qa&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==oi&&(n.stencilFail=this.stencilFail),this.stencilZFail!==oi&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==oi&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){const o=[];for(const a in r){const l=r[a];delete l.metadata,o.push(l)}return o}if(e){const r=i(t.textures),o=i(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let n=null;if(e!==null){const i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Rt extends gs{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new kt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new En,this.combine=Tc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const _e=new N,Rs=new xt;class be{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=$a,this.updateRanges=[],this.gpuType=ln,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Rs.fromBufferAttribute(this,e),Rs.applyMatrix3(t),this.setXY(e,Rs.x,Rs.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)_e.fromBufferAttribute(this,e),_e.applyMatrix3(t),this.setXYZ(e,_e.x,_e.y,_e.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)_e.fromBufferAttribute(this,e),_e.applyMatrix4(t),this.setXYZ(e,_e.x,_e.y,_e.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)_e.fromBufferAttribute(this,e),_e.applyNormalMatrix(t),this.setXYZ(e,_e.x,_e.y,_e.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)_e.fromBufferAttribute(this,e),_e.transformDirection(t),this.setXYZ(e,_e.x,_e.y,_e.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=Si(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=Pe(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Si(e,this.array)),e}setX(t,e){return this.normalized&&(e=Pe(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Si(e,this.array)),e}setY(t,e){return this.normalized&&(e=Pe(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Si(e,this.array)),e}setZ(t,e){return this.normalized&&(e=Pe(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Si(e,this.array)),e}setW(t,e){return this.normalized&&(e=Pe(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=Pe(e,this.array),n=Pe(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=Pe(e,this.array),n=Pe(n,this.array),i=Pe(i,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=Pe(e,this.array),n=Pe(n,this.array),i=Pe(i,this.array),r=Pe(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==$a&&(t.usage=this.usage),t}}class Gc extends be{constructor(t,e,n){super(new Uint16Array(t),e,n)}}class Hc extends be{constructor(t,e,n){super(new Uint32Array(t),e,n)}}class xe extends be{constructor(t,e,n){super(new Float32Array(t),e,n)}}let cf=0;const qe=new se,Yr=new ze,gi=new N,Ge=new ni,Yi=new ni,Se=new N;class De extends Oi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:cf++}),this.uuid=ei(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Oc(t)?Hc:Gc)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new Ft().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return qe.makeRotationFromQuaternion(t),this.applyMatrix4(qe),this}rotateX(t){return qe.makeRotationX(t),this.applyMatrix4(qe),this}rotateY(t){return qe.makeRotationY(t),this.applyMatrix4(qe),this}rotateZ(t){return qe.makeRotationZ(t),this.applyMatrix4(qe),this}translate(t,e,n){return qe.makeTranslation(t,e,n),this.applyMatrix4(qe),this}scale(t,e,n){return qe.makeScale(t,e,n),this.applyMatrix4(qe),this}lookAt(t){return Yr.lookAt(t),Yr.updateMatrix(),this.applyMatrix4(Yr.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(gi).negate(),this.translate(gi.x,gi.y,gi.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const n=[];for(let i=0,r=t.length;i<r;i++){const o=t[i];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new xe(n,3))}else{const n=Math.min(t.length,e.count);for(let i=0;i<n;i++){const r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ni);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new N(-1/0,-1/0,-1/0),new N(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){const r=e[n];Ge.setFromBufferAttribute(r),this.morphTargetsRelative?(Se.addVectors(this.boundingBox.min,Ge.min),this.boundingBox.expandByPoint(Se),Se.addVectors(this.boundingBox.max,Ge.max),this.boundingBox.expandByPoint(Se)):(this.boundingBox.expandByPoint(Ge.min),this.boundingBox.expandByPoint(Ge.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new zi);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new N,1/0);return}if(t){const n=this.boundingSphere.center;if(Ge.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){const a=e[r];Yi.setFromBufferAttribute(a),this.morphTargetsRelative?(Se.addVectors(Ge.min,Yi.min),Ge.expandByPoint(Se),Se.addVectors(Ge.max,Yi.max),Ge.expandByPoint(Se)):(Ge.expandByPoint(Yi.min),Ge.expandByPoint(Yi.max))}Ge.getCenter(n);let i=0;for(let r=0,o=t.count;r<o;r++)Se.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(Se));if(e)for(let r=0,o=e.length;r<o;r++){const a=e[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)Se.fromBufferAttribute(a,c),l&&(gi.fromBufferAttribute(t,c),Se.add(gi)),i=Math.max(i,n.distanceToSquared(Se))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=e.position,i=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new be(new Float32Array(4*n.count),4));const o=this.getAttribute("tangent"),a=[],l=[];for(let P=0;P<n.count;P++)a[P]=new N,l[P]=new N;const c=new N,h=new N,u=new N,f=new xt,d=new xt,g=new xt,_=new N,m=new N;function p(P,E,x){c.fromBufferAttribute(n,P),h.fromBufferAttribute(n,E),u.fromBufferAttribute(n,x),f.fromBufferAttribute(r,P),d.fromBufferAttribute(r,E),g.fromBufferAttribute(r,x),h.sub(c),u.sub(c),d.sub(f),g.sub(f);const C=1/(d.x*g.y-g.x*d.y);isFinite(C)&&(_.copy(h).multiplyScalar(g.y).addScaledVector(u,-d.y).multiplyScalar(C),m.copy(u).multiplyScalar(d.x).addScaledVector(h,-g.x).multiplyScalar(C),a[P].add(_),a[E].add(_),a[x].add(_),l[P].add(m),l[E].add(m),l[x].add(m))}let b=this.groups;b.length===0&&(b=[{start:0,count:t.count}]);for(let P=0,E=b.length;P<E;++P){const x=b[P],C=x.start,B=x.count;for(let O=C,W=C+B;O<W;O+=3)p(t.getX(O+0),t.getX(O+1),t.getX(O+2))}const S=new N,y=new N,R=new N,w=new N;function A(P){R.fromBufferAttribute(i,P),w.copy(R);const E=a[P];S.copy(E),S.sub(R.multiplyScalar(R.dot(E))).normalize(),y.crossVectors(w,E);const C=y.dot(l[P])<0?-1:1;o.setXYZW(P,S.x,S.y,S.z,C)}for(let P=0,E=b.length;P<E;++P){const x=b[P],C=x.start,B=x.count;for(let O=C,W=C+B;O<W;O+=3)A(t.getX(O+0)),A(t.getX(O+1)),A(t.getX(O+2))}}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new be(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);const i=new N,r=new N,o=new N,a=new N,l=new N,c=new N,h=new N,u=new N;if(t)for(let f=0,d=t.count;f<d;f+=3){const g=t.getX(f+0),_=t.getX(f+1),m=t.getX(f+2);i.fromBufferAttribute(e,g),r.fromBufferAttribute(e,_),o.fromBufferAttribute(e,m),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,m),a.add(h),l.add(h),c.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let f=0,d=e.count;f<d;f+=3)i.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),o.fromBufferAttribute(e,f+2),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Se.fromBufferAttribute(t,e),Se.normalize(),t.setXYZ(e,Se.x,Se.y,Se.z)}toNonIndexed(){function t(a,l){const c=a.array,h=a.itemSize,u=a.normalized,f=new c.constructor(l.length*h);let d=0,g=0;for(let _=0,m=l.length;_<m;_++){a.isInterleavedBufferAttribute?d=l[_]*a.data.stride+a.offset:d=l[_]*h;for(let p=0;p<h;p++)f[g++]=c[d++]}return new be(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new De,n=this.index.array,i=this.attributes;for(const a in i){const l=i[a],c=t(l,n);e.setAttribute(a,c)}const r=this.morphAttributes;for(const a in r){const l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){const f=c[h],d=t(f,n);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,l=o.length;a<l;a++){const c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const n=this.attributes;for(const l in n){const c=n[l];t.data.attributes[l]=c.toJSON(t.data)}const i={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let u=0,f=c.length;u<f;u++){const d=c[u];h.push(d.toJSON(t.data))}h.length>0&&(i[l]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const n=t.index;n!==null&&this.setIndex(n.clone(e));const i=t.attributes;for(const c in i){const h=i[c];this.setAttribute(c,h.clone(e))}const r=t.morphAttributes;for(const c in r){const h=[],u=r[c];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;const o=t.groups;for(let c=0,h=o.length;c<h;c++){const u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const cl=new se,Gn=new _a,Ps=new zi,hl=new N,Ls=new N,Is=new N,Ds=new N,qr=new N,Us=new N,ul=new N,Ns=new N;class yt extends ze{constructor(t=new De,e=new Rt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){const n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(i,t);const a=this.morphTargetInfluences;if(r&&a){Us.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=a[l],u=r[l];h!==0&&(qr.fromBufferAttribute(u,t),o?Us.addScaledVector(qr,h):Us.addScaledVector(qr.sub(e),h))}e.add(Us)}return e}raycast(t,e){const n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Ps.copy(n.boundingSphere),Ps.applyMatrix4(r),Gn.copy(t.ray).recast(t.near),!(Ps.containsPoint(Gn.origin)===!1&&(Gn.intersectSphere(Ps,hl)===null||Gn.origin.distanceToSquared(hl)>(t.far-t.near)**2))&&(cl.copy(r).invert(),Gn.copy(t.ray).applyMatrix4(cl),!(n.boundingBox!==null&&Gn.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Gn)))}_computeIntersections(t,e,n){let i;const r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,d=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,_=f.length;g<_;g++){const m=f[g],p=o[m.materialIndex],b=Math.max(m.start,d.start),S=Math.min(a.count,Math.min(m.start+m.count,d.start+d.count));for(let y=b,R=S;y<R;y+=3){const w=a.getX(y),A=a.getX(y+1),P=a.getX(y+2);i=Fs(this,p,t,n,c,h,u,w,A,P),i&&(i.faceIndex=Math.floor(y/3),i.face.materialIndex=m.materialIndex,e.push(i))}}else{const g=Math.max(0,d.start),_=Math.min(a.count,d.start+d.count);for(let m=g,p=_;m<p;m+=3){const b=a.getX(m),S=a.getX(m+1),y=a.getX(m+2);i=Fs(this,o,t,n,c,h,u,b,S,y),i&&(i.faceIndex=Math.floor(m/3),e.push(i))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,_=f.length;g<_;g++){const m=f[g],p=o[m.materialIndex],b=Math.max(m.start,d.start),S=Math.min(l.count,Math.min(m.start+m.count,d.start+d.count));for(let y=b,R=S;y<R;y+=3){const w=y,A=y+1,P=y+2;i=Fs(this,p,t,n,c,h,u,w,A,P),i&&(i.faceIndex=Math.floor(y/3),i.face.materialIndex=m.materialIndex,e.push(i))}}else{const g=Math.max(0,d.start),_=Math.min(l.count,d.start+d.count);for(let m=g,p=_;m<p;m+=3){const b=m,S=m+1,y=m+2;i=Fs(this,o,t,n,c,h,u,b,S,y),i&&(i.faceIndex=Math.floor(m/3),e.push(i))}}}}function hf(s,t,e,n,i,r,o,a){let l;if(t.side===Oe?l=n.intersectTriangle(o,r,i,!0,a):l=n.intersectTriangle(i,r,o,t.side===yn,a),l===null)return null;Ns.copy(a),Ns.applyMatrix4(s.matrixWorld);const c=e.ray.origin.distanceTo(Ns);return c<e.near||c>e.far?null:{distance:c,point:Ns.clone(),object:s}}function Fs(s,t,e,n,i,r,o,a,l,c){s.getVertexPosition(a,Ls),s.getVertexPosition(l,Is),s.getVertexPosition(c,Ds);const h=hf(s,t,e,n,Ls,Is,Ds,ul);if(h){const u=new N;nn.getBarycoord(ul,Ls,Is,Ds,u),i&&(h.uv=nn.getInterpolatedAttribute(i,a,l,c,u,new xt)),r&&(h.uv1=nn.getInterpolatedAttribute(r,a,l,c,u,new xt)),o&&(h.normal=nn.getInterpolatedAttribute(o,a,l,c,u,new N),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const f={a,b:l,c,normal:new N,materialIndex:0};nn.getNormal(Ls,Is,Ds,f.normal),h.face=f,h.barycoord=u}return h}class en extends De{constructor(t=1,e=1,n=1,i=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:o};const a=this;i=Math.floor(i),r=Math.floor(r),o=Math.floor(o);const l=[],c=[],h=[],u=[];let f=0,d=0;g("z","y","x",-1,-1,n,e,t,o,r,0),g("z","y","x",1,-1,n,e,-t,o,r,1),g("x","z","y",1,1,t,n,e,i,o,2),g("x","z","y",1,-1,t,n,-e,i,o,3),g("x","y","z",1,-1,t,e,n,i,r,4),g("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new xe(c,3)),this.setAttribute("normal",new xe(h,3)),this.setAttribute("uv",new xe(u,2));function g(_,m,p,b,S,y,R,w,A,P,E){const x=y/A,C=R/P,B=y/2,O=R/2,W=w/2,Y=A+1,H=P+1;let J=0,V=0;const nt=new N;for(let ct=0;ct<H;ct++){const ft=ct*C-O;for(let It=0;It<Y;It++){const St=It*x-B;nt[_]=St*b,nt[m]=ft*S,nt[p]=W,c.push(nt.x,nt.y,nt.z),nt[_]=0,nt[m]=0,nt[p]=w>0?1:-1,h.push(nt.x,nt.y,nt.z),u.push(It/A),u.push(1-ct/P),J+=1}}for(let ct=0;ct<P;ct++)for(let ft=0;ft<A;ft++){const It=f+ft+Y*ct,St=f+ft+Y*(ct+1),q=f+(ft+1)+Y*(ct+1),et=f+(ft+1)+Y*ct;l.push(It,St,et),l.push(St,q,et),V+=6}a.addGroup(d,V,E),d+=V,f+=J}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new en(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function Fi(s){const t={};for(const e in s){t[e]={};for(const n in s[e]){const i=s[e][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone():Array.isArray(i)?t[e][n]=i.slice():t[e][n]=i}}return t}function Le(s){const t={};for(let e=0;e<s.length;e++){const n=Fi(s[e]);for(const i in n)t[i]=n[i]}return t}function uf(s){const t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function Vc(s){const t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Jt.workingColorSpace}const ff={clone:Fi,merge:Le};var df=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,pf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Nn extends gs{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=df,this.fragmentShader=pf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Fi(t.uniforms),this.uniformsGroups=uf(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const i in this.uniforms){const o=this.uniforms[i].value;o&&o.isTexture?e.uniforms[i]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[i]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[i]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[i]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[i]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[i]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[i]={type:"m4",value:o.toArray()}:e.uniforms[i]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}}class Wc extends ze{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new se,this.projectionMatrix=new se,this.projectionMatrixInverse=new se,this.coordinateSystem=xn}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const Rn=new N,fl=new xt,dl=new xt;class $e extends Wc{constructor(t=50,e=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=cs*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(es*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return cs*2*Math.atan(Math.tan(es*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Rn.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Rn.x,Rn.y).multiplyScalar(-t/Rn.z),Rn.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Rn.x,Rn.y).multiplyScalar(-t/Rn.z)}getViewSize(t,e){return this.getViewBounds(t,fl,dl),e.subVectors(dl,fl)}setViewOffset(t,e,n,i,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(es*.5*this.fov)/this.zoom,n=2*e,i=this.aspect*n,r=-.5*i;const o=this.view;if(this.view!==null&&this.view.enabled){const l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*i/l,e-=o.offsetY*n/c,i*=o.width/l,n*=o.height/c}const a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,e,e-n,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}const _i=-90,vi=1;class mf extends ze{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new $e(_i,vi,t,e);i.layers=this.layers,this.add(i);const r=new $e(_i,vi,t,e);r.layers=this.layers,this.add(r);const o=new $e(_i,vi,t,e);o.layers=this.layers,this.add(o);const a=new $e(_i,vi,t,e);a.layers=this.layers,this.add(a);const l=new $e(_i,vi,t,e);l.layers=this.layers,this.add(l);const c=new $e(_i,vi,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[n,i,r,o,a,l]=e;for(const c of e)this.remove(c);if(t===xn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===cr)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,l,c,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;const _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,i),t.render(e,r),t.setRenderTarget(n,1,i),t.render(e,o),t.setRenderTarget(n,2,i),t.render(e,a),t.setRenderTarget(n,3,i),t.render(e,l),t.setRenderTarget(n,4,i),t.render(e,c),n.texture.generateMipmaps=_,t.setRenderTarget(n,5,i),t.render(e,h),t.setRenderTarget(u,f,d),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}}class Xc extends Te{constructor(t,e,n,i,r,o,a,l,c,h){t=t!==void 0?t:[],e=e!==void 0?e:Li,super(t,e,n,i,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class gf extends jn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const n={width:t,height:t,depth:1},i=[n,n,n,n,n,n];this.texture=new Xc(i,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:Fe}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},i=new en(5,5,5),r=new Nn({name:"CubemapFromEquirect",uniforms:Fi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Oe,blending:Dn});r.uniforms.tEquirect.value=e;const o=new yt(i,r),a=e.minFilter;return e.minFilter===vn&&(e.minFilter=Fe),new mf(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e,n,i){const r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,i);t.setRenderTarget(r)}}class xa{constructor(t,e=1,n=1e3){this.isFog=!0,this.name="",this.color=new kt(t),this.near=e,this.far=n}clone(){return new xa(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class _f extends ze{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new En,this.environmentIntensity=1,this.environmentRotation=new En,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}}class vf extends Te{constructor(t=null,e=1,n=1,i,r,o,a,l,c=ae,h=ae,u,f){super(null,o,a,l,c,h,i,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class pl extends be{constructor(t,e,n,i=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const xi=new se,ml=new se,Os=[],gl=new ni,xf=new se,qi=new yt,$i=new zi;class _l extends yt{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new pl(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,xf)}computeBoundingBox(){const t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new ni),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,xi),gl.copy(t.boundingBox).applyMatrix4(xi),this.boundingBox.union(gl)}computeBoundingSphere(){const t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new zi),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,xi),$i.copy(t.boundingSphere).applyMatrix4(xi),this.boundingSphere.union($i)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){const n=e.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,o=t*r+1;for(let a=0;a<n.length;a++)n[a]=i[o+a]}raycast(t,e){const n=this.matrixWorld,i=this.count;if(qi.geometry=this.geometry,qi.material=this.material,qi.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),$i.copy(this.boundingSphere),$i.applyMatrix4(n),t.ray.intersectsSphere($i)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,xi),ml.multiplyMatrices(n,xi),qi.matrixWorld=ml,qi.raycast(t,Os);for(let o=0,a=Os.length;o<a;o++){const l=Os[o];l.instanceId=r,l.object=this,e.push(l)}Os.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new pl(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){const n=e.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new vf(new Float32Array(i*this.count),i,this.count,fa,ln));const r=this.morphTexture.source.data.data;let o=0;for(let c=0;c<n.length;c++)o+=n[c];const a=this.geometry.morphTargetsRelative?1:1-o,l=i*t;r[l]=a,r.set(n,l+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}const $r=new N,Mf=new N,yf=new Ft;class He{constructor(t=new N(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){const i=$r.subVectors(n,e).cross(Mf.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){const n=t.delta($r),i=this.normal.dot(n);if(i===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const r=-(t.start.dot(this.normal)+this.constant)/i;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){const e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const n=e||yf.getNormalMatrix(t),i=this.coplanarPoint($r).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Hn=new zi,zs=new N;class Yc{constructor(t=new He,e=new He,n=new He,i=new He,r=new He,o=new He){this.planes=[t,e,n,i,r,o]}set(t,e,n,i,r,o){const a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(i),a[4].copy(r),a[5].copy(o),this}copy(t){const e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=xn){const n=this.planes,i=t.elements,r=i[0],o=i[1],a=i[2],l=i[3],c=i[4],h=i[5],u=i[6],f=i[7],d=i[8],g=i[9],_=i[10],m=i[11],p=i[12],b=i[13],S=i[14],y=i[15];if(n[0].setComponents(l-r,f-c,m-d,y-p).normalize(),n[1].setComponents(l+r,f+c,m+d,y+p).normalize(),n[2].setComponents(l+o,f+h,m+g,y+b).normalize(),n[3].setComponents(l-o,f-h,m-g,y-b).normalize(),n[4].setComponents(l-a,f-u,m-_,y-S).normalize(),e===xn)n[5].setComponents(l+a,f+u,m+_,y+S).normalize();else if(e===cr)n[5].setComponents(a,u,_,S).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Hn.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Hn.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Hn)}intersectsSprite(t){return Hn.center.set(0,0,0),Hn.radius=.7071067811865476,Hn.applyMatrix4(t.matrixWorld),this.intersectsSphere(Hn)}intersectsSphere(t){const e=this.planes,n=t.center,i=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(t){const e=this.planes;for(let n=0;n<6;n++){const i=e[n];if(zs.x=i.normal.x>0?t.max.x:t.min.x,zs.y=i.normal.y>0?t.max.y:t.min.y,zs.z=i.normal.z>0?t.max.z:t.min.z,i.distanceToPoint(zs)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}class qc extends gs{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new kt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const hr=new N,ur=new N,vl=new se,Zi=new _a,Bs=new zi,Zr=new N,xl=new N;class Sf extends ze{constructor(t=new De,e=new qc){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const e=t.attributes.position,n=[0];for(let i=1,r=e.count;i<r;i++)hr.fromBufferAttribute(e,i-1),ur.fromBufferAttribute(e,i),n[i]=n[i-1],n[i]+=hr.distanceTo(ur);t.setAttribute("lineDistance",new xe(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){const n=this.geometry,i=this.matrixWorld,r=t.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Bs.copy(n.boundingSphere),Bs.applyMatrix4(i),Bs.radius+=r,t.ray.intersectsSphere(Bs)===!1)return;vl.copy(i).invert(),Zi.copy(t.ray).applyMatrix4(vl);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,f=n.attributes.position;if(h!==null){const d=Math.max(0,o.start),g=Math.min(h.count,o.start+o.count);for(let _=d,m=g-1;_<m;_+=c){const p=h.getX(_),b=h.getX(_+1),S=ks(this,t,Zi,l,p,b);S&&e.push(S)}if(this.isLineLoop){const _=h.getX(g-1),m=h.getX(d),p=ks(this,t,Zi,l,_,m);p&&e.push(p)}}else{const d=Math.max(0,o.start),g=Math.min(f.count,o.start+o.count);for(let _=d,m=g-1;_<m;_+=c){const p=ks(this,t,Zi,l,_,_+1);p&&e.push(p)}if(this.isLineLoop){const _=ks(this,t,Zi,l,g-1,d);_&&e.push(_)}}}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function ks(s,t,e,n,i,r){const o=s.geometry.attributes.position;if(hr.fromBufferAttribute(o,i),ur.fromBufferAttribute(o,r),e.distanceSqToSegment(hr,ur,Zr,xl)>n)return;Zr.applyMatrix4(s.matrixWorld);const l=t.ray.origin.distanceTo(Zr);if(!(l<t.near||l>t.far))return{distance:l,point:xl.clone().applyMatrix4(s.matrixWorld),index:i,face:null,faceIndex:null,barycoord:null,object:s}}class Kn extends ze{constructor(){super(),this.isGroup=!0,this.type="Group"}}class Qn extends Te{constructor(t,e,n,i,r,o,a,l,c){super(t,e,n,i,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class $c extends Te{constructor(t,e,n,i,r,o,a,l,c,h=Ci){if(h!==Ci&&h!==Ui)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===Ci&&(n=Jn),n===void 0&&h===Ui&&(n=Di),super(null,i,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=a!==void 0?a:ae,this.minFilter=l!==void 0?l:ae,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}}class cn{constructor(){this.type="Curve",this.arcLengthDivisions=200}getPoint(){return console.warn("THREE.Curve: .getPoint() not implemented."),null}getPointAt(t,e){const n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){const e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){const e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){const t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const e=[];let n,i=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(i),e.push(r),i=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e){const n=this.getLengths();let i=0;const r=n.length;let o;e?o=e:o=t*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(i=Math.floor(a+(l-a)/2),c=n[i]-o,c<0)a=i+1;else if(c>0)l=i-1;else{l=i;break}if(i=l,n[i]===o)return i/(r-1);const h=n[i],f=n[i+1]-h,d=(o-h)/f;return(i+d)/(r-1)}getTangent(t,e){let i=t-1e-4,r=t+1e-4;i<0&&(i=0),r>1&&(r=1);const o=this.getPoint(i),a=this.getPoint(r),l=e||(o.isVector2?new xt:new N);return l.copy(a).sub(o).normalize(),l}getTangentAt(t,e){const n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e){const n=new N,i=[],r=[],o=[],a=new N,l=new se;for(let d=0;d<=t;d++){const g=d/t;i[d]=this.getTangentAt(g,new N)}r[0]=new N,o[0]=new N;let c=Number.MAX_VALUE;const h=Math.abs(i[0].x),u=Math.abs(i[0].y),f=Math.abs(i[0].z);h<=c&&(c=h,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),f<=c&&n.set(0,0,1),a.crossVectors(i[0],n).normalize(),r[0].crossVectors(i[0],a),o[0].crossVectors(i[0],r[0]);for(let d=1;d<=t;d++){if(r[d]=r[d-1].clone(),o[d]=o[d-1].clone(),a.crossVectors(i[d-1],i[d]),a.length()>Number.EPSILON){a.normalize();const g=Math.acos(Bt(i[d-1].dot(i[d]),-1,1));r[d].applyMatrix4(l.makeRotationAxis(a,g))}o[d].crossVectors(i[d],r[d])}if(e===!0){let d=Math.acos(Bt(r[0].dot(r[t]),-1,1));d/=t,i[0].dot(a.crossVectors(r[0],r[t]))>0&&(d=-d);for(let g=1;g<=t;g++)r[g].applyMatrix4(l.makeRotationAxis(i[g],d*g)),o[g].crossVectors(i[g],r[g])}return{tangents:i,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){const t={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}}class Ma extends cn{constructor(t=0,e=0,n=1,i=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=i,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(t,e=new xt){const n=e,i=Math.PI*2;let r=this.aEndAngle-this.aStartAngle;const o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=i;for(;r>i;)r-=i;r<Number.EPSILON&&(o?r=0:r=i),this.aClockwise===!0&&!o&&(r===i?r=-i:r=r-i);const a=this.aStartAngle+t*r;let l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){const h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),f=l-this.aX,d=c-this.aY;l=f*h-d*u+this.aX,c=f*u+d*h+this.aY}return n.set(l,c)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){const t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}}class Ef extends Ma{constructor(t,e,n,i,r,o){super(t,e,n,n,i,r,o),this.isArcCurve=!0,this.type="ArcCurve"}}function ya(){let s=0,t=0,e=0,n=0;function i(r,o,a,l){s=r,t=a,e=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){i(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,u){let f=(o-r)/c-(a-r)/(c+h)+(a-o)/h,d=(a-o)/h-(l-o)/(h+u)+(l-a)/u;f*=h,d*=h,i(o,a,f,d)},calc:function(r){const o=r*r,a=o*r;return s+t*r+e*o+n*a}}}const Gs=new N,Kr=new ya,Jr=new ya,jr=new ya;class bf extends cn{constructor(t=[],e=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=i}getPoint(t,e=new N){const n=e,i=this.points,r=i.length,o=(r-(this.closed?0:1))*t;let a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=i[(a-1)%r]:(Gs.subVectors(i[0],i[1]).add(i[0]),c=Gs);const u=i[a%r],f=i[(a+1)%r];if(this.closed||a+2<r?h=i[(a+2)%r]:(Gs.subVectors(i[r-1],i[r-2]).add(i[r-1]),h=Gs),this.curveType==="centripetal"||this.curveType==="chordal"){const d=this.curveType==="chordal"?.5:.25;let g=Math.pow(c.distanceToSquared(u),d),_=Math.pow(u.distanceToSquared(f),d),m=Math.pow(f.distanceToSquared(h),d);_<1e-4&&(_=1),g<1e-4&&(g=_),m<1e-4&&(m=_),Kr.initNonuniformCatmullRom(c.x,u.x,f.x,h.x,g,_,m),Jr.initNonuniformCatmullRom(c.y,u.y,f.y,h.y,g,_,m),jr.initNonuniformCatmullRom(c.z,u.z,f.z,h.z,g,_,m)}else this.curveType==="catmullrom"&&(Kr.initCatmullRom(c.x,u.x,f.x,h.x,this.tension),Jr.initCatmullRom(c.y,u.y,f.y,h.y,this.tension),jr.initCatmullRom(c.z,u.z,f.z,h.z,this.tension));return n.set(Kr.calc(l),Jr.calc(l),jr.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(i.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){const t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){const i=this.points[e];t.points.push(i.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(new N().fromArray(i))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}}function Ml(s,t,e,n,i){const r=(n-t)*.5,o=(i-e)*.5,a=s*s,l=s*a;return(2*e-2*n+r+o)*l+(-3*e+3*n-2*r-o)*a+r*s+e}function Tf(s,t){const e=1-s;return e*e*t}function wf(s,t){return 2*(1-s)*s*t}function Af(s,t){return s*s*t}function is(s,t,e,n){return Tf(s,t)+wf(s,e)+Af(s,n)}function Cf(s,t){const e=1-s;return e*e*e*t}function Rf(s,t){const e=1-s;return 3*e*e*s*t}function Pf(s,t){return 3*(1-s)*s*s*t}function Lf(s,t){return s*s*s*t}function ss(s,t,e,n,i){return Cf(s,t)+Rf(s,e)+Pf(s,n)+Lf(s,i)}class Zc extends cn{constructor(t=new xt,e=new xt,n=new xt,i=new xt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=i}getPoint(t,e=new xt){const n=e,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ss(t,i.x,r.x,o.x,a.x),ss(t,i.y,r.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}}class If extends cn{constructor(t=new N,e=new N,n=new N,i=new N){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=i}getPoint(t,e=new N){const n=e,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ss(t,i.x,r.x,o.x,a.x),ss(t,i.y,r.y,o.y,a.y),ss(t,i.z,r.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}}class Kc extends cn{constructor(t=new xt,e=new xt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new xt){const n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new xt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Df extends cn{constructor(t=new N,e=new N){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new N){const n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new N){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Jc extends cn{constructor(t=new xt,e=new xt,n=new xt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new xt){const n=e,i=this.v0,r=this.v1,o=this.v2;return n.set(is(t,i.x,r.x,o.x),is(t,i.y,r.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Uf extends cn{constructor(t=new N,e=new N,n=new N){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new N){const n=e,i=this.v0,r=this.v1,o=this.v2;return n.set(is(t,i.x,r.x,o.x),is(t,i.y,r.y,o.y),is(t,i.z,r.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class jc extends cn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new xt){const n=e,i=this.points,r=(i.length-1)*t,o=Math.floor(r),a=r-o,l=i[o===0?o:o-1],c=i[o],h=i[o>i.length-2?i.length-1:o+1],u=i[o>i.length-3?i.length-1:o+2];return n.set(Ml(a,l.x,c.x,h.x,u.x),Ml(a,l.y,c.y,h.y,u.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(i.clone())}return this}toJSON(){const t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){const i=this.points[e];t.points.push(i.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const i=t.points[e];this.points.push(new xt().fromArray(i))}return this}}var yl=Object.freeze({__proto__:null,ArcCurve:Ef,CatmullRomCurve3:bf,CubicBezierCurve:Zc,CubicBezierCurve3:If,EllipseCurve:Ma,LineCurve:Kc,LineCurve3:Df,QuadraticBezierCurve:Jc,QuadraticBezierCurve3:Uf,SplineCurve:jc});class Nf extends cn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(t){this.curves.push(t)}closePath(){const t=this.curves[0].getPoint(0),e=this.curves[this.curves.length-1].getPoint(1);if(!t.equals(e)){const n=t.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new yl[n](e,t))}return this}getPoint(t,e){const n=t*this.getLength(),i=this.getCurveLengths();let r=0;for(;r<i.length;){if(i[r]>=n){const o=i[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,e)}r++}return null}getLength(){const t=this.getCurveLengths();return t[t.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;const t=[];let e=0;for(let n=0,i=this.curves.length;n<i;n++)e+=this.curves[n].getLength(),t.push(e);return this.cacheLengths=t,t}getSpacedPoints(t=40){const e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return this.autoClose&&e.push(e[0]),e}getPoints(t=12){const e=[];let n;for(let i=0,r=this.curves;i<r.length;i++){const o=r[i],a=o.isEllipseCurve?t*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?t*o.points.length:t,l=o.getPoints(a);for(let c=0;c<l.length;c++){const h=l[c];n&&n.equals(h)||(e.push(h),n=h)}}return this.autoClose&&e.length>1&&!e[e.length-1].equals(e[0])&&e.push(e[0]),e}copy(t){super.copy(t),this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){const i=t.curves[e];this.curves.push(i.clone())}return this.autoClose=t.autoClose,this}toJSON(){const t=super.toJSON();t.autoClose=this.autoClose,t.curves=[];for(let e=0,n=this.curves.length;e<n;e++){const i=this.curves[e];t.curves.push(i.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.autoClose=t.autoClose,this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){const i=t.curves[e];this.curves.push(new yl[i.type]().fromJSON(i))}return this}}class ta extends Nf{constructor(t){super(),this.type="Path",this.currentPoint=new xt,t&&this.setFromPoints(t)}setFromPoints(t){this.moveTo(t[0].x,t[0].y);for(let e=1,n=t.length;e<n;e++)this.lineTo(t[e].x,t[e].y);return this}moveTo(t,e){return this.currentPoint.set(t,e),this}lineTo(t,e){const n=new Kc(this.currentPoint.clone(),new xt(t,e));return this.curves.push(n),this.currentPoint.set(t,e),this}quadraticCurveTo(t,e,n,i){const r=new Jc(this.currentPoint.clone(),new xt(t,e),new xt(n,i));return this.curves.push(r),this.currentPoint.set(n,i),this}bezierCurveTo(t,e,n,i,r,o){const a=new Zc(this.currentPoint.clone(),new xt(t,e),new xt(n,i),new xt(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(t){const e=[this.currentPoint.clone()].concat(t),n=new jc(e);return this.curves.push(n),this.currentPoint.copy(t[t.length-1]),this}arc(t,e,n,i,r,o){const a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(t+a,e+l,n,i,r,o),this}absarc(t,e,n,i,r,o){return this.absellipse(t,e,n,n,i,r,o),this}ellipse(t,e,n,i,r,o,a,l){const c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(t+c,e+h,n,i,r,o,a,l),this}absellipse(t,e,n,i,r,o,a,l){const c=new Ma(t,e,n,i,r,o,a,l);if(this.curves.length>0){const u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);const h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(t){return super.copy(t),this.currentPoint.copy(t.currentPoint),this}toJSON(){const t=super.toJSON();return t.currentPoint=this.currentPoint.toArray(),t}fromJSON(t){return super.fromJSON(t),this.currentPoint.fromArray(t.currentPoint),this}}class rs extends De{constructor(t=1,e=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:i},e=Math.max(3,e);const r=[],o=[],a=[],l=[],c=new N,h=new xt;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,f=3;u<=e;u++,f+=3){const d=n+u/e*i;c.x=t*Math.cos(d),c.y=t*Math.sin(d),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[f]/t+1)/2,h.y=(o[f+1]/t+1)/2,l.push(h.x,h.y)}for(let u=1;u<=e;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new xe(o,3)),this.setAttribute("normal",new xe(a,3)),this.setAttribute("uv",new xe(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new rs(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class Sa extends ta{constructor(t){super(t),this.uuid=ei(),this.type="Shape",this.holes=[]}getPointsHoles(t){const e=[];for(let n=0,i=this.holes.length;n<i;n++)e[n]=this.holes[n].getPoints(t);return e}extractPoints(t){return{shape:this.getPoints(t),holes:this.getPointsHoles(t)}}copy(t){super.copy(t),this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){const i=t.holes[e];this.holes.push(i.clone())}return this}toJSON(){const t=super.toJSON();t.uuid=this.uuid,t.holes=[];for(let e=0,n=this.holes.length;e<n;e++){const i=this.holes[e];t.holes.push(i.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.uuid=t.uuid,this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){const i=t.holes[e];this.holes.push(new ta().fromJSON(i))}return this}}const Ff={triangulate:function(s,t,e=2){const n=t&&t.length,i=n?t[0]*e:s.length;let r=Qc(s,0,i,e,!0);const o=[];if(!r||r.next===r.prev)return o;let a,l,c,h,u,f,d;if(n&&(r=Gf(s,t,r,e)),s.length>80*e){a=c=s[0],l=h=s[1];for(let g=e;g<i;g+=e)u=s[g],f=s[g+1],u<a&&(a=u),f<l&&(l=f),u>c&&(c=u),f>h&&(h=f);d=Math.max(c-a,h-l),d=d!==0?32767/d:0}return us(r,o,e,a,l,d,0),o}};function Qc(s,t,e,n,i){let r,o;if(i===jf(s,t,e,n)>0)for(r=t;r<e;r+=n)o=Sl(r,s[r],s[r+1],o);else for(r=e-n;r>=t;r-=n)o=Sl(r,s[r],s[r+1],o);return o&&pr(o,o.next)&&(ds(o),o=o.next),o}function ti(s,t){if(!s)return s;t||(t=s);let e=s,n;do if(n=!1,!e.steiner&&(pr(e,e.next)||ue(e.prev,e,e.next)===0)){if(ds(e),e=t=e.prev,e===e.next)break;n=!0}else e=e.next;while(n||e!==t);return t}function us(s,t,e,n,i,r,o){if(!s)return;!o&&r&&Yf(s,n,i,r);let a=s,l,c;for(;s.prev!==s.next;){if(l=s.prev,c=s.next,r?zf(s,n,i,r):Of(s)){t.push(l.i/e|0),t.push(s.i/e|0),t.push(c.i/e|0),ds(s),s=c.next,a=c.next;continue}if(s=c,s===a){o?o===1?(s=Bf(ti(s),t,e),us(s,t,e,n,i,r,2)):o===2&&kf(s,t,e,n,i,r):us(ti(s),t,e,n,i,r,1);break}}}function Of(s){const t=s.prev,e=s,n=s.next;if(ue(t,e,n)>=0)return!1;const i=t.x,r=e.x,o=n.x,a=t.y,l=e.y,c=n.y,h=i<r?i<o?i:o:r<o?r:o,u=a<l?a<c?a:c:l<c?l:c,f=i>r?i>o?i:o:r>o?r:o,d=a>l?a>c?a:c:l>c?l:c;let g=n.next;for(;g!==t;){if(g.x>=h&&g.x<=f&&g.y>=u&&g.y<=d&&bi(i,a,r,l,o,c,g.x,g.y)&&ue(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function zf(s,t,e,n){const i=s.prev,r=s,o=s.next;if(ue(i,r,o)>=0)return!1;const a=i.x,l=r.x,c=o.x,h=i.y,u=r.y,f=o.y,d=a<l?a<c?a:c:l<c?l:c,g=h<u?h<f?h:f:u<f?u:f,_=a>l?a>c?a:c:l>c?l:c,m=h>u?h>f?h:f:u>f?u:f,p=ea(d,g,t,e,n),b=ea(_,m,t,e,n);let S=s.prevZ,y=s.nextZ;for(;S&&S.z>=p&&y&&y.z<=b;){if(S.x>=d&&S.x<=_&&S.y>=g&&S.y<=m&&S!==i&&S!==o&&bi(a,h,l,u,c,f,S.x,S.y)&&ue(S.prev,S,S.next)>=0||(S=S.prevZ,y.x>=d&&y.x<=_&&y.y>=g&&y.y<=m&&y!==i&&y!==o&&bi(a,h,l,u,c,f,y.x,y.y)&&ue(y.prev,y,y.next)>=0))return!1;y=y.nextZ}for(;S&&S.z>=p;){if(S.x>=d&&S.x<=_&&S.y>=g&&S.y<=m&&S!==i&&S!==o&&bi(a,h,l,u,c,f,S.x,S.y)&&ue(S.prev,S,S.next)>=0)return!1;S=S.prevZ}for(;y&&y.z<=b;){if(y.x>=d&&y.x<=_&&y.y>=g&&y.y<=m&&y!==i&&y!==o&&bi(a,h,l,u,c,f,y.x,y.y)&&ue(y.prev,y,y.next)>=0)return!1;y=y.nextZ}return!0}function Bf(s,t,e){let n=s;do{const i=n.prev,r=n.next.next;!pr(i,r)&&th(i,n,n.next,r)&&fs(i,r)&&fs(r,i)&&(t.push(i.i/e|0),t.push(n.i/e|0),t.push(r.i/e|0),ds(n),ds(n.next),n=s=r),n=n.next}while(n!==s);return ti(n)}function kf(s,t,e,n,i,r){let o=s;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&Zf(o,a)){let l=eh(o,a);o=ti(o,o.next),l=ti(l,l.next),us(o,t,e,n,i,r,0),us(l,t,e,n,i,r,0);return}a=a.next}o=o.next}while(o!==s)}function Gf(s,t,e,n){const i=[];let r,o,a,l,c;for(r=0,o=t.length;r<o;r++)a=t[r]*n,l=r<o-1?t[r+1]*n:s.length,c=Qc(s,a,l,n,!1),c===c.next&&(c.steiner=!0),i.push($f(c));for(i.sort(Hf),r=0;r<i.length;r++)e=Vf(i[r],e);return e}function Hf(s,t){return s.x-t.x}function Vf(s,t){const e=Wf(s,t);if(!e)return t;const n=eh(e,s);return ti(n,n.next),ti(e,e.next)}function Wf(s,t){let e=t,n=-1/0,i;const r=s.x,o=s.y;do{if(o<=e.y&&o>=e.next.y&&e.next.y!==e.y){const f=e.x+(o-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(f<=r&&f>n&&(n=f,i=e.x<e.next.x?e:e.next,f===r))return i}e=e.next}while(e!==t);if(!i)return null;const a=i,l=i.x,c=i.y;let h=1/0,u;e=i;do r>=e.x&&e.x>=l&&r!==e.x&&bi(o<c?r:n,o,l,c,o<c?n:r,o,e.x,e.y)&&(u=Math.abs(o-e.y)/(r-e.x),fs(e,s)&&(u<h||u===h&&(e.x>i.x||e.x===i.x&&Xf(i,e)))&&(i=e,h=u)),e=e.next;while(e!==a);return i}function Xf(s,t){return ue(s.prev,s,t.prev)<0&&ue(t.next,s,s.next)<0}function Yf(s,t,e,n){let i=s;do i.z===0&&(i.z=ea(i.x,i.y,t,e,n)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==s);i.prevZ.nextZ=null,i.prevZ=null,qf(i)}function qf(s){let t,e,n,i,r,o,a,l,c=1;do{for(e=s,s=null,r=null,o=0;e;){for(o++,n=e,a=0,t=0;t<c&&(a++,n=n.nextZ,!!n);t++);for(l=c;a>0||l>0&&n;)a!==0&&(l===0||!n||e.z<=n.z)?(i=e,e=e.nextZ,a--):(i=n,n=n.nextZ,l--),r?r.nextZ=i:s=i,i.prevZ=r,r=i;e=n}r.nextZ=null,c*=2}while(o>1);return s}function ea(s,t,e,n,i){return s=(s-e)*i|0,t=(t-n)*i|0,s=(s|s<<8)&16711935,s=(s|s<<4)&252645135,s=(s|s<<2)&858993459,s=(s|s<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,s|t<<1}function $f(s){let t=s,e=s;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==s);return e}function bi(s,t,e,n,i,r,o,a){return(i-o)*(t-a)>=(s-o)*(r-a)&&(s-o)*(n-a)>=(e-o)*(t-a)&&(e-o)*(r-a)>=(i-o)*(n-a)}function Zf(s,t){return s.next.i!==t.i&&s.prev.i!==t.i&&!Kf(s,t)&&(fs(s,t)&&fs(t,s)&&Jf(s,t)&&(ue(s.prev,s,t.prev)||ue(s,t.prev,t))||pr(s,t)&&ue(s.prev,s,s.next)>0&&ue(t.prev,t,t.next)>0)}function ue(s,t,e){return(t.y-s.y)*(e.x-t.x)-(t.x-s.x)*(e.y-t.y)}function pr(s,t){return s.x===t.x&&s.y===t.y}function th(s,t,e,n){const i=Vs(ue(s,t,e)),r=Vs(ue(s,t,n)),o=Vs(ue(e,n,s)),a=Vs(ue(e,n,t));return!!(i!==r&&o!==a||i===0&&Hs(s,e,t)||r===0&&Hs(s,n,t)||o===0&&Hs(e,s,n)||a===0&&Hs(e,t,n))}function Hs(s,t,e){return t.x<=Math.max(s.x,e.x)&&t.x>=Math.min(s.x,e.x)&&t.y<=Math.max(s.y,e.y)&&t.y>=Math.min(s.y,e.y)}function Vs(s){return s>0?1:s<0?-1:0}function Kf(s,t){let e=s;do{if(e.i!==s.i&&e.next.i!==s.i&&e.i!==t.i&&e.next.i!==t.i&&th(e,e.next,s,t))return!0;e=e.next}while(e!==s);return!1}function fs(s,t){return ue(s.prev,s,s.next)<0?ue(s,t,s.next)>=0&&ue(s,s.prev,t)>=0:ue(s,t,s.prev)<0||ue(s,s.next,t)<0}function Jf(s,t){let e=s,n=!1;const i=(s.x+t.x)/2,r=(s.y+t.y)/2;do e.y>r!=e.next.y>r&&e.next.y!==e.y&&i<(e.next.x-e.x)*(r-e.y)/(e.next.y-e.y)+e.x&&(n=!n),e=e.next;while(e!==s);return n}function eh(s,t){const e=new na(s.i,s.x,s.y),n=new na(t.i,t.x,t.y),i=s.next,r=t.prev;return s.next=t,t.prev=s,e.next=i,i.prev=e,n.next=e,e.prev=n,r.next=n,n.prev=r,n}function Sl(s,t,e,n){const i=new na(s,t,e);return n?(i.next=n.next,i.prev=n,n.next.prev=i,n.next=i):(i.prev=i,i.next=i),i}function ds(s){s.next.prev=s.prev,s.prev.next=s.next,s.prevZ&&(s.prevZ.nextZ=s.nextZ),s.nextZ&&(s.nextZ.prevZ=s.prevZ)}function na(s,t,e){this.i=s,this.x=t,this.y=e,this.prev=null,this.next=null,this.z=0,this.prevZ=null,this.nextZ=null,this.steiner=!1}function jf(s,t,e,n){let i=0;for(let r=t,o=e-n;r<e;r+=n)i+=(s[o]-s[r])*(s[r+1]+s[o+1]),o=r;return i}class os{static area(t){const e=t.length;let n=0;for(let i=e-1,r=0;r<e;i=r++)n+=t[i].x*t[r].y-t[r].x*t[i].y;return n*.5}static isClockWise(t){return os.area(t)<0}static triangulateShape(t,e){const n=[],i=[],r=[];El(t),bl(n,t);let o=t.length;e.forEach(El);for(let l=0;l<e.length;l++)i.push(o),o+=e[l].length,bl(n,e[l]);const a=Ff.triangulate(n,i);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}}function El(s){const t=s.length;t>2&&s[t-1].equals(s[0])&&s.pop()}function bl(s,t){for(let e=0;e<t.length;e++)s.push(t[e].x),s.push(t[e].y)}class Ie extends De{constructor(t=1,e=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:i};const r=t/2,o=e/2,a=Math.floor(n),l=Math.floor(i),c=a+1,h=l+1,u=t/a,f=e/l,d=[],g=[],_=[],m=[];for(let p=0;p<h;p++){const b=p*f-o;for(let S=0;S<c;S++){const y=S*u-r;g.push(y,-b,0),_.push(0,0,1),m.push(S/a),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let b=0;b<a;b++){const S=b+c*p,y=b+c*(p+1),R=b+1+c*(p+1),w=b+1+c*p;d.push(S,y,w),d.push(y,R,w)}this.setIndex(d),this.setAttribute("position",new xe(g,3)),this.setAttribute("normal",new xe(_,3)),this.setAttribute("uv",new xe(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ie(t.width,t.height,t.widthSegments,t.heightSegments)}}class Ea extends De{constructor(t=.5,e=1,n=32,i=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:i,thetaStart:r,thetaLength:o},n=Math.max(3,n),i=Math.max(1,i);const a=[],l=[],c=[],h=[];let u=t;const f=(e-t)/i,d=new N,g=new xt;for(let _=0;_<=i;_++){for(let m=0;m<=n;m++){const p=r+m/n*o;d.x=u*Math.cos(p),d.y=u*Math.sin(p),l.push(d.x,d.y,d.z),c.push(0,0,1),g.x=(d.x/e+1)/2,g.y=(d.y/e+1)/2,h.push(g.x,g.y)}u+=f}for(let _=0;_<i;_++){const m=_*(n+1);for(let p=0;p<n;p++){const b=p+m,S=b,y=b+n+1,R=b+n+2,w=b+1;a.push(S,y,w),a.push(y,R,w)}}this.setIndex(a),this.setAttribute("position",new xe(l,3)),this.setAttribute("normal",new xe(c,3)),this.setAttribute("uv",new xe(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ea(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class mr extends De{constructor(t=new Sa([new xt(0,.5),new xt(-.5,-.5),new xt(.5,-.5)]),e=12){super(),this.type="ShapeGeometry",this.parameters={shapes:t,curveSegments:e};const n=[],i=[],r=[],o=[];let a=0,l=0;if(Array.isArray(t)===!1)c(t);else for(let h=0;h<t.length;h++)c(t[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new xe(i,3)),this.setAttribute("normal",new xe(r,3)),this.setAttribute("uv",new xe(o,2));function c(h){const u=i.length/3,f=h.extractPoints(e);let d=f.shape;const g=f.holes;os.isClockWise(d)===!1&&(d=d.reverse());for(let m=0,p=g.length;m<p;m++){const b=g[m];os.isClockWise(b)===!0&&(g[m]=b.reverse())}const _=os.triangulateShape(d,g);for(let m=0,p=g.length;m<p;m++){const b=g[m];d=d.concat(b)}for(let m=0,p=d.length;m<p;m++){const b=d[m];i.push(b.x,b.y,0),r.push(0,0,1),o.push(b.x,b.y)}for(let m=0,p=_.length;m<p;m++){const b=_[m],S=b[0]+u,y=b[1]+u,R=b[2]+u;n.push(S,y,R),l+=3}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){const t=super.toJSON(),e=this.parameters.shapes;return Qf(e,t)}static fromJSON(t,e){const n=[];for(let i=0,r=t.shapes.length;i<r;i++){const o=e[t.shapes[i]];n.push(o)}return new mr(n,t.curveSegments)}}function Qf(s,t){if(t.shapes=[],Array.isArray(s))for(let e=0,n=s.length;e<n;e++){const i=s[e];t.shapes.push(i.uuid)}else t.shapes.push(s.uuid);return t}class td extends gs{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=gu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class ed extends gs{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const Tl={enabled:!1,files:{},add:function(s,t){this.enabled!==!1&&(this.files[s]=t)},get:function(s){if(this.enabled!==!1)return this.files[s]},remove:function(s){delete this.files[s]},clear:function(){this.files={}}};class nd{constructor(t,e,n){const i=this;let r=!1,o=0,a=0,l;const c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.itemStart=function(h){a++,r===!1&&i.onStart!==void 0&&i.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,i.onProgress!==void 0&&i.onProgress(h,o,a),o===a&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){const u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=c.length;u<f;u+=2){const d=c[u],g=c[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return g}return null}}}const id=new nd;class ba{constructor(t){this.manager=t!==void 0?t:id,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){const n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}}ba.DEFAULT_MATERIAL_NAME="__DEFAULT";class sd extends ba{constructor(t){super(t)}load(t,e,n,i){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const r=this,o=Tl.get(t);if(o!==void 0)return r.manager.itemStart(t),setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0),o;const a=hs("img");function l(){h(),Tl.add(t,this),e&&e(this),r.manager.itemEnd(t)}function c(u){h(),i&&i(u),r.manager.itemError(t),r.manager.itemEnd(t)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),r.manager.itemStart(t),a.src=t,a}}class nh extends ba{constructor(t){super(t)}load(t,e,n,i){const r=new Te,o=new sd(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){r.image=a,r.needsUpdate=!0,e!==void 0&&e(r)},n,i),r}}class rd extends Wc{constructor(t=-1,e=1,n=1,i=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=i,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,i,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let r=n-t,o=n+t,a=i+e,l=i-e;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}class od extends $e{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}const wl=new se;class ad{constructor(t,e,n=0,i=1/0){this.ray=new _a(t,e),this.near=n,this.far=i,this.camera=null,this.layers=new va,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(e.near+e.far)/(e.near-e.far)).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):console.error("THREE.Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return wl.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(wl),this}intersectObject(t,e=!0,n=[]){return ia(t,this,n,e),n.sort(Al),n}intersectObjects(t,e=!0,n=[]){for(let i=0,r=t.length;i<r;i++)ia(t[i],this,n,e);return n.sort(Al),n}}function Al(s,t){return s.distance-t.distance}function ia(s,t,e,n){let i=!0;if(s.layers.test(t.layers)&&s.raycast(t,e)===!1&&(i=!1),i===!0&&n===!0){const r=s.children;for(let o=0,a=r.length;o<a;o++)ia(r[o],t,e,!0)}}function Cl(s,t,e,n){const i=ld(n);switch(e){case Pc:return s*t;case Ic:return s*t;case Dc:return s*t*2;case fa:return s*t/i.components*i.byteLength;case da:return s*t/i.components*i.byteLength;case Uc:return s*t*2/i.components*i.byteLength;case pa:return s*t*2/i.components*i.byteLength;case Lc:return s*t*3/i.components*i.byteLength;case sn:return s*t*4/i.components*i.byteLength;case ma:return s*t*4/i.components*i.byteLength;case Qs:case tr:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case er:case nr:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Ro:case Lo:return Math.max(s,16)*Math.max(t,8)/4;case Co:case Po:return Math.max(s,8)*Math.max(t,8)/2;case Io:case Do:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case Uo:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case No:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Fo:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case Oo:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case zo:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case Bo:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case ko:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case Go:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case Ho:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case Vo:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case Wo:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case Xo:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case Yo:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case qo:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case $o:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case ir:case Zo:case Ko:return Math.ceil(s/4)*Math.ceil(t/4)*16;case Nc:case Jo:return Math.ceil(s/4)*Math.ceil(t/4)*8;case jo:case Qo:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function ld(s){switch(s){case Sn:case Ac:return{byteLength:1,components:1};case ls:case Cc:case ps:return{byteLength:2,components:1};case ha:case ua:return{byteLength:2,components:4};case Jn:case ca:case ln:return{byteLength:4,components:1};case Rc:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:la}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=la);/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function ih(){let s=null,t=!1,e=null,n=null;function i(r,o){e(r,o),n=s.requestAnimationFrame(i)}return{start:function(){t!==!0&&e!==null&&(n=s.requestAnimationFrame(i),t=!0)},stop:function(){s.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function cd(s){const t=new WeakMap;function e(a,l){const c=a.array,h=a.usage,u=c.byteLength,f=s.createBuffer();s.bindBuffer(l,f),s.bufferData(l,c,h),a.onUploadCallback();let d;if(c instanceof Float32Array)d=s.FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?d=s.HALF_FLOAT:d=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)d=s.SHORT;else if(c instanceof Uint32Array)d=s.UNSIGNED_INT;else if(c instanceof Int32Array)d=s.INT;else if(c instanceof Int8Array)d=s.BYTE;else if(c instanceof Uint8Array)d=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)d=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:f,type:d,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){const h=l.array,u=l.updateRanges;if(s.bindBuffer(c,a),u.length===0)s.bufferSubData(c,0,h);else{u.sort((d,g)=>d.start-g.start);let f=0;for(let d=1;d<u.length;d++){const g=u[f],_=u[d];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++f,u[f]=_)}u.length=f+1;for(let d=0,g=u.length;d<g;d++){const _=u[d];s.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const l=t.get(a);l&&(s.deleteBuffer(l.buffer),t.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const c=t.get(a);if(c===void 0)t.set(a,e(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:i,remove:r,update:o}}var hd=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ud=`#ifdef USE_ALPHAHASH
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
#endif`,fd=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,dd=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,pd=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,md=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,gd=`#ifdef USE_AOMAP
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
#endif`,_d=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,vd=`#ifdef USE_BATCHING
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
#endif`,xd=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Md=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,yd=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Sd=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Ed=`#ifdef USE_IRIDESCENCE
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
#endif`,bd=`#ifdef USE_BUMPMAP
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
#endif`,Td=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,wd=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Ad=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Cd=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Rd=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Pd=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Ld=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Id=`#if defined( USE_COLOR_ALPHA )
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
#endif`,Dd=`#define PI 3.141592653589793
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
} // validated`,Ud=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,Nd=`vec3 transformedNormal = objectNormal;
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
#endif`,Fd=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Od=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,zd=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Bd=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,kd="gl_FragColor = linearToOutputTexel( gl_FragColor );",Gd=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Hd=`#ifdef USE_ENVMAP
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
#endif`,Vd=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Wd=`#ifdef USE_ENVMAP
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
#endif`,Xd=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Yd=`#ifdef USE_ENVMAP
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
#endif`,qd=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,$d=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Zd=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Kd=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Jd=`#ifdef USE_GRADIENTMAP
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
}`,jd=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Qd=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,tp=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,ep=`uniform bool receiveShadow;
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
#endif`,np=`#ifdef USE_ENVMAP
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
#endif`,ip=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,sp=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,rp=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,op=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,ap=`PhysicalMaterial material;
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
#endif`,lp=`struct PhysicalMaterial {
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
}`,cp=`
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
#endif`,hp=`#if defined( RE_IndirectDiffuse )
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
#endif`,up=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,fp=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,dp=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,pp=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,mp=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,gp=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,_p=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,vp=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,xp=`#if defined( USE_POINTS_UV )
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
#endif`,Mp=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,yp=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Sp=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Ep=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,bp=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Tp=`#ifdef USE_MORPHTARGETS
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
#endif`,wp=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ap=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Cp=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Rp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Pp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Lp=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Ip=`#ifdef USE_NORMALMAP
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
#endif`,Dp=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Up=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Np=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Fp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Op=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,zp=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Bp=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,kp=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Gp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Hp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Vp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Wp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Xp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Yp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,qp=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,$p=`float getShadowMask() {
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
}`,Zp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Kp=`#ifdef USE_SKINNING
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
#endif`,Jp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,jp=`#ifdef USE_SKINNING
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
#endif`,Qp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,tm=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,em=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,nm=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,im=`#ifdef USE_TRANSMISSION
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
#endif`,sm=`#ifdef USE_TRANSMISSION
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
#endif`,rm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,om=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,am=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,lm=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const cm=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,hm=`uniform sampler2D t2D;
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
}`,um=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,fm=`#ifdef ENVMAP_TYPE_CUBE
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
}`,dm=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,pm=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,mm=`#include <common>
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
}`,gm=`#if DEPTH_PACKING == 3200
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
}`,_m=`#define DISTANCE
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
}`,vm=`#define DISTANCE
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
}`,xm=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Mm=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ym=`uniform float scale;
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
}`,Sm=`uniform vec3 diffuse;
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
}`,Em=`#include <common>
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
}`,bm=`uniform vec3 diffuse;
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
}`,Tm=`#define LAMBERT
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
}`,wm=`#define LAMBERT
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
}`,Am=`#define MATCAP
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
}`,Cm=`#define MATCAP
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
}`,Rm=`#define NORMAL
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
}`,Pm=`#define NORMAL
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
}`,Lm=`#define PHONG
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
}`,Im=`#define PHONG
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
}`,Dm=`#define STANDARD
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
}`,Um=`#define STANDARD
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
}`,Nm=`#define TOON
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
}`,Fm=`#define TOON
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
}`,Om=`uniform float size;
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
}`,zm=`uniform vec3 diffuse;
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
}`,Bm=`#include <common>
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
}`,km=`uniform vec3 color;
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
}`,Gm=`uniform float rotation;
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
}`,Hm=`uniform vec3 diffuse;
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
}`,zt={alphahash_fragment:hd,alphahash_pars_fragment:ud,alphamap_fragment:fd,alphamap_pars_fragment:dd,alphatest_fragment:pd,alphatest_pars_fragment:md,aomap_fragment:gd,aomap_pars_fragment:_d,batching_pars_vertex:vd,batching_vertex:xd,begin_vertex:Md,beginnormal_vertex:yd,bsdfs:Sd,iridescence_fragment:Ed,bumpmap_pars_fragment:bd,clipping_planes_fragment:Td,clipping_planes_pars_fragment:wd,clipping_planes_pars_vertex:Ad,clipping_planes_vertex:Cd,color_fragment:Rd,color_pars_fragment:Pd,color_pars_vertex:Ld,color_vertex:Id,common:Dd,cube_uv_reflection_fragment:Ud,defaultnormal_vertex:Nd,displacementmap_pars_vertex:Fd,displacementmap_vertex:Od,emissivemap_fragment:zd,emissivemap_pars_fragment:Bd,colorspace_fragment:kd,colorspace_pars_fragment:Gd,envmap_fragment:Hd,envmap_common_pars_fragment:Vd,envmap_pars_fragment:Wd,envmap_pars_vertex:Xd,envmap_physical_pars_fragment:np,envmap_vertex:Yd,fog_vertex:qd,fog_pars_vertex:$d,fog_fragment:Zd,fog_pars_fragment:Kd,gradientmap_pars_fragment:Jd,lightmap_pars_fragment:jd,lights_lambert_fragment:Qd,lights_lambert_pars_fragment:tp,lights_pars_begin:ep,lights_toon_fragment:ip,lights_toon_pars_fragment:sp,lights_phong_fragment:rp,lights_phong_pars_fragment:op,lights_physical_fragment:ap,lights_physical_pars_fragment:lp,lights_fragment_begin:cp,lights_fragment_maps:hp,lights_fragment_end:up,logdepthbuf_fragment:fp,logdepthbuf_pars_fragment:dp,logdepthbuf_pars_vertex:pp,logdepthbuf_vertex:mp,map_fragment:gp,map_pars_fragment:_p,map_particle_fragment:vp,map_particle_pars_fragment:xp,metalnessmap_fragment:Mp,metalnessmap_pars_fragment:yp,morphinstance_vertex:Sp,morphcolor_vertex:Ep,morphnormal_vertex:bp,morphtarget_pars_vertex:Tp,morphtarget_vertex:wp,normal_fragment_begin:Ap,normal_fragment_maps:Cp,normal_pars_fragment:Rp,normal_pars_vertex:Pp,normal_vertex:Lp,normalmap_pars_fragment:Ip,clearcoat_normal_fragment_begin:Dp,clearcoat_normal_fragment_maps:Up,clearcoat_pars_fragment:Np,iridescence_pars_fragment:Fp,opaque_fragment:Op,packing:zp,premultiplied_alpha_fragment:Bp,project_vertex:kp,dithering_fragment:Gp,dithering_pars_fragment:Hp,roughnessmap_fragment:Vp,roughnessmap_pars_fragment:Wp,shadowmap_pars_fragment:Xp,shadowmap_pars_vertex:Yp,shadowmap_vertex:qp,shadowmask_pars_fragment:$p,skinbase_vertex:Zp,skinning_pars_vertex:Kp,skinning_vertex:Jp,skinnormal_vertex:jp,specularmap_fragment:Qp,specularmap_pars_fragment:tm,tonemapping_fragment:em,tonemapping_pars_fragment:nm,transmission_fragment:im,transmission_pars_fragment:sm,uv_pars_fragment:rm,uv_pars_vertex:om,uv_vertex:am,worldpos_vertex:lm,background_vert:cm,background_frag:hm,backgroundCube_vert:um,backgroundCube_frag:fm,cube_vert:dm,cube_frag:pm,depth_vert:mm,depth_frag:gm,distanceRGBA_vert:_m,distanceRGBA_frag:vm,equirect_vert:xm,equirect_frag:Mm,linedashed_vert:ym,linedashed_frag:Sm,meshbasic_vert:Em,meshbasic_frag:bm,meshlambert_vert:Tm,meshlambert_frag:wm,meshmatcap_vert:Am,meshmatcap_frag:Cm,meshnormal_vert:Rm,meshnormal_frag:Pm,meshphong_vert:Lm,meshphong_frag:Im,meshphysical_vert:Dm,meshphysical_frag:Um,meshtoon_vert:Nm,meshtoon_frag:Fm,points_vert:Om,points_frag:zm,shadow_vert:Bm,shadow_frag:km,sprite_vert:Gm,sprite_frag:Hm},it={common:{diffuse:{value:new kt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ft}},envmap:{envMap:{value:null},envMapRotation:{value:new Ft},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ft}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ft}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ft},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ft},normalScale:{value:new xt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ft},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ft}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ft}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ft}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new kt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new kt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0},uvTransform:{value:new Ft}},sprite:{diffuse:{value:new kt(16777215)},opacity:{value:1},center:{value:new xt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}}},an={basic:{uniforms:Le([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.fog]),vertexShader:zt.meshbasic_vert,fragmentShader:zt.meshbasic_frag},lambert:{uniforms:Le([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.fog,it.lights,{emissive:{value:new kt(0)}}]),vertexShader:zt.meshlambert_vert,fragmentShader:zt.meshlambert_frag},phong:{uniforms:Le([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.fog,it.lights,{emissive:{value:new kt(0)},specular:{value:new kt(1118481)},shininess:{value:30}}]),vertexShader:zt.meshphong_vert,fragmentShader:zt.meshphong_frag},standard:{uniforms:Le([it.common,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.roughnessmap,it.metalnessmap,it.fog,it.lights,{emissive:{value:new kt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag},toon:{uniforms:Le([it.common,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.gradientmap,it.fog,it.lights,{emissive:{value:new kt(0)}}]),vertexShader:zt.meshtoon_vert,fragmentShader:zt.meshtoon_frag},matcap:{uniforms:Le([it.common,it.bumpmap,it.normalmap,it.displacementmap,it.fog,{matcap:{value:null}}]),vertexShader:zt.meshmatcap_vert,fragmentShader:zt.meshmatcap_frag},points:{uniforms:Le([it.points,it.fog]),vertexShader:zt.points_vert,fragmentShader:zt.points_frag},dashed:{uniforms:Le([it.common,it.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:zt.linedashed_vert,fragmentShader:zt.linedashed_frag},depth:{uniforms:Le([it.common,it.displacementmap]),vertexShader:zt.depth_vert,fragmentShader:zt.depth_frag},normal:{uniforms:Le([it.common,it.bumpmap,it.normalmap,it.displacementmap,{opacity:{value:1}}]),vertexShader:zt.meshnormal_vert,fragmentShader:zt.meshnormal_frag},sprite:{uniforms:Le([it.sprite,it.fog]),vertexShader:zt.sprite_vert,fragmentShader:zt.sprite_frag},background:{uniforms:{uvTransform:{value:new Ft},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:zt.background_vert,fragmentShader:zt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ft}},vertexShader:zt.backgroundCube_vert,fragmentShader:zt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:zt.cube_vert,fragmentShader:zt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:zt.equirect_vert,fragmentShader:zt.equirect_frag},distanceRGBA:{uniforms:Le([it.common,it.displacementmap,{referencePosition:{value:new N},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:zt.distanceRGBA_vert,fragmentShader:zt.distanceRGBA_frag},shadow:{uniforms:Le([it.lights,it.fog,{color:{value:new kt(0)},opacity:{value:1}}]),vertexShader:zt.shadow_vert,fragmentShader:zt.shadow_frag}};an.physical={uniforms:Le([an.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ft},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ft},clearcoatNormalScale:{value:new xt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ft},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ft},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ft},sheen:{value:0},sheenColor:{value:new kt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ft},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ft},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ft},transmissionSamplerSize:{value:new xt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ft},attenuationDistance:{value:0},attenuationColor:{value:new kt(0)},specularColor:{value:new kt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ft},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ft},anisotropyVector:{value:new xt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ft}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag};const Ws={r:0,b:0,g:0},Vn=new En,Vm=new se;function Wm(s,t,e,n,i,r,o){const a=new kt(0);let l=r===!0?0:1,c,h,u=null,f=0,d=null;function g(S){let y=S.isScene===!0?S.background:null;return y&&y.isTexture&&(y=(S.backgroundBlurriness>0?e:t).get(y)),y}function _(S){let y=!1;const R=g(S);R===null?p(a,l):R&&R.isColor&&(p(R,1),y=!0);const w=s.xr.getEnvironmentBlendMode();w==="additive"?n.buffers.color.setClear(0,0,0,1,o):w==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(s.autoClear||y)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function m(S,y){const R=g(y);R&&(R.isCubeTexture||R.mapping===dr)?(h===void 0&&(h=new yt(new en(1,1,1),new Nn({name:"BackgroundCubeMaterial",uniforms:Fi(an.backgroundCube.uniforms),vertexShader:an.backgroundCube.vertexShader,fragmentShader:an.backgroundCube.fragmentShader,side:Oe,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(w,A,P){this.matrixWorld.copyPosition(P.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(h)),Vn.copy(y.backgroundRotation),Vn.x*=-1,Vn.y*=-1,Vn.z*=-1,R.isCubeTexture&&R.isRenderTargetTexture===!1&&(Vn.y*=-1,Vn.z*=-1),h.material.uniforms.envMap.value=R,h.material.uniforms.flipEnvMap.value=R.isCubeTexture&&R.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=y.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(Vm.makeRotationFromEuler(Vn)),h.material.toneMapped=Jt.getTransfer(R.colorSpace)!==ie,(u!==R||f!==R.version||d!==s.toneMapping)&&(h.material.needsUpdate=!0,u=R,f=R.version,d=s.toneMapping),h.layers.enableAll(),S.unshift(h,h.geometry,h.material,0,0,null)):R&&R.isTexture&&(c===void 0&&(c=new yt(new Ie(2,2),new Nn({name:"BackgroundMaterial",uniforms:Fi(an.background.uniforms),vertexShader:an.background.vertexShader,fragmentShader:an.background.fragmentShader,side:yn,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(c)),c.material.uniforms.t2D.value=R,c.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,c.material.toneMapped=Jt.getTransfer(R.colorSpace)!==ie,R.matrixAutoUpdate===!0&&R.updateMatrix(),c.material.uniforms.uvTransform.value.copy(R.matrix),(u!==R||f!==R.version||d!==s.toneMapping)&&(c.material.needsUpdate=!0,u=R,f=R.version,d=s.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null))}function p(S,y){S.getRGB(Ws,Vc(s)),n.buffers.color.setClear(Ws.r,Ws.g,Ws.b,y,o)}function b(){h!==void 0&&(h.geometry.dispose(),h.material.dispose()),c!==void 0&&(c.geometry.dispose(),c.material.dispose())}return{getClearColor:function(){return a},setClearColor:function(S,y=1){a.set(S),l=y,p(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(S){l=S,p(a,l)},render:_,addToRenderList:m,dispose:b}}function Xm(s,t){const e=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=f(null);let r=i,o=!1;function a(x,C,B,O,W){let Y=!1;const H=u(O,B,C);r!==H&&(r=H,c(r.object)),Y=d(x,O,B,W),Y&&g(x,O,B,W),W!==null&&t.update(W,s.ELEMENT_ARRAY_BUFFER),(Y||o)&&(o=!1,y(x,C,B,O),W!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(W).buffer))}function l(){return s.createVertexArray()}function c(x){return s.bindVertexArray(x)}function h(x){return s.deleteVertexArray(x)}function u(x,C,B){const O=B.wireframe===!0;let W=n[x.id];W===void 0&&(W={},n[x.id]=W);let Y=W[C.id];Y===void 0&&(Y={},W[C.id]=Y);let H=Y[O];return H===void 0&&(H=f(l()),Y[O]=H),H}function f(x){const C=[],B=[],O=[];for(let W=0;W<e;W++)C[W]=0,B[W]=0,O[W]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:B,attributeDivisors:O,object:x,attributes:{},index:null}}function d(x,C,B,O){const W=r.attributes,Y=C.attributes;let H=0;const J=B.getAttributes();for(const V in J)if(J[V].location>=0){const ct=W[V];let ft=Y[V];if(ft===void 0&&(V==="instanceMatrix"&&x.instanceMatrix&&(ft=x.instanceMatrix),V==="instanceColor"&&x.instanceColor&&(ft=x.instanceColor)),ct===void 0||ct.attribute!==ft||ft&&ct.data!==ft.data)return!0;H++}return r.attributesNum!==H||r.index!==O}function g(x,C,B,O){const W={},Y=C.attributes;let H=0;const J=B.getAttributes();for(const V in J)if(J[V].location>=0){let ct=Y[V];ct===void 0&&(V==="instanceMatrix"&&x.instanceMatrix&&(ct=x.instanceMatrix),V==="instanceColor"&&x.instanceColor&&(ct=x.instanceColor));const ft={};ft.attribute=ct,ct&&ct.data&&(ft.data=ct.data),W[V]=ft,H++}r.attributes=W,r.attributesNum=H,r.index=O}function _(){const x=r.newAttributes;for(let C=0,B=x.length;C<B;C++)x[C]=0}function m(x){p(x,0)}function p(x,C){const B=r.newAttributes,O=r.enabledAttributes,W=r.attributeDivisors;B[x]=1,O[x]===0&&(s.enableVertexAttribArray(x),O[x]=1),W[x]!==C&&(s.vertexAttribDivisor(x,C),W[x]=C)}function b(){const x=r.newAttributes,C=r.enabledAttributes;for(let B=0,O=C.length;B<O;B++)C[B]!==x[B]&&(s.disableVertexAttribArray(B),C[B]=0)}function S(x,C,B,O,W,Y,H){H===!0?s.vertexAttribIPointer(x,C,B,W,Y):s.vertexAttribPointer(x,C,B,O,W,Y)}function y(x,C,B,O){_();const W=O.attributes,Y=B.getAttributes(),H=C.defaultAttributeValues;for(const J in Y){const V=Y[J];if(V.location>=0){let nt=W[J];if(nt===void 0&&(J==="instanceMatrix"&&x.instanceMatrix&&(nt=x.instanceMatrix),J==="instanceColor"&&x.instanceColor&&(nt=x.instanceColor)),nt!==void 0){const ct=nt.normalized,ft=nt.itemSize,It=t.get(nt);if(It===void 0)continue;const St=It.buffer,q=It.type,et=It.bytesPerElement,_t=q===s.INT||q===s.UNSIGNED_INT||nt.gpuType===ca;if(nt.isInterleavedBufferAttribute){const ot=nt.data,Ct=ot.stride,Ut=nt.offset;if(ot.isInstancedInterleavedBuffer){for(let Gt=0;Gt<V.locationSize;Gt++)p(V.location+Gt,ot.meshPerAttribute);x.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=ot.meshPerAttribute*ot.count)}else for(let Gt=0;Gt<V.locationSize;Gt++)m(V.location+Gt);s.bindBuffer(s.ARRAY_BUFFER,St);for(let Gt=0;Gt<V.locationSize;Gt++)S(V.location+Gt,ft/V.locationSize,q,ct,Ct*et,(Ut+ft/V.locationSize*Gt)*et,_t)}else{if(nt.isInstancedBufferAttribute){for(let ot=0;ot<V.locationSize;ot++)p(V.location+ot,nt.meshPerAttribute);x.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=nt.meshPerAttribute*nt.count)}else for(let ot=0;ot<V.locationSize;ot++)m(V.location+ot);s.bindBuffer(s.ARRAY_BUFFER,St);for(let ot=0;ot<V.locationSize;ot++)S(V.location+ot,ft/V.locationSize,q,ct,ft*et,ft/V.locationSize*ot*et,_t)}}else if(H!==void 0){const ct=H[J];if(ct!==void 0)switch(ct.length){case 2:s.vertexAttrib2fv(V.location,ct);break;case 3:s.vertexAttrib3fv(V.location,ct);break;case 4:s.vertexAttrib4fv(V.location,ct);break;default:s.vertexAttrib1fv(V.location,ct)}}}}b()}function R(){P();for(const x in n){const C=n[x];for(const B in C){const O=C[B];for(const W in O)h(O[W].object),delete O[W];delete C[B]}delete n[x]}}function w(x){if(n[x.id]===void 0)return;const C=n[x.id];for(const B in C){const O=C[B];for(const W in O)h(O[W].object),delete O[W];delete C[B]}delete n[x.id]}function A(x){for(const C in n){const B=n[C];if(B[x.id]===void 0)continue;const O=B[x.id];for(const W in O)h(O[W].object),delete O[W];delete B[x.id]}}function P(){E(),o=!0,r!==i&&(r=i,c(r.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:a,reset:P,resetDefaultState:E,dispose:R,releaseStatesOfGeometry:w,releaseStatesOfProgram:A,initAttributes:_,enableAttribute:m,disableUnusedAttributes:b}}function Ym(s,t,e){let n;function i(c){n=c}function r(c,h){s.drawArrays(n,c,h),e.update(h,n,1)}function o(c,h,u){u!==0&&(s.drawArraysInstanced(n,c,h,u),e.update(h,n,u))}function a(c,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,u);let d=0;for(let g=0;g<u;g++)d+=h[g];e.update(d,n,1)}function l(c,h,u,f){if(u===0)return;const d=t.get("WEBGL_multi_draw");if(d===null)for(let g=0;g<c.length;g++)o(c[g],h[g],f[g]);else{d.multiDrawArraysInstancedWEBGL(n,c,0,h,0,f,0,u);let g=0;for(let _=0;_<u;_++)g+=h[_]*f[_];e.update(g,n,1)}}this.setMode=i,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function qm(s,t,e,n){let i;function r(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){const A=t.get("EXT_texture_filter_anisotropic");i=s.getParameter(A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(A){return!(A!==sn&&n.convert(A)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(A){const P=A===ps&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(A!==Sn&&n.convert(A)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE)&&A!==ln&&!P)}function l(A){if(A==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";A="mediump"}return A==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp";const h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const u=e.logarithmicDepthBuffer===!0,f=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),d=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),g=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=s.getParameter(s.MAX_TEXTURE_SIZE),m=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),p=s.getParameter(s.MAX_VERTEX_ATTRIBS),b=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),S=s.getParameter(s.MAX_VARYING_VECTORS),y=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),R=g>0,w=s.getParameter(s.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:u,reverseDepthBuffer:f,maxTextures:d,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:b,maxVaryings:S,maxFragmentUniforms:y,vertexTextures:R,maxSamples:w}}function $m(s){const t=this;let e=null,n=0,i=!1,r=!1;const o=new He,a=new Ft,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){const d=u.length!==0||f||n!==0||i;return i=f,n=u.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,d){const g=u.clippingPlanes,_=u.clipIntersection,m=u.clipShadows,p=s.get(u);if(!i||g===null||g.length===0||r&&!m)r?h(null):c();else{const b=r?0:n,S=b*4;let y=p.clippingState||null;l.value=y,y=h(g,f,S,d);for(let R=0;R!==S;++R)y[R]=e[R];p.clippingState=y,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=b}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,d,g){const _=u!==null?u.length:0;let m=null;if(_!==0){if(m=l.value,g!==!0||m===null){const p=d+_*4,b=f.matrixWorldInverse;a.getNormalMatrix(b),(m===null||m.length<p)&&(m=new Float32Array(p));for(let S=0,y=d;S!==_;++S,y+=4)o.copy(u[S]).applyMatrix4(b,a),o.normal.toArray(m,y),m[y+3]=o.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,m}}function Zm(s){let t=new WeakMap;function e(o,a){return a===wo?o.mapping=Li:a===Ao&&(o.mapping=Ii),o}function n(o){if(o&&o.isTexture){const a=o.mapping;if(a===wo||a===Ao)if(t.has(o)){const l=t.get(o).texture;return e(l,o.mapping)}else{const l=o.image;if(l&&l.height>0){const c=new gf(l.height);return c.fromEquirectangularTexture(s,o),t.set(o,c),o.addEventListener("dispose",i),e(c.texture,o.mapping)}else return null}}return o}function i(o){const a=o.target;a.removeEventListener("dispose",i);const l=t.get(a);l!==void 0&&(t.delete(a),l.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}const Ti=4,Rl=[.125,.215,.35,.446,.526,.582],qn=20,Qr=new rd,Pl=new kt;let to=null,eo=0,no=0,io=!1;const Xn=(1+Math.sqrt(5))/2,Mi=1/Xn,Ll=[new N(-Xn,Mi,0),new N(Xn,Mi,0),new N(-Mi,0,Xn),new N(Mi,0,Xn),new N(0,Xn,-Mi),new N(0,Xn,Mi),new N(-1,1,-1),new N(1,1,-1),new N(-1,1,1),new N(1,1,1)];class Il{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,i=100){to=this._renderer.getRenderTarget(),eo=this._renderer.getActiveCubeFace(),no=this._renderer.getActiveMipmapLevel(),io=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,n,i,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Nl(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Ul(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(to,eo,no),this._renderer.xr.enabled=io,t.scissorTest=!1,Xs(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===Li||t.mapping===Ii?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),to=this._renderer.getRenderTarget(),eo=this._renderer.getActiveCubeFace(),no=this._renderer.getActiveMipmapLevel(),io=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:Fe,minFilter:Fe,generateMipmaps:!1,type:ps,format:sn,colorSpace:Ni,depthBuffer:!1},i=Dl(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Dl(t,e,n);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Km(r)),this._blurMaterial=Jm(r,t,e)}return i}_compileMaterial(t){const e=new yt(this._lodPlanes[0],t);this._renderer.compile(e,Qr)}_sceneToCubeUV(t,e,n,i){const a=new $e(90,1,e,n),l=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,u=h.autoClear,f=h.toneMapping;h.getClearColor(Pl),h.toneMapping=Un,h.autoClear=!1;const d=new Rt({name:"PMREM.Background",side:Oe,depthWrite:!1,depthTest:!1}),g=new yt(new en,d);let _=!1;const m=t.background;m?m.isColor&&(d.color.copy(m),t.background=null,_=!0):(d.color.copy(Pl),_=!0);for(let p=0;p<6;p++){const b=p%3;b===0?(a.up.set(0,l[p],0),a.lookAt(c[p],0,0)):b===1?(a.up.set(0,0,l[p]),a.lookAt(0,c[p],0)):(a.up.set(0,l[p],0),a.lookAt(0,0,c[p]));const S=this._cubeSize;Xs(i,b*S,p>2?S:0,S,S),h.setRenderTarget(i),_&&h.render(g,a),h.render(t,a)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=f,h.autoClear=u,t.background=m}_textureToCubeUV(t,e){const n=this._renderer,i=t.mapping===Li||t.mapping===Ii;i?(this._cubemapMaterial===null&&(this._cubemapMaterial=Nl()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Ul());const r=i?this._cubemapMaterial:this._equirectMaterial,o=new yt(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;const l=this._cubeSize;Xs(e,0,0,3*l,2*l),n.setRenderTarget(e),n.render(o,Qr)}_applyPMREM(t){const e=this._renderer,n=e.autoClear;e.autoClear=!1;const i=this._lodPlanes.length;for(let r=1;r<i;r++){const o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Ll[(i-r-1)%Ll.length];this._blur(t,r-1,r,o,a)}e.autoClear=n}_blur(t,e,n,i,r){const o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,i,"latitudinal",r),this._halfBlur(o,t,n,n,i,"longitudinal",r)}_halfBlur(t,e,n,i,r,o,a){const l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,u=new yt(this._lodPlanes[i],c),f=c.uniforms,d=this._sizeLods[n]-1,g=isFinite(r)?Math.PI/(2*d):2*Math.PI/(2*qn-1),_=r/g,m=isFinite(r)?1+Math.floor(h*_):qn;m>qn&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${qn}`);const p=[];let b=0;for(let A=0;A<qn;++A){const P=A/_,E=Math.exp(-P*P/2);p.push(E),A===0?b+=E:A<m&&(b+=2*E)}for(let A=0;A<p.length;A++)p[A]=p[A]/b;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=p,f.latitudinal.value=o==="latitudinal",a&&(f.poleAxis.value=a);const{_lodMax:S}=this;f.dTheta.value=g,f.mipInt.value=S-n;const y=this._sizeLods[i],R=3*y*(i>S-Ti?i-S+Ti:0),w=4*(this._cubeSize-y);Xs(e,R,w,3*y,2*y),l.setRenderTarget(e),l.render(u,Qr)}}function Km(s){const t=[],e=[],n=[];let i=s;const r=s-Ti+1+Rl.length;for(let o=0;o<r;o++){const a=Math.pow(2,i);e.push(a);let l=1/a;o>s-Ti?l=Rl[o-s+Ti-1]:o===0&&(l=0),n.push(l);const c=1/(a-2),h=-c,u=1+c,f=[h,h,u,h,u,u,h,h,u,u,h,u],d=6,g=6,_=3,m=2,p=1,b=new Float32Array(_*g*d),S=new Float32Array(m*g*d),y=new Float32Array(p*g*d);for(let w=0;w<d;w++){const A=w%3*2/3-1,P=w>2?0:-1,E=[A,P,0,A+2/3,P,0,A+2/3,P+1,0,A,P,0,A+2/3,P+1,0,A,P+1,0];b.set(E,_*g*w),S.set(f,m*g*w);const x=[w,w,w,w,w,w];y.set(x,p*g*w)}const R=new De;R.setAttribute("position",new be(b,_)),R.setAttribute("uv",new be(S,m)),R.setAttribute("faceIndex",new be(y,p)),t.push(R),i>Ti&&i--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function Dl(s,t,e){const n=new jn(s,t,e);return n.texture.mapping=dr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Xs(s,t,e,n,i){s.viewport.set(t,e,n,i),s.scissor.set(t,e,n,i)}function Jm(s,t,e){const n=new Float32Array(qn),i=new N(0,1,0);return new Nn({name:"SphericalGaussianBlur",defines:{n:qn,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:Ta(),fragmentShader:`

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
		`,blending:Dn,depthTest:!1,depthWrite:!1})}function Ul(){return new Nn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Ta(),fragmentShader:`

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
		`,blending:Dn,depthTest:!1,depthWrite:!1})}function Nl(){return new Nn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Ta(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Dn,depthTest:!1,depthWrite:!1})}function Ta(){return`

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
	`}function jm(s){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){const l=a.mapping,c=l===wo||l===Ao,h=l===Li||l===Ii;if(c||h){let u=t.get(a);const f=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return e===null&&(e=new Il(s)),u=c?e.fromEquirectangular(a,u):e.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),u.texture;if(u!==void 0)return u.texture;{const d=a.image;return c&&d&&d.height>0||h&&d&&i(d)?(e===null&&(e=new Il(s)),u=c?e.fromEquirectangular(a):e.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function i(a){let l=0;const c=6;for(let h=0;h<c;h++)a[h]!==void 0&&l++;return l===c}function r(a){const l=a.target;l.removeEventListener("dispose",r);const c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function Qm(s){const t={};function e(n){if(t[n]!==void 0)return t[n];let i;switch(n){case"WEBGL_depth_texture":i=s.getExtension("WEBGL_depth_texture")||s.getExtension("MOZ_WEBGL_depth_texture")||s.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":i=s.getExtension("EXT_texture_filter_anisotropic")||s.getExtension("MOZ_EXT_texture_filter_anisotropic")||s.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":i=s.getExtension("WEBGL_compressed_texture_s3tc")||s.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":i=s.getExtension("WEBGL_compressed_texture_pvrtc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:i=s.getExtension(n)}return t[n]=i,i}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){const i=e(n);return i===null&&Ei("THREE.WebGLRenderer: "+n+" extension not supported."),i}}}function tg(s,t,e,n){const i={},r=new WeakMap;function o(u){const f=u.target;f.index!==null&&t.remove(f.index);for(const g in f.attributes)t.remove(f.attributes[g]);f.removeEventListener("dispose",o),delete i[f.id];const d=r.get(f);d&&(t.remove(d),r.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function a(u,f){return i[f.id]===!0||(f.addEventListener("dispose",o),i[f.id]=!0,e.memory.geometries++),f}function l(u){const f=u.attributes;for(const d in f)t.update(f[d],s.ARRAY_BUFFER)}function c(u){const f=[],d=u.index,g=u.attributes.position;let _=0;if(d!==null){const b=d.array;_=d.version;for(let S=0,y=b.length;S<y;S+=3){const R=b[S+0],w=b[S+1],A=b[S+2];f.push(R,w,w,A,A,R)}}else if(g!==void 0){const b=g.array;_=g.version;for(let S=0,y=b.length/3-1;S<y;S+=3){const R=S+0,w=S+1,A=S+2;f.push(R,w,w,A,A,R)}}else return;const m=new(Oc(f)?Hc:Gc)(f,1);m.version=_;const p=r.get(u);p&&t.remove(p),r.set(u,m)}function h(u){const f=r.get(u);if(f){const d=u.index;d!==null&&f.version<d.version&&c(u)}else c(u);return r.get(u)}return{get:a,update:l,getWireframeAttribute:h}}function eg(s,t,e){let n;function i(f){n=f}let r,o;function a(f){r=f.type,o=f.bytesPerElement}function l(f,d){s.drawElements(n,d,r,f*o),e.update(d,n,1)}function c(f,d,g){g!==0&&(s.drawElementsInstanced(n,d,r,f*o,g),e.update(d,n,g))}function h(f,d,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,g);let m=0;for(let p=0;p<g;p++)m+=d[p];e.update(m,n,1)}function u(f,d,g,_){if(g===0)return;const m=t.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<f.length;p++)c(f[p]/o,d[p],_[p]);else{m.multiDrawElementsInstancedWEBGL(n,d,0,r,f,0,_,0,g);let p=0;for(let b=0;b<g;b++)p+=d[b]*_[b];e.update(p,n,1)}}this.setMode=i,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function ng(s){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case s.TRIANGLES:e.triangles+=a*(r/3);break;case s.LINES:e.lines+=a*(r/2);break;case s.LINE_STRIP:e.lines+=a*(r-1);break;case s.LINE_LOOP:e.lines+=a*r;break;case s.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function i(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:i,update:n}}function ig(s,t,e){const n=new WeakMap,i=new me;function r(o,a,l){const c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0;let f=n.get(a);if(f===void 0||f.count!==u){let E=function(){A.dispose(),n.delete(a),a.removeEventListener("dispose",E)};f!==void 0&&f.texture.dispose();const d=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],b=a.morphAttributes.color||[];let S=0;d===!0&&(S=1),g===!0&&(S=2),_===!0&&(S=3);let y=a.attributes.position.count*S,R=1;y>t.maxTextureSize&&(R=Math.ceil(y/t.maxTextureSize),y=t.maxTextureSize);const w=new Float32Array(y*R*4*u),A=new Bc(w,y,R,u);A.type=ln,A.needsUpdate=!0;const P=S*4;for(let x=0;x<u;x++){const C=m[x],B=p[x],O=b[x],W=y*R*4*x;for(let Y=0;Y<C.count;Y++){const H=Y*P;d===!0&&(i.fromBufferAttribute(C,Y),w[W+H+0]=i.x,w[W+H+1]=i.y,w[W+H+2]=i.z,w[W+H+3]=0),g===!0&&(i.fromBufferAttribute(B,Y),w[W+H+4]=i.x,w[W+H+5]=i.y,w[W+H+6]=i.z,w[W+H+7]=0),_===!0&&(i.fromBufferAttribute(O,Y),w[W+H+8]=i.x,w[W+H+9]=i.y,w[W+H+10]=i.z,w[W+H+11]=O.itemSize===4?i.w:1)}}f={count:u,texture:A,size:new xt(y,R)},n.set(a,f),a.addEventListener("dispose",E)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",o.morphTexture,e);else{let d=0;for(let _=0;_<c.length;_++)d+=c[_];const g=a.morphTargetsRelative?1:1-d;l.getUniforms().setValue(s,"morphTargetBaseInfluence",g),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",f.texture,e),l.getUniforms().setValue(s,"morphTargetsTextureSize",f.size)}return{update:r}}function sg(s,t,e,n){let i=new WeakMap;function r(l){const c=n.render.frame,h=l.geometry,u=t.get(l,h);if(i.get(u)!==c&&(t.update(u),i.set(u,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),i.get(l)!==c&&(e.update(l.instanceMatrix,s.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,s.ARRAY_BUFFER),i.set(l,c))),l.isSkinnedMesh){const f=l.skeleton;i.get(f)!==c&&(f.update(),i.set(f,c))}return u}function o(){i=new WeakMap}function a(l){const c=l.target;c.removeEventListener("dispose",a),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:o}}const sh=new Te,Fl=new $c(1,1),rh=new Bc,oh=new Qu,ah=new Xc,Ol=[],zl=[],Bl=new Float32Array(16),kl=new Float32Array(9),Gl=new Float32Array(4);function Bi(s,t,e){const n=s[0];if(n<=0||n>0)return s;const i=t*e;let r=Ol[i];if(r===void 0&&(r=new Float32Array(i),Ol[i]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,s[o].toArray(r,a)}return r}function Me(s,t){if(s.length!==t.length)return!1;for(let e=0,n=s.length;e<n;e++)if(s[e]!==t[e])return!1;return!0}function ye(s,t){for(let e=0,n=t.length;e<n;e++)s[e]=t[e]}function gr(s,t){let e=zl[t];e===void 0&&(e=new Int32Array(t),zl[t]=e);for(let n=0;n!==t;++n)e[n]=s.allocateTextureUnit();return e}function rg(s,t){const e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function og(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Me(e,t))return;s.uniform2fv(this.addr,t),ye(e,t)}}function ag(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Me(e,t))return;s.uniform3fv(this.addr,t),ye(e,t)}}function lg(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Me(e,t))return;s.uniform4fv(this.addr,t),ye(e,t)}}function cg(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Me(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),ye(e,t)}else{if(Me(e,n))return;Gl.set(n),s.uniformMatrix2fv(this.addr,!1,Gl),ye(e,n)}}function hg(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Me(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),ye(e,t)}else{if(Me(e,n))return;kl.set(n),s.uniformMatrix3fv(this.addr,!1,kl),ye(e,n)}}function ug(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Me(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),ye(e,t)}else{if(Me(e,n))return;Bl.set(n),s.uniformMatrix4fv(this.addr,!1,Bl),ye(e,n)}}function fg(s,t){const e=this.cache;e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function dg(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Me(e,t))return;s.uniform2iv(this.addr,t),ye(e,t)}}function pg(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Me(e,t))return;s.uniform3iv(this.addr,t),ye(e,t)}}function mg(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Me(e,t))return;s.uniform4iv(this.addr,t),ye(e,t)}}function gg(s,t){const e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function _g(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Me(e,t))return;s.uniform2uiv(this.addr,t),ye(e,t)}}function vg(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Me(e,t))return;s.uniform3uiv(this.addr,t),ye(e,t)}}function xg(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Me(e,t))return;s.uniform4uiv(this.addr,t),ye(e,t)}}function Mg(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?(Fl.compareFunction=Fc,r=Fl):r=sh,e.setTexture2D(t||r,i)}function yg(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture3D(t||oh,i)}function Sg(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTextureCube(t||ah,i)}function Eg(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture2DArray(t||rh,i)}function bg(s){switch(s){case 5126:return rg;case 35664:return og;case 35665:return ag;case 35666:return lg;case 35674:return cg;case 35675:return hg;case 35676:return ug;case 5124:case 35670:return fg;case 35667:case 35671:return dg;case 35668:case 35672:return pg;case 35669:case 35673:return mg;case 5125:return gg;case 36294:return _g;case 36295:return vg;case 36296:return xg;case 35678:case 36198:case 36298:case 36306:case 35682:return Mg;case 35679:case 36299:case 36307:return yg;case 35680:case 36300:case 36308:case 36293:return Sg;case 36289:case 36303:case 36311:case 36292:return Eg}}function Tg(s,t){s.uniform1fv(this.addr,t)}function wg(s,t){const e=Bi(t,this.size,2);s.uniform2fv(this.addr,e)}function Ag(s,t){const e=Bi(t,this.size,3);s.uniform3fv(this.addr,e)}function Cg(s,t){const e=Bi(t,this.size,4);s.uniform4fv(this.addr,e)}function Rg(s,t){const e=Bi(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function Pg(s,t){const e=Bi(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function Lg(s,t){const e=Bi(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function Ig(s,t){s.uniform1iv(this.addr,t)}function Dg(s,t){s.uniform2iv(this.addr,t)}function Ug(s,t){s.uniform3iv(this.addr,t)}function Ng(s,t){s.uniform4iv(this.addr,t)}function Fg(s,t){s.uniform1uiv(this.addr,t)}function Og(s,t){s.uniform2uiv(this.addr,t)}function zg(s,t){s.uniform3uiv(this.addr,t)}function Bg(s,t){s.uniform4uiv(this.addr,t)}function kg(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Me(n,r)||(s.uniform1iv(this.addr,r),ye(n,r));for(let o=0;o!==i;++o)e.setTexture2D(t[o]||sh,r[o])}function Gg(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Me(n,r)||(s.uniform1iv(this.addr,r),ye(n,r));for(let o=0;o!==i;++o)e.setTexture3D(t[o]||oh,r[o])}function Hg(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Me(n,r)||(s.uniform1iv(this.addr,r),ye(n,r));for(let o=0;o!==i;++o)e.setTextureCube(t[o]||ah,r[o])}function Vg(s,t,e){const n=this.cache,i=t.length,r=gr(e,i);Me(n,r)||(s.uniform1iv(this.addr,r),ye(n,r));for(let o=0;o!==i;++o)e.setTexture2DArray(t[o]||rh,r[o])}function Wg(s){switch(s){case 5126:return Tg;case 35664:return wg;case 35665:return Ag;case 35666:return Cg;case 35674:return Rg;case 35675:return Pg;case 35676:return Lg;case 5124:case 35670:return Ig;case 35667:case 35671:return Dg;case 35668:case 35672:return Ug;case 35669:case 35673:return Ng;case 5125:return Fg;case 36294:return Og;case 36295:return zg;case 36296:return Bg;case 35678:case 36198:case 36298:case 36306:case 35682:return kg;case 35679:case 36299:case 36307:return Gg;case 35680:case 36300:case 36308:case 36293:return Hg;case 36289:case 36303:case 36311:case 36292:return Vg}}class Xg{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=bg(e.type)}}class Yg{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=Wg(e.type)}}class qg{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){const i=this.seq;for(let r=0,o=i.length;r!==o;++r){const a=i[r];a.setValue(t,e[a.id],n)}}}const so=/(\w+)(\])?(\[|\.)?/g;function Hl(s,t){s.seq.push(t),s.map[t.id]=t}function $g(s,t,e){const n=s.name,i=n.length;for(so.lastIndex=0;;){const r=so.exec(n),o=so.lastIndex;let a=r[1];const l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===i){Hl(e,c===void 0?new Xg(a,s,t):new Yg(a,s,t));break}else{let u=e.map[a];u===void 0&&(u=new qg(a),Hl(e,u)),e=u}}}class sr{constructor(t,e){this.seq=[],this.map={};const n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let i=0;i<n;++i){const r=t.getActiveUniform(e,i),o=t.getUniformLocation(e,r.name);$g(r,o,this)}}setValue(t,e,n,i){const r=this.map[e];r!==void 0&&r.setValue(t,n,i)}setOptional(t,e,n){const i=e[n];i!==void 0&&this.setValue(t,n,i)}static upload(t,e,n,i){for(let r=0,o=e.length;r!==o;++r){const a=e[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,i)}}static seqWithValue(t,e){const n=[];for(let i=0,r=t.length;i!==r;++i){const o=t[i];o.id in e&&n.push(o)}return n}}function Vl(s,t,e){const n=s.createShader(t);return s.shaderSource(n,e),s.compileShader(n),n}const Zg=37297;let Kg=0;function Jg(s,t){const e=s.split(`
`),n=[],i=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=i;o<r;o++){const a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}const Wl=new Ft;function jg(s){Jt._getMatrix(Wl,Jt.workingColorSpace,s);const t=`mat3( ${Wl.elements.map(e=>e.toFixed(4))} )`;switch(Jt.getTransfer(s)){case lr:return[t,"LinearTransferOETF"];case ie:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function Xl(s,t,e){const n=s.getShaderParameter(t,s.COMPILE_STATUS),i=s.getShaderInfoLog(t).trim();if(n&&i==="")return"";const r=/ERROR: 0:(\d+)/.exec(i);if(r){const o=parseInt(r[1]);return e.toUpperCase()+`

`+i+`

`+Jg(s.getShaderSource(t),o)}else return i}function Qg(s,t){const e=jg(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function t0(s,t){let e;switch(t){case lu:e="Linear";break;case cu:e="Reinhard";break;case hu:e="Cineon";break;case uu:e="ACESFilmic";break;case du:e="AgX";break;case pu:e="Neutral";break;case fu:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const Ys=new N;function e0(){Jt.getLuminanceCoefficients(Ys);const s=Ys.x.toFixed(4),t=Ys.y.toFixed(4),e=Ys.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function n0(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ji).join(`
`)}function i0(s){const t=[];for(const e in s){const n=s[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function s0(s,t){const e={},n=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const r=s.getActiveAttrib(t,i),o=r.name;let a=1;r.type===s.FLOAT_MAT2&&(a=2),r.type===s.FLOAT_MAT3&&(a=3),r.type===s.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:s.getAttribLocation(t,o),locationSize:a}}return e}function ji(s){return s!==""}function Yl(s,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function ql(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const r0=/^[ \t]*#include +<([\w\d./]+)>/gm;function sa(s){return s.replace(r0,a0)}const o0=new Map;function a0(s,t){let e=zt[t];if(e===void 0){const n=o0.get(t);if(n!==void 0)e=zt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return sa(e)}const l0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function $l(s){return s.replace(l0,c0)}function c0(s,t,e,n){let i="";for(let r=parseInt(t);r<parseInt(e);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function Zl(s){let t=`precision ${s.precision} float;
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
#define LOW_PRECISION`),t}function h0(s){let t="SHADOWMAP_TYPE_BASIC";return s.shadowMapType===bc?t="SHADOWMAP_TYPE_PCF":s.shadowMapType===Gh?t="SHADOWMAP_TYPE_PCF_SOFT":s.shadowMapType===gn&&(t="SHADOWMAP_TYPE_VSM"),t}function u0(s){let t="ENVMAP_TYPE_CUBE";if(s.envMap)switch(s.envMapMode){case Li:case Ii:t="ENVMAP_TYPE_CUBE";break;case dr:t="ENVMAP_TYPE_CUBE_UV";break}return t}function f0(s){let t="ENVMAP_MODE_REFLECTION";if(s.envMap)switch(s.envMapMode){case Ii:t="ENVMAP_MODE_REFRACTION";break}return t}function d0(s){let t="ENVMAP_BLENDING_NONE";if(s.envMap)switch(s.combine){case Tc:t="ENVMAP_BLENDING_MULTIPLY";break;case ou:t="ENVMAP_BLENDING_MIX";break;case au:t="ENVMAP_BLENDING_ADD";break}return t}function p0(s){const t=s.envMapCubeUVHeight;if(t===null)return null;const e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function m0(s,t,e,n){const i=s.getContext(),r=e.defines;let o=e.vertexShader,a=e.fragmentShader;const l=h0(e),c=u0(e),h=f0(e),u=d0(e),f=p0(e),d=n0(e),g=i0(r),_=i.createProgram();let m,p,b=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(ji).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(ji).join(`
`),p.length>0&&(p+=`
`)):(m=[Zl(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ji).join(`
`),p=[Zl(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Un?"#define TONE_MAPPING":"",e.toneMapping!==Un?zt.tonemapping_pars_fragment:"",e.toneMapping!==Un?t0("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",zt.colorspace_pars_fragment,Qg("linearToOutputTexel",e.outputColorSpace),e0(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(ji).join(`
`)),o=sa(o),o=Yl(o,e),o=ql(o,e),a=sa(a),a=Yl(a,e),a=ql(a,e),o=$l(o),a=$l(a),e.isRawShaderMaterial!==!0&&(b=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",e.glslVersion===Za?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Za?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);const S=b+m+o,y=b+p+a,R=Vl(i,i.VERTEX_SHADER,S),w=Vl(i,i.FRAGMENT_SHADER,y);i.attachShader(_,R),i.attachShader(_,w),e.index0AttributeName!==void 0?i.bindAttribLocation(_,0,e.index0AttributeName):e.morphTargets===!0&&i.bindAttribLocation(_,0,"position"),i.linkProgram(_);function A(C){if(s.debug.checkShaderErrors){const B=i.getProgramInfoLog(_).trim(),O=i.getShaderInfoLog(R).trim(),W=i.getShaderInfoLog(w).trim();let Y=!0,H=!0;if(i.getProgramParameter(_,i.LINK_STATUS)===!1)if(Y=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,_,R,w);else{const J=Xl(i,R,"vertex"),V=Xl(i,w,"fragment");console.error("THREE.WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(_,i.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+B+`
`+J+`
`+V)}else B!==""?console.warn("THREE.WebGLProgram: Program Info Log:",B):(O===""||W==="")&&(H=!1);H&&(C.diagnostics={runnable:Y,programLog:B,vertexShader:{log:O,prefix:m},fragmentShader:{log:W,prefix:p}})}i.deleteShader(R),i.deleteShader(w),P=new sr(i,_),E=s0(i,_)}let P;this.getUniforms=function(){return P===void 0&&A(this),P};let E;this.getAttributes=function(){return E===void 0&&A(this),E};let x=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return x===!1&&(x=i.getProgramParameter(_,Zg)),x},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=Kg++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=R,this.fragmentShader=w,this}let g0=0;class _0{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const e=t.vertexShader,n=t.fragmentShader,i=this._getShaderStage(e),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(i)===!1&&(o.add(i),i.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){const e=this.shaderCache;let n=e.get(t);return n===void 0&&(n=new v0(t),e.set(t,n)),n}}class v0{constructor(t){this.id=g0++,this.code=t,this.usedTimes=0}}function x0(s,t,e,n,i,r,o){const a=new va,l=new _0,c=new Set,h=[],u=i.logarithmicDepthBuffer,f=i.vertexTextures;let d=i.precision;const g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(E){return c.add(E),E===0?"uv":`uv${E}`}function m(E,x,C,B,O){const W=B.fog,Y=O.geometry,H=E.isMeshStandardMaterial?B.environment:null,J=(E.isMeshStandardMaterial?e:t).get(E.envMap||H),V=J&&J.mapping===dr?J.image.height:null,nt=g[E.type];E.precision!==null&&(d=i.getMaxPrecision(E.precision),d!==E.precision&&console.warn("THREE.WebGLProgram.getParameters:",E.precision,"not supported, using",d,"instead."));const ct=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,ft=ct!==void 0?ct.length:0;let It=0;Y.morphAttributes.position!==void 0&&(It=1),Y.morphAttributes.normal!==void 0&&(It=2),Y.morphAttributes.color!==void 0&&(It=3);let St,q,et,_t;if(nt){const ee=an[nt];St=ee.vertexShader,q=ee.fragmentShader}else St=E.vertexShader,q=E.fragmentShader,l.update(E),et=l.getVertexShaderID(E),_t=l.getFragmentShaderID(E);const ot=s.getRenderTarget(),Ct=s.state.buffers.depth.getReversed(),Ut=O.isInstancedMesh===!0,Gt=O.isBatchedMesh===!0,ce=!!E.map,Xt=!!E.matcap,pe=!!J,I=!!E.aoMap,We=!!E.lightMap,Ht=!!E.bumpMap,Vt=!!E.normalMap,Et=!!E.displacementMap,oe=!!E.emissiveMap,bt=!!E.metalnessMap,T=!!E.roughnessMap,v=E.anisotropy>0,z=E.clearcoat>0,Z=E.dispersion>0,j=E.iridescence>0,$=E.sheen>0,Mt=E.transmission>0,at=v&&!!E.anisotropyMap,dt=z&&!!E.clearcoatMap,Yt=z&&!!E.clearcoatNormalMap,tt=z&&!!E.clearcoatRoughnessMap,pt=j&&!!E.iridescenceMap,At=j&&!!E.iridescenceThicknessMap,Pt=$&&!!E.sheenColorMap,mt=$&&!!E.sheenRoughnessMap,Wt=!!E.specularMap,Ot=!!E.specularColorMap,re=!!E.specularIntensityMap,D=Mt&&!!E.transmissionMap,st=Mt&&!!E.thicknessMap,X=!!E.gradientMap,K=!!E.alphaMap,ht=E.alphaTest>0,lt=!!E.alphaHash,Nt=!!E.extensions;let fe=Un;E.toneMapped&&(ot===null||ot.isXRRenderTarget===!0)&&(fe=s.toneMapping);const we={shaderID:nt,shaderType:E.type,shaderName:E.name,vertexShader:St,fragmentShader:q,defines:E.defines,customVertexShaderID:et,customFragmentShaderID:_t,isRawShaderMaterial:E.isRawShaderMaterial===!0,glslVersion:E.glslVersion,precision:d,batching:Gt,batchingColor:Gt&&O._colorsTexture!==null,instancing:Ut,instancingColor:Ut&&O.instanceColor!==null,instancingMorph:Ut&&O.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:ot===null?s.outputColorSpace:ot.isXRRenderTarget===!0?ot.texture.colorSpace:Ni,alphaToCoverage:!!E.alphaToCoverage,map:ce,matcap:Xt,envMap:pe,envMapMode:pe&&J.mapping,envMapCubeUVHeight:V,aoMap:I,lightMap:We,bumpMap:Ht,normalMap:Vt,displacementMap:f&&Et,emissiveMap:oe,normalMapObjectSpace:Vt&&E.normalMapType===xu,normalMapTangentSpace:Vt&&E.normalMapType===vu,metalnessMap:bt,roughnessMap:T,anisotropy:v,anisotropyMap:at,clearcoat:z,clearcoatMap:dt,clearcoatNormalMap:Yt,clearcoatRoughnessMap:tt,dispersion:Z,iridescence:j,iridescenceMap:pt,iridescenceThicknessMap:At,sheen:$,sheenColorMap:Pt,sheenRoughnessMap:mt,specularMap:Wt,specularColorMap:Ot,specularIntensityMap:re,transmission:Mt,transmissionMap:D,thicknessMap:st,gradientMap:X,opaque:E.transparent===!1&&E.blending===Ai&&E.alphaToCoverage===!1,alphaMap:K,alphaTest:ht,alphaHash:lt,combine:E.combine,mapUv:ce&&_(E.map.channel),aoMapUv:I&&_(E.aoMap.channel),lightMapUv:We&&_(E.lightMap.channel),bumpMapUv:Ht&&_(E.bumpMap.channel),normalMapUv:Vt&&_(E.normalMap.channel),displacementMapUv:Et&&_(E.displacementMap.channel),emissiveMapUv:oe&&_(E.emissiveMap.channel),metalnessMapUv:bt&&_(E.metalnessMap.channel),roughnessMapUv:T&&_(E.roughnessMap.channel),anisotropyMapUv:at&&_(E.anisotropyMap.channel),clearcoatMapUv:dt&&_(E.clearcoatMap.channel),clearcoatNormalMapUv:Yt&&_(E.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:tt&&_(E.clearcoatRoughnessMap.channel),iridescenceMapUv:pt&&_(E.iridescenceMap.channel),iridescenceThicknessMapUv:At&&_(E.iridescenceThicknessMap.channel),sheenColorMapUv:Pt&&_(E.sheenColorMap.channel),sheenRoughnessMapUv:mt&&_(E.sheenRoughnessMap.channel),specularMapUv:Wt&&_(E.specularMap.channel),specularColorMapUv:Ot&&_(E.specularColorMap.channel),specularIntensityMapUv:re&&_(E.specularIntensityMap.channel),transmissionMapUv:D&&_(E.transmissionMap.channel),thicknessMapUv:st&&_(E.thicknessMap.channel),alphaMapUv:K&&_(E.alphaMap.channel),vertexTangents:!!Y.attributes.tangent&&(Vt||v),vertexColors:E.vertexColors,vertexAlphas:E.vertexColors===!0&&!!Y.attributes.color&&Y.attributes.color.itemSize===4,pointsUvs:O.isPoints===!0&&!!Y.attributes.uv&&(ce||K),fog:!!W,useFog:E.fog===!0,fogExp2:!!W&&W.isFogExp2,flatShading:E.flatShading===!0,sizeAttenuation:E.sizeAttenuation===!0,logarithmicDepthBuffer:u,reverseDepthBuffer:Ct,skinning:O.isSkinnedMesh===!0,morphTargets:Y.morphAttributes.position!==void 0,morphNormals:Y.morphAttributes.normal!==void 0,morphColors:Y.morphAttributes.color!==void 0,morphTargetsCount:ft,morphTextureStride:It,numDirLights:x.directional.length,numPointLights:x.point.length,numSpotLights:x.spot.length,numSpotLightMaps:x.spotLightMap.length,numRectAreaLights:x.rectArea.length,numHemiLights:x.hemi.length,numDirLightShadows:x.directionalShadowMap.length,numPointLightShadows:x.pointShadowMap.length,numSpotLightShadows:x.spotShadowMap.length,numSpotLightShadowsWithMaps:x.numSpotLightShadowsWithMaps,numLightProbes:x.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:E.dithering,shadowMapEnabled:s.shadowMap.enabled&&C.length>0,shadowMapType:s.shadowMap.type,toneMapping:fe,decodeVideoTexture:ce&&E.map.isVideoTexture===!0&&Jt.getTransfer(E.map.colorSpace)===ie,decodeVideoTextureEmissive:oe&&E.emissiveMap.isVideoTexture===!0&&Jt.getTransfer(E.emissiveMap.colorSpace)===ie,premultipliedAlpha:E.premultipliedAlpha,doubleSided:E.side===Zt,flipSided:E.side===Oe,useDepthPacking:E.depthPacking>=0,depthPacking:E.depthPacking||0,index0AttributeName:E.index0AttributeName,extensionClipCullDistance:Nt&&E.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Nt&&E.extensions.multiDraw===!0||Gt)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:E.customProgramCacheKey()};return we.vertexUv1s=c.has(1),we.vertexUv2s=c.has(2),we.vertexUv3s=c.has(3),c.clear(),we}function p(E){const x=[];if(E.shaderID?x.push(E.shaderID):(x.push(E.customVertexShaderID),x.push(E.customFragmentShaderID)),E.defines!==void 0)for(const C in E.defines)x.push(C),x.push(E.defines[C]);return E.isRawShaderMaterial===!1&&(b(x,E),S(x,E),x.push(s.outputColorSpace)),x.push(E.customProgramCacheKey),x.join()}function b(E,x){E.push(x.precision),E.push(x.outputColorSpace),E.push(x.envMapMode),E.push(x.envMapCubeUVHeight),E.push(x.mapUv),E.push(x.alphaMapUv),E.push(x.lightMapUv),E.push(x.aoMapUv),E.push(x.bumpMapUv),E.push(x.normalMapUv),E.push(x.displacementMapUv),E.push(x.emissiveMapUv),E.push(x.metalnessMapUv),E.push(x.roughnessMapUv),E.push(x.anisotropyMapUv),E.push(x.clearcoatMapUv),E.push(x.clearcoatNormalMapUv),E.push(x.clearcoatRoughnessMapUv),E.push(x.iridescenceMapUv),E.push(x.iridescenceThicknessMapUv),E.push(x.sheenColorMapUv),E.push(x.sheenRoughnessMapUv),E.push(x.specularMapUv),E.push(x.specularColorMapUv),E.push(x.specularIntensityMapUv),E.push(x.transmissionMapUv),E.push(x.thicknessMapUv),E.push(x.combine),E.push(x.fogExp2),E.push(x.sizeAttenuation),E.push(x.morphTargetsCount),E.push(x.morphAttributeCount),E.push(x.numDirLights),E.push(x.numPointLights),E.push(x.numSpotLights),E.push(x.numSpotLightMaps),E.push(x.numHemiLights),E.push(x.numRectAreaLights),E.push(x.numDirLightShadows),E.push(x.numPointLightShadows),E.push(x.numSpotLightShadows),E.push(x.numSpotLightShadowsWithMaps),E.push(x.numLightProbes),E.push(x.shadowMapType),E.push(x.toneMapping),E.push(x.numClippingPlanes),E.push(x.numClipIntersection),E.push(x.depthPacking)}function S(E,x){a.disableAll(),x.supportsVertexTextures&&a.enable(0),x.instancing&&a.enable(1),x.instancingColor&&a.enable(2),x.instancingMorph&&a.enable(3),x.matcap&&a.enable(4),x.envMap&&a.enable(5),x.normalMapObjectSpace&&a.enable(6),x.normalMapTangentSpace&&a.enable(7),x.clearcoat&&a.enable(8),x.iridescence&&a.enable(9),x.alphaTest&&a.enable(10),x.vertexColors&&a.enable(11),x.vertexAlphas&&a.enable(12),x.vertexUv1s&&a.enable(13),x.vertexUv2s&&a.enable(14),x.vertexUv3s&&a.enable(15),x.vertexTangents&&a.enable(16),x.anisotropy&&a.enable(17),x.alphaHash&&a.enable(18),x.batching&&a.enable(19),x.dispersion&&a.enable(20),x.batchingColor&&a.enable(21),E.push(a.mask),a.disableAll(),x.fog&&a.enable(0),x.useFog&&a.enable(1),x.flatShading&&a.enable(2),x.logarithmicDepthBuffer&&a.enable(3),x.reverseDepthBuffer&&a.enable(4),x.skinning&&a.enable(5),x.morphTargets&&a.enable(6),x.morphNormals&&a.enable(7),x.morphColors&&a.enable(8),x.premultipliedAlpha&&a.enable(9),x.shadowMapEnabled&&a.enable(10),x.doubleSided&&a.enable(11),x.flipSided&&a.enable(12),x.useDepthPacking&&a.enable(13),x.dithering&&a.enable(14),x.transmission&&a.enable(15),x.sheen&&a.enable(16),x.opaque&&a.enable(17),x.pointsUvs&&a.enable(18),x.decodeVideoTexture&&a.enable(19),x.decodeVideoTextureEmissive&&a.enable(20),x.alphaToCoverage&&a.enable(21),E.push(a.mask)}function y(E){const x=g[E.type];let C;if(x){const B=an[x];C=ff.clone(B.uniforms)}else C=E.uniforms;return C}function R(E,x){let C;for(let B=0,O=h.length;B<O;B++){const W=h[B];if(W.cacheKey===x){C=W,++C.usedTimes;break}}return C===void 0&&(C=new m0(s,x,E,r),h.push(C)),C}function w(E){if(--E.usedTimes===0){const x=h.indexOf(E);h[x]=h[h.length-1],h.pop(),E.destroy()}}function A(E){l.remove(E)}function P(){l.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:y,acquireProgram:R,releaseProgram:w,releaseShaderCache:A,programs:h,dispose:P}}function M0(){let s=new WeakMap;function t(o){return s.has(o)}function e(o){let a=s.get(o);return a===void 0&&(a={},s.set(o,a)),a}function n(o){s.delete(o)}function i(o,a,l){s.get(o)[a]=l}function r(){s=new WeakMap}return{has:t,get:e,remove:n,update:i,dispose:r}}function y0(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.z!==t.z?s.z-t.z:s.id-t.id}function Kl(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function Jl(){const s=[];let t=0;const e=[],n=[],i=[];function r(){t=0,e.length=0,n.length=0,i.length=0}function o(u,f,d,g,_,m){let p=s[t];return p===void 0?(p={id:u.id,object:u,geometry:f,material:d,groupOrder:g,renderOrder:u.renderOrder,z:_,group:m},s[t]=p):(p.id=u.id,p.object=u,p.geometry=f,p.material=d,p.groupOrder=g,p.renderOrder=u.renderOrder,p.z=_,p.group=m),t++,p}function a(u,f,d,g,_,m){const p=o(u,f,d,g,_,m);d.transmission>0?n.push(p):d.transparent===!0?i.push(p):e.push(p)}function l(u,f,d,g,_,m){const p=o(u,f,d,g,_,m);d.transmission>0?n.unshift(p):d.transparent===!0?i.unshift(p):e.unshift(p)}function c(u,f){e.length>1&&e.sort(u||y0),n.length>1&&n.sort(f||Kl),i.length>1&&i.sort(f||Kl)}function h(){for(let u=t,f=s.length;u<f;u++){const d=s[u];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:e,transmissive:n,transparent:i,init:r,push:a,unshift:l,finish:h,sort:c}}function S0(){let s=new WeakMap;function t(n,i){const r=s.get(n);let o;return r===void 0?(o=new Jl,s.set(n,[o])):i>=r.length?(o=new Jl,r.push(o)):o=r[i],o}function e(){s=new WeakMap}return{get:t,dispose:e}}function E0(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new N,color:new kt};break;case"SpotLight":e={position:new N,direction:new N,color:new kt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new N,color:new kt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new N,skyColor:new kt,groundColor:new kt};break;case"RectAreaLight":e={color:new kt,position:new N,halfWidth:new N,halfHeight:new N};break}return s[t.id]=e,e}}}function b0(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}let T0=0;function w0(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function A0(s){const t=new E0,e=b0(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new N);const i=new N,r=new se,o=new se;function a(c){let h=0,u=0,f=0;for(let E=0;E<9;E++)n.probe[E].set(0,0,0);let d=0,g=0,_=0,m=0,p=0,b=0,S=0,y=0,R=0,w=0,A=0;c.sort(w0);for(let E=0,x=c.length;E<x;E++){const C=c[E],B=C.color,O=C.intensity,W=C.distance,Y=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)h+=B.r*O,u+=B.g*O,f+=B.b*O;else if(C.isLightProbe){for(let H=0;H<9;H++)n.probe[H].addScaledVector(C.sh.coefficients[H],O);A++}else if(C.isDirectionalLight){const H=t.get(C);if(H.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){const J=C.shadow,V=e.get(C);V.shadowIntensity=J.intensity,V.shadowBias=J.bias,V.shadowNormalBias=J.normalBias,V.shadowRadius=J.radius,V.shadowMapSize=J.mapSize,n.directionalShadow[d]=V,n.directionalShadowMap[d]=Y,n.directionalShadowMatrix[d]=C.shadow.matrix,b++}n.directional[d]=H,d++}else if(C.isSpotLight){const H=t.get(C);H.position.setFromMatrixPosition(C.matrixWorld),H.color.copy(B).multiplyScalar(O),H.distance=W,H.coneCos=Math.cos(C.angle),H.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),H.decay=C.decay,n.spot[_]=H;const J=C.shadow;if(C.map&&(n.spotLightMap[R]=C.map,R++,J.updateMatrices(C),C.castShadow&&w++),n.spotLightMatrix[_]=J.matrix,C.castShadow){const V=e.get(C);V.shadowIntensity=J.intensity,V.shadowBias=J.bias,V.shadowNormalBias=J.normalBias,V.shadowRadius=J.radius,V.shadowMapSize=J.mapSize,n.spotShadow[_]=V,n.spotShadowMap[_]=Y,y++}_++}else if(C.isRectAreaLight){const H=t.get(C);H.color.copy(B).multiplyScalar(O),H.halfWidth.set(C.width*.5,0,0),H.halfHeight.set(0,C.height*.5,0),n.rectArea[m]=H,m++}else if(C.isPointLight){const H=t.get(C);if(H.color.copy(C.color).multiplyScalar(C.intensity),H.distance=C.distance,H.decay=C.decay,C.castShadow){const J=C.shadow,V=e.get(C);V.shadowIntensity=J.intensity,V.shadowBias=J.bias,V.shadowNormalBias=J.normalBias,V.shadowRadius=J.radius,V.shadowMapSize=J.mapSize,V.shadowCameraNear=J.camera.near,V.shadowCameraFar=J.camera.far,n.pointShadow[g]=V,n.pointShadowMap[g]=Y,n.pointShadowMatrix[g]=C.shadow.matrix,S++}n.point[g]=H,g++}else if(C.isHemisphereLight){const H=t.get(C);H.skyColor.copy(C.color).multiplyScalar(O),H.groundColor.copy(C.groundColor).multiplyScalar(O),n.hemi[p]=H,p++}}m>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=it.LTC_FLOAT_1,n.rectAreaLTC2=it.LTC_FLOAT_2):(n.rectAreaLTC1=it.LTC_HALF_1,n.rectAreaLTC2=it.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;const P=n.hash;(P.directionalLength!==d||P.pointLength!==g||P.spotLength!==_||P.rectAreaLength!==m||P.hemiLength!==p||P.numDirectionalShadows!==b||P.numPointShadows!==S||P.numSpotShadows!==y||P.numSpotMaps!==R||P.numLightProbes!==A)&&(n.directional.length=d,n.spot.length=_,n.rectArea.length=m,n.point.length=g,n.hemi.length=p,n.directionalShadow.length=b,n.directionalShadowMap.length=b,n.pointShadow.length=S,n.pointShadowMap.length=S,n.spotShadow.length=y,n.spotShadowMap.length=y,n.directionalShadowMatrix.length=b,n.pointShadowMatrix.length=S,n.spotLightMatrix.length=y+R-w,n.spotLightMap.length=R,n.numSpotLightShadowsWithMaps=w,n.numLightProbes=A,P.directionalLength=d,P.pointLength=g,P.spotLength=_,P.rectAreaLength=m,P.hemiLength=p,P.numDirectionalShadows=b,P.numPointShadows=S,P.numSpotShadows=y,P.numSpotMaps=R,P.numLightProbes=A,n.version=T0++)}function l(c,h){let u=0,f=0,d=0,g=0,_=0;const m=h.matrixWorldInverse;for(let p=0,b=c.length;p<b;p++){const S=c[p];if(S.isDirectionalLight){const y=n.directional[u];y.direction.setFromMatrixPosition(S.matrixWorld),i.setFromMatrixPosition(S.target.matrixWorld),y.direction.sub(i),y.direction.transformDirection(m),u++}else if(S.isSpotLight){const y=n.spot[d];y.position.setFromMatrixPosition(S.matrixWorld),y.position.applyMatrix4(m),y.direction.setFromMatrixPosition(S.matrixWorld),i.setFromMatrixPosition(S.target.matrixWorld),y.direction.sub(i),y.direction.transformDirection(m),d++}else if(S.isRectAreaLight){const y=n.rectArea[g];y.position.setFromMatrixPosition(S.matrixWorld),y.position.applyMatrix4(m),o.identity(),r.copy(S.matrixWorld),r.premultiply(m),o.extractRotation(r),y.halfWidth.set(S.width*.5,0,0),y.halfHeight.set(0,S.height*.5,0),y.halfWidth.applyMatrix4(o),y.halfHeight.applyMatrix4(o),g++}else if(S.isPointLight){const y=n.point[f];y.position.setFromMatrixPosition(S.matrixWorld),y.position.applyMatrix4(m),f++}else if(S.isHemisphereLight){const y=n.hemi[_];y.direction.setFromMatrixPosition(S.matrixWorld),y.direction.transformDirection(m),_++}}}return{setup:a,setupView:l,state:n}}function jl(s){const t=new A0(s),e=[],n=[];function i(h){c.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function o(h){n.push(h)}function a(){t.setup(e)}function l(h){t.setupView(e,h)}const c={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:i,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function C0(s){let t=new WeakMap;function e(i,r=0){const o=t.get(i);let a;return o===void 0?(a=new jl(s),t.set(i,[a])):r>=o.length?(a=new jl(s),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}const R0=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,P0=`uniform sampler2D shadow_pass;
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
}`;function L0(s,t,e){let n=new Yc;const i=new xt,r=new xt,o=new me,a=new td({depthPacking:_u}),l=new ed,c={},h=e.maxTextureSize,u={[yn]:Oe,[Oe]:yn,[Zt]:Zt},f=new Nn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new xt},radius:{value:4}},vertexShader:R0,fragmentShader:P0}),d=f.clone();d.defines.HORIZONTAL_PASS=1;const g=new De;g.setAttribute("position",new be(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new yt(g,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=bc;let p=this.type;this.render=function(w,A,P){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||w.length===0)return;const E=s.getRenderTarget(),x=s.getActiveCubeFace(),C=s.getActiveMipmapLevel(),B=s.state;B.setBlending(Dn),B.buffers.color.setClear(1,1,1,1),B.buffers.depth.setTest(!0),B.setScissorTest(!1);const O=p!==gn&&this.type===gn,W=p===gn&&this.type!==gn;for(let Y=0,H=w.length;Y<H;Y++){const J=w[Y],V=J.shadow;if(V===void 0){console.warn("THREE.WebGLShadowMap:",J,"has no shadow.");continue}if(V.autoUpdate===!1&&V.needsUpdate===!1)continue;i.copy(V.mapSize);const nt=V.getFrameExtents();if(i.multiply(nt),r.copy(V.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/nt.x),i.x=r.x*nt.x,V.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/nt.y),i.y=r.y*nt.y,V.mapSize.y=r.y)),V.map===null||O===!0||W===!0){const ft=this.type!==gn?{minFilter:ae,magFilter:ae}:{};V.map!==null&&V.map.dispose(),V.map=new jn(i.x,i.y,ft),V.map.texture.name=J.name+".shadowMap",V.camera.updateProjectionMatrix()}s.setRenderTarget(V.map),s.clear();const ct=V.getViewportCount();for(let ft=0;ft<ct;ft++){const It=V.getViewport(ft);o.set(r.x*It.x,r.y*It.y,r.x*It.z,r.y*It.w),B.viewport(o),V.updateMatrices(J,ft),n=V.getFrustum(),y(A,P,V.camera,J,this.type)}V.isPointLightShadow!==!0&&this.type===gn&&b(V,P),V.needsUpdate=!1}p=this.type,m.needsUpdate=!1,s.setRenderTarget(E,x,C)};function b(w,A){const P=t.update(_);f.defines.VSM_SAMPLES!==w.blurSamples&&(f.defines.VSM_SAMPLES=w.blurSamples,d.defines.VSM_SAMPLES=w.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),w.mapPass===null&&(w.mapPass=new jn(i.x,i.y)),f.uniforms.shadow_pass.value=w.map.texture,f.uniforms.resolution.value=w.mapSize,f.uniforms.radius.value=w.radius,s.setRenderTarget(w.mapPass),s.clear(),s.renderBufferDirect(A,null,P,f,_,null),d.uniforms.shadow_pass.value=w.mapPass.texture,d.uniforms.resolution.value=w.mapSize,d.uniforms.radius.value=w.radius,s.setRenderTarget(w.map),s.clear(),s.renderBufferDirect(A,null,P,d,_,null)}function S(w,A,P,E){let x=null;const C=P.isPointLight===!0?w.customDistanceMaterial:w.customDepthMaterial;if(C!==void 0)x=C;else if(x=P.isPointLight===!0?l:a,s.localClippingEnabled&&A.clipShadows===!0&&Array.isArray(A.clippingPlanes)&&A.clippingPlanes.length!==0||A.displacementMap&&A.displacementScale!==0||A.alphaMap&&A.alphaTest>0||A.map&&A.alphaTest>0){const B=x.uuid,O=A.uuid;let W=c[B];W===void 0&&(W={},c[B]=W);let Y=W[O];Y===void 0&&(Y=x.clone(),W[O]=Y,A.addEventListener("dispose",R)),x=Y}if(x.visible=A.visible,x.wireframe=A.wireframe,E===gn?x.side=A.shadowSide!==null?A.shadowSide:A.side:x.side=A.shadowSide!==null?A.shadowSide:u[A.side],x.alphaMap=A.alphaMap,x.alphaTest=A.alphaTest,x.map=A.map,x.clipShadows=A.clipShadows,x.clippingPlanes=A.clippingPlanes,x.clipIntersection=A.clipIntersection,x.displacementMap=A.displacementMap,x.displacementScale=A.displacementScale,x.displacementBias=A.displacementBias,x.wireframeLinewidth=A.wireframeLinewidth,x.linewidth=A.linewidth,P.isPointLight===!0&&x.isMeshDistanceMaterial===!0){const B=s.properties.get(x);B.light=P}return x}function y(w,A,P,E,x){if(w.visible===!1)return;if(w.layers.test(A.layers)&&(w.isMesh||w.isLine||w.isPoints)&&(w.castShadow||w.receiveShadow&&x===gn)&&(!w.frustumCulled||n.intersectsObject(w))){w.modelViewMatrix.multiplyMatrices(P.matrixWorldInverse,w.matrixWorld);const O=t.update(w),W=w.material;if(Array.isArray(W)){const Y=O.groups;for(let H=0,J=Y.length;H<J;H++){const V=Y[H],nt=W[V.materialIndex];if(nt&&nt.visible){const ct=S(w,nt,E,x);w.onBeforeShadow(s,w,A,P,O,ct,V),s.renderBufferDirect(P,null,O,ct,w,V),w.onAfterShadow(s,w,A,P,O,ct,V)}}}else if(W.visible){const Y=S(w,W,E,x);w.onBeforeShadow(s,w,A,P,O,Y,null),s.renderBufferDirect(P,null,O,Y,w,null),w.onAfterShadow(s,w,A,P,O,Y,null)}}const B=w.children;for(let O=0,W=B.length;O<W;O++)y(B[O],A,P,E,x)}function R(w){w.target.removeEventListener("dispose",R);for(const P in c){const E=c[P],x=w.target.uuid;x in E&&(E[x].dispose(),delete E[x])}}}const I0={[xo]:Mo,[yo]:bo,[So]:To,[Pi]:Eo,[Mo]:xo,[bo]:yo,[To]:So,[Eo]:Pi};function D0(s,t){function e(){let D=!1;const st=new me;let X=null;const K=new me(0,0,0,0);return{setMask:function(ht){X!==ht&&!D&&(s.colorMask(ht,ht,ht,ht),X=ht)},setLocked:function(ht){D=ht},setClear:function(ht,lt,Nt,fe,we){we===!0&&(ht*=fe,lt*=fe,Nt*=fe),st.set(ht,lt,Nt,fe),K.equals(st)===!1&&(s.clearColor(ht,lt,Nt,fe),K.copy(st))},reset:function(){D=!1,X=null,K.set(-1,0,0,0)}}}function n(){let D=!1,st=!1,X=null,K=null,ht=null;return{setReversed:function(lt){if(st!==lt){const Nt=t.get("EXT_clip_control");st?Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.ZERO_TO_ONE_EXT):Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.NEGATIVE_ONE_TO_ONE_EXT);const fe=ht;ht=null,this.setClear(fe)}st=lt},getReversed:function(){return st},setTest:function(lt){lt?ot(s.DEPTH_TEST):Ct(s.DEPTH_TEST)},setMask:function(lt){X!==lt&&!D&&(s.depthMask(lt),X=lt)},setFunc:function(lt){if(st&&(lt=I0[lt]),K!==lt){switch(lt){case xo:s.depthFunc(s.NEVER);break;case Mo:s.depthFunc(s.ALWAYS);break;case yo:s.depthFunc(s.LESS);break;case Pi:s.depthFunc(s.LEQUAL);break;case So:s.depthFunc(s.EQUAL);break;case Eo:s.depthFunc(s.GEQUAL);break;case bo:s.depthFunc(s.GREATER);break;case To:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}K=lt}},setLocked:function(lt){D=lt},setClear:function(lt){ht!==lt&&(st&&(lt=1-lt),s.clearDepth(lt),ht=lt)},reset:function(){D=!1,X=null,K=null,ht=null,st=!1}}}function i(){let D=!1,st=null,X=null,K=null,ht=null,lt=null,Nt=null,fe=null,we=null;return{setTest:function(ee){D||(ee?ot(s.STENCIL_TEST):Ct(s.STENCIL_TEST))},setMask:function(ee){st!==ee&&!D&&(s.stencilMask(ee),st=ee)},setFunc:function(ee,Ke,hn){(X!==ee||K!==Ke||ht!==hn)&&(s.stencilFunc(ee,Ke,hn),X=ee,K=Ke,ht=hn)},setOp:function(ee,Ke,hn){(lt!==ee||Nt!==Ke||fe!==hn)&&(s.stencilOp(ee,Ke,hn),lt=ee,Nt=Ke,fe=hn)},setLocked:function(ee){D=ee},setClear:function(ee){we!==ee&&(s.clearStencil(ee),we=ee)},reset:function(){D=!1,st=null,X=null,K=null,ht=null,lt=null,Nt=null,fe=null,we=null}}}const r=new e,o=new n,a=new i,l=new WeakMap,c=new WeakMap;let h={},u={},f=new WeakMap,d=[],g=null,_=!1,m=null,p=null,b=null,S=null,y=null,R=null,w=null,A=new kt(0,0,0),P=0,E=!1,x=null,C=null,B=null,O=null,W=null;const Y=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let H=!1,J=0;const V=s.getParameter(s.VERSION);V.indexOf("WebGL")!==-1?(J=parseFloat(/^WebGL (\d)/.exec(V)[1]),H=J>=1):V.indexOf("OpenGL ES")!==-1&&(J=parseFloat(/^OpenGL ES (\d)/.exec(V)[1]),H=J>=2);let nt=null,ct={};const ft=s.getParameter(s.SCISSOR_BOX),It=s.getParameter(s.VIEWPORT),St=new me().fromArray(ft),q=new me().fromArray(It);function et(D,st,X,K){const ht=new Uint8Array(4),lt=s.createTexture();s.bindTexture(D,lt),s.texParameteri(D,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(D,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let Nt=0;Nt<X;Nt++)D===s.TEXTURE_3D||D===s.TEXTURE_2D_ARRAY?s.texImage3D(st,0,s.RGBA,1,1,K,0,s.RGBA,s.UNSIGNED_BYTE,ht):s.texImage2D(st+Nt,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,ht);return lt}const _t={};_t[s.TEXTURE_2D]=et(s.TEXTURE_2D,s.TEXTURE_2D,1),_t[s.TEXTURE_CUBE_MAP]=et(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),_t[s.TEXTURE_2D_ARRAY]=et(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),_t[s.TEXTURE_3D]=et(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),ot(s.DEPTH_TEST),o.setFunc(Pi),Ht(!1),Vt(Wa),ot(s.CULL_FACE),I(Dn);function ot(D){h[D]!==!0&&(s.enable(D),h[D]=!0)}function Ct(D){h[D]!==!1&&(s.disable(D),h[D]=!1)}function Ut(D,st){return u[D]!==st?(s.bindFramebuffer(D,st),u[D]=st,D===s.DRAW_FRAMEBUFFER&&(u[s.FRAMEBUFFER]=st),D===s.FRAMEBUFFER&&(u[s.DRAW_FRAMEBUFFER]=st),!0):!1}function Gt(D,st){let X=d,K=!1;if(D){X=f.get(st),X===void 0&&(X=[],f.set(st,X));const ht=D.textures;if(X.length!==ht.length||X[0]!==s.COLOR_ATTACHMENT0){for(let lt=0,Nt=ht.length;lt<Nt;lt++)X[lt]=s.COLOR_ATTACHMENT0+lt;X.length=ht.length,K=!0}}else X[0]!==s.BACK&&(X[0]=s.BACK,K=!0);K&&s.drawBuffers(X)}function ce(D){return g!==D?(s.useProgram(D),g=D,!0):!1}const Xt={[Yn]:s.FUNC_ADD,[Vh]:s.FUNC_SUBTRACT,[Wh]:s.FUNC_REVERSE_SUBTRACT};Xt[Xh]=s.MIN,Xt[Yh]=s.MAX;const pe={[qh]:s.ZERO,[$h]:s.ONE,[Zh]:s.SRC_COLOR,[_o]:s.SRC_ALPHA,[eu]:s.SRC_ALPHA_SATURATE,[Qh]:s.DST_COLOR,[Jh]:s.DST_ALPHA,[Kh]:s.ONE_MINUS_SRC_COLOR,[vo]:s.ONE_MINUS_SRC_ALPHA,[tu]:s.ONE_MINUS_DST_COLOR,[jh]:s.ONE_MINUS_DST_ALPHA,[nu]:s.CONSTANT_COLOR,[iu]:s.ONE_MINUS_CONSTANT_COLOR,[su]:s.CONSTANT_ALPHA,[ru]:s.ONE_MINUS_CONSTANT_ALPHA};function I(D,st,X,K,ht,lt,Nt,fe,we,ee){if(D===Dn){_===!0&&(Ct(s.BLEND),_=!1);return}if(_===!1&&(ot(s.BLEND),_=!0),D!==Hh){if(D!==m||ee!==E){if((p!==Yn||y!==Yn)&&(s.blendEquation(s.FUNC_ADD),p=Yn,y=Yn),ee)switch(D){case Ai:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case go:s.blendFunc(s.ONE,s.ONE);break;case Xa:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Ya:s.blendFuncSeparate(s.ZERO,s.SRC_COLOR,s.ZERO,s.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",D);break}else switch(D){case Ai:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case go:s.blendFunc(s.SRC_ALPHA,s.ONE);break;case Xa:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Ya:s.blendFunc(s.ZERO,s.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",D);break}b=null,S=null,R=null,w=null,A.set(0,0,0),P=0,m=D,E=ee}return}ht=ht||st,lt=lt||X,Nt=Nt||K,(st!==p||ht!==y)&&(s.blendEquationSeparate(Xt[st],Xt[ht]),p=st,y=ht),(X!==b||K!==S||lt!==R||Nt!==w)&&(s.blendFuncSeparate(pe[X],pe[K],pe[lt],pe[Nt]),b=X,S=K,R=lt,w=Nt),(fe.equals(A)===!1||we!==P)&&(s.blendColor(fe.r,fe.g,fe.b,we),A.copy(fe),P=we),m=D,E=!1}function We(D,st){D.side===Zt?Ct(s.CULL_FACE):ot(s.CULL_FACE);let X=D.side===Oe;st&&(X=!X),Ht(X),D.blending===Ai&&D.transparent===!1?I(Dn):I(D.blending,D.blendEquation,D.blendSrc,D.blendDst,D.blendEquationAlpha,D.blendSrcAlpha,D.blendDstAlpha,D.blendColor,D.blendAlpha,D.premultipliedAlpha),o.setFunc(D.depthFunc),o.setTest(D.depthTest),o.setMask(D.depthWrite),r.setMask(D.colorWrite);const K=D.stencilWrite;a.setTest(K),K&&(a.setMask(D.stencilWriteMask),a.setFunc(D.stencilFunc,D.stencilRef,D.stencilFuncMask),a.setOp(D.stencilFail,D.stencilZFail,D.stencilZPass)),oe(D.polygonOffset,D.polygonOffsetFactor,D.polygonOffsetUnits),D.alphaToCoverage===!0?ot(s.SAMPLE_ALPHA_TO_COVERAGE):Ct(s.SAMPLE_ALPHA_TO_COVERAGE)}function Ht(D){x!==D&&(D?s.frontFace(s.CW):s.frontFace(s.CCW),x=D)}function Vt(D){D!==Bh?(ot(s.CULL_FACE),D!==C&&(D===Wa?s.cullFace(s.BACK):D===kh?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):Ct(s.CULL_FACE),C=D}function Et(D){D!==B&&(H&&s.lineWidth(D),B=D)}function oe(D,st,X){D?(ot(s.POLYGON_OFFSET_FILL),(O!==st||W!==X)&&(s.polygonOffset(st,X),O=st,W=X)):Ct(s.POLYGON_OFFSET_FILL)}function bt(D){D?ot(s.SCISSOR_TEST):Ct(s.SCISSOR_TEST)}function T(D){D===void 0&&(D=s.TEXTURE0+Y-1),nt!==D&&(s.activeTexture(D),nt=D)}function v(D,st,X){X===void 0&&(nt===null?X=s.TEXTURE0+Y-1:X=nt);let K=ct[X];K===void 0&&(K={type:void 0,texture:void 0},ct[X]=K),(K.type!==D||K.texture!==st)&&(nt!==X&&(s.activeTexture(X),nt=X),s.bindTexture(D,st||_t[D]),K.type=D,K.texture=st)}function z(){const D=ct[nt];D!==void 0&&D.type!==void 0&&(s.bindTexture(D.type,null),D.type=void 0,D.texture=void 0)}function Z(){try{s.compressedTexImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function j(){try{s.compressedTexImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function $(){try{s.texSubImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Mt(){try{s.texSubImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function at(){try{s.compressedTexSubImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function dt(){try{s.compressedTexSubImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Yt(){try{s.texStorage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function tt(){try{s.texStorage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function pt(){try{s.texImage2D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function At(){try{s.texImage3D.apply(s,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Pt(D){St.equals(D)===!1&&(s.scissor(D.x,D.y,D.z,D.w),St.copy(D))}function mt(D){q.equals(D)===!1&&(s.viewport(D.x,D.y,D.z,D.w),q.copy(D))}function Wt(D,st){let X=c.get(st);X===void 0&&(X=new WeakMap,c.set(st,X));let K=X.get(D);K===void 0&&(K=s.getUniformBlockIndex(st,D.name),X.set(D,K))}function Ot(D,st){const K=c.get(st).get(D);l.get(st)!==K&&(s.uniformBlockBinding(st,K,D.__bindingPointIndex),l.set(st,K))}function re(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),o.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),h={},nt=null,ct={},u={},f=new WeakMap,d=[],g=null,_=!1,m=null,p=null,b=null,S=null,y=null,R=null,w=null,A=new kt(0,0,0),P=0,E=!1,x=null,C=null,B=null,O=null,W=null,St.set(0,0,s.canvas.width,s.canvas.height),q.set(0,0,s.canvas.width,s.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:ot,disable:Ct,bindFramebuffer:Ut,drawBuffers:Gt,useProgram:ce,setBlending:I,setMaterial:We,setFlipSided:Ht,setCullFace:Vt,setLineWidth:Et,setPolygonOffset:oe,setScissorTest:bt,activeTexture:T,bindTexture:v,unbindTexture:z,compressedTexImage2D:Z,compressedTexImage3D:j,texImage2D:pt,texImage3D:At,updateUBOMapping:Wt,uniformBlockBinding:Ot,texStorage2D:Yt,texStorage3D:tt,texSubImage2D:$,texSubImage3D:Mt,compressedTexSubImage2D:at,compressedTexSubImage3D:dt,scissor:Pt,viewport:mt,reset:re}}function U0(s,t,e,n,i,r,o){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new xt,h=new WeakMap;let u;const f=new WeakMap;let d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(T,v){return d?new OffscreenCanvas(T,v):hs("canvas")}function _(T,v,z){let Z=1;const j=bt(T);if((j.width>z||j.height>z)&&(Z=z/Math.max(j.width,j.height)),Z<1)if(typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&T instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&T instanceof ImageBitmap||typeof VideoFrame<"u"&&T instanceof VideoFrame){const $=Math.floor(Z*j.width),Mt=Math.floor(Z*j.height);u===void 0&&(u=g($,Mt));const at=v?g($,Mt):u;return at.width=$,at.height=Mt,at.getContext("2d").drawImage(T,0,0,$,Mt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+j.width+"x"+j.height+") to ("+$+"x"+Mt+")."),at}else return"data"in T&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+j.width+"x"+j.height+")."),T;return T}function m(T){return T.generateMipmaps}function p(T){s.generateMipmap(T)}function b(T){return T.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:T.isWebGL3DRenderTarget?s.TEXTURE_3D:T.isWebGLArrayRenderTarget||T.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function S(T,v,z,Z,j=!1){if(T!==null){if(s[T]!==void 0)return s[T];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+T+"'")}let $=v;if(v===s.RED&&(z===s.FLOAT&&($=s.R32F),z===s.HALF_FLOAT&&($=s.R16F),z===s.UNSIGNED_BYTE&&($=s.R8)),v===s.RED_INTEGER&&(z===s.UNSIGNED_BYTE&&($=s.R8UI),z===s.UNSIGNED_SHORT&&($=s.R16UI),z===s.UNSIGNED_INT&&($=s.R32UI),z===s.BYTE&&($=s.R8I),z===s.SHORT&&($=s.R16I),z===s.INT&&($=s.R32I)),v===s.RG&&(z===s.FLOAT&&($=s.RG32F),z===s.HALF_FLOAT&&($=s.RG16F),z===s.UNSIGNED_BYTE&&($=s.RG8)),v===s.RG_INTEGER&&(z===s.UNSIGNED_BYTE&&($=s.RG8UI),z===s.UNSIGNED_SHORT&&($=s.RG16UI),z===s.UNSIGNED_INT&&($=s.RG32UI),z===s.BYTE&&($=s.RG8I),z===s.SHORT&&($=s.RG16I),z===s.INT&&($=s.RG32I)),v===s.RGB_INTEGER&&(z===s.UNSIGNED_BYTE&&($=s.RGB8UI),z===s.UNSIGNED_SHORT&&($=s.RGB16UI),z===s.UNSIGNED_INT&&($=s.RGB32UI),z===s.BYTE&&($=s.RGB8I),z===s.SHORT&&($=s.RGB16I),z===s.INT&&($=s.RGB32I)),v===s.RGBA_INTEGER&&(z===s.UNSIGNED_BYTE&&($=s.RGBA8UI),z===s.UNSIGNED_SHORT&&($=s.RGBA16UI),z===s.UNSIGNED_INT&&($=s.RGBA32UI),z===s.BYTE&&($=s.RGBA8I),z===s.SHORT&&($=s.RGBA16I),z===s.INT&&($=s.RGBA32I)),v===s.RGB&&z===s.UNSIGNED_INT_5_9_9_9_REV&&($=s.RGB9_E5),v===s.RGBA){const Mt=j?lr:Jt.getTransfer(Z);z===s.FLOAT&&($=s.RGBA32F),z===s.HALF_FLOAT&&($=s.RGBA16F),z===s.UNSIGNED_BYTE&&($=Mt===ie?s.SRGB8_ALPHA8:s.RGBA8),z===s.UNSIGNED_SHORT_4_4_4_4&&($=s.RGBA4),z===s.UNSIGNED_SHORT_5_5_5_1&&($=s.RGB5_A1)}return($===s.R16F||$===s.R32F||$===s.RG16F||$===s.RG32F||$===s.RGBA16F||$===s.RGBA32F)&&t.get("EXT_color_buffer_float"),$}function y(T,v){let z;return T?v===null||v===Jn||v===Di?z=s.DEPTH24_STENCIL8:v===ln?z=s.DEPTH32F_STENCIL8:v===ls&&(z=s.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):v===null||v===Jn||v===Di?z=s.DEPTH_COMPONENT24:v===ln?z=s.DEPTH_COMPONENT32F:v===ls&&(z=s.DEPTH_COMPONENT16),z}function R(T,v){return m(T)===!0||T.isFramebufferTexture&&T.minFilter!==ae&&T.minFilter!==Fe?Math.log2(Math.max(v.width,v.height))+1:T.mipmaps!==void 0&&T.mipmaps.length>0?T.mipmaps.length:T.isCompressedTexture&&Array.isArray(T.image)?v.mipmaps.length:1}function w(T){const v=T.target;v.removeEventListener("dispose",w),P(v),v.isVideoTexture&&h.delete(v)}function A(T){const v=T.target;v.removeEventListener("dispose",A),x(v)}function P(T){const v=n.get(T);if(v.__webglInit===void 0)return;const z=T.source,Z=f.get(z);if(Z){const j=Z[v.__cacheKey];j.usedTimes--,j.usedTimes===0&&E(T),Object.keys(Z).length===0&&f.delete(z)}n.remove(T)}function E(T){const v=n.get(T);s.deleteTexture(v.__webglTexture);const z=T.source,Z=f.get(z);delete Z[v.__cacheKey],o.memory.textures--}function x(T){const v=n.get(T);if(T.depthTexture&&(T.depthTexture.dispose(),n.remove(T.depthTexture)),T.isWebGLCubeRenderTarget)for(let Z=0;Z<6;Z++){if(Array.isArray(v.__webglFramebuffer[Z]))for(let j=0;j<v.__webglFramebuffer[Z].length;j++)s.deleteFramebuffer(v.__webglFramebuffer[Z][j]);else s.deleteFramebuffer(v.__webglFramebuffer[Z]);v.__webglDepthbuffer&&s.deleteRenderbuffer(v.__webglDepthbuffer[Z])}else{if(Array.isArray(v.__webglFramebuffer))for(let Z=0;Z<v.__webglFramebuffer.length;Z++)s.deleteFramebuffer(v.__webglFramebuffer[Z]);else s.deleteFramebuffer(v.__webglFramebuffer);if(v.__webglDepthbuffer&&s.deleteRenderbuffer(v.__webglDepthbuffer),v.__webglMultisampledFramebuffer&&s.deleteFramebuffer(v.__webglMultisampledFramebuffer),v.__webglColorRenderbuffer)for(let Z=0;Z<v.__webglColorRenderbuffer.length;Z++)v.__webglColorRenderbuffer[Z]&&s.deleteRenderbuffer(v.__webglColorRenderbuffer[Z]);v.__webglDepthRenderbuffer&&s.deleteRenderbuffer(v.__webglDepthRenderbuffer)}const z=T.textures;for(let Z=0,j=z.length;Z<j;Z++){const $=n.get(z[Z]);$.__webglTexture&&(s.deleteTexture($.__webglTexture),o.memory.textures--),n.remove(z[Z])}n.remove(T)}let C=0;function B(){C=0}function O(){const T=C;return T>=i.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+T+" texture units while this GPU supports only "+i.maxTextures),C+=1,T}function W(T){const v=[];return v.push(T.wrapS),v.push(T.wrapT),v.push(T.wrapR||0),v.push(T.magFilter),v.push(T.minFilter),v.push(T.anisotropy),v.push(T.internalFormat),v.push(T.format),v.push(T.type),v.push(T.generateMipmaps),v.push(T.premultiplyAlpha),v.push(T.flipY),v.push(T.unpackAlignment),v.push(T.colorSpace),v.join()}function Y(T,v){const z=n.get(T);if(T.isVideoTexture&&Et(T),T.isRenderTargetTexture===!1&&T.version>0&&z.__version!==T.version){const Z=T.image;if(Z===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Z.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{q(z,T,v);return}}e.bindTexture(s.TEXTURE_2D,z.__webglTexture,s.TEXTURE0+v)}function H(T,v){const z=n.get(T);if(T.version>0&&z.__version!==T.version){q(z,T,v);return}e.bindTexture(s.TEXTURE_2D_ARRAY,z.__webglTexture,s.TEXTURE0+v)}function J(T,v){const z=n.get(T);if(T.version>0&&z.__version!==T.version){q(z,T,v);return}e.bindTexture(s.TEXTURE_3D,z.__webglTexture,s.TEXTURE0+v)}function V(T,v){const z=n.get(T);if(T.version>0&&z.__version!==T.version){et(z,T,v);return}e.bindTexture(s.TEXTURE_CUBE_MAP,z.__webglTexture,s.TEXTURE0+v)}const nt={[Ze]:s.REPEAT,[In]:s.CLAMP_TO_EDGE,[as]:s.MIRRORED_REPEAT},ct={[ae]:s.NEAREST,[mu]:s.NEAREST_MIPMAP_NEAREST,[Ms]:s.NEAREST_MIPMAP_LINEAR,[Fe]:s.LINEAR,[Cr]:s.LINEAR_MIPMAP_NEAREST,[vn]:s.LINEAR_MIPMAP_LINEAR},ft={[Mu]:s.NEVER,[wu]:s.ALWAYS,[yu]:s.LESS,[Fc]:s.LEQUAL,[Su]:s.EQUAL,[Tu]:s.GEQUAL,[Eu]:s.GREATER,[bu]:s.NOTEQUAL};function It(T,v){if(v.type===ln&&t.has("OES_texture_float_linear")===!1&&(v.magFilter===Fe||v.magFilter===Cr||v.magFilter===Ms||v.magFilter===vn||v.minFilter===Fe||v.minFilter===Cr||v.minFilter===Ms||v.minFilter===vn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(T,s.TEXTURE_WRAP_S,nt[v.wrapS]),s.texParameteri(T,s.TEXTURE_WRAP_T,nt[v.wrapT]),(T===s.TEXTURE_3D||T===s.TEXTURE_2D_ARRAY)&&s.texParameteri(T,s.TEXTURE_WRAP_R,nt[v.wrapR]),s.texParameteri(T,s.TEXTURE_MAG_FILTER,ct[v.magFilter]),s.texParameteri(T,s.TEXTURE_MIN_FILTER,ct[v.minFilter]),v.compareFunction&&(s.texParameteri(T,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(T,s.TEXTURE_COMPARE_FUNC,ft[v.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(v.magFilter===ae||v.minFilter!==Ms&&v.minFilter!==vn||v.type===ln&&t.has("OES_texture_float_linear")===!1)return;if(v.anisotropy>1||n.get(v).__currentAnisotropy){const z=t.get("EXT_texture_filter_anisotropic");s.texParameterf(T,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,i.getMaxAnisotropy())),n.get(v).__currentAnisotropy=v.anisotropy}}}function St(T,v){let z=!1;T.__webglInit===void 0&&(T.__webglInit=!0,v.addEventListener("dispose",w));const Z=v.source;let j=f.get(Z);j===void 0&&(j={},f.set(Z,j));const $=W(v);if($!==T.__cacheKey){j[$]===void 0&&(j[$]={texture:s.createTexture(),usedTimes:0},o.memory.textures++,z=!0),j[$].usedTimes++;const Mt=j[T.__cacheKey];Mt!==void 0&&(j[T.__cacheKey].usedTimes--,Mt.usedTimes===0&&E(v)),T.__cacheKey=$,T.__webglTexture=j[$].texture}return z}function q(T,v,z){let Z=s.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(Z=s.TEXTURE_2D_ARRAY),v.isData3DTexture&&(Z=s.TEXTURE_3D);const j=St(T,v),$=v.source;e.bindTexture(Z,T.__webglTexture,s.TEXTURE0+z);const Mt=n.get($);if($.version!==Mt.__version||j===!0){e.activeTexture(s.TEXTURE0+z);const at=Jt.getPrimaries(Jt.workingColorSpace),dt=v.colorSpace===Ln?null:Jt.getPrimaries(v.colorSpace),Yt=v.colorSpace===Ln||at===dt?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,v.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,v.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Yt);let tt=_(v.image,!1,i.maxTextureSize);tt=oe(v,tt);const pt=r.convert(v.format,v.colorSpace),At=r.convert(v.type);let Pt=S(v.internalFormat,pt,At,v.colorSpace,v.isVideoTexture);It(Z,v);let mt;const Wt=v.mipmaps,Ot=v.isVideoTexture!==!0,re=Mt.__version===void 0||j===!0,D=$.dataReady,st=R(v,tt);if(v.isDepthTexture)Pt=y(v.format===Ui,v.type),re&&(Ot?e.texStorage2D(s.TEXTURE_2D,1,Pt,tt.width,tt.height):e.texImage2D(s.TEXTURE_2D,0,Pt,tt.width,tt.height,0,pt,At,null));else if(v.isDataTexture)if(Wt.length>0){Ot&&re&&e.texStorage2D(s.TEXTURE_2D,st,Pt,Wt[0].width,Wt[0].height);for(let X=0,K=Wt.length;X<K;X++)mt=Wt[X],Ot?D&&e.texSubImage2D(s.TEXTURE_2D,X,0,0,mt.width,mt.height,pt,At,mt.data):e.texImage2D(s.TEXTURE_2D,X,Pt,mt.width,mt.height,0,pt,At,mt.data);v.generateMipmaps=!1}else Ot?(re&&e.texStorage2D(s.TEXTURE_2D,st,Pt,tt.width,tt.height),D&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,tt.width,tt.height,pt,At,tt.data)):e.texImage2D(s.TEXTURE_2D,0,Pt,tt.width,tt.height,0,pt,At,tt.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){Ot&&re&&e.texStorage3D(s.TEXTURE_2D_ARRAY,st,Pt,Wt[0].width,Wt[0].height,tt.depth);for(let X=0,K=Wt.length;X<K;X++)if(mt=Wt[X],v.format!==sn)if(pt!==null)if(Ot){if(D)if(v.layerUpdates.size>0){const ht=Cl(mt.width,mt.height,v.format,v.type);for(const lt of v.layerUpdates){const Nt=mt.data.subarray(lt*ht/mt.data.BYTES_PER_ELEMENT,(lt+1)*ht/mt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,X,0,0,lt,mt.width,mt.height,1,pt,Nt)}v.clearLayerUpdates()}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,X,0,0,0,mt.width,mt.height,tt.depth,pt,mt.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,X,Pt,mt.width,mt.height,tt.depth,0,mt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ot?D&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,X,0,0,0,mt.width,mt.height,tt.depth,pt,At,mt.data):e.texImage3D(s.TEXTURE_2D_ARRAY,X,Pt,mt.width,mt.height,tt.depth,0,pt,At,mt.data)}else{Ot&&re&&e.texStorage2D(s.TEXTURE_2D,st,Pt,Wt[0].width,Wt[0].height);for(let X=0,K=Wt.length;X<K;X++)mt=Wt[X],v.format!==sn?pt!==null?Ot?D&&e.compressedTexSubImage2D(s.TEXTURE_2D,X,0,0,mt.width,mt.height,pt,mt.data):e.compressedTexImage2D(s.TEXTURE_2D,X,Pt,mt.width,mt.height,0,mt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ot?D&&e.texSubImage2D(s.TEXTURE_2D,X,0,0,mt.width,mt.height,pt,At,mt.data):e.texImage2D(s.TEXTURE_2D,X,Pt,mt.width,mt.height,0,pt,At,mt.data)}else if(v.isDataArrayTexture)if(Ot){if(re&&e.texStorage3D(s.TEXTURE_2D_ARRAY,st,Pt,tt.width,tt.height,tt.depth),D)if(v.layerUpdates.size>0){const X=Cl(tt.width,tt.height,v.format,v.type);for(const K of v.layerUpdates){const ht=tt.data.subarray(K*X/tt.data.BYTES_PER_ELEMENT,(K+1)*X/tt.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,K,tt.width,tt.height,1,pt,At,ht)}v.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,tt.width,tt.height,tt.depth,pt,At,tt.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,Pt,tt.width,tt.height,tt.depth,0,pt,At,tt.data);else if(v.isData3DTexture)Ot?(re&&e.texStorage3D(s.TEXTURE_3D,st,Pt,tt.width,tt.height,tt.depth),D&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,tt.width,tt.height,tt.depth,pt,At,tt.data)):e.texImage3D(s.TEXTURE_3D,0,Pt,tt.width,tt.height,tt.depth,0,pt,At,tt.data);else if(v.isFramebufferTexture){if(re)if(Ot)e.texStorage2D(s.TEXTURE_2D,st,Pt,tt.width,tt.height);else{let X=tt.width,K=tt.height;for(let ht=0;ht<st;ht++)e.texImage2D(s.TEXTURE_2D,ht,Pt,X,K,0,pt,At,null),X>>=1,K>>=1}}else if(Wt.length>0){if(Ot&&re){const X=bt(Wt[0]);e.texStorage2D(s.TEXTURE_2D,st,Pt,X.width,X.height)}for(let X=0,K=Wt.length;X<K;X++)mt=Wt[X],Ot?D&&e.texSubImage2D(s.TEXTURE_2D,X,0,0,pt,At,mt):e.texImage2D(s.TEXTURE_2D,X,Pt,pt,At,mt);v.generateMipmaps=!1}else if(Ot){if(re){const X=bt(tt);e.texStorage2D(s.TEXTURE_2D,st,Pt,X.width,X.height)}D&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,pt,At,tt)}else e.texImage2D(s.TEXTURE_2D,0,Pt,pt,At,tt);m(v)&&p(Z),Mt.__version=$.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function et(T,v,z){if(v.image.length!==6)return;const Z=St(T,v),j=v.source;e.bindTexture(s.TEXTURE_CUBE_MAP,T.__webglTexture,s.TEXTURE0+z);const $=n.get(j);if(j.version!==$.__version||Z===!0){e.activeTexture(s.TEXTURE0+z);const Mt=Jt.getPrimaries(Jt.workingColorSpace),at=v.colorSpace===Ln?null:Jt.getPrimaries(v.colorSpace),dt=v.colorSpace===Ln||Mt===at?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,v.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,v.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,dt);const Yt=v.isCompressedTexture||v.image[0].isCompressedTexture,tt=v.image[0]&&v.image[0].isDataTexture,pt=[];for(let K=0;K<6;K++)!Yt&&!tt?pt[K]=_(v.image[K],!0,i.maxCubemapSize):pt[K]=tt?v.image[K].image:v.image[K],pt[K]=oe(v,pt[K]);const At=pt[0],Pt=r.convert(v.format,v.colorSpace),mt=r.convert(v.type),Wt=S(v.internalFormat,Pt,mt,v.colorSpace),Ot=v.isVideoTexture!==!0,re=$.__version===void 0||Z===!0,D=j.dataReady;let st=R(v,At);It(s.TEXTURE_CUBE_MAP,v);let X;if(Yt){Ot&&re&&e.texStorage2D(s.TEXTURE_CUBE_MAP,st,Wt,At.width,At.height);for(let K=0;K<6;K++){X=pt[K].mipmaps;for(let ht=0;ht<X.length;ht++){const lt=X[ht];v.format!==sn?Pt!==null?Ot?D&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht,0,0,lt.width,lt.height,Pt,lt.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht,Wt,lt.width,lt.height,0,lt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ot?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht,0,0,lt.width,lt.height,Pt,mt,lt.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht,Wt,lt.width,lt.height,0,Pt,mt,lt.data)}}}else{if(X=v.mipmaps,Ot&&re){X.length>0&&st++;const K=bt(pt[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,st,Wt,K.width,K.height)}for(let K=0;K<6;K++)if(tt){Ot?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,pt[K].width,pt[K].height,Pt,mt,pt[K].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Wt,pt[K].width,pt[K].height,0,Pt,mt,pt[K].data);for(let ht=0;ht<X.length;ht++){const Nt=X[ht].image[K].image;Ot?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht+1,0,0,Nt.width,Nt.height,Pt,mt,Nt.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht+1,Wt,Nt.width,Nt.height,0,Pt,mt,Nt.data)}}else{Ot?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,Pt,mt,pt[K]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Wt,Pt,mt,pt[K]);for(let ht=0;ht<X.length;ht++){const lt=X[ht];Ot?D&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht+1,0,0,Pt,mt,lt.image[K]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+K,ht+1,Wt,Pt,mt,lt.image[K])}}}m(v)&&p(s.TEXTURE_CUBE_MAP),$.__version=j.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function _t(T,v,z,Z,j,$){const Mt=r.convert(z.format,z.colorSpace),at=r.convert(z.type),dt=S(z.internalFormat,Mt,at,z.colorSpace),Yt=n.get(v),tt=n.get(z);if(tt.__renderTarget=v,!Yt.__hasExternalTextures){const pt=Math.max(1,v.width>>$),At=Math.max(1,v.height>>$);j===s.TEXTURE_3D||j===s.TEXTURE_2D_ARRAY?e.texImage3D(j,$,dt,pt,At,v.depth,0,Mt,at,null):e.texImage2D(j,$,dt,pt,At,0,Mt,at,null)}e.bindFramebuffer(s.FRAMEBUFFER,T),Vt(v)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,Z,j,tt.__webglTexture,0,Ht(v)):(j===s.TEXTURE_2D||j>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&j<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,Z,j,tt.__webglTexture,$),e.bindFramebuffer(s.FRAMEBUFFER,null)}function ot(T,v,z){if(s.bindRenderbuffer(s.RENDERBUFFER,T),v.depthBuffer){const Z=v.depthTexture,j=Z&&Z.isDepthTexture?Z.type:null,$=y(v.stencilBuffer,j),Mt=v.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,at=Ht(v);Vt(v)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,at,$,v.width,v.height):z?s.renderbufferStorageMultisample(s.RENDERBUFFER,at,$,v.width,v.height):s.renderbufferStorage(s.RENDERBUFFER,$,v.width,v.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,Mt,s.RENDERBUFFER,T)}else{const Z=v.textures;for(let j=0;j<Z.length;j++){const $=Z[j],Mt=r.convert($.format,$.colorSpace),at=r.convert($.type),dt=S($.internalFormat,Mt,at,$.colorSpace),Yt=Ht(v);z&&Vt(v)===!1?s.renderbufferStorageMultisample(s.RENDERBUFFER,Yt,dt,v.width,v.height):Vt(v)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Yt,dt,v.width,v.height):s.renderbufferStorage(s.RENDERBUFFER,dt,v.width,v.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function Ct(T,v){if(v&&v.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(s.FRAMEBUFFER,T),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const Z=n.get(v.depthTexture);Z.__renderTarget=v,(!Z.__webglTexture||v.depthTexture.image.width!==v.width||v.depthTexture.image.height!==v.height)&&(v.depthTexture.image.width=v.width,v.depthTexture.image.height=v.height,v.depthTexture.needsUpdate=!0),Y(v.depthTexture,0);const j=Z.__webglTexture,$=Ht(v);if(v.depthTexture.format===Ci)Vt(v)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,j,0,$):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,j,0);else if(v.depthTexture.format===Ui)Vt(v)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,j,0,$):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,j,0);else throw new Error("Unknown depthTexture format")}function Ut(T){const v=n.get(T),z=T.isWebGLCubeRenderTarget===!0;if(v.__boundDepthTexture!==T.depthTexture){const Z=T.depthTexture;if(v.__depthDisposeCallback&&v.__depthDisposeCallback(),Z){const j=()=>{delete v.__boundDepthTexture,delete v.__depthDisposeCallback,Z.removeEventListener("dispose",j)};Z.addEventListener("dispose",j),v.__depthDisposeCallback=j}v.__boundDepthTexture=Z}if(T.depthTexture&&!v.__autoAllocateDepthBuffer){if(z)throw new Error("target.depthTexture not supported in Cube render targets");Ct(v.__webglFramebuffer,T)}else if(z){v.__webglDepthbuffer=[];for(let Z=0;Z<6;Z++)if(e.bindFramebuffer(s.FRAMEBUFFER,v.__webglFramebuffer[Z]),v.__webglDepthbuffer[Z]===void 0)v.__webglDepthbuffer[Z]=s.createRenderbuffer(),ot(v.__webglDepthbuffer[Z],T,!1);else{const j=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,$=v.__webglDepthbuffer[Z];s.bindRenderbuffer(s.RENDERBUFFER,$),s.framebufferRenderbuffer(s.FRAMEBUFFER,j,s.RENDERBUFFER,$)}}else if(e.bindFramebuffer(s.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer===void 0)v.__webglDepthbuffer=s.createRenderbuffer(),ot(v.__webglDepthbuffer,T,!1);else{const Z=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,j=v.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,j),s.framebufferRenderbuffer(s.FRAMEBUFFER,Z,s.RENDERBUFFER,j)}e.bindFramebuffer(s.FRAMEBUFFER,null)}function Gt(T,v,z){const Z=n.get(T);v!==void 0&&_t(Z.__webglFramebuffer,T,T.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),z!==void 0&&Ut(T)}function ce(T){const v=T.texture,z=n.get(T),Z=n.get(v);T.addEventListener("dispose",A);const j=T.textures,$=T.isWebGLCubeRenderTarget===!0,Mt=j.length>1;if(Mt||(Z.__webglTexture===void 0&&(Z.__webglTexture=s.createTexture()),Z.__version=v.version,o.memory.textures++),$){z.__webglFramebuffer=[];for(let at=0;at<6;at++)if(v.mipmaps&&v.mipmaps.length>0){z.__webglFramebuffer[at]=[];for(let dt=0;dt<v.mipmaps.length;dt++)z.__webglFramebuffer[at][dt]=s.createFramebuffer()}else z.__webglFramebuffer[at]=s.createFramebuffer()}else{if(v.mipmaps&&v.mipmaps.length>0){z.__webglFramebuffer=[];for(let at=0;at<v.mipmaps.length;at++)z.__webglFramebuffer[at]=s.createFramebuffer()}else z.__webglFramebuffer=s.createFramebuffer();if(Mt)for(let at=0,dt=j.length;at<dt;at++){const Yt=n.get(j[at]);Yt.__webglTexture===void 0&&(Yt.__webglTexture=s.createTexture(),o.memory.textures++)}if(T.samples>0&&Vt(T)===!1){z.__webglMultisampledFramebuffer=s.createFramebuffer(),z.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let at=0;at<j.length;at++){const dt=j[at];z.__webglColorRenderbuffer[at]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,z.__webglColorRenderbuffer[at]);const Yt=r.convert(dt.format,dt.colorSpace),tt=r.convert(dt.type),pt=S(dt.internalFormat,Yt,tt,dt.colorSpace,T.isXRRenderTarget===!0),At=Ht(T);s.renderbufferStorageMultisample(s.RENDERBUFFER,At,pt,T.width,T.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+at,s.RENDERBUFFER,z.__webglColorRenderbuffer[at])}s.bindRenderbuffer(s.RENDERBUFFER,null),T.depthBuffer&&(z.__webglDepthRenderbuffer=s.createRenderbuffer(),ot(z.__webglDepthRenderbuffer,T,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if($){e.bindTexture(s.TEXTURE_CUBE_MAP,Z.__webglTexture),It(s.TEXTURE_CUBE_MAP,v);for(let at=0;at<6;at++)if(v.mipmaps&&v.mipmaps.length>0)for(let dt=0;dt<v.mipmaps.length;dt++)_t(z.__webglFramebuffer[at][dt],T,v,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+at,dt);else _t(z.__webglFramebuffer[at],T,v,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+at,0);m(v)&&p(s.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Mt){for(let at=0,dt=j.length;at<dt;at++){const Yt=j[at],tt=n.get(Yt);e.bindTexture(s.TEXTURE_2D,tt.__webglTexture),It(s.TEXTURE_2D,Yt),_t(z.__webglFramebuffer,T,Yt,s.COLOR_ATTACHMENT0+at,s.TEXTURE_2D,0),m(Yt)&&p(s.TEXTURE_2D)}e.unbindTexture()}else{let at=s.TEXTURE_2D;if((T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(at=T.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(at,Z.__webglTexture),It(at,v),v.mipmaps&&v.mipmaps.length>0)for(let dt=0;dt<v.mipmaps.length;dt++)_t(z.__webglFramebuffer[dt],T,v,s.COLOR_ATTACHMENT0,at,dt);else _t(z.__webglFramebuffer,T,v,s.COLOR_ATTACHMENT0,at,0);m(v)&&p(at),e.unbindTexture()}T.depthBuffer&&Ut(T)}function Xt(T){const v=T.textures;for(let z=0,Z=v.length;z<Z;z++){const j=v[z];if(m(j)){const $=b(T),Mt=n.get(j).__webglTexture;e.bindTexture($,Mt),p($),e.unbindTexture()}}}const pe=[],I=[];function We(T){if(T.samples>0){if(Vt(T)===!1){const v=T.textures,z=T.width,Z=T.height;let j=s.COLOR_BUFFER_BIT;const $=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,Mt=n.get(T),at=v.length>1;if(at)for(let dt=0;dt<v.length;dt++)e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+dt,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+dt,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,Mt.__webglFramebuffer);for(let dt=0;dt<v.length;dt++){if(T.resolveDepthBuffer&&(T.depthBuffer&&(j|=s.DEPTH_BUFFER_BIT),T.stencilBuffer&&T.resolveStencilBuffer&&(j|=s.STENCIL_BUFFER_BIT)),at){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,Mt.__webglColorRenderbuffer[dt]);const Yt=n.get(v[dt]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,Yt,0)}s.blitFramebuffer(0,0,z,Z,0,0,z,Z,j,s.NEAREST),l===!0&&(pe.length=0,I.length=0,pe.push(s.COLOR_ATTACHMENT0+dt),T.depthBuffer&&T.resolveDepthBuffer===!1&&(pe.push($),I.push($),s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,I)),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,pe))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),at)for(let dt=0;dt<v.length;dt++){e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+dt,s.RENDERBUFFER,Mt.__webglColorRenderbuffer[dt]);const Yt=n.get(v[dt]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,Mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+dt,s.TEXTURE_2D,Yt,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer)}else if(T.depthBuffer&&T.resolveDepthBuffer===!1&&l){const v=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[v])}}}function Ht(T){return Math.min(i.maxSamples,T.samples)}function Vt(T){const v=n.get(T);return T.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function Et(T){const v=o.render.frame;h.get(T)!==v&&(h.set(T,v),T.update())}function oe(T,v){const z=T.colorSpace,Z=T.format,j=T.type;return T.isCompressedTexture===!0||T.isVideoTexture===!0||z!==Ni&&z!==Ln&&(Jt.getTransfer(z)===ie?(Z!==sn||j!==Sn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",z)),v}function bt(T){return typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement?(c.width=T.naturalWidth||T.width,c.height=T.naturalHeight||T.height):typeof VideoFrame<"u"&&T instanceof VideoFrame?(c.width=T.displayWidth,c.height=T.displayHeight):(c.width=T.width,c.height=T.height),c}this.allocateTextureUnit=O,this.resetTextureUnits=B,this.setTexture2D=Y,this.setTexture2DArray=H,this.setTexture3D=J,this.setTextureCube=V,this.rebindTextures=Gt,this.setupRenderTarget=ce,this.updateRenderTargetMipmap=Xt,this.updateMultisampleRenderTarget=We,this.setupDepthRenderbuffer=Ut,this.setupFrameBufferTexture=_t,this.useMultisampledRTT=Vt}function N0(s,t){function e(n,i=Ln){let r;const o=Jt.getTransfer(i);if(n===Sn)return s.UNSIGNED_BYTE;if(n===ha)return s.UNSIGNED_SHORT_4_4_4_4;if(n===ua)return s.UNSIGNED_SHORT_5_5_5_1;if(n===Rc)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===Ac)return s.BYTE;if(n===Cc)return s.SHORT;if(n===ls)return s.UNSIGNED_SHORT;if(n===ca)return s.INT;if(n===Jn)return s.UNSIGNED_INT;if(n===ln)return s.FLOAT;if(n===ps)return s.HALF_FLOAT;if(n===Pc)return s.ALPHA;if(n===Lc)return s.RGB;if(n===sn)return s.RGBA;if(n===Ic)return s.LUMINANCE;if(n===Dc)return s.LUMINANCE_ALPHA;if(n===Ci)return s.DEPTH_COMPONENT;if(n===Ui)return s.DEPTH_STENCIL;if(n===fa)return s.RED;if(n===da)return s.RED_INTEGER;if(n===Uc)return s.RG;if(n===pa)return s.RG_INTEGER;if(n===ma)return s.RGBA_INTEGER;if(n===Qs||n===tr||n===er||n===nr)if(o===ie)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Qs)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===tr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===er)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===nr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Qs)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===tr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===er)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===nr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Co||n===Ro||n===Po||n===Lo)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Co)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ro)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Po)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Lo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Io||n===Do||n===Uo)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Io||n===Do)return o===ie?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Uo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===No||n===Fo||n===Oo||n===zo||n===Bo||n===ko||n===Go||n===Ho||n===Vo||n===Wo||n===Xo||n===Yo||n===qo||n===$o)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===No)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Fo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Oo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===zo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Bo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===ko)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Go)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Ho)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Vo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Wo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Xo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Yo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===qo)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===$o)return o===ie?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===ir||n===Zo||n===Ko)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===ir)return o===ie?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Zo)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Ko)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Nc||n===Jo||n===jo||n===Qo)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===ir)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Jo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===jo)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Qo)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Di?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:e}}const F0={type:"move"};class ro{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Kn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Kn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new N,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new N),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Kn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new N,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new N),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let i=null,r=null,o=null;const a=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){o=!0;for(const _ of t.hand.values()){const m=e.getJointPose(_,n),p=this._getHandJoint(c,_);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}const h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],f=h.position.distanceTo(u.position),d=.02,g=.005;c.inputState.pinching&&f>d+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&f<=d-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(i=e.getPose(t.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(a.matrix.fromArray(i.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,i.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(i.linearVelocity)):a.hasLinearVelocity=!1,i.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(i.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(F0)))}return a!==null&&(a.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const n=new Kn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}}const O0=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,z0=`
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

}`;class B0{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,n){if(this.texture===null){const i=new Te,r=t.properties.get(i);r.__webglTexture=e.texture,(e.depthNear!=n.depthNear||e.depthFar!=n.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,n=new Nn({vertexShader:O0,fragmentShader:z0,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new yt(new Ie(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class k0 extends Oi{constructor(t,e){super();const n=this;let i=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,f=null,d=null,g=null;const _=new B0,m=e.getContextAttributes();let p=null,b=null;const S=[],y=[],R=new xt;let w=null;const A=new $e;A.viewport=new me;const P=new $e;P.viewport=new me;const E=[A,P],x=new od;let C=null,B=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(q){let et=S[q];return et===void 0&&(et=new ro,S[q]=et),et.getTargetRaySpace()},this.getControllerGrip=function(q){let et=S[q];return et===void 0&&(et=new ro,S[q]=et),et.getGripSpace()},this.getHand=function(q){let et=S[q];return et===void 0&&(et=new ro,S[q]=et),et.getHandSpace()};function O(q){const et=y.indexOf(q.inputSource);if(et===-1)return;const _t=S[et];_t!==void 0&&(_t.update(q.inputSource,q.frame,c||o),_t.dispatchEvent({type:q.type,data:q.inputSource}))}function W(){i.removeEventListener("select",O),i.removeEventListener("selectstart",O),i.removeEventListener("selectend",O),i.removeEventListener("squeeze",O),i.removeEventListener("squeezestart",O),i.removeEventListener("squeezeend",O),i.removeEventListener("end",W),i.removeEventListener("inputsourceschange",Y);for(let q=0;q<S.length;q++){const et=y[q];et!==null&&(y[q]=null,S[q].disconnect(et))}C=null,B=null,_.reset(),t.setRenderTarget(p),d=null,f=null,u=null,i=null,b=null,St.stop(),n.isPresenting=!1,t.setPixelRatio(w),t.setSize(R.width,R.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(q){r=q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(q){a=q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(q){c=q},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return u},this.getFrame=function(){return g},this.getSession=function(){return i},this.setSession=async function(q){if(i=q,i!==null){if(p=t.getRenderTarget(),i.addEventListener("select",O),i.addEventListener("selectstart",O),i.addEventListener("selectend",O),i.addEventListener("squeeze",O),i.addEventListener("squeezestart",O),i.addEventListener("squeezeend",O),i.addEventListener("end",W),i.addEventListener("inputsourceschange",Y),m.xrCompatible!==!0&&await e.makeXRCompatible(),w=t.getPixelRatio(),t.getSize(R),i.renderState.layers===void 0){const et={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(i,e,et),i.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),b=new jn(d.framebufferWidth,d.framebufferHeight,{format:sn,type:Sn,colorSpace:t.outputColorSpace,stencilBuffer:m.stencil})}else{let et=null,_t=null,ot=null;m.depth&&(ot=m.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,et=m.stencil?Ui:Ci,_t=m.stencil?Di:Jn);const Ct={colorFormat:e.RGBA8,depthFormat:ot,scaleFactor:r};u=new XRWebGLBinding(i,e),f=u.createProjectionLayer(Ct),i.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),b=new jn(f.textureWidth,f.textureHeight,{format:sn,type:Sn,depthTexture:new $c(f.textureWidth,f.textureHeight,_t,void 0,void 0,void 0,void 0,void 0,void 0,et),stencilBuffer:m.stencil,colorSpace:t.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await i.requestReferenceSpace(a),St.setContext(i),St.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function Y(q){for(let et=0;et<q.removed.length;et++){const _t=q.removed[et],ot=y.indexOf(_t);ot>=0&&(y[ot]=null,S[ot].disconnect(_t))}for(let et=0;et<q.added.length;et++){const _t=q.added[et];let ot=y.indexOf(_t);if(ot===-1){for(let Ut=0;Ut<S.length;Ut++)if(Ut>=y.length){y.push(_t),ot=Ut;break}else if(y[Ut]===null){y[Ut]=_t,ot=Ut;break}if(ot===-1)break}const Ct=S[ot];Ct&&Ct.connect(_t)}}const H=new N,J=new N;function V(q,et,_t){H.setFromMatrixPosition(et.matrixWorld),J.setFromMatrixPosition(_t.matrixWorld);const ot=H.distanceTo(J),Ct=et.projectionMatrix.elements,Ut=_t.projectionMatrix.elements,Gt=Ct[14]/(Ct[10]-1),ce=Ct[14]/(Ct[10]+1),Xt=(Ct[9]+1)/Ct[5],pe=(Ct[9]-1)/Ct[5],I=(Ct[8]-1)/Ct[0],We=(Ut[8]+1)/Ut[0],Ht=Gt*I,Vt=Gt*We,Et=ot/(-I+We),oe=Et*-I;if(et.matrixWorld.decompose(q.position,q.quaternion,q.scale),q.translateX(oe),q.translateZ(Et),q.matrixWorld.compose(q.position,q.quaternion,q.scale),q.matrixWorldInverse.copy(q.matrixWorld).invert(),Ct[10]===-1)q.projectionMatrix.copy(et.projectionMatrix),q.projectionMatrixInverse.copy(et.projectionMatrixInverse);else{const bt=Gt+Et,T=ce+Et,v=Ht-oe,z=Vt+(ot-oe),Z=Xt*ce/T*bt,j=pe*ce/T*bt;q.projectionMatrix.makePerspective(v,z,Z,j,bt,T),q.projectionMatrixInverse.copy(q.projectionMatrix).invert()}}function nt(q,et){et===null?q.matrixWorld.copy(q.matrix):q.matrixWorld.multiplyMatrices(et.matrixWorld,q.matrix),q.matrixWorldInverse.copy(q.matrixWorld).invert()}this.updateCamera=function(q){if(i===null)return;let et=q.near,_t=q.far;_.texture!==null&&(_.depthNear>0&&(et=_.depthNear),_.depthFar>0&&(_t=_.depthFar)),x.near=P.near=A.near=et,x.far=P.far=A.far=_t,(C!==x.near||B!==x.far)&&(i.updateRenderState({depthNear:x.near,depthFar:x.far}),C=x.near,B=x.far),A.layers.mask=q.layers.mask|2,P.layers.mask=q.layers.mask|4,x.layers.mask=A.layers.mask|P.layers.mask;const ot=q.parent,Ct=x.cameras;nt(x,ot);for(let Ut=0;Ut<Ct.length;Ut++)nt(Ct[Ut],ot);Ct.length===2?V(x,A,P):x.projectionMatrix.copy(A.projectionMatrix),ct(q,x,ot)};function ct(q,et,_t){_t===null?q.matrix.copy(et.matrixWorld):(q.matrix.copy(_t.matrixWorld),q.matrix.invert(),q.matrix.multiply(et.matrixWorld)),q.matrix.decompose(q.position,q.quaternion,q.scale),q.updateMatrixWorld(!0),q.projectionMatrix.copy(et.projectionMatrix),q.projectionMatrixInverse.copy(et.projectionMatrixInverse),q.isPerspectiveCamera&&(q.fov=cs*2*Math.atan(1/q.projectionMatrix.elements[5]),q.zoom=1)}this.getCamera=function(){return x},this.getFoveation=function(){if(!(f===null&&d===null))return l},this.setFoveation=function(q){l=q,f!==null&&(f.fixedFoveation=q),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=q)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(x)};let ft=null;function It(q,et){if(h=et.getViewerPose(c||o),g=et,h!==null){const _t=h.views;d!==null&&(t.setRenderTargetFramebuffer(b,d.framebuffer),t.setRenderTarget(b));let ot=!1;_t.length!==x.cameras.length&&(x.cameras.length=0,ot=!0);for(let Ut=0;Ut<_t.length;Ut++){const Gt=_t[Ut];let ce=null;if(d!==null)ce=d.getViewport(Gt);else{const pe=u.getViewSubImage(f,Gt);ce=pe.viewport,Ut===0&&(t.setRenderTargetTextures(b,pe.colorTexture,f.ignoreDepthValues?void 0:pe.depthStencilTexture),t.setRenderTarget(b))}let Xt=E[Ut];Xt===void 0&&(Xt=new $e,Xt.layers.enable(Ut),Xt.viewport=new me,E[Ut]=Xt),Xt.matrix.fromArray(Gt.transform.matrix),Xt.matrix.decompose(Xt.position,Xt.quaternion,Xt.scale),Xt.projectionMatrix.fromArray(Gt.projectionMatrix),Xt.projectionMatrixInverse.copy(Xt.projectionMatrix).invert(),Xt.viewport.set(ce.x,ce.y,ce.width,ce.height),Ut===0&&(x.matrix.copy(Xt.matrix),x.matrix.decompose(x.position,x.quaternion,x.scale)),ot===!0&&x.cameras.push(Xt)}const Ct=i.enabledFeatures;if(Ct&&Ct.includes("depth-sensing")){const Ut=u.getDepthInformation(_t[0]);Ut&&Ut.isValid&&Ut.texture&&_.init(t,Ut,i.renderState)}}for(let _t=0;_t<S.length;_t++){const ot=y[_t],Ct=S[_t];ot!==null&&Ct!==void 0&&Ct.update(ot,et,c||o)}ft&&ft(q,et),et.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:et}),g=null}const St=new ih;St.setAnimationLoop(It),this.setAnimationLoop=function(q){ft=q},this.dispose=function(){}}}const Wn=new En,G0=new se;function H0(s,t){function e(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,Vc(s)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function i(m,p,b,S,y){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(m,p):p.isMeshToonMaterial?(r(m,p),u(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p)):p.isMeshStandardMaterial?(r(m,p),f(m,p),p.isMeshPhysicalMaterial&&d(m,p,y)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),_(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?l(m,p,b,S):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,e(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Oe&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,e(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Oe&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,e(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,e(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);const b=t.get(p),S=b.envMap,y=b.envMapRotation;S&&(m.envMap.value=S,Wn.copy(y),Wn.x*=-1,Wn.y*=-1,Wn.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(Wn.y*=-1,Wn.z*=-1),m.envMapRotation.value.setFromMatrix4(G0.makeRotationFromEuler(Wn)),m.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,b,S){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*b,m.scale.value=S*.5,p.map&&(m.map.value=p.map,e(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function u(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function f(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function d(m,p,b){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Oe&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=b.texture,m.transmissionSamplerSize.value.set(b.width,b.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function _(m,p){const b=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(b.matrixWorld),m.nearDistance.value=b.shadow.camera.near,m.farDistance.value=b.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function V0(s,t,e,n){let i={},r={},o=[];const a=s.getParameter(s.MAX_UNIFORM_BUFFER_BINDINGS);function l(b,S){const y=S.program;n.uniformBlockBinding(b,y)}function c(b,S){let y=i[b.id];y===void 0&&(g(b),y=h(b),i[b.id]=y,b.addEventListener("dispose",m));const R=S.program;n.updateUBOMapping(b,R);const w=t.render.frame;r[b.id]!==w&&(f(b),r[b.id]=w)}function h(b){const S=u();b.__bindingPointIndex=S;const y=s.createBuffer(),R=b.__size,w=b.usage;return s.bindBuffer(s.UNIFORM_BUFFER,y),s.bufferData(s.UNIFORM_BUFFER,R,w),s.bindBuffer(s.UNIFORM_BUFFER,null),s.bindBufferBase(s.UNIFORM_BUFFER,S,y),y}function u(){for(let b=0;b<a;b++)if(o.indexOf(b)===-1)return o.push(b),b;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(b){const S=i[b.id],y=b.uniforms,R=b.__cache;s.bindBuffer(s.UNIFORM_BUFFER,S);for(let w=0,A=y.length;w<A;w++){const P=Array.isArray(y[w])?y[w]:[y[w]];for(let E=0,x=P.length;E<x;E++){const C=P[E];if(d(C,w,E,R)===!0){const B=C.__offset,O=Array.isArray(C.value)?C.value:[C.value];let W=0;for(let Y=0;Y<O.length;Y++){const H=O[Y],J=_(H);typeof H=="number"||typeof H=="boolean"?(C.__data[0]=H,s.bufferSubData(s.UNIFORM_BUFFER,B+W,C.__data)):H.isMatrix3?(C.__data[0]=H.elements[0],C.__data[1]=H.elements[1],C.__data[2]=H.elements[2],C.__data[3]=0,C.__data[4]=H.elements[3],C.__data[5]=H.elements[4],C.__data[6]=H.elements[5],C.__data[7]=0,C.__data[8]=H.elements[6],C.__data[9]=H.elements[7],C.__data[10]=H.elements[8],C.__data[11]=0):(H.toArray(C.__data,W),W+=J.storage/Float32Array.BYTES_PER_ELEMENT)}s.bufferSubData(s.UNIFORM_BUFFER,B,C.__data)}}}s.bindBuffer(s.UNIFORM_BUFFER,null)}function d(b,S,y,R){const w=b.value,A=S+"_"+y;if(R[A]===void 0)return typeof w=="number"||typeof w=="boolean"?R[A]=w:R[A]=w.clone(),!0;{const P=R[A];if(typeof w=="number"||typeof w=="boolean"){if(P!==w)return R[A]=w,!0}else if(P.equals(w)===!1)return P.copy(w),!0}return!1}function g(b){const S=b.uniforms;let y=0;const R=16;for(let A=0,P=S.length;A<P;A++){const E=Array.isArray(S[A])?S[A]:[S[A]];for(let x=0,C=E.length;x<C;x++){const B=E[x],O=Array.isArray(B.value)?B.value:[B.value];for(let W=0,Y=O.length;W<Y;W++){const H=O[W],J=_(H),V=y%R,nt=V%J.boundary,ct=V+nt;y+=nt,ct!==0&&R-ct<J.storage&&(y+=R-ct),B.__data=new Float32Array(J.storage/Float32Array.BYTES_PER_ELEMENT),B.__offset=y,y+=J.storage}}}const w=y%R;return w>0&&(y+=R-w),b.__size=y,b.__cache={},this}function _(b){const S={boundary:0,storage:0};return typeof b=="number"||typeof b=="boolean"?(S.boundary=4,S.storage=4):b.isVector2?(S.boundary=8,S.storage=8):b.isVector3||b.isColor?(S.boundary=16,S.storage=12):b.isVector4?(S.boundary=16,S.storage=16):b.isMatrix3?(S.boundary=48,S.storage=48):b.isMatrix4?(S.boundary=64,S.storage=64):b.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",b),S}function m(b){const S=b.target;S.removeEventListener("dispose",m);const y=o.indexOf(S.__bindingPointIndex);o.splice(y,1),s.deleteBuffer(i[S.id]),delete i[S.id],delete r[S.id]}function p(){for(const b in i)s.deleteBuffer(i[b]);o=[],i={},r={}}return{bind:l,update:c,dispose:p}}class W0{constructor(t={}){const{canvas:e=Wu(),context:n=null,depth:i=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let d;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=n.getContextAttributes().alpha}else d=o;const g=new Uint32Array(4),_=new Int32Array(4);let m=null,p=null;const b=[],S=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=he,this.toneMapping=Un,this.toneMappingExposure=1;const y=this;let R=!1,w=0,A=0,P=null,E=-1,x=null;const C=new me,B=new me;let O=null;const W=new kt(0);let Y=0,H=e.width,J=e.height,V=1,nt=null,ct=null;const ft=new me(0,0,H,J),It=new me(0,0,H,J);let St=!1;const q=new Yc;let et=!1,_t=!1;const ot=new se,Ct=new se,Ut=new N,Gt=new me,ce={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Xt=!1;function pe(){return P===null?V:1}let I=n;function We(M,U){return e.getContext(M,U)}try{const M={alpha:!0,depth:i,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${la}`),e.addEventListener("webglcontextlost",K,!1),e.addEventListener("webglcontextrestored",ht,!1),e.addEventListener("webglcontextcreationerror",lt,!1),I===null){const U="webgl2";if(I=We(U,M),I===null)throw We(U)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(M){throw console.error("THREE.WebGLRenderer: "+M.message),M}let Ht,Vt,Et,oe,bt,T,v,z,Z,j,$,Mt,at,dt,Yt,tt,pt,At,Pt,mt,Wt,Ot,re,D;function st(){Ht=new Qm(I),Ht.init(),Ot=new N0(I,Ht),Vt=new qm(I,Ht,t,Ot),Et=new D0(I,Ht),Vt.reverseDepthBuffer&&f&&Et.buffers.depth.setReversed(!0),oe=new ng(I),bt=new M0,T=new U0(I,Ht,Et,bt,Vt,Ot,oe),v=new Zm(y),z=new jm(y),Z=new cd(I),re=new Xm(I,Z),j=new tg(I,Z,oe,re),$=new sg(I,j,Z,oe),Pt=new ig(I,Vt,T),tt=new $m(bt),Mt=new x0(y,v,z,Ht,Vt,re,tt),at=new H0(y,bt),dt=new S0,Yt=new C0(Ht),At=new Wm(y,v,z,Et,$,d,l),pt=new L0(y,$,Vt),D=new V0(I,oe,Vt,Et),mt=new Ym(I,Ht,oe),Wt=new eg(I,Ht,oe),oe.programs=Mt.programs,y.capabilities=Vt,y.extensions=Ht,y.properties=bt,y.renderLists=dt,y.shadowMap=pt,y.state=Et,y.info=oe}st();const X=new k0(y,I);this.xr=X,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){const M=Ht.get("WEBGL_lose_context");M&&M.loseContext()},this.forceContextRestore=function(){const M=Ht.get("WEBGL_lose_context");M&&M.restoreContext()},this.getPixelRatio=function(){return V},this.setPixelRatio=function(M){M!==void 0&&(V=M,this.setSize(H,J,!1))},this.getSize=function(M){return M.set(H,J)},this.setSize=function(M,U,k=!0){if(X.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}H=M,J=U,e.width=Math.floor(M*V),e.height=Math.floor(U*V),k===!0&&(e.style.width=M+"px",e.style.height=U+"px"),this.setViewport(0,0,M,U)},this.getDrawingBufferSize=function(M){return M.set(H*V,J*V).floor()},this.setDrawingBufferSize=function(M,U,k){H=M,J=U,V=k,e.width=Math.floor(M*k),e.height=Math.floor(U*k),this.setViewport(0,0,M,U)},this.getCurrentViewport=function(M){return M.copy(C)},this.getViewport=function(M){return M.copy(ft)},this.setViewport=function(M,U,k,G){M.isVector4?ft.set(M.x,M.y,M.z,M.w):ft.set(M,U,k,G),Et.viewport(C.copy(ft).multiplyScalar(V).round())},this.getScissor=function(M){return M.copy(It)},this.setScissor=function(M,U,k,G){M.isVector4?It.set(M.x,M.y,M.z,M.w):It.set(M,U,k,G),Et.scissor(B.copy(It).multiplyScalar(V).round())},this.getScissorTest=function(){return St},this.setScissorTest=function(M){Et.setScissorTest(St=M)},this.setOpaqueSort=function(M){nt=M},this.setTransparentSort=function(M){ct=M},this.getClearColor=function(M){return M.copy(At.getClearColor())},this.setClearColor=function(){At.setClearColor.apply(At,arguments)},this.getClearAlpha=function(){return At.getClearAlpha()},this.setClearAlpha=function(){At.setClearAlpha.apply(At,arguments)},this.clear=function(M=!0,U=!0,k=!0){let G=0;if(M){let F=!1;if(P!==null){const Q=P.texture.format;F=Q===ma||Q===pa||Q===da}if(F){const Q=P.texture.type,rt=Q===Sn||Q===Jn||Q===ls||Q===Di||Q===ha||Q===ua,ut=At.getClearColor(),gt=At.getClearAlpha(),Lt=ut.r,Dt=ut.g,Tt=ut.b;rt?(g[0]=Lt,g[1]=Dt,g[2]=Tt,g[3]=gt,I.clearBufferuiv(I.COLOR,0,g)):(_[0]=Lt,_[1]=Dt,_[2]=Tt,_[3]=gt,I.clearBufferiv(I.COLOR,0,_))}else G|=I.COLOR_BUFFER_BIT}U&&(G|=I.DEPTH_BUFFER_BIT),k&&(G|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),I.clear(G)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",K,!1),e.removeEventListener("webglcontextrestored",ht,!1),e.removeEventListener("webglcontextcreationerror",lt,!1),At.dispose(),dt.dispose(),Yt.dispose(),bt.dispose(),v.dispose(),z.dispose(),$.dispose(),re.dispose(),D.dispose(),Mt.dispose(),X.dispose(),X.removeEventListener("sessionstart",Aa),X.removeEventListener("sessionend",Ca),On.stop()};function K(M){M.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),R=!0}function ht(){console.log("THREE.WebGLRenderer: Context Restored."),R=!1;const M=oe.autoReset,U=pt.enabled,k=pt.autoUpdate,G=pt.needsUpdate,F=pt.type;st(),oe.autoReset=M,pt.enabled=U,pt.autoUpdate=k,pt.needsUpdate=G,pt.type=F}function lt(M){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",M.statusMessage)}function Nt(M){const U=M.target;U.removeEventListener("dispose",Nt),fe(U)}function fe(M){we(M),bt.remove(M)}function we(M){const U=bt.get(M).programs;U!==void 0&&(U.forEach(function(k){Mt.releaseProgram(k)}),M.isShaderMaterial&&Mt.releaseShaderCache(M))}this.renderBufferDirect=function(M,U,k,G,F,Q){U===null&&(U=ce);const rt=F.isMesh&&F.matrixWorld.determinant()<0,ut=mh(M,U,k,G,F);Et.setMaterial(G,rt);let gt=k.index,Lt=1;if(G.wireframe===!0){if(gt=j.getWireframeAttribute(k),gt===void 0)return;Lt=2}const Dt=k.drawRange,Tt=k.attributes.position;let qt=Dt.start*Lt,jt=(Dt.start+Dt.count)*Lt;Q!==null&&(qt=Math.max(qt,Q.start*Lt),jt=Math.min(jt,(Q.start+Q.count)*Lt)),gt!==null?(qt=Math.max(qt,0),jt=Math.min(jt,gt.count)):Tt!=null&&(qt=Math.max(qt,0),jt=Math.min(jt,Tt.count));const ge=jt-qt;if(ge<0||ge===1/0)return;re.setup(F,G,ut,k,gt);let de,Kt=mt;if(gt!==null&&(de=Z.get(gt),Kt=Wt,Kt.setIndex(de)),F.isMesh)G.wireframe===!0?(Et.setLineWidth(G.wireframeLinewidth*pe()),Kt.setMode(I.LINES)):Kt.setMode(I.TRIANGLES);else if(F.isLine){let wt=G.linewidth;wt===void 0&&(wt=1),Et.setLineWidth(wt*pe()),F.isLineSegments?Kt.setMode(I.LINES):F.isLineLoop?Kt.setMode(I.LINE_LOOP):Kt.setMode(I.LINE_STRIP)}else F.isPoints?Kt.setMode(I.POINTS):F.isSprite&&Kt.setMode(I.TRIANGLES);if(F.isBatchedMesh)if(F._multiDrawInstances!==null)Kt.renderMultiDrawInstances(F._multiDrawStarts,F._multiDrawCounts,F._multiDrawCount,F._multiDrawInstances);else if(Ht.get("WEBGL_multi_draw"))Kt.renderMultiDraw(F._multiDrawStarts,F._multiDrawCounts,F._multiDrawCount);else{const wt=F._multiDrawStarts,Ee=F._multiDrawCounts,Qt=F._multiDrawCount,Je=gt?Z.get(gt).bytesPerElement:1,ri=bt.get(G).currentProgram.getUniforms();for(let Be=0;Be<Qt;Be++)ri.setValue(I,"_gl_DrawID",Be),Kt.render(wt[Be]/Je,Ee[Be])}else if(F.isInstancedMesh)Kt.renderInstances(qt,ge,F.count);else if(k.isInstancedBufferGeometry){const wt=k._maxInstanceCount!==void 0?k._maxInstanceCount:1/0,Ee=Math.min(k.instanceCount,wt);Kt.renderInstances(qt,ge,Ee)}else Kt.render(qt,ge)};function ee(M,U,k){M.transparent===!0&&M.side===Zt&&M.forceSinglePass===!1?(M.side=Oe,M.needsUpdate=!0,xs(M,U,k),M.side=yn,M.needsUpdate=!0,xs(M,U,k),M.side=Zt):xs(M,U,k)}this.compile=function(M,U,k=null){k===null&&(k=M),p=Yt.get(k),p.init(U),S.push(p),k.traverseVisible(function(F){F.isLight&&F.layers.test(U.layers)&&(p.pushLight(F),F.castShadow&&p.pushShadow(F))}),M!==k&&M.traverseVisible(function(F){F.isLight&&F.layers.test(U.layers)&&(p.pushLight(F),F.castShadow&&p.pushShadow(F))}),p.setupLights();const G=new Set;return M.traverse(function(F){if(!(F.isMesh||F.isPoints||F.isLine||F.isSprite))return;const Q=F.material;if(Q)if(Array.isArray(Q))for(let rt=0;rt<Q.length;rt++){const ut=Q[rt];ee(ut,k,F),G.add(ut)}else ee(Q,k,F),G.add(Q)}),S.pop(),p=null,G},this.compileAsync=function(M,U,k=null){const G=this.compile(M,U,k);return new Promise(F=>{function Q(){if(G.forEach(function(rt){bt.get(rt).currentProgram.isReady()&&G.delete(rt)}),G.size===0){F(M);return}setTimeout(Q,10)}Ht.get("KHR_parallel_shader_compile")!==null?Q():setTimeout(Q,10)})};let Ke=null;function hn(M){Ke&&Ke(M)}function Aa(){On.stop()}function Ca(){On.start()}const On=new ih;On.setAnimationLoop(hn),typeof self<"u"&&On.setContext(self),this.setAnimationLoop=function(M){Ke=M,X.setAnimationLoop(M),M===null?On.stop():On.start()},X.addEventListener("sessionstart",Aa),X.addEventListener("sessionend",Ca),this.render=function(M,U){if(U!==void 0&&U.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(R===!0)return;if(M.matrixWorldAutoUpdate===!0&&M.updateMatrixWorld(),U.parent===null&&U.matrixWorldAutoUpdate===!0&&U.updateMatrixWorld(),X.enabled===!0&&X.isPresenting===!0&&(X.cameraAutoUpdate===!0&&X.updateCamera(U),U=X.getCamera()),M.isScene===!0&&M.onBeforeRender(y,M,U,P),p=Yt.get(M,S.length),p.init(U),S.push(p),Ct.multiplyMatrices(U.projectionMatrix,U.matrixWorldInverse),q.setFromProjectionMatrix(Ct),_t=this.localClippingEnabled,et=tt.init(this.clippingPlanes,_t),m=dt.get(M,b.length),m.init(),b.push(m),X.enabled===!0&&X.isPresenting===!0){const Q=y.xr.getDepthSensingMesh();Q!==null&&vr(Q,U,-1/0,y.sortObjects)}vr(M,U,0,y.sortObjects),m.finish(),y.sortObjects===!0&&m.sort(nt,ct),Xt=X.enabled===!1||X.isPresenting===!1||X.hasDepthSensing()===!1,Xt&&At.addToRenderList(m,M),this.info.render.frame++,et===!0&&tt.beginShadows();const k=p.state.shadowsArray;pt.render(k,M,U),et===!0&&tt.endShadows(),this.info.autoReset===!0&&this.info.reset();const G=m.opaque,F=m.transmissive;if(p.setupLights(),U.isArrayCamera){const Q=U.cameras;if(F.length>0)for(let rt=0,ut=Q.length;rt<ut;rt++){const gt=Q[rt];Pa(G,F,M,gt)}Xt&&At.render(M);for(let rt=0,ut=Q.length;rt<ut;rt++){const gt=Q[rt];Ra(m,M,gt,gt.viewport)}}else F.length>0&&Pa(G,F,M,U),Xt&&At.render(M),Ra(m,M,U);P!==null&&(T.updateMultisampleRenderTarget(P),T.updateRenderTargetMipmap(P)),M.isScene===!0&&M.onAfterRender(y,M,U),re.resetDefaultState(),E=-1,x=null,S.pop(),S.length>0?(p=S[S.length-1],et===!0&&tt.setGlobalState(y.clippingPlanes,p.state.camera)):p=null,b.pop(),b.length>0?m=b[b.length-1]:m=null};function vr(M,U,k,G){if(M.visible===!1)return;if(M.layers.test(U.layers)){if(M.isGroup)k=M.renderOrder;else if(M.isLOD)M.autoUpdate===!0&&M.update(U);else if(M.isLight)p.pushLight(M),M.castShadow&&p.pushShadow(M);else if(M.isSprite){if(!M.frustumCulled||q.intersectsSprite(M)){G&&Gt.setFromMatrixPosition(M.matrixWorld).applyMatrix4(Ct);const rt=$.update(M),ut=M.material;ut.visible&&m.push(M,rt,ut,k,Gt.z,null)}}else if((M.isMesh||M.isLine||M.isPoints)&&(!M.frustumCulled||q.intersectsObject(M))){const rt=$.update(M),ut=M.material;if(G&&(M.boundingSphere!==void 0?(M.boundingSphere===null&&M.computeBoundingSphere(),Gt.copy(M.boundingSphere.center)):(rt.boundingSphere===null&&rt.computeBoundingSphere(),Gt.copy(rt.boundingSphere.center)),Gt.applyMatrix4(M.matrixWorld).applyMatrix4(Ct)),Array.isArray(ut)){const gt=rt.groups;for(let Lt=0,Dt=gt.length;Lt<Dt;Lt++){const Tt=gt[Lt],qt=ut[Tt.materialIndex];qt&&qt.visible&&m.push(M,rt,qt,k,Gt.z,Tt)}}else ut.visible&&m.push(M,rt,ut,k,Gt.z,null)}}const Q=M.children;for(let rt=0,ut=Q.length;rt<ut;rt++)vr(Q[rt],U,k,G)}function Ra(M,U,k,G){const F=M.opaque,Q=M.transmissive,rt=M.transparent;p.setupLightsView(k),et===!0&&tt.setGlobalState(y.clippingPlanes,k),G&&Et.viewport(C.copy(G)),F.length>0&&vs(F,U,k),Q.length>0&&vs(Q,U,k),rt.length>0&&vs(rt,U,k),Et.buffers.depth.setTest(!0),Et.buffers.depth.setMask(!0),Et.buffers.color.setMask(!0),Et.setPolygonOffset(!1)}function Pa(M,U,k,G){if((k.isScene===!0?k.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[G.id]===void 0&&(p.state.transmissionRenderTarget[G.id]=new jn(1,1,{generateMipmaps:!0,type:Ht.has("EXT_color_buffer_half_float")||Ht.has("EXT_color_buffer_float")?ps:Sn,minFilter:vn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Jt.workingColorSpace}));const Q=p.state.transmissionRenderTarget[G.id],rt=G.viewport||C;Q.setSize(rt.z,rt.w);const ut=y.getRenderTarget();y.setRenderTarget(Q),y.getClearColor(W),Y=y.getClearAlpha(),Y<1&&y.setClearColor(16777215,.5),y.clear(),Xt&&At.render(k);const gt=y.toneMapping;y.toneMapping=Un;const Lt=G.viewport;if(G.viewport!==void 0&&(G.viewport=void 0),p.setupLightsView(G),et===!0&&tt.setGlobalState(y.clippingPlanes,G),vs(M,k,G),T.updateMultisampleRenderTarget(Q),T.updateRenderTargetMipmap(Q),Ht.has("WEBGL_multisampled_render_to_texture")===!1){let Dt=!1;for(let Tt=0,qt=U.length;Tt<qt;Tt++){const jt=U[Tt],ge=jt.object,de=jt.geometry,Kt=jt.material,wt=jt.group;if(Kt.side===Zt&&ge.layers.test(G.layers)){const Ee=Kt.side;Kt.side=Oe,Kt.needsUpdate=!0,La(ge,k,G,de,Kt,wt),Kt.side=Ee,Kt.needsUpdate=!0,Dt=!0}}Dt===!0&&(T.updateMultisampleRenderTarget(Q),T.updateRenderTargetMipmap(Q))}y.setRenderTarget(ut),y.setClearColor(W,Y),Lt!==void 0&&(G.viewport=Lt),y.toneMapping=gt}function vs(M,U,k){const G=U.isScene===!0?U.overrideMaterial:null;for(let F=0,Q=M.length;F<Q;F++){const rt=M[F],ut=rt.object,gt=rt.geometry,Lt=G===null?rt.material:G,Dt=rt.group;ut.layers.test(k.layers)&&La(ut,U,k,gt,Lt,Dt)}}function La(M,U,k,G,F,Q){M.onBeforeRender(y,U,k,G,F,Q),M.modelViewMatrix.multiplyMatrices(k.matrixWorldInverse,M.matrixWorld),M.normalMatrix.getNormalMatrix(M.modelViewMatrix),F.onBeforeRender(y,U,k,G,M,Q),F.transparent===!0&&F.side===Zt&&F.forceSinglePass===!1?(F.side=Oe,F.needsUpdate=!0,y.renderBufferDirect(k,U,G,F,M,Q),F.side=yn,F.needsUpdate=!0,y.renderBufferDirect(k,U,G,F,M,Q),F.side=Zt):y.renderBufferDirect(k,U,G,F,M,Q),M.onAfterRender(y,U,k,G,F,Q)}function xs(M,U,k){U.isScene!==!0&&(U=ce);const G=bt.get(M),F=p.state.lights,Q=p.state.shadowsArray,rt=F.state.version,ut=Mt.getParameters(M,F.state,Q,U,k),gt=Mt.getProgramCacheKey(ut);let Lt=G.programs;G.environment=M.isMeshStandardMaterial?U.environment:null,G.fog=U.fog,G.envMap=(M.isMeshStandardMaterial?z:v).get(M.envMap||G.environment),G.envMapRotation=G.environment!==null&&M.envMap===null?U.environmentRotation:M.envMapRotation,Lt===void 0&&(M.addEventListener("dispose",Nt),Lt=new Map,G.programs=Lt);let Dt=Lt.get(gt);if(Dt!==void 0){if(G.currentProgram===Dt&&G.lightsStateVersion===rt)return Da(M,ut),Dt}else ut.uniforms=Mt.getUniforms(M),M.onBeforeCompile(ut,y),Dt=Mt.acquireProgram(ut,gt),Lt.set(gt,Dt),G.uniforms=ut.uniforms;const Tt=G.uniforms;return(!M.isShaderMaterial&&!M.isRawShaderMaterial||M.clipping===!0)&&(Tt.clippingPlanes=tt.uniform),Da(M,ut),G.needsLights=_h(M),G.lightsStateVersion=rt,G.needsLights&&(Tt.ambientLightColor.value=F.state.ambient,Tt.lightProbe.value=F.state.probe,Tt.directionalLights.value=F.state.directional,Tt.directionalLightShadows.value=F.state.directionalShadow,Tt.spotLights.value=F.state.spot,Tt.spotLightShadows.value=F.state.spotShadow,Tt.rectAreaLights.value=F.state.rectArea,Tt.ltc_1.value=F.state.rectAreaLTC1,Tt.ltc_2.value=F.state.rectAreaLTC2,Tt.pointLights.value=F.state.point,Tt.pointLightShadows.value=F.state.pointShadow,Tt.hemisphereLights.value=F.state.hemi,Tt.directionalShadowMap.value=F.state.directionalShadowMap,Tt.directionalShadowMatrix.value=F.state.directionalShadowMatrix,Tt.spotShadowMap.value=F.state.spotShadowMap,Tt.spotLightMatrix.value=F.state.spotLightMatrix,Tt.spotLightMap.value=F.state.spotLightMap,Tt.pointShadowMap.value=F.state.pointShadowMap,Tt.pointShadowMatrix.value=F.state.pointShadowMatrix),G.currentProgram=Dt,G.uniformsList=null,Dt}function Ia(M){if(M.uniformsList===null){const U=M.currentProgram.getUniforms();M.uniformsList=sr.seqWithValue(U.seq,M.uniforms)}return M.uniformsList}function Da(M,U){const k=bt.get(M);k.outputColorSpace=U.outputColorSpace,k.batching=U.batching,k.batchingColor=U.batchingColor,k.instancing=U.instancing,k.instancingColor=U.instancingColor,k.instancingMorph=U.instancingMorph,k.skinning=U.skinning,k.morphTargets=U.morphTargets,k.morphNormals=U.morphNormals,k.morphColors=U.morphColors,k.morphTargetsCount=U.morphTargetsCount,k.numClippingPlanes=U.numClippingPlanes,k.numIntersection=U.numClipIntersection,k.vertexAlphas=U.vertexAlphas,k.vertexTangents=U.vertexTangents,k.toneMapping=U.toneMapping}function mh(M,U,k,G,F){U.isScene!==!0&&(U=ce),T.resetTextureUnits();const Q=U.fog,rt=G.isMeshStandardMaterial?U.environment:null,ut=P===null?y.outputColorSpace:P.isXRRenderTarget===!0?P.texture.colorSpace:Ni,gt=(G.isMeshStandardMaterial?z:v).get(G.envMap||rt),Lt=G.vertexColors===!0&&!!k.attributes.color&&k.attributes.color.itemSize===4,Dt=!!k.attributes.tangent&&(!!G.normalMap||G.anisotropy>0),Tt=!!k.morphAttributes.position,qt=!!k.morphAttributes.normal,jt=!!k.morphAttributes.color;let ge=Un;G.toneMapped&&(P===null||P.isXRRenderTarget===!0)&&(ge=y.toneMapping);const de=k.morphAttributes.position||k.morphAttributes.normal||k.morphAttributes.color,Kt=de!==void 0?de.length:0,wt=bt.get(G),Ee=p.state.lights;if(et===!0&&(_t===!0||M!==x)){const Re=M===x&&G.id===E;tt.setState(G,M,Re)}let Qt=!1;G.version===wt.__version?(wt.needsLights&&wt.lightsStateVersion!==Ee.state.version||wt.outputColorSpace!==ut||F.isBatchedMesh&&wt.batching===!1||!F.isBatchedMesh&&wt.batching===!0||F.isBatchedMesh&&wt.batchingColor===!0&&F.colorTexture===null||F.isBatchedMesh&&wt.batchingColor===!1&&F.colorTexture!==null||F.isInstancedMesh&&wt.instancing===!1||!F.isInstancedMesh&&wt.instancing===!0||F.isSkinnedMesh&&wt.skinning===!1||!F.isSkinnedMesh&&wt.skinning===!0||F.isInstancedMesh&&wt.instancingColor===!0&&F.instanceColor===null||F.isInstancedMesh&&wt.instancingColor===!1&&F.instanceColor!==null||F.isInstancedMesh&&wt.instancingMorph===!0&&F.morphTexture===null||F.isInstancedMesh&&wt.instancingMorph===!1&&F.morphTexture!==null||wt.envMap!==gt||G.fog===!0&&wt.fog!==Q||wt.numClippingPlanes!==void 0&&(wt.numClippingPlanes!==tt.numPlanes||wt.numIntersection!==tt.numIntersection)||wt.vertexAlphas!==Lt||wt.vertexTangents!==Dt||wt.morphTargets!==Tt||wt.morphNormals!==qt||wt.morphColors!==jt||wt.toneMapping!==ge||wt.morphTargetsCount!==Kt)&&(Qt=!0):(Qt=!0,wt.__version=G.version);let Je=wt.currentProgram;Qt===!0&&(Je=xs(G,U,F));let ri=!1,Be=!1,Gi=!1;const le=Je.getUniforms(),Xe=wt.uniforms;if(Et.useProgram(Je.program)&&(ri=!0,Be=!0,Gi=!0),G.id!==E&&(E=G.id,Be=!0),ri||x!==M){Et.buffers.depth.getReversed()?(ot.copy(M.projectionMatrix),Yu(ot),qu(ot),le.setValue(I,"projectionMatrix",ot)):le.setValue(I,"projectionMatrix",M.projectionMatrix),le.setValue(I,"viewMatrix",M.matrixWorldInverse);const Ue=le.map.cameraPosition;Ue!==void 0&&Ue.setValue(I,Ut.setFromMatrixPosition(M.matrixWorld)),Vt.logarithmicDepthBuffer&&le.setValue(I,"logDepthBufFC",2/(Math.log(M.far+1)/Math.LN2)),(G.isMeshPhongMaterial||G.isMeshToonMaterial||G.isMeshLambertMaterial||G.isMeshBasicMaterial||G.isMeshStandardMaterial||G.isShaderMaterial)&&le.setValue(I,"isOrthographic",M.isOrthographicCamera===!0),x!==M&&(x=M,Be=!0,Gi=!0)}if(F.isSkinnedMesh){le.setOptional(I,F,"bindMatrix"),le.setOptional(I,F,"bindMatrixInverse");const Re=F.skeleton;Re&&(Re.boneTexture===null&&Re.computeBoneTexture(),le.setValue(I,"boneTexture",Re.boneTexture,T))}F.isBatchedMesh&&(le.setOptional(I,F,"batchingTexture"),le.setValue(I,"batchingTexture",F._matricesTexture,T),le.setOptional(I,F,"batchingIdTexture"),le.setValue(I,"batchingIdTexture",F._indirectTexture,T),le.setOptional(I,F,"batchingColorTexture"),F._colorsTexture!==null&&le.setValue(I,"batchingColorTexture",F._colorsTexture,T));const Ye=k.morphAttributes;if((Ye.position!==void 0||Ye.normal!==void 0||Ye.color!==void 0)&&Pt.update(F,k,Je),(Be||wt.receiveShadow!==F.receiveShadow)&&(wt.receiveShadow=F.receiveShadow,le.setValue(I,"receiveShadow",F.receiveShadow)),G.isMeshGouraudMaterial&&G.envMap!==null&&(Xe.envMap.value=gt,Xe.flipEnvMap.value=gt.isCubeTexture&&gt.isRenderTargetTexture===!1?-1:1),G.isMeshStandardMaterial&&G.envMap===null&&U.environment!==null&&(Xe.envMapIntensity.value=U.environmentIntensity),Be&&(le.setValue(I,"toneMappingExposure",y.toneMappingExposure),wt.needsLights&&gh(Xe,Gi),Q&&G.fog===!0&&at.refreshFogUniforms(Xe,Q),at.refreshMaterialUniforms(Xe,G,V,J,p.state.transmissionRenderTarget[M.id]),sr.upload(I,Ia(wt),Xe,T)),G.isShaderMaterial&&G.uniformsNeedUpdate===!0&&(sr.upload(I,Ia(wt),Xe,T),G.uniformsNeedUpdate=!1),G.isSpriteMaterial&&le.setValue(I,"center",F.center),le.setValue(I,"modelViewMatrix",F.modelViewMatrix),le.setValue(I,"normalMatrix",F.normalMatrix),le.setValue(I,"modelMatrix",F.matrixWorld),G.isShaderMaterial||G.isRawShaderMaterial){const Re=G.uniformsGroups;for(let Ue=0,xr=Re.length;Ue<xr;Ue++){const zn=Re[Ue];D.update(zn,Je),D.bind(zn,Je)}}return Je}function gh(M,U){M.ambientLightColor.needsUpdate=U,M.lightProbe.needsUpdate=U,M.directionalLights.needsUpdate=U,M.directionalLightShadows.needsUpdate=U,M.pointLights.needsUpdate=U,M.pointLightShadows.needsUpdate=U,M.spotLights.needsUpdate=U,M.spotLightShadows.needsUpdate=U,M.rectAreaLights.needsUpdate=U,M.hemisphereLights.needsUpdate=U}function _h(M){return M.isMeshLambertMaterial||M.isMeshToonMaterial||M.isMeshPhongMaterial||M.isMeshStandardMaterial||M.isShadowMaterial||M.isShaderMaterial&&M.lights===!0}this.getActiveCubeFace=function(){return w},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return P},this.setRenderTargetTextures=function(M,U,k){bt.get(M.texture).__webglTexture=U,bt.get(M.depthTexture).__webglTexture=k;const G=bt.get(M);G.__hasExternalTextures=!0,G.__autoAllocateDepthBuffer=k===void 0,G.__autoAllocateDepthBuffer||Ht.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),G.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(M,U){const k=bt.get(M);k.__webglFramebuffer=U,k.__useDefaultFramebuffer=U===void 0},this.setRenderTarget=function(M,U=0,k=0){P=M,w=U,A=k;let G=!0,F=null,Q=!1,rt=!1;if(M){const gt=bt.get(M);if(gt.__useDefaultFramebuffer!==void 0)Et.bindFramebuffer(I.FRAMEBUFFER,null),G=!1;else if(gt.__webglFramebuffer===void 0)T.setupRenderTarget(M);else if(gt.__hasExternalTextures)T.rebindTextures(M,bt.get(M.texture).__webglTexture,bt.get(M.depthTexture).__webglTexture);else if(M.depthBuffer){const Tt=M.depthTexture;if(gt.__boundDepthTexture!==Tt){if(Tt!==null&&bt.has(Tt)&&(M.width!==Tt.image.width||M.height!==Tt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");T.setupDepthRenderbuffer(M)}}const Lt=M.texture;(Lt.isData3DTexture||Lt.isDataArrayTexture||Lt.isCompressedArrayTexture)&&(rt=!0);const Dt=bt.get(M).__webglFramebuffer;M.isWebGLCubeRenderTarget?(Array.isArray(Dt[U])?F=Dt[U][k]:F=Dt[U],Q=!0):M.samples>0&&T.useMultisampledRTT(M)===!1?F=bt.get(M).__webglMultisampledFramebuffer:Array.isArray(Dt)?F=Dt[k]:F=Dt,C.copy(M.viewport),B.copy(M.scissor),O=M.scissorTest}else C.copy(ft).multiplyScalar(V).floor(),B.copy(It).multiplyScalar(V).floor(),O=St;if(Et.bindFramebuffer(I.FRAMEBUFFER,F)&&G&&Et.drawBuffers(M,F),Et.viewport(C),Et.scissor(B),Et.setScissorTest(O),Q){const gt=bt.get(M.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+U,gt.__webglTexture,k)}else if(rt){const gt=bt.get(M.texture),Lt=U||0;I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,gt.__webglTexture,k||0,Lt)}E=-1},this.readRenderTargetPixels=function(M,U,k,G,F,Q,rt){if(!(M&&M.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let ut=bt.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&rt!==void 0&&(ut=ut[rt]),ut){Et.bindFramebuffer(I.FRAMEBUFFER,ut);try{const gt=M.texture,Lt=gt.format,Dt=gt.type;if(!Vt.textureFormatReadable(Lt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Vt.textureTypeReadable(Dt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}U>=0&&U<=M.width-G&&k>=0&&k<=M.height-F&&I.readPixels(U,k,G,F,Ot.convert(Lt),Ot.convert(Dt),Q)}finally{const gt=P!==null?bt.get(P).__webglFramebuffer:null;Et.bindFramebuffer(I.FRAMEBUFFER,gt)}}},this.readRenderTargetPixelsAsync=async function(M,U,k,G,F,Q,rt){if(!(M&&M.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let ut=bt.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&rt!==void 0&&(ut=ut[rt]),ut){const gt=M.texture,Lt=gt.format,Dt=gt.type;if(!Vt.textureFormatReadable(Lt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Vt.textureTypeReadable(Dt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(U>=0&&U<=M.width-G&&k>=0&&k<=M.height-F){Et.bindFramebuffer(I.FRAMEBUFFER,ut);const Tt=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,Tt),I.bufferData(I.PIXEL_PACK_BUFFER,Q.byteLength,I.STREAM_READ),I.readPixels(U,k,G,F,Ot.convert(Lt),Ot.convert(Dt),0);const qt=P!==null?bt.get(P).__webglFramebuffer:null;Et.bindFramebuffer(I.FRAMEBUFFER,qt);const jt=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await Xu(I,jt,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,Tt),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,Q),I.deleteBuffer(Tt),I.deleteSync(jt),Q}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(M,U=null,k=0){M.isTexture!==!0&&(Ei("WebGLRenderer: copyFramebufferToTexture function signature has changed."),U=arguments[0]||null,M=arguments[1]);const G=Math.pow(2,-k),F=Math.floor(M.image.width*G),Q=Math.floor(M.image.height*G),rt=U!==null?U.x:0,ut=U!==null?U.y:0;T.setTexture2D(M,0),I.copyTexSubImage2D(I.TEXTURE_2D,k,0,0,rt,ut,F,Q),Et.unbindTexture()};const vh=I.createFramebuffer(),xh=I.createFramebuffer();this.copyTextureToTexture=function(M,U,k=null,G=null,F=0,Q=null){M.isTexture!==!0&&(Ei("WebGLRenderer: copyTextureToTexture function signature has changed."),G=arguments[0]||null,M=arguments[1],U=arguments[2],Q=arguments[3]||0,k=null),Q===null&&(F!==0?(Ei("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),Q=F,F=0):Q=0);let rt,ut,gt,Lt,Dt,Tt,qt,jt,ge;const de=M.isCompressedTexture?M.mipmaps[Q]:M.image;if(k!==null)rt=k.max.x-k.min.x,ut=k.max.y-k.min.y,gt=k.isBox3?k.max.z-k.min.z:1,Lt=k.min.x,Dt=k.min.y,Tt=k.isBox3?k.min.z:0;else{const Ye=Math.pow(2,-F);rt=Math.floor(de.width*Ye),ut=Math.floor(de.height*Ye),M.isDataArrayTexture?gt=de.depth:M.isData3DTexture?gt=Math.floor(de.depth*Ye):gt=1,Lt=0,Dt=0,Tt=0}G!==null?(qt=G.x,jt=G.y,ge=G.z):(qt=0,jt=0,ge=0);const Kt=Ot.convert(U.format),wt=Ot.convert(U.type);let Ee;U.isData3DTexture?(T.setTexture3D(U,0),Ee=I.TEXTURE_3D):U.isDataArrayTexture||U.isCompressedArrayTexture?(T.setTexture2DArray(U,0),Ee=I.TEXTURE_2D_ARRAY):(T.setTexture2D(U,0),Ee=I.TEXTURE_2D),I.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,U.flipY),I.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,U.premultiplyAlpha),I.pixelStorei(I.UNPACK_ALIGNMENT,U.unpackAlignment);const Qt=I.getParameter(I.UNPACK_ROW_LENGTH),Je=I.getParameter(I.UNPACK_IMAGE_HEIGHT),ri=I.getParameter(I.UNPACK_SKIP_PIXELS),Be=I.getParameter(I.UNPACK_SKIP_ROWS),Gi=I.getParameter(I.UNPACK_SKIP_IMAGES);I.pixelStorei(I.UNPACK_ROW_LENGTH,de.width),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,de.height),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Lt),I.pixelStorei(I.UNPACK_SKIP_ROWS,Dt),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Tt);const le=M.isDataArrayTexture||M.isData3DTexture,Xe=U.isDataArrayTexture||U.isData3DTexture;if(M.isDepthTexture){const Ye=bt.get(M),Re=bt.get(U),Ue=bt.get(Ye.__renderTarget),xr=bt.get(Re.__renderTarget);Et.bindFramebuffer(I.READ_FRAMEBUFFER,Ue.__webglFramebuffer),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,xr.__webglFramebuffer);for(let zn=0;zn<gt;zn++)le&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,bt.get(M).__webglTexture,F,Tt+zn),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,bt.get(U).__webglTexture,Q,ge+zn)),I.blitFramebuffer(Lt,Dt,rt,ut,qt,jt,rt,ut,I.DEPTH_BUFFER_BIT,I.NEAREST);Et.bindFramebuffer(I.READ_FRAMEBUFFER,null),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(F!==0||M.isRenderTargetTexture||bt.has(M)){const Ye=bt.get(M),Re=bt.get(U);Et.bindFramebuffer(I.READ_FRAMEBUFFER,vh),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,xh);for(let Ue=0;Ue<gt;Ue++)le?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Ye.__webglTexture,F,Tt+Ue):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Ye.__webglTexture,F),Xe?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Re.__webglTexture,Q,ge+Ue):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Re.__webglTexture,Q),F!==0?I.blitFramebuffer(Lt,Dt,rt,ut,qt,jt,rt,ut,I.COLOR_BUFFER_BIT,I.NEAREST):Xe?I.copyTexSubImage3D(Ee,Q,qt,jt,ge+Ue,Lt,Dt,rt,ut):I.copyTexSubImage2D(Ee,Q,qt,jt,Lt,Dt,rt,ut);Et.bindFramebuffer(I.READ_FRAMEBUFFER,null),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else Xe?M.isDataTexture||M.isData3DTexture?I.texSubImage3D(Ee,Q,qt,jt,ge,rt,ut,gt,Kt,wt,de.data):U.isCompressedArrayTexture?I.compressedTexSubImage3D(Ee,Q,qt,jt,ge,rt,ut,gt,Kt,de.data):I.texSubImage3D(Ee,Q,qt,jt,ge,rt,ut,gt,Kt,wt,de):M.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,Q,qt,jt,rt,ut,Kt,wt,de.data):M.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,Q,qt,jt,de.width,de.height,Kt,de.data):I.texSubImage2D(I.TEXTURE_2D,Q,qt,jt,rt,ut,Kt,wt,de);I.pixelStorei(I.UNPACK_ROW_LENGTH,Qt),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,Je),I.pixelStorei(I.UNPACK_SKIP_PIXELS,ri),I.pixelStorei(I.UNPACK_SKIP_ROWS,Be),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Gi),Q===0&&U.generateMipmaps&&I.generateMipmap(Ee),Et.unbindTexture()},this.copyTextureToTexture3D=function(M,U,k=null,G=null,F=0){return M.isTexture!==!0&&(Ei("WebGLRenderer: copyTextureToTexture3D function signature has changed."),k=arguments[0]||null,G=arguments[1]||null,M=arguments[2],U=arguments[3],F=arguments[4]||0),Ei('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(M,U,k,G,F)},this.initRenderTarget=function(M){bt.get(M).__webglFramebuffer===void 0&&T.setupRenderTarget(M)},this.initTexture=function(M){M.isCubeTexture?T.setTextureCube(M,0):M.isData3DTexture?T.setTexture3D(M,0):M.isDataArrayTexture||M.isCompressedArrayTexture?T.setTexture2DArray(M,0):T.setTexture2D(M,0),Et.unbindTexture()},this.resetState=function(){w=0,A=0,P=null,Et.reset(),re.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return xn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorspace=Jt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Jt._getUnpackColorSpace()}}const X0="#ff1f8f",Y0=.2,q0=1.2,$0=3,qs=.3,Z0=2.54,Ql=[16740277,16748487,16757721],K0=10,J0=.18,j0=1.5,Q0=1.35;let oo=null,$s=null,Zs=null;function tc(s){s.beginPath(),s.moveTo(0,40),s.bezierCurveTo(-16,27,-50,6,-50,-18),s.bezierCurveTo(-50,-34,-38,-43,-25,-43),s.bezierCurveTo(-13,-43,-4,-35,0,-25),s.bezierCurveTo(4,-35,13,-43,25,-43),s.bezierCurveTo(38,-43,50,-34,50,-18),s.bezierCurveTo(50,6,16,27,0,40),s.closePath()}function ec(){if(oo||(oo=new Ie(1,1)),!$s){const s=document.createElement("canvas");s.width=256,s.height=256;const t=s.getContext("2d");if(t){t.save(),t.translate(128,130),t.scale(2,2),t.lineJoin="round",t.lineCap="round",t.strokeStyle=X0;for(const[e,n]of[[9,.16],[5,.32],[2.2,1]])t.globalAlpha=n,t.lineWidth=e,tc(t),t.stroke();t.restore()}$s=new Qn(s),$s.colorSpace=he}if(!Zs){const s=document.createElement("canvas");s.width=64,s.height=64;const t=s.getContext("2d");t&&(t.save(),t.translate(32,33),t.scale(.56,.56),t.fillStyle="#ffffff",tc(t),t.fill(),t.restore()),Zs=new Qn(s),Zs.colorSpace=he}return{plane:oo,ringTex:$s,miniTex:Zs}}class t_{constructor(){L(this,"group",new Kn);L(this,"rings",[]);L(this,"minis",[]);L(this,"cooldown",0);L(this,"spawned",0);L(this,"miniCooldown",0);L(this,"miniSpawned",0)}restart(){this.cooldown=0,this.spawned=0,this.miniCooldown=0,this.miniSpawned=0}update(t,e){e?this.spawned<$0&&(this.cooldown-=t,this.cooldown<=0&&(this.cooldown=Y0,this.spawned+=1,this.spawnRing())):this.restart(),e&&this.miniSpawned<K0&&(this.miniCooldown-=t,this.miniCooldown<=0&&(this.miniCooldown=J0,this.spawnMini()));for(const n of this.rings){if(!n.active)continue;n.age+=t;const i=n.age/q0;if(i>=1){n.active=!1,n.mesh.visible=!1;continue}const r=1-(1-i)*(1-i),o=qs+(Z0-qs)*r;n.mesh.scale.set(o,o,1),n.mat.opacity=Math.pow(1-i,1.4)}for(const n of this.minis){if(!n.active)continue;n.age+=t;const i=n.age/j0;if(i>=1){n.active=!1,n.mesh.visible=!1;continue}const r=Math.sin(n.age*4.5+n.phase);n.mesh.position.set(n.x+r*.14,n.y+Q0*i,.06),n.mesh.rotation.z=-r*.25;const o=n.size*(.7+.3*Math.min(1,i*4));n.mesh.scale.set(o,o,1),n.mat.opacity=Math.min(1,i*6)*(1-i*i)}}spawnRing(){let t=this.rings.find(e=>!e.active);if(!t){const{plane:e,ringTex:n}=ec(),i=new Rt({map:n,transparent:!0,depthWrite:!1,side:Zt}),r=new yt(e,i);r.position.set(0,0,-.06),t={mesh:r,mat:i,age:0,active:!1},this.rings.push(t),this.group.add(r)}t.age=0,t.active=!0,t.mesh.scale.set(qs,qs,1),t.mat.opacity=1,t.mesh.visible=!0,t.mesh.renderOrder=10+this.spawned}spawnMini(){let t=this.minis.find(n=>!n.active);if(!t){const{plane:n,miniTex:i}=ec(),r=new Rt({map:i,transparent:!0,depthWrite:!1,side:Zt}),o=new yt(n,r);o.position.set(0,0,.06),o.renderOrder=30,t={mesh:o,mat:r,age:0,active:!1,x:0,y:0,size:0,phase:0},this.minis.push(t),this.group.add(o)}const e=this.miniSpawned%2===0?-1:1;this.miniSpawned+=1,t.age=0,t.active=!0,t.x=e*(.12+Math.random()*.45),t.y=-(.22+Math.random()*.38),t.size=.16+Math.random()*.12,t.phase=Math.random()*Math.PI*2,t.mat.color.setHex(Ql[Math.floor(Math.random()*Ql.length)]),t.mat.opacity=0,t.mesh.position.set(t.x,t.y,.06),t.mesh.visible=!0}dispose(){this.group.removeFromParent();for(const t of this.rings)t.mat.dispose();for(const t of this.minis)t.mat.dispose();this.rings=[],this.minis=[]}}const Ve="#17141c",e_="#6fae4f";function wa(s){let t=s>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function ra(s,t){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=s,e.height=t;const n=e.getContext("2d");return n?{canvas:e,ctx:n}:null}function _s(s,t=!1){const e=new Qn(s);return e.colorSpace=he,e.magFilter=ae,e.minFilter=ae,e.generateMipmaps=!1,t&&(e.wrapS=Ze,e.wrapT=Ze),e.needsUpdate=!0,e}function n_(s,t,e){const n=s.getImageData(0,0,t,e),i=n.data;for(let r=3;r<i.length;r+=4)i[r]=i[r]>=110?255:0;s.putImageData(n,0,0)}function _r(s,t,e,n){const i=ra(s/e,t/e),r=ra(s,t);return!i||!r?null:(n(i.ctx,s/e,t/e),n_(i.ctx,s/e,t/e),r.ctx.imageSmoothingEnabled=!1,r.ctx.drawImage(i.canvas,0,0,s,t),r.canvas)}function vt(s,t,e,n,i,r){s.fillStyle=t,s.fillRect(e,n,i,r)}function Qi(s,t){const e=parseInt(s.slice(1),16),n=a=>Math.max(0,Math.min(255,Math.round(t<0?a*(1+t):a+(255-a)*t))),i=n(e>>16&255),r=n(e>>8&255),o=n(e&255);return`#${(1<<24|i<<16|r<<8|o).toString(16).slice(1)}`}function i_(){const s=ra(128,128);if(!s)return null;const{ctx:t}=s,e=wa(31281);t.fillStyle="#7fb65a",t.fillRect(0,0,128,128);for(let i=0;i<16;i++)for(let r=0;r<16;r++){const o=Math.floor(e()*20);t.fillStyle=`rgb(${112+o},${176+o},${86+(o>>1)})`,t.fillRect(r*8,i*8,8,8)}for(let i=0;i<46;i++){const r=2+Math.floor(e()*122),o=2+Math.floor(e()*122);t.fillStyle=e()>.5?"#5f9a43":"#9bd070",t.fillRect(r,o,1,3),t.fillRect(r+2,o+1,1,2)}const n=["#fff3b8","#f7c6d9","#ffffff"];for(let i=0;i<7;i++){const r=3+Math.floor(e()*120),o=3+Math.floor(e()*120);t.fillStyle=n[i%n.length],t.fillRect(r,o,2,2),t.fillStyle="#e6a93a",t.fillRect(r,o,1,1)}return _s(s.canvas,!0)}function s_(){const s=_r(512,128,2,(t,e,n)=>{const i=wa(20937);for(let o=0;o<n;o++){const a=o/n;t.fillStyle=`rgb(${Math.round(150+a*70)},${Math.round(204+a*34)},${Math.round(244-a*20)})`,t.fillRect(0,o,e,1)}for(let o=0;o<6;o++){const a=Math.floor(i()*e),l=6+Math.floor(i()*22);for(let c=0;c<4;c++)vt(t,"rgba(255,255,255,0.8)",a+c*6-6,l+c%2*-2,12,4)}for(let o=0;o<e;o++){const a=n*.52+Math.sin(o*.045)*6+Math.sin(o*.11)*3;vt(t,"#8fc572",o,Math.floor(a),1,n)}for(let o=0;o<e;o++){const a=n*.66+Math.sin(o*.07+1.3)*5;vt(t,"#6fae4f",o,Math.floor(a),1,n)}const r=n-26;vt(t,Ve,0,r+6,e,1),vt(t,"#b88a56",0,r+7,e,3),vt(t,Ve,0,r+15,e,1),vt(t,"#b88a56",0,r+16,e,3);for(let o=4;o<e;o+=22)vt(t,Ve,o-1,r,8,26),vt(t,"#d2a56e",o,r+1,6,24),vt(t,"#8a6238",o+4,r+1,2,24)});return s?_s(s):null}function r_(){const s=_r(128,160,2,(t,e,n)=>{for(const i of[8,e-18])vt(t,Ve,i-1,13,12,n-12),vt(t,"#9a6a38",i,14,10,n-14),vt(t,"#c99a5e",i+2,16,2,n-20),vt(t,"#5e3b1e",i+7,16,2,n-20);vt(t,Ve,3,7,e-6,15),vt(t,"#a97a44",4,8,e-8,13),vt(t,"#d7b27a",8,10,e-16,2),vt(t,Ve,e/2-12,21,1,8),vt(t,Ve,e/2+11,21,1,8),vt(t,Ve,e/2-21,28,42,22),vt(t,"#ead7a5",e/2-20,29,40,20),vt(t,"#4f8f46",e/2-3,40,6,6),vt(t,"#7fbf5c",e/2-8,35,6,5),vt(t,"#7fbf5c",e/2+2,33,6,5),vt(t,"#7a4e26",e/2-1,44,2,4),vt(t,"#ffcf6a",e/2-28,22,3,5),vt(t,"#ffcf6a",e/2+25,22,3,5)});return s?_s(s):null}function nc(s){const t=_r(64,64,2,(e,n,i)=>{const r=wa(s?11153:27652),o=s?"#6b4528":"#9a7a4e";if(vt(e,Qi(o,-.45),0,0,n,i),vt(e,o,1,1,n-2,i-2),s)for(let a=4;a<i-3;a+=6)vt(e,"#4d2f18",3,a,n-6,2),vt(e,"#85603b",3,a+2,n-6,1);else{for(let a=0;a<22;a++){const l=2+Math.floor(r()*(n-5)),c=2+Math.floor(r()*(i-5));vt(e,r()>.5?"#b09468":"#82663f",l,c,2,1)}for(let a=0;a<5;a++){const l=3+Math.floor(r()*(n-8)),c=3+Math.floor(r()*(i-8));vt(e,"#5f9a43",l,c,1,3),vt(e,"#7fbf5c",l+1,c+1,1,2)}}});return t?_s(t):null}function o_(s,t){const e=_r(64,80,2,(n,i,r)=>{const o=i>>1,a=r-4;vt(n,"rgba(60,36,18,0.55)",o-11,a,22,3);const l=s==="crop_withered"?"#8a7a4a":s==="crop_needs_water"?"#7aa04a":"#4f9a46",c=s==="crop_withered"?"#b59f66":s==="crop_needs_water"?"#9bbd5c":"#7fcf62",h=Qi(c,-.3),u=s==="crop_withered"?5:s==="crop_needs_water"?3:0;vt(n,Ve,o-2,a-22,4,22),vt(n,l,o-1,a-22,2,22);for(const f of[-1,1]){const d=o+f*5,g=a-14+u;vt(n,Ve,d-4+(f>0,0),g-1,10,7),vt(n,c,d-3,g,8,5),vt(n,h,d-3,g+3,8,2)}if(vt(n,Ve,o-4,a-27+u,9,7),vt(n,c,o-3,a-26+u,7,5),s==="crop_ready"){const f=Qi(t,.45),d=Qi(t,-.35);for(const[g,_]of[[o-9,a-20],[o+3,a-22],[o-3,a-32]])vt(n,Ve,g-1,_-1,9,9),vt(n,t,g,_,7,7),vt(n,d,g,_+5,7,2),vt(n,f,g+1,_+1,2,2);vt(n,"#fff8c8",o+12,a-36,1,5),vt(n,"#fff8c8",o+10,a-34,5,1)}else s==="crop_growing"?(vt(n,t,o-1,a-30,3,3),vt(n,Qi(t,.4),o-1,a-30,1,1)):s==="crop_needs_water"?(vt(n,Ve,o-4,a-46,9,11),vt(n,"#e8f3ff",o-3,a-45,7,9),vt(n,"#4a9ee8",o-2,a-42,5,5),vt(n,"#4a9ee8",o-1,a-44,3,2),vt(n,"#ffffff",o-1,a-41,1,2)):(vt(n,"#6b5a36",o-7,a-3,14,2),vt(n,"#d8cfae",o-5,a-31,1,4))});return e?_s(e):null}const a_=["crop_growing","crop_needs_water","crop_withered","crop_ready"];function lh(s){const[t,e]=s.split(":");switch(t){case"farm_floor":return i_();case"farm_wall":return s_();case"farm_exit_gate":return r_();case"soil_untilled":return nc(!1);case"soil_tilled":return nc(!0);default:if(a_.includes(t)){const n=e&&wi(e)?Zn[e].color:e_;return o_(t,n)}return null}}const te="#17141c";function ki(s){let t=s>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function rn(s,t){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=s,e.height=t;const n=e.getContext("2d");return n?{canvas:e,ctx:n}:null}function ve(s,t=!1){const e=new Qn(s);return e.colorSpace=he,e.magFilter=ae,e.minFilter=ae,e.generateMipmaps=!1,t&&(e.wrapS=Ze,e.wrapT=Ze),e.needsUpdate=!0,e}function l_(s,t,e){const n=s.getImageData(0,0,t,e),i=n.data;for(let r=3;r<i.length;r+=4)i[r]=i[r]>=110?255:0;s.putImageData(n,0,0)}function Fn(s,t,e,n){const i=rn(s/e,t/e),r=rn(s,t);return!i||!r?null:(n(i.ctx,s/e,t/e),l_(i.ctx,s/e,t/e),r.ctx.imageSmoothingEnabled=!1,r.ctx.drawImage(i.canvas,0,0,s,t),r.canvas)}function $t(s,t,e,n){s.beginPath(),t.forEach(([i,r],o)=>o?s.lineTo(i,r):s.moveTo(i,r)),s.closePath(),s.fillStyle=e,s.fill(),n&&(s.lineWidth=1,s.strokeStyle=n,s.stroke())}function c_(){const s=rn(128,128);if(!s)return null;const{ctx:t}=s,e=ki(19742);t.fillStyle="#2b2f3d",t.fillRect(0,0,128,128);for(let n=0;n<4;n++)for(let i=0;i<4;i++){const r=38+Math.floor(e()*16);t.fillStyle=`rgb(${r},${r+4},${r+16})`,t.fillRect(i*32+2,n*32+2,30,30),t.fillStyle="rgba(255,255,255,0.06)",t.fillRect(i*32+2,n*32+2,30,2),t.fillStyle="rgba(0,0,0,0.18)",t.fillRect(i*32+2,n*32+30,30,2)}t.fillStyle="#14161f";for(let n=0;n<9;n++){let i=6+Math.floor(e()*116),r=6+Math.floor(e()*116);const o=4+Math.floor(e()*8);for(let a=0;a<o;a++)t.fillRect(i,r,1,1),i=Math.max(1,Math.min(126,i+Math.floor(e()*3)-1)),r=Math.max(1,Math.min(126,r+(e()<.6?1:0)))}for(let n=0;n<70;n++){const i=Math.floor(e()*127),r=Math.floor(e()*127);t.fillStyle=e()<.5?"rgba(180,190,220,0.22)":"rgba(255,214,150,0.18)",t.fillRect(i,r,1,1)}return ve(s.canvas,!0)}function h_(){const s=rn(512,256);if(!s)return null;const{ctx:t}=s,e=ki(31249),n=t.createLinearGradient(0,0,0,256);n.addColorStop(0,"#12141f"),n.addColorStop(1,"#262a3b"),t.fillStyle=n,t.fillRect(0,0,512,256);const i=[{base:110,amp:46,color:"#1b1e2c"},{base:160,amp:38,color:"#232738"},{base:204,amp:28,color:"#2d3144"}];for(const r of i){t.fillStyle=r.color,t.beginPath(),t.moveTo(0,256);for(let o=0;o<=512;o+=16)t.lineTo(o,r.base-e()*r.amp);t.lineTo(512,256),t.closePath(),t.fill()}for(const r of[90,256,430]){const o=t.createRadialGradient(r,200,4,r,200,110);o.addColorStop(0,"rgba(255,170,80,0.42)"),o.addColorStop(1,"rgba(255,170,80,0)"),t.fillStyle=o,t.fillRect(0,0,512,256)}for(let r=0;r<46;r++){const o=Math.floor(e()*510),a=40+Math.floor(e()*190),l=e()<.5?"255,214,120":e()<.5?"190,140,255":"140,220,255";t.fillStyle=`rgba(${l},${(.5+e()*.4).toFixed(2)})`,t.fillRect(o,a,2,2),t.fillStyle=`rgba(${l},0.18)`,t.fillRect(o-1,a-1,4,4)}return ve(s.canvas)}function u_(){const s=Fn(128,160,2,(t,e,n)=>{$t(t,[[2,n],[4,20],[14,8],[32,3],[e-32,3],[e-14,8],[e-4,20],[e-2,n]],"#3a3d4c",te);const i=[[14,n],[14,30],[20,20],[32,14],[e-32,14],[e-20,20],[e-14,30],[e-14,n]],r=t.createLinearGradient(0,14,0,n);r.addColorStop(0,"#fff6cf"),r.addColorStop(.6,"#ffe3a0"),r.addColorStop(1,"#ffd07a"),$t(t,i,"#ffe3a0"),t.fillStyle=r,t.beginPath(),i.forEach(([o,a],l)=>l?t.lineTo(o,a):t.moveTo(o,a)),t.closePath(),t.fill(),t.fillStyle="#7b4e2b",t.fillRect(10,26,6,n-26),t.fillRect(e-16,26,6,n-26),t.fillRect(10,12,e-20,7),t.fillStyle="#a3703f",t.fillRect(10,12,e-20,2),t.fillRect(11,26,2,n-26),t.fillRect(e-15,26,2,n-26),t.fillStyle=te,t.fillRect(10,19,e-20,1),$t(t,[[16,19],[28,19],[16,31]],"#6a4224",te),$t(t,[[e-16,19],[e-28,19],[e-16,31]],"#6a4224",te),t.fillStyle="rgba(255,255,255,0.28)",t.fillRect(e/2-6,22,3,n-30),t.fillRect(e/2+8,28,2,n-40)});return s?ve(s):null}function f_(){const s=rn(64,160);if(!s)return null;const{ctx:t}=s,e=t.createRadialGradient(32,56,2,32,56,30);return e.addColorStop(0,"rgba(255,190,90,0.55)"),e.addColorStop(1,"rgba(255,190,90,0)"),t.fillStyle=e,t.fillRect(0,20,64,70),t.fillStyle=te,t.fillRect(5,4,54,14),t.fillRect(21,16,22,140),t.fillStyle="#7b4e2b",t.fillRect(7,6,50,10),t.fillRect(23,16,18,138),t.fillStyle="#a3703f",t.fillRect(7,6,50,3),t.fillRect(25,16,4,138),t.fillStyle="#5a3820",t.fillRect(37,16,4,138),t.fillStyle=te,t.fillRect(14,140,36,20),t.fillStyle="#4a4e60",t.fillRect(16,142,32,16),t.fillStyle="#6a6f84",t.fillRect(16,142,32,3),t.fillStyle=te,t.fillRect(31,18,2,14),t.fillRect(22,32,20,4),t.fillRect(22,36,20,30),t.fillRect(25,66,14,4),t.fillStyle="#ffcf6a",t.fillRect(25,38,14,26),t.fillStyle="#fff3b8",t.fillRect(28,44,8,14),t.fillStyle="#c27a2a",t.fillRect(22,34,20,2),ve(s.canvas)}function d_(){const s=rn(96,96);if(!s)return null;const{ctx:t}=s,e=(n,i)=>{t.fillStyle=i,t.beginPath(),t.moveTo(n[0][0],n[0][1]);for(let r=1;r<n.length;r++)t.lineTo(n[r][0],n[r][1]);t.closePath(),t.fill()};return e([[6,96],[10,56],[26,22],[48,8],[72,24],[86,58],[92,96]],"#181a24"),e([[10,96],[14,58],[28,26],[48,12],[68,28],[82,60],[88,96]],"#2b3042"),e([[16,96],[20,62],[32,32],[48,18],[58,36],[56,96]],"#3a4159"),e([[32,32],[48,18],[56,30],[42,42]],"#525b78"),e([[58,96],[62,52],[74,44],[82,66],[85,96]],"#222636"),ve(s.canvas)}function p_(){const s=rn(96,64);if(!s)return null;const{ctx:t}=s,e=(n,i)=>{t.fillStyle=i,t.beginPath(),t.moveTo(n[0][0],n[0][1]);for(let r=1;r<n.length;r++)t.lineTo(n[r][0],n[r][1]);t.closePath(),t.fill()};return e([[4,64],[10,34],[28,14],[48,22],[58,64]],"#181a24"),e([[8,64],[14,36],[28,18],[44,26],[54,64]],"#2e3447"),e([[16,38],[28,18],[38,26],[26,42]],"#47506b"),e([[38,64],[46,32],[68,18],[86,36],[92,64]],"#181a24"),e([[42,64],[50,34],[68,22],[82,38],[88,64]],"#383f56"),e([[50,34],[68,22],[76,32],[60,40]],"#555e7d"),e([[22,64],[28,46],[46,44],[52,64]],"#181a24"),e([[26,64],[30,48],[44,48],[48,64]],"#414963"),ve(s.canvas)}function ic(s){if(s.startsWith("farm_")||s.startsWith("soil_")||s.startsWith("crop_"))return lh(s);switch(s){case"mine_floor":return c_();case"mine_wall":return h_();case"mine_exit_arch":return u_();case"mine_pillar":return f_();case"mine_rock_tall":return d_();case"mine_rock_cluster":return p_();case"lumber_floor":return m_();case"lumber_road":return g_();case"lumber_border_tree":return __();case"lumber_wall":return v_();case"lumber_exit_gate":return x_();case"lumber_stump":return M_();default:return null}}function m_(){const s=rn(128,128);if(!s)return null;const{ctx:t}=s,e=ki(6970);t.fillStyle="#6f9f4c",t.fillRect(0,0,128,128);for(let n=0;n<16;n++)for(let i=0;i<16;i++){const r=Math.floor(e()*22);t.fillStyle=`rgb(${96+r},${150+r},${70+(r>>1)})`,t.fillRect(i*8,n*8,8,8)}for(let n=0;n<90;n++){const i=Math.floor(e()*126),r=Math.floor(e()*126),o=e();t.fillStyle=o<.45?"#4f8038":o<.7?"#a9d27a":o<.88?"#cfc7b0":"#fff2a8",t.fillRect(i,r,o<.45?2:1,o<.45?2:1)}return ve(s.canvas,!0)}function g_(){const s=rn(128,128);if(!s)return null;const{ctx:t}=s,e=ki(18989);for(let n=0;n<128;n+=2)for(let i=0;i<128;i+=4){const r=Math.abs(i-64)/64,o=Math.floor(e()*14);r>.86?t.fillStyle=`rgb(${98+o},${148+o},${72+(o>>1)})`:r>.74?t.fillStyle=`rgb(${144+o},${132+o},78)`:t.fillStyle=`rgb(${176+o},${142+o},${92+(o>>1)})`,t.fillRect(i,n,4,2)}for(let n=0;n<60;n++){const i=18+Math.floor(e()*92),r=Math.floor(e()*126);t.fillStyle=e()<.5?"#8e6d42":"#c9b489",t.fillRect(i,r,2,2)}return ve(s.canvas,!0)}function __(){const s=rn(96,144);if(!s)return null;const{ctx:t}=s;t.fillStyle="#080c0a",t.fillRect(36,98,24,46),t.fillStyle="#1b1410",t.fillRect(39,100,18,44);const e=[[48,70,44,"#080c0a","#132018"],[48,46,36,"#080c0a","#192a20"],[48,24,26,"#080c0a","#213629"]];for(const[n,i,r,o,a]of e)t.fillStyle=o,t.beginPath(),t.moveTo(n,i-12),t.lineTo(n+r,i+40),t.lineTo(n-r,i+40),t.closePath(),t.fill(),t.fillStyle=a,t.beginPath(),t.moveTo(n,i-8),t.lineTo(n+r-5,i+36),t.lineTo(n-r+5,i+36),t.closePath(),t.fill();return ve(s.canvas)}function v_(){const s=rn(512,256);if(!s)return null;const{ctx:t}=s,e=t.createLinearGradient(0,0,0,256);return e.addColorStop(0,"#bfe4fc"),e.addColorStop(.67,"#bfe4fc"),e.addColorStop(.82,"#7ec3f5"),e.addColorStop(.86,"#4ea2e0"),e.addColorStop(.89,"#1c3e52"),e.addColorStop(.91,"#080c0a"),e.addColorStop(1,"#080c0a"),t.fillStyle=e,t.fillRect(0,0,512,256),ve(s.canvas)}function x_(){const s=Fn(128,160,2,(t,e,n)=>{for(const i of[8,e-18])$t(t,[[i,n],[i,14],[i+10,14],[i+10,n]],"#8a5a30",te),t.fillStyle="#b5834c",t.fillRect(i+2,16,2,n-20),t.fillStyle="#5e3b1e",t.fillRect(i+7,16,2,n-20);$t(t,[[4,20],[e-4,20],[e-6,8],[6,8]],"#9a6a38",te),t.fillStyle="#c99a5e",t.fillRect(8,10,e-16,2),t.fillStyle=te,t.fillRect(e/2-12,20,1,8),t.fillRect(e/2+11,20,1,8),$t(t,[[e/2-20,28],[e/2+20,28],[e/2+20,48],[e/2-20,48]],"#d9b87a",te),t.fillStyle="#7a4e26",t.fillRect(e/2-14,34,28,3),t.fillRect(e/2-10,40,20,3),t.fillStyle="#4f8f46";for(let i=10;i<e-10;i+=8)t.fillRect(i,20+(i>>3)%2*2,4,3);t.fillStyle="#7fbf5c";for(let i=14;i<e-10;i+=16)t.fillRect(i,21,2,2)});return s?ve(s):null}function M_(){const s=Fn(64,160,2,t=>{t.fillStyle=te,t.fillRect(21,15,4,63),t.fillRect(16,12,14,3),t.fillRect(17,15,12,12),t.fillStyle="#7b4e2b",t.fillRect(22,28,2,50),t.fillStyle="#ffcf6a",t.fillRect(19,16,8,9),t.fillStyle="#fff3b8",t.fillRect(21,18,4,4);const e=[[1,66],[10,66],[5,56]];for(const[n,i]of e)t.fillStyle=te,t.fillRect(n,i,11,12),t.fillStyle="#9a6a3c",t.fillRect(n+1,i+1,9,10),t.fillStyle="#e0b97a",t.fillRect(n+2,i+2,6,7),t.fillStyle="#b98b52",t.fillRect(n+4,i+4,3,4);t.fillStyle="#5f9a47",t.fillRect(1,65,6,2),t.fillRect(5,55,5,2),t.fillStyle="#8fc86a",t.fillRect(2,65,2,1)});return s?ve(s):null}const y_={copper_vein:{seam:"#d98a54",hi:"#ffd2a0",glow:"rgba(217,138,84,0.5)"},iron_vein:{seam:"#8fa3b8",hi:"#e4f0ff",glow:"rgba(143,163,184,0.5)"},quartz_vein:{seam:"#e8b84b",hi:"#e6b8ff",glow:"rgba(200,140,242,0.5)"}};function S_(s,t){const e=y_[s],n=Fn(96,96,2,(i,r,o)=>{const a=ki(t),l=[[6,44],[9,26],[18,14],[28,8],[38,6],[48,11],[55,22],[60,34],[57,46],[4,46]];$t(i,l,"#3a3c4c",te),$t(i,[[9,26],[18,14],[28,8],[30,24],[14,34]],"#4d5066"),$t(i,[[28,8],[38,6],[48,11],[55,22],[40,26],[30,24]],"#434659"),$t(i,[[14,34],[30,24],[40,26],[60,34],[57,46],[4,46],[6,44]],"#2f3140"),$t(i,l,"rgba(0,0,0,0)",te),i.strokeStyle=e.seam,i.lineWidth=2;const c=s==="copper_vein"?2:3;for(let h=0;h<c;h++){let u=14+a()*30,f=14+a()*10;i.beginPath(),i.moveTo(u,f);for(let d=0;d<4;d++)u+=(a()-.4)*7,f+=4+a()*4,i.lineTo(Math.min(54,Math.max(8,u)),Math.min(42,f));i.stroke()}i.fillStyle=e.hi;for(let h=0;h<5;h++)i.fillRect(Math.floor(14+a()*34),Math.floor(14+a()*26),2,2);s==="quartz_vein"&&($t(i,[[30,8],[34,-0],[38,8]],"#b678e6",te),$t(i,[[22,12],[24,4],[28,11]],"#e8b84b",te))});return n?ve(n):null}function E_(){const s={};return["copper_vein","iron_vein","quartz_vein"].forEach((t,e)=>{s[t]=S_(t,20973+e*97)??ve(document.createElement("canvas"))}),s}function b_(s,t){const e=Fn(96,128,2,(n,i,r)=>{const o=ki(t),a=i/2,l=s==="pine_tree"?36:28,c=s==="sunwood_tree"?"#a8662c":s==="oak_tree"?"#6d4a2b":"#7c5632";if($t(n,[[a-5,r],[a-4,l],[a+4,l],[a+5,r]],c,te),n.fillStyle="rgba(255,255,255,0.18)",n.fillRect(a-3,l+2,2,r-l-4),n.fillStyle="rgba(0,0,0,0.25)",n.fillRect(a+2,l+2,2,r-l-4),s==="pine_tree"){const h=[[44,28,44],[34,16,32],[24,4,20]];for(const[u,f,d]of h){const g=u/2;$t(n,[[a-g,d],[a,f],[a+g,d]],"#2f6b3b",te),$t(n,[[a-g+3,d-2],[a,f+3],[a-1,d-2]],"#4d9a52")}n.fillStyle="#8ccf7a";for(let u=0;u<6;u++)n.fillRect(Math.floor(a-10+o()*12),Math.floor(12+o()*28),2,1)}else{const h=s==="oak_tree"?["#3f7d3f","#5ea254","#8ccf6c"]:["#c7912f","#e3b54b","#ffe49a"],u=[[a,20,16],[a-14,26,11],[a+14,26,11],[a-8,11,10],[a+9,12,10]];for(const[f,d,g]of u)n.fillStyle=te,n.beginPath(),n.arc(f,d,g+1,0,Math.PI*2),n.fill();for(const[f,d,g]of u)n.fillStyle=h[0],n.beginPath(),n.arc(f,d,g,0,Math.PI*2),n.fill();n.fillStyle=h[1];for(const[f,d,g]of u)n.beginPath(),n.arc(f-2,d-3,g*.6,0,Math.PI*2),n.fill();n.fillStyle=h[2];for(let f=0;f<10;f++)n.fillRect(Math.floor(a-18+o()*36),Math.floor(4+o()*28),2,2);if(s==="sunwood_tree"){n.fillStyle="#fff6c0";for(let f=0;f<6;f++)n.fillRect(Math.floor(a-20+o()*40),Math.floor(2+o()*32),1,1)}}n.fillStyle=te,n.fillRect(a-8,r-2,4,2),n.fillRect(a+4,r-2,4,2)});return e?ve(e):null}function T_(){const s={};return["pine_tree","oak_tree","sunwood_tree"].forEach((t,e)=>{s[t]=b_(t,31262+e*131)??ve(document.createElement("canvas"))}),s}function w_(s){const t=Fn(40,40,2,e=>{switch(s){case"copper_ore":$t(e,[[3,13],[6,6],[13,3],[17,9],[16,16],[7,17]],"#d98a54",te),$t(e,[[6,6],[13,3],[11,9]],"#ffd2a0"),e.fillStyle="#8a4a26",e.fillRect(9,12,5,3);break;case"iron_ore":$t(e,[[3,12],[7,5],[14,4],[17,10],[15,16],[6,16]],"#8fa3b8",te),$t(e,[[7,5],[14,4],[11,9]],"#e4f0ff"),e.fillStyle="#52647a",e.fillRect(8,11,6,3);break;case"amber_quartz":$t(e,[[10,2],[16,7],[15,16],[10,18],[5,16],[4,7]],"#e8b84b",te),$t(e,[[10,2],[16,7],[10,9],[4,7]],"#fff0a8"),e.fillStyle="#b8801c",e.fillRect(9,11,2,5);break;case"sun_crystal":$t(e,[[10,1],[17,10],[10,19],[3,10]],"#c97cf2",te),$t(e,[[10,1],[17,10],[10,10]],"#f0c8ff"),e.fillStyle="#ffffff",e.fillRect(9,5,2,2);break;case"pine_log":case"oak_log":{$t(e,[[2,7],[15,7],[17,10],[15,14],[2,14],[1,10]],s==="pine_log"?"#b6834d":"#8a5b36",te),e.fillStyle="rgba(0,0,0,0.25)",e.fillRect(3,12,12,1),$t(e,[[14,6],[18,8],[18,13],[14,15],[12,10]],"#e6c38a",te),e.fillStyle="#b98b52",e.fillRect(15,10,2,2);break}case"amber_sap":$t(e,[[10,2],[15,9],[14,15],[10,18],[6,15],[5,9]],"#e3a43b",te),$t(e,[[10,3],[13,8],[9,9]],"#ffe39a"),e.fillStyle="#a8701a",e.fillRect(9,13,3,3);break;case"sun_heartwood":$t(e,[[3,8],[10,3],[17,8],[16,15],[10,18],[4,15]],"#d96b52",te),$t(e,[[10,3],[17,8],[10,10],[3,8]],"#f6a58e"),e.fillStyle="#8f3a2a",e.fillRect(8,12,4,3),e.fillStyle="#ffe9b0",e.fillRect(9,6,2,2);break;default:$t(e,[[4,10],[8,4],[14,4],[17,10],[13,16],[7,16]],"#7fd6c2",te),$t(e,[[8,4],[14,4],[11,9]],"#d6fff3"),e.fillStyle="#2e8f7c",e.fillRect(9,11,3,3)}});return t?ve(t):null}function A_(){const s=[...Sh,"enhance_stone"],t={};for(const e of s)t[e]=w_(e)??ve(document.createElement("canvas"));return t}function C_(){const s=Fn(64,64,2,(t,e,n)=>{const i=t.createLinearGradient(2,2,e-2,n-2);i.addColorStop(0,"rgba(255,255,255,0.95)"),i.addColorStop(.55,"rgba(255,214,110,0.95)"),i.addColorStop(1,"rgba(255,170,60,0.6)"),t.strokeStyle=i,t.lineCap="round",t.lineWidth=5,t.beginPath(),t.arc(e*.62,n*.62,e*.46,Math.PI*1.02,Math.PI*1.62),t.stroke(),t.lineWidth=2,t.strokeStyle="rgba(255,255,255,1)",t.beginPath(),t.arc(e*.62,n*.62,e*.5,Math.PI*1.1,Math.PI*1.55),t.stroke()});return ve(s??document.createElement("canvas"))}function R_(){const s=Fn(64,64,2,(t,e,n)=>{const i=t.createLinearGradient(2,2,e-2,n-2);i.addColorStop(0,"rgba(240,248,255,0.95)"),i.addColorStop(.5,"rgba(196,154,108,0.95)"),i.addColorStop(1,"rgba(127,168,91,0.6)"),t.strokeStyle=i,t.lineCap="round",t.lineWidth=5,t.beginPath(),t.arc(e*.62,n*.62,e*.46,Math.PI*1.02,Math.PI*1.62),t.stroke(),t.lineWidth=2,t.strokeStyle="rgba(255,255,255,1)",t.beginPath(),t.arc(e*.62,n*.62,e*.5,Math.PI*1.1,Math.PI*1.55),t.stroke()});return ve(s??document.createElement("canvas"))}const P_=48,L_=32,I_=12,rr=.62,ao=rr/2,D_=-14.5,U_=.42,sc=.48,N_=.65,F_=.55,O_=2400,lo=.65,rc=.16,oc=.1,ac=.18,co={pine_tree:{file:"pine",aspect:153/256,stumpRatio:26/256},oak_tree:{file:"oak",aspect:253/256,stumpRatio:26/256},sunwood_tree:{file:"sunwood",aspect:210/256,stumpRatio:26/256}},yi=.28,Ks=.55,lc=1.4,cc=.45,ho=3.8,hc=.5,Pn=(s,t)=>s+Math.random()*(t-s);class z_{constructor(t){L(this,"o");L(this,"cfg");L(this,"activity");L(this,"veinTex");L(this,"dropTex",A_());L(this,"arcTex");L(this,"dropMats",new Map);L(this,"ownedGeos",[]);L(this,"ownedMats",[]);L(this,"nodes",new Map);L(this,"meshToId",new Map);L(this,"treeTex",new Map);L(this,"fallingTrees",[]);L(this,"drops",[]);L(this,"particles",[]);L(this,"floaters",[]);L(this,"respawns",[]);L(this,"session",null);L(this,"arc",null);L(this,"ring");L(this,"ringMat");L(this,"ringTargetId",null);L(this,"idSeq",0);L(this,"lifeLevel");L(this,"lastSelf",{x:0,z:0});L(this,"recentDrop",null);L(this,"dropSeq",0);L(this,"lastHudKey","");L(this,"flushed",!1);L(this,"disposed",!1);L(this,"pulse",0);this.o=t,this.cfg=t.cfg,this.activity=t.cfg.activity??"mining";const e=this.activity==="logging";this.veinTex=e?T_():E_(),this.arcTex=e?R_():C_(),this.lifeLevel=t.initialLifeLevel,e&&this.loadTreeSprites();const n=new Ea(.78,1,40);n.rotateX(-Math.PI/2),this.ownedGeos.push(n),this.ringMat=new Rt({color:16769162,transparent:!0,opacity:.55,depthWrite:!1,side:Zt}),this.ownedMats.push(this.ringMat),this.ring=new yt(n,this.ringMat),this.ring.visible=!1,this.ring.position.y=.03,t.scene.add(this.ring);const i=Ua(t.map,this.cfg,[],this.cfg.maxNodes,{lifeLevel:t.initialLifeLevel,nextId:()=>`ore_c${++this.idSeq}`});for(const o of i)this.addNode(o);const r=Math.max(0,this.cfg.maxNodes-i.length);for(let o=0;o<r;o++)this.respawns.push({readyAtMs:performance.now()+this.cfg.respawnRetrySec*1e3});this.emitHud(!0)}loadTreeSprites(){const t=new nh,e=n=>(n.colorSpace=he,n.magFilter=ae,n.minFilter=vn,n.generateMipmaps=!0,n);for(const[n,i]of Object.entries(co)){const r={};this.treeTex.set(n,r);const o=`./assets/maps/lumber/tree-${i.file}`;t.load(`${o}.png`,a=>{if(this.disposed){a.dispose();return}r.full=e(a);for(const l of this.nodes.values())l.state.tier===n&&(l.mat.map=r.full,l.mat.needsUpdate=!0)}),t.load(`${o}-top.png`,a=>{if(this.disposed){a.dispose();return}r.top=e(a)}),t.load(`${o}-stump.png`,a=>{if(this.disposed){a.dispose();return}r.stump=e(a)})}}addNode(t){var m;const e=on[t.tier].heightWorld,n=this.activity==="logging"?co[t.tier]:void 0,i=e*((n==null?void 0:n.aspect)??(this.activity==="logging"?.75:1)),r=this.activity==="logging"?(m=this.treeTex.get(t.tier))==null?void 0:m.full:void 0,o=new Rt({map:r??this.veinTex[t.tier],alphaTest:.35,transparent:!1,depthWrite:!0,side:Zt}),a=Ne(this.o.map,t.xWorld,t.zWorld),l=new yt(this.o.unitPlane,o);l.scale.set(i,e,1),l.position.set(t.xWorld,a,t.zWorld),this.o.scene.add(l);const c=new yt(this.o.shadowGeo,this.o.shadowMat);c.position.set(t.xWorld,a+.02,t.zWorld),c.scale.set(e*.5,1,e*.26),this.o.scene.add(c);const h=document.createElement("div");h.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:3px;";const u=document.createElement("div");u.style.cssText="display:none;padding:2px 8px;border-radius:3px;font:700 12px Pretendard,sans-serif;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;";const f=document.createElement("div");f.style.cssText="padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;background:var(--ui-panel-solid,#F4F1EA);color:var(--ui-text,#1E1E1E);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;",f.textContent=on[t.tier].name;const d=document.createElement("div");d.className="ui-track",d.style.cssText="width:64px;height:6px;";const g=document.createElement("span");g.style.width="100%",d.appendChild(g),h.append(u,f,d),this.o.overlayEl.appendChild(h);const _={state:t,mesh:l,mat:o,shadow:c,rootEl:h,nameEl:f,barFill:g,badgeEl:u,shakeT:0,flashT:0,badgeText:""};this.nodes.set(t.id,_),this.meshToId.set(l,t.id)}removeNode(t){this.o.scene.remove(t.mesh),this.o.scene.remove(t.shadow),t.mat.dispose(),t.rootEl.remove(),this.meshToId.delete(t.mesh),this.nodes.delete(t.state.id),this.ringTargetId===t.state.id&&(this.ringTargetId=null)}getInteractiveMeshes(){return Array.from(this.nodes.values(),t=>t.mesh)}getNodeIdForMesh(t){return this.meshToId.get(t)??null}getVeinTextures(){return Object.values(this.veinTex)}isMining(){return this.session!==null}getActiveNodePos(){const t=this.session?this.nodes.get(this.session.nodeId):null;return t?{x:t.state.xWorld,z:t.state.zWorld}:null}getNodePos(t){const e=this.nodes.get(t);return e?{x:e.state.xWorld,z:e.state.zWorld}:null}getActiveNodeId(){var t;return((t=this.session)==null?void 0:t.nodeId)??null}getInteractRange(){return this.cfg.interactRangeWorld}nearestInRange(t,e){let n=null,i=this.cfg.interactRangeWorld;for(const r of this.nodes.values()){const o=Math.hypot(r.state.xWorld-t,r.state.zWorld-e);o<=i&&(i=o,n=r)}return n}tryStartMining(t,e,n,i){var a,l;this.lifeLevel=n,this.lastSelf={x:t,z:e};let r=null;if(i!==void 0){const c=this.nodes.get(i);if(!c||Math.hypot(c.state.xWorld-t,c.state.zWorld-e)>this.cfg.interactRangeWorld)return{started:!1};r=c}else r=this.nearestInRange(t,e);if(!r)return(l=(a=this.o).onNotice)==null||l.call(a,this.activity==="logging"?"나무 가까이에서 Z 키를 눌러 벌목하세요.":"광맥 가까이에서 Z 키를 눌러 채굴하세요."),{started:!1};const o=performance.now();return this.session={nodeId:r.state.id,nextSwingAtMs:o+this.cfg.firstSwingDelaySec*1e3,swingIntervalMs:on[r.state.tier].swingIntervalSec*1e3,startedAtMs:o},this.emitHud(),{started:!0,faceX:r.state.xWorld}}cancelMining(){this.session&&(this.session=null,this.emitHud())}update(t,e,n,i){if(this.disposed)return;this.lifeLevel=i,this.lastSelf={x:e,z:n};const r=performance.now();if(this.pulse+=t,this.session){const o=this.nodes.get(this.session.nodeId);!o||Math.hypot(o.state.xWorld-e,o.state.zWorld-n)>this.cfg.interactRangeWorld?this.cancelMining():r>=this.session.nextSwingAtMs&&this.swing(o,r,e,n)}this.updateNodeVisuals(t,e,n),this.updateFallingTrees(t),this.updateParticles(t),this.updateArc(t),this.updateDrops(t,e,n),this.updateFloaters(t),this.updateRespawns(r,e,n),this.recentDrop&&r>=this.recentDrop.untilMs&&(this.recentDrop=null),this.emitHud()}swing(t,e,n,i){var u,f,d,g;const r=this.session;if(!r)return;const{next:o,dealt:a,broken:l}=Eh(t.state,bh(this.lifeLevel));t.state=o;const c=this.activity==="logging";c?_n.playChopHit():_n.playMineHit(),t.shakeT=rc,t.flashT=oc,this.spawnArc(n,i,t);const h=Ne(this.o.map,t.state.xWorld,t.state.zWorld);if(this.burst(t.state.xWorld,h+.9,t.state.zWorld,7,c?12884588:14210248),this.spawnFloater(`-${Math.round(a)}`,t.state.xWorld,h+on[t.state.tier].heightWorld+.2,t.state.zWorld,"#E9C46A"),l){c?_n.playChopBreak():_n.playMineBreak(),this.burst(t.state.xWorld,h+.9,t.state.zWorld,14,c?8366171:16769162);const{drops:_,lifeExp:m}=Th(t.state.tier,this.lifeLevel);(f=(u=this.o).onExpGain)==null||f.call(u,m,on[t.state.tier].name),this.spawnFloater(`+${m} ${wh[this.activity].name} EXP`,t.state.xWorld,h+on[t.state.tier].heightWorld+.7,t.state.zWorld,"#9BE3B0");for(const p of _){const b=((g=(d=this.o).onLootCollected)==null?void 0:g.call(d,{kind:p.kind,materialId:p.materialId,name:p.name,color:p.color,amount:p.amount}))??{credited:p.amount,capped:!1};this.spawnDrop(p,t.state.xWorld,t.state.zWorld,b)}c&&this.spawnFallingTree(t.state,n,h),this.removeNode(t),this.session=null,this.respawns.push({readyAtMs:e+this.cfg.respawnSec*1e3})}else r.nextSwingAtMs=e+r.swingIntervalMs;this.emitHud()}spawnFallingTree(t,e,n){const i=co[t.tier],r=this.treeTex.get(t.tier);if(!i||!(r!=null&&r.top)||!(r!=null&&r.stump))return;const o=on[t.tier].heightWorld,a=o*i.aspect,l=o*i.stumpRatio,c=o*(1-i.stumpRatio),h=new Rt({map:r.stump,alphaTest:.1,transparent:!0,depthWrite:!0,side:Zt}),u=new yt(this.o.unitPlane,h);u.scale.set(a,l,1),u.position.set(t.xWorld,n,t.zWorld),this.o.scene.add(u);const f=new Rt({map:r.top,alphaTest:.1,transparent:!0,depthWrite:!0,side:Zt}),d=new yt(this.o.unitPlane,f);d.scale.set(a,c,1),d.position.set(t.xWorld,n+l,t.zWorld+.02),this.o.scene.add(d);const g=new yt(this.o.shadowGeo,this.o.shadowMat);g.position.set(t.xWorld,n+.02,t.zWorld),g.scale.set(o*.45,1,o*.24),this.o.scene.add(g),this.fallingTrees.push({stumpMesh:u,stumpMat:h,topMesh:d,topMat:f,shadow:g,baseX:t.xWorld,dir:t.xWorld>=e?-1:1,impacted:!1,age:0,x:t.xWorld,gy:n,z:t.zWorld})}disposeFallingTree(t){this.o.scene.remove(t.stumpMesh),t.stumpMat.dispose(),this.o.scene.remove(t.shadow),t.topMesh&&t.topMat&&(this.o.scene.remove(t.topMesh),t.topMat.dispose())}updateFallingTrees(t){if(!this.fallingTrees.length)return;const e=yi+Ks+lc+cc,n=ho+hc;let i=!1;for(const r of this.fallingTrees){if(r.age+=t,r.topMesh&&r.topMat)if(r.age<yi){const o=r.age/yi;r.topMesh.position.x=r.baseX+Math.sin(r.age*55)*.04,r.topMesh.rotation.z=r.dir*o*.08}else if(r.age<yi+Ks){const o=(r.age-yi)/Ks;r.topMesh.position.x=r.baseX,r.topMesh.rotation.z=r.dir*(.08+o*o*1.42)}else{r.impacted||(r.impacted=!0,this.burst(r.x-r.dir*1.2,r.gy+.35,r.z,10,6130758)),r.topMesh.position.x=r.baseX,r.topMesh.rotation.z=r.dir*1.5;const o=yi+Ks+lc;r.age>=e?(this.o.scene.remove(r.topMesh),r.topMat.dispose(),r.topMesh=null,r.topMat=null):r.age>o&&(r.topMat.opacity=Math.max(0,1-(r.age-o)/cc))}r.age>=n?(this.disposeFallingTree(r),i=!0):r.age>ho&&(r.stumpMat.opacity=Math.max(0,1-(r.age-ho)/hc))}i&&(this.fallingTrees=this.fallingTrees.filter(r=>r.age<n))}dropMaterial(t){let e=this.dropMats.get(t);return e||(e=new Rt({map:this.dropTex[t],alphaTest:.35,side:Zt}),this.dropMats.set(t,e)),e}spawnDrop(t,e,n,i){if(this.drops.length>=L_){const b=this.drops.find(S=>!S.collected);b&&this.collectDrop(b),this.drops=this.drops.filter(S=>!S.collected)}const r=t.kind==="enhance_stone"?"enhance_stone":t.materialId,o=new yt(this.o.unitPlane,this.dropMaterial(r));o.scale.set(rr,rr,1),this.o.scene.add(o);const a=new yt(this.o.shadowGeo,this.o.shadowMat);a.scale.set(.26,1,.16),this.o.scene.add(a);const l=document.createElement("div");l.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;padding:1px 7px;border-radius:999px;font:700 11px Pretendard,sans-serif;background:var(--ui-panel-solid,#F4F1EA);color:var(--ui-text,#1E1E1E);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;display:flex;align-items:center;gap:4px;";const c=document.createElement("i");c.style.cssText=`width:7px;height:7px;border-radius:50%;background:${t.color};display:inline-block;`;const h=document.createElement("span");h.textContent=`${t.name} ×${t.amount}`,l.append(c,h),this.o.overlayEl.appendChild(l);const u=this.o.map.bounds,f=this.o.map.units,d=Math.random()*Math.PI*2,g=Pn(1.6,3),_=b=>Math.max(u.minX/f+.3,Math.min(u.maxX/f-.3,b)),m=b=>Math.max(u.minZ/f+.3,Math.min(u.maxZ/f-.3,b)),p=Ne(this.o.map,e,n);this.drops.push({reward:{kind:t.kind,materialId:t.materialId,name:t.name,color:t.color,amount:t.amount},textureKey:r,mesh:o,shadow:a,tagEl:l,x:_(e),y:p+.9,z:m(n),vx:Math.cos(d)*g,vy:Pn(4.2,5.5),vz:Math.sin(d)*g,age:0,magnetSpeed:Pn(10.5,14),collected:!1,result:i})}disposeDrop(t){this.o.scene.remove(t.mesh),this.o.scene.remove(t.shadow),t.tagEl.remove()}collectDrop(t){if(t.collected)return;t.collected=!0,this.disposeDrop(t);const{credited:e,capped:n}=t.result;this.recentDrop={id:`drop_${++this.dropSeq}`,text:e<=0?`${t.reward.name} (가득 참)`:n?`${t.reward.name} +${e} (상한)`:`${t.reward.name} +${e}`,color:t.reward.color,untilMs:performance.now()+O_}}updateDrops(t,e,n){const i=this.o.map.bounds,r=this.o.map.units;let o=!1;for(const a of this.drops){if(a.collected)continue;if(a.age+=t,a.age>N_){const u=Ne(this.o.map,e,n),f=e-a.x,d=u+1-a.y,g=n-a.z,_=Math.hypot(f,d,g);if(_<F_){this.collectDrop(a),_n.playCoin(),o=!0;continue}const m=Math.min(_,a.magnetSpeed*t);a.x+=f/_*m,a.y+=d/_*m,a.z+=g/_*m}else{a.vy+=D_*t,a.x+=a.vx*t,a.y+=a.vy*t,a.z+=a.vz*t,a.x=Math.max(i.minX/r+.3,Math.min(i.maxX/r-.3,a.x)),a.z=Math.max(i.minZ/r+.3,Math.min(i.maxZ/r-.3,a.z));const u=Ne(this.o.map,a.x,a.z);a.y<=u+ao&&a.vy<0&&(a.y=u+ao,a.vy=-a.vy*U_,a.vx*=sc,a.vz*=sc,Math.abs(a.vy)<.6&&(a.vy=0))}const l=Ne(this.o.map,a.x,a.z);a.mesh.position.set(a.x,a.y-rr/2,a.z);const c=Math.max(0,a.y-(l+ao));a.shadow.position.set(a.x,l+.025,a.z);const h=Math.max(.5,1-c*.12);a.shadow.scale.set(.26*h,1,.16*h)}o&&(this.drops=this.drops.filter(a=>!a.collected))}burst(t,e,n,i,r){for(let o=0;o<i;o++){let a=this.particles.find(h=>h.life<=0);if(!a){if(this.particles.length>=P_)return;const h=new Rt({color:r,transparent:!0,depthWrite:!1,side:Zt}),u=new yt(this.o.unitPlane,h);u.visible=!1,this.o.scene.add(u),a={mesh:u,mat:h,life:0,maxLife:0,vx:0,vy:0,vz:0,size:.1},this.particles.push(a)}a.mat.color.setHex(r),a.maxLife=a.life=Pn(.28,.55);const l=Math.random()*Math.PI*2,c=Pn(1.2,3.4);a.vx=Math.cos(l)*c,a.vz=Math.sin(l)*c,a.vy=Pn(2.2,4.6),a.size=Pn(.07,.14),a.mesh.position.set(t,e,n),a.mesh.scale.set(a.size,a.size,1),a.mesh.visible=!0}}updateParticles(t){for(const e of this.particles)if(!(e.life<=0)){if(e.life-=t,e.life<=0){e.mesh.visible=!1;continue}e.vy-=11*t,e.mesh.position.x+=e.vx*t,e.mesh.position.y=Math.max(.02,e.mesh.position.y+e.vy*t),e.mesh.position.z+=e.vz*t,e.mat.opacity=Math.min(1,e.life/e.maxLife*1.4)}}spawnArc(t,e,n){if(!this.arc){const l=new Rt({map:this.arcTex,transparent:!0,depthWrite:!1,side:Zt}),c=new yt(this.o.unitPlane,l);c.renderOrder=5,this.o.scene.add(c),this.arc={mesh:c,mat:l,age:0}}const i=(t+n.state.xWorld)/2,r=(e+n.state.zWorld)/2,o=Ne(this.o.map,i,r);this.arc.mesh.position.set(i,o+.55,Math.max(r,e)+.05);const a=n.state.xWorld<t?-1:1;this.arc.mesh.scale.set(1.5*a,1.5,1),this.arc.age=1e-4,this.arc.mesh.visible=!0}updateArc(t){const e=this.arc;if(!(!e||e.age<=0)){if(e.age+=t,e.age>=ac){e.age=0,e.mesh.visible=!1;return}e.mat.opacity=1-e.age/ac}}spawnFloater(t,e,n,i,r){var a;this.floaters.length>=I_&&((a=this.floaters.shift())==null||a.el.remove());const o=document.createElement("div");o.textContent=t,o.style.cssText=`position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform,opacity;font:800 15px Pretendard,sans-serif;color:${r};text-shadow:0 1px 3px #1E1E1E,1px 0 0 #1E1E1E,-1px 0 0 #1E1E1E,0 -1px 0 #1E1E1E;white-space:nowrap;`,this.o.overlayEl.appendChild(o),this.floaters.push({el:o,x:e+Pn(-.2,.2),y:n,z:i,age:0})}updateFloaters(t){for(const e of this.floaters)e.age+=t;this.floaters.some(e=>e.age>=lo)&&(this.floaters=this.floaters.filter(e=>e.age<lo?!0:(e.el.remove(),!1)))}updateNodeVisuals(t,e,n){var a;const i=this.nearestInRange(e,n),r=((a=this.session)==null?void 0:a.nodeId)??(i==null?void 0:i.state.id)??null;for(const l of this.nodes.values()){l.shakeT>0&&(l.shakeT=Math.max(0,l.shakeT-t)),l.flashT>0&&(l.flashT=Math.max(0,l.flashT-t));const c=l.shakeT>0?Math.sin(l.shakeT*90)*.06*(l.shakeT/rc):0;l.mesh.position.x=l.state.xWorld+c;const h=l.flashT>0?1+l.flashT/oc*1.6:1;l.mat.color.setRGB(h,h,h)}this.ringTargetId=r;const o=r?this.nodes.get(r):null;if(o){const l=on[o.state.tier].heightWorld*.8*(1+Math.sin(this.pulse*4)*.04),c=Ne(this.o.map,o.state.xWorld,o.state.zWorld);this.ring.visible=!0,this.ring.position.set(o.state.xWorld,c+.03,o.state.zWorld),this.ring.scale.set(l,1,l*.55),this.ringMat.opacity=this.session?.8:.5}else this.ring.visible=!1}updateRespawns(t,e,n){if(this.respawns.length)for(const i of this.respawns.slice()){if(t<i.readyAtMs)continue;const r=Array.from(this.nodes.values(),a=>a.state),[o]=Ua(this.o.map,this.cfg,r,1,{lifeLevel:this.lifeLevel,avoidPointWorld:{x:e,z:n},nextId:()=>`ore_c${++this.idSeq}`});o?(this.addNode(o),this.respawns.splice(this.respawns.indexOf(i),1)):i.readyAtMs=t+this.cfg.respawnRetrySec*1e3}}projectOverlay(t,e,n){var o;if(this.disposed)return;const i=this.nearestInRange(this.lastSelf.x,this.lastSelf.z),r=((o=this.session)==null?void 0:o.nodeId)??null;for(const a of this.nodes.values()){const l=a.state,c=l.id===r,h=!r&&(i==null?void 0:i.state.id)===l.id,u=l.hp<l.maxHp||c||h,f=u||h?t(l.xWorld,on[l.tier].heightWorld+.2,l.zWorld,e,n):null;if(!f||!u){a.rootEl.style.visibility="hidden";continue}a.rootEl.style.visibility="visible",a.rootEl.style.transform=`translate3d(${f.sx.toFixed(1)}px, ${f.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,a.rootEl.style.zIndex=String(Math.round((1-f.depth)*1e3)+400),a.barFill.style.width=`${Math.max(0,l.hp/l.maxHp*100).toFixed(1)}%`;const d=this.activity==="logging",g=c?d?"벌목 중…":"채굴 중…":h?d?"[Z] 벌목":"[Z] 채굴":"";g!==a.badgeText&&(a.badgeText=g,a.badgeEl.textContent=g,a.badgeEl.style.display=g?"block":"none")}for(const a of this.drops){if(a.collected)continue;const l=t(a.x,a.y+.45,a.z,e,n);if(!l){a.tagEl.style.visibility="hidden";continue}a.tagEl.style.visibility="visible",a.tagEl.style.transform=`translate3d(${l.sx.toFixed(1)}px, ${l.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,a.tagEl.style.zIndex=String(Math.round((1-l.depth)*1e3)+450)}for(const a of this.floaters){const l=a.age/lo,c=t(a.x,a.y+l*.9,a.z,e,n);if(!c){a.el.style.visibility="hidden";continue}a.el.style.visibility="visible",a.el.style.opacity=String(Math.max(0,1-l*l).toFixed(2)),a.el.style.transform=`translate3d(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,a.el.style.zIndex=String(Math.round((1-c.depth)*1e3)+600)}}buildHud(){const t=i=>({id:i.state.id,name:on[i.state.tier].name,tier:i.state.tier,hp:i.state.hp,maxHp:i.state.maxHp}),e=this.session?this.nodes.get(this.session.nodeId):null,n=this.nearestInRange(this.lastSelf.x,this.lastSelf.z);return{activity:this.activity,nearbyNode:n?t(n):null,activeNode:e?{...t(e),progressPct:Math.round((1-e.state.hp/e.state.maxHp)*100)}:null,activeCount:this.nodes.size,maxCount:this.cfg.maxNodes,recentDrop:this.recentDrop?{id:this.recentDrop.id,text:this.recentDrop.text,color:this.recentDrop.color}:null}}emitHud(t=!1){var i,r,o;const e=this.buildHud(),n=[e.nearbyNode?`${e.nearbyNode.id}:${e.nearbyNode.hp}`:"-",e.activeNode?`${e.activeNode.id}:${e.activeNode.hp}:${Math.floor(e.activeNode.progressPct/5)}`:"-",e.activeCount,((i=e.recentDrop)==null?void 0:i.id)??"-"].join("|");!t&&n===this.lastHudKey||(this.lastHudKey=n,(o=(r=this.o).onHudChange)==null||o.call(r,e))}flushLootOnDestroy(){this.flushed=!0}dispose(){var t,e,n;if(!this.disposed){this.disposed=!0,this.session=null;for(const i of Array.from(this.nodes.values()))this.removeNode(i);for(const i of this.fallingTrees)this.disposeFallingTree(i);this.fallingTrees=[];for(const i of this.drops)this.disposeDrop(i);this.drops=[];for(const i of this.particles)this.o.scene.remove(i.mesh),i.mat.dispose();this.particles=[];for(const i of this.floaters)i.el.remove();this.floaters=[],this.arc&&(this.o.scene.remove(this.arc.mesh),this.arc.mat.dispose(),this.arc=null),this.o.scene.remove(this.ring);for(const i of this.ownedGeos)i.dispose();for(const i of this.ownedMats)i.dispose();for(const i of this.dropMats.values())i.dispose();this.dropMats.clear();for(const i of Object.values(this.veinTex))i.dispose();for(const i of this.treeTex.values())(t=i.full)==null||t.dispose(),(e=i.top)==null||e.dispose(),(n=i.stump)==null||n.dispose();this.treeTex.clear();for(const i of Object.values(this.dropTex))i.dispose();this.arcTex.dispose()}}}const B_="#17141c";function uc(s,t){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=s,e.height=t;const n=e.getContext("2d");return n?{canvas:e,ctx:n}:null}function ii(s,t=!1,e=!1){const n=new Qn(s);return n.colorSpace=he,n.magFilter=ae,n.minFilter=ae,n.generateMipmaps=!1,t&&(n.wrapS=Ze),e&&(n.wrapT=Ze),n.needsUpdate=!0,n}function k_(s,t,e){const n=s.getImageData(0,0,t,e),i=n.data;for(let r=3;r<i.length;r+=4)i[r]=i[r]>=110?255:0;s.putImageData(n,0,0)}function si(s,t,e,n){const i=Math.floor(s/e),r=Math.floor(t/e),o=uc(i,r),a=uc(s,t);return!o||!a?null:(n(o.ctx,i,r),k_(o.ctx,i,r),a.ctx.imageSmoothingEnabled=!1,a.ctx.drawImage(o.canvas,0,0,s,t),a.canvas)}function G_(){const s=si(128,128,2,(t,e,n)=>{t.fillStyle="#255a7d",t.fillRect(0,0,e,n);for(let r=0;r<n;r++)for(let o=0;o<e;o++){const a=(o*17+r*31^o*7-r*13)&15;a<3?(t.fillStyle="#2d6a91",t.fillRect(o,r,1,1)):a===15&&(t.fillStyle="#1e4a69",t.fillRect(o,r,1,1))}t.fillStyle="#7ec8e3";const i=[[8,10,8],[38,16,10],[20,28,7],[48,34,9],[6,46,9],[32,54,8],[52,8,6],[14,60,6]];for(const[r,o,a]of i)t.fillRect(r,o,a,1);t.fillStyle="#c4eefc",t.fillRect(40,15,4,1),t.fillRect(22,27,3,1),t.fillRect(34,53,4,1)});return s?ii(s,!0,!0):null}function ch(){const s=si(64,64,2,(t,e,n)=>{for(let i=0;i<n;i++)for(let r=0;r<e;r++){const o=r*13+i*29&7;i<6?t.fillStyle=i<3?"#588a42":"#446e33":i<21?t.fillStyle=o===0?"#755b3e":o===5?"#9c7e5b":"#8a6c4c":t.fillStyle=o<2?"#3b3028":"#4d3f34",t.fillRect(r,i,1,1)}});return s?ii(s,!0,!1):null}function H_(){const s=si(64,128,2,(t,e,n)=>{t.fillStyle="#4f9fcb",t.fillRect(0,0,e,n);for(let i=0;i<e;i++){const r=(i*37+11)%17,o=r<4?"#3b84b2":r>13?"#6fbde3":null;o&&(t.fillStyle=o,t.fillRect(i,0,1,n));for(let a=0;a<3;a++){const l=(i*23+a*41)%n,c=4+(i*7+a*5)%9;t.fillStyle=a===0?"#e8f9ff":"#a6e4f7";for(let h=0;h<c;h++)t.fillRect(i,(l+h)%n,1,1)}}});return s?ii(s,!0,!0):null}function V_(){const s=si(128,32,2,(t,e,n)=>{t.clearRect(0,0,e,n);const i=[[4,9,4],[12,7,5],[21,10,4],[29,8,5],[38,9,4],[46,7,5],[55,10,4],[62,8,3],[8,12,3],[25,12,3],[42,12,3],[58,12,3]];for(const[r,o,a]of i)for(let l=-a;l<=a;l++)for(let c=-a;c<=a;c++){const h=Math.hypot(c,l);h>a||(t.fillStyle=h>a-1.2?"#bfeaf7":"#f4fbff",t.fillRect(((r+c)%e+e)%e,o+l,1,1))}});return s?ii(s,!0,!1):null}function W_(){const s=si(64,64,2,(t,e,n)=>{const i=e/4;for(let r=0;r<4;r++){const o=r%2===0?"#9a7048":"#8a6240";for(let a=0;a<n;a++)for(let l=0;l<i;l++){const c=(l*13+a*7+r*29^a*3)&15;t.fillStyle=c===0?"#6e4c30":c===9?"#b08458":o,t.fillRect(r*i+l,a,1,1)}t.fillStyle="#3d2a1c",t.fillRect(r*i+i-1,0,1,n),t.fillStyle="#2b2b30",t.fillRect(r*i+3,4,1,1),t.fillRect(r*i+3,n-5,1,1)}});return s?ii(s,!0,!1):null}function X_(){const s=si(24,24,2,t=>{t.fillStyle=B_,t.fillRect(5,1,2,2),t.fillRect(4,3,4,8),t.fillRect(5,11,2,1),t.fillStyle="#d93636",t.fillRect(5,3,2,4),t.fillStyle="#ff6b6b",t.fillRect(5,3,1,2),t.fillStyle="#f4f1ea",t.fillRect(5,7,2,3)});return s?ii(s):null}function Y_(){const s=si(64,64,2,(t,e,n)=>{const i=e/2,r=n/2;for(let o=0;o<n;o++)for(let a=0;a<e;a++){const l=Math.hypot(a+.5-i,o+.5-r);l>=11&&l<=14&&(t.fillStyle=l>=12.2&&l<=13.2?"#e8f9ff":"#7ad3f0",t.fillRect(a,o,1,1))}});return s?ii(s):null}class $n{constructor(){L(this,"pos",[]);L(this,"uv",[])}quad(t,e,n,i,r){this.pos.push(t.x,t.y,t.z,e.x,e.y,e.z,n.x,n.y,n.z,t.x,t.y,t.z,n.x,n.y,n.z,i.x,i.y,i.z);const o=r??[0,0,0,0,0,0,0,0];this.uv.push(o[0],o[1],o[2],o[3],o[4],o[5],o[0],o[1],o[4],o[5],o[6],o[7])}tri(t,e,n,i){this.pos.push(t.x,t.y,t.z,e.x,e.y,e.z,n.x,n.y,n.z);const r=i??[0,0,0,0,0,0];this.uv.push(r[0],r[1],r[2],r[3],r[4],r[5])}build(){const t=new De;return t.setAttribute("position",new xe(this.pos,3)),t.setAttribute("uv",new xe(this.uv,2)),t.computeBoundingSphere(),t}}const ne=(s,t,e)=>({x:s,y:t,z:e});function q_(s,t,e){const n=R=>Math.max(s.minX,Math.min(s.maxX,R)),i=R=>Math.max(s.minZ,Math.min(s.maxZ,R)),r=R=>Array.from(new Set(R.map(w=>Math.round(w*1e6)/1e6))).sort((w,A)=>w-A),o=Math.max(0,s.bevel??0),a=o>0?[s.minX+o,s.maxX-o]:[],l=o>0?[s.minZ+o,s.maxZ-o]:[],c=r([s.minX,s.maxX,...a,...t.flatMap(R=>[n(R.minX),n(R.maxX)])]),h=r([s.minZ,s.maxZ,...l,...t.flatMap(R=>[i(R.minZ),i(R.maxZ)])]),u=c.length-1,f=h.length-1,d=[];for(let R=0;R<f;R++)for(let w=0;w<u;w++){const A=(c[w]+c[w+1])/2,P=(h[R]+h[R+1])/2;d.push(t.find(E=>A>E.minX&&A<E.maxX&&P>E.minZ&&P<E.maxZ)??null)}const g=(R,w)=>R<0||w<0||R>=u||w>=f?void 0:d[w*u+R],_=new $n,m=new $n,p=new $n,b=new $n,S=new $n,y=(R,w,A,P,E,x,C,B)=>{if(!(C>x))return;const O=Math.hypot(P-w,E-A),W=(w+A)/1.8,Y=W+O/1.8;R.quad(ne(w,x,A),ne(P,x,E),ne(P,C,E),ne(w,C,A),B?[W,0,Y,0,Y,1,W,1]:void 0)};for(let R=0;R<f;R++)for(let w=0;w<u;w++){const A=c[w],P=c[w+1],E=h[R],x=h[R+1],C=g(w,R)??null,B=C?C.bottomY:s.y,O=C?m:_,W=e(A,E),Y=e(A,x),H=e(P,x),J=e(P,E),V=o>0&&!C&&P<=s.minX+o+1e-6&&x<=s.minZ+o+1e-6,nt=o>0&&!C&&A>=s.maxX-o-1e-6&&x<=s.minZ+o+1e-6,ct=o>0&&!C&&P<=s.minX+o+1e-6&&E>=s.maxZ-o-1e-6,ft=o>0&&!C&&A>=s.maxX-o-1e-6&&E>=s.maxZ-o-1e-6;if(V){O.tri(ne(P,B,E),ne(A,B,x),ne(P,B,x),[...J,...Y,...H]),y(S,A,x,P,E,0,s.y,!1);continue}if(nt){O.tri(ne(A,B,E),ne(A,B,x),ne(P,B,x),[...W,...Y,...H]),y(S,A,E,P,x,0,s.y,!1);continue}if(ct){O.tri(ne(A,B,E),ne(P,B,x),ne(P,B,E),[...W,...H,...J]),y(b,A,E,P,x,0,s.y,!1);continue}if(ft){O.tri(ne(A,B,E),ne(A,B,x),ne(P,B,E),[...W,...Y,...J]),y(b,A,x,P,E,0,s.y,!1);continue}O.quad(ne(A,B,E),ne(A,B,x),ne(P,B,x),ne(P,B,E),[...W,...Y,...H,...J]);const It=[{n:g(w,R-1),ax:A,az:E,bx:P,bz:E,south:!1},{n:g(w,R+1),ax:A,az:x,bx:P,bz:x,south:!0},{n:g(w-1,R),ax:A,az:E,bx:A,bz:x,south:!1},{n:g(w+1,R),ax:P,az:E,bx:P,bz:x,south:!1}];for(const St of It)St.n===void 0?y(St.south?b:S,St.ax,St.az,St.bx,St.bz,0,C&&St.south?C.waterY:s.y,!1):C&&St.n===null?y(p,St.ax,St.az,St.bx,St.bz,C.bottomY,s.y,!0):C&&St.n&&St.n!==C&&St.n.bottomY<C.bottomY&&y(p,St.ax,St.az,St.bx,St.bz,St.n.bottomY,C.bottomY,!0)}return{top:_.build(),frontWalls:b.build(),sideWalls:S.build(),banks:p.build(),beds:m.build()}}function $_(s){let t=0;for(let e=0;e<s.length;e++){const n=s[e],i=s[(e+1)%s.length];t+=n.x*i.z-i.x*n.z}return t}function hh(s,t){const e=s.length;if(e<3||t===0)return s.map(r=>({x:r.x,z:r.z}));const n=$_(s)>0?1:-1,i=[];for(let r=0;r<e;r++){const o=s[r],a=s[(r+1)%e],l=Math.max(1e-9,Math.hypot(a.x-o.x,a.z-o.z));i.push({x:-(a.z-o.z)/l*n,z:(a.x-o.x)/l*n})}return s.map((r,o)=>{const a=i[(o-1+e)%e],l=i[o],c=Math.max(.2,1+a.x*l.x+a.z*l.z);return{x:r.x+(a.x+l.x)*t/c,z:r.z+(a.z+l.z)*t/c}})}function fc(s,t,e){const n=new Sa;s.forEach((a,l)=>l===0?n.moveTo(a.x,-a.z):n.lineTo(a.x,-a.z)),n.closePath();const i=new mr(n);i.rotateX(-Math.PI/2),i.translate(0,t,0);const r=i.getAttribute("position"),o=new Float32Array(r.count*2);for(let a=0;a<r.count;a++)o[a*2]=r.getX(a)/e,o[a*2+1]=r.getZ(a)/e;return i.setAttribute("uv",new be(o,2)),i}function Z_(s,t,e,n){const i=hh(s,t),r=new $n;let o=0;for(let a=0;a<s.length;a++){const l=(a+1)%s.length,c=s[a],h=s[l],u=Math.hypot(h.x-c.x,h.z-c.z)/1.8;r.quad(ne(c.x,e,c.z),ne(h.x,e,h.z),ne(i[l].x,n,i[l].z),ne(i[a].x,n,i[a].z),[o,1,o+u,1,o+u,0,o,0]),o+=u}return r.build()}const dc=1.6;function K_(s){const e=[{y:s.topY+.012,z:s.z-.06},{y:s.topY-.1,z:s.z+.2},{y:s.bottomY+.01,z:s.z+.2}],n=[0];for(let a=1;a<e.length;a++)n.push(n[a-1]+Math.hypot(e[a].y-e[a-1].y,e[a].z-e[a-1].z));const i=n[n.length-1],r=s.maxX-s.minX,o=new $n;for(let a=0;a<e.length-1;a++){const l=e[a],c=e[a+1],h=(i-n[a])/dc,u=(i-n[a+1])/dc;o.quad(ne(s.minX,c.y,c.z),ne(s.maxX,c.y,c.z),ne(s.maxX,l.y,l.z),ne(s.minX,l.y,l.z),[0,u,r,u,r,h,0,h])}return o.build()}const J_=2600,pc=.85,uh=.28,j_=uh*.45,mc=3.2,Q_=1.9;class tv{constructor(t){L(this,"o");L(this,"lifeLevel");L(this,"state","idle");L(this,"bobberX",0);L(this,"bobberZ",0);L(this,"castWaterY",0);L(this,"castAtMs",0);L(this,"biteAtMs",0);L(this,"biteExpireMs",0);L(this,"nearWater",!1);L(this,"recentCatch",null);L(this,"catchSeq",0);L(this,"hudDirty",!0);L(this,"lastHudEmitMs",0);L(this,"sceneObjects",[]);L(this,"geometries",[]);L(this,"materials",[]);L(this,"textures",[]);L(this,"waterMeshes",[]);L(this,"solidMeshes",[]);L(this,"waterTex");L(this,"waterfalls",[]);L(this,"bobberMesh");L(this,"ringMesh");L(this,"ringMat");L(this,"ringAge",99);L(this,"lineGeo");L(this,"lineMesh");L(this,"biteBadgeEl");L(this,"floaters",[]);L(this,"disposed",!1);this.o=t,this.lifeLevel=t.initialLifeLevel,this.waterTex=this.ownTex(G_());const e=this.ownMat(new Rt({map:this.waterTex??void 0,color:this.waterTex?16777215:2447997,transparent:!0,opacity:.9,side:Zt})),n=this.ownTex(ch()),i=this.ownMat(new Rt({map:n??void 0,color:n?16777215:7691070,side:Zt}));for(const c of t.cfg.basins??[]){const h=this.ownGeo(Z_(c.outline,uh,.005,c.bottomY));this.solidMeshes.push(this.add(new yt(h,i)));const u=this.ownGeo(fc(hh(c.outline,j_),c.waterY,mc));this.addWater(u,e,c.waterY)}for(const c of t.cfg.waterZones){if(!c.platformId||c.shape.kind!=="rect")continue;const h=c.shape,u=[{x:h.minX,z:h.minZ},{x:h.maxX,z:h.minZ},{x:h.maxX,z:h.maxZ},{x:h.minX,z:h.maxZ}];this.addWater(this.ownGeo(fc(u,c.waterY,mc)),e,c.waterY)}for(const c of t.cfg.waterfalls??[])this.buildWaterfall(c);const r=this.ownTex(X_()),o=this.ownMat(new Rt({map:r??void 0,color:r?16777215:14235190,transparent:!0,alphaTest:.1}));this.bobberMesh=this.add(new yt(t.unitPlane,o)),this.bobberMesh.scale.set(.45,.45,1),this.bobberMesh.visible=!1;const a=this.ownTex(Y_());this.ringMat=this.ownMat(new Rt({map:a??void 0,color:16777215,transparent:!0,opacity:0,depthWrite:!1})),this.ringMesh=this.add(new yt(t.unitPlane,this.ringMat)),this.ringMesh.rotation.x=-Math.PI/2,this.ringMesh.visible=!1,this.lineGeo=this.ownGeo(new De().setFromPoints([new N,new N]));const l=this.ownMat(new qc({color:15394003,transparent:!0,opacity:.85}));this.lineMesh=this.add(new Sf(this.lineGeo,l)),this.lineMesh.visible=!1,this.lineMesh.frustumCulled=!1,this.biteBadgeEl=document.createElement("div"),this.biteBadgeEl.className="mine-node-tag",this.biteBadgeEl.style.display="none",this.biteBadgeEl.style.pointerEvents="none",this.biteBadgeEl.innerHTML='<span class="mine-node-badge" style="background:#b3262e;color:#f4f1ea;border-color:#1e1e1e;">! 입질! [Z / 클릭]</span>',t.overlayEl.appendChild(this.biteBadgeEl)}ownGeo(t){return this.geometries.push(t),t}ownMat(t){return this.materials.push(t),t}ownTex(t){return t&&this.textures.push(t),t}add(t){return this.o.scene.add(t),this.sceneObjects.push(t),t}addWater(t,e,n){const i=this.add(new yt(t,e));i.userData.waterY=n,this.waterMeshes.push(i)}buildWaterfall(t){const e=this.ownTex(H_()),n=this.ownMat(new Rt({map:e??void 0,color:e?16777215:7323107,transparent:!0,opacity:.94,side:Zt,depthWrite:!1})),i=this.add(new yt(this.ownGeo(K_(t)),n));i.renderOrder=1,this.solidMeshes.push(i);const r=t.maxX-t.minX,o=(t.minX+t.maxX)/2,a=this.ownTex(V_()),l=this.ownTex(a?a.clone():null);a&&a.repeat.set(Math.max(1,Math.round(r+.8)),1),l&&(l.repeat.set(Math.max(1,Math.round(r+.4)),1),l.needsUpdate=!0);const c=m=>this.ownMat(new Rt({map:m??void 0,color:m?16777215:16055295,transparent:!0,opacity:.9,alphaTest:.05,depthWrite:!1,side:Zt})),h=c(a),u=c(l),f=this.ownGeo(new Ie(r+.8,.9));f.rotateX(-Math.PI/2);const d=this.add(new yt(f,h));d.position.set(o,t.bottomY+.015,t.z+.62),d.renderOrder=2;const g=this.ownGeo(new Ie(r+.4,.5));g.translate(0,.25,0);const _=this.add(new yt(g,u));_.position.set(o,t.bottomY-.04,t.z+.26),_.renderOrder=2,this.waterfalls.push({sheetTex:e,foamFlatTex:a,foamWallTex:l,foamFlat:d,foamWall:_,foamFlatMat:h,foamWallMat:u,phase:0})}setLifeLevel(t){this.lifeLevel=Math.max(1,Math.floor(t||1))}isActive(){return this.state!=="idle"}isBiting(){return this.state==="biting"}isLakeClick(t,e,n){return Na(this.o.cfg,t,e,n)!==null}pickWater(t,e){const n=t.intersectObjects(this.waterMeshes,!1);if(n.length===0)return null;const i=o=>{var a;return o.length?((a=t.intersectObjects(o,!1).find(l=>l.object.visible))==null?void 0:a.distance)??1/0:1/0},r=Math.min(i(e),i(this.solidMeshes));for(const o of n){if(o.distance>=r-1e-4)return null;const a=typeof o.object.userData.waterY=="number"?o.object.userData.waterY:o.point.y,l=Na(this.o.cfg,o.point.x,o.point.z,a);if(l)return{x:o.point.x,z:o.point.z,waterY:l.waterY,zoneId:l.id,distance:o.distance}}return null}handleZPress(t,e){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}if(this.state==="waiting"){this.cancel(!0);return}this.tryCast(t,e)}}handleLakeClick(t,e,n){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}this.state!=="waiting"&&this.tryCast(t,e,n)}}cancel(t=!1){var e,n;this.state!=="idle"&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.hudDirty=!0,t||(n=(e=this.o).onNotice)==null||n.call(e,"낚시를 중단했어요."))}tryCast(t,e,n){var l,c,h;const i=Ne(this.o.map,t,e),r=Ah(this.o.cfg,t,e,n,i,(l=this.o.map.terrain)==null?void 0:l.bridges);if(!r){(h=(c=this.o).onNotice)==null||h.call(c,"물가 가까이에서 낚싯대를 던져 주세요.");return}this.bobberX=r.x,this.bobberZ=r.z,this.castWaterY=r.waterY;const o=performance.now();this.castAtMs=o;const a=this.o.cfg.minWaitSec+Math.random()*Math.max(0,this.o.cfg.maxWaitSec-this.o.cfg.minWaitSec);this.biteAtMs=o+a*1e3,this.biteExpireMs=this.biteAtMs+this.o.cfg.biteWindowSec*1e3,this.state="waiting",this.bobberMesh.visible=!0,this.lineMesh.visible=!0,this.triggerRing(this.bobberX,this.bobberZ),_n.playMagic(),this.hudDirty=!0}reelIn(){var o,a,l,c,h,u;if(this.state!=="biting")return;const t=Ch(this.lifeLevel,this.o.cfg.enhanceStoneChance);this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.triggerRing(this.bobberX,this.bobberZ);const e=(a=(o=this.o).onLootCollected)==null?void 0:a.call(o,{kind:"life_material",materialId:t.materialId,name:t.name,color:t.color,amount:1});t.enhanceStone&&((c=(l=this.o).onLootCollected)==null||c.call(l,{kind:"enhance_stone",name:"강화석",color:"#7FD6C2",amount:1})),(u=(h=this.o).onExpGain)==null||u.call(h,t.lifeExp,t.name),_n.playCoin();const n=e&&e.capped?" (가득 참)":"",i=t.enhanceStone?" + 강화석 1":"",r=`${t.name} 1마리${i}${n}`;this.recentCatch={id:`fish_${++this.catchSeq}`,text:r,color:t.color,atMs:performance.now()},this.spawnFloater(`+${t.name}`,this.bobberX,this.castWaterY+.75,this.bobberZ,t.color),this.hudDirty=!0}triggerRing(t,e){this.ringAge=0,this.ringMesh.position.set(t,this.castWaterY+.02,e),this.ringMesh.visible=!0}spawnFloater(t,e,n,i,r){const o=document.createElement("div");o.className="mine-floater",o.style.display="none",o.textContent=t,o.style.color=r,this.o.overlayEl.appendChild(o),this.floaters.push({el:o,x:e,y:n,z:i,age:0})}update(t,e,n,i){var a,l,c,h;if(this.disposed)return;const r=performance.now(),o=Rh(this.o.cfg,e,n,i);o!==this.nearWater&&(this.nearWater=o,this.hudDirty=!0),this.recentCatch&&r-this.recentCatch.atMs>J_&&(this.recentCatch=null,this.hudDirty=!0),this.state==="waiting"&&r>=this.biteAtMs?(this.state="biting",this.triggerRing(this.bobberX,this.bobberZ),_n.playMagic(),this.hudDirty=!0):this.state==="biting"&&r>=this.biteExpireMs&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",(l=(a=this.o).onNotice)==null||l.call(a,"입질을 놓쳤어요! 다시 낚싯대를 던져 보세요."),this.hudDirty=!0),this.waterTex&&(this.waterTex.offset.x=(this.waterTex.offset.x+t*.03)%1);for(const u of this.waterfalls){u.phase+=t,u.sheetTex&&(u.sheetTex.offset.y=(u.sheetTex.offset.y+t*Q_)%1),u.foamFlatTex&&(u.foamFlatTex.offset.x=(u.foamFlatTex.offset.x+t*.35)%1),u.foamWallTex&&(u.foamWallTex.offset.x=(u.foamWallTex.offset.x-t*.55+1)%1);const f=Math.sin(u.phase*7.5);u.foamWall.scale.set(1,.85+f*.18,1),u.foamFlat.scale.set(1,1,.9+Math.sin(u.phase*4.3)*.12),u.foamWallMat.opacity=.78+f*.14,u.foamFlatMat.opacity=.72+Math.sin(u.phase*5.1+1.3)*.12}if(this.state!=="idle"){const u=(r-this.castAtMs)/1e3,f=this.castWaterY,d=this.state==="biting"?f-.03+Math.sin(u*26)*.1:f+.08+Math.sin(u*3.5)*.03;this.bobberMesh.position.set(this.bobberX,d,this.bobberZ);const g=this.lineGeo.getAttribute("position");g.setXYZ(0,e,i+1.15,n),g.setXYZ(1,this.bobberX,d+.12,this.bobberZ),g.needsUpdate=!0}if(this.ringMesh.visible){this.ringAge+=t;const u=.65;if(this.ringAge>=u)this.ringMesh.visible=!1;else{const f=this.ringAge/u,d=.55+f*1.45;this.ringMesh.scale.set(d,d,1),this.ringMat.opacity=(1-f)*.85}}for(const u of this.floaters)u.age+=t;if(this.hudDirty||this.state==="biting"&&r-this.lastHudEmitMs>60){this.hudDirty=!1,this.lastHudEmitMs=r;const u=this.state==="biting"?Math.max(0,Math.min(100,(this.biteExpireMs-r)/Math.max(1,this.biteExpireMs-this.biteAtMs)*100)):0;(h=(c=this.o).onHudChange)==null||h.call(c,{state:this.state,nearWater:this.nearWater,biteRemainPct:u,recentCatch:this.recentCatch?{id:this.recentCatch.id,text:this.recentCatch.text,color:this.recentCatch.color}:null})}}projectOverlay(t,e,n){if(!this.disposed){if(this.state==="biting"){const i=t(this.bobberX,this.castWaterY+.72,this.bobberZ,e,n);i?(this.biteBadgeEl.style.display="block",this.biteBadgeEl.style.left=`${i.sx}px`,this.biteBadgeEl.style.top=`${i.sy}px`):this.biteBadgeEl.style.display="none"}else this.biteBadgeEl.style.display="none";for(let i=this.floaters.length-1;i>=0;i--){const r=this.floaters[i];if(r.age>=pc){r.el.remove(),this.floaters.splice(i,1);continue}const o=t(r.x,r.y+r.age*1.1,r.z,e,n);o?(r.el.style.display="block",r.el.style.left=`${o.sx}px`,r.el.style.top=`${o.sy}px`,r.el.style.opacity=`${Math.max(0,1-r.age/pc)}`):r.el.style.display="none"}}}dispose(){if(!this.disposed){this.disposed=!0;for(const t of this.sceneObjects)this.o.scene.remove(t);this.sceneObjects.length=0,this.waterMeshes.length=0,this.solidMeshes.length=0,this.waterfalls.length=0;for(const t of this.geometries)t.dispose();for(const t of this.materials)t.dispose();for(const t of this.textures)t.dispose();this.geometries.length=0,this.materials.length=0,this.textures.length=0,this.biteBadgeEl.remove();for(const t of this.floaters)t.el.remove();this.floaters=[]}}}class fh extends Error{}const gc=6e3,ev=1500,oa=1.5,or=1.2,fr=.07,nv=oa*2+fr+.3,_c=or*2+fr+.3,iv=1.25,sv=64/80,Js=236,uo={empty:14206875,mine:15781748,other:10992088},Ki=s=>`${s.toLocaleString("ko-KR")}G`,js=s=>{const t=Math.max(0,Math.ceil(s/1e3));return t>=3600?`${Math.floor(t/3600)}시간 ${Math.floor(t%3600/60)}분`:`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`};class rv{constructor(t){L(this,"o");L(this,"ownedGeos",[]);L(this,"ownedMats",[]);L(this,"textures",new Map);L(this,"materials",new Map);L(this,"frameMats");L(this,"groundGeo");L(this,"frameGeo");L(this,"cursor");L(this,"cursorMat");L(this,"plots",[]);L(this,"meshToTile",new Map);L(this,"interactive",[]);L(this,"panelEl");L(this,"state",null);L(this,"clockOffset",0);L(this,"selection",null);L(this,"selectedCrop","sun_wheat");L(this,"busy",!1);L(this,"fetching",!1);L(this,"refreshSeq",0);L(this,"mutationSeq",0);L(this,"rev",0);L(this,"plotJson",[]);L(this,"liveText","");L(this,"pollTimer",gc/1e3);L(this,"lastFetchAt",0);L(this,"failedOnce",!1);L(this,"panelKey","");L(this,"panelSize",{w:Js,h:140});L(this,"liveEl",null);L(this,"time",0);L(this,"disposed",!1);this.o=t,this.groundGeo=new Ie(oa,or),this.groundGeo.rotateX(-Math.PI/2),this.frameGeo=new Ie(nv,_c),this.frameGeo.rotateX(-Math.PI/2),this.ownedGeos.push(this.groundGeo,this.frameGeo);const e=(n,i={})=>{const r=new Rt({color:n,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,...i});return this.ownedMats.push(r),r};this.frameMats={empty:e(uo.empty),mine:e(uo.mine),other:e(uo.other)},this.cursorMat=e(16773800,{transparent:!0,opacity:.55,depthWrite:!1,polygonOffsetFactor:-3}),this.cursor=new yt(this.groundGeo,this.cursorMat),this.cursor.visible=!1,this.cursor.scale.set(1.04,1,1.06),t.scene.add(this.cursor);for(const n of Ph)this.plots.push(this.buildPlot(n.plotIndex,n.x,n.z));this.panelEl=document.createElement("div"),this.panelEl.className="ui-panel",this.panelEl.setAttribute("role","dialog"),this.panelEl.setAttribute("aria-label","농장 장부"),this.panelEl.style.cssText=`position:absolute;left:0;top:0;width:${Js}px;box-sizing:border-box;padding:10px 12px;pointer-events:auto;visibility:hidden;z-index:20;max-height:calc(100% - 24px);overflow-y:auto;overscroll-behavior:contain;font-family:Pretendard,sans-serif;color:var(--ui-text,#1E1E1E);display:flex;flex-direction:column;gap:8px;`,t.overlayEl.appendChild(this.panelEl),this.refresh()}buildPlot(t,e,n){const i=new yt(this.frameGeo,this.frameMats.empty);i.position.set(e,.015,n),this.o.scene.add(i);const r=[];for(let c=0;c<aa;c++){const h=c%2,u=c>>1,f=e+(h-.5)*(oa+fr),d=n+(u-.5)*(or+fr),g="soil_untilled",_=new yt(this.groundGeo,this.material(g));_.position.set(f,.03,d),this.o.scene.add(_);const m=new yt(this.o.unitPlane,this.material("crop_growing"));m.position.set(f,0,d+.2),m.visible=!1,this.o.scene.add(m);const p={plotIndex:t,tileIndex:c,x:f,z:d,ground:_,crop:m,groundKey:g,cropKey:"",cropScale:1,phase:(t*7+c*3)%6.28,status:"untilled"};r.push(p),this.meshToTile.set(_,p),this.meshToTile.set(m,p),this.interactive.push(_,m)}const o=document.createElement("div");o.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:2px;";const a=document.createElement("span");a.style.cssText="padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;border:1px solid var(--ui-line-strong,#1E1E1E);";const l=document.createElement("span");return l.style.cssText="display:none;padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);",l.textContent="💧 물 필요",o.append(a,l),this.o.overlayEl.appendChild(o),{plotIndex:t,cx:e,cz:n,frame:i,tiles:r,badgeEl:o,ownerEl:a,waterEl:l,badgeKey:""}}material(t){const e=this.materials.get(t);if(e)return e;let n=this.textures.get(t);if(!n){const o=lh(t);o&&(this.textures.set(t,o),n=o)}const i=t.startsWith("crop_"),r=new Rt({map:n??null,color:n?16777215:9071168,alphaTest:i?.35:0,side:i?Zt:yn,polygonOffset:!i,polygonOffsetFactor:-2,polygonOffsetUnits:-2});return this.materials.set(t,r),this.ownedMats.push(r),r}async refresh(){var n,i;if(this.fetching||this.disposed)return;this.fetching=!0,this.lastFetchAt=performance.now();const t=++this.refreshSeq,e=this.mutationSeq;try{const r=await this.o.backend.fetchState();if(this.disposed)return;if(t!==this.refreshSeq||e!==this.mutationSeq){this.pollTimer=Math.min(this.pollTimer,.5);return}this.failedOnce=!1,this.state=r,this.clockOffset=r.serverNow-Date.now(),this.applyState()}catch(r){!this.failedOnce&&!this.disposed&&((i=(n=this.o).onNotice)==null||i.call(n,r instanceof Error?r.message:"농장 정보를 불러오지 못했어요.")),this.failedOnce=!0}finally{this.fetching=!1}}now(){return Date.now()+this.clockOffset}applyState(){if(this.state){for(const t of this.state.plots)this.applyPlot(t);this.renderPanel()}}plotState(t){var e;return(e=this.state)==null?void 0:e.plots[t]}applyPlot(t){const e=this.plots[t.plotIndex];if(!e||!this.state)return;this.state.plots[t.plotIndex]=t;const n=JSON.stringify(t);n!==this.plotJson[t.plotIndex]&&(this.plotJson[t.plotIndex]=n,this.rev++),e.frame.material=t.isMine?this.frameMats.mine:t.ownerNickname?this.frameMats.other:this.frameMats.empty;let i=!1;for(const l of t.tiles){const c=e.tiles[l.tileIndex];if(!c)continue;c.status=l.status;const h=l.status==="untilled"?"soil_untilled":"soil_tilled";if(h!==c.groundKey&&(c.groundKey=h,c.ground.material=this.material(h)),(l.status==="growing"||l.status==="needs_water"||l.status==="withered"||l.status==="ready")&&wi(l.cropId)){const d=`${l.status==="withered"?"crop_withered":l.status==="ready"?"crop_ready":l.status==="needs_water"?"crop_needs_water":"crop_growing"}:${l.cropId}`;d!==c.cropKey&&(c.cropKey=d,c.crop.material=this.material(d));const g=l.totalStages>1?l.stage/(l.totalStages-1):1;c.cropScale=l.status==="ready"||l.status==="withered"?1:.55+.4*g,c.crop.visible=!0}else c.cropKey="",c.crop.visible=!1;l.status==="needs_water"&&(i=!0)}const r=this.state.nextPlotPrice,o=t.isMine?"내 밭":t.ownerNickname??`빈 땅 · ${r===null?"구매 한도":Ki(r)}`,a=`${o}|${t.isMine}|${t.ownerNickname===null}|${i}`;if(a!==e.badgeKey){e.badgeKey=a,e.ownerEl.textContent=o;const l=t.isMine;e.ownerEl.style.background=l?"var(--ui-text,#1E1E1E)":"var(--ui-panel-solid,#F4F1EA)",e.ownerEl.style.color=l?"var(--ui-panel-solid,#F4F1EA)":"var(--ui-text,#1E1E1E)",e.waterEl.style.display=i?"block":"none"}}getInteractiveMeshes(){return this.interactive}pick(t){const e=t.intersectObjects(this.interactive,!1);for(const n of e){if(!n.object.visible)continue;const i=this.meshToTile.get(n.object);if(i)return{plotIndex:i.plotIndex,tileIndex:i.tileIndex,distance:n.distance}}return null}select(t,e){var i;const n=(i=this.plots[t])==null?void 0:i.tiles[e];return this.selection={plotIndex:t,tileIndex:e},n&&(this.cursor.position.set(n.x,.05,n.z),this.cursor.visible=!0),this.renderPanel(!0),{x:(n==null?void 0:n.x)??0,z:((n==null?void 0:n.z)??0)+or*.5+.9}}closePanel(){this.selection&&(this.selection=null,this.cursor.visible=!1,this.panelKey="",this.panelEl.style.visibility="hidden")}async run(t,e,n){var i,r,o,a,l,c,h;if(!(this.busy||this.disposed||((r=(i=this.o).mayAct)==null?void 0:r.call(i))===!1)){this.busy=!0,this.mutationSeq++,this.renderPanel();try{const u=t==="buy"&&((o=this.state)==null?void 0:o.nextPlotPrice)!=null?{...e,expectedPrice:this.state.nextPlotPrice}:e,f=await this.o.backend.act(t,u);if(this.disposed)return;if(this.mutationSeq++,this.state&&f.myPlotCount!==void 0){this.state.myPlotCount=f.myPlotCount,this.state.nextPlotPrice=f.nextPlotPrice??null,this.rev++;for(const d of this.state.plots)this.applyPlot(d)}this.applyPlot(f.plot),(l=(a=this.o).onNotice)==null||l.call(a,n(f))}catch(u){if(this.disposed)return;this.mutationSeq++,(h=(c=this.o).onNotice)==null||h.call(c,u instanceof fh||u instanceof Error?u.message:"농장 일을 처리하지 못했어요."),this.refresh()}finally{this.busy=!1,this.disposed||this.renderPanel()}}}btn(t,e,n,i=!1){const r=document.createElement("button");return r.type="button",r.className=e==="cta"?"ui-btn-point":"ui-btn-sub",r.textContent=t,r.disabled=i||this.busy,r.style.cssText="min-height:44px;min-width:44px;width:100%;font-size:14px;",r.addEventListener("click",n),r}line(t,e=!1){const n=document.createElement("div");return n.textContent=t,n.style.cssText=`font-size:${e?15:13}px;font-weight:${e?800:500};line-height:1.35;`,n}renderPanel(t=!1){const e=this.selection,n=e?this.plotState(e.plotIndex):void 0;if(!e||!n||!this.state){this.panelEl.style.visibility="hidden";return}const i=n.tiles[e.tileIndex],r=this.o.host.getProfile().gold??0,o=`${this.rev}|${e.plotIndex}.${e.tileIndex}|${r}|${this.busy}|${this.selectedCrop}`;if(!t&&o===this.panelKey)return;this.panelKey=o,this.liveEl=null,this.liveText="";const a=[],l=n.isMine?`내 농장 ${e.plotIndex+1}번 · ${e.tileIndex+1}칸`:n.ownerNickname?`${n.ownerNickname} 님의 농장`:`빈 땅 ${e.plotIndex+1}번`;a.push(this.line(l,!0));const c=f=>{const d=this.line(f());this.liveEl={el:d,text:f},a.push(d)},h=f=>f===null?0:f-this.now();if(!n.isMine&&!n.ownerNickname){const f=this.state.nextPlotPrice;a.push(this.line(`내 부지 ${this.state.myPlotCount}/${Ji}`)),f===null?a.push(this.line("부지를 모두 가졌어요.")):(a.push(this.line(`다음 부지 가격 ${Ki(f)} · 보유 ${Ki(r)}`)),a.push(this.btn(`땅 구매 (${Ki(f)})`,"cta",()=>void this.run("buy",{plotIndex:e.plotIndex},()=>`${e.plotIndex+1}번 부지를 샀어요.`),r<f)))}else if(n.isMine&&i){const f=wi(i.cropId)?Zn[i.cropId]:null,d=Fa[i.grade]??Fa[0],g=`밭 등급 ${d.name}`;switch(i.status){case"untilled":case"withered":{i.status==="withered"&&a.push(this.line("작물이 시들었어요. 다시 갈아 주세요.")),a.push(this.line(d.pityCap>0?`${g} · 실패 ${i.failCount??0}/${d.pityCap}`:`${g} · 최고 등급`)),a.push(this.btn("개간하기","cta",()=>void this.run("till",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},()=>"밭을 갈았어요.")));break}case"tilled":{a.push(this.line(g));const _=document.createElement("div");_.style.cssText="display:flex;flex-direction:column;gap:4px;";for(const p of Lh){const b=Zn[p],S=this.btn(`${b.name} ${Ki(b.seedPrice)}`,"sub",()=>{this.selectedCrop=p,this.renderPanel(!0)});S.setAttribute("aria-pressed",String(p===this.selectedCrop)),S.style.minHeight="44px",p===this.selectedCrop&&(S.style.borderColor="var(--ui-text,#1E1E1E)"),p===this.selectedCrop&&(S.style.fontWeight="800"),_.appendChild(S)}a.push(_);const m=Zn[this.selectedCrop];a.push(this.btn("심기","cta",()=>void this.run("plant",{plotIndex:e.plotIndex,tileIndex:e.tileIndex,cropId:m.id},()=>`${m.name}을(를) 심었어요.`),r<m.seedPrice));break}case"growing":a.push(this.line(`${(f==null?void 0:f.name)??"작물"} · 성장 ${i.stage+1}/${i.totalStages}`)),c(()=>i.stage+1>=i.totalStages?`수확까지 ${js(h(i.readyAtMs))}`:`다음 단계까지 ${js(h(i.nextEventAtMs))}`);break;case"needs_water":a.push(this.line(`${(f==null?void 0:f.name)??"작물"} · 물이 필요해요`)),c(()=>`시들기까지 ${js(h(i.witherAtMs))}`),a.push(this.btn("물주기","cta",()=>void this.run("water",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},()=>"물을 줬어요.")));break;case"ready":{const _=i.cropId?Sc(i.cropId,i.grade):0;a.push(this.line(`${(f==null?void 0:f.name)??"작물"} 수확 가능 · ${g}`)),a.push(this.line(`예상 수확 ×${_} · 농사 EXP +${(f==null?void 0:f.lifeExp)??0}`)),a.push(this.btn("수확하기","cta",()=>void this.run("harvest",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},()=>`${(f==null?void 0:f.name)??"작물"} ×${_}을(를) 거뒀어요.`)));break}}}else if(i){const f=wi(i.cropId)?Zn[i.cropId]:null;if(i.status==="needs_water")a.push(this.line(`${(f==null?void 0:f.name)??"작물"}이(가) 목말라요.`)),c(()=>`시들기까지 ${js(h(i.witherAtMs))}`),a.push(this.btn(`물주기 도와주기 (+${mo} 농사 EXP)`,"cta",()=>void this.run("water",{plotIndex:e.plotIndex,tileIndex:e.tileIndex},d=>d.helperExp?`물을 줬어요. 농사 EXP +${d.helperExp}`:"물을 줬어요. (잠시 후에 다시 도우면 EXP를 받아요)")));else{const d=i.status==="growing"?`${(f==null?void 0:f.name)??"작물"}이(가) 자라는 중이에요.`:i.status==="ready"?`${(f==null?void 0:f.name)??"작물"}이(가) 다 익었어요.`:i.status==="withered"?"작물이 시들었어요.":"비어 있는 밭이에요.";a.push(this.line(d)),a.push(this.line("수확은 밭 주인만 할 수 있어요."))}}const u=this.btn("닫기","sub",()=>this.closePanel());u.style.minHeight="44px",a.push(u),this.panelEl.replaceChildren(...a),this.panelSize={w:Js,h:0}}update(t){if(this.disposed)return;this.time+=t,this.pollTimer-=t;const e=performance.now()-this.lastFetchAt;let n=this.pollTimer<=0;if(!n&&this.state&&e>ev){const i=this.now();n=this.state.plots.some(r=>r.tiles.some(o=>o.nextEventAtMs!==null&&o.nextEventAtMs<=i))}n&&!this.busy&&!this.fetching&&!document.hidden?(this.pollTimer=gc/1e3,this.refresh()):this.pollTimer<=0&&(this.pollTimer=1);for(const i of this.plots)for(const r of i.tiles){if(!r.crop.visible)continue;const o=r.status==="needs_water"?Math.sin(this.time*6+r.phase)*.03:0,a=r.status==="ready"?1+Math.sin(this.time*3+r.phase)*.035:1,l=iv*r.cropScale*a;r.crop.scale.set(l*sv*(1+o),l,1)}if(this.cursor.visible&&(this.cursorMat.opacity=.4+Math.sin(this.time*5)*.15),this.liveEl){const i=this.liveEl.text();i!==this.liveText&&(this.liveText=i,this.liveEl.el.textContent=i)}this.selection&&this.renderPanel()}projectOverlay(t,e,n){var u;if(this.disposed)return;for(const f of this.plots){const d=t(f.cx,.15,f.cz-_c/2-.05,e,n);if(!d||!this.state){f.badgeEl.style.visibility="hidden";continue}f.badgeEl.style.visibility="visible",f.badgeEl.style.transform=`translate(${d.sx.toFixed(1)}px,${d.sy.toFixed(1)}px) translate(-50%,-100%)`}const i=this.selection,r=i?(u=this.plots[i.plotIndex])==null?void 0:u.tiles[i.tileIndex]:null;if(!i||!r||!this.panelKey)return;const o=t(r.x,1.6,r.z,e,n);if(!o){this.panelEl.style.visibility="hidden";return}const a=this.panelEl.offsetWidth||Js,l=this.panelEl.offsetHeight||this.panelSize.h||140,c=Math.max(8,Math.min(e-a-8,o.sx-a/2)),h=Math.max(8,Math.min(n-l-8,o.sy-l-10));this.panelEl.style.visibility="visible",this.panelEl.style.transform=`translate(${c.toFixed(0)}px,${h.toFixed(0)}px)`}dispose(){if(!this.disposed){this.disposed=!0;for(const t of this.plots){this.o.scene.remove(t.frame);for(const e of t.tiles)this.o.scene.remove(e.ground),this.o.scene.remove(e.crop);t.badgeEl.remove()}this.o.scene.remove(this.cursor),this.panelEl.remove();for(const t of this.ownedGeos)t.dispose();for(const t of this.ownedMats)t.dispose();for(const t of this.textures.values())t.dispose();this.textures.clear(),this.materials.clear(),this.meshToTile.clear(),this.interactive.length=0,this.plots.length=0}}}const dh="moratorium_farm_demo_v1",ov="이웃 농부 보리",av=1,ts=()=>({tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0,grade:0,failCount:0}),ph=()=>({owner:null,lastActionAt:0,tiles:Array.from({length:aa},ts)});function lv(s){const t=Array.from({length:Ec},ph);return t[av]={owner:"npc",lastActionAt:s,tiles:[{...ts(),tilled:!0,cropId:"sun_wheat",plantedAt:s-36e5,grade:1},{...ts(),tilled:!0,cropId:"amber_carrot",plantedAt:s-36e5},{...ts(),tilled:!0},ts()]},t}function cv(s){try{const t=JSON.parse(localStorage.getItem(dh)??"null");if(Array.isArray(t)&&t.length===Ec&&t.every(e=>Array.isArray(e==null?void 0:e.tiles)&&e.tiles.length===aa))return t}catch{}return lv(s)}function hv(s){let t=cv(Date.now());const e=()=>{try{localStorage.setItem(dh,JSON.stringify(t))}catch{}},n=()=>t.filter(a=>a.owner==="me").length,i=(a,l)=>{const c=t[a],h=c.owner==="me";return{plotIndex:a,ownerNickname:c.owner==="npc"?ov:c.owner==="me"?s.getProfile().nickname:null,isMine:h,tiles:c.tiles.map((u,f)=>({tileIndex:f,grade:u.grade,cropId:u.cropId,...Oa(u,l),...h?{failCount:u.failCount}:{}}))}},r=a=>{const l=n();return{serverNow:a,myPlotCount:l,nextPlotPrice:l<Ji?yr[l]:null,plots:t.map((c,h)=>i(h,a))}},o=a=>new fh(a);return{async fetchState(){return r(Date.now())},async act(a,l){var m;const c=Date.now(),h=t[l.plotIndex];if(!h)throw o("그런 농장 부지는 없습니다.");const u=s.getProfile().gold??0,f=l.tileIndex===void 0?void 0:h.tiles[l.tileIndex],d=f?Oa(f,c).status:null;let g;if(a==="buy"){if(h.owner)throw o("이미 다른 분이 산 부지입니다.");const p=n();if(p>=Ji)throw o(`농장 부지는 최대 ${Ji}곳까지 살 수 있어요.`);const b=yr[p];if(l.expectedPrice!==void 0&&l.expectedPrice!==b)throw o("부지 가격이 바뀌었어요. 다시 확인해 주세요.");if(u<b)throw o("골드가 부족합니다.");t[l.plotIndex]={...ph(),owner:"me",lastActionAt:c},s.patchProfile(S=>({...S,gold:(S.gold??0)-b}))}else{if(!f)throw o("그런 밭은 없습니다.");const p=h.owner==="me";if(a==="water"){if(!h.owner)throw o("주인이 없는 부지예요.");if(d!=="needs_water")throw o("지금은 물이 필요하지 않아요.");f.lastWateredAt=c,f.waterCount+=1,p?h.lastActionAt=c:(g=mo,s.patchProfile(b=>{const S=Mr(b);return{...S,lifeLicenses:za(ar(S),"farming",mo).licenses}}))}else{if(!p)throw o("내 농장 부지가 아닙니다.");if(h.lastActionAt=c,a==="till"){if(d!=="untilled"&&d!=="withered")throw o("이미 갈아 둔 밭이에요.");const b=Ih(f.grade,f.failCount);Object.assign(f,{tilled:!0,grade:b.grade,failCount:b.failCount,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0})}else if(a==="plant"){if(!wi(l.cropId))throw o("심을 수 없는 작물입니다.");const b=Zn[l.cropId];if(d!=="tilled")throw o("먼저 밭을 갈아야 해요.");if(u<b.seedPrice)throw o("골드가 부족합니다.");Object.assign(f,{cropId:b.id,plantedAt:c,lastWateredAt:null,waterCount:0}),s.patchProfile(S=>({...S,gold:(S.gold??0)-b.seedPrice}))}else{if(d!=="ready"||!wi(f.cropId))throw o("아직 수확할 수 없어요.");const b=Zn[f.cropId],S=Sc(b.id,f.grade);if((((m=Mr(s.getProfile()).lifeMaterials)==null?void 0:m[b.materialId])??0)+S>Ba)throw o(`재료 보유 상한(${Ba.toLocaleString("en-US")})을 초과해 수확할 수 없습니다.`);Object.assign(f,{tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0}),s.patchProfile(R=>{var P;const w=Mr(R),A=((P=w.lifeMaterials)==null?void 0:P[b.materialId])??0;return{...w,lifeLicenses:za(ar(w),"farming",b.lifeExp).licenses,lifeMaterials:{...w.lifeMaterials,[b.materialId]:A+S}}})}}}e();const _=n();return{plot:i(l.plotIndex,c),helperExp:g,...a==="buy"?{myPlotCount:_,nextPlotPrice:_<Ji?yr[_]:null}:{}}}}}const vc={idle:"new_idle_woman",walk1:"walk1_woman",walk2:"walk2_woman",walk3:"walk3_woman",heart:"heart_woman",hello1:"new_hello1_woman",hello2:"new_hello2_woman",hello3:"new_hello3_woman",sit:"new_sit_woman"},uv={wave:{frames:["hello1","hello2","hello3","hello2"],fps:8},heart:{frames:["heart"],fps:1},sit:{frames:["sit"],fps:1}},fo=["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"],fv=4.2,dv=s=>s==="sit"?1/0:fv,pv=new He(new N(0,1,0),0),mv=2.65,gv=512/768,_v=2.25,vv=64/96,xv=16,Mv=150,po=90,yv=96,xc=7033398,Mc=5521451,Sv=.32,Ev=.5,yc=1;class wv{constructor(t,e,n="solaris_plaza"){L(this,"host");L(this,"opts");L(this,"map");L(this,"placeSeq");L(this,"renderer");L(this,"scene");L(this,"camera");L(this,"unitPlane");L(this,"shadowGeo");L(this,"shadowMat");L(this,"ownedGeometries",[]);L(this,"ownedMaterials",[]);L(this,"ownedTextures",[]);L(this,"alphaMasks",new Map);L(this,"customTextures",null);L(this,"raycaster",new ad);L(this,"pointerNdc",new xt);L(this,"projVec",new N);L(this,"props",[]);L(this,"interactiveMeshes",[]);L(this,"walkableMeshes",[]);L(this,"terrainSolidMeshes",[]);L(this,"wallClipPlanes",[]);L(this,"hitTargets",new Map);L(this,"actors",new Map);L(this,"actorSnapshots",new Map);L(this,"renderFailedIds",new Set);L(this,"blockedIds",new Set);L(this,"selfActor");L(this,"mineCtrl",null);L(this,"mineAlphaTextures",[]);L(this,"fishingCtrl",null);L(this,"platformFades",[]);L(this,"farmCtrl",null);L(this,"latestProfile");L(this,"selfLifeLevel",1);L(this,"portalGlowMesh",null);L(this,"portalPulse",0);L(this,"sunMesh",null);L(this,"handGroup",null);L(this,"sunsetActive",!1);L(this,"sunsetElapsed",0);L(this,"manualLighting","day");L(this,"activeTint",new kt(16777215));L(this,"skyColor",new kt(7648238));L(this,"fog");L(this,"overlayEl",null);L(this,"keys",new Set);L(this,"clickTarget",null);L(this,"inputPaused",!1);L(this,"camTargetX",0);L(this,"camTargetY",0);L(this,"camTargetZ",0);L(this,"camDist");L(this,"camTargetDist");L(this,"camPitchDeg");L(this,"camLookY");L(this,"syncTimer",0);L(this,"lastSyncedWire",{x:0,z:0});L(this,"pendingMoves",[]);L(this,"pendingCorrection",null);L(this,"lastTimeMs",0);L(this,"rafId",0);L(this,"destroyed",!1);L(this,"disposed",!1);L(this,"contextLost",!1);L(this,"contextLostTimer",0);L(this,"consecutiveFrameErrors",0);L(this,"lastResize",{w:0,h:0,dpr:0});L(this,"pointerDownPos",null);L(this,"activePointers",new Map);L(this,"primaryPointerId",null);L(this,"pinchActive",!1);L(this,"pinchIds",null);L(this,"pinchStartSpan",0);L(this,"pinchStartCamDist",0);L(this,"suppressNextTap",!1);L(this,"onKeyDownBound");L(this,"onKeyUpBound");L(this,"onBlurBound");L(this,"onVisibilityBound");L(this,"onPointerDownBound");L(this,"onPointerUpBound");L(this,"onPointerMoveBound");L(this,"onPointerCancelBound");L(this,"onGestureStartBound");L(this,"onWheelBound");L(this,"onContextLostBound");L(this,"onContextRestoredBound");L(this,"waterOccluderCache",null);L(this,"loop",t=>{var n,i;if(this.destroyed||(this.rafId=window.requestAnimationFrame(this.loop),this.contextLost))return;const e=Math.min(.05,Math.max(.001,(t-this.lastTimeMs)/1e3));this.lastTimeMs=t;try{this.update(e),this.renderer.render(this.scene,this.camera),this.projectOverlay(),this.consecutiveFrameErrors=0}catch(r){this.consecutiveFrameErrors++,console.error("[field25d] frame error",r),this.consecutiveFrameErrors>=3&&(this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),(i=(n=this.opts).onContextLost)==null||i.call(n))}});this.host=t,this.opts=e,this.latestProfile=e.profile,this.map=Dh[n],this.placeSeq=e.placeSeq??0;const i=ka(this.map.camera,this.map.camera.defaultDist);this.camDist=i.dist,this.camTargetDist=i.dist,this.camPitchDeg=i.pitchDeg,this.camLookY=i.lookY,this.blockedIds=new Set(e.profile.blockedIds??[]),this.skyColor.setHex(this.map.lighting.day.sky),this.selfLifeLevel=ar(e.profile)[this.lifeSkill].level,this.onKeyDownBound=this.handleKeyDown.bind(this),this.onKeyUpBound=this.handleKeyUp.bind(this),this.onBlurBound=()=>this.clearHeldInput(),this.onVisibilityBound=()=>{document.hidden?(this.clearHeldInput(),window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0):this.contextLost&&this.scheduleContextLostFallback()},this.onPointerDownBound=this.handlePointerDown.bind(this),this.onPointerUpBound=this.handlePointerUp.bind(this),this.onPointerMoveBound=this.handlePointerMove.bind(this),this.onPointerCancelBound=this.handlePointerCancel.bind(this),this.onGestureStartBound=r=>r.preventDefault(),this.onWheelBound=this.handleWheel.bind(this),this.onContextLostBound=r=>{r.preventDefault(),this.contextLost=!0,this.scheduleContextLostFallback()},this.onContextRestoredBound=()=>{this.contextLost=!1,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,this.lastTimeMs=performance.now()}}get lifeSkill(){return this.map.mining?this.map.mining.activity??"mining":this.map.fishing?"fishing":"farming"}getEffectiveDpr(){var e;const t=typeof window<"u"&&(((e=window.matchMedia)==null?void 0:e.call(window,"(pointer: coarse)").matches)||window.innerWidth<=820);return Math.min(window.devicePixelRatio||1,t?1.5:2)}scheduleContextLostFallback(){window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,!(this.destroyed||!this.contextLost||document.hidden)&&(this.contextLostTimer=window.setTimeout(()=>{var t,e;!this.destroyed&&this.contextLost&&!document.hidden&&((e=(t=this.opts).onContextLost)==null||e.call(t))},1e4))}async init(){const t=Math.max(1,this.host.clientWidth||1280),e=Math.max(1,this.host.clientHeight||720),n=this.getEffectiveDpr(),i=new W0({antialias:!0,alpha:!1,powerPreference:"high-performance"});i.setPixelRatio(n),i.setSize(t,e,!1),this.lastResize={w:t,h:e,dpr:n},i.outputColorSpace=he,i.localClippingEnabled=!0,i.domElement.style.cssText="display:block;width:100%;height:100%;touch-action:none;",i.domElement.style.cursor=Hi.default,this.renderer=i;const{lighting:r}=this.map;if(this.scene=new _f,this.scene.background=this.skyColor.clone(),this.fog=new xa(r.day.fog,r.fogNear,r.fogFar),this.scene.fog=this.fog,this.camera=new $e(this.map.camera.fov,t/e,.2,220),this.unitPlane=new Ie(1,1),this.unitPlane.translate(0,.5,0),this.ownedGeometries.push(this.unitPlane),this.shadowGeo=new rs(1,20),this.shadowGeo.rotateX(-Math.PI/2),this.ownedGeometries.push(this.shadowGeo),this.shadowMat=new Rt({color:2503250,transparent:!0,opacity:.24,depthWrite:!1}),this.ownedMaterials.push(this.shadowMat),this.destroyed){this.disposeResources();return}this.host.innerHTML="",this.host.appendChild(i.domElement);const o=document.createElement("div");if(o.setAttribute("data-plaza-text-overlay","true"),o.style.cssText="position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:10;user-select:none;",this.host.appendChild(o),this.overlayEl=o,this.buildSkyAndHand(),await Promise.all([this.buildFloorAndBackdrop(),this.buildProps(),this.loadCustomSprites()]),this.destroyed){this.disposeResources();return}if(this.buildSelfActor(this.opts.profile),this.pendingCorrection){const l=this.pendingCorrection;this.pendingCorrection=null,this.applyServerPosition(l)}if(this.camTargetX=this.selfActor.x,this.camTargetY=Ne(this.map,this.selfActor.x,this.selfActor.z),this.camTargetZ=this.selfActor.z,this.updateCamera(1),this.map.mining&&this.overlayEl){this.mineCtrl=new z_({scene:this.scene,unitPlane:this.unitPlane,shadowGeo:this.shadowGeo,shadowMat:this.shadowMat,overlayEl:this.overlayEl,map:this.map,cfg:this.map.mining,initialLifeLevel:this.selfLifeLevel,onHudChange:l=>{var c,h;return(h=(c=this.opts).onMiningHudChange)==null?void 0:h.call(c,l)},onLootCollected:l=>{var c,h;return(h=(c=this.opts).onMiningLoot)==null?void 0:h.call(c,l)},onExpGain:l=>{var c,h;return(h=(c=this.opts).onLifeExp)==null?void 0:h.call(c,this.lifeSkill,l)},onNotice:l=>{var c,h;return(h=(c=this.opts).onFieldNotice)==null?void 0:h.call(c,l)}});for(const l of this.mineCtrl.getVeinTextures()){const c=this.buildAlphaMask(l);c&&(this.alphaMasks.set(l,c),this.mineAlphaTextures.push(l))}}if(this.map.fishing&&this.overlayEl&&(this.fishingCtrl=new tv({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,map:this.map,cfg:this.map.fishing,initialLifeLevel:this.selfLifeLevel,onHudChange:l=>{var c,h;return(h=(c=this.opts).onFishingHudChange)==null?void 0:h.call(c,l)},onLootCollected:l=>{var c,h;return(h=(c=this.opts).onMiningLoot)==null?void 0:h.call(c,l)},onExpGain:l=>{var c,h;return(h=(c=this.opts).onLifeExp)==null?void 0:h.call(c,this.lifeSkill,l)},onNotice:l=>{var c,h;return(h=(c=this.opts).onFieldNotice)==null?void 0:h.call(c,l)}})),this.map.id==="solaris_farm"&&this.overlayEl){const l=this.opts.farm??{getProfile:()=>this.latestProfile,patchProfile:()=>{}};this.farmCtrl=new rv({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,backend:l.remote??hv({getProfile:()=>this.latestProfile,patchProfile:c=>l.patchProfile(c)}),host:{getProfile:()=>this.latestProfile},mayAct:l.mayAct,onNotice:c=>{var h,u;return(u=(h=this.opts).onFieldNotice)==null?void 0:u.call(h,c)}})}for(const l of this.map.npcs){const c=Uh.find(h=>h.id===l.id);c&&this.upsertActor({...c,x:l.x,y:l.z,facing:l.facing})}window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("keyup",this.onKeyUpBound),window.addEventListener("blur",this.onBlurBound),document.addEventListener("visibilitychange",this.onVisibilityBound);const a=i.domElement;a.addEventListener("pointerdown",this.onPointerDownBound),window.addEventListener("pointermove",this.onPointerMoveBound),window.addEventListener("pointerup",this.onPointerUpBound),window.addEventListener("pointercancel",this.onPointerCancelBound),a.addEventListener("lostpointercapture",this.onPointerCancelBound),a.addEventListener("gesturestart",this.onGestureStartBound,{passive:!1}),a.addEventListener("gesturechange",this.onGestureStartBound,{passive:!1}),a.addEventListener("wheel",this.onWheelBound,{passive:!1}),a.addEventListener("webglcontextlost",this.onContextLostBound),a.addEventListener("webglcontextrestored",this.onContextRestoredBound),this.lastTimeMs=performance.now(),this.rafId=window.requestAnimationFrame(this.loop)}async loadTexture(t,e=!1){if(t.startsWith("procedural:")){const n=ic(t.slice(11));if(!n)return console.warn(`[field25d] unknown procedural texture: ${t}`),null;n.colorSpace=he,n.magFilter=e?Fe:ae,n.minFilter=e?Fe:ae,this.ownedTextures.push(n);const i=this.buildAlphaMask(n);return i&&this.alphaMasks.set(n,i),n}return new Promise(n=>{new nh().load(t,r=>{if(this.destroyed){r.dispose(),n(null);return}r.colorSpace=he,r.magFilter=e?Fe:ae,r.minFilter=e?vn:Fe,this.ownedTextures.push(r);const o=this.buildAlphaMask(r);o&&this.alphaMasks.set(r,o),n(r)},void 0,()=>{console.warn(`[field25d] failed to load texture: ${t}`),n(null)})})}buildAlphaMask(t){try{const e=t.image,n=(e==null?void 0:e.naturalWidth)||(e==null?void 0:e.width)||0,i=(e==null?void 0:e.naturalHeight)||(e==null?void 0:e.height)||0;if(!(n>0&&i>0))return null;const r=Math.min(1,yv/Math.max(n,i)),o=Math.max(1,Math.round(n*r)),a=Math.max(1,Math.round(i*r)),l=document.createElement("canvas");l.width=o,l.height=a;const c=l.getContext("2d",{willReadFrequently:!0});if(!c)return null;c.drawImage(e,0,0,o,a);const h=c.getImageData(0,0,o,a).data,u=new Uint8Array(o*a);for(let f=0;f<u.length;f++)u[f]=h[f*4+3];return{w:o,h:a,alpha:u}}catch{return null}}async loadCustomSprites(){const t=Object.keys(vc),e=await Promise.all(t.map(n=>this.loadTexture(`./assets/sprites/user-temp/${vc[n]}.png`,!0)));this.destroyed||e.every(n=>n!==null)&&(this.customTextures=Object.fromEntries(t.map((n,i)=>[n,e[i]])))}buildSkyAndHand(){if(!this.map.lighting.hasSunsetHand)return;const t=this.map.lighting.sunPos??{x:1.5,y:22,z:-46},e=new rs(4.2,32),n=new Rt({color:16774084,fog:!1,depthWrite:!1});this.ownedGeometries.push(e),this.ownedMaterials.push(n);const i=new yt(e,n);i.position.set(t.x,t.y,t.z),this.scene.add(i),this.sunMesh=i;const r=new Kn,o=new Rt({color:1448236,transparent:!0,opacity:.94,fog:!1}),a=new Rt({color:15777872,transparent:!0,opacity:.72,fog:!1});this.ownedMaterials.push(o,a);const l=(h,u,f,d,g,_,m=0)=>{const p=new Ie(h,u);this.ownedGeometries.push(p);const b=new yt(p,_);b.position.set(f,d,g),b.rotation.z=m,r.add(b)};l(5.6,12,0,10,0,o),l(5.9,12,0,10,-.05,a),l(7.8,5.4,0,2.2,.05,o),l(8.1,5.7,0,2.2,-.05,a);const c=[[-3.1,-2.5,.2],[-1.55,-3.2,.08],[0,-3.5,0],[1.55,-3.1,-.08],[3.1,-2.2,-.2]];for(const[h,u,f]of c)l(1.15,5,h,u,.05,o,f),l(1.3,5.15,h,u,-.05,a,f);r.position.set(t.x,t.y+20,t.z+1),r.visible=!1,this.scene.add(r),this.handGroup=r}async buildFloorAndBackdrop(){var c,h,u;const{floor:t,backdrop:e}=this.map;let n;const i=((c=this.map.fishing)==null?void 0:c.basins)??[];if(i.length>0){const f=t.width/2,d=t.depth/2,g=new Sa;g.moveTo(-f,-d),g.lineTo(f,-d),g.lineTo(f,d),g.lineTo(-f,d),g.closePath();for(const p of i){const b=new ta;p.outline.forEach((S,y)=>y===0?b.moveTo(S.x,-S.z):b.lineTo(S.x,-S.z)),b.closePath(),g.holes.push(b)}n=new mr(g),n.rotateX(-Math.PI/2);const _=n.getAttribute("position"),m=new Float32Array(_.count*2);for(let p=0;p<_.count;p++)m[p*2]=(_.getX(p)+f)/t.width,m[p*2+1]=1-(_.getZ(p)+d)/t.depth;n.setAttribute("uv",new be(m,2))}else n=new Ie(t.width,t.depth),n.rotateX(-Math.PI/2);this.ownedGeometries.push(n);const r=await this.loadTexture(t.texture,!1);if(this.destroyed)return;r&&(r.wrapS=t.mirrored?as:Ze,r.wrapT=t.mirrored?as:Ze,r.repeat.set(t.repeatX,t.repeatZ),r.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy()));const o=new Rt({map:r??void 0,color:r?16777215:15195334});this.ownedMaterials.push(o);const a=new yt(n,o);if(this.scene.add(a),this.walkableMeshes.push(a),this.buildTerrain(r),(u=(h=this.map.terrain)==null?void 0:h.walls)!=null&&u.sides.includes("north"))return;const l=await this.loadTexture(e.texture,!0);if(!this.destroyed&&l){const f=new Rt({map:l,transparent:!0,alphaTest:.05,depthWrite:!1,fog:e.texture!=="procedural:lumber_wall"});this.ownedMaterials.push(f);const d=new yt(this.unitPlane,f);d.scale.set(e.width,e.height,1),d.position.set(0,-.05,e.z),this.scene.add(d)}}buildTerrain(t){const e=this.map.terrain;if(!e)return;const n=new Rt({map:t??void 0,color:t?15920612:6054e3}),i=new Rt({color:3488333,side:Zt}),r=new Rt({color:4541283,side:Zt}),o=new Rt({map:t??void 0,color:t?14341062:5198950,side:Zt});this.ownedMaterials.push(n,i,r,o);let a=i,l=i;this.map.fishing&&e.ramps.length>0&&(a=new Rt({color:Mc,side:Zt}),l=new Rt({color:xc,side:Zt}),this.ownedMaterials.push(a,l));for(const c of e.platforms){const h=this.getPlatformChannels(c);if(h.length>0){this.buildChanneledPlatform(c,h,n);continue}const u=c.maxX-c.minX,f=c.maxZ-c.minZ,d=new en(u,c.y,f);this.ownedGeometries.push(d);const g=[i,i,n,i,r,i],_=new yt(d,g);_.position.set((c.minX+c.maxX)/2,c.y/2,(c.minZ+c.maxZ)/2),this.scene.add(_),this.walkableMeshes.push(_)}for(const c of e.ramps){const h=c.minX,u=c.maxX,f=c.minZ,d=c.maxZ,g=c.fromY,_=c.axis==="x"?c.toY:c.fromY,m=c.axis==="z"?c.toY:c.fromY,p=c.toY,b=new Float32Array([h,g,f,h,m,d,u,p,d,h,g,f,u,p,d,u,_,f]),S=new Float32Array([0,0,0,1,1,1,0,0,1,1,1,0]),y=new De;y.setAttribute("position",new be(b,3)),y.setAttribute("uv",new be(S,2)),y.computeVertexNormals(),this.ownedGeometries.push(y);const R=new yt(y,o);this.scene.add(R),this.walkableMeshes.push(R);const w=new Float32Array([h,0,f,h,g,f,h,m,d,h,0,f,h,m,d,h,0,d,u,0,f,u,p,d,u,_,f,u,0,f,u,0,d,u,p,d,h,0,f,u,_,f,h,g,f,h,0,f,u,0,f,u,_,f,h,0,d,h,m,d,u,p,d,h,0,d,u,p,d,u,0,d]),A=new De;A.setAttribute("position",new be(w,3)),A.computeVertexNormals(),A.addGroup(0,18,0),A.addGroup(18,6,1),this.ownedGeometries.push(A);const P=new yt(A,[a,l]);this.scene.add(P),this.terrainSolidMeshes.push(P)}for(const c of e.bridges??[])this.buildBridge(c);if(e.walls){const{bounds:c,units:h}=this.map,u=e.walls.marginX??0,f=e.walls.marginZ??0,d=c.minX/h-u,g=c.maxX/h+u,_=c.minZ/h-f,m=c.maxZ/h+f,p=g-d,b=m-_,S=e.walls.height,y=new kt(e.walls.color??3225421),R=new kt(e.walls.sideColor??3817817),w=new kt(e.walls.trimColor??1119004),A=new kt(1645608),P=new Rt({vertexColors:!0,fog:!1}),E=new Rt({color:w});this.ownedMaterials.push(P,E);const x=(B,O,W=0,Y=2.8)=>{const H=new Ie(B,S,W!==0?12:1,6),J=H.attributes.position,V=new Float32Array(J.count*3),nt=new kt,ct=B/2;for(let ft=0;ft<J.count;ft++){const It=(J.getY(ft)+S/2)/S;if(It<.16)nt.copy(A).lerp(O,It/.16);else if(It<=.62)nt.copy(O);else{const St=(It-.62)/.38;nt.copy(O).lerp(w,St*St*(3-2*St))}if(W!==0){const St=W>0?ct-J.getX(ft):ct+J.getX(ft);if(St<Y){const q=Math.max(0,Math.min(1,1-St/Y));nt.lerp(w,q*q*(3-2*q))}}V[ft*3]=nt.r,V[ft*3+1]=nt.g,V[ft*3+2]=nt.b}return H.setAttribute("color",new be(V,3)),this.ownedGeometries.push(H),H};this.wallClipPlanes=[];for(const B of e.walls.sides){const O=B==="north"||B==="south",Y=x(O?p:b,O?y:R,B==="west"?-1:B==="east"?1:0),H=new yt(Y,P);B==="north"?(H.position.set((d+g)/2,S/2,_),this.wallClipPlanes.push(new He(new N(0,0,1),-_))):B==="south"?(H.position.set((d+g)/2,S/2,m),H.rotation.y=Math.PI,this.wallClipPlanes.push(new He(new N(0,0,-1),m))):B==="west"?(H.position.set(d,S/2,(_+m)/2),H.rotation.y=Math.PI/2,this.wallClipPlanes.push(new He(new N(1,0,0),-d))):(H.position.set(g,S/2,(_+m)/2),H.rotation.y=-Math.PI/2,this.wallClipPlanes.push(new He(new N(-1,0,0),g))),this.scene.add(H)}const C=e.walls.cornerBevel??0;if(C>0){const B=C*Math.SQRT2,O=Math.SQRT1_2,W=[{x:d+C/2,z:_+C/2,ry:Math.PI/4,fade:0,nx:O,nz:O,c:-O*(d+_+C)},{x:g-C/2,z:_+C/2,ry:-Math.PI/4,fade:0,nx:-O,nz:O,c:O*(g-_-C)},{x:d+C/2,z:m-C/2,ry:3*Math.PI/4,fade:-1,nx:O,nz:-O,c:O*(-d+m-C)},{x:g-C/2,z:m-C/2,ry:-3*Math.PI/4,fade:1,nx:-O,nz:-O,c:O*(g+m-C)}];for(const Y of W){const H=x(B,R,Y.fade,B*.85),J=new yt(H,P);J.position.set(Y.x,S/2,Y.z),J.rotation.y=Y.ry,this.scene.add(J),this.wallClipPlanes.push(new He(new N(Y.nx,0,Y.nz),Y.c))}}if(e.walls.beams){const B=new Rt({color:2760987,fog:!1});this.ownedMaterials.push(B);for(const O of[-4.5,-.5,3.5]){if(O<=_||O>=m)continue;const W=new en(p,.24,.26);this.ownedGeometries.push(W);const Y=new yt(W,B);Y.position.set((d+g)/2,S-.45,O),this.scene.add(Y)}}e.walls.sides.includes("south")||this.addFrontFadeStrip(e.walls.trimColor??1119004,p,(d+g)/2,m)}else if(e.frontFadeColor!==void 0){const{bounds:c,units:h}=this.map,u=c.minX/h,f=c.maxX/h,d=c.minZ/h,g=c.maxZ/h,_=16,m=g-d+20;if(this.addGroundFadeStrip(e.frontFadeColor,_,m,u-.8-_/2,(d+g)/2,"west"),this.addGroundFadeStrip(e.frontFadeColor,_,m,f+.8+_/2,(d+g)/2,"east"),e.frontFadeSouth){const b=f-u+2*(_+.8);this.addGroundFadeStrip(e.frontFadeColor,b,14,(u+f)/2,g+.4+14/2,"south")}}if(e.road){const{bounds:c,units:h}=this.map,u=(c.maxZ-c.minZ)/h+2,f=(e.road.texture??"procedural:lumber_road").replace("procedural:",""),d=ic(f);d&&(d.wrapS=In,d.wrapT=Ze,d.repeat.set(1,Math.max(1,Math.round(u/3))),this.ownedTextures.push(d));const g=new Rt({map:d??void 0,color:d?16777215:11570780});this.ownedMaterials.push(g);const _=new Ie(e.road.width,u);_.rotateX(-Math.PI/2),this.ownedGeometries.push(_);const m=new yt(_,g);m.position.set(0,.012,(c.minZ+c.maxZ)/(2*h)),this.scene.add(m),this.walkableMeshes.push(m)}}getWaterOccluders(){return this.waterOccluderCache||(this.waterOccluderCache=[...this.walkableMeshes,...this.terrainSolidMeshes]),this.waterOccluderCache}getPlatformChannels(t){var i;const e=((i=this.map.fishing)==null?void 0:i.waterZones)??[],n=[];for(const r of e){if(r.platformId!==t.id||r.shape.kind!=="rect")continue;const o=r.shape;n.push({minX:Math.max(t.minX,o.minX),maxX:Math.min(t.maxX,o.maxX),minZ:Math.max(t.minZ,o.minZ),maxZ:Math.min(t.maxZ,o.maxZ),waterY:r.waterY,bottomY:Nh(r)})}return n.filter(r=>r.maxX>r.minX&&r.maxZ>r.minZ)}buildChanneledPlatform(t,e,n){const{floor:i}=this.map,r=new Rt({color:xc,side:Zt}),o=new Rt({color:Mc,side:Zt}),a=n.clone();this.ownedMaterials.push(r,o,a);const l=i.width/2,c=i.depth/2,h=q_(t,e,(_,m)=>[(_+l)/i.width,1-(m+c)/i.depth]);this.ownedGeometries.push(h.top,h.frontWalls,h.sideWalls,h.banks,h.beds);const u=ch();u&&this.ownedTextures.push(u);const f=new Rt({map:u??void 0,color:u?16777215:7691070,side:Zt}),d=new Rt({color:3878952});this.ownedMaterials.push(f,d);const g=new yt(h.top,a);this.scene.add(g),this.walkableMeshes.push(g);for(const[_,m]of[[h.frontWalls,r],[h.sideWalls,o],[h.banks,f],[h.beds,d]]){const p=new yt(_,m);this.scene.add(p),this.terrainSolidMeshes.push(p)}this.platformFades.push({def:t,materials:[a,r,o,f,d],faded:!1})}updatePlatformFades(t,e){if(this.platformFades.length===0)return;const n=Ne(this.map,t,e);for(const i of this.platformFades){const r=i.def,o=e<r.minZ&&n<r.y-Ev&&t>r.minX-yc&&t<r.maxX+yc;if(o!==i.faded){i.faded=o;for(const a of i.materials)a.transparent=o,a.opacity=o?Sv:1,a.depthWrite=!o,a.needsUpdate=!0}}}buildBridge(t){const e=t.axis==="x",n=e?t.maxX-t.minX:t.maxZ-t.minZ,i=e?t.maxZ-t.minZ:t.maxX-t.minX,r=new Kn;r.position.set((t.minX+t.maxX)/2,0,(t.minZ+t.maxZ)/2),e||(r.rotation.y=Math.PI/2),this.scene.add(r);const o=W_();o&&(o.repeat.set(Math.max(1,Math.round(n/1.1)),1),this.ownedTextures.push(o));const a=new Rt({map:o??void 0,color:o?16777215:10121288}),l=new Rt({color:7031343}),c=new Rt({color:5913894}),h=new Rt({color:4862496});this.ownedMaterials.push(a,l,c,h);const u=.14,f=new en(n,u,i);f.translate(0,t.deckY-u/2,0);const d=new yt(f,a);r.add(d),this.walkableMeshes.push(d);const g=new en(n+.2,.16,.16),_=new en(n,.07,.07),m=.75,p=new en(.1,m,.1);p.translate(0,m/2,0),this.ownedGeometries.push(f,g,_,p);const b=i/2-.06;for(const A of[-1,1]){const P=new yt(g,h);P.position.set(0,t.deckY-u-.08,A*(i/2-.25)),r.add(P);for(const E of[m-.04,m*.5]){const x=new yt(_,l);x.position.set(0,t.deckY+E,A*b),r.add(x),this.terrainSolidMeshes.push(x)}}const S=Math.max(2,Math.round(n/1)+1),y=new _l(p,c,S*2),R=new se;let w=0;for(const A of[-1,1])for(let P=0;P<S;P++){const E=-n/2+.08+(n-.16)*P/(S-1);R.makeTranslation(E,t.deckY,A*b),y.setMatrixAt(w++,R)}y.instanceMatrix.needsUpdate=!0,y.computeBoundingSphere(),r.add(y),this.terrainSolidMeshes.push(y)}addFrontFadeStrip(t,e,n,i){this.addGroundFadeStrip(t,e+.4,2.8,n,i-2.8/2+.25,"south")}addGroundFadeStrip(t,e,n,i,r,o){const a=new kt(t),l=Math.round(a.r*255),c=Math.round(a.g*255),h=Math.round(a.b*255),u=document.createElement("canvas"),f=o!=="south";u.width=f?128:4,u.height=f?4:128;const d=u.getContext("2d");if(d){const b=o==="south"?d.createLinearGradient(0,0,0,128):o==="east"?d.createLinearGradient(0,0,128,0):d.createLinearGradient(128,0,0,0);b.addColorStop(0,`rgba(${l}, ${c}, ${h}, 0)`),b.addColorStop(.45,`rgba(${l}, ${c}, ${h}, 0.58)`),b.addColorStop(.82,`rgba(${l}, ${c}, ${h}, 0.94)`),b.addColorStop(1,`rgba(${l}, ${c}, ${h}, 1)`),d.fillStyle=b,d.fillRect(0,0,u.width,u.height)}const g=new Qn(u);g.colorSpace=he,this.ownedTextures.push(g);const _=new Rt({map:g,transparent:!0,depthWrite:!1,fog:!1});this.ownedMaterials.push(_);const m=new Ie(e,n);m.rotateX(-Math.PI/2),this.ownedGeometries.push(m);const p=new yt(m,_);p.position.set(i,.018,r),p.renderOrder=2,this.scene.add(p)}async buildProps(){var n;const t=Array.from(new Set(this.map.props.map(i=>i.tex))),e=new Map;if(await Promise.all(t.map(async i=>{const r=await this.loadTexture(i,!1);r&&e.set(i,r)})),!this.destroyed)for(const i of this.map.props){const r=e.get(i.tex);if(!r)continue;const o=i.height*i.aspect;let a=i.x,l=i.z;const c=(n=this.map.terrain)==null?void 0:n.walls;if(c&&!i.colliderId){const{bounds:_,units:m}=this.map,p=c.marginX??0,b=c.marginZ??0,S=_.minX/m-p,y=_.maxX/m+p,R=_.minZ/m-b,w=o*.5;a=Vu.clamp(a,S+w+.05,y-w-.05),l=Math.max(R+.15,l)}const h=new Rt({map:r,alphaTest:.35,transparent:!1,depthWrite:!0,side:Zt,clippingPlanes:this.wallClipPlanes.length?this.wallClipPlanes:void 0});this.ownedMaterials.push(h);const u=Ne(this.map,a,l),f=new yt(this.unitPlane,h);if(f.scale.set(i.flip?-o:o,i.height,1),f.position.set(a,u,l),this.scene.add(f),i.shadowRx&&i.shadowRz){const _=new yt(this.shadowGeo,this.shadowMat);_.position.set(a,u+.015,l),_.scale.set(i.shadowRx,1,i.shadowRz),this.scene.add(_)}const d={def:i,mesh:f,material:h,width:o,occluded:!1};if(i.action&&(this.interactiveMeshes.push(f),this.hitTargets.set(f,{kind:"prop",id:i.id,action:i.action,prop:d})),i.portalGlow){const _=new rs(1.15,24),m=new Rt({color:8177406,transparent:!0,opacity:.45,blending:go,depthWrite:!1});this.ownedGeometries.push(_),this.ownedMaterials.push(m);const p=new yt(_,m);p.position.set(i.x,u+i.height*.42,i.z+.08),this.scene.add(p),this.portalGlowMesh=p}let g;i.label&&this.overlayEl&&(g=document.createElement("div"),g.textContent=i.label,g.style.cssText=["position:absolute","left:0","top:0","font-family:Pretendard,sans-serif","font-size:13px","font-weight:700","color:#FFF8E7","text-shadow:0 1px 3px #1E2944,1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","white-space:nowrap","will-change:transform","visibility:hidden"].join(";"),i.action&&(g.style.pointerEvents="auto",g.style.cursor=Hi.pointer,g.addEventListener("pointerdown",_=>{_.stopPropagation(),this.inputPaused||this.runTownAction(i.action)})),this.overlayEl.appendChild(g)),d.labelEl=g,this.props.push(d)}}createActor(t,e){var b;const n=!t.isNpc&&this.customTextures!==null,i=n?mv:_v,r=i*(n?gv:vv);let o,a,l,c;n&&this.customTextures?c=this.customTextures.idle:(o=document.createElement("canvas"),o.width=64,o.height=96,a=o.getContext("2d",{willReadFrequently:!0}),a&&Ga(a,t.appearance,"idle",0,null),l=new Qn(o),l.colorSpace=he,l.magFilter=ae,l.minFilter=ae,c=l);const h=new Rt({map:c,alphaTest:.35,transparent:!1,depthWrite:!0,side:Zt}),u=new yt(this.unitPlane,h),f=(e==null?void 0:e.x)??t.x,d=(e==null?void 0:e.z)??t.y,g=Ha(this.map,f,d);u.position.set(f,g.y-(g.onRamp?.05:0),d),u.scale.set(t.facing*r,i,1),this.scene.add(u);const _=new yt(this.shadowGeo,this.shadowMat);_.position.set(f,g.y+.025,d),_.rotation.set(Math.atan(-g.slopeZ),0,Math.atan(g.slopeX)),_.scale.set(.42,1,.24),this.scene.add(_),t.id!==this.opts.profile.id&&(this.interactiveMeshes.push(u),this.hitTargets.set(u,{kind:t.isNpc?"npc":"player",id:t.id,action:t.action})),this.actorSnapshots.set(t.id,t);const m=document.createElement("div");m.textContent=t.isNpc?`${t.nickname}${t.title?`
${t.title}`:""}`:Sr(t),m.style.cssText=["position:absolute","left:0","top:0","font-family:var(--font-editorial)","font-size:13px","font-weight:700","line-height:1.2",`white-space:${t.isNpc?"pre":"nowrap"}`,`text-align:${t.isNpc?"center":"left"}`,`color:${t.isNpc?"#FFF3C4":"#FFFFFF"}`,"text-shadow:0 1px 3px rgba(30,41,68,0.95),1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","will-change:transform","visibility:hidden"].join(";");const p=document.createElement("div");return p.style.cssText=["position:absolute","left:0","top:0","display:none","font-family:var(--font-editorial)","font-size:13px","line-height:1.4","color:#1A2238","background:rgba(255,253,248,0.96)","border:1.5px solid #C9963B","border-radius:10px","padding:6px 12px","max-width:220px","text-align:center","word-break:keep-all","overflow-wrap:break-word","box-shadow:0 4px 12px rgba(26,34,56,0.18)","will-change:transform"].join(";"),(b=this.overlayEl)==null||b.append(m,p),{id:t.id,mesh:u,material:h,shadow:_,nameEl:m,bubbleEl:p,bubbleTimer:0,x:f,z:d,targetX:f,targetZ:d,facing:t.facing,moving:t.moving,emote:t.emote==="sit"?"sit":null,emoteTimer:t.emote==="sit"?1/0:0,emoteElapsed:0,appearanceKey:JSON.stringify(t.appearance),appearance:t.appearance,animTimer:Math.random()*10,frame:0,isNpc:t.isNpc,npcLineTimer:2+Math.random()*5,npcLines:t.lines,npcAction:t.action,npcGreet:t.greet,isCustomSprite:n,charHeight:i,charWidth:r,canvas:o,ctx:a,ownTexture:l,lastRenderKey:"idle:0::",visible:!0}}buildSelfActor(t){var i;const e=this.opts.initialSelf?Er(this.map,{x:this.opts.initialSelf.x,z:this.opts.initialSelf.z}):this.opts.fromInn?Er(this.map,this.map.spawns.fromInn):Er(this.map,this.map.spawns.default),n=br(e.x,e.z,this.map.units);this.lastSyncedWire={x:e.x,z:e.z},this.selfActor=this.createActor({id:t.id,nickname:t.nickname,title:t.title,classId:t.classId,level:t.level,x:e.x,y:e.z,facing:((i=this.opts.initialSelf)==null?void 0:i.facing)??1,moving:!1,appearance:t.appearance},n),this.actors.set(t.id,this.selfActor),this.setSelfFighting(this.opts.fighting)}upsertActor(t){var i;if(t.id===((i=this.selfActor)==null?void 0:i.id))return;this.actorSnapshots.set(t.id,t);const e=t.isNpc?{x:t.x,z:t.y}:br(t.x,t.y,this.map.units),n=this.actors.get(t.id);if(!n){const r=this.createActor(t,e);r.visible=!this.blockedIds.has(t.id),r.mesh.visible=r.visible,r.shadow.visible=r.visible,this.actors.set(t.id,r),Tr(r,!!t.fighting,this.overlayEl);return}if(!t.isNpc){const r=Sr(t);n.nameEl.textContent!==r&&(n.nameEl.textContent=r)}if(Tr(n,!!t.fighting,this.overlayEl),n.targetX=e.x,n.targetZ=e.z,n.facing=t.facing,n.moving=t.moving,!n.isCustomSprite){const r=JSON.stringify(t.appearance);r!==n.appearanceKey&&(n.appearance=t.appearance,n.appearanceKey=r,n.lastRenderKey="")}}syncRemotePlayers(t){if(!this.selfActor||this.destroyed)return;const e=new Set(this.map.npcs.map(i=>i.id)),n=new Set([this.selfActor.id,...e]);for(const i of t){n.add(i.id);try{this.upsertActor(i)}catch(r){this.renderFailedIds.has(i.id)||(this.renderFailedIds.add(i.id),console.warn(`[field25d] failed to render player ${i.id}`,r))}}for(const[i,r]of this.actors.entries())n.has(i)||(this.removeActor(r),this.actors.delete(i))}removeActor(t){var n,i,r;const e=this.interactiveMeshes.indexOf(t.mesh);e>=0&&this.interactiveMeshes.splice(e,1),this.hitTargets.delete(t.mesh),this.actorSnapshots.delete(t.id),this.renderFailedIds.delete(t.id),this.scene.remove(t.mesh),this.scene.remove(t.shadow),t.material.dispose(),(n=t.ownTexture)==null||n.dispose(),t.nameEl.remove(),(i=t.markEl)==null||i.remove(),t.bubbleEl.remove(),(r=t.heartFx)==null||r.dispose()}setSelfFighting(t){this.selfActor&&Tr(this.selfActor,t,this.overlayEl)}updateSelfProfile(t){var n;if(this.latestProfile=t,this.selfLifeLevel=ar(t)[this.lifeSkill].level,(n=this.fishingCtrl)==null||n.setLifeLevel(this.selfLifeLevel),!this.selfActor)return;this.selfActor.nameEl.textContent=Sr(t),this.blockedIds=new Set(t.blockedIds??[]);for(const[i,r]of this.actors.entries())i!==this.selfActor.id&&(r.visible=!this.blockedIds.has(i),r.mesh.visible=r.visible,r.shadow.visible=r.visible);const e=JSON.stringify(t.appearance);e!==this.selfActor.appearanceKey&&!this.selfActor.isCustomSprite&&(this.selfActor.appearance=t.appearance,this.selfActor.appearanceKey=e,this.selfActor.lastRenderKey="")}showChatBubble(t,e){const n=this.actors.get(t);!n||this.blockedIds.has(t)||(n.bubbleEl.textContent=e.slice(0,48),n.bubbleEl.style.display="block",n.bubbleTimer=5)}emitMoveSync(t){const e=this.selfActor;if(!e)return;const n=wr(this.map,e.x,e.z),i=this.opts.onMoveSync(n.x,n.z,e.facing,t,this.placeSeq);if(typeof i=="number"){const r=(n.x-this.lastSyncedWire.x)/this.map.units,o=(n.z-this.lastSyncedWire.z)/this.map.units;this.pendingMoves.push({seq:i,dx:r,dz:o}),this.pendingMoves.length>xv&&this.pendingMoves.shift(),this.lastSyncedWire=n}}playSelfEmote(t){var i,r;const e=this.selfActor;if(!e||fo.some(o=>this.keys.has(o)))return null;(i=this.mineCtrl)==null||i.cancelMining(),(r=this.fishingCtrl)==null||r.cancel(!0),this.clickTarget=null,e.moving=!1,this.emitMoveSync(!1);const n=t==="sit"&&e.emote==="sit"?null:t;return this.setEmote(e,n),n}playRemoteEmote(t,e){const n=this.actors.get(t);!n||n===this.selfActor||(e&&(n.moving=!1),this.setEmote(n,e))}setEmote(t,e){t.emote=e,t.emoteTimer=e?dv(e):0,t.emoteElapsed=0,e==="heart"&&(t.heartFx||(t.heartFx=new t_,this.scene.add(t.heartFx.group)),t.heartFx.restart())}triggerGiantHandSunset(){this.sunsetActive||!this.map.lighting.hasSunsetHand||(this.sunsetActive=!0,this.sunsetElapsed=0,this.opts.onSunsetStateChange(!0),_n.playSunsetBell())}setLightingMode(t){this.manualLighting=t}setZoom(t){const n=(Math.max(1,Math.min(1.6,t))-1)/.6,{minDist:i,maxDist:r,defaultDist:o}=this.map.camera;this.camTargetDist=Math.max(i,Math.min(r,o-n*(o-i)))}resize(t,e){if(this.destroyed||!this.renderer||!this.camera)return;const n=Math.max(1,t),i=Math.max(1,e),r=this.getEffectiveDpr();this.lastResize.w===n&&this.lastResize.h===i&&this.lastResize.dpr===r||(this.lastResize={w:n,h:i,dpr:r},this.renderer.setPixelRatio(r),this.renderer.setSize(n,i,!1),this.camera.aspect=n/i,this.camera.updateProjectionMatrix())}captureCanvasDataUrl(){return this.destroyed||!this.renderer?"":(this.renderer.render(this.scene,this.camera),this.renderer.domElement.toDataURL("image/png"))}setPlaceSeq(t){this.placeSeq=t,this.pendingMoves=[]}applyServerPosition(t){var a,l;if(!this.selfActor){(t.placeSeq===this.placeSeq||t.reason==="welcome"||t.reason==="place")&&(this.pendingCorrection=t);return}if(t.placeSeq!==this.placeSeq)return;const e=this.selfActor,n=br(t.x,t.y,this.map.units),i=wr(this.map,e.x,e.z),r=Math.hypot(i.x-t.x,i.z-t.y);this.pendingMoves=this.pendingMoves.filter(c=>c.seq>t.ackSeq);const o=t.reason==="welcome"||t.reason==="place";if(o)e.x=n.x,e.z=n.z,this.pendingMoves=[],this.clickTarget=null,this.camTargetX=e.x,this.camTargetZ=e.z;else if(r>Mv&&this.pendingMoves.length===0)e.x=n.x,e.z=n.z,this.clickTarget=null;else{let c=n.x,h=n.z;for(const u of this.pendingMoves){const f=Ar(this.map,c,h,u.dx,u.dz);c=f.x,h=f.z}e.x=c,e.z=h}if((a=this.mineCtrl)!=null&&a.isMining()){const c=this.mineCtrl.getActiveNodePos(),h=((l=this.map.mining)==null?void 0:l.interactRangeWorld)??0;(o||!c||Math.hypot(c.x-e.x,c.z-e.z)>h)&&this.mineCtrl.cancelMining()}e.facing=t.facing,t.moving||(e.moving=!1),this.lastSyncedWire=wr(this.map,e.x,e.z)}setInputPaused(t){this.inputPaused=t,t&&this.clearHeldInput()}clearHeldInput(){var t,e;this.keys.clear(),this.activePointers.clear(),this.primaryPointerId=null,this.pointerDownPos=null,this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0,this.suppressNextTap=!1,(t=this.mineCtrl)==null||t.cancelMining(),(e=this.fishingCtrl)==null||e.cancel(!0),this.clickTarget=null,this.selfActor&&this.selfActor.moving&&(this.selfActor.moving=!1,this.emitMoveSync(!1))}handleKeyDown(t){if(this.inputPaused)return;const e=t.target,n=e==null?void 0:e.tagName;if(!(n==="INPUT"||n==="TEXTAREA")&&!t.isComposing){if(this.mineCtrl){if(this.canUseMineKey(t,e)){this.triggerMineAction();return}if(t.code==="KeyZ")return;fo.includes(t.code)&&this.mineCtrl.cancelMining()}if(this.fishingCtrl){if(this.canUseMineKey(t,e)){this.triggerFishingAction();return}if(t.code==="KeyZ")return;fo.includes(t.code)&&this.fishingCtrl.cancel()}this.keys.add(t.code)}}canUseMineKey(t,e){if(t.code!=="KeyZ"||this.inputPaused||t.isComposing||t.repeat||t.ctrlKey||t.metaKey||t.altKey||t.shiftKey)return!1;const n=e==null?void 0:e.tagName;return!(n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||e!=null&&e.isContentEditable)}triggerMineAction(){const t=this.mineCtrl,e=this.selfActor;!t||!e||this.inputPaused||t.isMining()||this.beginMining(e.x,e.z)}beginMining(t,e,n){var a,l;const i=this.mineCtrl,r=this.selfActor;if(!i||!r||!this.opts.mayGather())return!1;const o=i.tryStartMining(t,e,this.selfLifeLevel,n);return o.started?(r.emote==="sit"&&(this.setEmote(r,null),(l=(a=this.opts).onEmoteClear)==null||l.call(a)),this.clickTarget=null,this.keys.clear(),typeof o.faceX=="number"&&Math.abs(o.faceX-r.x)>.05&&(r.facing=o.faceX>=r.x?1:-1),r.moving&&(r.moving=!1,this.emitMoveSync(!1)),!0):!1}cancelMining(){var t;(t=this.mineCtrl)==null||t.cancelMining()}triggerFishingAction(){var n,i;const t=this.fishingCtrl,e=this.selfActor;!t||!e||this.inputPaused||(e.emote==="sit"&&(this.setEmote(e,null),(i=(n=this.opts).onEmoteClear)==null||i.call(n)),this.clickTarget=null,this.keys.clear(),e.moving&&(e.moving=!1,this.emitMoveSync(!1)),t.handleZPress(e.x,e.z))}cancelFishing(){var t;(t=this.fishingCtrl)==null||t.cancel()}handleKeyUp(t){this.keys.delete(t.code)}setPointerFromEvent(t){const e=this.renderer.domElement.getBoundingClientRect();this.pointerNdc.x=(t.clientX-e.left)/Math.max(1,e.width)*2-1,this.pointerNdc.y=-((t.clientY-e.top)/Math.max(1,e.height))*2+1}syncPinchAnchor(){const t=Array.from(this.activePointers.entries());if(t.length<2)return;const[e,n]=t[0],[i,r]=t[1];this.pinchIds!==null&&this.pinchIds[0]===e&&this.pinchIds[1]===i||(this.pinchIds=[e,i],this.pinchStartSpan=Math.max(12,Math.hypot(n.x-r.x,n.y-r.y)),this.pinchStartCamDist=this.camTargetDist)}handlePointerDown(t){if(!(this.inputPaused||t.target!==this.renderer.domElement)&&!(t.pointerType==="mouse"&&t.button!==0)){if(t.pointerType==="touch"){this.activePointers.set(t.pointerId,{x:t.clientX,y:t.clientY}),this.activePointers.size===1?(this.primaryPointerId=t.pointerId,this.pointerDownPos=this.suppressNextTap?null:{x:t.clientX,y:t.clientY}):this.activePointers.size>=2&&(this.pinchActive=!0,this.suppressNextTap=!0,this.pointerDownPos=null,this.primaryPointerId=null,this.pinchIds=null,this.syncPinchAnchor());return}this.pinchActive||this.activePointers.size>0||(this.primaryPointerId=null,this.pointerDownPos=null,this.handleGroundOrTargetClick(t))}}handlePointerCancel(t){this.activePointers.delete(t.pointerId),this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.pinchActive&&this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),t.pointerId===this.primaryPointerId&&(this.primaryPointerId=null,this.pointerDownPos=null)}pickVisibleHit(){var t;return((t=this.pickVisibleHitEntry())==null?void 0:t.target)??null}pickVisibleHitEntry(){var e,n;const t=this.raycaster.intersectObjects(this.interactiveMeshes,!1);for(const i of t){if(!i.object.visible||!i.uv)continue;const r=this.hitTargets.get(i.object);if(!r)continue;const{x:o,y:a}=i.uv;if(r.kind==="prop"){if((e=r.prop)!=null&&e.occluded)continue;const f=(n=r.prop)==null?void 0:n.def.hitRect;if(f&&(o<f.minU||o>f.maxU||a<f.minV||a>f.maxV))continue}else if(this.blockedIds.has(r.id))continue;const l=i.object,c=Array.isArray(l.material)?l.material[0]:l.material,h=c&&"map"in c?c.map:null,u=h?this.alphaMasks.get(h):void 0;if(u){const f=Math.max(0,Math.min(u.w-1,Math.floor(o*u.w))),d=Math.max(0,Math.min(u.h-1,Math.floor((1-a)*u.h)));if(u.alpha[d*u.w+f]<po)continue}else if(r.kind==="player"||r.kind==="npc"){const f=this.actors.get(r.id);if(f!=null&&f.ctx){const d=Math.max(0,Math.min(63,Math.floor(o*64))),g=Math.max(0,Math.min(95,Math.floor((1-a)*96)));try{if(f.ctx.getImageData(d,g,1,1).data[3]<po)continue}catch{}}}return{target:r,distance:i.distance}}return null}handlePointerMove(t){var e;if(this.activePointers.has(t.pointerId)&&this.activePointers.set(t.pointerId,{x:t.clientX,y:t.clientY}),this.pinchActive&&this.activePointers.size>=2){if(this.inputPaused||this.destroyed)return;if(this.syncPinchAnchor(),this.pinchStartSpan>0&&this.pinchIds){const n=this.activePointers.get(this.pinchIds[0]),i=this.activePointers.get(this.pinchIds[1]);if(n&&i){const r=Math.max(12,Math.hypot(n.x-i.x,n.y-i.y)),o=this.pinchStartCamDist*(this.pinchStartSpan/r),{minDist:a,maxDist:l}=this.map.camera,c=Math.max(a,Math.min(l,o));this.camTargetDist=c,c!==o&&(this.pinchStartSpan=r,this.pinchStartCamDist=c)}}return}if(t.pointerType==="mouse"){if(this.inputPaused||t.target!==this.renderer.domElement||this.destroyed){(e=this.renderer)!=null&&e.domElement&&(this.renderer.domElement.style.cursor=Hi.default);return}this.setPointerFromEvent(t),this.raycaster.setFromCamera(this.pointerNdc,this.camera),this.renderer.domElement.style.cursor=this.pickVisibleHit()||this.pickMineNode()||this.pickFarmTile()?Hi.pointer:Hi.default}}pickFarmTile(){const t=this.farmCtrl;if(!t)return null;const e=t.pick(this.raycaster);if(!e)return null;const n=this.pickVisibleHitEntry();return n&&n.distance<e.distance?null:e}pickMineNode(){const t=this.mineCtrl;if(!t)return null;const e=this.raycaster.intersectObjects(t.getInteractiveMeshes(),!1);for(const n of e){if(!n.object.visible||!n.uv)continue;const i=n.object.material,r=i.map?this.alphaMasks.get(i.map):void 0;if(r){const l=Math.max(0,Math.min(r.w-1,Math.floor(n.uv.x*r.w))),c=Math.max(0,Math.min(r.h-1,Math.floor((1-n.uv.y)*r.h)));if(r.alpha[c*r.w+l]<po)continue}const o=t.getNodeIdForMesh(n.object);if(!o)continue;const a=this.pickVisibleHitEntry();return a&&a.distance<n.distance?null:o}return null}handlePointerUp(t){if(t.pointerType==="touch"){const n=this.activePointers.delete(t.pointerId);if(this.pinchActive){this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(this.suppressNextTap){this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(!n||t.pointerId!==this.primaryPointerId)return}else return;const e=this.pointerDownPos;this.pointerDownPos=null,this.primaryPointerId=null,!(!e||this.inputPaused||t.target!==this.renderer.domElement)&&(Math.hypot(t.clientX-e.x,t.clientY-e.y)>14||this.handleGroundOrTargetClick(t))}handleGroundOrTargetClick(t){var o;this.setPointerFromEvent(t),this.raycaster.setFromCamera(this.pointerNdc,this.camera);const e=this.pickVisibleHit();if(this.farmCtrl){const a=this.pickFarmTile();if(a){const l=this.farmCtrl.select(a.plotIndex,a.tileIndex),{bounds:c,units:h}=this.map;this.clickTarget={x:Math.max(c.minX/h,Math.min(c.maxX/h,l.x)),z:Math.max(c.minZ/h,Math.min(c.maxZ/h,l.z))};return}e||this.farmCtrl.closePanel()}if(this.mineCtrl){const a=this.pickMineNode();if(a){if(this.mineCtrl.getActiveNodeId()===a)return;this.mineCtrl.cancelMining();const l=this.selfActor;if(l&&this.beginMining(l.x,l.z,a))return;const c=this.mineCtrl.getNodePos(a);if(c&&l){const{bounds:h,units:u}=this.map,d=Fh(this.map,c.x,c.z)??{x:c.x+Math.sign(l.x-c.x||1)*.9,z:c.z};this.clickTarget={x:Math.max(h.minX/u,Math.min(h.maxX/u,d.x)),z:Math.max(h.minZ/u,Math.min(h.maxZ/u,d.z))}}return}this.mineCtrl.cancelMining()}if(e){if(e.kind==="prop"&&e.action){this.runTownAction(e.action);return}if(e.kind==="npc"){const a=this.actors.get(e.id);if(a&&(a.npcLineTimer=10),a&&e.action&&e.action!=="dungeon"&&Oh.has(e.id)){const l=this.actorSnapshots.get(a.id);this.opts.onNpcTalk({id:a.id,name:(l==null?void 0:l.nickname)??"집배원 포코",lines:[a.npcGreet,...(a.npcLines??[]).slice(0,2)].filter(c=>!!c),appearance:a.appearance,action:e.action});return}a!=null&&a.npcGreet&&this.showChatBubble(a.id,a.npcGreet),e.action&&this.runTownAction(e.action);return}if(e.kind==="player"){const a=this.actorSnapshots.get(e.id);a&&this.opts.onSelectPlayer(a);return}}if(this.fishingCtrl&&this.selfActor){if(this.fishingCtrl.isBiting()){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,{x:this.selfActor.x,z:this.selfActor.z});return}const a=this.fishingCtrl.pickWater(this.raycaster,this.getWaterOccluders());if(a){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,{x:a.x,z:a.z,waterY:a.waterY});return}}const n=new N,i=this.walkableMeshes.length?this.raycaster.intersectObjects(this.walkableMeshes,!1):[];if(i.length>0?(n.copy(i[0].point),!0):!!this.raycaster.ray.intersectPlane(pv,n)){(o=this.fishingCtrl)==null||o.cancel();const{bounds:a,units:l,backdrop:c}=this.map,h=a.minX/l,u=a.maxX/l,f=a.minZ/l,d=a.maxZ/l,g=2.5;if(n.z<c.z||n.x<h-g||n.x>u+g||n.z<f-g||n.z>d+g)return;this.clickTarget={x:Math.max(h,Math.min(u,n.x)),z:Math.max(f,Math.min(d,n.z))}}}handleWheel(t){if(this.inputPaused||t.target!==this.renderer.domElement)return;t.preventDefault();const{minDist:e,maxDist:n}=this.map.camera;this.camTargetDist=Math.max(e,Math.min(n,this.camTargetDist+Math.sign(t.deltaY)*1.15))}triggerTownAction(t){this.runTownAction(t)}runTownAction(t){t==="dungeon"?this.opts.onEnterDungeon():this.opts.onTownAction(t)}update(t){var e,n,i;if(this.updateLightingAndSunset(t),this.updateSelfMovement(t),this.updateActors(t),this.updateCamera(t),this.updateOcclusion(),(e=this.mineCtrl)==null||e.update(t,this.selfActor.x,this.selfActor.z,this.selfLifeLevel),(n=this.fishingCtrl)==null||n.update(t,this.selfActor.x,this.selfActor.z,Ne(this.map,this.selfActor.x,this.selfActor.z)),(i=this.farmCtrl)==null||i.update(t),this.portalGlowMesh){this.portalPulse+=t*3;const r=.92+Math.sin(this.portalPulse)*.14;this.portalGlowMesh.scale.set(r,r,1),this.portalGlowMesh.material.opacity=.36+Math.sin(this.portalPulse)*.14}}updateLightingAndSunset(t){const{lighting:e}=this.map,n=e.sunPos??{x:1.5,y:22,z:-46};let i=this.manualLighting==="day"?0:this.manualLighting==="sunset"?.52:.94;if(this.sunsetActive&&e.hasSunsetHand)if(this.sunsetElapsed+=t,this.sunsetElapsed<3){const o=this.sunsetElapsed/3,a=1-Math.pow(1-o,3);this.handGroup&&(this.handGroup.visible=!0,this.handGroup.position.set(n.x,n.y+20-a*19,n.z+1)),this.sunMesh&&this.sunMesh.position.set(n.x,n.y,n.z),i=o*.45}else if(this.sunsetElapsed<6.2){const o=(this.sunsetElapsed-3)/3.2;this.handGroup&&this.handGroup.position.set(n.x,n.y+1-o*16,n.z+1),this.sunMesh&&this.sunMesh.position.set(n.x,n.y-o*16,n.z),i=.45+o*.55}else if(this.sunsetElapsed<9.5)this.handGroup&&(this.handGroup.visible=!1),i=.95;else if(this.sunsetElapsed<11.5){const o=(this.sunsetElapsed-9.5)/2;this.sunMesh&&this.sunMesh.position.set(n.x,n.y-16+o*16,n.z),i=.95*(1-o)}else this.sunsetActive=!1,this.handGroup&&(this.handGroup.visible=!1),this.sunMesh&&this.sunMesh.position.set(n.x,n.y,n.z),this.opts.onSunsetStateChange(!1);else if(this.handGroup&&(this.handGroup.visible=!1),this.sunMesh){const o=i>.72?-16:i>.25?-8:0;this.sunMesh.position.set(n.x,n.y+o,n.z)}const r=i>.72?e.twilight:i>.25?e.sunset:e.day;this.skyColor.setHex(r.sky),this.fog.color.setHex(r.fog),this.activeTint.setHex(r.tint),this.scene.background=this.skyColor;for(const o of this.props)o.material.color.copy(this.activeTint)}updateSelfMovement(t){const e=this.selfActor;if(!e)return;let n=0,i=0;(this.keys.has("KeyA")||this.keys.has("ArrowLeft"))&&(n-=1),(this.keys.has("KeyD")||this.keys.has("ArrowRight"))&&(n+=1),(this.keys.has("KeyW")||this.keys.has("ArrowUp"))&&(i-=1),(this.keys.has("KeyS")||this.keys.has("ArrowDown"))&&(i+=1);const r=this.map.walkSpeed;if(n!==0||i!==0){this.clickTarget=null,e.emote=null;const o=Math.hypot(n,i),a=Ar(this.map,e.x,e.z,n/o*r*t,i/o*r*t);e.x=a.x,e.z=a.z,n!==0&&(e.facing=n>0?1:-1),e.moving=!0}else if(this.clickTarget){const o=this.clickTarget.x-e.x,a=this.clickTarget.z-e.z,l=Math.hypot(o,a);if(l<.12)this.clickTarget=null,e.moving=!1;else{const c=Math.min(l,r*t),h=Ar(this.map,e.x,e.z,o/l*c,a/l*c),u=Math.hypot(h.x-e.x,h.z-e.z);e.x=h.x,e.z=h.z,Math.abs(o)>.02&&(e.facing=o>=0?1:-1),e.moving=!0,e.emote=null,u<.005&&(this.clickTarget=null,e.moving=!1)}}else e.moving=!1;this.syncTimer+=t,this.syncTimer>=.1&&(this.syncTimer=0,this.emitMoveSync(e.moving))}updateActors(t){var e;for(const n of this.actors.values()){if(n!==this.selfActor&&!n.isNpc)if(Math.hypot(n.targetX-n.x,n.targetZ-n.z)>6)n.x=n.targetX,n.z=n.targetZ;else{const a=Math.min(1,t*10);n.x+=(n.targetX-n.x)*a,n.z+=(n.targetZ-n.z)*a}if(n.isNpc&&((e=n.npcLines)!=null&&e.length)&&(n.npcLineTimer=(n.npcLineTimer??4)-t,n.npcLineTimer<=0&&(n.npcLineTimer=8+Math.random()*7,this.showChatBubble(n.id,n.npcLines[Math.floor(Math.random()*n.npcLines.length)]))),n.moving&&(n.emote=null),n.emoteTimer>0&&(n.emoteElapsed+=t,n.emoteTimer-=t,n.emoteTimer<=0&&(n.emote=null)),n.bubbleTimer>0&&(n.bubbleTimer-=t,n.bubbleTimer<=0&&(n.bubbleEl.style.display="none")),n.animTimer+=t*(n.moving?n.isCustomSprite?7.5:8:2.6),n.frame=Math.floor(n.animTimer),n.isCustomSprite&&this.customTextures){const o=n.emote&&!n.moving?uv[n.emote]:void 0;let a;if(o)a=this.customTextures[o.frames[Math.floor(n.emoteElapsed*o.fps)%o.frames.length]];else if(n.moving){const l=["walk1","walk2","walk3","walk2"];a=this.customTextures[l[n.frame%4]]}else a=this.customTextures.idle;n.material.map!==a&&(n.material.map=a,n.material.needsUpdate=!0)}else if(n.ctx&&n.ownTexture){const o=n.moving?"walk":n.emote?"emote":"idle",a=n.moving?n.frame%4:n.frame%2,l=n.moving?null:n.emote,c=`${o}:${a}:${l??""}:${n.appearanceKey}`;c!==n.lastRenderKey&&(Ga(n.ctx,n.appearance,o,a,l),n.ownTexture.needsUpdate=!0,n.lastRenderKey=c)}n.material.color.copy(this.activeTint);const i=n.isCustomSprite&&!n.moving?Math.sin(n.animTimer*1.4)*.018:0;n.mesh.scale.set(n.facing*n.charWidth*(1-i*.45),n.charHeight*(1+i),1);const r=Ha(this.map,n.x,n.z);n.mesh.position.set(n.x,r.y-(r.onRamp?.05:0),n.z),n.heartFx&&(n.heartFx.group.visible=n.visible,n.heartFx.group.position.set(n.x,r.y+n.charHeight*.56,n.z),n.heartFx.update(t,n.emote==="heart"&&!n.moving&&n.visible)),n.shadow.position.set(n.x,r.y+.025,n.z),n.shadow.rotation.set(Math.atan(-r.slopeZ),0,Math.atan(r.slopeX))}}updateCamera(t){if(!this.selfActor)return;const e=t>=1?1:1-Math.exp(-this.map.camera.followRate*t);this.camTargetX+=(this.selfActor.x-this.camTargetX)*e,this.camTargetY+=(Ne(this.map,this.selfActor.x,this.selfActor.z)-this.camTargetY)*e,this.camTargetZ+=(this.selfActor.z-this.camTargetZ)*e;const n=t>=1?1:1-Math.exp(-12*t);this.camDist+=(this.camTargetDist-this.camDist)*n;const i=ka(this.map.camera,this.camDist);this.camPitchDeg=i.pitchDeg,this.camLookY=i.lookY;const r=this.camPitchDeg*Math.PI/180,o=this.camTargetY+this.camLookY+Math.sin(r)*this.camDist,a=Math.cos(r)*this.camDist;this.camera.position.set(this.camTargetX,o,this.camTargetZ+a),this.camera.lookAt(this.camTargetX,this.camTargetY+this.camLookY,this.camTargetZ)}updateOcclusion(){if(!this.selfActor)return;const t=this.selfActor.x,e=this.selfActor.z;this.updatePlatformFades(t,e);for(const n of this.props){if(!n.def.occludePlayer)continue;const i=e<n.def.z-.15&&e>n.def.z-n.def.height*1.25&&Math.abs(t-n.def.x)<n.width*.52;i!==n.occluded&&(n.occluded=i,i?(n.material.alphaTest=.02,n.material.transparent=!0,n.material.depthWrite=!1,n.material.opacity=.34):(n.material.alphaTest=.35,n.material.transparent=!1,n.material.depthWrite=!0,n.material.opacity=1),n.material.needsUpdate=!0)}}projectPoint(t,e,n,i,r){if(this.projVec.set(t,e,n).project(this.camera),this.projVec.z<-1||this.projVec.z>1)return null;const o=(this.projVec.x*.5+.5)*i,a=(-this.projVec.y*.5+.5)*r;return o<-260||o>i+260||a<-200||a>r+200?null:{sx:o,sy:a,depth:this.projVec.z}}projectOverlay(){var n,i,r;if(!this.overlayEl)return;const t=this.renderer.domElement.clientWidth||1,e=this.renderer.domElement.clientHeight||1;(n=this.mineCtrl)==null||n.projectOverlay((o,a,l,c,h)=>this.projectPoint(o,a,l,c,h),t,e),(i=this.fishingCtrl)==null||i.projectOverlay((o,a,l,c,h)=>this.projectPoint(o,a,l,c,h),t,e),(r=this.farmCtrl)==null||r.projectOverlay((o,a,l,c,h)=>this.projectPoint(o,a,l,c,h),t,e);for(const o of this.actors.values()){if(!o.visible){o.nameEl.style.visibility="hidden",o.bubbleEl.style.visibility="hidden",o.markEl&&Va(o.markEl,null,0);continue}const a=this.projectPoint(o.x,-.05,o.z,t,e);if(a?(o.nameEl.style.visibility="visible",o.nameEl.style.transform=`translate3d(${a.sx.toFixed(1)}px, ${(a.sy+4).toFixed(1)}px, 0) translate(-50%, 0)`,o.nameEl.style.zIndex=String(Math.round((1-a.depth)*1e3))):o.nameEl.style.visibility="hidden",!o.markEl&&o.bubbleTimer<=0)continue;const l=o.emote==="sit"&&o.isCustomSprite?o.charHeight*.68:o.charHeight+.28,c=this.projectPoint(o.x,l,o.z,t,e);o.markEl&&Va(o.markEl,c&&{x:c.sx,y:c.sy},c?Math.round((1-c.depth)*1e3)+1100:0),o.bubbleTimer>0&&(c?(o.bubbleEl.style.visibility="visible",o.bubbleEl.style.transform=`translate3d(${c.sx.toFixed(1)}px, ${(c.sy-(o.markEl?zh:0)).toFixed(1)}px, 0) translate(-50%, -100%)`,o.bubbleEl.style.zIndex=String(Math.round((1-c.depth)*1e3)+1200)):o.bubbleEl.style.visibility="hidden")}for(const o of this.props){if(!o.labelEl)continue;const a=this.projectPoint(o.def.x,o.def.height+.35,o.def.z,t,e);a?(o.labelEl.style.visibility="visible",o.labelEl.style.transform=`translate3d(${a.sx.toFixed(1)}px, ${a.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,o.labelEl.style.zIndex=String(Math.round((1-a.depth)*1e3)+500)):o.labelEl.style.visibility="hidden"}}getDebugState(){return{fieldId:this.map.id,placeSeq:this.placeSeq,self:this.selfActor?{x:Number(this.selfActor.x.toFixed(2)),z:Number(this.selfActor.z.toFixed(2))}:null,occludedProps:this.props.filter(t=>t.occluded).map(t=>t.def.id),camDist:Number(this.camDist.toFixed(2)),camTargetDist:Number(this.camTargetDist.toFixed(2)),camPitchDeg:Number(this.camPitchDeg.toFixed(2)),camLookY:Number(this.camLookY.toFixed(2))}}disposeResources(){var t,e,n,i,r;if(!this.disposed){this.disposed=!0,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0;for(const o of this.actors.values())o.material.dispose(),(t=o.ownTexture)==null||t.dispose(),o.nameEl.remove(),(e=o.markEl)==null||e.remove(),o.bubbleEl.remove(),(n=o.heartFx)==null||n.dispose();this.actors.clear(),this.actorSnapshots.clear(),this.renderFailedIds.clear();for(const o of this.props)(i=o.labelEl)==null||i.remove();this.props=[],this.interactiveMeshes=[],this.hitTargets.clear();for(const o of this.ownedGeometries)o.dispose();this.ownedGeometries=[];for(const o of this.ownedMaterials)o.dispose();this.ownedMaterials=[];for(const o of this.ownedTextures)o.dispose();this.ownedTextures=[];for(const o of this.terrainSolidMeshes)o instanceof _l&&o.dispose();this.terrainSolidMeshes=[],this.walkableMeshes=[],this.platformFades=[],this.waterOccluderCache=null;for(const o of this.mineAlphaTextures)this.alphaMasks.delete(o);if(this.mineAlphaTextures=[],this.alphaMasks.clear(),this.customTextures=null,(r=this.overlayEl)==null||r.remove(),this.overlayEl=null,this.renderer){this.renderer.domElement.remove();try{this.renderer.forceContextLoss()}catch{}this.renderer.dispose()}}}destroy(){var t,e,n,i;if(!this.destroyed){if(this.destroyed=!0,this.sunsetActive&&this.opts.onSunsetStateChange(!1),this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("keyup",this.onKeyUpBound),window.removeEventListener("blur",this.onBlurBound),window.removeEventListener("pointermove",this.onPointerMoveBound),window.removeEventListener("pointerup",this.onPointerUpBound),window.removeEventListener("pointercancel",this.onPointerCancelBound),document.removeEventListener("visibilitychange",this.onVisibilityBound),this.renderer){const r=this.renderer.domElement;r.removeEventListener("pointerdown",this.onPointerDownBound),r.removeEventListener("lostpointercapture",this.onPointerCancelBound),r.removeEventListener("gesturestart",this.onGestureStartBound),r.removeEventListener("gesturechange",this.onGestureStartBound),r.removeEventListener("wheel",this.onWheelBound),r.removeEventListener("webglcontextlost",this.onContextLostBound),r.removeEventListener("webglcontextrestored",this.onContextRestoredBound)}this.mineCtrl&&(this.mineCtrl.flushLootOnDestroy(),this.mineCtrl.dispose(),this.mineCtrl=null,(e=(t=this.opts).onMiningHudChange)==null||e.call(t,null)),this.fishingCtrl&&(this.fishingCtrl.dispose(),this.fishingCtrl=null,(i=(n=this.opts).onFishingHudChange)==null||i.call(n,null)),this.farmCtrl&&(this.farmCtrl.dispose(),this.farmCtrl=null),this.disposeResources()}}}export{wv as Field25DScene};
