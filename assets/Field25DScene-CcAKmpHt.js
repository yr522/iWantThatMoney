var Jr=Object.defineProperty;var Qr=(t,e,n)=>e in t?Jr(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n;var D=(t,e,n)=>Qr(t,typeof e!="symbol"?e+"":e,n);import{c as eo,S as Lt,N as Dt,C as Ke,F as Er,M as Jt,V as De,R as to,a as pt,W as Qt,b as it,L as Kt,H as Vn,U as Vt,D as ct,B as St,d as en,t as no,e as io,f as kn,p as ao,w as Xt,g as ro,E as oo,h as dt,P as un,A as so,i as Pt,j as Fn,k as Vi,l as mn,m as _n,n as Sr,o as lo,q as Yt,r as On,s as co,u as fo,v as rn,O as uo,x as ho,y as po,z as mo,G as _o,I as go,J as vo,K as Eo,Q as So,T as Mo,X as xo,Y as To,Z as Ao,_ as bo,$ as Ro,a0 as Ti,a1 as Co,a2 as gn,a3 as Zn,a4 as bt,a5 as Mn,a6 as wo,a7 as Et,a8 as yo,a9 as Po,aa as Lo,ab as Do,ac as Mr,ad as Io,ae as Uo,af as No,ag as xr,ah as He,ai as Fo,aj as Oo,ak as Bo,al as kt,am as zn,an as Ln,ao as Xe,ap as Tr,aq as Ht,ar as yt,as as Bn,at as Ar,au as br,av as qt,aw as Rr,ax as Ct,ay as Go,az as Ho,aA as Vo,aB as Cr,aC as Gt,aD as ko,aE as zo,aF as Wo,aG as Xo,aH as Yo,aI as wr,aJ as Ko,aK as yr,aL as Pr,aM as jn,aN as Jn,aO as Qn,aP as ei,aQ as $e,aR as Ji,aS as Qi,aT as ea,aU as ta,aV as na,aW as ia,aX as aa,aY as ra,aZ as oa,a_ as sa,a$ as la,b0 as ca,b1 as fa,b2 as da,b3 as ua,b4 as ha,b5 as pa,b6 as ma,b7 as _a,b8 as ga,b9 as va,ba as ti,bb as Ea,bc as Sa,bd as qo,be as Ma,bf as xa,bg as Ta,bh as Ai,bi,bj as Ri,bk as Ci,bl as wi,bm as yi,bn as Pi,bo as $o,bp as Aa,bq as Zo,br as Dn,bs as jo,bt as ba,bu as Ra,bv as Li,bw as Di,bx as Ii,by as Jo,bz as Lr,bA as Qo,bB as Wn,bC as es,bD as ts,bE as Dr,bF as Ir,bG as Ca,bH as Ur,bI as wa,bJ as Nr,bK as vn,bL as tn,bM as ns,bN as ot,bO as is,bP as as,bQ as rs,bR as ya,bS as ht,bT as os,bU as ss,bV as ls,bW as cs,bX as fs,bY as ds,bZ as us,b_ as hs,b$ as ps,c0 as ms,c1 as _s,c2 as gs,c3 as vs,c4 as Es,c5 as Ss,c6 as Ms,c7 as xs,c8 as Gn,c9 as Pa,ca as Ts,cb as As,cc as bs,cd as Rs,ce as Cs,cf as ws,cg as ni,ch as ys,ci as Ps,cj as Ls,ck as Ds,cl as Uh}from"./fieldPictures-BNYDtGq5.js";import{s as In,t as Ui,W as Is,x as Us,y as Ns,z as Tt,A as Fs,D as Os,F as Un,G as Bs,H as ii,J as ki,K as hn,L as jt,M as ln,N as cn,O as $t,P as La,Q as Fr,U as Or,V as Br,X as Gs,Y as Ni,Z as Fi,_ as Da,$ as Ia,a0 as Hs,a1 as Vs,a2 as xn,a3 as ks,a4 as ai,a5 as Oi,a6 as zs,a7 as Ua,a8 as on,a9 as Ws,aa as Xs,ab as Ys,ac as Ks,ad as Na,ae as Fa,af as ri,ag as oi,ah as si,ai as li,aj as ci,ak as qs,al as $s,am as Oa,an as Zs,ao as js,ap as Js}from"./index-BgfNqhsg.js";const Rt=.5,Ba=.14,Ga=new WeakMap;function Gr(t,e){const n=t.layout.floors[e],i=Ga.get(t)??[];if(Ga.set(t,i),i[e])return i[e];const a=n.cols/Rt,r=n.rows/Rt,s=new Uint8Array(a*r);for(let o=0;o<r;o++)for(let c=0;c<a;c++)s[o*a+c]=Us(t,Math.round((n.minX+(c+.5)*Rt)*t.units),Math.round((n.minZ+(o+.5)*Rt)*t.units))?1:0;return i[e]={minX:n.minX,minZ:n.minZ,cols:a,rows:r,open:s}}function Qs(t,e){var n;(n=t.layout)!=null&&n.floors[e]&&Gr(t,e)}function pn(t,e,n){const i=t.units;return Ns(t,Math.round(e.x*i),Math.round(e.z*i),Math.round(n.x*i),Math.round(n.z*i))}function Ha(t,e,n){const i=Math.hypot(n.x-e.x,n.z-e.z)||1,a=-(n.z-e.z)/i*Ba,r=(n.x-e.x)/i*Ba;return pn(t,e,n)&&pn(t,{x:e.x+a,z:e.z+r},{x:n.x+a,z:n.z+r})&&pn(t,{x:e.x-a,z:e.z-r},{x:n.x-a,z:n.z-r})}function el(t,e,n){const i=n.x-e.x,a=n.z-e.z,r=Math.max(0,Math.min(1,((t.x-e.x)*i+(t.z-e.z)*a)/(i*i+a*a||1)));return Math.hypot(e.x+i*r-t.x,e.z+a*r-t.z)}function fi(t,e,n,i,a=()=>!0){const r=Math.floor((e-t.minX)/Rt),s=Math.floor((n-t.minZ)/Rt);let o=-1,c=1/0;for(let f=-i;f<=i;f++)for(let v=-i;v<=i;v++){const p=r+v,m=s+f;if(p<0||m<0||p>=t.cols||m>=t.rows||!t.open[m*t.cols+p])continue;const g={x:t.minX+(p+.5)*Rt,z:t.minZ+(m+.5)*Rt},T=Math.hypot(g.x-e,g.z-n);T<c&&a(g)&&(c=T,o=m*t.cols+p)}return o}function tl(t,e,n){if(!t.layout)return null;const i=In(t.layout,e.x,e.z);if(i<0||i!==In(t.layout,n.x,n.z))return null;const a=Is+.1,r=t.layout.warps.flatMap(s=>[s.a,s.b]).filter(s=>In(t.layout,s.x,s.z)===i&&[e,n].every(o=>Math.hypot(o.x-s.x,o.z-s.z)>a));return nl(t,i,e,n,(s,o)=>r.every(c=>el(c,s,o)>a))}function nl(t,e,n,i,a){const r=(E,_)=>a(E,_)&&pn(t,E,_),s=(E,_)=>a(E,_)&&Ha(t,E,_);if(s(n,i))return[i];const o=r(n,i)?[i]:null,c=Gr(t,e),f=fi(c,n.x,n.z,2,E=>r(n,E)),v=f<0?fi(c,n.x,n.z,2):f,p=fi(c,i.x,i.z,5,E=>a(E,E));if(v<0||p<0)return o;const m=E=>({x:c.minX+(E%c.cols+.5)*Rt,z:c.minZ+(Math.floor(E/c.cols)+.5)*Rt}),g=p%c.cols,T=Math.floor(p/c.cols),A=E=>{const _=Math.abs(E%c.cols-g),R=Math.abs(Math.floor(E/c.cols)-T);return Math.max(_,R)+.4142*Math.min(_,R)},u=new Float32Array(c.open.length).fill(1/0),l=new Int32Array(c.open.length).fill(-1),w=new Uint8Array(c.open.length),x=[],M=(E,_)=>{let R=x.push([E,_])-1;for(;R>0;){const H=R-1>>1;if(x[H][0]<=x[R][0])break;[x[H],x[R]]=[x[R],x[H]],R=H}},O=()=>{const E=x[0],_=x.pop();if(x.length){x[0]=_;for(let R=0;;){const H=2*R+1,G=H+1;let z=R;if(H<x.length&&x[H][0]<x[z][0]&&(z=H),G<x.length&&x[G][0]<x[z][0]&&(z=G),z===R)break;[x[z],x[R]]=[x[R],x[z]],R=z}}return E[1]};for(u[v]=0,M(A(v),v);x.length;){const E=O();if(w[E])continue;if(w[E]=1,E===p)break;const _=E%c.cols,R=Math.floor(E/c.cols);for(let H=-1;H<=1;H++)for(let G=-1;G<=1;G++){if(!H&&!G)continue;const z=_+G,j=R+H;if(z<0||j<0||z>=c.cols||j>=c.rows)continue;const k=j*c.cols+z;if(!c.open[k]||w[k])continue;let Q=u[E]+(H&&G?1.4142:1);if(!(Q>=u[k]||!r(m(E),m(k)))){if(!Ha(t,m(E),m(k))){if(Q+3>=u[k])continue;Q+=3}u[k]=Q,l[k]=E,M(Q+A(k),k)}}}if(!w[p])return o;const P=[];for(let E=p;E>=0;E=l[E])P.push(m(E));P.reverse(),r(P[P.length-1],i)&&P.push(i);const U=[];let V=n;for(let E=0;E<P.length;){let _=E;for(let R=E+1;R<P.length&&R<E+60;R++)s(V,P[R])&&(_=R);U.push(P[_]),V=P[_],E=_+1}return U}function il(t,e,n,i){for(;n.length&&Math.hypot(n[0].x-e.x,n[0].z-e.z)<.02;){const f=n.shift();pn(t,e,f)&&(e=f)}if(!n.length)return{x:e.x,z:e.z,stuck:!1};const a=n[0].x-e.x,r=n[0].z-e.z,s=Math.hypot(a,r),o=Math.min(1,i/s),c=Ui(t,e.x,e.z,a*o,r*o);return{x:c.x,z:c.z,stuck:Math.hypot(c.x-e.x,c.z-e.z)<Math.min(s,i)*.1}}const al=4.6,rl=7;function di(t,e,n,i){var u;const a=(u=t.layout)==null?void 0:u.floors[In(t.layout,e,n)];if(!a)return null;const r=Tt(t,e,n),s=(l,w)=>l>=0&&w>=0&&l<a.cols&&w<a.rows?w*a.cols+l:-1,o=(l,w)=>{const x=s(l,w);return x>=0&&a.kind[x]===Fs&&!a.bridge[x]},c=(l,w)=>{const x=Math.ceil(Math.hypot(l-e,w-n)/.1);for(let M=1;M<x;M++){const O=e+(l-e)*M/x,P=n+(w-n)*M/x;if(a.kind[s(Math.floor(O-a.minX),Math.floor(P-a.minZ))]===Os||Tt(t,O,P)>r+.6)return!0}return!1},f=i?rl:al;let v={x:e,z:n};if(i){const l=Math.min(1,(f-.5)/Math.max(.01,Math.hypot(i.x-e,i.z-n)));v={x:e+(i.x-e)*l,z:n+(i.z-n)*l}}const p=Math.floor(e-a.minX),m=Math.floor(n-a.minZ),g=Math.ceil(f),T=[];for(let l=m-g;l<=m+g;l++)for(let w=p-g;w<=p+g;w++){if(!o(w,l))continue;const x=a.waterY[s(w,l)],M={x:a.minX+w+.5,z:a.minZ+l+.5,waterY:x},O=Math.hypot(M.x-e,M.z-n);if(O>f||r<x||r-x>1)continue;const P=[[1,0],[-1,0],[0,1],[0,-1]].filter(([V,E])=>!o(w+V,l+E)).length,U=i?Math.hypot(M.x-v.x,M.z-v.z):Math.abs(O-2.6)+(l<m?1.4:0);i&&U>2.5||T.push({...M,score:U+P*(i?.15:.5)})}T.sort((l,w)=>l.score-w.score);const A=T.find(l=>!c(l.x,l.z));return A?{x:A.x,z:A.z,waterY:A.waterY}:null}/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function Hr(){let t=null,e=!1,n=null,i=null;function a(r,s){n(r,s),i=t.requestAnimationFrame(a)}return{start:function(){e!==!0&&n!==null&&(i=t.requestAnimationFrame(a),e=!0)},stop:function(){t.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(r){n=r},setContext:function(r){t=r}}}function ol(t){const e=new WeakMap;function n(o,c){const f=o.array,v=o.usage,p=f.byteLength,m=t.createBuffer();t.bindBuffer(c,m),t.bufferData(c,f,v),o.onUploadCallback();let g;if(f instanceof Float32Array)g=t.FLOAT;else if(f instanceof Uint16Array)o.isFloat16BufferAttribute?g=t.HALF_FLOAT:g=t.UNSIGNED_SHORT;else if(f instanceof Int16Array)g=t.SHORT;else if(f instanceof Uint32Array)g=t.UNSIGNED_INT;else if(f instanceof Int32Array)g=t.INT;else if(f instanceof Int8Array)g=t.BYTE;else if(f instanceof Uint8Array)g=t.UNSIGNED_BYTE;else if(f instanceof Uint8ClampedArray)g=t.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+f);return{buffer:m,type:g,bytesPerElement:f.BYTES_PER_ELEMENT,version:o.version,size:p}}function i(o,c,f){const v=c.array,p=c.updateRanges;if(t.bindBuffer(f,o),p.length===0)t.bufferSubData(f,0,v);else{p.sort((g,T)=>g.start-T.start);let m=0;for(let g=1;g<p.length;g++){const T=p[m],A=p[g];A.start<=T.start+T.count+1?T.count=Math.max(T.count,A.start+A.count-T.start):(++m,p[m]=A)}p.length=m+1;for(let g=0,T=p.length;g<T;g++){const A=p[g];t.bufferSubData(f,A.start*v.BYTES_PER_ELEMENT,v,A.start,A.count)}c.clearUpdateRanges()}c.onUploadCallback()}function a(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const c=e.get(o);c&&(t.deleteBuffer(c.buffer),e.delete(o))}function s(o,c){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const v=e.get(o);(!v||v.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const f=e.get(o);if(f===void 0)e.set(o,n(o,c));else if(f.version<o.version){if(f.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(f.buffer,o,c),f.version=o.version}}return{get:a,remove:r,update:s}}var sl=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ll=`#ifdef USE_ALPHAHASH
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
#endif`,cl=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,fl=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,dl=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,ul=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,hl=`#ifdef USE_AOMAP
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
#endif`,pl=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ml=`#ifdef USE_BATCHING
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
#endif`,_l=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,gl=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,vl=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,El=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Sl=`#ifdef USE_IRIDESCENCE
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
#endif`,Ml=`#ifdef USE_BUMPMAP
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
#endif`,xl=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Tl=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Al=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,bl=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Rl=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Cl=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,wl=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,yl=`#if defined( USE_COLOR_ALPHA )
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
#endif`,Pl=`#define PI 3.141592653589793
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
} // validated`,Ll=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,Dl=`vec3 transformedNormal = objectNormal;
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
#endif`,Il=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ul=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Nl=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Fl=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Ol="gl_FragColor = linearToOutputTexel( gl_FragColor );",Bl=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Gl=`#ifdef USE_ENVMAP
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
#endif`,Hl=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Vl=`#ifdef USE_ENVMAP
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
#endif`,kl=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,zl=`#ifdef USE_ENVMAP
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
#endif`,Wl=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Xl=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Yl=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Kl=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ql=`#ifdef USE_GRADIENTMAP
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
}`,$l=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Zl=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,jl=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Jl=`uniform bool receiveShadow;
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
#endif`,Ql=`#ifdef USE_ENVMAP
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
#endif`,ec=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,tc=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,nc=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ic=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,ac=`PhysicalMaterial material;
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
#endif`,rc=`struct PhysicalMaterial {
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
}`,oc=`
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
#endif`,sc=`#if defined( RE_IndirectDiffuse )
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
#endif`,lc=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,cc=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,fc=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,dc=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,uc=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,hc=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,pc=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,mc=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,_c=`#if defined( USE_POINTS_UV )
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
#endif`,gc=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,vc=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Ec=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Sc=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Mc=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,xc=`#ifdef USE_MORPHTARGETS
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
#endif`,Tc=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ac=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,bc=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Rc=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Cc=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,wc=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,yc=`#ifdef USE_NORMALMAP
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
#endif`,Pc=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Lc=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Dc=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Ic=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Uc=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Nc=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Fc=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Oc=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Bc=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Gc=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Hc=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Vc=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,kc=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,zc=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Wc=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Xc=`float getShadowMask() {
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
}`,Yc=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Kc=`#ifdef USE_SKINNING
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
#endif`,qc=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,$c=`#ifdef USE_SKINNING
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
#endif`,Zc=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,jc=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Jc=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Qc=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,ef=`#ifdef USE_TRANSMISSION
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
#endif`,tf=`#ifdef USE_TRANSMISSION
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
#endif`,nf=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,af=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,rf=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,of=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const sf=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,lf=`uniform sampler2D t2D;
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
}`,cf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ff=`#ifdef ENVMAP_TYPE_CUBE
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
}`,df=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,uf=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,hf=`#include <common>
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
}`,pf=`#if DEPTH_PACKING == 3200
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
}`,mf=`#define DISTANCE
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
}`,_f=`#define DISTANCE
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
}`,gf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,vf=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ef=`uniform float scale;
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
}`,Sf=`uniform vec3 diffuse;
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
}`,Mf=`#include <common>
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
}`,xf=`uniform vec3 diffuse;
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
}`,Tf=`#define LAMBERT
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
}`,Af=`#define LAMBERT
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
}`,bf=`#define MATCAP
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
}`,Rf=`#define MATCAP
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
}`,Cf=`#define NORMAL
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
}`,wf=`#define NORMAL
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
}`,yf=`#define PHONG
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
}`,Pf=`#define PHONG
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
}`,Lf=`#define STANDARD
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
}`,Df=`#define STANDARD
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
}`,If=`#define TOON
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
}`,Uf=`#define TOON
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
}`,Nf=`uniform float size;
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
}`,Ff=`uniform vec3 diffuse;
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
}`,Of=`#include <common>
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
}`,Bf=`uniform vec3 color;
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
}`,Gf=`uniform float rotation;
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
}`,Hf=`uniform vec3 diffuse;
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
}`,ye={alphahash_fragment:sl,alphahash_pars_fragment:ll,alphamap_fragment:cl,alphamap_pars_fragment:fl,alphatest_fragment:dl,alphatest_pars_fragment:ul,aomap_fragment:hl,aomap_pars_fragment:pl,batching_pars_vertex:ml,batching_vertex:_l,begin_vertex:gl,beginnormal_vertex:vl,bsdfs:El,iridescence_fragment:Sl,bumpmap_pars_fragment:Ml,clipping_planes_fragment:xl,clipping_planes_pars_fragment:Tl,clipping_planes_pars_vertex:Al,clipping_planes_vertex:bl,color_fragment:Rl,color_pars_fragment:Cl,color_pars_vertex:wl,color_vertex:yl,common:Pl,cube_uv_reflection_fragment:Ll,defaultnormal_vertex:Dl,displacementmap_pars_vertex:Il,displacementmap_vertex:Ul,emissivemap_fragment:Nl,emissivemap_pars_fragment:Fl,colorspace_fragment:Ol,colorspace_pars_fragment:Bl,envmap_fragment:Gl,envmap_common_pars_fragment:Hl,envmap_pars_fragment:Vl,envmap_pars_vertex:kl,envmap_physical_pars_fragment:Ql,envmap_vertex:zl,fog_vertex:Wl,fog_pars_vertex:Xl,fog_fragment:Yl,fog_pars_fragment:Kl,gradientmap_pars_fragment:ql,lightmap_pars_fragment:$l,lights_lambert_fragment:Zl,lights_lambert_pars_fragment:jl,lights_pars_begin:Jl,lights_toon_fragment:ec,lights_toon_pars_fragment:tc,lights_phong_fragment:nc,lights_phong_pars_fragment:ic,lights_physical_fragment:ac,lights_physical_pars_fragment:rc,lights_fragment_begin:oc,lights_fragment_maps:sc,lights_fragment_end:lc,logdepthbuf_fragment:cc,logdepthbuf_pars_fragment:fc,logdepthbuf_pars_vertex:dc,logdepthbuf_vertex:uc,map_fragment:hc,map_pars_fragment:pc,map_particle_fragment:mc,map_particle_pars_fragment:_c,metalnessmap_fragment:gc,metalnessmap_pars_fragment:vc,morphinstance_vertex:Ec,morphcolor_vertex:Sc,morphnormal_vertex:Mc,morphtarget_pars_vertex:xc,morphtarget_vertex:Tc,normal_fragment_begin:Ac,normal_fragment_maps:bc,normal_pars_fragment:Rc,normal_pars_vertex:Cc,normal_vertex:wc,normalmap_pars_fragment:yc,clearcoat_normal_fragment_begin:Pc,clearcoat_normal_fragment_maps:Lc,clearcoat_pars_fragment:Dc,iridescence_pars_fragment:Ic,opaque_fragment:Uc,packing:Nc,premultiplied_alpha_fragment:Fc,project_vertex:Oc,dithering_fragment:Bc,dithering_pars_fragment:Gc,roughnessmap_fragment:Hc,roughnessmap_pars_fragment:Vc,shadowmap_pars_fragment:kc,shadowmap_pars_vertex:zc,shadowmap_vertex:Wc,shadowmask_pars_fragment:Xc,skinbase_vertex:Yc,skinning_pars_vertex:Kc,skinning_vertex:qc,skinnormal_vertex:$c,specularmap_fragment:Zc,specularmap_pars_fragment:jc,tonemapping_fragment:Jc,tonemapping_pars_fragment:Qc,transmission_fragment:ef,transmission_pars_fragment:tf,uv_pars_fragment:nf,uv_pars_vertex:af,uv_vertex:rf,worldpos_vertex:of,background_vert:sf,background_frag:lf,backgroundCube_vert:cf,backgroundCube_frag:ff,cube_vert:df,cube_frag:uf,depth_vert:hf,depth_frag:pf,distanceRGBA_vert:mf,distanceRGBA_frag:_f,equirect_vert:gf,equirect_frag:vf,linedashed_vert:Ef,linedashed_frag:Sf,meshbasic_vert:Mf,meshbasic_frag:xf,meshlambert_vert:Tf,meshlambert_frag:Af,meshmatcap_vert:bf,meshmatcap_frag:Rf,meshnormal_vert:Cf,meshnormal_frag:wf,meshphong_vert:yf,meshphong_frag:Pf,meshphysical_vert:Lf,meshphysical_frag:Df,meshtoon_vert:If,meshtoon_frag:Uf,points_vert:Nf,points_frag:Ff,shadow_vert:Of,shadow_frag:Bf,sprite_vert:Gf,sprite_frag:Hf},te={common:{diffuse:{value:new Ke(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new He},alphaMap:{value:null},alphaMapTransform:{value:new He},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new He}},envmap:{envMap:{value:null},envMapRotation:{value:new He},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new He}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new He}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new He},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new He},normalScale:{value:new dt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new He},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new He}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new He}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new He}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ke(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Ke(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new He},alphaTest:{value:0},uvTransform:{value:new He}},sprite:{diffuse:{value:new Ke(16777215)},opacity:{value:1},center:{value:new dt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new He},alphaMap:{value:null},alphaMapTransform:{value:new He},alphaTest:{value:0}}},At={basic:{uniforms:ht([te.common,te.specularmap,te.envmap,te.aomap,te.lightmap,te.fog]),vertexShader:ye.meshbasic_vert,fragmentShader:ye.meshbasic_frag},lambert:{uniforms:ht([te.common,te.specularmap,te.envmap,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.fog,te.lights,{emissive:{value:new Ke(0)}}]),vertexShader:ye.meshlambert_vert,fragmentShader:ye.meshlambert_frag},phong:{uniforms:ht([te.common,te.specularmap,te.envmap,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.fog,te.lights,{emissive:{value:new Ke(0)},specular:{value:new Ke(1118481)},shininess:{value:30}}]),vertexShader:ye.meshphong_vert,fragmentShader:ye.meshphong_frag},standard:{uniforms:ht([te.common,te.envmap,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.roughnessmap,te.metalnessmap,te.fog,te.lights,{emissive:{value:new Ke(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ye.meshphysical_vert,fragmentShader:ye.meshphysical_frag},toon:{uniforms:ht([te.common,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.gradientmap,te.fog,te.lights,{emissive:{value:new Ke(0)}}]),vertexShader:ye.meshtoon_vert,fragmentShader:ye.meshtoon_frag},matcap:{uniforms:ht([te.common,te.bumpmap,te.normalmap,te.displacementmap,te.fog,{matcap:{value:null}}]),vertexShader:ye.meshmatcap_vert,fragmentShader:ye.meshmatcap_frag},points:{uniforms:ht([te.points,te.fog]),vertexShader:ye.points_vert,fragmentShader:ye.points_frag},dashed:{uniforms:ht([te.common,te.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ye.linedashed_vert,fragmentShader:ye.linedashed_frag},depth:{uniforms:ht([te.common,te.displacementmap]),vertexShader:ye.depth_vert,fragmentShader:ye.depth_frag},normal:{uniforms:ht([te.common,te.bumpmap,te.normalmap,te.displacementmap,{opacity:{value:1}}]),vertexShader:ye.meshnormal_vert,fragmentShader:ye.meshnormal_frag},sprite:{uniforms:ht([te.sprite,te.fog]),vertexShader:ye.sprite_vert,fragmentShader:ye.sprite_frag},background:{uniforms:{uvTransform:{value:new He},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ye.background_vert,fragmentShader:ye.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new He}},vertexShader:ye.backgroundCube_vert,fragmentShader:ye.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ye.cube_vert,fragmentShader:ye.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ye.equirect_vert,fragmentShader:ye.equirect_frag},distanceRGBA:{uniforms:ht([te.common,te.displacementmap,{referencePosition:{value:new De},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ye.distanceRGBA_vert,fragmentShader:ye.distanceRGBA_frag},shadow:{uniforms:ht([te.lights,te.fog,{color:{value:new Ke(0)},opacity:{value:1}}]),vertexShader:ye.shadow_vert,fragmentShader:ye.shadow_frag}};At.physical={uniforms:ht([At.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new He},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new He},clearcoatNormalScale:{value:new dt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new He},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new He},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new He},sheen:{value:0},sheenColor:{value:new Ke(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new He},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new He},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new He},transmissionSamplerSize:{value:new dt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new He},attenuationDistance:{value:0},attenuationColor:{value:new Ke(0)},specularColor:{value:new Ke(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new He},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new He},anisotropyVector:{value:new dt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new He}}]),vertexShader:ye.meshphysical_vert,fragmentShader:ye.meshphysical_frag};const Tn={r:0,b:0,g:0},Nt=new Ur,Vf=new Jt;function kf(t,e,n,i,a,r,s){const o=new Ke(0);let c=r===!0?0:1,f,v,p=null,m=0,g=null;function T(x){let M=x.isScene===!0?x.background:null;return M&&M.isTexture&&(M=(x.backgroundBlurriness>0?n:e).get(M)),M}function A(x){let M=!1;const O=T(x);O===null?l(o,c):O&&O.isColor&&(l(O,1),M=!0);const P=t.xr.getEnvironmentBlendMode();P==="additive"?i.buffers.color.setClear(0,0,0,1,s):P==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,s),(t.autoClear||M)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil))}function u(x,M){const O=T(M);O&&(O.isCubeTexture||O.mapping===Wn)?(v===void 0&&(v=new Xe(new Ir(1,1,1),new kt({name:"BackgroundCubeMaterial",uniforms:Ca(At.backgroundCube.uniforms),vertexShader:At.backgroundCube.vertexShader,fragmentShader:At.backgroundCube.fragmentShader,side:St,depthTest:!1,depthWrite:!1,fog:!1})),v.geometry.deleteAttribute("normal"),v.geometry.deleteAttribute("uv"),v.onBeforeRender=function(P,U,V){this.matrixWorld.copyPosition(V.matrixWorld)},Object.defineProperty(v.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),a.update(v)),Nt.copy(M.backgroundRotation),Nt.x*=-1,Nt.y*=-1,Nt.z*=-1,O.isCubeTexture&&O.isRenderTargetTexture===!1&&(Nt.y*=-1,Nt.z*=-1),v.material.uniforms.envMap.value=O,v.material.uniforms.flipEnvMap.value=O.isCubeTexture&&O.isRenderTargetTexture===!1?-1:1,v.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,v.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,v.material.uniforms.backgroundRotation.value.setFromMatrix4(Vf.makeRotationFromEuler(Nt)),v.material.toneMapped=it.getTransfer(O.colorSpace)!==$e,(p!==O||m!==O.version||g!==t.toneMapping)&&(v.material.needsUpdate=!0,p=O,m=O.version,g=t.toneMapping),v.layers.enableAll(),x.unshift(v,v.geometry,v.material,0,0,null)):O&&O.isTexture&&(f===void 0&&(f=new Xe(new Ct(2,2),new kt({name:"BackgroundMaterial",uniforms:Ca(At.background.uniforms),vertexShader:At.background.vertexShader,fragmentShader:At.background.fragmentShader,side:en,depthTest:!1,depthWrite:!1,fog:!1})),f.geometry.deleteAttribute("normal"),Object.defineProperty(f.material,"map",{get:function(){return this.uniforms.t2D.value}}),a.update(f)),f.material.uniforms.t2D.value=O,f.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,f.material.toneMapped=it.getTransfer(O.colorSpace)!==$e,O.matrixAutoUpdate===!0&&O.updateMatrix(),f.material.uniforms.uvTransform.value.copy(O.matrix),(p!==O||m!==O.version||g!==t.toneMapping)&&(f.material.needsUpdate=!0,p=O,m=O.version,g=t.toneMapping),f.layers.enableAll(),x.unshift(f,f.geometry,f.material,0,0,null))}function l(x,M){x.getRGB(Tn,Dr(t)),i.buffers.color.setClear(Tn.r,Tn.g,Tn.b,M,s)}function w(){v!==void 0&&(v.geometry.dispose(),v.material.dispose()),f!==void 0&&(f.geometry.dispose(),f.material.dispose())}return{getClearColor:function(){return o},setClearColor:function(x,M=1){o.set(x),c=M,l(o,c)},getClearAlpha:function(){return c},setClearAlpha:function(x){c=x,l(o,c)},render:A,addToRenderList:u,dispose:w}}function zf(t,e){const n=t.getParameter(t.MAX_VERTEX_ATTRIBS),i={},a=m(null);let r=a,s=!1;function o(_,R,H,G,z){let j=!1;const k=p(G,H,R);r!==k&&(r=k,f(r.object)),j=g(_,G,H,z),j&&T(_,G,H,z),z!==null&&e.update(z,t.ELEMENT_ARRAY_BUFFER),(j||s)&&(s=!1,M(_,R,H,G),z!==null&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,e.get(z).buffer))}function c(){return t.createVertexArray()}function f(_){return t.bindVertexArray(_)}function v(_){return t.deleteVertexArray(_)}function p(_,R,H){const G=H.wireframe===!0;let z=i[_.id];z===void 0&&(z={},i[_.id]=z);let j=z[R.id];j===void 0&&(j={},z[R.id]=j);let k=j[G];return k===void 0&&(k=m(c()),j[G]=k),k}function m(_){const R=[],H=[],G=[];for(let z=0;z<n;z++)R[z]=0,H[z]=0,G[z]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:R,enabledAttributes:H,attributeDivisors:G,object:_,attributes:{},index:null}}function g(_,R,H,G){const z=r.attributes,j=R.attributes;let k=0;const Q=H.getAttributes();for(const W in Q)if(Q[W].location>=0){const Me=z[W];let Pe=j[W];if(Pe===void 0&&(W==="instanceMatrix"&&_.instanceMatrix&&(Pe=_.instanceMatrix),W==="instanceColor"&&_.instanceColor&&(Pe=_.instanceColor)),Me===void 0||Me.attribute!==Pe||Pe&&Me.data!==Pe.data)return!0;k++}return r.attributesNum!==k||r.index!==G}function T(_,R,H,G){const z={},j=R.attributes;let k=0;const Q=H.getAttributes();for(const W in Q)if(Q[W].location>=0){let Me=j[W];Me===void 0&&(W==="instanceMatrix"&&_.instanceMatrix&&(Me=_.instanceMatrix),W==="instanceColor"&&_.instanceColor&&(Me=_.instanceColor));const Pe={};Pe.attribute=Me,Me&&Me.data&&(Pe.data=Me.data),z[W]=Pe,k++}r.attributes=z,r.attributesNum=k,r.index=G}function A(){const _=r.newAttributes;for(let R=0,H=_.length;R<H;R++)_[R]=0}function u(_){l(_,0)}function l(_,R){const H=r.newAttributes,G=r.enabledAttributes,z=r.attributeDivisors;H[_]=1,G[_]===0&&(t.enableVertexAttribArray(_),G[_]=1),z[_]!==R&&(t.vertexAttribDivisor(_,R),z[_]=R)}function w(){const _=r.newAttributes,R=r.enabledAttributes;for(let H=0,G=R.length;H<G;H++)R[H]!==_[H]&&(t.disableVertexAttribArray(H),R[H]=0)}function x(_,R,H,G,z,j,k){k===!0?t.vertexAttribIPointer(_,R,H,z,j):t.vertexAttribPointer(_,R,H,G,z,j)}function M(_,R,H,G){A();const z=G.attributes,j=H.getAttributes(),k=R.defaultAttributeValues;for(const Q in j){const W=j[Q];if(W.location>=0){let me=z[Q];if(me===void 0&&(Q==="instanceMatrix"&&_.instanceMatrix&&(me=_.instanceMatrix),Q==="instanceColor"&&_.instanceColor&&(me=_.instanceColor)),me!==void 0){const Me=me.normalized,Pe=me.itemSize,Ve=e.get(me);if(Ve===void 0)continue;const Je=Ve.buffer,Y=Ve.type,ee=Ve.bytesPerElement,he=Y===t.INT||Y===t.UNSIGNED_INT||me.gpuType===Cr;if(me.isInterleavedBufferAttribute){const ae=me.data,xe=ae.stride,Re=me.offset;if(ae.isInstancedInterleavedBuffer){for(let Le=0;Le<W.locationSize;Le++)l(W.location+Le,ae.meshPerAttribute);_.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=ae.meshPerAttribute*ae.count)}else for(let Le=0;Le<W.locationSize;Le++)u(W.location+Le);t.bindBuffer(t.ARRAY_BUFFER,Je);for(let Le=0;Le<W.locationSize;Le++)x(W.location+Le,Pe/W.locationSize,Y,Me,xe*ee,(Re+Pe/W.locationSize*Le)*ee,he)}else{if(me.isInstancedBufferAttribute){for(let ae=0;ae<W.locationSize;ae++)l(W.location+ae,me.meshPerAttribute);_.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=me.meshPerAttribute*me.count)}else for(let ae=0;ae<W.locationSize;ae++)u(W.location+ae);t.bindBuffer(t.ARRAY_BUFFER,Je);for(let ae=0;ae<W.locationSize;ae++)x(W.location+ae,Pe/W.locationSize,Y,Me,Pe*ee,Pe/W.locationSize*ae*ee,he)}}else if(k!==void 0){const Me=k[Q];if(Me!==void 0)switch(Me.length){case 2:t.vertexAttrib2fv(W.location,Me);break;case 3:t.vertexAttrib3fv(W.location,Me);break;case 4:t.vertexAttrib4fv(W.location,Me);break;default:t.vertexAttrib1fv(W.location,Me)}}}}w()}function O(){V();for(const _ in i){const R=i[_];for(const H in R){const G=R[H];for(const z in G)v(G[z].object),delete G[z];delete R[H]}delete i[_]}}function P(_){if(i[_.id]===void 0)return;const R=i[_.id];for(const H in R){const G=R[H];for(const z in G)v(G[z].object),delete G[z];delete R[H]}delete i[_.id]}function U(_){for(const R in i){const H=i[R];if(H[_.id]===void 0)continue;const G=H[_.id];for(const z in G)v(G[z].object),delete G[z];delete H[_.id]}}function V(){E(),s=!0,r!==a&&(r=a,f(r.object))}function E(){a.geometry=null,a.program=null,a.wireframe=!1}return{setup:o,reset:V,resetDefaultState:E,dispose:O,releaseStatesOfGeometry:P,releaseStatesOfProgram:U,initAttributes:A,enableAttribute:u,disableUnusedAttributes:w}}function Wf(t,e,n){let i;function a(f){i=f}function r(f,v){t.drawArrays(i,f,v),n.update(v,i,1)}function s(f,v,p){p!==0&&(t.drawArraysInstanced(i,f,v,p),n.update(v,i,p))}function o(f,v,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,f,0,v,0,p);let g=0;for(let T=0;T<p;T++)g+=v[T];n.update(g,i,1)}function c(f,v,p,m){if(p===0)return;const g=e.get("WEBGL_multi_draw");if(g===null)for(let T=0;T<f.length;T++)s(f[T],v[T],m[T]);else{g.multiDrawArraysInstancedWEBGL(i,f,0,v,0,m,0,p);let T=0;for(let A=0;A<p;A++)T+=v[A]*m[A];n.update(T,i,1)}}this.setMode=a,this.render=r,this.renderInstances=s,this.renderMultiDraw=o,this.renderMultiDrawInstances=c}function Xf(t,e,n,i){let a;function r(){if(a!==void 0)return a;if(e.has("EXT_texture_filter_anisotropic")===!0){const U=e.get("EXT_texture_filter_anisotropic");a=t.getParameter(U.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else a=0;return a}function s(U){return!(U!==Pt&&i.convert(U)!==t.getParameter(t.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(U){const V=U===Vn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(U!==Vt&&i.convert(U)!==t.getParameter(t.IMPLEMENTATION_COLOR_READ_TYPE)&&U!==Gt&&!V)}function c(U){if(U==="highp"){if(t.getShaderPrecisionFormat(t.VERTEX_SHADER,t.HIGH_FLOAT).precision>0&&t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.HIGH_FLOAT).precision>0)return"highp";U="mediump"}return U==="mediump"&&t.getShaderPrecisionFormat(t.VERTEX_SHADER,t.MEDIUM_FLOAT).precision>0&&t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let f=n.precision!==void 0?n.precision:"highp";const v=c(f);v!==f&&(console.warn("THREE.WebGLRenderer:",f,"not supported, using",v,"instead."),f=v);const p=n.logarithmicDepthBuffer===!0,m=n.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),g=t.getParameter(t.MAX_TEXTURE_IMAGE_UNITS),T=t.getParameter(t.MAX_VERTEX_TEXTURE_IMAGE_UNITS),A=t.getParameter(t.MAX_TEXTURE_SIZE),u=t.getParameter(t.MAX_CUBE_MAP_TEXTURE_SIZE),l=t.getParameter(t.MAX_VERTEX_ATTRIBS),w=t.getParameter(t.MAX_VERTEX_UNIFORM_VECTORS),x=t.getParameter(t.MAX_VARYING_VECTORS),M=t.getParameter(t.MAX_FRAGMENT_UNIFORM_VECTORS),O=T>0,P=t.getParameter(t.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:s,textureTypeReadable:o,precision:f,logarithmicDepthBuffer:p,reverseDepthBuffer:m,maxTextures:g,maxVertexTextures:T,maxTextureSize:A,maxCubemapSize:u,maxAttributes:l,maxVertexUniforms:w,maxVaryings:x,maxFragmentUniforms:M,vertexTextures:O,maxSamples:P}}function Yf(t){const e=this;let n=null,i=0,a=!1,r=!1;const s=new xr,o=new He,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(p,m){const g=p.length!==0||m||i!==0||a;return a=m,i=p.length,g},this.beginShadows=function(){r=!0,v(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(p,m){n=v(p,m,0)},this.setState=function(p,m,g){const T=p.clippingPlanes,A=p.clipIntersection,u=p.clipShadows,l=t.get(p);if(!a||T===null||T.length===0||r&&!u)r?v(null):f();else{const w=r?0:i,x=w*4;let M=l.clippingState||null;c.value=M,M=v(T,m,x,g);for(let O=0;O!==x;++O)M[O]=n[O];l.clippingState=M,this.numIntersection=A?this.numPlanes:0,this.numPlanes+=w}};function f(){c.value!==n&&(c.value=n,c.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function v(p,m,g,T){const A=p!==null?p.length:0;let u=null;if(A!==0){if(u=c.value,T!==!0||u===null){const l=g+A*4,w=m.matrixWorldInverse;o.getNormalMatrix(w),(u===null||u.length<l)&&(u=new Float32Array(l));for(let x=0,M=g;x!==A;++x,M+=4)s.copy(p[x]).applyMatrix4(w,o),s.normal.toArray(u,M),u[M+3]=s.constant}c.value=u,c.needsUpdate=!0}return e.numPlanes=A,e.numIntersection=0,u}}function Kf(t){let e=new WeakMap;function n(s,o){return o===Di?s.mapping=vn:o===Ii&&(s.mapping=tn),s}function i(s){if(s&&s.isTexture){const o=s.mapping;if(o===Di||o===Ii)if(e.has(s)){const c=e.get(s).texture;return n(c,s.mapping)}else{const c=s.image;if(c&&c.height>0){const f=new Jo(c.height);return f.fromEquirectangularTexture(t,s),e.set(s,f),s.addEventListener("dispose",a),n(f.texture,s.mapping)}else return null}}return s}function a(s){const o=s.target;o.removeEventListener("dispose",a);const c=e.get(o);c!==void 0&&(e.delete(o),c.dispose())}function r(){e=new WeakMap}return{get:i,dispose:r}}const Zt=4,Va=[.125,.215,.35,.446,.526,.582],Bt=20,ui=new ns,ka=new Ke;let hi=null,pi=0,mi=0,_i=!1;const Ot=(1+Math.sqrt(5))/2,Wt=1/Ot,za=[new De(-Ot,Wt,0),new De(Ot,Wt,0),new De(-Wt,0,Ot),new De(Wt,0,Ot),new De(0,Ot,-Wt),new De(0,Ot,Wt),new De(-1,1,-1),new De(1,1,-1),new De(-1,1,1),new De(1,1,1)];class Wa{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,n=0,i=.1,a=100){hi=this._renderer.getRenderTarget(),pi=this._renderer.getActiveCubeFace(),mi=this._renderer.getActiveMipmapLevel(),_i=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(e,i,a,r),n>0&&this._blur(r,0,0,n),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(e,n=null){return this._fromTexture(e,n)}fromCubemap(e,n=null){return this._fromTexture(e,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ka(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Ya(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(hi,pi,mi),this._renderer.xr.enabled=_i,e.scissorTest=!1,An(e,0,0,e.width,e.height)}_fromTexture(e,n){e.mapping===vn||e.mapping===tn?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),hi=this._renderer.getRenderTarget(),pi=this._renderer.getActiveCubeFace(),mi=this._renderer.getActiveMipmapLevel(),_i=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=n||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,i={magFilter:bt,minFilter:bt,generateMipmaps:!1,type:Vn,format:Pt,colorSpace:kn,depthBuffer:!1},a=Xa(e,n,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Xa(e,n,i);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=qf(r)),this._blurMaterial=$f(r,e,n)}return a}_compileMaterial(e){const n=new Xe(this._lodPlanes[0],e);this._renderer.compile(n,ui)}_sceneToCubeUV(e,n,i,a){const o=new un(90,1,n,i),c=[1,-1,1,1,1,1],f=[1,1,1,-1,-1,-1],v=this._renderer,p=v.autoClear,m=v.toneMapping;v.getClearColor(ka),v.toneMapping=Dt,v.autoClear=!1;const g=new ot({name:"PMREM.Background",side:St,depthWrite:!1,depthTest:!1}),T=new Xe(new Ir,g);let A=!1;const u=e.background;u?u.isColor&&(g.color.copy(u),e.background=null,A=!0):(g.color.copy(ka),A=!0);for(let l=0;l<6;l++){const w=l%3;w===0?(o.up.set(0,c[l],0),o.lookAt(f[l],0,0)):w===1?(o.up.set(0,0,c[l]),o.lookAt(0,f[l],0)):(o.up.set(0,c[l],0),o.lookAt(0,0,f[l]));const x=this._cubeSize;An(a,w*x,l>2?x:0,x,x),v.setRenderTarget(a),A&&v.render(T,o),v.render(e,o)}T.geometry.dispose(),T.material.dispose(),v.toneMapping=m,v.autoClear=p,e.background=u}_textureToCubeUV(e,n){const i=this._renderer,a=e.mapping===vn||e.mapping===tn;a?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ka()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Ya());const r=a?this._cubemapMaterial:this._equirectMaterial,s=new Xe(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=e;const c=this._cubeSize;An(n,0,0,3*c,2*c),i.setRenderTarget(n),i.render(s,ui)}_applyPMREM(e){const n=this._renderer,i=n.autoClear;n.autoClear=!1;const a=this._lodPlanes.length;for(let r=1;r<a;r++){const s=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=za[(a-r-1)%za.length];this._blur(e,r-1,r,s,o)}n.autoClear=i}_blur(e,n,i,a,r){const s=this._pingPongRenderTarget;this._halfBlur(e,s,n,i,a,"latitudinal",r),this._halfBlur(s,e,i,i,a,"longitudinal",r)}_halfBlur(e,n,i,a,r,s,o){const c=this._renderer,f=this._blurMaterial;s!=="latitudinal"&&s!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const v=3,p=new Xe(this._lodPlanes[a],f),m=f.uniforms,g=this._sizeLods[i]-1,T=isFinite(r)?Math.PI/(2*g):2*Math.PI/(2*Bt-1),A=r/T,u=isFinite(r)?1+Math.floor(v*A):Bt;u>Bt&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${u} samples when the maximum is set to ${Bt}`);const l=[];let w=0;for(let U=0;U<Bt;++U){const V=U/A,E=Math.exp(-V*V/2);l.push(E),U===0?w+=E:U<u&&(w+=2*E)}for(let U=0;U<l.length;U++)l[U]=l[U]/w;m.envMap.value=e.texture,m.samples.value=u,m.weights.value=l,m.latitudinal.value=s==="latitudinal",o&&(m.poleAxis.value=o);const{_lodMax:x}=this;m.dTheta.value=T,m.mipInt.value=x-i;const M=this._sizeLods[a],O=3*M*(a>x-Zt?a-x+Zt:0),P=4*(this._cubeSize-M);An(n,O,P,3*M,2*M),c.setRenderTarget(n),c.render(p,ui)}}function qf(t){const e=[],n=[],i=[];let a=t;const r=t-Zt+1+Va.length;for(let s=0;s<r;s++){const o=Math.pow(2,a);n.push(o);let c=1/o;s>t-Zt?c=Va[s-t+Zt-1]:s===0&&(c=0),i.push(c);const f=1/(o-2),v=-f,p=1+f,m=[v,v,p,v,p,p,v,v,p,p,v,p],g=6,T=6,A=3,u=2,l=1,w=new Float32Array(A*T*g),x=new Float32Array(u*T*g),M=new Float32Array(l*T*g);for(let P=0;P<g;P++){const U=P%3*2/3-1,V=P>2?0:-1,E=[U,V,0,U+2/3,V,0,U+2/3,V+1,0,U,V,0,U+2/3,V+1,0,U,V+1,0];w.set(E,A*T*P),x.set(m,u*T*P);const _=[P,P,P,P,P,P];M.set(_,l*T*P)}const O=new zn;O.setAttribute("position",new Ln(w,A)),O.setAttribute("uv",new Ln(x,u)),O.setAttribute("faceIndex",new Ln(M,l)),e.push(O),a>Zt&&a--}return{lodPlanes:e,sizeLods:n,sigmas:i}}function Xa(t,e,n){const i=new Qt(t,e,n);return i.texture.mapping=Wn,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function An(t,e,n,i,a){t.viewport.set(e,n,i,a),t.scissor.set(e,n,i,a)}function $f(t,e,n){const i=new Float32Array(Bt),a=new De(0,1,0);return new kt({name:"SphericalGaussianBlur",defines:{n:Bt,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${t}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:a}},vertexShader:zi(),fragmentShader:`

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
		`,blending:Ht,depthTest:!1,depthWrite:!1})}function Ya(){return new kt({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:zi(),fragmentShader:`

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
		`,blending:Ht,depthTest:!1,depthWrite:!1})}function Ka(){return new kt({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:zi(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Ht,depthTest:!1,depthWrite:!1})}function zi(){return`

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
	`}function Zf(t){let e=new WeakMap,n=null;function i(o){if(o&&o.isTexture){const c=o.mapping,f=c===Di||c===Ii,v=c===vn||c===tn;if(f||v){let p=e.get(o);const m=p!==void 0?p.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==m)return n===null&&(n=new Wa(t)),p=f?n.fromEquirectangular(o,p):n.fromCubemap(o,p),p.texture.pmremVersion=o.pmremVersion,e.set(o,p),p.texture;if(p!==void 0)return p.texture;{const g=o.image;return f&&g&&g.height>0||v&&g&&a(g)?(n===null&&(n=new Wa(t)),p=f?n.fromEquirectangular(o):n.fromCubemap(o),p.texture.pmremVersion=o.pmremVersion,e.set(o,p),o.addEventListener("dispose",r),p.texture):null}}}return o}function a(o){let c=0;const f=6;for(let v=0;v<f;v++)o[v]!==void 0&&c++;return c===f}function r(o){const c=o.target;c.removeEventListener("dispose",r);const f=e.get(c);f!==void 0&&(e.delete(c),f.dispose())}function s(){e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:s}}function jf(t){const e={};function n(i){if(e[i]!==void 0)return e[i];let a;switch(i){case"WEBGL_depth_texture":a=t.getExtension("WEBGL_depth_texture")||t.getExtension("MOZ_WEBGL_depth_texture")||t.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":a=t.getExtension("EXT_texture_filter_anisotropic")||t.getExtension("MOZ_EXT_texture_filter_anisotropic")||t.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":a=t.getExtension("WEBGL_compressed_texture_s3tc")||t.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||t.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":a=t.getExtension("WEBGL_compressed_texture_pvrtc")||t.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:a=t.getExtension(i)}return e[i]=a,a}return{has:function(i){return n(i)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(i){const a=n(i);return a===null&&Xt("THREE.WebGLRenderer: "+i+" extension not supported."),a}}}function Jf(t,e,n,i){const a={},r=new WeakMap;function s(p){const m=p.target;m.index!==null&&e.remove(m.index);for(const T in m.attributes)e.remove(m.attributes[T]);m.removeEventListener("dispose",s),delete a[m.id];const g=r.get(m);g&&(e.remove(g),r.delete(m)),i.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,n.memory.geometries--}function o(p,m){return a[m.id]===!0||(m.addEventListener("dispose",s),a[m.id]=!0,n.memory.geometries++),m}function c(p){const m=p.attributes;for(const g in m)e.update(m[g],t.ARRAY_BUFFER)}function f(p){const m=[],g=p.index,T=p.attributes.position;let A=0;if(g!==null){const w=g.array;A=g.version;for(let x=0,M=w.length;x<M;x+=3){const O=w[x+0],P=w[x+1],U=w[x+2];m.push(O,P,P,U,U,O)}}else if(T!==void 0){const w=T.array;A=T.version;for(let x=0,M=w.length/3-1;x<M;x+=3){const O=x+0,P=x+1,U=x+2;m.push(O,P,P,U,U,O)}}else return;const u=new(rs(m)?is:as)(m,1);u.version=A;const l=r.get(p);l&&e.remove(l),r.set(p,u)}function v(p){const m=r.get(p);if(m){const g=p.index;g!==null&&m.version<g.version&&f(p)}else f(p);return r.get(p)}return{get:o,update:c,getWireframeAttribute:v}}function Qf(t,e,n){let i;function a(m){i=m}let r,s;function o(m){r=m.type,s=m.bytesPerElement}function c(m,g){t.drawElements(i,g,r,m*s),n.update(g,i,1)}function f(m,g,T){T!==0&&(t.drawElementsInstanced(i,g,r,m*s,T),n.update(g,i,T))}function v(m,g,T){if(T===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,g,0,r,m,0,T);let u=0;for(let l=0;l<T;l++)u+=g[l];n.update(u,i,1)}function p(m,g,T,A){if(T===0)return;const u=e.get("WEBGL_multi_draw");if(u===null)for(let l=0;l<m.length;l++)f(m[l]/s,g[l],A[l]);else{u.multiDrawElementsInstancedWEBGL(i,g,0,r,m,0,A,0,T);let l=0;for(let w=0;w<T;w++)l+=g[w]*A[w];n.update(l,i,1)}}this.setMode=a,this.setIndex=o,this.render=c,this.renderInstances=f,this.renderMultiDraw=v,this.renderMultiDrawInstances=p}function ed(t){const e={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,s,o){switch(n.calls++,s){case t.TRIANGLES:n.triangles+=o*(r/3);break;case t.LINES:n.lines+=o*(r/2);break;case t.LINE_STRIP:n.lines+=o*(r-1);break;case t.LINE_LOOP:n.lines+=o*r;break;case t.POINTS:n.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",s);break}}function a(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:e,render:n,programs:null,autoReset:!0,reset:a,update:i}}function td(t,e,n){const i=new WeakMap,a=new pt;function r(s,o,c){const f=s.morphTargetInfluences,v=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,p=v!==void 0?v.length:0;let m=i.get(o);if(m===void 0||m.count!==p){let E=function(){U.dispose(),i.delete(o),o.removeEventListener("dispose",E)};m!==void 0&&m.texture.dispose();const g=o.morphAttributes.position!==void 0,T=o.morphAttributes.normal!==void 0,A=o.morphAttributes.color!==void 0,u=o.morphAttributes.position||[],l=o.morphAttributes.normal||[],w=o.morphAttributes.color||[];let x=0;g===!0&&(x=1),T===!0&&(x=2),A===!0&&(x=3);let M=o.attributes.position.count*x,O=1;M>e.maxTextureSize&&(O=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);const P=new Float32Array(M*O*4*p),U=new Lr(P,M,O,p);U.type=Gt,U.needsUpdate=!0;const V=x*4;for(let _=0;_<p;_++){const R=u[_],H=l[_],G=w[_],z=M*O*4*_;for(let j=0;j<R.count;j++){const k=j*V;g===!0&&(a.fromBufferAttribute(R,j),P[z+k+0]=a.x,P[z+k+1]=a.y,P[z+k+2]=a.z,P[z+k+3]=0),T===!0&&(a.fromBufferAttribute(H,j),P[z+k+4]=a.x,P[z+k+5]=a.y,P[z+k+6]=a.z,P[z+k+7]=0),A===!0&&(a.fromBufferAttribute(G,j),P[z+k+8]=a.x,P[z+k+9]=a.y,P[z+k+10]=a.z,P[z+k+11]=G.itemSize===4?a.w:1)}}m={count:p,texture:U,size:new dt(M,O)},i.set(o,m),o.addEventListener("dispose",E)}if(s.isInstancedMesh===!0&&s.morphTexture!==null)c.getUniforms().setValue(t,"morphTexture",s.morphTexture,n);else{let g=0;for(let A=0;A<f.length;A++)g+=f[A];const T=o.morphTargetsRelative?1:1-g;c.getUniforms().setValue(t,"morphTargetBaseInfluence",T),c.getUniforms().setValue(t,"morphTargetInfluences",f)}c.getUniforms().setValue(t,"morphTargetsTexture",m.texture,n),c.getUniforms().setValue(t,"morphTargetsTextureSize",m.size)}return{update:r}}function nd(t,e,n,i){let a=new WeakMap;function r(c){const f=i.render.frame,v=c.geometry,p=e.get(c,v);if(a.get(p)!==f&&(e.update(p),a.set(p,f)),c.isInstancedMesh&&(c.hasEventListener("dispose",o)===!1&&c.addEventListener("dispose",o),a.get(c)!==f&&(n.update(c.instanceMatrix,t.ARRAY_BUFFER),c.instanceColor!==null&&n.update(c.instanceColor,t.ARRAY_BUFFER),a.set(c,f))),c.isSkinnedMesh){const m=c.skeleton;a.get(m)!==f&&(m.update(),a.set(m,f))}return p}function s(){a=new WeakMap}function o(c){const f=c.target;f.removeEventListener("dispose",o),n.remove(f.instanceMatrix),f.instanceColor!==null&&n.remove(f.instanceColor)}return{update:r,dispose:s}}const Vr=new Rr,qa=new Sr(1,1),kr=new Lr,zr=new _s,Wr=new ms,$a=[],Za=[],ja=new Float32Array(16),Ja=new Float32Array(9),Qa=new Float32Array(4);function nn(t,e,n){const i=t[0];if(i<=0||i>0)return t;const a=e*n;let r=$a[a];if(r===void 0&&(r=new Float32Array(a),$a[a]=r),e!==0){i.toArray(r,0);for(let s=1,o=0;s!==e;++s)o+=n,t[s].toArray(r,o)}return r}function at(t,e){if(t.length!==e.length)return!1;for(let n=0,i=t.length;n<i;n++)if(t[n]!==e[n])return!1;return!0}function rt(t,e){for(let n=0,i=e.length;n<i;n++)t[n]=e[n]}function Xn(t,e){let n=Za[e];n===void 0&&(n=new Int32Array(e),Za[e]=n);for(let i=0;i!==e;++i)n[i]=t.allocateTextureUnit();return n}function id(t,e){const n=this.cache;n[0]!==e&&(t.uniform1f(this.addr,e),n[0]=e)}function ad(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(t.uniform2f(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(at(n,e))return;t.uniform2fv(this.addr,e),rt(n,e)}}function rd(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(t.uniform3f(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else if(e.r!==void 0)(n[0]!==e.r||n[1]!==e.g||n[2]!==e.b)&&(t.uniform3f(this.addr,e.r,e.g,e.b),n[0]=e.r,n[1]=e.g,n[2]=e.b);else{if(at(n,e))return;t.uniform3fv(this.addr,e),rt(n,e)}}function od(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(t.uniform4f(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(at(n,e))return;t.uniform4fv(this.addr,e),rt(n,e)}}function sd(t,e){const n=this.cache,i=e.elements;if(i===void 0){if(at(n,e))return;t.uniformMatrix2fv(this.addr,!1,e),rt(n,e)}else{if(at(n,i))return;Qa.set(i),t.uniformMatrix2fv(this.addr,!1,Qa),rt(n,i)}}function ld(t,e){const n=this.cache,i=e.elements;if(i===void 0){if(at(n,e))return;t.uniformMatrix3fv(this.addr,!1,e),rt(n,e)}else{if(at(n,i))return;Ja.set(i),t.uniformMatrix3fv(this.addr,!1,Ja),rt(n,i)}}function cd(t,e){const n=this.cache,i=e.elements;if(i===void 0){if(at(n,e))return;t.uniformMatrix4fv(this.addr,!1,e),rt(n,e)}else{if(at(n,i))return;ja.set(i),t.uniformMatrix4fv(this.addr,!1,ja),rt(n,i)}}function fd(t,e){const n=this.cache;n[0]!==e&&(t.uniform1i(this.addr,e),n[0]=e)}function dd(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(t.uniform2i(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(at(n,e))return;t.uniform2iv(this.addr,e),rt(n,e)}}function ud(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(t.uniform3i(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else{if(at(n,e))return;t.uniform3iv(this.addr,e),rt(n,e)}}function hd(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(t.uniform4i(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(at(n,e))return;t.uniform4iv(this.addr,e),rt(n,e)}}function pd(t,e){const n=this.cache;n[0]!==e&&(t.uniform1ui(this.addr,e),n[0]=e)}function md(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(t.uniform2ui(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(at(n,e))return;t.uniform2uiv(this.addr,e),rt(n,e)}}function _d(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(t.uniform3ui(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else{if(at(n,e))return;t.uniform3uiv(this.addr,e),rt(n,e)}}function gd(t,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(t.uniform4ui(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(at(n,e))return;t.uniform4uiv(this.addr,e),rt(n,e)}}function vd(t,e,n){const i=this.cache,a=n.allocateTextureUnit();i[0]!==a&&(t.uniform1i(this.addr,a),i[0]=a);let r;this.type===t.SAMPLER_2D_SHADOW?(qa.compareFunction=Mr,r=qa):r=Vr,n.setTexture2D(e||r,a)}function Ed(t,e,n){const i=this.cache,a=n.allocateTextureUnit();i[0]!==a&&(t.uniform1i(this.addr,a),i[0]=a),n.setTexture3D(e||zr,a)}function Sd(t,e,n){const i=this.cache,a=n.allocateTextureUnit();i[0]!==a&&(t.uniform1i(this.addr,a),i[0]=a),n.setTextureCube(e||Wr,a)}function Md(t,e,n){const i=this.cache,a=n.allocateTextureUnit();i[0]!==a&&(t.uniform1i(this.addr,a),i[0]=a),n.setTexture2DArray(e||kr,a)}function xd(t){switch(t){case 5126:return id;case 35664:return ad;case 35665:return rd;case 35666:return od;case 35674:return sd;case 35675:return ld;case 35676:return cd;case 5124:case 35670:return fd;case 35667:case 35671:return dd;case 35668:case 35672:return ud;case 35669:case 35673:return hd;case 5125:return pd;case 36294:return md;case 36295:return _d;case 36296:return gd;case 35678:case 36198:case 36298:case 36306:case 35682:return vd;case 35679:case 36299:case 36307:return Ed;case 35680:case 36300:case 36308:case 36293:return Sd;case 36289:case 36303:case 36311:case 36292:return Md}}function Td(t,e){t.uniform1fv(this.addr,e)}function Ad(t,e){const n=nn(e,this.size,2);t.uniform2fv(this.addr,n)}function bd(t,e){const n=nn(e,this.size,3);t.uniform3fv(this.addr,n)}function Rd(t,e){const n=nn(e,this.size,4);t.uniform4fv(this.addr,n)}function Cd(t,e){const n=nn(e,this.size,4);t.uniformMatrix2fv(this.addr,!1,n)}function wd(t,e){const n=nn(e,this.size,9);t.uniformMatrix3fv(this.addr,!1,n)}function yd(t,e){const n=nn(e,this.size,16);t.uniformMatrix4fv(this.addr,!1,n)}function Pd(t,e){t.uniform1iv(this.addr,e)}function Ld(t,e){t.uniform2iv(this.addr,e)}function Dd(t,e){t.uniform3iv(this.addr,e)}function Id(t,e){t.uniform4iv(this.addr,e)}function Ud(t,e){t.uniform1uiv(this.addr,e)}function Nd(t,e){t.uniform2uiv(this.addr,e)}function Fd(t,e){t.uniform3uiv(this.addr,e)}function Od(t,e){t.uniform4uiv(this.addr,e)}function Bd(t,e,n){const i=this.cache,a=e.length,r=Xn(n,a);at(i,r)||(t.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)n.setTexture2D(e[s]||Vr,r[s])}function Gd(t,e,n){const i=this.cache,a=e.length,r=Xn(n,a);at(i,r)||(t.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)n.setTexture3D(e[s]||zr,r[s])}function Hd(t,e,n){const i=this.cache,a=e.length,r=Xn(n,a);at(i,r)||(t.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)n.setTextureCube(e[s]||Wr,r[s])}function Vd(t,e,n){const i=this.cache,a=e.length,r=Xn(n,a);at(i,r)||(t.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)n.setTexture2DArray(e[s]||kr,r[s])}function kd(t){switch(t){case 5126:return Td;case 35664:return Ad;case 35665:return bd;case 35666:return Rd;case 35674:return Cd;case 35675:return wd;case 35676:return yd;case 5124:case 35670:return Pd;case 35667:case 35671:return Ld;case 35668:case 35672:return Dd;case 35669:case 35673:return Id;case 5125:return Ud;case 36294:return Nd;case 36295:return Fd;case 36296:return Od;case 35678:case 36198:case 36298:case 36306:case 35682:return Bd;case 35679:case 36299:case 36307:return Gd;case 35680:case 36300:case 36308:case 36293:return Hd;case 36289:case 36303:case 36311:case 36292:return Vd}}class zd{constructor(e,n,i){this.id=e,this.addr=i,this.cache=[],this.type=n.type,this.setValue=xd(n.type)}}class Wd{constructor(e,n,i){this.id=e,this.addr=i,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=kd(n.type)}}class Xd{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,n,i){const a=this.seq;for(let r=0,s=a.length;r!==s;++r){const o=a[r];o.setValue(e,n[o.id],i)}}}const gi=/(\w+)(\])?(\[|\.)?/g;function er(t,e){t.seq.push(e),t.map[e.id]=e}function Yd(t,e,n){const i=t.name,a=i.length;for(gi.lastIndex=0;;){const r=gi.exec(i),s=gi.lastIndex;let o=r[1];const c=r[2]==="]",f=r[3];if(c&&(o=o|0),f===void 0||f==="["&&s+2===a){er(n,f===void 0?new zd(o,t,e):new Wd(o,t,e));break}else{let p=n.map[o];p===void 0&&(p=new Xd(o),er(n,p)),n=p}}}class Nn{constructor(e,n){this.seq=[],this.map={};const i=e.getProgramParameter(n,e.ACTIVE_UNIFORMS);for(let a=0;a<i;++a){const r=e.getActiveUniform(n,a),s=e.getUniformLocation(n,r.name);Yd(r,s,this)}}setValue(e,n,i,a){const r=this.map[n];r!==void 0&&r.setValue(e,i,a)}setOptional(e,n,i){const a=n[i];a!==void 0&&this.setValue(e,i,a)}static upload(e,n,i,a){for(let r=0,s=n.length;r!==s;++r){const o=n[r],c=i[o.id];c.needsUpdate!==!1&&o.setValue(e,c.value,a)}}static seqWithValue(e,n){const i=[];for(let a=0,r=e.length;a!==r;++a){const s=e[a];s.id in n&&i.push(s)}return i}}function tr(t,e,n){const i=t.createShader(e);return t.shaderSource(i,n),t.compileShader(i),i}const Kd=37297;let qd=0;function $d(t,e){const n=t.split(`
`),i=[],a=Math.max(e-6,0),r=Math.min(e+6,n.length);for(let s=a;s<r;s++){const o=s+1;i.push(`${o===e?">":" "} ${o}: ${n[s]}`)}return i.join(`
`)}const nr=new He;function Zd(t){it._getMatrix(nr,it.workingColorSpace,t);const e=`mat3( ${nr.elements.map(n=>n.toFixed(4))} )`;switch(it.getTransfer(t)){case Nr:return[e,"LinearTransferOETF"];case $e:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",t),[e,"LinearTransferOETF"]}}function ir(t,e,n){const i=t.getShaderParameter(e,t.COMPILE_STATUS),a=t.getShaderInfoLog(e).trim();if(i&&a==="")return"";const r=/ERROR: 0:(\d+)/.exec(a);if(r){const s=parseInt(r[1]);return n.toUpperCase()+`

`+a+`

`+$d(t.getShaderSource(e),s)}else return a}function jd(t,e){const n=Zd(e);return[`vec4 ${t}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,"}"].join(`
`)}function Jd(t,e){let n;switch(e){case ps:n="Linear";break;case hs:n="Reinhard";break;case us:n="Cineon";break;case ds:n="ACESFilmic";break;case fs:n="AgX";break;case cs:n="Neutral";break;case ls:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),n="Linear"}return"vec3 "+t+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}const bn=new De;function Qd(){it.getLuminanceCoefficients(bn);const t=bn.x.toFixed(4),e=bn.y.toFixed(4),n=bn.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${t}, ${e}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function eu(t){return[t.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",t.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(fn).join(`
`)}function tu(t){const e=[];for(const n in t){const i=t[n];i!==!1&&e.push("#define "+n+" "+i)}return e.join(`
`)}function nu(t,e){const n={},i=t.getProgramParameter(e,t.ACTIVE_ATTRIBUTES);for(let a=0;a<i;a++){const r=t.getActiveAttrib(e,a),s=r.name;let o=1;r.type===t.FLOAT_MAT2&&(o=2),r.type===t.FLOAT_MAT3&&(o=3),r.type===t.FLOAT_MAT4&&(o=4),n[s]={type:r.type,location:t.getAttribLocation(e,s),locationSize:o}}return n}function fn(t){return t!==""}function ar(t,e){const n=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return t.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function rr(t,e){return t.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const iu=/^[ \t]*#include +<([\w\d./]+)>/gm;function Bi(t){return t.replace(iu,ru)}const au=new Map;function ru(t,e){let n=ye[e];if(n===void 0){const i=au.get(e);if(i!==void 0)n=ye[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i);else throw new Error("Can not resolve #include <"+e+">")}return Bi(n)}const ou=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function or(t){return t.replace(ou,su)}function su(t,e,n,i){let a="";for(let r=parseInt(e);r<parseInt(n);r++)a+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return a}function sr(t){let e=`precision ${t.precision} float;
	precision ${t.precision} int;
	precision ${t.precision} sampler2D;
	precision ${t.precision} samplerCube;
	precision ${t.precision} sampler3D;
	precision ${t.precision} sampler2DArray;
	precision ${t.precision} sampler2DShadow;
	precision ${t.precision} samplerCubeShadow;
	precision ${t.precision} sampler2DArrayShadow;
	precision ${t.precision} isampler2D;
	precision ${t.precision} isampler3D;
	precision ${t.precision} isamplerCube;
	precision ${t.precision} isampler2DArray;
	precision ${t.precision} usampler2D;
	precision ${t.precision} usampler3D;
	precision ${t.precision} usamplerCube;
	precision ${t.precision} usampler2DArray;
	`;return t.precision==="highp"?e+=`
#define HIGH_PRECISION`:t.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:t.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function lu(t){let e="SHADOWMAP_TYPE_BASIC";return t.shadowMapType===Tr?e="SHADOWMAP_TYPE_PCF":t.shadowMapType===ss?e="SHADOWMAP_TYPE_PCF_SOFT":t.shadowMapType===yt&&(e="SHADOWMAP_TYPE_VSM"),e}function cu(t){let e="ENVMAP_TYPE_CUBE";if(t.envMap)switch(t.envMapMode){case vn:case tn:e="ENVMAP_TYPE_CUBE";break;case Wn:e="ENVMAP_TYPE_CUBE_UV";break}return e}function fu(t){let e="ENVMAP_MODE_REFLECTION";if(t.envMap)switch(t.envMapMode){case tn:e="ENVMAP_MODE_REFRACTION";break}return e}function du(t){let e="ENVMAP_BLENDING_NONE";if(t.envMap)switch(t.combine){case Ss:e="ENVMAP_BLENDING_MULTIPLY";break;case Es:e="ENVMAP_BLENDING_MIX";break;case vs:e="ENVMAP_BLENDING_ADD";break}return e}function uu(t){const e=t.envMapCubeUVHeight;if(e===null)return null;const n=Math.log2(e)-2,i=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,n),112)),texelHeight:i,maxMip:n}}function hu(t,e,n,i){const a=t.getContext(),r=n.defines;let s=n.vertexShader,o=n.fragmentShader;const c=lu(n),f=cu(n),v=fu(n),p=du(n),m=uu(n),g=eu(n),T=tu(r),A=a.createProgram();let u,l,w=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(u=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T].filter(fn).join(`
`),u.length>0&&(u+=`
`),l=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T].filter(fn).join(`
`),l.length>0&&(l+=`
`)):(u=[sr(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+v:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(fn).join(`
`),l=[sr(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+f:"",n.envMap?"#define "+v:"",n.envMap?"#define "+p:"",m?"#define CUBEUV_TEXEL_WIDTH "+m.texelWidth:"",m?"#define CUBEUV_TEXEL_HEIGHT "+m.texelHeight:"",m?"#define CUBEUV_MAX_MIP "+m.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor||n.batchingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==Dt?"#define TONE_MAPPING":"",n.toneMapping!==Dt?ye.tonemapping_pars_fragment:"",n.toneMapping!==Dt?Jd("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",ye.colorspace_pars_fragment,jd("linearToOutputTexel",n.outputColorSpace),Qd(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(fn).join(`
`)),s=Bi(s),s=ar(s,n),s=rr(s,n),o=Bi(o),o=ar(o,n),o=rr(o,n),s=or(s),o=or(o),n.isRawShaderMaterial!==!0&&(w=`#version 300 es
`,u=[g,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+u,l=["#define varying in",n.glslVersion===ya?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===ya?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+l);const x=w+u+s,M=w+l+o,O=tr(a,a.VERTEX_SHADER,x),P=tr(a,a.FRAGMENT_SHADER,M);a.attachShader(A,O),a.attachShader(A,P),n.index0AttributeName!==void 0?a.bindAttribLocation(A,0,n.index0AttributeName):n.morphTargets===!0&&a.bindAttribLocation(A,0,"position"),a.linkProgram(A);function U(R){if(t.debug.checkShaderErrors){const H=a.getProgramInfoLog(A).trim(),G=a.getShaderInfoLog(O).trim(),z=a.getShaderInfoLog(P).trim();let j=!0,k=!0;if(a.getProgramParameter(A,a.LINK_STATUS)===!1)if(j=!1,typeof t.debug.onShaderError=="function")t.debug.onShaderError(a,A,O,P);else{const Q=ir(a,O,"vertex"),W=ir(a,P,"fragment");console.error("THREE.WebGLProgram: Shader Error "+a.getError()+" - VALIDATE_STATUS "+a.getProgramParameter(A,a.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+H+`
`+Q+`
`+W)}else H!==""?console.warn("THREE.WebGLProgram: Program Info Log:",H):(G===""||z==="")&&(k=!1);k&&(R.diagnostics={runnable:j,programLog:H,vertexShader:{log:G,prefix:u},fragmentShader:{log:z,prefix:l}})}a.deleteShader(O),a.deleteShader(P),V=new Nn(a,A),E=nu(a,A)}let V;this.getUniforms=function(){return V===void 0&&U(this),V};let E;this.getAttributes=function(){return E===void 0&&U(this),E};let _=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return _===!1&&(_=a.getProgramParameter(A,Kd)),_},this.destroy=function(){i.releaseStatesOfProgram(this),a.deleteProgram(A),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=qd++,this.cacheKey=e,this.usedTimes=1,this.program=A,this.vertexShader=O,this.fragmentShader=P,this}let pu=0;class mu{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const n=e.vertexShader,i=e.fragmentShader,a=this._getShaderStage(n),r=this._getShaderStage(i),s=this._getShaderCacheForMaterial(e);return s.has(a)===!1&&(s.add(a),a.usedTimes++),s.has(r)===!1&&(s.add(r),r.usedTimes++),this}remove(e){const n=this.materialCache.get(e);for(const i of n)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const n=this.materialCache;let i=n.get(e);return i===void 0&&(i=new Set,n.set(e,i)),i}_getShaderStage(e){const n=this.shaderCache;let i=n.get(e);return i===void 0&&(i=new _u(e),n.set(e,i)),i}}class _u{constructor(e){this.id=pu++,this.code=e,this.usedTimes=0}}function gu(t,e,n,i,a,r,s){const o=new os,c=new mu,f=new Set,v=[],p=a.logarithmicDepthBuffer,m=a.vertexTextures;let g=a.precision;const T={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function A(E){return f.add(E),E===0?"uv":`uv${E}`}function u(E,_,R,H,G){const z=H.fog,j=G.geometry,k=E.isMeshStandardMaterial?H.environment:null,Q=(E.isMeshStandardMaterial?n:e).get(E.envMap||k),W=Q&&Q.mapping===Wn?Q.image.height:null,me=T[E.type];E.precision!==null&&(g=a.getMaxPrecision(E.precision),g!==E.precision&&console.warn("THREE.WebGLProgram.getParameters:",E.precision,"not supported, using",g,"instead."));const Me=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,Pe=Me!==void 0?Me.length:0;let Ve=0;j.morphAttributes.position!==void 0&&(Ve=1),j.morphAttributes.normal!==void 0&&(Ve=2),j.morphAttributes.color!==void 0&&(Ve=3);let Je,Y,ee,he;if(me){const We=At[me];Je=We.vertexShader,Y=We.fragmentShader}else Je=E.vertexShader,Y=E.fragmentShader,c.update(E),ee=c.getVertexShaderID(E),he=c.getFragmentShaderID(E);const ae=t.getRenderTarget(),xe=t.state.buffers.depth.getReversed(),Re=G.isInstancedMesh===!0,Le=G.isBatchedMesh===!0,je=!!E.map,Fe=!!E.matcap,tt=!!Q,b=!!E.aoMap,_t=!!E.lightMap,Ie=!!E.bumpMap,Ue=!!E.normalMap,_e=!!E.displacementMap,qe=!!E.emissiveMap,ge=!!E.metalnessMap,S=!!E.roughnessMap,d=E.anisotropy>0,I=E.clearcoat>0,K=E.dispersion>0,$=E.iridescence>0,X=E.sheen>0,pe=E.transmission>0,re=d&&!!E.anisotropyMap,ce=I&&!!E.clearcoatMap,Oe=I&&!!E.clearcoatNormalMap,J=I&&!!E.clearcoatRoughnessMap,fe=$&&!!E.iridescenceMap,Se=$&&!!E.iridescenceThicknessMap,Te=X&&!!E.sheenColorMap,de=X&&!!E.sheenRoughnessMap,Ne=!!E.specularMap,we=!!E.specularColorMap,Ye=!!E.specularIntensityMap,C=pe&&!!E.transmissionMap,ne=pe&&!!E.thicknessMap,B=!!E.gradientMap,q=!!E.alphaMap,se=E.alphaTest>0,oe=!!E.alphaHash,Ce=!!E.extensions;let Qe=Dt;E.toneMapped&&(ae===null||ae.isXRRenderTarget===!0)&&(Qe=t.toneMapping);const lt={shaderID:me,shaderType:E.type,shaderName:E.name,vertexShader:Je,fragmentShader:Y,defines:E.defines,customVertexShaderID:ee,customFragmentShaderID:he,isRawShaderMaterial:E.isRawShaderMaterial===!0,glslVersion:E.glslVersion,precision:g,batching:Le,batchingColor:Le&&G._colorsTexture!==null,instancing:Re,instancingColor:Re&&G.instanceColor!==null,instancingMorph:Re&&G.morphTexture!==null,supportsVertexTextures:m,outputColorSpace:ae===null?t.outputColorSpace:ae.isXRRenderTarget===!0?ae.texture.colorSpace:kn,alphaToCoverage:!!E.alphaToCoverage,map:je,matcap:Fe,envMap:tt,envMapMode:tt&&Q.mapping,envMapCubeUVHeight:W,aoMap:b,lightMap:_t,bumpMap:Ie,normalMap:Ue,displacementMap:m&&_e,emissiveMap:qe,normalMapObjectSpace:Ue&&E.normalMapType===ts,normalMapTangentSpace:Ue&&E.normalMapType===es,metalnessMap:ge,roughnessMap:S,anisotropy:d,anisotropyMap:re,clearcoat:I,clearcoatMap:ce,clearcoatNormalMap:Oe,clearcoatRoughnessMap:J,dispersion:K,iridescence:$,iridescenceMap:fe,iridescenceThicknessMap:Se,sheen:X,sheenColorMap:Te,sheenRoughnessMap:de,specularMap:Ne,specularColorMap:we,specularIntensityMap:Ye,transmission:pe,transmissionMap:C,thicknessMap:ne,gradientMap:B,opaque:E.transparent===!1&&E.blending===Dn&&E.alphaToCoverage===!1,alphaMap:q,alphaTest:se,alphaHash:oe,combine:E.combine,mapUv:je&&A(E.map.channel),aoMapUv:b&&A(E.aoMap.channel),lightMapUv:_t&&A(E.lightMap.channel),bumpMapUv:Ie&&A(E.bumpMap.channel),normalMapUv:Ue&&A(E.normalMap.channel),displacementMapUv:_e&&A(E.displacementMap.channel),emissiveMapUv:qe&&A(E.emissiveMap.channel),metalnessMapUv:ge&&A(E.metalnessMap.channel),roughnessMapUv:S&&A(E.roughnessMap.channel),anisotropyMapUv:re&&A(E.anisotropyMap.channel),clearcoatMapUv:ce&&A(E.clearcoatMap.channel),clearcoatNormalMapUv:Oe&&A(E.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:J&&A(E.clearcoatRoughnessMap.channel),iridescenceMapUv:fe&&A(E.iridescenceMap.channel),iridescenceThicknessMapUv:Se&&A(E.iridescenceThicknessMap.channel),sheenColorMapUv:Te&&A(E.sheenColorMap.channel),sheenRoughnessMapUv:de&&A(E.sheenRoughnessMap.channel),specularMapUv:Ne&&A(E.specularMap.channel),specularColorMapUv:we&&A(E.specularColorMap.channel),specularIntensityMapUv:Ye&&A(E.specularIntensityMap.channel),transmissionMapUv:C&&A(E.transmissionMap.channel),thicknessMapUv:ne&&A(E.thicknessMap.channel),alphaMapUv:q&&A(E.alphaMap.channel),vertexTangents:!!j.attributes.tangent&&(Ue||d),vertexColors:E.vertexColors,vertexAlphas:E.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pointsUvs:G.isPoints===!0&&!!j.attributes.uv&&(je||q),fog:!!z,useFog:E.fog===!0,fogExp2:!!z&&z.isFogExp2,flatShading:E.flatShading===!0,sizeAttenuation:E.sizeAttenuation===!0,logarithmicDepthBuffer:p,reverseDepthBuffer:xe,skinning:G.isSkinnedMesh===!0,morphTargets:j.morphAttributes.position!==void 0,morphNormals:j.morphAttributes.normal!==void 0,morphColors:j.morphAttributes.color!==void 0,morphTargetsCount:Pe,morphTextureStride:Ve,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbes:_.numLightProbes,numClippingPlanes:s.numPlanes,numClipIntersection:s.numIntersection,dithering:E.dithering,shadowMapEnabled:t.shadowMap.enabled&&R.length>0,shadowMapType:t.shadowMap.type,toneMapping:Qe,decodeVideoTexture:je&&E.map.isVideoTexture===!0&&it.getTransfer(E.map.colorSpace)===$e,decodeVideoTextureEmissive:qe&&E.emissiveMap.isVideoTexture===!0&&it.getTransfer(E.emissiveMap.colorSpace)===$e,premultipliedAlpha:E.premultipliedAlpha,doubleSided:E.side===ct,flipSided:E.side===St,useDepthPacking:E.depthPacking>=0,depthPacking:E.depthPacking||0,index0AttributeName:E.index0AttributeName,extensionClipCullDistance:Ce&&E.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ce&&E.extensions.multiDraw===!0||Le)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:E.customProgramCacheKey()};return lt.vertexUv1s=f.has(1),lt.vertexUv2s=f.has(2),lt.vertexUv3s=f.has(3),f.clear(),lt}function l(E){const _=[];if(E.shaderID?_.push(E.shaderID):(_.push(E.customVertexShaderID),_.push(E.customFragmentShaderID)),E.defines!==void 0)for(const R in E.defines)_.push(R),_.push(E.defines[R]);return E.isRawShaderMaterial===!1&&(w(_,E),x(_,E),_.push(t.outputColorSpace)),_.push(E.customProgramCacheKey),_.join()}function w(E,_){E.push(_.precision),E.push(_.outputColorSpace),E.push(_.envMapMode),E.push(_.envMapCubeUVHeight),E.push(_.mapUv),E.push(_.alphaMapUv),E.push(_.lightMapUv),E.push(_.aoMapUv),E.push(_.bumpMapUv),E.push(_.normalMapUv),E.push(_.displacementMapUv),E.push(_.emissiveMapUv),E.push(_.metalnessMapUv),E.push(_.roughnessMapUv),E.push(_.anisotropyMapUv),E.push(_.clearcoatMapUv),E.push(_.clearcoatNormalMapUv),E.push(_.clearcoatRoughnessMapUv),E.push(_.iridescenceMapUv),E.push(_.iridescenceThicknessMapUv),E.push(_.sheenColorMapUv),E.push(_.sheenRoughnessMapUv),E.push(_.specularMapUv),E.push(_.specularColorMapUv),E.push(_.specularIntensityMapUv),E.push(_.transmissionMapUv),E.push(_.thicknessMapUv),E.push(_.combine),E.push(_.fogExp2),E.push(_.sizeAttenuation),E.push(_.morphTargetsCount),E.push(_.morphAttributeCount),E.push(_.numDirLights),E.push(_.numPointLights),E.push(_.numSpotLights),E.push(_.numSpotLightMaps),E.push(_.numHemiLights),E.push(_.numRectAreaLights),E.push(_.numDirLightShadows),E.push(_.numPointLightShadows),E.push(_.numSpotLightShadows),E.push(_.numSpotLightShadowsWithMaps),E.push(_.numLightProbes),E.push(_.shadowMapType),E.push(_.toneMapping),E.push(_.numClippingPlanes),E.push(_.numClipIntersection),E.push(_.depthPacking)}function x(E,_){o.disableAll(),_.supportsVertexTextures&&o.enable(0),_.instancing&&o.enable(1),_.instancingColor&&o.enable(2),_.instancingMorph&&o.enable(3),_.matcap&&o.enable(4),_.envMap&&o.enable(5),_.normalMapObjectSpace&&o.enable(6),_.normalMapTangentSpace&&o.enable(7),_.clearcoat&&o.enable(8),_.iridescence&&o.enable(9),_.alphaTest&&o.enable(10),_.vertexColors&&o.enable(11),_.vertexAlphas&&o.enable(12),_.vertexUv1s&&o.enable(13),_.vertexUv2s&&o.enable(14),_.vertexUv3s&&o.enable(15),_.vertexTangents&&o.enable(16),_.anisotropy&&o.enable(17),_.alphaHash&&o.enable(18),_.batching&&o.enable(19),_.dispersion&&o.enable(20),_.batchingColor&&o.enable(21),E.push(o.mask),o.disableAll(),_.fog&&o.enable(0),_.useFog&&o.enable(1),_.flatShading&&o.enable(2),_.logarithmicDepthBuffer&&o.enable(3),_.reverseDepthBuffer&&o.enable(4),_.skinning&&o.enable(5),_.morphTargets&&o.enable(6),_.morphNormals&&o.enable(7),_.morphColors&&o.enable(8),_.premultipliedAlpha&&o.enable(9),_.shadowMapEnabled&&o.enable(10),_.doubleSided&&o.enable(11),_.flipSided&&o.enable(12),_.useDepthPacking&&o.enable(13),_.dithering&&o.enable(14),_.transmission&&o.enable(15),_.sheen&&o.enable(16),_.opaque&&o.enable(17),_.pointsUvs&&o.enable(18),_.decodeVideoTexture&&o.enable(19),_.decodeVideoTextureEmissive&&o.enable(20),_.alphaToCoverage&&o.enable(21),E.push(o.mask)}function M(E){const _=T[E.type];let R;if(_){const H=At[_];R=Qo.clone(H.uniforms)}else R=E.uniforms;return R}function O(E,_){let R;for(let H=0,G=v.length;H<G;H++){const z=v[H];if(z.cacheKey===_){R=z,++R.usedTimes;break}}return R===void 0&&(R=new hu(t,_,E,r),v.push(R)),R}function P(E){if(--E.usedTimes===0){const _=v.indexOf(E);v[_]=v[v.length-1],v.pop(),E.destroy()}}function U(E){c.remove(E)}function V(){c.dispose()}return{getParameters:u,getProgramCacheKey:l,getUniforms:M,acquireProgram:O,releaseProgram:P,releaseShaderCache:U,programs:v,dispose:V}}function vu(){let t=new WeakMap;function e(s){return t.has(s)}function n(s){let o=t.get(s);return o===void 0&&(o={},t.set(s,o)),o}function i(s){t.delete(s)}function a(s,o,c){t.get(s)[o]=c}function r(){t=new WeakMap}return{has:e,get:n,remove:i,update:a,dispose:r}}function Eu(t,e){return t.groupOrder!==e.groupOrder?t.groupOrder-e.groupOrder:t.renderOrder!==e.renderOrder?t.renderOrder-e.renderOrder:t.material.id!==e.material.id?t.material.id-e.material.id:t.z!==e.z?t.z-e.z:t.id-e.id}function lr(t,e){return t.groupOrder!==e.groupOrder?t.groupOrder-e.groupOrder:t.renderOrder!==e.renderOrder?t.renderOrder-e.renderOrder:t.z!==e.z?e.z-t.z:t.id-e.id}function cr(){const t=[];let e=0;const n=[],i=[],a=[];function r(){e=0,n.length=0,i.length=0,a.length=0}function s(p,m,g,T,A,u){let l=t[e];return l===void 0?(l={id:p.id,object:p,geometry:m,material:g,groupOrder:T,renderOrder:p.renderOrder,z:A,group:u},t[e]=l):(l.id=p.id,l.object=p,l.geometry=m,l.material=g,l.groupOrder=T,l.renderOrder=p.renderOrder,l.z=A,l.group=u),e++,l}function o(p,m,g,T,A,u){const l=s(p,m,g,T,A,u);g.transmission>0?i.push(l):g.transparent===!0?a.push(l):n.push(l)}function c(p,m,g,T,A,u){const l=s(p,m,g,T,A,u);g.transmission>0?i.unshift(l):g.transparent===!0?a.unshift(l):n.unshift(l)}function f(p,m){n.length>1&&n.sort(p||Eu),i.length>1&&i.sort(m||lr),a.length>1&&a.sort(m||lr)}function v(){for(let p=e,m=t.length;p<m;p++){const g=t[p];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:n,transmissive:i,transparent:a,init:r,push:o,unshift:c,finish:v,sort:f}}function Su(){let t=new WeakMap;function e(i,a){const r=t.get(i);let s;return r===void 0?(s=new cr,t.set(i,[s])):a>=r.length?(s=new cr,r.push(s)):s=r[a],s}function n(){t=new WeakMap}return{get:e,dispose:n}}function Mu(){const t={};return{get:function(e){if(t[e.id]!==void 0)return t[e.id];let n;switch(e.type){case"DirectionalLight":n={direction:new De,color:new Ke};break;case"SpotLight":n={position:new De,direction:new De,color:new Ke,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new De,color:new Ke,distance:0,decay:0};break;case"HemisphereLight":n={direction:new De,skyColor:new Ke,groundColor:new Ke};break;case"RectAreaLight":n={color:new Ke,position:new De,halfWidth:new De,halfHeight:new De};break}return t[e.id]=n,n}}}function xu(){const t={};return{get:function(e){if(t[e.id]!==void 0)return t[e.id];let n;switch(e.type){case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new dt};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new dt};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new dt,shadowCameraNear:1,shadowCameraFar:1e3};break}return t[e.id]=n,n}}}let Tu=0;function Au(t,e){return(e.castShadow?2:0)-(t.castShadow?2:0)+(e.map?1:0)-(t.map?1:0)}function bu(t){const e=new Mu,n=xu(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let f=0;f<9;f++)i.probe.push(new De);const a=new De,r=new Jt,s=new Jt;function o(f){let v=0,p=0,m=0;for(let E=0;E<9;E++)i.probe[E].set(0,0,0);let g=0,T=0,A=0,u=0,l=0,w=0,x=0,M=0,O=0,P=0,U=0;f.sort(Au);for(let E=0,_=f.length;E<_;E++){const R=f[E],H=R.color,G=R.intensity,z=R.distance,j=R.shadow&&R.shadow.map?R.shadow.map.texture:null;if(R.isAmbientLight)v+=H.r*G,p+=H.g*G,m+=H.b*G;else if(R.isLightProbe){for(let k=0;k<9;k++)i.probe[k].addScaledVector(R.sh.coefficients[k],G);U++}else if(R.isDirectionalLight){const k=e.get(R);if(k.color.copy(R.color).multiplyScalar(R.intensity),R.castShadow){const Q=R.shadow,W=n.get(R);W.shadowIntensity=Q.intensity,W.shadowBias=Q.bias,W.shadowNormalBias=Q.normalBias,W.shadowRadius=Q.radius,W.shadowMapSize=Q.mapSize,i.directionalShadow[g]=W,i.directionalShadowMap[g]=j,i.directionalShadowMatrix[g]=R.shadow.matrix,w++}i.directional[g]=k,g++}else if(R.isSpotLight){const k=e.get(R);k.position.setFromMatrixPosition(R.matrixWorld),k.color.copy(H).multiplyScalar(G),k.distance=z,k.coneCos=Math.cos(R.angle),k.penumbraCos=Math.cos(R.angle*(1-R.penumbra)),k.decay=R.decay,i.spot[A]=k;const Q=R.shadow;if(R.map&&(i.spotLightMap[O]=R.map,O++,Q.updateMatrices(R),R.castShadow&&P++),i.spotLightMatrix[A]=Q.matrix,R.castShadow){const W=n.get(R);W.shadowIntensity=Q.intensity,W.shadowBias=Q.bias,W.shadowNormalBias=Q.normalBias,W.shadowRadius=Q.radius,W.shadowMapSize=Q.mapSize,i.spotShadow[A]=W,i.spotShadowMap[A]=j,M++}A++}else if(R.isRectAreaLight){const k=e.get(R);k.color.copy(H).multiplyScalar(G),k.halfWidth.set(R.width*.5,0,0),k.halfHeight.set(0,R.height*.5,0),i.rectArea[u]=k,u++}else if(R.isPointLight){const k=e.get(R);if(k.color.copy(R.color).multiplyScalar(R.intensity),k.distance=R.distance,k.decay=R.decay,R.castShadow){const Q=R.shadow,W=n.get(R);W.shadowIntensity=Q.intensity,W.shadowBias=Q.bias,W.shadowNormalBias=Q.normalBias,W.shadowRadius=Q.radius,W.shadowMapSize=Q.mapSize,W.shadowCameraNear=Q.camera.near,W.shadowCameraFar=Q.camera.far,i.pointShadow[T]=W,i.pointShadowMap[T]=j,i.pointShadowMatrix[T]=R.shadow.matrix,x++}i.point[T]=k,T++}else if(R.isHemisphereLight){const k=e.get(R);k.skyColor.copy(R.color).multiplyScalar(G),k.groundColor.copy(R.groundColor).multiplyScalar(G),i.hemi[l]=k,l++}}u>0&&(t.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=te.LTC_FLOAT_1,i.rectAreaLTC2=te.LTC_FLOAT_2):(i.rectAreaLTC1=te.LTC_HALF_1,i.rectAreaLTC2=te.LTC_HALF_2)),i.ambient[0]=v,i.ambient[1]=p,i.ambient[2]=m;const V=i.hash;(V.directionalLength!==g||V.pointLength!==T||V.spotLength!==A||V.rectAreaLength!==u||V.hemiLength!==l||V.numDirectionalShadows!==w||V.numPointShadows!==x||V.numSpotShadows!==M||V.numSpotMaps!==O||V.numLightProbes!==U)&&(i.directional.length=g,i.spot.length=A,i.rectArea.length=u,i.point.length=T,i.hemi.length=l,i.directionalShadow.length=w,i.directionalShadowMap.length=w,i.pointShadow.length=x,i.pointShadowMap.length=x,i.spotShadow.length=M,i.spotShadowMap.length=M,i.directionalShadowMatrix.length=w,i.pointShadowMatrix.length=x,i.spotLightMatrix.length=M+O-P,i.spotLightMap.length=O,i.numSpotLightShadowsWithMaps=P,i.numLightProbes=U,V.directionalLength=g,V.pointLength=T,V.spotLength=A,V.rectAreaLength=u,V.hemiLength=l,V.numDirectionalShadows=w,V.numPointShadows=x,V.numSpotShadows=M,V.numSpotMaps=O,V.numLightProbes=U,i.version=Tu++)}function c(f,v){let p=0,m=0,g=0,T=0,A=0;const u=v.matrixWorldInverse;for(let l=0,w=f.length;l<w;l++){const x=f[l];if(x.isDirectionalLight){const M=i.directional[p];M.direction.setFromMatrixPosition(x.matrixWorld),a.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(a),M.direction.transformDirection(u),p++}else if(x.isSpotLight){const M=i.spot[g];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(u),M.direction.setFromMatrixPosition(x.matrixWorld),a.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(a),M.direction.transformDirection(u),g++}else if(x.isRectAreaLight){const M=i.rectArea[T];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(u),s.identity(),r.copy(x.matrixWorld),r.premultiply(u),s.extractRotation(r),M.halfWidth.set(x.width*.5,0,0),M.halfHeight.set(0,x.height*.5,0),M.halfWidth.applyMatrix4(s),M.halfHeight.applyMatrix4(s),T++}else if(x.isPointLight){const M=i.point[m];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(u),m++}else if(x.isHemisphereLight){const M=i.hemi[A];M.direction.setFromMatrixPosition(x.matrixWorld),M.direction.transformDirection(u),A++}}}return{setup:o,setupView:c,state:i}}function fr(t){const e=new bu(t),n=[],i=[];function a(v){f.camera=v,n.length=0,i.length=0}function r(v){n.push(v)}function s(v){i.push(v)}function o(){e.setup(n)}function c(v){e.setupView(n,v)}const f={lightsArray:n,shadowsArray:i,camera:null,lights:e,transmissionRenderTarget:{}};return{init:a,state:f,setupLights:o,setupLightsView:c,pushLight:r,pushShadow:s}}function Ru(t){let e=new WeakMap;function n(a,r=0){const s=e.get(a);let o;return s===void 0?(o=new fr(t),e.set(a,[o])):r>=s.length?(o=new fr(t),s.push(o)):o=s[r],o}function i(){e=new WeakMap}return{get:n,dispose:i}}const Cu=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,wu=`uniform sampler2D shadow_pass;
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
}`;function yu(t,e,n){let i=new Er;const a=new dt,r=new dt,s=new pt,o=new Fo({depthPacking:Oo}),c=new Bo,f={},v=n.maxTextureSize,p={[en]:St,[St]:en,[ct]:ct},m=new kt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new dt},radius:{value:4}},vertexShader:Cu,fragmentShader:wu}),g=m.clone();g.defines.HORIZONTAL_PASS=1;const T=new zn;T.setAttribute("position",new Ln(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const A=new Xe(T,m),u=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Tr;let l=this.type;this.render=function(P,U,V){if(u.enabled===!1||u.autoUpdate===!1&&u.needsUpdate===!1||P.length===0)return;const E=t.getRenderTarget(),_=t.getActiveCubeFace(),R=t.getActiveMipmapLevel(),H=t.state;H.setBlending(Ht),H.buffers.color.setClear(1,1,1,1),H.buffers.depth.setTest(!0),H.setScissorTest(!1);const G=l!==yt&&this.type===yt,z=l===yt&&this.type!==yt;for(let j=0,k=P.length;j<k;j++){const Q=P[j],W=Q.shadow;if(W===void 0){console.warn("THREE.WebGLShadowMap:",Q,"has no shadow.");continue}if(W.autoUpdate===!1&&W.needsUpdate===!1)continue;a.copy(W.mapSize);const me=W.getFrameExtents();if(a.multiply(me),r.copy(W.mapSize),(a.x>v||a.y>v)&&(a.x>v&&(r.x=Math.floor(v/me.x),a.x=r.x*me.x,W.mapSize.x=r.x),a.y>v&&(r.y=Math.floor(v/me.y),a.y=r.y*me.y,W.mapSize.y=r.y)),W.map===null||G===!0||z===!0){const Pe=this.type!==yt?{minFilter:Et,magFilter:Et}:{};W.map!==null&&W.map.dispose(),W.map=new Qt(a.x,a.y,Pe),W.map.texture.name=Q.name+".shadowMap",W.camera.updateProjectionMatrix()}t.setRenderTarget(W.map),t.clear();const Me=W.getViewportCount();for(let Pe=0;Pe<Me;Pe++){const Ve=W.getViewport(Pe);s.set(r.x*Ve.x,r.y*Ve.y,r.x*Ve.z,r.y*Ve.w),H.viewport(s),W.updateMatrices(Q,Pe),i=W.getFrustum(),M(U,V,W.camera,Q,this.type)}W.isPointLightShadow!==!0&&this.type===yt&&w(W,V),W.needsUpdate=!1}l=this.type,u.needsUpdate=!1,t.setRenderTarget(E,_,R)};function w(P,U){const V=e.update(A);m.defines.VSM_SAMPLES!==P.blurSamples&&(m.defines.VSM_SAMPLES=P.blurSamples,g.defines.VSM_SAMPLES=P.blurSamples,m.needsUpdate=!0,g.needsUpdate=!0),P.mapPass===null&&(P.mapPass=new Qt(a.x,a.y)),m.uniforms.shadow_pass.value=P.map.texture,m.uniforms.resolution.value=P.mapSize,m.uniforms.radius.value=P.radius,t.setRenderTarget(P.mapPass),t.clear(),t.renderBufferDirect(U,null,V,m,A,null),g.uniforms.shadow_pass.value=P.mapPass.texture,g.uniforms.resolution.value=P.mapSize,g.uniforms.radius.value=P.radius,t.setRenderTarget(P.map),t.clear(),t.renderBufferDirect(U,null,V,g,A,null)}function x(P,U,V,E){let _=null;const R=V.isPointLight===!0?P.customDistanceMaterial:P.customDepthMaterial;if(R!==void 0)_=R;else if(_=V.isPointLight===!0?c:o,t.localClippingEnabled&&U.clipShadows===!0&&Array.isArray(U.clippingPlanes)&&U.clippingPlanes.length!==0||U.displacementMap&&U.displacementScale!==0||U.alphaMap&&U.alphaTest>0||U.map&&U.alphaTest>0){const H=_.uuid,G=U.uuid;let z=f[H];z===void 0&&(z={},f[H]=z);let j=z[G];j===void 0&&(j=_.clone(),z[G]=j,U.addEventListener("dispose",O)),_=j}if(_.visible=U.visible,_.wireframe=U.wireframe,E===yt?_.side=U.shadowSide!==null?U.shadowSide:U.side:_.side=U.shadowSide!==null?U.shadowSide:p[U.side],_.alphaMap=U.alphaMap,_.alphaTest=U.alphaTest,_.map=U.map,_.clipShadows=U.clipShadows,_.clippingPlanes=U.clippingPlanes,_.clipIntersection=U.clipIntersection,_.displacementMap=U.displacementMap,_.displacementScale=U.displacementScale,_.displacementBias=U.displacementBias,_.wireframeLinewidth=U.wireframeLinewidth,_.linewidth=U.linewidth,V.isPointLight===!0&&_.isMeshDistanceMaterial===!0){const H=t.properties.get(_);H.light=V}return _}function M(P,U,V,E,_){if(P.visible===!1)return;if(P.layers.test(U.layers)&&(P.isMesh||P.isLine||P.isPoints)&&(P.castShadow||P.receiveShadow&&_===yt)&&(!P.frustumCulled||i.intersectsObject(P))){P.modelViewMatrix.multiplyMatrices(V.matrixWorldInverse,P.matrixWorld);const G=e.update(P),z=P.material;if(Array.isArray(z)){const j=G.groups;for(let k=0,Q=j.length;k<Q;k++){const W=j[k],me=z[W.materialIndex];if(me&&me.visible){const Me=x(P,me,E,_);P.onBeforeShadow(t,P,U,V,G,Me,W),t.renderBufferDirect(V,null,G,Me,P,W),P.onAfterShadow(t,P,U,V,G,Me,W)}}}else if(z.visible){const j=x(P,z,E,_);P.onBeforeShadow(t,P,U,V,G,j,null),t.renderBufferDirect(V,null,G,j,P,null),P.onAfterShadow(t,P,U,V,G,j,null)}}const H=P.children;for(let G=0,z=H.length;G<z;G++)M(H[G],U,V,E,_)}function O(P){P.target.removeEventListener("dispose",O);for(const V in f){const E=f[V],_=P.target.uuid;_ in E&&(E[_].dispose(),delete E[_])}}}const Pu={[Pi]:yi,[wi]:bi,[Ci]:Ai,[On]:Ri,[yi]:Pi,[bi]:wi,[Ai]:Ci,[Ri]:On};function Lu(t,e){function n(){let C=!1;const ne=new pt;let B=null;const q=new pt(0,0,0,0);return{setMask:function(se){B!==se&&!C&&(t.colorMask(se,se,se,se),B=se)},setLocked:function(se){C=se},setClear:function(se,oe,Ce,Qe,lt){lt===!0&&(se*=Qe,oe*=Qe,Ce*=Qe),ne.set(se,oe,Ce,Qe),q.equals(ne)===!1&&(t.clearColor(se,oe,Ce,Qe),q.copy(ne))},reset:function(){C=!1,B=null,q.set(-1,0,0,0)}}}function i(){let C=!1,ne=!1,B=null,q=null,se=null;return{setReversed:function(oe){if(ne!==oe){const Ce=e.get("EXT_clip_control");ne?Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.ZERO_TO_ONE_EXT):Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.NEGATIVE_ONE_TO_ONE_EXT);const Qe=se;se=null,this.setClear(Qe)}ne=oe},getReversed:function(){return ne},setTest:function(oe){oe?ae(t.DEPTH_TEST):xe(t.DEPTH_TEST)},setMask:function(oe){B!==oe&&!C&&(t.depthMask(oe),B=oe)},setFunc:function(oe){if(ne&&(oe=Pu[oe]),q!==oe){switch(oe){case Pi:t.depthFunc(t.NEVER);break;case yi:t.depthFunc(t.ALWAYS);break;case wi:t.depthFunc(t.LESS);break;case On:t.depthFunc(t.LEQUAL);break;case Ci:t.depthFunc(t.EQUAL);break;case Ri:t.depthFunc(t.GEQUAL);break;case bi:t.depthFunc(t.GREATER);break;case Ai:t.depthFunc(t.NOTEQUAL);break;default:t.depthFunc(t.LEQUAL)}q=oe}},setLocked:function(oe){C=oe},setClear:function(oe){se!==oe&&(ne&&(oe=1-oe),t.clearDepth(oe),se=oe)},reset:function(){C=!1,B=null,q=null,se=null,ne=!1}}}function a(){let C=!1,ne=null,B=null,q=null,se=null,oe=null,Ce=null,Qe=null,lt=null;return{setTest:function(We){C||(We?ae(t.STENCIL_TEST):xe(t.STENCIL_TEST))},setMask:function(We){ne!==We&&!C&&(t.stencilMask(We),ne=We)},setFunc:function(We,Mt,wt){(B!==We||q!==Mt||se!==wt)&&(t.stencilFunc(We,Mt,wt),B=We,q=Mt,se=wt)},setOp:function(We,Mt,wt){(oe!==We||Ce!==Mt||Qe!==wt)&&(t.stencilOp(We,Mt,wt),oe=We,Ce=Mt,Qe=wt)},setLocked:function(We){C=We},setClear:function(We){lt!==We&&(t.clearStencil(We),lt=We)},reset:function(){C=!1,ne=null,B=null,q=null,se=null,oe=null,Ce=null,Qe=null,lt=null}}}const r=new n,s=new i,o=new a,c=new WeakMap,f=new WeakMap;let v={},p={},m=new WeakMap,g=[],T=null,A=!1,u=null,l=null,w=null,x=null,M=null,O=null,P=null,U=new Ke(0,0,0),V=0,E=!1,_=null,R=null,H=null,G=null,z=null;const j=t.getParameter(t.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let k=!1,Q=0;const W=t.getParameter(t.VERSION);W.indexOf("WebGL")!==-1?(Q=parseFloat(/^WebGL (\d)/.exec(W)[1]),k=Q>=1):W.indexOf("OpenGL ES")!==-1&&(Q=parseFloat(/^OpenGL ES (\d)/.exec(W)[1]),k=Q>=2);let me=null,Me={};const Pe=t.getParameter(t.SCISSOR_BOX),Ve=t.getParameter(t.VIEWPORT),Je=new pt().fromArray(Pe),Y=new pt().fromArray(Ve);function ee(C,ne,B,q){const se=new Uint8Array(4),oe=t.createTexture();t.bindTexture(C,oe),t.texParameteri(C,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(C,t.TEXTURE_MAG_FILTER,t.NEAREST);for(let Ce=0;Ce<B;Ce++)C===t.TEXTURE_3D||C===t.TEXTURE_2D_ARRAY?t.texImage3D(ne,0,t.RGBA,1,1,q,0,t.RGBA,t.UNSIGNED_BYTE,se):t.texImage2D(ne+Ce,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,se);return oe}const he={};he[t.TEXTURE_2D]=ee(t.TEXTURE_2D,t.TEXTURE_2D,1),he[t.TEXTURE_CUBE_MAP]=ee(t.TEXTURE_CUBE_MAP,t.TEXTURE_CUBE_MAP_POSITIVE_X,6),he[t.TEXTURE_2D_ARRAY]=ee(t.TEXTURE_2D_ARRAY,t.TEXTURE_2D_ARRAY,1,1),he[t.TEXTURE_3D]=ee(t.TEXTURE_3D,t.TEXTURE_3D,1,1),r.setClear(0,0,0,1),s.setClear(1),o.setClear(0),ae(t.DEPTH_TEST),s.setFunc(On),Ie(!1),Ue(Aa),ae(t.CULL_FACE),b(Ht);function ae(C){v[C]!==!0&&(t.enable(C),v[C]=!0)}function xe(C){v[C]!==!1&&(t.disable(C),v[C]=!1)}function Re(C,ne){return p[C]!==ne?(t.bindFramebuffer(C,ne),p[C]=ne,C===t.DRAW_FRAMEBUFFER&&(p[t.FRAMEBUFFER]=ne),C===t.FRAMEBUFFER&&(p[t.DRAW_FRAMEBUFFER]=ne),!0):!1}function Le(C,ne){let B=g,q=!1;if(C){B=m.get(ne),B===void 0&&(B=[],m.set(ne,B));const se=C.textures;if(B.length!==se.length||B[0]!==t.COLOR_ATTACHMENT0){for(let oe=0,Ce=se.length;oe<Ce;oe++)B[oe]=t.COLOR_ATTACHMENT0+oe;B.length=se.length,q=!0}}else B[0]!==t.BACK&&(B[0]=t.BACK,q=!0);q&&t.drawBuffers(B)}function je(C){return T!==C?(t.useProgram(C),T=C,!0):!1}const Fe={[rn]:t.FUNC_ADD,[fo]:t.FUNC_SUBTRACT,[co]:t.FUNC_REVERSE_SUBTRACT};Fe[Ms]=t.MIN,Fe[xs]=t.MAX;const tt={[Ro]:t.ZERO,[bo]:t.ONE,[Ao]:t.SRC_COLOR,[To]:t.SRC_ALPHA,[xo]:t.SRC_ALPHA_SATURATE,[Mo]:t.DST_COLOR,[So]:t.DST_ALPHA,[Eo]:t.ONE_MINUS_SRC_COLOR,[vo]:t.ONE_MINUS_SRC_ALPHA,[go]:t.ONE_MINUS_DST_COLOR,[_o]:t.ONE_MINUS_DST_ALPHA,[mo]:t.CONSTANT_COLOR,[po]:t.ONE_MINUS_CONSTANT_COLOR,[ho]:t.CONSTANT_ALPHA,[uo]:t.ONE_MINUS_CONSTANT_ALPHA};function b(C,ne,B,q,se,oe,Ce,Qe,lt,We){if(C===Ht){A===!0&&(xe(t.BLEND),A=!1);return}if(A===!1&&(ae(t.BLEND),A=!0),C!==jo){if(C!==u||We!==E){if((l!==rn||M!==rn)&&(t.blendEquation(t.FUNC_ADD),l=rn,M=rn),We)switch(C){case Dn:t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA);break;case Li:t.blendFunc(t.ONE,t.ONE);break;case Ra:t.blendFuncSeparate(t.ZERO,t.ONE_MINUS_SRC_COLOR,t.ZERO,t.ONE);break;case ba:t.blendFuncSeparate(t.ZERO,t.SRC_COLOR,t.ZERO,t.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",C);break}else switch(C){case Dn:t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA);break;case Li:t.blendFunc(t.SRC_ALPHA,t.ONE);break;case Ra:t.blendFuncSeparate(t.ZERO,t.ONE_MINUS_SRC_COLOR,t.ZERO,t.ONE);break;case ba:t.blendFunc(t.ZERO,t.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",C);break}w=null,x=null,O=null,P=null,U.set(0,0,0),V=0,u=C,E=We}return}se=se||ne,oe=oe||B,Ce=Ce||q,(ne!==l||se!==M)&&(t.blendEquationSeparate(Fe[ne],Fe[se]),l=ne,M=se),(B!==w||q!==x||oe!==O||Ce!==P)&&(t.blendFuncSeparate(tt[B],tt[q],tt[oe],tt[Ce]),w=B,x=q,O=oe,P=Ce),(Qe.equals(U)===!1||lt!==V)&&(t.blendColor(Qe.r,Qe.g,Qe.b,lt),U.copy(Qe),V=lt),u=C,E=!1}function _t(C,ne){C.side===ct?xe(t.CULL_FACE):ae(t.CULL_FACE);let B=C.side===St;ne&&(B=!B),Ie(B),C.blending===Dn&&C.transparent===!1?b(Ht):b(C.blending,C.blendEquation,C.blendSrc,C.blendDst,C.blendEquationAlpha,C.blendSrcAlpha,C.blendDstAlpha,C.blendColor,C.blendAlpha,C.premultipliedAlpha),s.setFunc(C.depthFunc),s.setTest(C.depthTest),s.setMask(C.depthWrite),r.setMask(C.colorWrite);const q=C.stencilWrite;o.setTest(q),q&&(o.setMask(C.stencilWriteMask),o.setFunc(C.stencilFunc,C.stencilRef,C.stencilFuncMask),o.setOp(C.stencilFail,C.stencilZFail,C.stencilZPass)),qe(C.polygonOffset,C.polygonOffsetFactor,C.polygonOffsetUnits),C.alphaToCoverage===!0?ae(t.SAMPLE_ALPHA_TO_COVERAGE):xe(t.SAMPLE_ALPHA_TO_COVERAGE)}function Ie(C){_!==C&&(C?t.frontFace(t.CW):t.frontFace(t.CCW),_=C)}function Ue(C){C!==$o?(ae(t.CULL_FACE),C!==R&&(C===Aa?t.cullFace(t.BACK):C===Zo?t.cullFace(t.FRONT):t.cullFace(t.FRONT_AND_BACK))):xe(t.CULL_FACE),R=C}function _e(C){C!==H&&(k&&t.lineWidth(C),H=C)}function qe(C,ne,B){C?(ae(t.POLYGON_OFFSET_FILL),(G!==ne||z!==B)&&(t.polygonOffset(ne,B),G=ne,z=B)):xe(t.POLYGON_OFFSET_FILL)}function ge(C){C?ae(t.SCISSOR_TEST):xe(t.SCISSOR_TEST)}function S(C){C===void 0&&(C=t.TEXTURE0+j-1),me!==C&&(t.activeTexture(C),me=C)}function d(C,ne,B){B===void 0&&(me===null?B=t.TEXTURE0+j-1:B=me);let q=Me[B];q===void 0&&(q={type:void 0,texture:void 0},Me[B]=q),(q.type!==C||q.texture!==ne)&&(me!==B&&(t.activeTexture(B),me=B),t.bindTexture(C,ne||he[C]),q.type=C,q.texture=ne)}function I(){const C=Me[me];C!==void 0&&C.type!==void 0&&(t.bindTexture(C.type,null),C.type=void 0,C.texture=void 0)}function K(){try{t.compressedTexImage2D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function $(){try{t.compressedTexImage3D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function X(){try{t.texSubImage2D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function pe(){try{t.texSubImage3D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function re(){try{t.compressedTexSubImage2D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function ce(){try{t.compressedTexSubImage3D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Oe(){try{t.texStorage2D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function J(){try{t.texStorage3D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function fe(){try{t.texImage2D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Se(){try{t.texImage3D.apply(t,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Te(C){Je.equals(C)===!1&&(t.scissor(C.x,C.y,C.z,C.w),Je.copy(C))}function de(C){Y.equals(C)===!1&&(t.viewport(C.x,C.y,C.z,C.w),Y.copy(C))}function Ne(C,ne){let B=f.get(ne);B===void 0&&(B=new WeakMap,f.set(ne,B));let q=B.get(C);q===void 0&&(q=t.getUniformBlockIndex(ne,C.name),B.set(C,q))}function we(C,ne){const q=f.get(ne).get(C);c.get(ne)!==q&&(t.uniformBlockBinding(ne,q,C.__bindingPointIndex),c.set(ne,q))}function Ye(){t.disable(t.BLEND),t.disable(t.CULL_FACE),t.disable(t.DEPTH_TEST),t.disable(t.POLYGON_OFFSET_FILL),t.disable(t.SCISSOR_TEST),t.disable(t.STENCIL_TEST),t.disable(t.SAMPLE_ALPHA_TO_COVERAGE),t.blendEquation(t.FUNC_ADD),t.blendFunc(t.ONE,t.ZERO),t.blendFuncSeparate(t.ONE,t.ZERO,t.ONE,t.ZERO),t.blendColor(0,0,0,0),t.colorMask(!0,!0,!0,!0),t.clearColor(0,0,0,0),t.depthMask(!0),t.depthFunc(t.LESS),s.setReversed(!1),t.clearDepth(1),t.stencilMask(4294967295),t.stencilFunc(t.ALWAYS,0,4294967295),t.stencilOp(t.KEEP,t.KEEP,t.KEEP),t.clearStencil(0),t.cullFace(t.BACK),t.frontFace(t.CCW),t.polygonOffset(0,0),t.activeTexture(t.TEXTURE0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,null),t.bindFramebuffer(t.READ_FRAMEBUFFER,null),t.useProgram(null),t.lineWidth(1),t.scissor(0,0,t.canvas.width,t.canvas.height),t.viewport(0,0,t.canvas.width,t.canvas.height),v={},me=null,Me={},p={},m=new WeakMap,g=[],T=null,A=!1,u=null,l=null,w=null,x=null,M=null,O=null,P=null,U=new Ke(0,0,0),V=0,E=!1,_=null,R=null,H=null,G=null,z=null,Je.set(0,0,t.canvas.width,t.canvas.height),Y.set(0,0,t.canvas.width,t.canvas.height),r.reset(),s.reset(),o.reset()}return{buffers:{color:r,depth:s,stencil:o},enable:ae,disable:xe,bindFramebuffer:Re,drawBuffers:Le,useProgram:je,setBlending:b,setMaterial:_t,setFlipSided:Ie,setCullFace:Ue,setLineWidth:_e,setPolygonOffset:qe,setScissorTest:ge,activeTexture:S,bindTexture:d,unbindTexture:I,compressedTexImage2D:K,compressedTexImage3D:$,texImage2D:fe,texImage3D:Se,updateUBOMapping:Ne,uniformBlockBinding:we,texStorage2D:Oe,texStorage3D:J,texSubImage2D:X,texSubImage3D:pe,compressedTexSubImage2D:re,compressedTexSubImage3D:ce,scissor:Te,viewport:de,reset:Ye}}function Du(t,e,n,i,a,r,s){const o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),f=new dt,v=new WeakMap;let p;const m=new WeakMap;let g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function T(S,d){return g?new OffscreenCanvas(S,d):gs("canvas")}function A(S,d,I){let K=1;const $=ge(S);if(($.width>I||$.height>I)&&(K=I/Math.max($.width,$.height)),K<1)if(typeof HTMLImageElement<"u"&&S instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&S instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&S instanceof ImageBitmap||typeof VideoFrame<"u"&&S instanceof VideoFrame){const X=Math.floor(K*$.width),pe=Math.floor(K*$.height);p===void 0&&(p=T(X,pe));const re=d?T(X,pe):p;return re.width=X,re.height=pe,re.getContext("2d").drawImage(S,0,0,X,pe),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+$.width+"x"+$.height+") to ("+X+"x"+pe+")."),re}else return"data"in S&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+$.width+"x"+$.height+")."),S;return S}function u(S){return S.generateMipmaps}function l(S){t.generateMipmap(S)}function w(S){return S.isWebGLCubeRenderTarget?t.TEXTURE_CUBE_MAP:S.isWebGL3DRenderTarget?t.TEXTURE_3D:S.isWebGLArrayRenderTarget||S.isCompressedArrayTexture?t.TEXTURE_2D_ARRAY:t.TEXTURE_2D}function x(S,d,I,K,$=!1){if(S!==null){if(t[S]!==void 0)return t[S];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+S+"'")}let X=d;if(d===t.RED&&(I===t.FLOAT&&(X=t.R32F),I===t.HALF_FLOAT&&(X=t.R16F),I===t.UNSIGNED_BYTE&&(X=t.R8)),d===t.RED_INTEGER&&(I===t.UNSIGNED_BYTE&&(X=t.R8UI),I===t.UNSIGNED_SHORT&&(X=t.R16UI),I===t.UNSIGNED_INT&&(X=t.R32UI),I===t.BYTE&&(X=t.R8I),I===t.SHORT&&(X=t.R16I),I===t.INT&&(X=t.R32I)),d===t.RG&&(I===t.FLOAT&&(X=t.RG32F),I===t.HALF_FLOAT&&(X=t.RG16F),I===t.UNSIGNED_BYTE&&(X=t.RG8)),d===t.RG_INTEGER&&(I===t.UNSIGNED_BYTE&&(X=t.RG8UI),I===t.UNSIGNED_SHORT&&(X=t.RG16UI),I===t.UNSIGNED_INT&&(X=t.RG32UI),I===t.BYTE&&(X=t.RG8I),I===t.SHORT&&(X=t.RG16I),I===t.INT&&(X=t.RG32I)),d===t.RGB_INTEGER&&(I===t.UNSIGNED_BYTE&&(X=t.RGB8UI),I===t.UNSIGNED_SHORT&&(X=t.RGB16UI),I===t.UNSIGNED_INT&&(X=t.RGB32UI),I===t.BYTE&&(X=t.RGB8I),I===t.SHORT&&(X=t.RGB16I),I===t.INT&&(X=t.RGB32I)),d===t.RGBA_INTEGER&&(I===t.UNSIGNED_BYTE&&(X=t.RGBA8UI),I===t.UNSIGNED_SHORT&&(X=t.RGBA16UI),I===t.UNSIGNED_INT&&(X=t.RGBA32UI),I===t.BYTE&&(X=t.RGBA8I),I===t.SHORT&&(X=t.RGBA16I),I===t.INT&&(X=t.RGBA32I)),d===t.RGB&&I===t.UNSIGNED_INT_5_9_9_9_REV&&(X=t.RGB9_E5),d===t.RGBA){const pe=$?Nr:it.getTransfer(K);I===t.FLOAT&&(X=t.RGBA32F),I===t.HALF_FLOAT&&(X=t.RGBA16F),I===t.UNSIGNED_BYTE&&(X=pe===$e?t.SRGB8_ALPHA8:t.RGBA8),I===t.UNSIGNED_SHORT_4_4_4_4&&(X=t.RGBA4),I===t.UNSIGNED_SHORT_5_5_5_1&&(X=t.RGB5_A1)}return(X===t.R16F||X===t.R32F||X===t.RG16F||X===t.RG32F||X===t.RGBA16F||X===t.RGBA32F)&&e.get("EXT_color_buffer_float"),X}function M(S,d){let I;return S?d===null||d===_n||d===mn?I=t.DEPTH24_STENCIL8:d===Gt?I=t.DEPTH32F_STENCIL8:d===Bn&&(I=t.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):d===null||d===_n||d===mn?I=t.DEPTH_COMPONENT24:d===Gt?I=t.DEPTH_COMPONENT32F:d===Bn&&(I=t.DEPTH_COMPONENT16),I}function O(S,d){return u(S)===!0||S.isFramebufferTexture&&S.minFilter!==Et&&S.minFilter!==bt?Math.log2(Math.max(d.width,d.height))+1:S.mipmaps!==void 0&&S.mipmaps.length>0?S.mipmaps.length:S.isCompressedTexture&&Array.isArray(S.image)?d.mipmaps.length:1}function P(S){const d=S.target;d.removeEventListener("dispose",P),V(d),d.isVideoTexture&&v.delete(d)}function U(S){const d=S.target;d.removeEventListener("dispose",U),_(d)}function V(S){const d=i.get(S);if(d.__webglInit===void 0)return;const I=S.source,K=m.get(I);if(K){const $=K[d.__cacheKey];$.usedTimes--,$.usedTimes===0&&E(S),Object.keys(K).length===0&&m.delete(I)}i.remove(S)}function E(S){const d=i.get(S);t.deleteTexture(d.__webglTexture);const I=S.source,K=m.get(I);delete K[d.__cacheKey],s.memory.textures--}function _(S){const d=i.get(S);if(S.depthTexture&&(S.depthTexture.dispose(),i.remove(S.depthTexture)),S.isWebGLCubeRenderTarget)for(let K=0;K<6;K++){if(Array.isArray(d.__webglFramebuffer[K]))for(let $=0;$<d.__webglFramebuffer[K].length;$++)t.deleteFramebuffer(d.__webglFramebuffer[K][$]);else t.deleteFramebuffer(d.__webglFramebuffer[K]);d.__webglDepthbuffer&&t.deleteRenderbuffer(d.__webglDepthbuffer[K])}else{if(Array.isArray(d.__webglFramebuffer))for(let K=0;K<d.__webglFramebuffer.length;K++)t.deleteFramebuffer(d.__webglFramebuffer[K]);else t.deleteFramebuffer(d.__webglFramebuffer);if(d.__webglDepthbuffer&&t.deleteRenderbuffer(d.__webglDepthbuffer),d.__webglMultisampledFramebuffer&&t.deleteFramebuffer(d.__webglMultisampledFramebuffer),d.__webglColorRenderbuffer)for(let K=0;K<d.__webglColorRenderbuffer.length;K++)d.__webglColorRenderbuffer[K]&&t.deleteRenderbuffer(d.__webglColorRenderbuffer[K]);d.__webglDepthRenderbuffer&&t.deleteRenderbuffer(d.__webglDepthRenderbuffer)}const I=S.textures;for(let K=0,$=I.length;K<$;K++){const X=i.get(I[K]);X.__webglTexture&&(t.deleteTexture(X.__webglTexture),s.memory.textures--),i.remove(I[K])}i.remove(S)}let R=0;function H(){R=0}function G(){const S=R;return S>=a.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+S+" texture units while this GPU supports only "+a.maxTextures),R+=1,S}function z(S){const d=[];return d.push(S.wrapS),d.push(S.wrapT),d.push(S.wrapR||0),d.push(S.magFilter),d.push(S.minFilter),d.push(S.anisotropy),d.push(S.internalFormat),d.push(S.format),d.push(S.type),d.push(S.generateMipmaps),d.push(S.premultiplyAlpha),d.push(S.flipY),d.push(S.unpackAlignment),d.push(S.colorSpace),d.join()}function j(S,d){const I=i.get(S);if(S.isVideoTexture&&_e(S),S.isRenderTargetTexture===!1&&S.version>0&&I.__version!==S.version){const K=S.image;if(K===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(K.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Y(I,S,d);return}}n.bindTexture(t.TEXTURE_2D,I.__webglTexture,t.TEXTURE0+d)}function k(S,d){const I=i.get(S);if(S.version>0&&I.__version!==S.version){Y(I,S,d);return}n.bindTexture(t.TEXTURE_2D_ARRAY,I.__webglTexture,t.TEXTURE0+d)}function Q(S,d){const I=i.get(S);if(S.version>0&&I.__version!==S.version){Y(I,S,d);return}n.bindTexture(t.TEXTURE_3D,I.__webglTexture,t.TEXTURE0+d)}function W(S,d){const I=i.get(S);if(S.version>0&&I.__version!==S.version){ee(I,S,d);return}n.bindTexture(t.TEXTURE_CUBE_MAP,I.__webglTexture,t.TEXTURE0+d)}const me={[gn]:t.REPEAT,[Co]:t.CLAMP_TO_EDGE,[Ti]:t.MIRRORED_REPEAT},Me={[Et]:t.NEAREST,[wo]:t.NEAREST_MIPMAP_NEAREST,[Mn]:t.NEAREST_MIPMAP_LINEAR,[bt]:t.LINEAR,[Zn]:t.LINEAR_MIPMAP_NEAREST,[Kt]:t.LINEAR_MIPMAP_LINEAR},Pe={[No]:t.NEVER,[Uo]:t.ALWAYS,[Io]:t.LESS,[Mr]:t.LEQUAL,[Do]:t.EQUAL,[Lo]:t.GEQUAL,[Po]:t.GREATER,[yo]:t.NOTEQUAL};function Ve(S,d){if(d.type===Gt&&e.has("OES_texture_float_linear")===!1&&(d.magFilter===bt||d.magFilter===Zn||d.magFilter===Mn||d.magFilter===Kt||d.minFilter===bt||d.minFilter===Zn||d.minFilter===Mn||d.minFilter===Kt)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),t.texParameteri(S,t.TEXTURE_WRAP_S,me[d.wrapS]),t.texParameteri(S,t.TEXTURE_WRAP_T,me[d.wrapT]),(S===t.TEXTURE_3D||S===t.TEXTURE_2D_ARRAY)&&t.texParameteri(S,t.TEXTURE_WRAP_R,me[d.wrapR]),t.texParameteri(S,t.TEXTURE_MAG_FILTER,Me[d.magFilter]),t.texParameteri(S,t.TEXTURE_MIN_FILTER,Me[d.minFilter]),d.compareFunction&&(t.texParameteri(S,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(S,t.TEXTURE_COMPARE_FUNC,Pe[d.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(d.magFilter===Et||d.minFilter!==Mn&&d.minFilter!==Kt||d.type===Gt&&e.has("OES_texture_float_linear")===!1)return;if(d.anisotropy>1||i.get(d).__currentAnisotropy){const I=e.get("EXT_texture_filter_anisotropic");t.texParameterf(S,I.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(d.anisotropy,a.getMaxAnisotropy())),i.get(d).__currentAnisotropy=d.anisotropy}}}function Je(S,d){let I=!1;S.__webglInit===void 0&&(S.__webglInit=!0,d.addEventListener("dispose",P));const K=d.source;let $=m.get(K);$===void 0&&($={},m.set(K,$));const X=z(d);if(X!==S.__cacheKey){$[X]===void 0&&($[X]={texture:t.createTexture(),usedTimes:0},s.memory.textures++,I=!0),$[X].usedTimes++;const pe=$[S.__cacheKey];pe!==void 0&&($[S.__cacheKey].usedTimes--,pe.usedTimes===0&&E(d)),S.__cacheKey=X,S.__webglTexture=$[X].texture}return I}function Y(S,d,I){let K=t.TEXTURE_2D;(d.isDataArrayTexture||d.isCompressedArrayTexture)&&(K=t.TEXTURE_2D_ARRAY),d.isData3DTexture&&(K=t.TEXTURE_3D);const $=Je(S,d),X=d.source;n.bindTexture(K,S.__webglTexture,t.TEXTURE0+I);const pe=i.get(X);if(X.version!==pe.__version||$===!0){n.activeTexture(t.TEXTURE0+I);const re=it.getPrimaries(it.workingColorSpace),ce=d.colorSpace===Yt?null:it.getPrimaries(d.colorSpace),Oe=d.colorSpace===Yt||re===ce?t.NONE:t.BROWSER_DEFAULT_WEBGL;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,d.flipY),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,d.premultiplyAlpha),t.pixelStorei(t.UNPACK_ALIGNMENT,d.unpackAlignment),t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,Oe);let J=A(d.image,!1,a.maxTextureSize);J=qe(d,J);const fe=r.convert(d.format,d.colorSpace),Se=r.convert(d.type);let Te=x(d.internalFormat,fe,Se,d.colorSpace,d.isVideoTexture);Ve(K,d);let de;const Ne=d.mipmaps,we=d.isVideoTexture!==!0,Ye=pe.__version===void 0||$===!0,C=X.dataReady,ne=O(d,J);if(d.isDepthTexture)Te=M(d.format===Fn,d.type),Ye&&(we?n.texStorage2D(t.TEXTURE_2D,1,Te,J.width,J.height):n.texImage2D(t.TEXTURE_2D,0,Te,J.width,J.height,0,fe,Se,null));else if(d.isDataTexture)if(Ne.length>0){we&&Ye&&n.texStorage2D(t.TEXTURE_2D,ne,Te,Ne[0].width,Ne[0].height);for(let B=0,q=Ne.length;B<q;B++)de=Ne[B],we?C&&n.texSubImage2D(t.TEXTURE_2D,B,0,0,de.width,de.height,fe,Se,de.data):n.texImage2D(t.TEXTURE_2D,B,Te,de.width,de.height,0,fe,Se,de.data);d.generateMipmaps=!1}else we?(Ye&&n.texStorage2D(t.TEXTURE_2D,ne,Te,J.width,J.height),C&&n.texSubImage2D(t.TEXTURE_2D,0,0,0,J.width,J.height,fe,Se,J.data)):n.texImage2D(t.TEXTURE_2D,0,Te,J.width,J.height,0,fe,Se,J.data);else if(d.isCompressedTexture)if(d.isCompressedArrayTexture){we&&Ye&&n.texStorage3D(t.TEXTURE_2D_ARRAY,ne,Te,Ne[0].width,Ne[0].height,J.depth);for(let B=0,q=Ne.length;B<q;B++)if(de=Ne[B],d.format!==Pt)if(fe!==null)if(we){if(C)if(d.layerUpdates.size>0){const se=wa(de.width,de.height,d.format,d.type);for(const oe of d.layerUpdates){const Ce=de.data.subarray(oe*se/de.data.BYTES_PER_ELEMENT,(oe+1)*se/de.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(t.TEXTURE_2D_ARRAY,B,0,0,oe,de.width,de.height,1,fe,Ce)}d.clearLayerUpdates()}else n.compressedTexSubImage3D(t.TEXTURE_2D_ARRAY,B,0,0,0,de.width,de.height,J.depth,fe,de.data)}else n.compressedTexImage3D(t.TEXTURE_2D_ARRAY,B,Te,de.width,de.height,J.depth,0,de.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else we?C&&n.texSubImage3D(t.TEXTURE_2D_ARRAY,B,0,0,0,de.width,de.height,J.depth,fe,Se,de.data):n.texImage3D(t.TEXTURE_2D_ARRAY,B,Te,de.width,de.height,J.depth,0,fe,Se,de.data)}else{we&&Ye&&n.texStorage2D(t.TEXTURE_2D,ne,Te,Ne[0].width,Ne[0].height);for(let B=0,q=Ne.length;B<q;B++)de=Ne[B],d.format!==Pt?fe!==null?we?C&&n.compressedTexSubImage2D(t.TEXTURE_2D,B,0,0,de.width,de.height,fe,de.data):n.compressedTexImage2D(t.TEXTURE_2D,B,Te,de.width,de.height,0,de.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):we?C&&n.texSubImage2D(t.TEXTURE_2D,B,0,0,de.width,de.height,fe,Se,de.data):n.texImage2D(t.TEXTURE_2D,B,Te,de.width,de.height,0,fe,Se,de.data)}else if(d.isDataArrayTexture)if(we){if(Ye&&n.texStorage3D(t.TEXTURE_2D_ARRAY,ne,Te,J.width,J.height,J.depth),C)if(d.layerUpdates.size>0){const B=wa(J.width,J.height,d.format,d.type);for(const q of d.layerUpdates){const se=J.data.subarray(q*B/J.data.BYTES_PER_ELEMENT,(q+1)*B/J.data.BYTES_PER_ELEMENT);n.texSubImage3D(t.TEXTURE_2D_ARRAY,0,0,0,q,J.width,J.height,1,fe,Se,se)}d.clearLayerUpdates()}else n.texSubImage3D(t.TEXTURE_2D_ARRAY,0,0,0,0,J.width,J.height,J.depth,fe,Se,J.data)}else n.texImage3D(t.TEXTURE_2D_ARRAY,0,Te,J.width,J.height,J.depth,0,fe,Se,J.data);else if(d.isData3DTexture)we?(Ye&&n.texStorage3D(t.TEXTURE_3D,ne,Te,J.width,J.height,J.depth),C&&n.texSubImage3D(t.TEXTURE_3D,0,0,0,0,J.width,J.height,J.depth,fe,Se,J.data)):n.texImage3D(t.TEXTURE_3D,0,Te,J.width,J.height,J.depth,0,fe,Se,J.data);else if(d.isFramebufferTexture){if(Ye)if(we)n.texStorage2D(t.TEXTURE_2D,ne,Te,J.width,J.height);else{let B=J.width,q=J.height;for(let se=0;se<ne;se++)n.texImage2D(t.TEXTURE_2D,se,Te,B,q,0,fe,Se,null),B>>=1,q>>=1}}else if(Ne.length>0){if(we&&Ye){const B=ge(Ne[0]);n.texStorage2D(t.TEXTURE_2D,ne,Te,B.width,B.height)}for(let B=0,q=Ne.length;B<q;B++)de=Ne[B],we?C&&n.texSubImage2D(t.TEXTURE_2D,B,0,0,fe,Se,de):n.texImage2D(t.TEXTURE_2D,B,Te,fe,Se,de);d.generateMipmaps=!1}else if(we){if(Ye){const B=ge(J);n.texStorage2D(t.TEXTURE_2D,ne,Te,B.width,B.height)}C&&n.texSubImage2D(t.TEXTURE_2D,0,0,0,fe,Se,J)}else n.texImage2D(t.TEXTURE_2D,0,Te,fe,Se,J);u(d)&&l(K),pe.__version=X.version,d.onUpdate&&d.onUpdate(d)}S.__version=d.version}function ee(S,d,I){if(d.image.length!==6)return;const K=Je(S,d),$=d.source;n.bindTexture(t.TEXTURE_CUBE_MAP,S.__webglTexture,t.TEXTURE0+I);const X=i.get($);if($.version!==X.__version||K===!0){n.activeTexture(t.TEXTURE0+I);const pe=it.getPrimaries(it.workingColorSpace),re=d.colorSpace===Yt?null:it.getPrimaries(d.colorSpace),ce=d.colorSpace===Yt||pe===re?t.NONE:t.BROWSER_DEFAULT_WEBGL;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,d.flipY),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,d.premultiplyAlpha),t.pixelStorei(t.UNPACK_ALIGNMENT,d.unpackAlignment),t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,ce);const Oe=d.isCompressedTexture||d.image[0].isCompressedTexture,J=d.image[0]&&d.image[0].isDataTexture,fe=[];for(let q=0;q<6;q++)!Oe&&!J?fe[q]=A(d.image[q],!0,a.maxCubemapSize):fe[q]=J?d.image[q].image:d.image[q],fe[q]=qe(d,fe[q]);const Se=fe[0],Te=r.convert(d.format,d.colorSpace),de=r.convert(d.type),Ne=x(d.internalFormat,Te,de,d.colorSpace),we=d.isVideoTexture!==!0,Ye=X.__version===void 0||K===!0,C=$.dataReady;let ne=O(d,Se);Ve(t.TEXTURE_CUBE_MAP,d);let B;if(Oe){we&&Ye&&n.texStorage2D(t.TEXTURE_CUBE_MAP,ne,Ne,Se.width,Se.height);for(let q=0;q<6;q++){B=fe[q].mipmaps;for(let se=0;se<B.length;se++){const oe=B[se];d.format!==Pt?Te!==null?we?C&&n.compressedTexSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,0,0,oe.width,oe.height,Te,oe.data):n.compressedTexImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,Ne,oe.width,oe.height,0,oe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):we?C&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,0,0,oe.width,oe.height,Te,de,oe.data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,Ne,oe.width,oe.height,0,Te,de,oe.data)}}}else{if(B=d.mipmaps,we&&Ye){B.length>0&&ne++;const q=ge(fe[0]);n.texStorage2D(t.TEXTURE_CUBE_MAP,ne,Ne,q.width,q.height)}for(let q=0;q<6;q++)if(J){we?C&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,0,0,fe[q].width,fe[q].height,Te,de,fe[q].data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,Ne,fe[q].width,fe[q].height,0,Te,de,fe[q].data);for(let se=0;se<B.length;se++){const Ce=B[se].image[q].image;we?C&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,0,0,Ce.width,Ce.height,Te,de,Ce.data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,Ne,Ce.width,Ce.height,0,Te,de,Ce.data)}}else{we?C&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,0,0,Te,de,fe[q]):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,Ne,Te,de,fe[q]);for(let se=0;se<B.length;se++){const oe=B[se];we?C&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,0,0,Te,de,oe.image[q]):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,Ne,Te,de,oe.image[q])}}}u(d)&&l(t.TEXTURE_CUBE_MAP),X.__version=$.version,d.onUpdate&&d.onUpdate(d)}S.__version=d.version}function he(S,d,I,K,$,X){const pe=r.convert(I.format,I.colorSpace),re=r.convert(I.type),ce=x(I.internalFormat,pe,re,I.colorSpace),Oe=i.get(d),J=i.get(I);if(J.__renderTarget=d,!Oe.__hasExternalTextures){const fe=Math.max(1,d.width>>X),Se=Math.max(1,d.height>>X);$===t.TEXTURE_3D||$===t.TEXTURE_2D_ARRAY?n.texImage3D($,X,ce,fe,Se,d.depth,0,pe,re,null):n.texImage2D($,X,ce,fe,Se,0,pe,re,null)}n.bindFramebuffer(t.FRAMEBUFFER,S),Ue(d)?o.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,K,$,J.__webglTexture,0,Ie(d)):($===t.TEXTURE_2D||$>=t.TEXTURE_CUBE_MAP_POSITIVE_X&&$<=t.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&t.framebufferTexture2D(t.FRAMEBUFFER,K,$,J.__webglTexture,X),n.bindFramebuffer(t.FRAMEBUFFER,null)}function ae(S,d,I){if(t.bindRenderbuffer(t.RENDERBUFFER,S),d.depthBuffer){const K=d.depthTexture,$=K&&K.isDepthTexture?K.type:null,X=M(d.stencilBuffer,$),pe=d.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,re=Ie(d);Ue(d)?o.renderbufferStorageMultisampleEXT(t.RENDERBUFFER,re,X,d.width,d.height):I?t.renderbufferStorageMultisample(t.RENDERBUFFER,re,X,d.width,d.height):t.renderbufferStorage(t.RENDERBUFFER,X,d.width,d.height),t.framebufferRenderbuffer(t.FRAMEBUFFER,pe,t.RENDERBUFFER,S)}else{const K=d.textures;for(let $=0;$<K.length;$++){const X=K[$],pe=r.convert(X.format,X.colorSpace),re=r.convert(X.type),ce=x(X.internalFormat,pe,re,X.colorSpace),Oe=Ie(d);I&&Ue(d)===!1?t.renderbufferStorageMultisample(t.RENDERBUFFER,Oe,ce,d.width,d.height):Ue(d)?o.renderbufferStorageMultisampleEXT(t.RENDERBUFFER,Oe,ce,d.width,d.height):t.renderbufferStorage(t.RENDERBUFFER,ce,d.width,d.height)}}t.bindRenderbuffer(t.RENDERBUFFER,null)}function xe(S,d){if(d&&d.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(t.FRAMEBUFFER,S),!(d.depthTexture&&d.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const K=i.get(d.depthTexture);K.__renderTarget=d,(!K.__webglTexture||d.depthTexture.image.width!==d.width||d.depthTexture.image.height!==d.height)&&(d.depthTexture.image.width=d.width,d.depthTexture.image.height=d.height,d.depthTexture.needsUpdate=!0),j(d.depthTexture,0);const $=K.__webglTexture,X=Ie(d);if(d.depthTexture.format===Vi)Ue(d)?o.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,$,0,X):t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,$,0);else if(d.depthTexture.format===Fn)Ue(d)?o.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,t.DEPTH_STENCIL_ATTACHMENT,t.TEXTURE_2D,$,0,X):t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_STENCIL_ATTACHMENT,t.TEXTURE_2D,$,0);else throw new Error("Unknown depthTexture format")}function Re(S){const d=i.get(S),I=S.isWebGLCubeRenderTarget===!0;if(d.__boundDepthTexture!==S.depthTexture){const K=S.depthTexture;if(d.__depthDisposeCallback&&d.__depthDisposeCallback(),K){const $=()=>{delete d.__boundDepthTexture,delete d.__depthDisposeCallback,K.removeEventListener("dispose",$)};K.addEventListener("dispose",$),d.__depthDisposeCallback=$}d.__boundDepthTexture=K}if(S.depthTexture&&!d.__autoAllocateDepthBuffer){if(I)throw new Error("target.depthTexture not supported in Cube render targets");xe(d.__webglFramebuffer,S)}else if(I){d.__webglDepthbuffer=[];for(let K=0;K<6;K++)if(n.bindFramebuffer(t.FRAMEBUFFER,d.__webglFramebuffer[K]),d.__webglDepthbuffer[K]===void 0)d.__webglDepthbuffer[K]=t.createRenderbuffer(),ae(d.__webglDepthbuffer[K],S,!1);else{const $=S.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,X=d.__webglDepthbuffer[K];t.bindRenderbuffer(t.RENDERBUFFER,X),t.framebufferRenderbuffer(t.FRAMEBUFFER,$,t.RENDERBUFFER,X)}}else if(n.bindFramebuffer(t.FRAMEBUFFER,d.__webglFramebuffer),d.__webglDepthbuffer===void 0)d.__webglDepthbuffer=t.createRenderbuffer(),ae(d.__webglDepthbuffer,S,!1);else{const K=S.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,$=d.__webglDepthbuffer;t.bindRenderbuffer(t.RENDERBUFFER,$),t.framebufferRenderbuffer(t.FRAMEBUFFER,K,t.RENDERBUFFER,$)}n.bindFramebuffer(t.FRAMEBUFFER,null)}function Le(S,d,I){const K=i.get(S);d!==void 0&&he(K.__webglFramebuffer,S,S.texture,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,0),I!==void 0&&Re(S)}function je(S){const d=S.texture,I=i.get(S),K=i.get(d);S.addEventListener("dispose",U);const $=S.textures,X=S.isWebGLCubeRenderTarget===!0,pe=$.length>1;if(pe||(K.__webglTexture===void 0&&(K.__webglTexture=t.createTexture()),K.__version=d.version,s.memory.textures++),X){I.__webglFramebuffer=[];for(let re=0;re<6;re++)if(d.mipmaps&&d.mipmaps.length>0){I.__webglFramebuffer[re]=[];for(let ce=0;ce<d.mipmaps.length;ce++)I.__webglFramebuffer[re][ce]=t.createFramebuffer()}else I.__webglFramebuffer[re]=t.createFramebuffer()}else{if(d.mipmaps&&d.mipmaps.length>0){I.__webglFramebuffer=[];for(let re=0;re<d.mipmaps.length;re++)I.__webglFramebuffer[re]=t.createFramebuffer()}else I.__webglFramebuffer=t.createFramebuffer();if(pe)for(let re=0,ce=$.length;re<ce;re++){const Oe=i.get($[re]);Oe.__webglTexture===void 0&&(Oe.__webglTexture=t.createTexture(),s.memory.textures++)}if(S.samples>0&&Ue(S)===!1){I.__webglMultisampledFramebuffer=t.createFramebuffer(),I.__webglColorRenderbuffer=[],n.bindFramebuffer(t.FRAMEBUFFER,I.__webglMultisampledFramebuffer);for(let re=0;re<$.length;re++){const ce=$[re];I.__webglColorRenderbuffer[re]=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,I.__webglColorRenderbuffer[re]);const Oe=r.convert(ce.format,ce.colorSpace),J=r.convert(ce.type),fe=x(ce.internalFormat,Oe,J,ce.colorSpace,S.isXRRenderTarget===!0),Se=Ie(S);t.renderbufferStorageMultisample(t.RENDERBUFFER,Se,fe,S.width,S.height),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+re,t.RENDERBUFFER,I.__webglColorRenderbuffer[re])}t.bindRenderbuffer(t.RENDERBUFFER,null),S.depthBuffer&&(I.__webglDepthRenderbuffer=t.createRenderbuffer(),ae(I.__webglDepthRenderbuffer,S,!0)),n.bindFramebuffer(t.FRAMEBUFFER,null)}}if(X){n.bindTexture(t.TEXTURE_CUBE_MAP,K.__webglTexture),Ve(t.TEXTURE_CUBE_MAP,d);for(let re=0;re<6;re++)if(d.mipmaps&&d.mipmaps.length>0)for(let ce=0;ce<d.mipmaps.length;ce++)he(I.__webglFramebuffer[re][ce],S,d,t.COLOR_ATTACHMENT0,t.TEXTURE_CUBE_MAP_POSITIVE_X+re,ce);else he(I.__webglFramebuffer[re],S,d,t.COLOR_ATTACHMENT0,t.TEXTURE_CUBE_MAP_POSITIVE_X+re,0);u(d)&&l(t.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(pe){for(let re=0,ce=$.length;re<ce;re++){const Oe=$[re],J=i.get(Oe);n.bindTexture(t.TEXTURE_2D,J.__webglTexture),Ve(t.TEXTURE_2D,Oe),he(I.__webglFramebuffer,S,Oe,t.COLOR_ATTACHMENT0+re,t.TEXTURE_2D,0),u(Oe)&&l(t.TEXTURE_2D)}n.unbindTexture()}else{let re=t.TEXTURE_2D;if((S.isWebGL3DRenderTarget||S.isWebGLArrayRenderTarget)&&(re=S.isWebGL3DRenderTarget?t.TEXTURE_3D:t.TEXTURE_2D_ARRAY),n.bindTexture(re,K.__webglTexture),Ve(re,d),d.mipmaps&&d.mipmaps.length>0)for(let ce=0;ce<d.mipmaps.length;ce++)he(I.__webglFramebuffer[ce],S,d,t.COLOR_ATTACHMENT0,re,ce);else he(I.__webglFramebuffer,S,d,t.COLOR_ATTACHMENT0,re,0);u(d)&&l(re),n.unbindTexture()}S.depthBuffer&&Re(S)}function Fe(S){const d=S.textures;for(let I=0,K=d.length;I<K;I++){const $=d[I];if(u($)){const X=w(S),pe=i.get($).__webglTexture;n.bindTexture(X,pe),l(X),n.unbindTexture()}}}const tt=[],b=[];function _t(S){if(S.samples>0){if(Ue(S)===!1){const d=S.textures,I=S.width,K=S.height;let $=t.COLOR_BUFFER_BIT;const X=S.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,pe=i.get(S),re=d.length>1;if(re)for(let ce=0;ce<d.length;ce++)n.bindFramebuffer(t.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+ce,t.RENDERBUFFER,null),n.bindFramebuffer(t.FRAMEBUFFER,pe.__webglFramebuffer),t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0+ce,t.TEXTURE_2D,null,0);n.bindFramebuffer(t.READ_FRAMEBUFFER,pe.__webglMultisampledFramebuffer),n.bindFramebuffer(t.DRAW_FRAMEBUFFER,pe.__webglFramebuffer);for(let ce=0;ce<d.length;ce++){if(S.resolveDepthBuffer&&(S.depthBuffer&&($|=t.DEPTH_BUFFER_BIT),S.stencilBuffer&&S.resolveStencilBuffer&&($|=t.STENCIL_BUFFER_BIT)),re){t.framebufferRenderbuffer(t.READ_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,pe.__webglColorRenderbuffer[ce]);const Oe=i.get(d[ce]).__webglTexture;t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,Oe,0)}t.blitFramebuffer(0,0,I,K,0,0,I,K,$,t.NEAREST),c===!0&&(tt.length=0,b.length=0,tt.push(t.COLOR_ATTACHMENT0+ce),S.depthBuffer&&S.resolveDepthBuffer===!1&&(tt.push(X),b.push(X),t.invalidateFramebuffer(t.DRAW_FRAMEBUFFER,b)),t.invalidateFramebuffer(t.READ_FRAMEBUFFER,tt))}if(n.bindFramebuffer(t.READ_FRAMEBUFFER,null),n.bindFramebuffer(t.DRAW_FRAMEBUFFER,null),re)for(let ce=0;ce<d.length;ce++){n.bindFramebuffer(t.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+ce,t.RENDERBUFFER,pe.__webglColorRenderbuffer[ce]);const Oe=i.get(d[ce]).__webglTexture;n.bindFramebuffer(t.FRAMEBUFFER,pe.__webglFramebuffer),t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0+ce,t.TEXTURE_2D,Oe,0)}n.bindFramebuffer(t.DRAW_FRAMEBUFFER,pe.__webglMultisampledFramebuffer)}else if(S.depthBuffer&&S.resolveDepthBuffer===!1&&c){const d=S.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT;t.invalidateFramebuffer(t.DRAW_FRAMEBUFFER,[d])}}}function Ie(S){return Math.min(a.maxSamples,S.samples)}function Ue(S){const d=i.get(S);return S.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&d.__useRenderToTexture!==!1}function _e(S){const d=s.render.frame;v.get(S)!==d&&(v.set(S,d),S.update())}function qe(S,d){const I=S.colorSpace,K=S.format,$=S.type;return S.isCompressedTexture===!0||S.isVideoTexture===!0||I!==kn&&I!==Yt&&(it.getTransfer(I)===$e?(K!==Pt||$!==Vt)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",I)),d}function ge(S){return typeof HTMLImageElement<"u"&&S instanceof HTMLImageElement?(f.width=S.naturalWidth||S.width,f.height=S.naturalHeight||S.height):typeof VideoFrame<"u"&&S instanceof VideoFrame?(f.width=S.displayWidth,f.height=S.displayHeight):(f.width=S.width,f.height=S.height),f}this.allocateTextureUnit=G,this.resetTextureUnits=H,this.setTexture2D=j,this.setTexture2DArray=k,this.setTexture3D=Q,this.setTextureCube=W,this.rebindTextures=Le,this.setupRenderTarget=je,this.updateRenderTargetMipmap=Fe,this.updateMultisampleRenderTarget=_t,this.setupDepthRenderbuffer=Re,this.setupFrameBufferTexture=he,this.useMultisampledRTT=Ue}function Iu(t,e){function n(i,a=Yt){let r;const s=it.getTransfer(a);if(i===Vt)return t.UNSIGNED_BYTE;if(i===Ar)return t.UNSIGNED_SHORT_4_4_4_4;if(i===br)return t.UNSIGNED_SHORT_5_5_5_1;if(i===Go)return t.UNSIGNED_INT_5_9_9_9_REV;if(i===Ho)return t.BYTE;if(i===Vo)return t.SHORT;if(i===Bn)return t.UNSIGNED_SHORT;if(i===Cr)return t.INT;if(i===_n)return t.UNSIGNED_INT;if(i===Gt)return t.FLOAT;if(i===Vn)return t.HALF_FLOAT;if(i===ko)return t.ALPHA;if(i===zo)return t.RGB;if(i===Pt)return t.RGBA;if(i===Wo)return t.LUMINANCE;if(i===Xo)return t.LUMINANCE_ALPHA;if(i===Vi)return t.DEPTH_COMPONENT;if(i===Fn)return t.DEPTH_STENCIL;if(i===Yo)return t.RED;if(i===wr)return t.RED_INTEGER;if(i===Ko)return t.RG;if(i===yr)return t.RG_INTEGER;if(i===Pr)return t.RGBA_INTEGER;if(i===jn||i===Jn||i===Qn||i===ei)if(s===$e)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===jn)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Jn)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Qn)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===ei)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===jn)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Jn)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Qn)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===ei)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Ji||i===Qi||i===ea||i===ta)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===Ji)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Qi)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===ea)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===ta)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===na||i===ia||i===aa)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(i===na||i===ia)return s===$e?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===aa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===ra||i===oa||i===sa||i===la||i===ca||i===fa||i===da||i===ua||i===ha||i===pa||i===ma||i===_a||i===ga||i===va)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(i===ra)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===oa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===sa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===la)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===ca)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===fa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===da)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===ua)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===ha)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===pa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===ma)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===_a)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===ga)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===va)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===ti||i===Ea||i===Sa)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(i===ti)return s===$e?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Ea)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Sa)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===qo||i===Ma||i===xa||i===Ta)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(i===ti)return r.COMPRESSED_RED_RGTC1_EXT;if(i===Ma)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===xa)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ta)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===mn?t.UNSIGNED_INT_24_8:t[i]!==void 0?t[i]:null}return{convert:n}}const Uu={type:"move"};class vi{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new qt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new qt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new De,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new De),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new qt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new De,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new De),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const n=this._hand;if(n)for(const i of e.hand.values())this._getHandJoint(n,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,n,i){let a=null,r=null,s=null;const o=this._targetRay,c=this._grip,f=this._hand;if(e&&n.session.visibilityState!=="visible-blurred"){if(f&&e.hand){s=!0;for(const A of e.hand.values()){const u=n.getJointPose(A,i),l=this._getHandJoint(f,A);u!==null&&(l.matrix.fromArray(u.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,l.jointRadius=u.radius),l.visible=u!==null}const v=f.joints["index-finger-tip"],p=f.joints["thumb-tip"],m=v.position.distanceTo(p.position),g=.02,T=.005;f.inputState.pinching&&m>g+T?(f.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!f.inputState.pinching&&m<=g-T&&(f.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(r=n.getPose(e.gripSpace,i),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));o!==null&&(a=n.getPose(e.targetRaySpace,i),a===null&&r!==null&&(a=r),a!==null&&(o.matrix.fromArray(a.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,a.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(a.linearVelocity)):o.hasLinearVelocity=!1,a.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(a.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Uu)))}return o!==null&&(o.visible=a!==null),c!==null&&(c.visible=r!==null),f!==null&&(f.visible=s!==null),this}_getHandJoint(e,n){if(e.joints[n.jointName]===void 0){const i=new qt;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[n.jointName]=i,e.add(i)}return e.joints[n.jointName]}}const Nu=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Fu=`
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

}`;class Ou{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,n,i){if(this.texture===null){const a=new Rr,r=e.properties.get(a);r.__webglTexture=n.texture,(n.depthNear!=i.depthNear||n.depthFar!=i.depthFar)&&(this.depthNear=n.depthNear,this.depthFar=n.depthFar),this.texture=a}}getMesh(e){if(this.texture!==null&&this.mesh===null){const n=e.cameras[0].viewport,i=new kt({vertexShader:Nu,fragmentShader:Fu,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new Xe(new Ct(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class Bu extends oo{constructor(e,n){super();const i=this;let a=null,r=1,s=null,o="local-floor",c=1,f=null,v=null,p=null,m=null,g=null,T=null;const A=new Ou,u=n.getContextAttributes();let l=null,w=null;const x=[],M=[],O=new dt;let P=null;const U=new un;U.viewport=new pt;const V=new un;V.viewport=new pt;const E=[U,V],_=new so;let R=null,H=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let ee=x[Y];return ee===void 0&&(ee=new vi,x[Y]=ee),ee.getTargetRaySpace()},this.getControllerGrip=function(Y){let ee=x[Y];return ee===void 0&&(ee=new vi,x[Y]=ee),ee.getGripSpace()},this.getHand=function(Y){let ee=x[Y];return ee===void 0&&(ee=new vi,x[Y]=ee),ee.getHandSpace()};function G(Y){const ee=M.indexOf(Y.inputSource);if(ee===-1)return;const he=x[ee];he!==void 0&&(he.update(Y.inputSource,Y.frame,f||s),he.dispatchEvent({type:Y.type,data:Y.inputSource}))}function z(){a.removeEventListener("select",G),a.removeEventListener("selectstart",G),a.removeEventListener("selectend",G),a.removeEventListener("squeeze",G),a.removeEventListener("squeezestart",G),a.removeEventListener("squeezeend",G),a.removeEventListener("end",z),a.removeEventListener("inputsourceschange",j);for(let Y=0;Y<x.length;Y++){const ee=M[Y];ee!==null&&(M[Y]=null,x[Y].disconnect(ee))}R=null,H=null,A.reset(),e.setRenderTarget(l),g=null,m=null,p=null,a=null,w=null,Je.stop(),i.isPresenting=!1,e.setPixelRatio(P),e.setSize(O.width,O.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){r=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){o=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return f||s},this.setReferenceSpace=function(Y){f=Y},this.getBaseLayer=function(){return m!==null?m:g},this.getBinding=function(){return p},this.getFrame=function(){return T},this.getSession=function(){return a},this.setSession=async function(Y){if(a=Y,a!==null){if(l=e.getRenderTarget(),a.addEventListener("select",G),a.addEventListener("selectstart",G),a.addEventListener("selectend",G),a.addEventListener("squeeze",G),a.addEventListener("squeezestart",G),a.addEventListener("squeezeend",G),a.addEventListener("end",z),a.addEventListener("inputsourceschange",j),u.xrCompatible!==!0&&await n.makeXRCompatible(),P=e.getPixelRatio(),e.getSize(O),a.renderState.layers===void 0){const ee={antialias:u.antialias,alpha:!0,depth:u.depth,stencil:u.stencil,framebufferScaleFactor:r};g=new XRWebGLLayer(a,n,ee),a.updateRenderState({baseLayer:g}),e.setPixelRatio(1),e.setSize(g.framebufferWidth,g.framebufferHeight,!1),w=new Qt(g.framebufferWidth,g.framebufferHeight,{format:Pt,type:Vt,colorSpace:e.outputColorSpace,stencilBuffer:u.stencil})}else{let ee=null,he=null,ae=null;u.depth&&(ae=u.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,ee=u.stencil?Fn:Vi,he=u.stencil?mn:_n);const xe={colorFormat:n.RGBA8,depthFormat:ae,scaleFactor:r};p=new XRWebGLBinding(a,n),m=p.createProjectionLayer(xe),a.updateRenderState({layers:[m]}),e.setPixelRatio(1),e.setSize(m.textureWidth,m.textureHeight,!1),w=new Qt(m.textureWidth,m.textureHeight,{format:Pt,type:Vt,depthTexture:new Sr(m.textureWidth,m.textureHeight,he,void 0,void 0,void 0,void 0,void 0,void 0,ee),stencilBuffer:u.stencil,colorSpace:e.outputColorSpace,samples:u.antialias?4:0,resolveDepthBuffer:m.ignoreDepthValues===!1})}w.isXRRenderTarget=!0,this.setFoveation(c),f=null,s=await a.requestReferenceSpace(o),Je.setContext(a),Je.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(a!==null)return a.environmentBlendMode},this.getDepthTexture=function(){return A.getDepthTexture()};function j(Y){for(let ee=0;ee<Y.removed.length;ee++){const he=Y.removed[ee],ae=M.indexOf(he);ae>=0&&(M[ae]=null,x[ae].disconnect(he))}for(let ee=0;ee<Y.added.length;ee++){const he=Y.added[ee];let ae=M.indexOf(he);if(ae===-1){for(let Re=0;Re<x.length;Re++)if(Re>=M.length){M.push(he),ae=Re;break}else if(M[Re]===null){M[Re]=he,ae=Re;break}if(ae===-1)break}const xe=x[ae];xe&&xe.connect(he)}}const k=new De,Q=new De;function W(Y,ee,he){k.setFromMatrixPosition(ee.matrixWorld),Q.setFromMatrixPosition(he.matrixWorld);const ae=k.distanceTo(Q),xe=ee.projectionMatrix.elements,Re=he.projectionMatrix.elements,Le=xe[14]/(xe[10]-1),je=xe[14]/(xe[10]+1),Fe=(xe[9]+1)/xe[5],tt=(xe[9]-1)/xe[5],b=(xe[8]-1)/xe[0],_t=(Re[8]+1)/Re[0],Ie=Le*b,Ue=Le*_t,_e=ae/(-b+_t),qe=_e*-b;if(ee.matrixWorld.decompose(Y.position,Y.quaternion,Y.scale),Y.translateX(qe),Y.translateZ(_e),Y.matrixWorld.compose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldInverse.copy(Y.matrixWorld).invert(),xe[10]===-1)Y.projectionMatrix.copy(ee.projectionMatrix),Y.projectionMatrixInverse.copy(ee.projectionMatrixInverse);else{const ge=Le+_e,S=je+_e,d=Ie-qe,I=Ue+(ae-qe),K=Fe*je/S*ge,$=tt*je/S*ge;Y.projectionMatrix.makePerspective(d,I,K,$,ge,S),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert()}}function me(Y,ee){ee===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(ee.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(a===null)return;let ee=Y.near,he=Y.far;A.texture!==null&&(A.depthNear>0&&(ee=A.depthNear),A.depthFar>0&&(he=A.depthFar)),_.near=V.near=U.near=ee,_.far=V.far=U.far=he,(R!==_.near||H!==_.far)&&(a.updateRenderState({depthNear:_.near,depthFar:_.far}),R=_.near,H=_.far),U.layers.mask=Y.layers.mask|2,V.layers.mask=Y.layers.mask|4,_.layers.mask=U.layers.mask|V.layers.mask;const ae=Y.parent,xe=_.cameras;me(_,ae);for(let Re=0;Re<xe.length;Re++)me(xe[Re],ae);xe.length===2?W(_,U,V):_.projectionMatrix.copy(U.projectionMatrix),Me(Y,_,ae)};function Me(Y,ee,he){he===null?Y.matrix.copy(ee.matrixWorld):(Y.matrix.copy(he.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(ee.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(ee.projectionMatrix),Y.projectionMatrixInverse.copy(ee.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=lo*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return _},this.getFoveation=function(){if(!(m===null&&g===null))return c},this.setFoveation=function(Y){c=Y,m!==null&&(m.fixedFoveation=Y),g!==null&&g.fixedFoveation!==void 0&&(g.fixedFoveation=Y)},this.hasDepthSensing=function(){return A.texture!==null},this.getDepthSensingMesh=function(){return A.getMesh(_)};let Pe=null;function Ve(Y,ee){if(v=ee.getViewerPose(f||s),T=ee,v!==null){const he=v.views;g!==null&&(e.setRenderTargetFramebuffer(w,g.framebuffer),e.setRenderTarget(w));let ae=!1;he.length!==_.cameras.length&&(_.cameras.length=0,ae=!0);for(let Re=0;Re<he.length;Re++){const Le=he[Re];let je=null;if(g!==null)je=g.getViewport(Le);else{const tt=p.getViewSubImage(m,Le);je=tt.viewport,Re===0&&(e.setRenderTargetTextures(w,tt.colorTexture,m.ignoreDepthValues?void 0:tt.depthStencilTexture),e.setRenderTarget(w))}let Fe=E[Re];Fe===void 0&&(Fe=new un,Fe.layers.enable(Re),Fe.viewport=new pt,E[Re]=Fe),Fe.matrix.fromArray(Le.transform.matrix),Fe.matrix.decompose(Fe.position,Fe.quaternion,Fe.scale),Fe.projectionMatrix.fromArray(Le.projectionMatrix),Fe.projectionMatrixInverse.copy(Fe.projectionMatrix).invert(),Fe.viewport.set(je.x,je.y,je.width,je.height),Re===0&&(_.matrix.copy(Fe.matrix),_.matrix.decompose(_.position,_.quaternion,_.scale)),ae===!0&&_.cameras.push(Fe)}const xe=a.enabledFeatures;if(xe&&xe.includes("depth-sensing")){const Re=p.getDepthInformation(he[0]);Re&&Re.isValid&&Re.texture&&A.init(e,Re,a.renderState)}}for(let he=0;he<x.length;he++){const ae=M[he],xe=x[he];ae!==null&&xe!==void 0&&xe.update(ae,ee,f||s)}Pe&&Pe(Y,ee),ee.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:ee}),T=null}const Je=new Hr;Je.setAnimationLoop(Ve),this.setAnimationLoop=function(Y){Pe=Y},this.dispose=function(){}}}const Ft=new Ur,Gu=new Jt;function Hu(t,e){function n(u,l){u.matrixAutoUpdate===!0&&u.updateMatrix(),l.value.copy(u.matrix)}function i(u,l){l.color.getRGB(u.fogColor.value,Dr(t)),l.isFog?(u.fogNear.value=l.near,u.fogFar.value=l.far):l.isFogExp2&&(u.fogDensity.value=l.density)}function a(u,l,w,x,M){l.isMeshBasicMaterial||l.isMeshLambertMaterial?r(u,l):l.isMeshToonMaterial?(r(u,l),p(u,l)):l.isMeshPhongMaterial?(r(u,l),v(u,l)):l.isMeshStandardMaterial?(r(u,l),m(u,l),l.isMeshPhysicalMaterial&&g(u,l,M)):l.isMeshMatcapMaterial?(r(u,l),T(u,l)):l.isMeshDepthMaterial?r(u,l):l.isMeshDistanceMaterial?(r(u,l),A(u,l)):l.isMeshNormalMaterial?r(u,l):l.isLineBasicMaterial?(s(u,l),l.isLineDashedMaterial&&o(u,l)):l.isPointsMaterial?c(u,l,w,x):l.isSpriteMaterial?f(u,l):l.isShadowMaterial?(u.color.value.copy(l.color),u.opacity.value=l.opacity):l.isShaderMaterial&&(l.uniformsNeedUpdate=!1)}function r(u,l){u.opacity.value=l.opacity,l.color&&u.diffuse.value.copy(l.color),l.emissive&&u.emissive.value.copy(l.emissive).multiplyScalar(l.emissiveIntensity),l.map&&(u.map.value=l.map,n(l.map,u.mapTransform)),l.alphaMap&&(u.alphaMap.value=l.alphaMap,n(l.alphaMap,u.alphaMapTransform)),l.bumpMap&&(u.bumpMap.value=l.bumpMap,n(l.bumpMap,u.bumpMapTransform),u.bumpScale.value=l.bumpScale,l.side===St&&(u.bumpScale.value*=-1)),l.normalMap&&(u.normalMap.value=l.normalMap,n(l.normalMap,u.normalMapTransform),u.normalScale.value.copy(l.normalScale),l.side===St&&u.normalScale.value.negate()),l.displacementMap&&(u.displacementMap.value=l.displacementMap,n(l.displacementMap,u.displacementMapTransform),u.displacementScale.value=l.displacementScale,u.displacementBias.value=l.displacementBias),l.emissiveMap&&(u.emissiveMap.value=l.emissiveMap,n(l.emissiveMap,u.emissiveMapTransform)),l.specularMap&&(u.specularMap.value=l.specularMap,n(l.specularMap,u.specularMapTransform)),l.alphaTest>0&&(u.alphaTest.value=l.alphaTest);const w=e.get(l),x=w.envMap,M=w.envMapRotation;x&&(u.envMap.value=x,Ft.copy(M),Ft.x*=-1,Ft.y*=-1,Ft.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Ft.y*=-1,Ft.z*=-1),u.envMapRotation.value.setFromMatrix4(Gu.makeRotationFromEuler(Ft)),u.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,u.reflectivity.value=l.reflectivity,u.ior.value=l.ior,u.refractionRatio.value=l.refractionRatio),l.lightMap&&(u.lightMap.value=l.lightMap,u.lightMapIntensity.value=l.lightMapIntensity,n(l.lightMap,u.lightMapTransform)),l.aoMap&&(u.aoMap.value=l.aoMap,u.aoMapIntensity.value=l.aoMapIntensity,n(l.aoMap,u.aoMapTransform))}function s(u,l){u.diffuse.value.copy(l.color),u.opacity.value=l.opacity,l.map&&(u.map.value=l.map,n(l.map,u.mapTransform))}function o(u,l){u.dashSize.value=l.dashSize,u.totalSize.value=l.dashSize+l.gapSize,u.scale.value=l.scale}function c(u,l,w,x){u.diffuse.value.copy(l.color),u.opacity.value=l.opacity,u.size.value=l.size*w,u.scale.value=x*.5,l.map&&(u.map.value=l.map,n(l.map,u.uvTransform)),l.alphaMap&&(u.alphaMap.value=l.alphaMap,n(l.alphaMap,u.alphaMapTransform)),l.alphaTest>0&&(u.alphaTest.value=l.alphaTest)}function f(u,l){u.diffuse.value.copy(l.color),u.opacity.value=l.opacity,u.rotation.value=l.rotation,l.map&&(u.map.value=l.map,n(l.map,u.mapTransform)),l.alphaMap&&(u.alphaMap.value=l.alphaMap,n(l.alphaMap,u.alphaMapTransform)),l.alphaTest>0&&(u.alphaTest.value=l.alphaTest)}function v(u,l){u.specular.value.copy(l.specular),u.shininess.value=Math.max(l.shininess,1e-4)}function p(u,l){l.gradientMap&&(u.gradientMap.value=l.gradientMap)}function m(u,l){u.metalness.value=l.metalness,l.metalnessMap&&(u.metalnessMap.value=l.metalnessMap,n(l.metalnessMap,u.metalnessMapTransform)),u.roughness.value=l.roughness,l.roughnessMap&&(u.roughnessMap.value=l.roughnessMap,n(l.roughnessMap,u.roughnessMapTransform)),l.envMap&&(u.envMapIntensity.value=l.envMapIntensity)}function g(u,l,w){u.ior.value=l.ior,l.sheen>0&&(u.sheenColor.value.copy(l.sheenColor).multiplyScalar(l.sheen),u.sheenRoughness.value=l.sheenRoughness,l.sheenColorMap&&(u.sheenColorMap.value=l.sheenColorMap,n(l.sheenColorMap,u.sheenColorMapTransform)),l.sheenRoughnessMap&&(u.sheenRoughnessMap.value=l.sheenRoughnessMap,n(l.sheenRoughnessMap,u.sheenRoughnessMapTransform))),l.clearcoat>0&&(u.clearcoat.value=l.clearcoat,u.clearcoatRoughness.value=l.clearcoatRoughness,l.clearcoatMap&&(u.clearcoatMap.value=l.clearcoatMap,n(l.clearcoatMap,u.clearcoatMapTransform)),l.clearcoatRoughnessMap&&(u.clearcoatRoughnessMap.value=l.clearcoatRoughnessMap,n(l.clearcoatRoughnessMap,u.clearcoatRoughnessMapTransform)),l.clearcoatNormalMap&&(u.clearcoatNormalMap.value=l.clearcoatNormalMap,n(l.clearcoatNormalMap,u.clearcoatNormalMapTransform),u.clearcoatNormalScale.value.copy(l.clearcoatNormalScale),l.side===St&&u.clearcoatNormalScale.value.negate())),l.dispersion>0&&(u.dispersion.value=l.dispersion),l.iridescence>0&&(u.iridescence.value=l.iridescence,u.iridescenceIOR.value=l.iridescenceIOR,u.iridescenceThicknessMinimum.value=l.iridescenceThicknessRange[0],u.iridescenceThicknessMaximum.value=l.iridescenceThicknessRange[1],l.iridescenceMap&&(u.iridescenceMap.value=l.iridescenceMap,n(l.iridescenceMap,u.iridescenceMapTransform)),l.iridescenceThicknessMap&&(u.iridescenceThicknessMap.value=l.iridescenceThicknessMap,n(l.iridescenceThicknessMap,u.iridescenceThicknessMapTransform))),l.transmission>0&&(u.transmission.value=l.transmission,u.transmissionSamplerMap.value=w.texture,u.transmissionSamplerSize.value.set(w.width,w.height),l.transmissionMap&&(u.transmissionMap.value=l.transmissionMap,n(l.transmissionMap,u.transmissionMapTransform)),u.thickness.value=l.thickness,l.thicknessMap&&(u.thicknessMap.value=l.thicknessMap,n(l.thicknessMap,u.thicknessMapTransform)),u.attenuationDistance.value=l.attenuationDistance,u.attenuationColor.value.copy(l.attenuationColor)),l.anisotropy>0&&(u.anisotropyVector.value.set(l.anisotropy*Math.cos(l.anisotropyRotation),l.anisotropy*Math.sin(l.anisotropyRotation)),l.anisotropyMap&&(u.anisotropyMap.value=l.anisotropyMap,n(l.anisotropyMap,u.anisotropyMapTransform))),u.specularIntensity.value=l.specularIntensity,u.specularColor.value.copy(l.specularColor),l.specularColorMap&&(u.specularColorMap.value=l.specularColorMap,n(l.specularColorMap,u.specularColorMapTransform)),l.specularIntensityMap&&(u.specularIntensityMap.value=l.specularIntensityMap,n(l.specularIntensityMap,u.specularIntensityMapTransform))}function T(u,l){l.matcap&&(u.matcap.value=l.matcap)}function A(u,l){const w=e.get(l).light;u.referencePosition.value.setFromMatrixPosition(w.matrixWorld),u.nearDistance.value=w.shadow.camera.near,u.farDistance.value=w.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:a}}function Vu(t,e,n,i){let a={},r={},s=[];const o=t.getParameter(t.MAX_UNIFORM_BUFFER_BINDINGS);function c(w,x){const M=x.program;i.uniformBlockBinding(w,M)}function f(w,x){let M=a[w.id];M===void 0&&(T(w),M=v(w),a[w.id]=M,w.addEventListener("dispose",u));const O=x.program;i.updateUBOMapping(w,O);const P=e.render.frame;r[w.id]!==P&&(m(w),r[w.id]=P)}function v(w){const x=p();w.__bindingPointIndex=x;const M=t.createBuffer(),O=w.__size,P=w.usage;return t.bindBuffer(t.UNIFORM_BUFFER,M),t.bufferData(t.UNIFORM_BUFFER,O,P),t.bindBuffer(t.UNIFORM_BUFFER,null),t.bindBufferBase(t.UNIFORM_BUFFER,x,M),M}function p(){for(let w=0;w<o;w++)if(s.indexOf(w)===-1)return s.push(w),w;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function m(w){const x=a[w.id],M=w.uniforms,O=w.__cache;t.bindBuffer(t.UNIFORM_BUFFER,x);for(let P=0,U=M.length;P<U;P++){const V=Array.isArray(M[P])?M[P]:[M[P]];for(let E=0,_=V.length;E<_;E++){const R=V[E];if(g(R,P,E,O)===!0){const H=R.__offset,G=Array.isArray(R.value)?R.value:[R.value];let z=0;for(let j=0;j<G.length;j++){const k=G[j],Q=A(k);typeof k=="number"||typeof k=="boolean"?(R.__data[0]=k,t.bufferSubData(t.UNIFORM_BUFFER,H+z,R.__data)):k.isMatrix3?(R.__data[0]=k.elements[0],R.__data[1]=k.elements[1],R.__data[2]=k.elements[2],R.__data[3]=0,R.__data[4]=k.elements[3],R.__data[5]=k.elements[4],R.__data[6]=k.elements[5],R.__data[7]=0,R.__data[8]=k.elements[6],R.__data[9]=k.elements[7],R.__data[10]=k.elements[8],R.__data[11]=0):(k.toArray(R.__data,z),z+=Q.storage/Float32Array.BYTES_PER_ELEMENT)}t.bufferSubData(t.UNIFORM_BUFFER,H,R.__data)}}}t.bindBuffer(t.UNIFORM_BUFFER,null)}function g(w,x,M,O){const P=w.value,U=x+"_"+M;if(O[U]===void 0)return typeof P=="number"||typeof P=="boolean"?O[U]=P:O[U]=P.clone(),!0;{const V=O[U];if(typeof P=="number"||typeof P=="boolean"){if(V!==P)return O[U]=P,!0}else if(V.equals(P)===!1)return V.copy(P),!0}return!1}function T(w){const x=w.uniforms;let M=0;const O=16;for(let U=0,V=x.length;U<V;U++){const E=Array.isArray(x[U])?x[U]:[x[U]];for(let _=0,R=E.length;_<R;_++){const H=E[_],G=Array.isArray(H.value)?H.value:[H.value];for(let z=0,j=G.length;z<j;z++){const k=G[z],Q=A(k),W=M%O,me=W%Q.boundary,Me=W+me;M+=me,Me!==0&&O-Me<Q.storage&&(M+=O-Me),H.__data=new Float32Array(Q.storage/Float32Array.BYTES_PER_ELEMENT),H.__offset=M,M+=Q.storage}}}const P=M%O;return P>0&&(M+=O-P),w.__size=M,w.__cache={},this}function A(w){const x={boundary:0,storage:0};return typeof w=="number"||typeof w=="boolean"?(x.boundary=4,x.storage=4):w.isVector2?(x.boundary=8,x.storage=8):w.isVector3||w.isColor?(x.boundary=16,x.storage=12):w.isVector4?(x.boundary=16,x.storage=16):w.isMatrix3?(x.boundary=48,x.storage=48):w.isMatrix4?(x.boundary=64,x.storage=64):w.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",w),x}function u(w){const x=w.target;x.removeEventListener("dispose",u);const M=s.indexOf(x.__bindingPointIndex);s.splice(M,1),t.deleteBuffer(a[x.id]),delete a[x.id],delete r[x.id]}function l(){for(const w in a)t.deleteBuffer(a[w]);s=[],a={},r={}}return{bind:c,update:f,dispose:l}}class ku{constructor(e={}){const{canvas:n=eo(),context:i=null,depth:a=!0,stencil:r=!1,alpha:s=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:f=!1,powerPreference:v="default",failIfMajorPerformanceCaveat:p=!1,reverseDepthBuffer:m=!1}=e;this.isWebGLRenderer=!0;let g;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=i.getContextAttributes().alpha}else g=s;const T=new Uint32Array(4),A=new Int32Array(4);let u=null,l=null;const w=[],x=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Lt,this.toneMapping=Dt,this.toneMappingExposure=1;const M=this;let O=!1,P=0,U=0,V=null,E=-1,_=null;const R=new pt,H=new pt;let G=null;const z=new Ke(0);let j=0,k=n.width,Q=n.height,W=1,me=null,Me=null;const Pe=new pt(0,0,k,Q),Ve=new pt(0,0,k,Q);let Je=!1;const Y=new Er;let ee=!1,he=!1;const ae=new Jt,xe=new Jt,Re=new De,Le=new pt,je={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Fe=!1;function tt(){return V===null?W:1}let b=i;function _t(h,y){return n.getContext(h,y)}try{const h={alpha:!0,depth:a,stencil:r,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:f,powerPreference:v,failIfMajorPerformanceCaveat:p};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${to}`),n.addEventListener("webglcontextlost",q,!1),n.addEventListener("webglcontextrestored",se,!1),n.addEventListener("webglcontextcreationerror",oe,!1),b===null){const y="webgl2";if(b=_t(y,h),b===null)throw _t(y)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(h){throw console.error("THREE.WebGLRenderer: "+h.message),h}let Ie,Ue,_e,qe,ge,S,d,I,K,$,X,pe,re,ce,Oe,J,fe,Se,Te,de,Ne,we,Ye,C;function ne(){Ie=new jf(b),Ie.init(),we=new Iu(b,Ie),Ue=new Xf(b,Ie,e,we),_e=new Lu(b,Ie),Ue.reverseDepthBuffer&&m&&_e.buffers.depth.setReversed(!0),qe=new ed(b),ge=new vu,S=new Du(b,Ie,_e,ge,Ue,we,qe),d=new Kf(M),I=new Zf(M),K=new ol(b),Ye=new zf(b,K),$=new Jf(b,K,qe,Ye),X=new nd(b,$,K,qe),Te=new td(b,Ue,S),J=new Yf(ge),pe=new gu(M,d,I,Ie,Ue,Ye,J),re=new Hu(M,ge),ce=new Su,Oe=new Ru(Ie),Se=new kf(M,d,I,_e,X,g,c),fe=new yu(M,X,Ue),C=new Vu(b,qe,Ue,_e),de=new Wf(b,Ie,qe),Ne=new Qf(b,Ie,qe),qe.programs=pe.programs,M.capabilities=Ue,M.extensions=Ie,M.properties=ge,M.renderLists=ce,M.shadowMap=fe,M.state=_e,M.info=qe}ne();const B=new Bu(M,b);this.xr=B,this.getContext=function(){return b},this.getContextAttributes=function(){return b.getContextAttributes()},this.forceContextLoss=function(){const h=Ie.get("WEBGL_lose_context");h&&h.loseContext()},this.forceContextRestore=function(){const h=Ie.get("WEBGL_lose_context");h&&h.restoreContext()},this.getPixelRatio=function(){return W},this.setPixelRatio=function(h){h!==void 0&&(W=h,this.setSize(k,Q,!1))},this.getSize=function(h){return h.set(k,Q)},this.setSize=function(h,y,N=!0){if(B.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}k=h,Q=y,n.width=Math.floor(h*W),n.height=Math.floor(y*W),N===!0&&(n.style.width=h+"px",n.style.height=y+"px"),this.setViewport(0,0,h,y)},this.getDrawingBufferSize=function(h){return h.set(k*W,Q*W).floor()},this.setDrawingBufferSize=function(h,y,N){k=h,Q=y,W=N,n.width=Math.floor(h*N),n.height=Math.floor(y*N),this.setViewport(0,0,h,y)},this.getCurrentViewport=function(h){return h.copy(R)},this.getViewport=function(h){return h.copy(Pe)},this.setViewport=function(h,y,N,F){h.isVector4?Pe.set(h.x,h.y,h.z,h.w):Pe.set(h,y,N,F),_e.viewport(R.copy(Pe).multiplyScalar(W).round())},this.getScissor=function(h){return h.copy(Ve)},this.setScissor=function(h,y,N,F){h.isVector4?Ve.set(h.x,h.y,h.z,h.w):Ve.set(h,y,N,F),_e.scissor(H.copy(Ve).multiplyScalar(W).round())},this.getScissorTest=function(){return Je},this.setScissorTest=function(h){_e.setScissorTest(Je=h)},this.setOpaqueSort=function(h){me=h},this.setTransparentSort=function(h){Me=h},this.getClearColor=function(h){return h.copy(Se.getClearColor())},this.setClearColor=function(){Se.setClearColor.apply(Se,arguments)},this.getClearAlpha=function(){return Se.getClearAlpha()},this.setClearAlpha=function(){Se.setClearAlpha.apply(Se,arguments)},this.clear=function(h=!0,y=!0,N=!0){let F=0;if(h){let L=!1;if(V!==null){const Z=V.texture.format;L=Z===Pr||Z===yr||Z===wr}if(L){const Z=V.texture.type,ie=Z===Vt||Z===_n||Z===Bn||Z===mn||Z===Ar||Z===br,le=Se.getClearColor(),ue=Se.getClearAlpha(),Ae=le.r,be=le.g,ve=le.b;ie?(T[0]=Ae,T[1]=be,T[2]=ve,T[3]=ue,b.clearBufferuiv(b.COLOR,0,T)):(A[0]=Ae,A[1]=be,A[2]=ve,A[3]=ue,b.clearBufferiv(b.COLOR,0,A))}else F|=b.COLOR_BUFFER_BIT}y&&(F|=b.DEPTH_BUFFER_BIT),N&&(F|=b.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),b.clear(F)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",q,!1),n.removeEventListener("webglcontextrestored",se,!1),n.removeEventListener("webglcontextcreationerror",oe,!1),Se.dispose(),ce.dispose(),Oe.dispose(),ge.dispose(),d.dispose(),I.dispose(),X.dispose(),Ye.dispose(),C.dispose(),pe.dispose(),B.dispose(),B.removeEventListener("sessionstart",Xi),B.removeEventListener("sessionend",Yi),It.stop()};function q(h){h.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),O=!0}function se(){console.log("THREE.WebGLRenderer: Context Restored."),O=!1;const h=qe.autoReset,y=fe.enabled,N=fe.autoUpdate,F=fe.needsUpdate,L=fe.type;ne(),qe.autoReset=h,fe.enabled=y,fe.autoUpdate=N,fe.needsUpdate=F,fe.type=L}function oe(h){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",h.statusMessage)}function Ce(h){const y=h.target;y.removeEventListener("dispose",Ce),Qe(y)}function Qe(h){lt(h),ge.remove(h)}function lt(h){const y=ge.get(h).programs;y!==void 0&&(y.forEach(function(N){pe.releaseProgram(N)}),h.isShaderMaterial&&pe.releaseShaderCache(h))}this.renderBufferDirect=function(h,y,N,F,L,Z){y===null&&(y=je);const ie=L.isMesh&&L.matrixWorld.determinant()<0,le=Kr(h,y,N,F,L);_e.setMaterial(F,ie);let ue=N.index,Ae=1;if(F.wireframe===!0){if(ue=$.getWireframeAttribute(N),ue===void 0)return;Ae=2}const be=N.drawRange,ve=N.attributes.position;let Be=be.start*Ae,ke=(be.start+be.count)*Ae;Z!==null&&(Be=Math.max(Be,Z.start*Ae),ke=Math.min(ke,(Z.start+Z.count)*Ae)),ue!==null?(Be=Math.max(Be,0),ke=Math.min(ke,ue.count)):ve!=null&&(Be=Math.max(Be,0),ke=Math.min(ke,ve.count));const nt=ke-Be;if(nt<0||nt===1/0)return;Ye.setup(L,F,le,N,ue);let et,Ge=de;if(ue!==null&&(et=K.get(ue),Ge=Ne,Ge.setIndex(et)),L.isMesh)F.wireframe===!0?(_e.setLineWidth(F.wireframeLinewidth*tt()),Ge.setMode(b.LINES)):Ge.setMode(b.TRIANGLES);else if(L.isLine){let Ee=F.linewidth;Ee===void 0&&(Ee=1),_e.setLineWidth(Ee*tt()),L.isLineSegments?Ge.setMode(b.LINES):L.isLineLoop?Ge.setMode(b.LINE_LOOP):Ge.setMode(b.LINE_STRIP)}else L.isPoints?Ge.setMode(b.POINTS):L.isSprite&&Ge.setMode(b.TRIANGLES);if(L.isBatchedMesh)if(L._multiDrawInstances!==null)Ge.renderMultiDrawInstances(L._multiDrawStarts,L._multiDrawCounts,L._multiDrawCount,L._multiDrawInstances);else if(Ie.get("WEBGL_multi_draw"))Ge.renderMultiDraw(L._multiDrawStarts,L._multiDrawCounts,L._multiDrawCount);else{const Ee=L._multiDrawStarts,st=L._multiDrawCounts,ze=L._multiDrawCount,xt=ue?K.get(ue).bytesPerElement:1,zt=ge.get(F).currentProgram.getUniforms();for(let mt=0;mt<ze;mt++)zt.setValue(b,"_gl_DrawID",mt),Ge.render(Ee[mt]/xt,st[mt])}else if(L.isInstancedMesh)Ge.renderInstances(Be,nt,L.count);else if(N.isInstancedBufferGeometry){const Ee=N._maxInstanceCount!==void 0?N._maxInstanceCount:1/0,st=Math.min(N.instanceCount,Ee);Ge.renderInstances(Be,nt,st)}else Ge.render(Be,nt)};function We(h,y,N){h.transparent===!0&&h.side===ct&&h.forceSinglePass===!1?(h.side=St,h.needsUpdate=!0,Sn(h,y,N),h.side=en,h.needsUpdate=!0,Sn(h,y,N),h.side=ct):Sn(h,y,N)}this.compile=function(h,y,N=null){N===null&&(N=h),l=Oe.get(N),l.init(y),x.push(l),N.traverseVisible(function(L){L.isLight&&L.layers.test(y.layers)&&(l.pushLight(L),L.castShadow&&l.pushShadow(L))}),h!==N&&h.traverseVisible(function(L){L.isLight&&L.layers.test(y.layers)&&(l.pushLight(L),L.castShadow&&l.pushShadow(L))}),l.setupLights();const F=new Set;return h.traverse(function(L){if(!(L.isMesh||L.isPoints||L.isLine||L.isSprite))return;const Z=L.material;if(Z)if(Array.isArray(Z))for(let ie=0;ie<Z.length;ie++){const le=Z[ie];We(le,N,L),F.add(le)}else We(Z,N,L),F.add(Z)}),x.pop(),l=null,F},this.compileAsync=function(h,y,N=null){const F=this.compile(h,y,N);return new Promise(L=>{function Z(){if(F.forEach(function(ie){ge.get(ie).currentProgram.isReady()&&F.delete(ie)}),F.size===0){L(h);return}setTimeout(Z,10)}Ie.get("KHR_parallel_shader_compile")!==null?Z():setTimeout(Z,10)})};let Mt=null;function wt(h){Mt&&Mt(h)}function Xi(){It.stop()}function Yi(){It.start()}const It=new Hr;It.setAnimationLoop(wt),typeof self<"u"&&It.setContext(self),this.setAnimationLoop=function(h){Mt=h,B.setAnimationLoop(h),h===null?It.stop():It.start()},B.addEventListener("sessionstart",Xi),B.addEventListener("sessionend",Yi),this.render=function(h,y){if(y!==void 0&&y.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(O===!0)return;if(h.matrixWorldAutoUpdate===!0&&h.updateMatrixWorld(),y.parent===null&&y.matrixWorldAutoUpdate===!0&&y.updateMatrixWorld(),B.enabled===!0&&B.isPresenting===!0&&(B.cameraAutoUpdate===!0&&B.updateCamera(y),y=B.getCamera()),h.isScene===!0&&h.onBeforeRender(M,h,y,V),l=Oe.get(h,x.length),l.init(y),x.push(l),xe.multiplyMatrices(y.projectionMatrix,y.matrixWorldInverse),Y.setFromProjectionMatrix(xe),he=this.localClippingEnabled,ee=J.init(this.clippingPlanes,he),u=ce.get(h,w.length),u.init(),w.push(u),B.enabled===!0&&B.isPresenting===!0){const Z=M.xr.getDepthSensingMesh();Z!==null&&qn(Z,y,-1/0,M.sortObjects)}qn(h,y,0,M.sortObjects),u.finish(),M.sortObjects===!0&&u.sort(me,Me),Fe=B.enabled===!1||B.isPresenting===!1||B.hasDepthSensing()===!1,Fe&&Se.addToRenderList(u,h),this.info.render.frame++,ee===!0&&J.beginShadows();const N=l.state.shadowsArray;fe.render(N,h,y),ee===!0&&J.endShadows(),this.info.autoReset===!0&&this.info.reset();const F=u.opaque,L=u.transmissive;if(l.setupLights(),y.isArrayCamera){const Z=y.cameras;if(L.length>0)for(let ie=0,le=Z.length;ie<le;ie++){const ue=Z[ie];qi(F,L,h,ue)}Fe&&Se.render(h);for(let ie=0,le=Z.length;ie<le;ie++){const ue=Z[ie];Ki(u,h,ue,ue.viewport)}}else L.length>0&&qi(F,L,h,y),Fe&&Se.render(h),Ki(u,h,y);V!==null&&(S.updateMultisampleRenderTarget(V),S.updateRenderTargetMipmap(V)),h.isScene===!0&&h.onAfterRender(M,h,y),Ye.resetDefaultState(),E=-1,_=null,x.pop(),x.length>0?(l=x[x.length-1],ee===!0&&J.setGlobalState(M.clippingPlanes,l.state.camera)):l=null,w.pop(),w.length>0?u=w[w.length-1]:u=null};function qn(h,y,N,F){if(h.visible===!1)return;if(h.layers.test(y.layers)){if(h.isGroup)N=h.renderOrder;else if(h.isLOD)h.autoUpdate===!0&&h.update(y);else if(h.isLight)l.pushLight(h),h.castShadow&&l.pushShadow(h);else if(h.isSprite){if(!h.frustumCulled||Y.intersectsSprite(h)){F&&Le.setFromMatrixPosition(h.matrixWorld).applyMatrix4(xe);const ie=X.update(h),le=h.material;le.visible&&u.push(h,ie,le,N,Le.z,null)}}else if((h.isMesh||h.isLine||h.isPoints)&&(!h.frustumCulled||Y.intersectsObject(h))){const ie=X.update(h),le=h.material;if(F&&(h.boundingSphere!==void 0?(h.boundingSphere===null&&h.computeBoundingSphere(),Le.copy(h.boundingSphere.center)):(ie.boundingSphere===null&&ie.computeBoundingSphere(),Le.copy(ie.boundingSphere.center)),Le.applyMatrix4(h.matrixWorld).applyMatrix4(xe)),Array.isArray(le)){const ue=ie.groups;for(let Ae=0,be=ue.length;Ae<be;Ae++){const ve=ue[Ae],Be=le[ve.materialIndex];Be&&Be.visible&&u.push(h,ie,Be,N,Le.z,ve)}}else le.visible&&u.push(h,ie,le,N,Le.z,null)}}const Z=h.children;for(let ie=0,le=Z.length;ie<le;ie++)qn(Z[ie],y,N,F)}function Ki(h,y,N,F){const L=h.opaque,Z=h.transmissive,ie=h.transparent;l.setupLightsView(N),ee===!0&&J.setGlobalState(M.clippingPlanes,N),F&&_e.viewport(R.copy(F)),L.length>0&&En(L,y,N),Z.length>0&&En(Z,y,N),ie.length>0&&En(ie,y,N),_e.buffers.depth.setTest(!0),_e.buffers.depth.setMask(!0),_e.buffers.color.setMask(!0),_e.setPolygonOffset(!1)}function qi(h,y,N,F){if((N.isScene===!0?N.overrideMaterial:null)!==null)return;l.state.transmissionRenderTarget[F.id]===void 0&&(l.state.transmissionRenderTarget[F.id]=new Qt(1,1,{generateMipmaps:!0,type:Ie.has("EXT_color_buffer_half_float")||Ie.has("EXT_color_buffer_float")?Vn:Vt,minFilter:Kt,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:it.workingColorSpace}));const Z=l.state.transmissionRenderTarget[F.id],ie=F.viewport||R;Z.setSize(ie.z,ie.w);const le=M.getRenderTarget();M.setRenderTarget(Z),M.getClearColor(z),j=M.getClearAlpha(),j<1&&M.setClearColor(16777215,.5),M.clear(),Fe&&Se.render(N);const ue=M.toneMapping;M.toneMapping=Dt;const Ae=F.viewport;if(F.viewport!==void 0&&(F.viewport=void 0),l.setupLightsView(F),ee===!0&&J.setGlobalState(M.clippingPlanes,F),En(h,N,F),S.updateMultisampleRenderTarget(Z),S.updateRenderTargetMipmap(Z),Ie.has("WEBGL_multisampled_render_to_texture")===!1){let be=!1;for(let ve=0,Be=y.length;ve<Be;ve++){const ke=y[ve],nt=ke.object,et=ke.geometry,Ge=ke.material,Ee=ke.group;if(Ge.side===ct&&nt.layers.test(F.layers)){const st=Ge.side;Ge.side=St,Ge.needsUpdate=!0,$i(nt,N,F,et,Ge,Ee),Ge.side=st,Ge.needsUpdate=!0,be=!0}}be===!0&&(S.updateMultisampleRenderTarget(Z),S.updateRenderTargetMipmap(Z))}M.setRenderTarget(le),M.setClearColor(z,j),Ae!==void 0&&(F.viewport=Ae),M.toneMapping=ue}function En(h,y,N){const F=y.isScene===!0?y.overrideMaterial:null;for(let L=0,Z=h.length;L<Z;L++){const ie=h[L],le=ie.object,ue=ie.geometry,Ae=F===null?ie.material:F,be=ie.group;le.layers.test(N.layers)&&$i(le,y,N,ue,Ae,be)}}function $i(h,y,N,F,L,Z){h.onBeforeRender(M,y,N,F,L,Z),h.modelViewMatrix.multiplyMatrices(N.matrixWorldInverse,h.matrixWorld),h.normalMatrix.getNormalMatrix(h.modelViewMatrix),L.onBeforeRender(M,y,N,F,h,Z),L.transparent===!0&&L.side===ct&&L.forceSinglePass===!1?(L.side=St,L.needsUpdate=!0,M.renderBufferDirect(N,y,F,L,h,Z),L.side=en,L.needsUpdate=!0,M.renderBufferDirect(N,y,F,L,h,Z),L.side=ct):M.renderBufferDirect(N,y,F,L,h,Z),h.onAfterRender(M,y,N,F,L,Z)}function Sn(h,y,N){y.isScene!==!0&&(y=je);const F=ge.get(h),L=l.state.lights,Z=l.state.shadowsArray,ie=L.state.version,le=pe.getParameters(h,L.state,Z,y,N),ue=pe.getProgramCacheKey(le);let Ae=F.programs;F.environment=h.isMeshStandardMaterial?y.environment:null,F.fog=y.fog,F.envMap=(h.isMeshStandardMaterial?I:d).get(h.envMap||F.environment),F.envMapRotation=F.environment!==null&&h.envMap===null?y.environmentRotation:h.envMapRotation,Ae===void 0&&(h.addEventListener("dispose",Ce),Ae=new Map,F.programs=Ae);let be=Ae.get(ue);if(be!==void 0){if(F.currentProgram===be&&F.lightsStateVersion===ie)return ji(h,le),be}else le.uniforms=pe.getUniforms(h),h.onBeforeCompile(le,M),be=pe.acquireProgram(le,ue),Ae.set(ue,be),F.uniforms=le.uniforms;const ve=F.uniforms;return(!h.isShaderMaterial&&!h.isRawShaderMaterial||h.clipping===!0)&&(ve.clippingPlanes=J.uniform),ji(h,le),F.needsLights=$r(h),F.lightsStateVersion=ie,F.needsLights&&(ve.ambientLightColor.value=L.state.ambient,ve.lightProbe.value=L.state.probe,ve.directionalLights.value=L.state.directional,ve.directionalLightShadows.value=L.state.directionalShadow,ve.spotLights.value=L.state.spot,ve.spotLightShadows.value=L.state.spotShadow,ve.rectAreaLights.value=L.state.rectArea,ve.ltc_1.value=L.state.rectAreaLTC1,ve.ltc_2.value=L.state.rectAreaLTC2,ve.pointLights.value=L.state.point,ve.pointLightShadows.value=L.state.pointShadow,ve.hemisphereLights.value=L.state.hemi,ve.directionalShadowMap.value=L.state.directionalShadowMap,ve.directionalShadowMatrix.value=L.state.directionalShadowMatrix,ve.spotShadowMap.value=L.state.spotShadowMap,ve.spotLightMatrix.value=L.state.spotLightMatrix,ve.spotLightMap.value=L.state.spotLightMap,ve.pointShadowMap.value=L.state.pointShadowMap,ve.pointShadowMatrix.value=L.state.pointShadowMatrix),F.currentProgram=be,F.uniformsList=null,be}function Zi(h){if(h.uniformsList===null){const y=h.currentProgram.getUniforms();h.uniformsList=Nn.seqWithValue(y.seq,h.uniforms)}return h.uniformsList}function ji(h,y){const N=ge.get(h);N.outputColorSpace=y.outputColorSpace,N.batching=y.batching,N.batchingColor=y.batchingColor,N.instancing=y.instancing,N.instancingColor=y.instancingColor,N.instancingMorph=y.instancingMorph,N.skinning=y.skinning,N.morphTargets=y.morphTargets,N.morphNormals=y.morphNormals,N.morphColors=y.morphColors,N.morphTargetsCount=y.morphTargetsCount,N.numClippingPlanes=y.numClippingPlanes,N.numIntersection=y.numClipIntersection,N.vertexAlphas=y.vertexAlphas,N.vertexTangents=y.vertexTangents,N.toneMapping=y.toneMapping}function Kr(h,y,N,F,L){y.isScene!==!0&&(y=je),S.resetTextureUnits();const Z=y.fog,ie=F.isMeshStandardMaterial?y.environment:null,le=V===null?M.outputColorSpace:V.isXRRenderTarget===!0?V.texture.colorSpace:kn,ue=(F.isMeshStandardMaterial?I:d).get(F.envMap||ie),Ae=F.vertexColors===!0&&!!N.attributes.color&&N.attributes.color.itemSize===4,be=!!N.attributes.tangent&&(!!F.normalMap||F.anisotropy>0),ve=!!N.morphAttributes.position,Be=!!N.morphAttributes.normal,ke=!!N.morphAttributes.color;let nt=Dt;F.toneMapped&&(V===null||V.isXRRenderTarget===!0)&&(nt=M.toneMapping);const et=N.morphAttributes.position||N.morphAttributes.normal||N.morphAttributes.color,Ge=et!==void 0?et.length:0,Ee=ge.get(F),st=l.state.lights;if(ee===!0&&(he===!0||h!==_)){const ft=h===_&&F.id===E;J.setState(F,h,ft)}let ze=!1;F.version===Ee.__version?(Ee.needsLights&&Ee.lightsStateVersion!==st.state.version||Ee.outputColorSpace!==le||L.isBatchedMesh&&Ee.batching===!1||!L.isBatchedMesh&&Ee.batching===!0||L.isBatchedMesh&&Ee.batchingColor===!0&&L.colorTexture===null||L.isBatchedMesh&&Ee.batchingColor===!1&&L.colorTexture!==null||L.isInstancedMesh&&Ee.instancing===!1||!L.isInstancedMesh&&Ee.instancing===!0||L.isSkinnedMesh&&Ee.skinning===!1||!L.isSkinnedMesh&&Ee.skinning===!0||L.isInstancedMesh&&Ee.instancingColor===!0&&L.instanceColor===null||L.isInstancedMesh&&Ee.instancingColor===!1&&L.instanceColor!==null||L.isInstancedMesh&&Ee.instancingMorph===!0&&L.morphTexture===null||L.isInstancedMesh&&Ee.instancingMorph===!1&&L.morphTexture!==null||Ee.envMap!==ue||F.fog===!0&&Ee.fog!==Z||Ee.numClippingPlanes!==void 0&&(Ee.numClippingPlanes!==J.numPlanes||Ee.numIntersection!==J.numIntersection)||Ee.vertexAlphas!==Ae||Ee.vertexTangents!==be||Ee.morphTargets!==ve||Ee.morphNormals!==Be||Ee.morphColors!==ke||Ee.toneMapping!==nt||Ee.morphTargetsCount!==Ge)&&(ze=!0):(ze=!0,Ee.__version=F.version);let xt=Ee.currentProgram;ze===!0&&(xt=Sn(F,y,L));let zt=!1,mt=!1,an=!1;const Ze=xt.getUniforms(),gt=Ee.uniforms;if(_e.useProgram(xt.program)&&(zt=!0,mt=!0,an=!0),F.id!==E&&(E=F.id,mt=!0),zt||_!==h){_e.buffers.depth.getReversed()?(ae.copy(h.projectionMatrix),no(ae),io(ae),Ze.setValue(b,"projectionMatrix",ae)):Ze.setValue(b,"projectionMatrix",h.projectionMatrix),Ze.setValue(b,"viewMatrix",h.matrixWorldInverse);const ut=Ze.map.cameraPosition;ut!==void 0&&ut.setValue(b,Re.setFromMatrixPosition(h.matrixWorld)),Ue.logarithmicDepthBuffer&&Ze.setValue(b,"logDepthBufFC",2/(Math.log(h.far+1)/Math.LN2)),(F.isMeshPhongMaterial||F.isMeshToonMaterial||F.isMeshLambertMaterial||F.isMeshBasicMaterial||F.isMeshStandardMaterial||F.isShaderMaterial)&&Ze.setValue(b,"isOrthographic",h.isOrthographicCamera===!0),_!==h&&(_=h,mt=!0,an=!0)}if(L.isSkinnedMesh){Ze.setOptional(b,L,"bindMatrix"),Ze.setOptional(b,L,"bindMatrixInverse");const ft=L.skeleton;ft&&(ft.boneTexture===null&&ft.computeBoneTexture(),Ze.setValue(b,"boneTexture",ft.boneTexture,S))}L.isBatchedMesh&&(Ze.setOptional(b,L,"batchingTexture"),Ze.setValue(b,"batchingTexture",L._matricesTexture,S),Ze.setOptional(b,L,"batchingIdTexture"),Ze.setValue(b,"batchingIdTexture",L._indirectTexture,S),Ze.setOptional(b,L,"batchingColorTexture"),L._colorsTexture!==null&&Ze.setValue(b,"batchingColorTexture",L._colorsTexture,S));const vt=N.morphAttributes;if((vt.position!==void 0||vt.normal!==void 0||vt.color!==void 0)&&Te.update(L,N,xt),(mt||Ee.receiveShadow!==L.receiveShadow)&&(Ee.receiveShadow=L.receiveShadow,Ze.setValue(b,"receiveShadow",L.receiveShadow)),F.isMeshGouraudMaterial&&F.envMap!==null&&(gt.envMap.value=ue,gt.flipEnvMap.value=ue.isCubeTexture&&ue.isRenderTargetTexture===!1?-1:1),F.isMeshStandardMaterial&&F.envMap===null&&y.environment!==null&&(gt.envMapIntensity.value=y.environmentIntensity),mt&&(Ze.setValue(b,"toneMappingExposure",M.toneMappingExposure),Ee.needsLights&&qr(gt,an),Z&&F.fog===!0&&re.refreshFogUniforms(gt,Z),re.refreshMaterialUniforms(gt,F,W,Q,l.state.transmissionRenderTarget[h.id]),Nn.upload(b,Zi(Ee),gt,S)),F.isShaderMaterial&&F.uniformsNeedUpdate===!0&&(Nn.upload(b,Zi(Ee),gt,S),F.uniformsNeedUpdate=!1),F.isSpriteMaterial&&Ze.setValue(b,"center",L.center),Ze.setValue(b,"modelViewMatrix",L.modelViewMatrix),Ze.setValue(b,"normalMatrix",L.normalMatrix),Ze.setValue(b,"modelMatrix",L.matrixWorld),F.isShaderMaterial||F.isRawShaderMaterial){const ft=F.uniformsGroups;for(let ut=0,$n=ft.length;ut<$n;ut++){const Ut=ft[ut];C.update(Ut,xt),C.bind(Ut,xt)}}return xt}function qr(h,y){h.ambientLightColor.needsUpdate=y,h.lightProbe.needsUpdate=y,h.directionalLights.needsUpdate=y,h.directionalLightShadows.needsUpdate=y,h.pointLights.needsUpdate=y,h.pointLightShadows.needsUpdate=y,h.spotLights.needsUpdate=y,h.spotLightShadows.needsUpdate=y,h.rectAreaLights.needsUpdate=y,h.hemisphereLights.needsUpdate=y}function $r(h){return h.isMeshLambertMaterial||h.isMeshToonMaterial||h.isMeshPhongMaterial||h.isMeshStandardMaterial||h.isShadowMaterial||h.isShaderMaterial&&h.lights===!0}this.getActiveCubeFace=function(){return P},this.getActiveMipmapLevel=function(){return U},this.getRenderTarget=function(){return V},this.setRenderTargetTextures=function(h,y,N){ge.get(h.texture).__webglTexture=y,ge.get(h.depthTexture).__webglTexture=N;const F=ge.get(h);F.__hasExternalTextures=!0,F.__autoAllocateDepthBuffer=N===void 0,F.__autoAllocateDepthBuffer||Ie.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),F.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(h,y){const N=ge.get(h);N.__webglFramebuffer=y,N.__useDefaultFramebuffer=y===void 0},this.setRenderTarget=function(h,y=0,N=0){V=h,P=y,U=N;let F=!0,L=null,Z=!1,ie=!1;if(h){const ue=ge.get(h);if(ue.__useDefaultFramebuffer!==void 0)_e.bindFramebuffer(b.FRAMEBUFFER,null),F=!1;else if(ue.__webglFramebuffer===void 0)S.setupRenderTarget(h);else if(ue.__hasExternalTextures)S.rebindTextures(h,ge.get(h.texture).__webglTexture,ge.get(h.depthTexture).__webglTexture);else if(h.depthBuffer){const ve=h.depthTexture;if(ue.__boundDepthTexture!==ve){if(ve!==null&&ge.has(ve)&&(h.width!==ve.image.width||h.height!==ve.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");S.setupDepthRenderbuffer(h)}}const Ae=h.texture;(Ae.isData3DTexture||Ae.isDataArrayTexture||Ae.isCompressedArrayTexture)&&(ie=!0);const be=ge.get(h).__webglFramebuffer;h.isWebGLCubeRenderTarget?(Array.isArray(be[y])?L=be[y][N]:L=be[y],Z=!0):h.samples>0&&S.useMultisampledRTT(h)===!1?L=ge.get(h).__webglMultisampledFramebuffer:Array.isArray(be)?L=be[N]:L=be,R.copy(h.viewport),H.copy(h.scissor),G=h.scissorTest}else R.copy(Pe).multiplyScalar(W).floor(),H.copy(Ve).multiplyScalar(W).floor(),G=Je;if(_e.bindFramebuffer(b.FRAMEBUFFER,L)&&F&&_e.drawBuffers(h,L),_e.viewport(R),_e.scissor(H),_e.setScissorTest(G),Z){const ue=ge.get(h.texture);b.framebufferTexture2D(b.FRAMEBUFFER,b.COLOR_ATTACHMENT0,b.TEXTURE_CUBE_MAP_POSITIVE_X+y,ue.__webglTexture,N)}else if(ie){const ue=ge.get(h.texture),Ae=y||0;b.framebufferTextureLayer(b.FRAMEBUFFER,b.COLOR_ATTACHMENT0,ue.__webglTexture,N||0,Ae)}E=-1},this.readRenderTargetPixels=function(h,y,N,F,L,Z,ie){if(!(h&&h.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let le=ge.get(h).__webglFramebuffer;if(h.isWebGLCubeRenderTarget&&ie!==void 0&&(le=le[ie]),le){_e.bindFramebuffer(b.FRAMEBUFFER,le);try{const ue=h.texture,Ae=ue.format,be=ue.type;if(!Ue.textureFormatReadable(Ae)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Ue.textureTypeReadable(be)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}y>=0&&y<=h.width-F&&N>=0&&N<=h.height-L&&b.readPixels(y,N,F,L,we.convert(Ae),we.convert(be),Z)}finally{const ue=V!==null?ge.get(V).__webglFramebuffer:null;_e.bindFramebuffer(b.FRAMEBUFFER,ue)}}},this.readRenderTargetPixelsAsync=async function(h,y,N,F,L,Z,ie){if(!(h&&h.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let le=ge.get(h).__webglFramebuffer;if(h.isWebGLCubeRenderTarget&&ie!==void 0&&(le=le[ie]),le){const ue=h.texture,Ae=ue.format,be=ue.type;if(!Ue.textureFormatReadable(Ae))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ue.textureTypeReadable(be))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(y>=0&&y<=h.width-F&&N>=0&&N<=h.height-L){_e.bindFramebuffer(b.FRAMEBUFFER,le);const ve=b.createBuffer();b.bindBuffer(b.PIXEL_PACK_BUFFER,ve),b.bufferData(b.PIXEL_PACK_BUFFER,Z.byteLength,b.STREAM_READ),b.readPixels(y,N,F,L,we.convert(Ae),we.convert(be),0);const Be=V!==null?ge.get(V).__webglFramebuffer:null;_e.bindFramebuffer(b.FRAMEBUFFER,Be);const ke=b.fenceSync(b.SYNC_GPU_COMMANDS_COMPLETE,0);return b.flush(),await ao(b,ke,4),b.bindBuffer(b.PIXEL_PACK_BUFFER,ve),b.getBufferSubData(b.PIXEL_PACK_BUFFER,0,Z),b.deleteBuffer(ve),b.deleteSync(ke),Z}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(h,y=null,N=0){h.isTexture!==!0&&(Xt("WebGLRenderer: copyFramebufferToTexture function signature has changed."),y=arguments[0]||null,h=arguments[1]);const F=Math.pow(2,-N),L=Math.floor(h.image.width*F),Z=Math.floor(h.image.height*F),ie=y!==null?y.x:0,le=y!==null?y.y:0;S.setTexture2D(h,0),b.copyTexSubImage2D(b.TEXTURE_2D,N,0,0,ie,le,L,Z),_e.unbindTexture()};const Zr=b.createFramebuffer(),jr=b.createFramebuffer();this.copyTextureToTexture=function(h,y,N=null,F=null,L=0,Z=null){h.isTexture!==!0&&(Xt("WebGLRenderer: copyTextureToTexture function signature has changed."),F=arguments[0]||null,h=arguments[1],y=arguments[2],Z=arguments[3]||0,N=null),Z===null&&(L!==0?(Xt("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),Z=L,L=0):Z=0);let ie,le,ue,Ae,be,ve,Be,ke,nt;const et=h.isCompressedTexture?h.mipmaps[Z]:h.image;if(N!==null)ie=N.max.x-N.min.x,le=N.max.y-N.min.y,ue=N.isBox3?N.max.z-N.min.z:1,Ae=N.min.x,be=N.min.y,ve=N.isBox3?N.min.z:0;else{const vt=Math.pow(2,-L);ie=Math.floor(et.width*vt),le=Math.floor(et.height*vt),h.isDataArrayTexture?ue=et.depth:h.isData3DTexture?ue=Math.floor(et.depth*vt):ue=1,Ae=0,be=0,ve=0}F!==null?(Be=F.x,ke=F.y,nt=F.z):(Be=0,ke=0,nt=0);const Ge=we.convert(y.format),Ee=we.convert(y.type);let st;y.isData3DTexture?(S.setTexture3D(y,0),st=b.TEXTURE_3D):y.isDataArrayTexture||y.isCompressedArrayTexture?(S.setTexture2DArray(y,0),st=b.TEXTURE_2D_ARRAY):(S.setTexture2D(y,0),st=b.TEXTURE_2D),b.pixelStorei(b.UNPACK_FLIP_Y_WEBGL,y.flipY),b.pixelStorei(b.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),b.pixelStorei(b.UNPACK_ALIGNMENT,y.unpackAlignment);const ze=b.getParameter(b.UNPACK_ROW_LENGTH),xt=b.getParameter(b.UNPACK_IMAGE_HEIGHT),zt=b.getParameter(b.UNPACK_SKIP_PIXELS),mt=b.getParameter(b.UNPACK_SKIP_ROWS),an=b.getParameter(b.UNPACK_SKIP_IMAGES);b.pixelStorei(b.UNPACK_ROW_LENGTH,et.width),b.pixelStorei(b.UNPACK_IMAGE_HEIGHT,et.height),b.pixelStorei(b.UNPACK_SKIP_PIXELS,Ae),b.pixelStorei(b.UNPACK_SKIP_ROWS,be),b.pixelStorei(b.UNPACK_SKIP_IMAGES,ve);const Ze=h.isDataArrayTexture||h.isData3DTexture,gt=y.isDataArrayTexture||y.isData3DTexture;if(h.isDepthTexture){const vt=ge.get(h),ft=ge.get(y),ut=ge.get(vt.__renderTarget),$n=ge.get(ft.__renderTarget);_e.bindFramebuffer(b.READ_FRAMEBUFFER,ut.__webglFramebuffer),_e.bindFramebuffer(b.DRAW_FRAMEBUFFER,$n.__webglFramebuffer);for(let Ut=0;Ut<ue;Ut++)Ze&&(b.framebufferTextureLayer(b.READ_FRAMEBUFFER,b.COLOR_ATTACHMENT0,ge.get(h).__webglTexture,L,ve+Ut),b.framebufferTextureLayer(b.DRAW_FRAMEBUFFER,b.COLOR_ATTACHMENT0,ge.get(y).__webglTexture,Z,nt+Ut)),b.blitFramebuffer(Ae,be,ie,le,Be,ke,ie,le,b.DEPTH_BUFFER_BIT,b.NEAREST);_e.bindFramebuffer(b.READ_FRAMEBUFFER,null),_e.bindFramebuffer(b.DRAW_FRAMEBUFFER,null)}else if(L!==0||h.isRenderTargetTexture||ge.has(h)){const vt=ge.get(h),ft=ge.get(y);_e.bindFramebuffer(b.READ_FRAMEBUFFER,Zr),_e.bindFramebuffer(b.DRAW_FRAMEBUFFER,jr);for(let ut=0;ut<ue;ut++)Ze?b.framebufferTextureLayer(b.READ_FRAMEBUFFER,b.COLOR_ATTACHMENT0,vt.__webglTexture,L,ve+ut):b.framebufferTexture2D(b.READ_FRAMEBUFFER,b.COLOR_ATTACHMENT0,b.TEXTURE_2D,vt.__webglTexture,L),gt?b.framebufferTextureLayer(b.DRAW_FRAMEBUFFER,b.COLOR_ATTACHMENT0,ft.__webglTexture,Z,nt+ut):b.framebufferTexture2D(b.DRAW_FRAMEBUFFER,b.COLOR_ATTACHMENT0,b.TEXTURE_2D,ft.__webglTexture,Z),L!==0?b.blitFramebuffer(Ae,be,ie,le,Be,ke,ie,le,b.COLOR_BUFFER_BIT,b.NEAREST):gt?b.copyTexSubImage3D(st,Z,Be,ke,nt+ut,Ae,be,ie,le):b.copyTexSubImage2D(st,Z,Be,ke,Ae,be,ie,le);_e.bindFramebuffer(b.READ_FRAMEBUFFER,null),_e.bindFramebuffer(b.DRAW_FRAMEBUFFER,null)}else gt?h.isDataTexture||h.isData3DTexture?b.texSubImage3D(st,Z,Be,ke,nt,ie,le,ue,Ge,Ee,et.data):y.isCompressedArrayTexture?b.compressedTexSubImage3D(st,Z,Be,ke,nt,ie,le,ue,Ge,et.data):b.texSubImage3D(st,Z,Be,ke,nt,ie,le,ue,Ge,Ee,et):h.isDataTexture?b.texSubImage2D(b.TEXTURE_2D,Z,Be,ke,ie,le,Ge,Ee,et.data):h.isCompressedTexture?b.compressedTexSubImage2D(b.TEXTURE_2D,Z,Be,ke,et.width,et.height,Ge,et.data):b.texSubImage2D(b.TEXTURE_2D,Z,Be,ke,ie,le,Ge,Ee,et);b.pixelStorei(b.UNPACK_ROW_LENGTH,ze),b.pixelStorei(b.UNPACK_IMAGE_HEIGHT,xt),b.pixelStorei(b.UNPACK_SKIP_PIXELS,zt),b.pixelStorei(b.UNPACK_SKIP_ROWS,mt),b.pixelStorei(b.UNPACK_SKIP_IMAGES,an),Z===0&&y.generateMipmaps&&b.generateMipmap(st),_e.unbindTexture()},this.copyTextureToTexture3D=function(h,y,N=null,F=null,L=0){return h.isTexture!==!0&&(Xt("WebGLRenderer: copyTextureToTexture3D function signature has changed."),N=arguments[0]||null,F=arguments[1]||null,h=arguments[2],y=arguments[3],L=arguments[4]||0),Xt('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(h,y,N,F,L)},this.initRenderTarget=function(h){ge.get(h).__webglFramebuffer===void 0&&S.setupRenderTarget(h)},this.initTexture=function(h){h.isCubeTexture?S.setTextureCube(h,0):h.isData3DTexture?S.setTexture3D(h,0):h.isDataArrayTexture||h.isCompressedArrayTexture?S.setTexture2DArray(h,0):S.setTexture2D(h,0),_e.unbindTexture()},this.resetState=function(){P=0,U=0,V=null,_e.reset(),Ye.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return ro}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const n=this.getContext();n.drawingBufferColorspace=it._getDrawingBufferColorSpace(e),n.unpackColorSpace=it._getUnpackColorSpace()}}const zu="#ff1f8f",Wu=.2,Xu=1.2,Yu=3,Rn=.3,Ku=2.54,dr=[16740277,16748487,16757721],qu=10,$u=.18,Zu=1.5,ju=1.35;let Ei=null,Cn=null,wn=null;function ur(t){t.beginPath(),t.moveTo(0,40),t.bezierCurveTo(-16,27,-50,6,-50,-18),t.bezierCurveTo(-50,-34,-38,-43,-25,-43),t.bezierCurveTo(-13,-43,-4,-35,0,-25),t.bezierCurveTo(4,-35,13,-43,25,-43),t.bezierCurveTo(38,-43,50,-34,50,-18),t.bezierCurveTo(50,6,16,27,0,40),t.closePath()}function hr(){if(Ei||(Ei=new Ct(1,1)),!Cn){const t=document.createElement("canvas");t.width=256,t.height=256;const e=t.getContext("2d");if(e){e.save(),e.translate(128,130),e.scale(2,2),e.lineJoin="round",e.lineCap="round",e.strokeStyle=zu;for(const[n,i]of[[9,.16],[5,.32],[2.2,1]])e.globalAlpha=i,e.lineWidth=n,ur(e),e.stroke();e.restore()}Cn=new Gn(t),Cn.colorSpace=Lt}if(!wn){const t=document.createElement("canvas");t.width=64,t.height=64;const e=t.getContext("2d");e&&(e.save(),e.translate(32,33),e.scale(.56,.56),e.fillStyle="#ffffff",ur(e),e.fill(),e.restore()),wn=new Gn(t),wn.colorSpace=Lt}return{plane:Ei,ringTex:Cn,miniTex:wn}}class Ju{constructor(){D(this,"group",new qt);D(this,"rings",[]);D(this,"minis",[]);D(this,"cooldown",0);D(this,"spawned",0);D(this,"miniCooldown",0);D(this,"miniSpawned",0)}restart(){this.cooldown=0,this.spawned=0,this.miniCooldown=0,this.miniSpawned=0}update(e,n){n?this.spawned<Yu&&(this.cooldown-=e,this.cooldown<=0&&(this.cooldown=Wu,this.spawned+=1,this.spawnRing())):this.restart(),n&&this.miniSpawned<qu&&(this.miniCooldown-=e,this.miniCooldown<=0&&(this.miniCooldown=$u,this.spawnMini()));for(const i of this.rings){if(!i.active)continue;i.age+=e;const a=i.age/Xu;if(a>=1){i.active=!1,i.mesh.visible=!1;continue}const r=1-(1-a)*(1-a),s=Rn+(Ku-Rn)*r;i.mesh.scale.set(s,s,1),i.mat.opacity=Math.pow(1-a,1.4)}for(const i of this.minis){if(!i.active)continue;i.age+=e;const a=i.age/Zu;if(a>=1){i.active=!1,i.mesh.visible=!1;continue}const r=Math.sin(i.age*4.5+i.phase);i.mesh.position.set(i.x+r*.14,i.y+ju*a,.06),i.mesh.rotation.z=-r*.25;const s=i.size*(.7+.3*Math.min(1,a*4));i.mesh.scale.set(s,s,1),i.mat.opacity=Math.min(1,a*6)*(1-a*a)}}spawnRing(){let e=this.rings.find(n=>!n.active);if(!e){const{plane:n,ringTex:i}=hr(),a=new ot({map:i,transparent:!0,depthWrite:!1,side:ct}),r=new Xe(n,a);r.position.set(0,0,-.06),e={mesh:r,mat:a,age:0,active:!1},this.rings.push(e),this.group.add(r)}e.age=0,e.active=!0,e.mesh.scale.set(Rn,Rn,1),e.mat.opacity=1,e.mesh.visible=!0,e.mesh.renderOrder=10+this.spawned}spawnMini(){let e=this.minis.find(i=>!i.active);if(!e){const{plane:i,miniTex:a}=hr(),r=new ot({map:a,transparent:!0,depthWrite:!1,side:ct}),s=new Xe(i,r);s.position.set(0,0,.06),s.renderOrder=30,e={mesh:s,mat:r,age:0,active:!1,x:0,y:0,size:0,phase:0},this.minis.push(e),this.group.add(s)}const n=this.miniSpawned%2===0?-1:1;this.miniSpawned+=1,e.age=0,e.active=!0,e.x=n*(.12+Math.random()*.45),e.y=-(.22+Math.random()*.38),e.size=.16+Math.random()*.12,e.phase=Math.random()*Math.PI*2,e.mat.color.setHex(dr[Math.floor(Math.random()*dr.length)]),e.mat.opacity=0,e.mesh.position.set(e.x,e.y,.06),e.mesh.visible=!0}dispose(){this.group.removeFromParent();for(const e of this.rings)e.mat.dispose();for(const e of this.minis)e.mat.dispose();this.rings=[],this.minis=[]}}const Qu="#17141c";function pr(t,e){if(typeof document>"u")return null;const n=document.createElement("canvas");n.width=t,n.height=e;const i=n.getContext("2d");return i?{canvas:n,ctx:i}:null}function Yn(t,e=!1,n=!1){const i=new Gn(t);return i.colorSpace=Lt,i.magFilter=Et,i.minFilter=Et,i.generateMipmaps=!1,e&&(i.wrapS=gn),n&&(i.wrapT=gn),i.needsUpdate=!0,i}function eh(t,e,n){const i=t.getImageData(0,0,e,n),a=i.data;for(let r=3;r<a.length;r+=4)a[r]=a[r]>=110?255:0;t.putImageData(i,0,0)}function Kn(t,e,n,i){const a=Math.floor(t/n),r=Math.floor(e/n),s=pr(a,r),o=pr(t,e);return!s||!o?null:(i(s.ctx,a,r),eh(s.ctx,a,r),o.ctx.imageSmoothingEnabled=!1,o.ctx.drawImage(s.canvas,0,0,t,e),o.canvas)}function th(){const t=Kn(64,128,2,(e,n,i)=>{e.fillStyle="#4f9fcb",e.fillRect(0,0,n,i);for(let a=0;a<n;a++){const r=(a*37+11)%17,s=r<4?"#3b84b2":r>13?"#6fbde3":null;s&&(e.fillStyle=s,e.fillRect(a,0,1,i));for(let o=0;o<3;o++){const c=(a*23+o*41)%i,f=4+(a*7+o*5)%9;e.fillStyle=o===0?"#e8f9ff":"#a6e4f7";for(let v=0;v<f;v++)e.fillRect(a,(c+v)%i,1,1)}}});return t?Yn(t,!0,!0):null}function nh(){const t=Kn(128,32,2,(e,n,i)=>{e.clearRect(0,0,n,i);const a=[[4,9,4],[12,7,5],[21,10,4],[29,8,5],[38,9,4],[46,7,5],[55,10,4],[62,8,3],[8,12,3],[25,12,3],[42,12,3],[58,12,3]];for(const[r,s,o]of a)for(let c=-o;c<=o;c++)for(let f=-o;f<=o;f++){const v=Math.hypot(f,c);v>o||(e.fillStyle=v>o-1.2?"#bfeaf7":"#f4fbff",e.fillRect(((r+f)%n+n)%n,s+c,1,1))}});return t?Yn(t,!0,!1):null}function ih(){const t=Kn(24,24,2,e=>{e.fillStyle=Qu,e.fillRect(5,1,2,2),e.fillRect(4,3,4,8),e.fillRect(5,11,2,1),e.fillStyle="#d93636",e.fillRect(5,3,2,4),e.fillStyle="#ff6b6b",e.fillRect(5,3,1,2),e.fillStyle="#f4f1ea",e.fillRect(5,7,2,3)});return t?Yn(t):null}function ah(){const t=Kn(64,64,2,(e,n,i)=>{const a=n/2,r=i/2;for(let s=0;s<i;s++)for(let o=0;o<n;o++){const c=Math.hypot(o+.5-a,s+.5-r);c>=11&&c<=14&&(e.fillStyle=c>=12.2&&c<=13.2?"#e8f9ff":"#7ad3f0",e.fillRect(o,s,1,1))}});return t?Yn(t):null}const mr=1.6;function rh(t){const n=[{y:t.topY+.012,z:t.z-.06},{y:t.topY-.1,z:t.z+.2},{y:t.bottomY+.01,z:t.z+.2}],i=[0];for(let f=1;f<n.length;f++)i.push(i[f-1]+Math.hypot(n[f].y-n[f-1].y,n[f].z-n[f-1].z));const a=i[i.length-1],r=t.maxX-t.minX,s=[],o=[];for(let f=0;f<n.length-1;f++){const v=n[f],p=n[f+1],m=(a-i[f])/mr,g=(a-i[f+1])/mr;for(const[T,A,u,l]of[[t.minX,p,0,g],[t.maxX,p,r,g],[t.maxX,v,r,m],[t.minX,p,0,g],[t.maxX,v,r,m],[t.minX,v,0,m]])s.push(T,A.y,A.z),o.push(u,l)}const c=new zn;return c.setAttribute("position",new Pa(s,3)),c.setAttribute("uv",new Pa(o,2)),c.computeBoundingSphere(),c}const oh=2600,_r=.85,sh=1.9;class lh{constructor(e){D(this,"o");D(this,"lifeLevel");D(this,"state","idle");D(this,"bobberX",0);D(this,"bobberZ",0);D(this,"castWaterY",0);D(this,"castAtMs",0);D(this,"biteAtMs",0);D(this,"biteExpireMs",0);D(this,"nearWater",!1);D(this,"checkedAt",{x:1/0,z:1/0});D(this,"seenAt",{x:1/0,z:1/0});D(this,"recentCatch",null);D(this,"catchSeq",0);D(this,"hudDirty",!0);D(this,"lastHudEmitMs",0);D(this,"sceneObjects",[]);D(this,"geometries",[]);D(this,"materials",[]);D(this,"textures",[]);D(this,"waterMeshes",[]);D(this,"solidMeshes",[]);D(this,"waterfalls",[]);D(this,"bobberMesh");D(this,"ringMesh");D(this,"ringMat");D(this,"ringAge",99);D(this,"lineGeo");D(this,"lineMesh");D(this,"biteBadgeEl");D(this,"floaters",[]);D(this,"disposed",!1);this.o=e,this.lifeLevel=e.initialLifeLevel;for(const s of e.cfg.waterfalls??[])this.buildWaterfall(s);const n=this.ownTex(ih()),i=this.ownMat(new ot({map:n??void 0,color:n?16777215:14235190,transparent:!0,alphaTest:.1}));this.bobberMesh=this.add(new Xe(e.unitPlane,i)),this.bobberMesh.scale.set(.45,.45,1),this.bobberMesh.visible=!1;const a=this.ownTex(ah());this.ringMat=this.ownMat(new ot({map:a??void 0,color:16777215,transparent:!0,opacity:0,depthWrite:!1})),this.ringMesh=this.add(new Xe(e.unitPlane,this.ringMat)),this.ringMesh.rotation.x=-Math.PI/2,this.ringMesh.visible=!1,this.lineGeo=this.ownGeo(new zn().setFromPoints([new De,new De]));const r=this.ownMat(new Ts({color:15394003,transparent:!0,opacity:.85}));this.lineMesh=this.add(new As(this.lineGeo,r)),this.lineMesh.visible=!1,this.lineMesh.frustumCulled=!1,this.biteBadgeEl=document.createElement("div"),this.biteBadgeEl.className="mine-node-tag",this.biteBadgeEl.style.display="none",this.biteBadgeEl.style.pointerEvents="none",this.biteBadgeEl.innerHTML='<span class="mine-node-badge" style="background:#b3262e;color:#f4f1ea;border-color:#1e1e1e;">! 입질! [Z / 클릭]</span>',e.overlayEl.appendChild(this.biteBadgeEl)}ownGeo(e){return this.geometries.push(e),e}ownMat(e){return this.materials.push(e),e}ownTex(e){return e&&this.textures.push(e),e}add(e){return this.o.scene.add(e),this.sceneObjects.push(e),e}buildWaterfall(e){const n=this.ownTex(th()),i=this.ownMat(new ot({map:n??void 0,color:n?16777215:7323107,transparent:!0,opacity:.94,side:ct,depthWrite:!1})),a=this.add(new Xe(this.ownGeo(rh(e)),i));a.renderOrder=1,this.solidMeshes.push(a);const r=e.maxX-e.minX,s=(e.minX+e.maxX)/2,o=this.ownTex(nh()),c=this.ownTex(o?o.clone():null);o&&o.repeat.set(Math.max(1,Math.round(r+.8)),1),c&&(c.repeat.set(Math.max(1,Math.round(r+.4)),1),c.needsUpdate=!0);const f=u=>this.ownMat(new ot({map:u??void 0,color:u?16777215:16055295,transparent:!0,opacity:.9,alphaTest:.05,depthWrite:!1,side:ct})),v=f(o),p=f(c),m=this.ownGeo(new Ct(r+.8,.9));m.rotateX(-Math.PI/2);const g=this.add(new Xe(m,v));g.position.set(s,e.bottomY+.015,e.z+.62),g.renderOrder=2;const T=this.ownGeo(new Ct(r+.4,.5));T.translate(0,.25,0);const A=this.add(new Xe(T,p));A.position.set(s,e.bottomY-.04,e.z+.26),A.renderOrder=2,this.waterfalls.push({sheetTex:n,foamFlatTex:o,foamWallTex:c,foamFlat:g,foamWall:A,foamFlatMat:v,foamWallMat:p,phase:0})}setLifeLevel(e){this.lifeLevel=Math.max(1,Math.floor(e||1))}isActive(){return this.state!=="idle"}isBiting(){return this.state==="biting"}setWaterSurfaces(e){this.waterMeshes.splice(0,this.waterMeshes.length,...e)}pickWater(e,n){var r;const i=e.intersectObjects(this.waterMeshes,!1)[0];if(!i)return null;const a=((r=e.intersectObjects(this.solidMeshes,!1).find(s=>s.object.visible))==null?void 0:r.distance)??1/0;return i.distance<Math.min(n,a)-1e-4?{x:i.point.x,z:i.point.z}:null}handleZPress(e,n){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}if(this.state==="waiting"){this.cancel(!0);return}this.tryCast(e,n)}}handleLakeClick(e,n,i){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}this.state!=="waiting"&&this.tryCast(e,n,i)}}cancel(e=!1){var n,i;this.state!=="idle"&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.hudDirty=!0,e||(i=(n=this.o).onNotice)==null||i.call(n,"낚시를 중단했어요."))}tryCast(e,n,i){var o,c,f,v;if(!di(this.o.map,e,n)){(c=(o=this.o).onNotice)==null||c.call(o,"물가 가까이에서 낚싯대를 던져 주세요.");return}const a=di(this.o.map,e,n,i);if(!a){(v=(f=this.o).onNotice)==null||v.call(f,"거기까지는 줄이 안 닿아요. 조금 더 가까운 물을 눌러 주세요.");return}if(this.o.mayFish&&!this.o.mayFish())return;this.bobberX=a.x,this.bobberZ=a.z,this.castWaterY=a.waterY;const r=performance.now();this.castAtMs=r;const s=this.o.cfg.minWaitSec+Math.random()*Math.max(0,this.o.cfg.maxWaitSec-this.o.cfg.minWaitSec);this.biteAtMs=r+s*1e3,this.biteExpireMs=this.biteAtMs+this.o.cfg.biteWindowSec*1e3,this.state="waiting",this.bobberMesh.visible=!0,this.lineMesh.visible=!0,this.triggerRing(this.bobberX,this.bobberZ),Un.playMagic(),this.hudDirty=!0}reelIn(){var s,o,c,f,v,p;if(this.state!=="biting")return;if(this.o.mayFish&&!this.o.mayFish())return this.cancel(!0);const e=Bs(this.lifeLevel,this.o.cfg.enhanceStoneChance);this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.triggerRing(this.bobberX,this.bobberZ);const n=(o=(s=this.o).onLootCollected)==null?void 0:o.call(s,{kind:"life_material",materialId:e.materialId,name:e.name,color:e.color,amount:1});e.enhanceStone&&((f=(c=this.o).onLootCollected)==null||f.call(c,{kind:"enhance_stone",name:"강화석",color:"#7FD6C2",amount:1})),(p=(v=this.o).onExpGain)==null||p.call(v,e.lifeExp,e.name),Un.playCoin();const i=n&&n.capped?" (가득 참)":"",a=e.enhanceStone?" + 강화석 1":"",r=`${e.name} 1마리${a}${i}`;this.recentCatch={id:`fish_${++this.catchSeq}`,text:r,color:e.color,atMs:performance.now()},this.spawnFloater(`+${e.name}`,this.bobberX,this.castWaterY+.75,this.bobberZ,e.color),this.hudDirty=!0}triggerRing(e,n){this.ringAge=0,this.ringMesh.position.set(e,this.castWaterY+.02,n),this.ringMesh.visible=!0}spawnFloater(e,n,i,a,r){const s=document.createElement("div");s.className="mine-floater",s.style.display="none",s.textContent=e,s.style.color=r,this.o.overlayEl.appendChild(s),this.floaters.push({el:s,x:n,y:i,z:a,age:0})}update(e,n,i,a){var c,f,v,p;if(this.disposed)return;const r=performance.now(),s=Math.hypot(n-this.checkedAt.x,i-this.checkedAt.z),o=n===this.seenAt.x&&i===this.seenAt.z;if(this.seenAt={x:n,z:i},s>.2||o&&s>0){this.checkedAt={x:n,z:i};const m=di(this.o.map,n,i)!==null;m!==this.nearWater&&(this.nearWater=m,this.hudDirty=!0)}this.recentCatch&&r-this.recentCatch.atMs>oh&&(this.recentCatch=null,this.hudDirty=!0),this.state==="waiting"&&r>=this.biteAtMs?(this.state="biting",this.triggerRing(this.bobberX,this.bobberZ),Un.playMagic(),this.hudDirty=!0):this.state==="biting"&&r>=this.biteExpireMs&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",(f=(c=this.o).onNotice)==null||f.call(c,"입질을 놓쳤어요! 다시 낚싯대를 던져 보세요."),this.hudDirty=!0);for(const m of this.waterfalls){m.phase+=e,m.sheetTex&&(m.sheetTex.offset.y=(m.sheetTex.offset.y+e*sh)%1),m.foamFlatTex&&(m.foamFlatTex.offset.x=(m.foamFlatTex.offset.x+e*.35)%1),m.foamWallTex&&(m.foamWallTex.offset.x=(m.foamWallTex.offset.x-e*.55+1)%1);const g=Math.sin(m.phase*7.5);m.foamWall.scale.set(1,.85+g*.18,1),m.foamFlat.scale.set(1,1,.9+Math.sin(m.phase*4.3)*.12),m.foamWallMat.opacity=.78+g*.14,m.foamFlatMat.opacity=.72+Math.sin(m.phase*5.1+1.3)*.12}if(this.state!=="idle"){const m=(r-this.castAtMs)/1e3,g=this.castWaterY,T=this.state==="biting"?g-.03+Math.sin(m*26)*.1:g+.08+Math.sin(m*3.5)*.03;this.bobberMesh.position.set(this.bobberX,T,this.bobberZ);const A=this.lineGeo.getAttribute("position");A.setXYZ(0,n,a+1.15,i),A.setXYZ(1,this.bobberX,T+.12,this.bobberZ),A.needsUpdate=!0}if(this.ringMesh.visible){this.ringAge+=e;const m=.65;if(this.ringAge>=m)this.ringMesh.visible=!1;else{const g=this.ringAge/m,T=.55+g*1.45;this.ringMesh.scale.set(T,T,1),this.ringMat.opacity=(1-g)*.85}}for(const m of this.floaters)m.age+=e;if(this.hudDirty||this.state==="biting"&&r-this.lastHudEmitMs>60){this.hudDirty=!1,this.lastHudEmitMs=r;const m=this.state==="biting"?Math.max(0,Math.min(100,(this.biteExpireMs-r)/Math.max(1,this.biteExpireMs-this.biteAtMs)*100)):0;(p=(v=this.o).onHudChange)==null||p.call(v,{state:this.state,nearWater:this.nearWater,biteRemainPct:m,recentCatch:this.recentCatch?{id:this.recentCatch.id,text:this.recentCatch.text,color:this.recentCatch.color}:null})}}projectOverlay(e,n,i){if(!this.disposed){if(this.state==="biting"){const a=e(this.bobberX,this.castWaterY+.72,this.bobberZ,n,i);a?(this.biteBadgeEl.style.display="block",this.biteBadgeEl.style.left=`${a.sx}px`,this.biteBadgeEl.style.top=`${a.sy}px`):this.biteBadgeEl.style.display="none"}else this.biteBadgeEl.style.display="none";for(let a=this.floaters.length-1;a>=0;a--){const r=this.floaters[a];if(r.age>=_r){r.el.remove(),this.floaters.splice(a,1);continue}const s=e(r.x,r.y+r.age*1.1,r.z,n,i);s?(r.el.style.display="block",r.el.style.left=`${s.sx}px`,r.el.style.top=`${s.sy}px`,r.el.style.opacity=`${Math.max(0,1-r.age/_r)}`):r.el.style.display="none"}}}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.sceneObjects)this.o.scene.remove(e);this.sceneObjects.length=0,this.waterMeshes.length=0,this.solidMeshes.length=0,this.waterfalls.length=0;for(const e of this.geometries)e.dispose();for(const e of this.materials)e.dispose();for(const e of this.textures)e.dispose();this.geometries.length=0,this.materials.length=0,this.textures.length=0,this.biteBadgeEl.remove();for(const e of this.floaters)e.el.remove();this.floaters=[]}}}class Xr extends Error{}const gr=6e3,ch=1500,Gi=1.5,Hi=1.2,Hn=.07,fh=Gi*2+Hn+.3,vr=Hi*2+Hn+.3,dh=1.25,uh=64/80,yn=236,Si={empty:14206875,mine:15781748,other:10992088},sn=t=>`${t.toLocaleString("ko-KR")}G`,Pn=t=>{const e=Math.max(0,Math.ceil(t/1e3));return e>=3600?`${Math.floor(e/3600)}시간 ${Math.floor(e%3600/60)}분`:`${Math.floor(e/60)}:${String(e%60).padStart(2,"0")}`};class hh{constructor(e){D(this,"o");D(this,"ownedGeos",[]);D(this,"ownedMats",[]);D(this,"textures",new Map);D(this,"materials",new Map);D(this,"frameMats");D(this,"groundGeo");D(this,"frameGeo");D(this,"cursor");D(this,"cursorMat");D(this,"plots",[]);D(this,"meshToTile",new Map);D(this,"interactive",[]);D(this,"panelEl");D(this,"state",null);D(this,"clockOffset",0);D(this,"selection",null);D(this,"selectedCrop","sun_wheat");D(this,"busy",!1);D(this,"fetching",!1);D(this,"refreshSeq",0);D(this,"mutationSeq",0);D(this,"rev",0);D(this,"plotJson",[]);D(this,"liveText","");D(this,"pollTimer",gr/1e3);D(this,"lastFetchAt",0);D(this,"failedOnce",!1);D(this,"panelKey","");D(this,"panelSize",{w:yn,h:140});D(this,"liveEl",null);D(this,"time",0);D(this,"disposed",!1);this.o=e,this.groundGeo=new Ct(Gi,Hi),this.groundGeo.rotateX(-Math.PI/2),this.frameGeo=new Ct(fh,vr),this.frameGeo.rotateX(-Math.PI/2),this.ownedGeos.push(this.groundGeo,this.frameGeo);const n=(i,a={})=>{const r=new ot({color:i,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,...a});return this.ownedMats.push(r),r};this.frameMats={empty:n(Si.empty),mine:n(Si.mine),other:n(Si.other)},this.cursorMat=n(16773800,{transparent:!0,opacity:.55,depthWrite:!1,polygonOffsetFactor:-3}),this.cursor=new Xe(this.groundGeo,this.cursorMat),this.cursor.visible=!1,this.cursor.scale.set(1.04,1,1.06),e.scene.add(this.cursor);for(const i of ii)this.plots.push(this.buildPlot(i.plotIndex,i.x,i.z));this.panelEl=document.createElement("div"),this.panelEl.className="ui-panel",this.panelEl.setAttribute("role","dialog"),this.panelEl.setAttribute("aria-label","농장 장부"),this.panelEl.style.cssText=`position:absolute;left:0;top:0;width:${yn}px;box-sizing:border-box;padding:10px 12px;pointer-events:auto;visibility:hidden;z-index:20;max-height:calc(100% - 24px);overflow-y:auto;overscroll-behavior:contain;font-family:Pretendard,sans-serif;color:var(--ui-text,#1E1E1E);display:flex;flex-direction:column;gap:8px;`,e.overlayEl.appendChild(this.panelEl),this.refresh()}ownPlots(){var e;return((e=this.state)==null?void 0:e.plots.filter(n=>n.isMine).map(n=>ii[n.plotIndex]))??[]}buildPlot(e,n,i){const a=new Xe(this.frameGeo,this.frameMats.empty);a.position.set(n,.015,i),this.o.scene.add(a);const r=[];for(let f=0;f<ki;f++){const v=f%2,p=f>>1,m=n+(v-.5)*(Gi+Hn),g=i+(p-.5)*(Hi+Hn),T="soil_untilled",A=new Xe(this.groundGeo,this.material(T));A.position.set(m,.03,g),this.o.scene.add(A);const u=new Xe(this.o.unitPlane,this.material("crop_growing"));u.position.set(m,0,g+.2),u.visible=!1,this.o.scene.add(u);const l={plotIndex:e,tileIndex:f,x:m,z:g,ground:A,crop:u,groundKey:T,cropKey:"",cropScale:1,phase:(e*7+f*3)%6.28,status:"untilled"};r.push(l),this.meshToTile.set(A,l),this.meshToTile.set(u,l),this.interactive.push(A,u)}const s=document.createElement("div");s.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:2px;";const o=document.createElement("span");o.style.cssText="padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;border:1px solid var(--ui-line-strong,#1E1E1E);";const c=document.createElement("span");return c.style.cssText="display:none;padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);",c.textContent="💧 물 필요",s.append(o,c),this.o.overlayEl.appendChild(s),{plotIndex:e,cx:n,cz:i,frame:a,tiles:r,badgeEl:s,ownerEl:o,waterEl:c,badgeKey:""}}material(e){const n=this.materials.get(e);if(n)return n;let i=this.textures.get(e);if(!i){const s=bs(e);s&&(this.textures.set(e,s),i=s)}const a=e.startsWith("crop_"),r=new ot({map:i??null,color:i?16777215:9071168,alphaTest:a?.35:0,side:a?ct:en,polygonOffset:!a,polygonOffsetFactor:-2,polygonOffsetUnits:-2});return this.materials.set(e,r),this.ownedMats.push(r),r}async refresh(){var i,a;if(this.fetching||this.disposed)return;this.fetching=!0,this.lastFetchAt=performance.now();const e=++this.refreshSeq,n=this.mutationSeq;try{const r=await this.o.backend.fetchState();if(this.disposed)return;if(e!==this.refreshSeq||n!==this.mutationSeq){this.pollTimer=Math.min(this.pollTimer,.5);return}this.failedOnce=!1,this.state=r,this.clockOffset=r.serverNow-Date.now(),this.applyState()}catch(r){!this.failedOnce&&!this.disposed&&((a=(i=this.o).onNotice)==null||a.call(i,r instanceof Error?r.message:"농장 정보를 불러오지 못했어요.")),this.failedOnce=!0}finally{this.fetching=!1}}now(){return Date.now()+this.clockOffset}applyState(){if(this.state){for(const e of this.state.plots)this.applyPlot(e);this.renderPanel()}}plotState(e){var n;return(n=this.state)==null?void 0:n.plots[e]}applyPlot(e){const n=this.plots[e.plotIndex];if(!n||!this.state)return;this.state.plots[e.plotIndex]=e;const i=JSON.stringify(e);i!==this.plotJson[e.plotIndex]&&(this.plotJson[e.plotIndex]=i,this.rev++),n.frame.material=e.isMine?this.frameMats.mine:e.ownerNickname?this.frameMats.other:this.frameMats.empty;let a=!1;for(const c of e.tiles){const f=n.tiles[c.tileIndex];if(!f)continue;f.status=c.status;const v=c.status==="untilled"?"soil_untilled":"soil_tilled";if(v!==f.groundKey&&(f.groundKey=v,f.ground.material=this.material(v)),(c.status==="growing"||c.status==="needs_water"||c.status==="withered"||c.status==="ready")&&hn(c.cropId)){const g=`${c.status==="withered"?"crop_withered":c.status==="ready"?"crop_ready":c.status==="needs_water"?"crop_needs_water":"crop_growing"}:${c.cropId}`;g!==f.cropKey&&(f.cropKey=g,f.crop.material=this.material(g));const T=c.totalStages>1?c.stage/(c.totalStages-1):1;f.cropScale=c.status==="ready"||c.status==="withered"?1:.55+.4*T,f.crop.visible=!0}else f.cropKey="",f.crop.visible=!1;c.status==="needs_water"&&(a=!0)}const r=this.state.nextPlotPrice,s=e.isMine?"내 밭":e.ownerNickname??`빈 땅 · ${r===null?"구매 한도":sn(r)}`,o=`${s}|${e.isMine}|${e.ownerNickname===null}|${a}`;if(o!==n.badgeKey){n.badgeKey=o,n.ownerEl.textContent=s;const c=e.isMine;n.ownerEl.style.background=c?"var(--ui-text,#1E1E1E)":"var(--ui-panel-solid,#F4F1EA)",n.ownerEl.style.color=c?"var(--ui-panel-solid,#F4F1EA)":"var(--ui-text,#1E1E1E)",n.waterEl.style.display=a?"block":"none"}}getInteractiveMeshes(){return this.interactive}pick(e){const n=e.intersectObjects(this.interactive,!1);for(const i of n){if(!i.object.visible)continue;const a=this.meshToTile.get(i.object);if(a)return{plotIndex:a.plotIndex,tileIndex:a.tileIndex,distance:i.distance}}return null}select(e,n){var r;const i=(r=this.plots[e])==null?void 0:r.tiles[n];this.selection={plotIndex:e,tileIndex:n},i&&(this.cursor.position.set(i.x,.05,i.z),this.cursor.visible=!0),this.renderPanel(!0);const a=ii[e];return{x:(i==null?void 0:i.x)??0,z:((a==null?void 0:a.z)??0)+(i&&a&&i.z<a.z?-2:2)}}closePanel(){this.selection&&(this.selection=null,this.cursor.visible=!1,this.panelKey="",this.panelEl.style.visibility="hidden")}async run(e,n,i){var a,r,s,o,c,f,v;if(!(this.busy||this.disposed||((r=(a=this.o).mayAct)==null?void 0:r.call(a))===!1)){this.busy=!0,this.mutationSeq++,this.renderPanel();try{const p=e==="buy"&&((s=this.state)==null?void 0:s.nextPlotPrice)!=null?{...n,expectedPrice:this.state.nextPlotPrice}:n,m=await this.o.backend.act(e,p);if(this.disposed)return;if(this.mutationSeq++,this.state&&m.myPlotCount!==void 0){this.state.myPlotCount=m.myPlotCount,this.state.nextPlotPrice=m.nextPlotPrice??null,this.rev++;for(const g of this.state.plots)this.applyPlot(g)}this.applyPlot(m.plot),(c=(o=this.o).onNotice)==null||c.call(o,i(m))}catch(p){if(this.disposed)return;this.mutationSeq++,(v=(f=this.o).onNotice)==null||v.call(f,p instanceof Xr||p instanceof Error?p.message:"농장 일을 처리하지 못했어요."),this.refresh()}finally{this.busy=!1,this.disposed||this.renderPanel()}}}btn(e,n,i,a=!1){const r=document.createElement("button");return r.type="button",r.className=n==="cta"?"ui-btn-point":"ui-btn-sub",r.textContent=e,r.disabled=a||this.busy,r.style.cssText="min-height:44px;min-width:44px;width:100%;font-size:14px;",r.addEventListener("click",i),r}line(e,n=!1){const i=document.createElement("div");return i.textContent=e,i.style.cssText=`font-size:${n?15:13}px;font-weight:${n?800:500};line-height:1.35;`,i}renderPanel(e=!1){const n=this.selection,i=n?this.plotState(n.plotIndex):void 0;if(!n||!i||!this.state){this.panelEl.style.visibility="hidden";return}const a=i.tiles[n.tileIndex],r=this.o.host.getProfile().gold??0,s=jt(ln(this.o.host.getProfile())).farming.level,o=`${this.rev}|${n.plotIndex}.${n.tileIndex}|${r}|${this.busy}|${this.selectedCrop}`;if(!e&&o===this.panelKey)return;this.panelKey=o,this.liveEl=null,this.liveText="";const c=[],f=i.isMine?`내 농장 ${n.plotIndex+1}번 · ${n.tileIndex+1}칸`:i.ownerNickname?`${i.ownerNickname} 님의 농장`:`빈 땅 ${n.plotIndex+1}번`;c.push(this.line(f,!0));const v=g=>{const T=this.line(g());this.liveEl={el:T,text:g},c.push(T)},p=g=>g===null?0:g-this.now();if(!i.isMine&&!i.ownerNickname){const g=this.state.nextPlotPrice;c.push(this.line(`내 부지 ${this.state.myPlotCount}/${cn}`)),g===null?c.push(this.line("부지를 모두 가졌어요.")):(c.push(this.line(`다음 부지 가격 ${sn(g)} · 보유 ${sn(r)}`)),c.push(this.btn(`땅 구매 (${sn(g)})`,"cta",()=>void this.run("buy",{plotIndex:n.plotIndex},()=>`${n.plotIndex+1}번 부지를 샀어요.`),r<g)))}else if(i.isMine&&a){const g=hn(a.cropId)?$t[a.cropId]:null,T=La[a.grade]??La[0],A=`밭 등급 ${T.name}`;switch(a.status){case"untilled":case"withered":{a.status==="withered"&&c.push(this.line("작물이 시들었어요. 다시 갈아 주세요.")),c.push(this.line(T.pityCap>0?`${A} · 실패 ${a.failCount??0}/${T.pityCap}`:`${A} · 최고 등급`)),c.push(this.btn("개간하기","cta",()=>void this.run("till",{plotIndex:n.plotIndex,tileIndex:n.tileIndex},()=>"밭을 갈았어요.")));break}case"tilled":{c.push(this.line(A));const u=document.createElement("div");u.style.cssText="display:flex;flex-direction:column;gap:4px;";for(const w of Gs){const x=$t[w],M=this.btn(`${x.name} ${sn(Ni(w,s))}`,"sub",()=>{this.selectedCrop=w,this.renderPanel(!0)});M.setAttribute("aria-pressed",String(w===this.selectedCrop)),M.style.minHeight="44px",w===this.selectedCrop&&(M.style.borderColor="var(--ui-text,#1E1E1E)"),w===this.selectedCrop&&(M.style.fontWeight="800"),u.appendChild(M)}c.push(u);const l=$t[this.selectedCrop];c.push(this.btn("심기","cta",()=>void this.run("plant",{plotIndex:n.plotIndex,tileIndex:n.tileIndex,cropId:l.id},()=>`${l.name}을(를) 심었어요.`),r<Ni(l.id,s)));break}case"growing":c.push(this.line(`${(g==null?void 0:g.name)??"작물"} · 성장 ${a.stage+1}/${a.totalStages}`)),v(()=>a.stage+1>=a.totalStages?`수확까지 ${Pn(p(a.readyAtMs))}`:`다음 단계까지 ${Pn(p(a.nextEventAtMs))}`);break;case"needs_water":c.push(this.line(`${(g==null?void 0:g.name)??"작물"} · 물이 필요해요`)),v(()=>`시들기까지 ${Pn(p(a.witherAtMs))}`),c.push(this.btn("물주기","cta",()=>void this.run("water",{plotIndex:n.plotIndex,tileIndex:n.tileIndex},()=>"물을 줬어요.")));break;case"ready":{const u=a.cropId?Fr(a.cropId,a.grade):0,l=a.cropId?Or(a.cropId,a.grade):0,w=(Br(s)*100).toFixed(1);c.push(this.line(`${(g==null?void 0:g.name)??"작물"} 수확 가능 · ${A}`)),c.push(this.line(`예상 수확 ×${u} · 농사 EXP +${l} · 풍작 ${w}%`)),c.push(this.btn("수확하기","cta",()=>void this.run("harvest",{plotIndex:n.plotIndex,tileIndex:n.tileIndex},x=>{var P,U;const M=((P=x.harvest)==null?void 0:P.amount)??u,O=((U=x.harvest)==null?void 0:U.bonus)??0;return O>0?`풍작! ${(g==null?void 0:g.name)??"작물"} ×${M}(+${O})을(를) 거뒀어요.`:`${(g==null?void 0:g.name)??"작물"} ×${M}을(를) 거뒀어요.`})));break}}}else if(a){const g=hn(a.cropId)?$t[a.cropId]:null;if(a.status==="needs_water")c.push(this.line(`${(g==null?void 0:g.name)??"작물"}이(가) 목말라요.`)),v(()=>`시들기까지 ${Pn(p(a.witherAtMs))}`),c.push(this.btn(`물주기 도와주기 (+${Fi} 농사 EXP)`,"cta",()=>void this.run("water",{plotIndex:n.plotIndex,tileIndex:n.tileIndex},T=>T.helperExp?`물을 줬어요. 농사 EXP +${T.helperExp}`:"물을 줬어요. (잠시 후에 다시 도우면 EXP를 받아요)")));else{const T=a.status==="growing"?`${(g==null?void 0:g.name)??"작물"}이(가) 자라는 중이에요.`:a.status==="ready"?`${(g==null?void 0:g.name)??"작물"}이(가) 다 익었어요.`:a.status==="withered"?"작물이 시들었어요.":"비어 있는 밭이에요.";c.push(this.line(T)),c.push(this.line("수확은 밭 주인만 할 수 있어요."))}}const m=this.btn("닫기","sub",()=>this.closePanel());m.style.minHeight="44px",c.push(m),this.panelEl.replaceChildren(...c),this.panelSize={w:yn,h:0}}update(e){if(this.disposed)return;this.time+=e,this.pollTimer-=e;const n=performance.now()-this.lastFetchAt;let i=this.pollTimer<=0;if(!i&&this.state&&n>ch){const a=this.now();i=this.state.plots.some(r=>r.tiles.some(s=>s.nextEventAtMs!==null&&s.nextEventAtMs<=a))}i&&!this.busy&&!this.fetching&&!document.hidden?(this.pollTimer=gr/1e3,this.refresh()):this.pollTimer<=0&&(this.pollTimer=1);for(const a of this.plots)for(const r of a.tiles){if(!r.crop.visible)continue;const s=r.status==="needs_water"?Math.sin(this.time*6+r.phase)*.03:0,o=r.status==="ready"?1+Math.sin(this.time*3+r.phase)*.035:1,c=dh*r.cropScale*o;r.crop.scale.set(c*uh*(1+s),c,1)}if(this.cursor.visible&&(this.cursorMat.opacity=.4+Math.sin(this.time*5)*.15),this.liveEl){const a=this.liveEl.text();a!==this.liveText&&(this.liveText=a,this.liveEl.el.textContent=a)}this.selection&&this.renderPanel()}projectOverlay(e,n,i){var p;if(this.disposed)return;for(const m of this.plots){const g=e(m.cx,.15,m.cz-vr/2-.05,n,i);if(!g||!this.state){m.badgeEl.style.visibility="hidden";continue}m.badgeEl.style.visibility="visible",m.badgeEl.style.transform=`translate(${g.sx.toFixed(1)}px,${g.sy.toFixed(1)}px) translate(-50%,-100%)`}const a=this.selection,r=a?(p=this.plots[a.plotIndex])==null?void 0:p.tiles[a.tileIndex]:null;if(!a||!r||!this.panelKey)return;const s=e(r.x,1.6,r.z,n,i);if(!s){this.panelEl.style.visibility="hidden";return}const o=this.panelEl.offsetWidth||yn,c=this.panelEl.offsetHeight||this.panelSize.h||140,f=Math.max(8,Math.min(n-o-8,s.sx-o/2)),v=Math.max(8,Math.min(i-c-8,s.sy-c-10));this.panelEl.style.visibility="visible",this.panelEl.style.transform=`translate(${f.toFixed(0)}px,${v.toFixed(0)}px)`}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.plots){this.o.scene.remove(e.frame);for(const n of e.tiles)this.o.scene.remove(n.ground),this.o.scene.remove(n.crop);e.badgeEl.remove()}this.o.scene.remove(this.cursor),this.panelEl.remove();for(const e of this.ownedGeos)e.dispose();for(const e of this.ownedMats)e.dispose();for(const e of this.textures.values())e.dispose();this.textures.clear(),this.materials.clear(),this.meshToTile.clear(),this.interactive.length=0,this.plots.length=0}}}const Yr="moratorium_farm_demo_v1",ph="이웃 농부 보리",mh=1,dn=()=>({tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0,grade:0,failCount:0}),Wi=()=>({owner:null,lastActionAt:0,tiles:Array.from({length:ki},dn)});function _h(t){const e=Array.from({length:Oi},Wi);return e[mh]={owner:"npc",lastActionAt:t,tiles:[{...dn(),tilled:!0,cropId:"sun_wheat",plantedAt:t-36e5,grade:1},{...dn(),tilled:!0,cropId:"amber_carrot",plantedAt:t-36e5},{...dn(),tilled:!0},dn()]},e}const gh=t=>Array.isArray(t==null?void 0:t.tiles)&&t.tiles.length===ki;function vh(t){try{const e=JSON.parse(localStorage.getItem(Yr)??"null");if(Array.isArray(e)&&e.length>0&&e.length<=Oi&&e.every(gh))return[...e,...Array.from({length:Oi-e.length},Wi)]}catch{}return _h(t)}function Eh(t){let e=vh(Date.now());const n=()=>{try{localStorage.setItem(Yr,JSON.stringify(e))}catch{}},i=()=>e.filter(c=>c.owner==="me").length,a=(c=t.getProfile())=>jt(ln(c)).farming.level,r=(c,f)=>{const v=e[c],p=v.owner==="me";return{plotIndex:c,ownerNickname:v.owner==="npc"?ph:v.owner==="me"?t.getProfile().nickname:null,isMine:p,tiles:v.tiles.map((m,g)=>({tileIndex:g,grade:m.grade,cropId:m.cropId,...Da(m,f),...p?{failCount:m.failCount}:{}}))}},s=c=>{const f=i();return{serverNow:c,myPlotCount:f,nextPlotPrice:f<cn?ai[f]:null,plots:e.map((v,p)=>r(p,c))}},o=c=>new Xr(c);return{async fetchState(){return s(Date.now())},async act(c,f){var w;const v=Date.now(),p=e[f.plotIndex];if(!p)throw o("그런 농장 부지는 없습니다.");const m=t.getProfile().gold??0,g=f.tileIndex===void 0?void 0:p.tiles[f.tileIndex],T=g?Da(g,v).status:null;let A,u;if(c==="buy"){if(p.owner)throw o("이미 다른 분이 산 부지입니다.");const x=i();if(x>=cn)throw o(`농장 부지는 최대 ${cn}곳까지 살 수 있어요.`);const M=ai[x];if(f.expectedPrice!==void 0&&f.expectedPrice!==M)throw o("부지 가격이 바뀌었어요. 다시 확인해 주세요.");if(m<M)throw o("골드가 부족합니다.");e[f.plotIndex]={...Wi(),owner:"me",lastActionAt:v},t.patchProfile(O=>({...O,gold:(O.gold??0)-M}))}else{if(!g)throw o("그런 밭은 없습니다.");const x=p.owner==="me";if(c==="water"){if(!p.owner)throw o("주인이 없는 부지예요.");if(T!=="needs_water")throw o("지금은 물이 필요하지 않아요.");g.lastWateredAt=v,g.waterCount+=1,x?p.lastActionAt=v:(A=Fi,t.patchProfile(M=>{const O=ln(M);return{...O,lifeLicenses:Ia(jt(O),"farming",Fi).licenses}}))}else{if(!x)throw o("내 농장 부지가 아닙니다.");if(p.lastActionAt=v,c==="till"){if(T!=="untilled"&&T!=="withered")throw o("이미 갈아 둔 밭이에요.");const M=Hs(g.grade,g.failCount,Math.random,Vs(a()));Object.assign(g,{tilled:!0,grade:M.grade,failCount:M.failCount,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0})}else if(c==="plant"){if(!hn(f.cropId))throw o("심을 수 없는 작물입니다.");const M=$t[f.cropId];if(T!=="tilled")throw o("먼저 밭을 갈아야 해요.");const O=Ni(M.id,a());if(m<O)throw o("골드가 부족합니다.");Object.assign(g,{cropId:M.id,plantedAt:v,lastWateredAt:null,waterCount:0}),t.patchProfile(P=>({...P,gold:(P.gold??0)-O}))}else{if(T!=="ready"||!hn(g.cropId))throw o("아직 수확할 수 없어요.");const M=$t[g.cropId],O=Fr(M.id,g.grade),P=ln(t.getProfile()),U=((w=P.lifeMaterials)==null?void 0:w[M.materialId])??0;if(U+O>xn)throw o(`재료 보유 상한(${xn.toLocaleString("en-US")})을 초과해 수확할 수 없습니다.`);const V=Math.random()<Br(a(P))?ks(O):0,E=Math.min(xn,U+O+V)-U,_=Or(M.id,g.grade);u={amount:E,bonus:E-O,exp:_},Object.assign(g,{tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0}),t.patchProfile(R=>{var z;const H=ln(R),G=((z=H.lifeMaterials)==null?void 0:z[M.materialId])??0;return{...H,lifeLicenses:Ia(jt(H),"farming",_).licenses,lifeMaterials:{...H.lifeMaterials,[M.materialId]:Math.min(xn,G+E)}}})}}}n();const l=i();return{plot:r(f.plotIndex,v),helperExp:A,harvest:u,...c==="buy"?{myPlotCount:l,nextPlotPrice:l<cn?ai[l]:null}:{}}}}}const Sh=new Set(["reed","fern","flowers","sun","apple"]),Mh={wave:{frames:["hello1","hello2","hello3","hello2"],fps:8},heart:{frames:["heart"],fps:1},sit:{frames:["sit"],fps:1}},Mi=["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"],xh=4.2,Th=t=>t==="sit"?1/0:xh,Ah=new xr(new De(0,1,0),0),bh=2.65,Rh=512/768,Ch=2.25,wh=64/96,yh=16,Ph=150,xi=90,Lh=96;class Fh{constructor(e,n,i="solaris_plaza"){D(this,"host");D(this,"opts");D(this,"map");D(this,"placeSeq");D(this,"renderer");D(this,"scene");D(this,"camera");D(this,"unitPlane");D(this,"shadowGeo");D(this,"shadowMat");D(this,"ownedGeometries",[]);D(this,"ownedMaterials",[]);D(this,"ownedTextures",[]);D(this,"alphaMasks",new Map);D(this,"customTextures",null);D(this,"raycaster",new Rs);D(this,"pointerNdc",new dt);D(this,"projVec",new De);D(this,"props",[]);D(this,"interactiveMeshes",[]);D(this,"walkableMeshes",[]);D(this,"terrainSolidMeshes",[]);D(this,"hitTargets",new Map);D(this,"actors",new Map);D(this,"actorSnapshots",new Map);D(this,"renderFailedIds",new Set);D(this,"blockedIds",new Set);D(this,"selfActor");D(this,"mineCtrl",null);D(this,"mineAlphaTextures",[]);D(this,"fishingCtrl",null);D(this,"farmCtrl",null);D(this,"latestProfile");D(this,"selfLifeLevel",1);D(this,"portalGlowMesh",null);D(this,"portalPulse",0);D(this,"sunMesh",null);D(this,"handGroup",null);D(this,"sunsetActive",!1);D(this,"sunsetElapsed",0);D(this,"manualLighting","day");D(this,"activeTint",new Ke(16777215));D(this,"skyColor",new Ke(7648238));D(this,"fog");D(this,"overlayEl",null);D(this,"keys",new Set);D(this,"clickTarget",null);D(this,"route",[]);D(this,"walkGoal",{x:0,z:0});D(this,"replans",0);D(this,"heldThrough",new Set);D(this,"floors",null);D(this,"fadeEl",null);D(this,"minimapBase",null);D(this,"minimapFloor",-1);D(this,"fieldTime",0);D(this,"inputPaused",!1);D(this,"camTargetX",0);D(this,"camTargetY",0);D(this,"camTargetZ",0);D(this,"camDist");D(this,"camTargetDist");D(this,"camPitchDeg");D(this,"camLookY");D(this,"syncTimer",0);D(this,"lastSyncedWire",{x:0,z:0});D(this,"pendingMoves",[]);D(this,"pendingCorrection",null);D(this,"lastTimeMs",0);D(this,"rafId",0);D(this,"destroyed",!1);D(this,"disposed",!1);D(this,"contextLost",!1);D(this,"contextLostTimer",0);D(this,"consecutiveFrameErrors",0);D(this,"lastResize",{w:0,h:0,dpr:0});D(this,"pointerDownPos",null);D(this,"activePointers",new Map);D(this,"primaryPointerId",null);D(this,"pinchActive",!1);D(this,"pinchIds",null);D(this,"pinchStartSpan",0);D(this,"pinchStartCamDist",0);D(this,"suppressNextTap",!1);D(this,"onKeyDownBound");D(this,"onKeyUpBound");D(this,"onBlurBound");D(this,"onVisibilityBound");D(this,"onPointerDownBound");D(this,"onPointerUpBound");D(this,"onPointerMoveBound");D(this,"onPointerCancelBound");D(this,"onGestureStartBound");D(this,"onWheelBound");D(this,"onContextLostBound");D(this,"onContextRestoredBound");D(this,"loop",e=>{var i,a;if(this.destroyed||(this.rafId=window.requestAnimationFrame(this.loop),this.contextLost))return;const n=Math.min(.05,Math.max(.001,(e-this.lastTimeMs)/1e3));this.lastTimeMs=e;try{this.update(n),this.renderer.render(this.scene,this.camera),this.projectOverlay(),this.consecutiveFrameErrors=0}catch(r){this.consecutiveFrameErrors++,console.error("[field25d] frame error",r),this.consecutiveFrameErrors>=3&&(this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),(a=(i=this.opts).onContextLost)==null||a.call(i))}});this.host=e,this.opts=n,this.latestProfile=n.profile,this.map=zs[i],this.placeSeq=n.placeSeq??0;const a=Ua(this.map.camera,this.map.camera.defaultDist);this.camDist=a.dist,this.camTargetDist=a.dist,this.camPitchDeg=a.pitchDeg,this.camLookY=a.lookY,this.blockedIds=new Set(n.profile.blockedIds??[]),this.skyColor.setHex(this.map.lighting.day.sky),this.selfLifeLevel=jt(n.profile)[this.lifeSkill].level,this.onKeyDownBound=this.handleKeyDown.bind(this),this.onKeyUpBound=this.handleKeyUp.bind(this),this.onBlurBound=()=>this.clearHeldInput(),this.onVisibilityBound=()=>{document.hidden?(this.clearHeldInput(),window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0):this.contextLost&&this.scheduleContextLostFallback()},this.onPointerDownBound=this.handlePointerDown.bind(this),this.onPointerUpBound=this.handlePointerUp.bind(this),this.onPointerMoveBound=this.handlePointerMove.bind(this),this.onPointerCancelBound=this.handlePointerCancel.bind(this),this.onGestureStartBound=r=>r.preventDefault(),this.onWheelBound=this.handleWheel.bind(this),this.onContextLostBound=r=>{r.preventDefault(),this.contextLost=!0,this.scheduleContextLostFallback()},this.onContextRestoredBound=()=>{this.contextLost=!1,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,this.lastTimeMs=performance.now()}}get lifeSkill(){return this.map.mining?this.map.mining.activity??"mining":this.map.fishing?"fishing":"farming"}getEffectiveDpr(){var n;const e=typeof window<"u"&&(((n=window.matchMedia)==null?void 0:n.call(window,"(pointer: coarse)").matches)||window.innerWidth<=820);return Math.min(window.devicePixelRatio||1,e?1.5:2)}scheduleContextLostFallback(){window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,!(this.destroyed||!this.contextLost||document.hidden)&&(this.contextLostTimer=window.setTimeout(()=>{var e,n;!this.destroyed&&this.contextLost&&!document.hidden&&((n=(e=this.opts).onContextLost)==null||n.call(e))},1e4))}async init(){var c;const e=Math.max(1,this.host.clientWidth||1280),n=Math.max(1,this.host.clientHeight||720),i=this.getEffectiveDpr(),a=new ku({antialias:!0,alpha:!1,powerPreference:"high-performance"});a.setPixelRatio(i),a.setSize(e,n,!1),this.lastResize={w:e,h:n,dpr:i},a.outputColorSpace=Lt,a.localClippingEnabled=!0,a.domElement.style.cssText="display:block;width:100%;height:100%;touch-action:none;",a.domElement.style.cursor=on.default,this.renderer=a;const{lighting:r}=this.map;if(this.scene=new Cs,this.scene.background=this.skyColor.clone(),this.fog=new ws(r.day.fog,r.fogNear,r.fogFar),this.scene.fog=this.fog,this.camera=new un(this.map.camera.fov,e/n,.2,220),this.unitPlane=new Ct(1,1),this.unitPlane.translate(0,.5,0),this.ownedGeometries.push(this.unitPlane),this.shadowGeo=new ni(1,20),this.shadowGeo.rotateX(-Math.PI/2),this.ownedGeometries.push(this.shadowGeo),this.shadowMat=new ot({color:2503250,transparent:!0,opacity:.24,depthWrite:!1}),this.ownedMaterials.push(this.shadowMat),this.destroyed){this.disposeResources();return}this.host.innerHTML="",this.host.appendChild(a.domElement);const s=document.createElement("div");if(s.setAttribute("data-plaza-text-overlay","true"),s.style.cssText="position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:10;user-select:none;",this.host.appendChild(s),this.overlayEl=s,this.map.layout){const f=document.createElement("div");f.className="field-vignette",this.fadeEl=document.createElement("div"),this.fadeEl.className="field-warp-fade",s.append(f,this.fadeEl);const v=window.matchMedia("(pointer: coarse)").matches;this.floors=new ys(this.scene,this.map.layout,this.map.id,s,v,(p,m)=>Tt(this.map,p,m),(p,m)=>{var g,T;this.inputPaused||((g=this.mineCtrl)==null||g.cancelMining(),(T=this.fishingCtrl)==null||T.cancel(),this.walkTo(p,m))})}if(this.buildSkyAndHand(),await Promise.all([this.buildFloorAndBackdrop(),this.buildProps(),this.loadCustomSprites()]),this.destroyed){this.disposeResources();return}if(this.buildSelfActor(this.opts.profile),this.pendingCorrection){const f=this.pendingCorrection;this.pendingCorrection=null,this.applyServerPosition(f)}if(this.syncFloor(),this.camTargetX=this.selfActor.x,this.camTargetY=Tt(this.map,this.selfActor.x,this.selfActor.z),this.camTargetZ=this.selfActor.z,this.updateCamera(1),this.map.mining&&this.overlayEl){this.mineCtrl=new Ps({scene:this.scene,unitPlane:this.unitPlane,shadowGeo:this.shadowGeo,shadowMat:this.shadowMat,overlayEl:this.overlayEl,map:this.map,cfg:this.map.mining,initialLifeLevel:this.selfLifeLevel,onNodeSprite:f=>this.maskNodeSprite(f),onHudChange:f=>{var v,p;return(p=(v=this.opts).onMiningHudChange)==null?void 0:p.call(v,f)},onLootCollected:f=>{var v,p;return(p=(v=this.opts).onMiningLoot)==null?void 0:p.call(v,f)},onExpGain:f=>{var v,p;return(p=(v=this.opts).onLifeExp)==null?void 0:p.call(v,this.lifeSkill,f)},onNotice:f=>{var v,p;return(p=(v=this.opts).onFieldNotice)==null?void 0:p.call(v,f)}});for(const f of this.mineCtrl.getVeinTextures())this.maskNodeSprite(f)}if(this.map.fishing&&this.overlayEl&&(this.fishingCtrl=new lh({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,map:this.map,cfg:this.map.fishing,initialLifeLevel:this.selfLifeLevel,mayFish:()=>this.opts.mayGather(),onHudChange:f=>{var v,p;return(p=(v=this.opts).onFishingHudChange)==null?void 0:p.call(v,f)},onLootCollected:f=>{var v,p;return(p=(v=this.opts).onMiningLoot)==null?void 0:p.call(v,f)},onExpGain:f=>{var v,p;return(p=(v=this.opts).onLifeExp)==null?void 0:p.call(v,this.lifeSkill,f)},onNotice:f=>{var v,p;return(p=(v=this.opts).onFieldNotice)==null?void 0:p.call(v,f)}}),(c=this.floors)!=null&&c.current&&this.fishingCtrl.setWaterSurfaces(this.floors.current.water)),this.map.id==="solaris_farm"&&this.overlayEl){const f=this.opts.farm??{getProfile:()=>this.latestProfile,patchProfile:()=>{}};this.farmCtrl=new hh({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,backend:f.remote??Eh({getProfile:()=>this.latestProfile,patchProfile:v=>f.patchProfile(v)}),host:{getProfile:()=>this.latestProfile},mayAct:f.mayAct,onNotice:v=>{var p,m;return(m=(p=this.opts).onFieldNotice)==null?void 0:m.call(p,v)}})}for(const f of this.map.npcs){const v=Ws.find(p=>p.id===f.id);v&&this.upsertActor({...v,x:f.x,y:f.z,facing:f.facing})}window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("keyup",this.onKeyUpBound),window.addEventListener("blur",this.onBlurBound),document.addEventListener("visibilitychange",this.onVisibilityBound);const o=a.domElement;o.addEventListener("pointerdown",this.onPointerDownBound),window.addEventListener("pointermove",this.onPointerMoveBound),window.addEventListener("pointerup",this.onPointerUpBound),window.addEventListener("pointercancel",this.onPointerCancelBound),o.addEventListener("lostpointercapture",this.onPointerCancelBound),o.addEventListener("gesturestart",this.onGestureStartBound,{passive:!1}),o.addEventListener("gesturechange",this.onGestureStartBound,{passive:!1}),o.addEventListener("wheel",this.onWheelBound,{passive:!1}),o.addEventListener("webglcontextlost",this.onContextLostBound),o.addEventListener("webglcontextrestored",this.onContextRestoredBound),this.lastTimeMs=performance.now(),this.rafId=window.requestAnimationFrame(this.loop)}async loadTexture(e,n=!1){if(e.startsWith("procedural:")){const i=Ls(e.slice(11));if(!i)return console.warn(`[field25d] unknown procedural texture: ${e}`),null;i.colorSpace=Lt,i.magFilter=n?bt:Et,i.minFilter=n?bt:Et,this.ownedTextures.push(i);const a=this.buildAlphaMask(i);return a&&this.alphaMasks.set(i,a),i}return new Promise(i=>{let a=!1;window.setTimeout(()=>{a=!0,i(null)},Xs),new Ds().load(Ys(e),s=>{if(this.destroyed||a){s.dispose(),i(null);return}s.colorSpace=Lt,s.magFilter=n?bt:Et,s.minFilter=n?Kt:bt,this.ownedTextures.push(s);const o=this.buildAlphaMask(s);o&&this.alphaMasks.set(s,o),i(s)},void 0,()=>{console.warn(`[field25d] failed to load texture: ${e}`),i(null)})})}buildAlphaMask(e){try{const n=e.image,i=(n==null?void 0:n.naturalWidth)||(n==null?void 0:n.width)||0,a=(n==null?void 0:n.naturalHeight)||(n==null?void 0:n.height)||0;if(!(i>0&&a>0))return null;const r=Math.min(1,Lh/Math.max(i,a)),s=Math.max(1,Math.round(i*r)),o=Math.max(1,Math.round(a*r)),c=document.createElement("canvas");c.width=s,c.height=o;const f=c.getContext("2d",{willReadFrequently:!0});if(!f)return null;f.drawImage(n,0,0,s,o);const v=f.getImageData(0,0,s,o).data,p=new Uint8Array(s*o);for(let m=0;m<p.length;m++)p[m]=v[m*4+3];return{w:s,h:o,alpha:p}}catch{return null}}async loadCustomSprites(){const e=Object.keys(Js),n=await Promise.all(e.map(i=>this.loadTexture(Ks(i),!0)));this.destroyed||n.every(i=>i!==null)&&(this.customTextures=Object.fromEntries(e.map((i,a)=>[i,n[a]])))}buildSkyAndHand(){if(!this.map.lighting.hasSunsetHand)return;const e=this.map.lighting.sunPos??{x:1.5,y:22,z:-46},n=new ni(4.2,32),i=new ot({color:16774084,fog:!1,depthWrite:!1});this.ownedGeometries.push(n),this.ownedMaterials.push(i);const a=new Xe(n,i);a.position.set(e.x,e.y,e.z),this.scene.add(a),this.sunMesh=a;const r=new qt,s=new ot({color:1448236,transparent:!0,opacity:.94,fog:!1}),o=new ot({color:15777872,transparent:!0,opacity:.72,fog:!1});this.ownedMaterials.push(s,o);const c=(v,p,m,g,T,A,u=0)=>{const l=new Ct(v,p);this.ownedGeometries.push(l);const w=new Xe(l,A);w.position.set(m,g,T),w.rotation.z=u,r.add(w)};c(5.6,12,0,10,0,s),c(5.9,12,0,10,-.05,o),c(7.8,5.4,0,2.2,.05,s),c(8.1,5.7,0,2.2,-.05,o);const f=[[-3.1,-2.5,.2],[-1.55,-3.2,.08],[0,-3.5,0],[1.55,-3.1,-.08],[3.1,-2.2,-.2]];for(const[v,p,m]of f)c(1.15,5,v,p,.05,s,m),c(1.3,5.15,v,p,-.05,o,m);r.position.set(e.x,e.y+20,e.z+1),r.visible=!1,this.scene.add(r),this.handGroup=r}async buildFloorAndBackdrop(){if(this.map.layout)return;const{floor:e,backdrop:n}=this.map,i=new Ct(e.width,e.depth);i.rotateX(-Math.PI/2),this.ownedGeometries.push(i);const a=await this.loadTexture(e.texture,!1);if(this.destroyed)return;a&&(a.wrapS=e.mirrored?Ti:gn,a.wrapT=e.mirrored?Ti:gn,a.repeat.set(e.repeatX,e.repeatZ),a.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy()));const r=new ot({map:a??void 0,color:a?16777215:15195334});this.ownedMaterials.push(r);const s=new Xe(i,r);this.scene.add(s),this.walkableMeshes.push(s);const o=await this.loadTexture(n.texture,!0);if(!this.destroyed&&o){const c=new ot({map:o,transparent:!0,alphaTest:.05,depthWrite:!1});this.ownedMaterials.push(c);const f=new Xe(this.unitPlane,c);f.scale.set(n.width,n.height,1),f.position.set(0,-.05,n.z),this.scene.add(f)}}wallDistance(e=!1){const n=e?[...this.walkableMeshes,...this.terrainSolidMeshes]:this.terrainSolidMeshes,i=this.raycaster.intersectObjects(n,!1).find(a=>{var r;return a.object.visible&&!((r=this.floors)!=null&&r.seesThrough(a.point,this.camera.position))});return(i==null?void 0:i.distance)??1/0}maskNodeSprite(e){const n=this.buildAlphaMask(e);n&&(this.alphaMasks.set(e,n),this.mineAlphaTextures.push(e))}async buildProps(){var i;const e=Array.from(new Set(this.map.props.map(a=>a.tex))),n=new Map;if(await Promise.all(e.map(async a=>{const r=await this.loadTexture(a,!1);r&&n.set(a,r)})),!this.destroyed)for(const a of this.map.props){const r=n.get(a.tex);if(!r)continue;const s=a.height*a.aspect,{x:o,z:c}=a,f=new ot({map:r,alphaTest:.35,transparent:!1,depthWrite:!0,side:ct});if(this.ownedMaterials.push(f),this.floors){const T=(i=this.map.layout)==null?void 0:i.def.propKinds.find(A=>a.tex.endsWith(`/${A.k}.webp`));this.floors.patch(f,{glow:T!=null&&T.glow?.9:a.action?.7:0,sway:Sh.has((T==null?void 0:T.k)??"")?.09:0})}const v=Tt(this.map,o,c),p=new Xe(this.unitPlane,f);if(p.scale.set(a.flip?-s:s,a.height,1),p.position.set(o,v,c),this.scene.add(p),a.shadowRx&&a.shadowRz){const T=new Xe(this.shadowGeo,this.shadowMat);T.position.set(o,v+.015,c),T.scale.set(a.shadowRx,1,a.shadowRz),this.scene.add(T)}const m={def:a,mesh:p,material:f,width:s,occluded:!1};if(a.action&&(this.interactiveMeshes.push(p),this.hitTargets.set(p,{kind:"prop",id:a.id,action:a.action,prop:m})),a.portalGlow){const T=new ni(1.15,24),A=new ot({color:8177406,transparent:!0,opacity:.45,blending:Li,depthWrite:!1});this.ownedGeometries.push(T),this.ownedMaterials.push(A);const u=new Xe(T,A);u.position.set(a.x,v+a.height*.42,a.z+.08),this.scene.add(u),this.portalGlowMesh=u}let g;a.label&&this.overlayEl&&(g=document.createElement("div"),g.textContent=a.label,g.style.cssText=["position:absolute","left:0","top:0","font-family:Pretendard,sans-serif","font-size:13px","font-weight:700","color:#FFF8E7","text-shadow:0 1px 3px #1E2944,1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","white-space:nowrap","will-change:transform","visibility:hidden"].join(";"),a.action&&(g.style.pointerEvents="auto",g.style.cursor=on.pointer,g.addEventListener("pointerdown",T=>{T.stopPropagation(),this.inputPaused||this.runTownAction(a.action)})),this.overlayEl.appendChild(g)),m.labelEl=g,this.props.push(m)}}createActor(e,n){var w;const i=!e.isNpc&&this.customTextures!==null,a=i?bh:Ch,r=a*(i?Rh:wh);let s,o,c,f;i&&this.customTextures?f=this.customTextures.idle:(s=document.createElement("canvas"),s.width=64,s.height=96,o=s.getContext("2d",{willReadFrequently:!0}),o&&Na(o,e.appearance,"idle",0,null),c=new Gn(s),c.colorSpace=Lt,c.magFilter=Et,c.minFilter=Et,f=c);const v=new ot({map:f,alphaTest:.35,transparent:!1,depthWrite:!0,side:ct}),p=new Xe(this.unitPlane,v),m=(n==null?void 0:n.x)??e.x,g=(n==null?void 0:n.z)??e.y,T=Fa(this.map,m,g);p.position.set(m,T.y-(T.onRamp?.05:0),g),p.scale.set(e.facing*r,a,1),this.scene.add(p);const A=new Xe(this.shadowGeo,this.shadowMat);A.position.set(m,T.y+.025,g),A.rotation.set(Math.atan(-T.slopeZ),0,Math.atan(T.slopeX)),A.scale.set(.42,1,.24),this.scene.add(A),e.id!==this.opts.profile.id&&(this.interactiveMeshes.push(p),this.hitTargets.set(p,{kind:e.isNpc?"npc":"player",id:e.id,action:e.action})),this.actorSnapshots.set(e.id,e);const u=document.createElement("div");u.textContent=e.isNpc?`${e.nickname}${e.title?`
${e.title}`:""}`:ri(e),u.style.cssText=["position:absolute","left:0","top:0","font-family:var(--font-editorial)","font-size:13px","font-weight:700","line-height:1.2",`white-space:${e.isNpc?"pre":"nowrap"}`,`text-align:${e.isNpc?"center":"left"}`,`color:${e.isNpc?"#FFF3C4":"#FFFFFF"}`,"text-shadow:0 1px 3px rgba(30,41,68,0.95),1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","will-change:transform","visibility:hidden"].join(";");const l=document.createElement("div");return l.style.cssText=["position:absolute","left:0","top:0","display:none","font-family:var(--font-editorial)","font-size:13px","line-height:1.4","color:#1A2238","background:rgba(255,253,248,0.96)","border:1.5px solid #C9963B","border-radius:10px","padding:6px 12px","max-width:220px","text-align:center","word-break:keep-all","overflow-wrap:break-word","box-shadow:0 4px 12px rgba(26,34,56,0.18)","will-change:transform"].join(";"),(w=this.overlayEl)==null||w.append(u,l),{id:e.id,mesh:p,material:v,shadow:A,nameEl:u,bubbleEl:l,bubbleTimer:0,x:m,z:g,targetX:m,targetZ:g,facing:e.facing,moving:e.moving,emote:e.emote==="sit"?"sit":null,emoteTimer:e.emote==="sit"?1/0:0,emoteElapsed:0,appearanceKey:JSON.stringify(e.appearance),appearance:e.appearance,animTimer:Math.random()*10,frame:0,isNpc:e.isNpc,npcLineTimer:2+Math.random()*5,npcLines:e.lines,npcAction:e.action,npcGreet:e.greet,isCustomSprite:i,charHeight:a,charWidth:r,canvas:s,ctx:o,ownTexture:c,lastRenderKey:"idle:0::",visible:!0}}walkTo(e,n,i=0){const{bounds:a,units:r}=this.map;this.replans=i;const s={x:Math.max(a.minX/r,Math.min(a.maxX/r,e)),z:Math.max(a.minZ/r,Math.min(a.maxZ/r,n))},o=this.map.layout&&this.selfActor?tl(this.map,this.selfActor,s):null;this.walkGoal=s,this.clickTarget=(o==null?void 0:o[0])??s,this.route=(o==null?void 0:o.slice(1))??[]}syncFloor(){var r,s,o,c,f,v,p,m;const e=this.floors,n=this.selfActor;if(!e||!n)return;const i=e.index>=0?e.stepInto(n.x,n.z):null;if(i){this.clickTarget=null;for(const g of this.keys)this.heldThrough.add(g);if(this.keys.clear(),n.moving=!1,(r=this.mineCtrl)==null||r.cancelMining(),(s=this.fishingCtrl)==null||s.cancel(!0),this.opts.onFieldWarp)this.emitMoveSync(!1),this.opts.onFieldWarp(i);else{const g=e.exitOf(i,n.x,n.z);g&&(n.x=g.x,n.z=g.z)}}const a=e.index;e.enterAt(n.x,n.z),e.index!==a&&(this.clickTarget=null,this.camTargetX=n.x,this.camTargetY=Tt(this.map,n.x,n.z),this.camTargetZ=n.z,this.walkableMeshes=[...((o=e.current)==null?void 0:o.walkable)??[]],this.terrainSolidMeshes=[...((c=e.current)==null?void 0:c.solid)??[]],(v=this.fishingCtrl)==null||v.setWaterSurfaces(((f=e.current)==null?void 0:f.water)??[]),a>=0&&((p=this.mineCtrl)==null||p.settleDrops()),Qs(this.map,e.index),a>=0&&((m=this.fadeEl)==null||m.animate([{opacity:1},{opacity:1,offset:.3},{opacity:0}],{duration:650,easing:"ease-out"})))}onThisFloor(e,n){return!this.floors||this.floors.floorAt(e,n)===this.floors.index}buildSelfActor(e){var a;const n=this.opts.initialSelf?oi(this.map,{x:this.opts.initialSelf.x,z:this.opts.initialSelf.z}):this.opts.fromInn?oi(this.map,this.map.spawns.fromInn):oi(this.map,this.map.spawns.default),i=si(n.x,n.z,this.map.units);this.lastSyncedWire={x:n.x,z:n.z},this.selfActor=this.createActor({id:e.id,nickname:e.nickname,title:e.title,classId:e.classId,level:e.level,x:n.x,y:n.z,facing:((a=this.opts.initialSelf)==null?void 0:a.facing)??1,moving:!1,appearance:e.appearance},i),this.actors.set(e.id,this.selfActor),this.setSelfFighting(this.opts.fighting)}upsertActor(e){var a;if(e.id===((a=this.selfActor)==null?void 0:a.id))return;this.actorSnapshots.set(e.id,e);const n=e.isNpc?{x:e.x,z:e.y}:si(e.x,e.y,this.map.units),i=this.actors.get(e.id);if(!i){const r=this.createActor(e,n);r.visible=!this.blockedIds.has(e.id),r.mesh.visible=r.visible,r.shadow.visible=r.visible,this.actors.set(e.id,r),li(r,!!e.fighting,this.overlayEl);return}if(!e.isNpc){const r=ri(e);i.nameEl.textContent!==r&&(i.nameEl.textContent=r)}if(li(i,!!e.fighting,this.overlayEl),i.targetX=n.x,i.targetZ=n.z,i.facing=e.facing,i.moving=e.moving,!i.isCustomSprite){const r=JSON.stringify(e.appearance);r!==i.appearanceKey&&(i.appearance=e.appearance,i.appearanceKey=r,i.lastRenderKey="")}}syncRemotePlayers(e){if(!this.selfActor||this.destroyed)return;const n=new Set(this.map.npcs.map(a=>a.id)),i=new Set([this.selfActor.id,...n]);for(const a of e){i.add(a.id);try{this.upsertActor(a)}catch(r){this.renderFailedIds.has(a.id)||(this.renderFailedIds.add(a.id),console.warn(`[field25d] failed to render player ${a.id}`,r))}}for(const[a,r]of this.actors.entries())i.has(a)||(this.removeActor(r),this.actors.delete(a))}removeActor(e){var i,a,r;const n=this.interactiveMeshes.indexOf(e.mesh);n>=0&&this.interactiveMeshes.splice(n,1),this.hitTargets.delete(e.mesh),this.actorSnapshots.delete(e.id),this.renderFailedIds.delete(e.id),this.scene.remove(e.mesh),this.scene.remove(e.shadow),e.material.dispose(),(i=e.ownTexture)==null||i.dispose(),e.nameEl.remove(),(a=e.markEl)==null||a.remove(),e.bubbleEl.remove(),(r=e.heartFx)==null||r.dispose()}setSelfFighting(e){this.selfActor&&li(this.selfActor,e,this.overlayEl)}updateSelfProfile(e){var i;if(this.latestProfile=e,this.selfLifeLevel=jt(e)[this.lifeSkill].level,(i=this.fishingCtrl)==null||i.setLifeLevel(this.selfLifeLevel),!this.selfActor)return;this.selfActor.nameEl.textContent=ri(e),this.blockedIds=new Set(e.blockedIds??[]);for(const[a,r]of this.actors.entries())a!==this.selfActor.id&&(r.visible=!this.blockedIds.has(a),r.mesh.visible=r.visible,r.shadow.visible=r.visible);const n=JSON.stringify(e.appearance);n!==this.selfActor.appearanceKey&&!this.selfActor.isCustomSprite&&(this.selfActor.appearance=e.appearance,this.selfActor.appearanceKey=n,this.selfActor.lastRenderKey="")}showChatBubble(e,n){const i=this.actors.get(e);!i||this.blockedIds.has(e)||(i.bubbleEl.textContent=n.slice(0,48),i.bubbleEl.style.display="block",i.bubbleTimer=5)}emitMoveSync(e){const n=this.selfActor;if(!n)return;const i=ci(this.map,n.x,n.z),a=this.opts.onMoveSync(i.x,i.z,n.facing,e,this.placeSeq);if(typeof a=="number"){const r=(i.x-this.lastSyncedWire.x)/this.map.units,s=(i.z-this.lastSyncedWire.z)/this.map.units;this.pendingMoves.push({seq:a,dx:r,dz:s}),this.pendingMoves.length>yh&&this.pendingMoves.shift(),this.lastSyncedWire=i}}playSelfEmote(e){var a,r;const n=this.selfActor;if(!n||Mi.some(s=>this.keys.has(s)))return null;(a=this.mineCtrl)==null||a.cancelMining(),(r=this.fishingCtrl)==null||r.cancel(!0),this.clickTarget=null,n.moving=!1,this.emitMoveSync(!1);const i=e==="sit"&&n.emote==="sit"?null:e;return this.setEmote(n,i),i}playRemoteEmote(e,n){const i=this.actors.get(e);!i||i===this.selfActor||(n&&(i.moving=!1),this.setEmote(i,n))}setEmote(e,n){e.emote=n,e.emoteTimer=n?Th(n):0,e.emoteElapsed=0,n==="heart"&&(e.heartFx||(e.heartFx=new Ju,this.scene.add(e.heartFx.group)),e.heartFx.restart())}triggerGiantHandSunset(){this.sunsetActive||!this.map.lighting.hasSunsetHand||(this.sunsetActive=!0,this.sunsetElapsed=0,this.opts.onSunsetStateChange(!0),Un.playSunsetBell())}setLightingMode(e){this.manualLighting=e}setZoom(e){const i=(Math.max(1,Math.min(1.6,e))-1)/.6,{minDist:a,maxDist:r,defaultDist:s}=this.map.camera;this.camTargetDist=Math.max(a,Math.min(r,s-i*(s-a)))}resize(e,n){if(this.destroyed||!this.renderer||!this.camera)return;const i=Math.max(1,e),a=Math.max(1,n),r=this.getEffectiveDpr();this.lastResize.w===i&&this.lastResize.h===a&&this.lastResize.dpr===r||(this.lastResize={w:i,h:a,dpr:r},this.renderer.setPixelRatio(r),this.renderer.setSize(i,a,!1),this.camera.aspect=i/a,this.camera.updateProjectionMatrix())}captureCanvasDataUrl(){return this.destroyed||!this.renderer?"":(this.renderer.render(this.scene,this.camera),this.renderer.domElement.toDataURL("image/png"))}setPlaceSeq(e){this.placeSeq=e,this.pendingMoves=[]}applyServerPosition(e){var o,c;if(!this.selfActor){(e.placeSeq===this.placeSeq||e.reason==="welcome"||e.reason==="place")&&(this.pendingCorrection=e);return}if(e.placeSeq!==this.placeSeq)return;const n=this.selfActor,i=si(e.x,e.y,this.map.units),a=ci(this.map,n.x,n.z),r=Math.hypot(a.x-e.x,a.z-e.y);this.pendingMoves=this.pendingMoves.filter(f=>f.seq>e.ackSeq);const s=e.reason==="welcome"||e.reason==="place";if(s)n.x=i.x,n.z=i.z,this.pendingMoves=[],this.clickTarget=null,this.camTargetX=n.x,this.camTargetZ=n.z;else if(r>Ph&&this.pendingMoves.length===0)n.x=i.x,n.z=i.z,this.clickTarget=null;else{let f=i.x,v=i.z;for(const p of this.pendingMoves){const m=Ui(this.map,f,v,p.dx,p.dz);f=m.x,v=m.z}n.x=f,n.z=v}if((o=this.mineCtrl)!=null&&o.isMining()){const f=this.mineCtrl.getActiveNodePos(),v=((c=this.map.mining)==null?void 0:c.interactRangeWorld)??0;(s||!f||Math.hypot(f.x-n.x,f.z-n.z)>v)&&this.mineCtrl.cancelMining()}n.facing=e.facing,e.moving||(n.moving=!1),this.lastSyncedWire=ci(this.map,n.x,n.z)}setInputPaused(e){this.inputPaused=e,e&&this.clearHeldInput()}clearHeldInput(){var e,n;this.keys.clear(),this.activePointers.clear(),this.primaryPointerId=null,this.pointerDownPos=null,this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0,this.suppressNextTap=!1,(e=this.mineCtrl)==null||e.cancelMining(),(n=this.fishingCtrl)==null||n.cancel(!0),this.clickTarget=null,this.selfActor&&this.selfActor.moving&&(this.selfActor.moving=!1,this.emitMoveSync(!1))}handleKeyDown(e){if(this.inputPaused)return;const n=e.target,i=n==null?void 0:n.tagName;if(!(i==="INPUT"||i==="TEXTAREA")&&!e.isComposing){if(this.heldThrough.has(e.code)){if(e.repeat)return;this.heldThrough.delete(e.code)}if(this.mineCtrl){if(this.canUseMineKey(e,n)){this.triggerMineAction();return}if(e.code==="KeyZ")return;Mi.includes(e.code)&&this.mineCtrl.cancelMining()}if(this.fishingCtrl){if(this.canUseMineKey(e,n)){this.triggerFishingAction();return}if(e.code==="KeyZ")return;Mi.includes(e.code)&&this.fishingCtrl.cancel()}this.keys.add(e.code)}}canUseMineKey(e,n){if(e.code!=="KeyZ"||this.inputPaused||e.isComposing||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return!1;const i=n==null?void 0:n.tagName;return!(i==="INPUT"||i==="TEXTAREA"||i==="SELECT"||n!=null&&n.isContentEditable)}triggerMineAction(){const e=this.mineCtrl,n=this.selfActor;!e||!n||this.inputPaused||e.isMining()||this.beginMining(n.x,n.z)}beginMining(e,n,i){var o,c;const a=this.mineCtrl,r=this.selfActor;if(!a||!r||!this.opts.mayGather())return!1;const s=a.tryStartMining(e,n,this.selfLifeLevel,i);return s.started?(r.emote==="sit"&&(this.setEmote(r,null),(c=(o=this.opts).onEmoteClear)==null||c.call(o)),this.clickTarget=null,this.keys.clear(),typeof s.faceX=="number"&&Math.abs(s.faceX-r.x)>.05&&(r.facing=s.faceX>=r.x?1:-1),r.moving&&(r.moving=!1,this.emitMoveSync(!1)),!0):!1}cancelMining(){var e;(e=this.mineCtrl)==null||e.cancelMining()}triggerFishingAction(){var i,a;const e=this.fishingCtrl,n=this.selfActor;!e||!n||this.inputPaused||(n.emote==="sit"&&(this.setEmote(n,null),(a=(i=this.opts).onEmoteClear)==null||a.call(i)),this.clickTarget=null,this.keys.clear(),n.moving&&(n.moving=!1,this.emitMoveSync(!1)),e.handleZPress(n.x,n.z))}cancelFishing(){var e;(e=this.fishingCtrl)==null||e.cancel()}handleKeyUp(e){this.keys.delete(e.code),this.heldThrough.delete(e.code)}setPointerFromEvent(e){const n=this.renderer.domElement.getBoundingClientRect();this.pointerNdc.x=(e.clientX-n.left)/Math.max(1,n.width)*2-1,this.pointerNdc.y=-((e.clientY-n.top)/Math.max(1,n.height))*2+1}syncPinchAnchor(){const e=Array.from(this.activePointers.entries());if(e.length<2)return;const[n,i]=e[0],[a,r]=e[1];this.pinchIds!==null&&this.pinchIds[0]===n&&this.pinchIds[1]===a||(this.pinchIds=[n,a],this.pinchStartSpan=Math.max(12,Math.hypot(i.x-r.x,i.y-r.y)),this.pinchStartCamDist=this.camTargetDist)}handlePointerDown(e){if(!(this.inputPaused||e.target!==this.renderer.domElement)&&!(e.pointerType==="mouse"&&e.button!==0)){if(e.pointerType==="touch"){this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY}),this.activePointers.size===1?(this.primaryPointerId=e.pointerId,this.pointerDownPos=this.suppressNextTap?null:{x:e.clientX,y:e.clientY}):this.activePointers.size>=2&&(this.pinchActive=!0,this.suppressNextTap=!0,this.pointerDownPos=null,this.primaryPointerId=null,this.pinchIds=null,this.syncPinchAnchor());return}this.pinchActive||this.activePointers.size>0||(this.primaryPointerId=null,this.pointerDownPos=null,this.handleGroundOrTargetClick(e))}}handlePointerCancel(e){this.activePointers.delete(e.pointerId),this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.pinchActive&&this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),e.pointerId===this.primaryPointerId&&(this.primaryPointerId=null,this.pointerDownPos=null)}pickVisibleHit(){var e;return((e=this.pickVisibleHitEntry())==null?void 0:e.target)??null}pickVisibleHitEntry(){var n,i;const e=this.raycaster.intersectObjects(this.interactiveMeshes,!1);for(const a of e){if(!a.object.visible||!a.uv||!this.onThisFloor(a.object.position.x,a.object.position.z))continue;const r=this.hitTargets.get(a.object);if(!r)continue;const{x:s,y:o}=a.uv;if(r.kind==="prop"){if((n=r.prop)!=null&&n.occluded)continue;const m=(i=r.prop)==null?void 0:i.def.hitRect;if(m&&(s<m.minU||s>m.maxU||o<m.minV||o>m.maxV))continue}else if(this.blockedIds.has(r.id))continue;const c=a.object,f=Array.isArray(c.material)?c.material[0]:c.material,v=f&&"map"in f?f.map:null,p=v?this.alphaMasks.get(v):void 0;if(p){const m=Math.max(0,Math.min(p.w-1,Math.floor(s*p.w))),g=Math.max(0,Math.min(p.h-1,Math.floor((1-o)*p.h)));if(p.alpha[g*p.w+m]<xi)continue}else if(r.kind==="player"||r.kind==="npc"){const m=this.actors.get(r.id);if(m!=null&&m.ctx){const g=Math.max(0,Math.min(63,Math.floor(s*64))),T=Math.max(0,Math.min(95,Math.floor((1-o)*96)));try{if(m.ctx.getImageData(g,T,1,1).data[3]<xi)continue}catch{}}}return{target:r,distance:a.distance}}return null}handlePointerMove(e){var n;if(this.activePointers.has(e.pointerId)&&this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY}),this.pinchActive&&this.activePointers.size>=2){if(this.inputPaused||this.destroyed)return;if(this.syncPinchAnchor(),this.pinchStartSpan>0&&this.pinchIds){const i=this.activePointers.get(this.pinchIds[0]),a=this.activePointers.get(this.pinchIds[1]);if(i&&a){const r=Math.max(12,Math.hypot(i.x-a.x,i.y-a.y)),s=this.pinchStartCamDist*(this.pinchStartSpan/r),{minDist:o,maxDist:c}=this.map.camera,f=Math.max(o,Math.min(c,s));this.camTargetDist=f,f!==s&&(this.pinchStartSpan=r,this.pinchStartCamDist=f)}}return}if(e.pointerType==="mouse"){if(this.inputPaused||e.target!==this.renderer.domElement||this.destroyed){(n=this.renderer)!=null&&n.domElement&&(this.renderer.domElement.style.cursor=on.default);return}this.setPointerFromEvent(e),this.raycaster.setFromCamera(this.pointerNdc,this.camera),this.renderer.domElement.style.cursor=this.pickVisibleHit()||this.pickMineNode()||this.pickFarmTile()?on.pointer:on.default}}pickFarmTile(){const e=this.farmCtrl;if(!e)return null;const n=e.pick(this.raycaster);if(!n||this.floors&&this.floors.index!==0)return null;const i=this.pickVisibleHitEntry();return Math.min((i==null?void 0:i.distance)??1/0,this.wallDistance())<n.distance?null:n}pickMineNode(){const e=this.mineCtrl;if(!e)return null;const n=this.raycaster.intersectObjects(e.getInteractiveMeshes(),!1);for(const i of n){if(!i.object.visible||!i.uv||!this.onThisFloor(i.object.position.x,i.object.position.z))continue;const a=i.object.material,r=a.map?this.alphaMasks.get(a.map):void 0;if(r){const c=Math.max(0,Math.min(r.w-1,Math.floor(i.uv.x*r.w))),f=Math.max(0,Math.min(r.h-1,Math.floor((1-i.uv.y)*r.h)));if(r.alpha[f*r.w+c]<xi)continue}const s=e.getNodeIdForMesh(i.object);if(!s)continue;const o=this.pickVisibleHitEntry();return o&&o.distance<i.distance?null:s}return null}handlePointerUp(e){if(e.pointerType==="touch"){const i=this.activePointers.delete(e.pointerId);if(this.pinchActive){this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(this.suppressNextTap){this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(!i||e.pointerId!==this.primaryPointerId)return}else return;const n=this.pointerDownPos;this.pointerDownPos=null,this.primaryPointerId=null,!(!n||this.inputPaused||e.target!==this.renderer.domElement)&&(Math.hypot(e.clientX-n.x,e.clientY-n.y)>14||this.handleGroundOrTargetClick(e))}handleGroundOrTargetClick(e){var s;this.setPointerFromEvent(e),this.raycaster.setFromCamera(this.pointerNdc,this.camera);const n=this.pickVisibleHit();if(this.farmCtrl){const o=this.pickFarmTile();if(o){const c=this.farmCtrl.select(o.plotIndex,o.tileIndex);this.walkTo(c.x,c.z);return}n||this.farmCtrl.closePanel()}if(this.mineCtrl){const o=this.pickMineNode();if(o){if(this.mineCtrl.getActiveNodeId()===o)return;this.mineCtrl.cancelMining();const c=this.selfActor;if(c&&this.beginMining(c.x,c.z,o))return;const f=this.mineCtrl.getNodePos(o);if(f&&c){const p=qs(this.map,f.x,f.z)??{x:f.x+Math.sign(c.x-f.x||1)*.9,z:f.z};this.walkTo(p.x,p.z)}return}this.mineCtrl.cancelMining()}if(n){if(n.kind==="prop"&&n.action){this.runTownAction(n.action);return}if(n.kind==="npc"){const o=this.actors.get(n.id);if(o&&(o.npcLineTimer=10),o&&n.action&&n.action!=="dungeon"&&$s.has(n.id)){const c=this.actorSnapshots.get(o.id);this.opts.onNpcTalk({id:o.id,name:(c==null?void 0:c.nickname)??"집배원 포코",lines:[o.npcGreet,...(o.npcLines??[]).slice(0,2)].filter(f=>!!f),appearance:o.appearance,action:n.action});return}o!=null&&o.npcGreet&&this.showChatBubble(o.id,o.npcGreet),n.action&&this.runTownAction(n.action);return}if(n.kind==="player"){const o=this.actorSnapshots.get(n.id);o&&this.opts.onSelectPlayer(o);return}}if(this.fishingCtrl&&this.selfActor){if(this.fishingCtrl.isBiting()){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,{x:this.selfActor.x,z:this.selfActor.z});return}const o=this.fishingCtrl.pickWater(this.raycaster,this.wallDistance(!0));if(o){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,o);return}}const i=new De,a=this.walkableMeshes.length?this.raycaster.intersectObjects(this.walkableMeshes,!1):[];if(a.length>0?(i.copy(a[0].point),!0):!!this.raycaster.ray.intersectPlane(Ah,i)){(s=this.fishingCtrl)==null||s.cancel();const{bounds:o,units:c,backdrop:f}=this.map,v=o.minX/c,p=o.maxX/c,m=o.minZ/c,g=o.maxZ/c,T=2.5;if(i.z<f.z||i.x<v-T||i.x>p+T||i.z<m-T||i.z>g+T)return;this.onThisFloor(i.x,i.z)&&this.walkTo(i.x,i.z)}}handleWheel(e){if(this.inputPaused||e.target!==this.renderer.domElement)return;e.preventDefault();const{minDist:n,maxDist:i}=this.map.camera;this.camTargetDist=Math.max(n,Math.min(i,this.camTargetDist+Math.sign(e.deltaY)*1.15))}triggerTownAction(e){this.runTownAction(e)}runTownAction(e){e==="dungeon"?this.opts.onEnterDungeon():this.opts.onTownAction(e)}update(e){var n,i,a;if(this.updateLightingAndSunset(e),this.updateSelfMovement(e),this.syncFloor(),this.updateActors(e),this.updateCamera(e),this.updateOcclusion(),(n=this.mineCtrl)==null||n.update(e,this.selfActor.x,this.selfActor.z,this.selfLifeLevel),(i=this.fishingCtrl)==null||i.update(e,this.selfActor.x,this.selfActor.z,Tt(this.map,this.selfActor.x,this.selfActor.z)),(a=this.farmCtrl)==null||a.update(e),this.floors){this.fieldTime+=e;const{x:r,z:s}=this.selfActor;this.floors.update(this.fieldTime,{x:r,y:Tt(this.map,r,s),z:s},this.activeTint)}if(this.portalGlowMesh){this.portalPulse+=e*3;const r=.92+Math.sin(this.portalPulse)*.14;this.portalGlowMesh.scale.set(r,r,1),this.portalGlowMesh.material.opacity=.36+Math.sin(this.portalPulse)*.14}}updateLightingAndSunset(e){const{lighting:n}=this.map,i=n.sunPos??{x:1.5,y:22,z:-46};let a=this.manualLighting==="day"?0:this.manualLighting==="sunset"?.52:.94;if(this.sunsetActive&&n.hasSunsetHand)if(this.sunsetElapsed+=e,this.sunsetElapsed<3){const s=this.sunsetElapsed/3,o=1-Math.pow(1-s,3);this.handGroup&&(this.handGroup.visible=!0,this.handGroup.position.set(i.x,i.y+20-o*19,i.z+1)),this.sunMesh&&this.sunMesh.position.set(i.x,i.y,i.z),a=s*.45}else if(this.sunsetElapsed<6.2){const s=(this.sunsetElapsed-3)/3.2;this.handGroup&&this.handGroup.position.set(i.x,i.y+1-s*16,i.z+1),this.sunMesh&&this.sunMesh.position.set(i.x,i.y-s*16,i.z),a=.45+s*.55}else if(this.sunsetElapsed<9.5)this.handGroup&&(this.handGroup.visible=!1),a=.95;else if(this.sunsetElapsed<11.5){const s=(this.sunsetElapsed-9.5)/2;this.sunMesh&&this.sunMesh.position.set(i.x,i.y-16+s*16,i.z),a=.95*(1-s)}else this.sunsetActive=!1,this.handGroup&&(this.handGroup.visible=!1),this.sunMesh&&this.sunMesh.position.set(i.x,i.y,i.z),this.opts.onSunsetStateChange(!1);else if(this.handGroup&&(this.handGroup.visible=!1),this.sunMesh){const s=a>.72?-16:a>.25?-8:0;this.sunMesh.position.set(i.x,i.y+s,i.z)}const r=a>.72?n.twilight:a>.25?n.sunset:n.day;if(this.skyColor.setHex(r.sky),this.fog.color.setHex(r.fog),this.activeTint.setHex(r.tint),this.scene.background=this.skyColor,this.floors){this.skyColor.set(this.floors.mood.sky).multiply(this.activeTint),this.fog.color.set(this.floors.mood.fog).multiply(this.activeTint);return}for(const s of this.props)s.material.color.copy(this.activeTint)}updateSelfMovement(e){const n=this.selfActor;if(!n)return;let i=0,a=0;(this.keys.has("KeyA")||this.keys.has("ArrowLeft"))&&(i-=1),(this.keys.has("KeyD")||this.keys.has("ArrowRight"))&&(i+=1),(this.keys.has("KeyW")||this.keys.has("ArrowUp"))&&(a-=1),(this.keys.has("KeyS")||this.keys.has("ArrowDown"))&&(a+=1);const r=this.map.walkSpeed;if(i!==0||a!==0){this.clickTarget=null,n.emote=null;const s=Math.hypot(i,a),o=Ui(this.map,n.x,n.z,i/s*r*e,a/s*r*e);n.x=o.x,n.z=o.z,i!==0&&(n.facing=i>0?1:-1),n.moving=!0}else if(this.clickTarget){const s=this.clickTarget.x-n.x,o=this.clickTarget.z-n.z;if(Math.hypot(s,o)<.02&&!this.route.length)this.clickTarget=null,n.moving=!1;else{const f=[this.clickTarget,...this.route],v=il(this.map,n,f,r*e);this.clickTarget=f[0]??null,this.route=f.slice(1),n.x=v.x,n.z=v.z,Math.abs(s)>.02&&(n.facing=s>=0?1:-1),n.moving=!0,n.emote=null,v.stuck&&e>0&&(this.map.layout&&this.replans<2?this.walkTo(this.walkGoal.x,this.walkGoal.z,this.replans+1):(this.clickTarget=null,n.moving=!1))}}else n.moving=!1;this.syncTimer+=e,this.syncTimer>=.1&&(this.syncTimer=0,this.emitMoveSync(n.moving))}updateActors(e){var n;for(const i of this.actors.values()){if(i!==this.selfActor&&!i.isNpc)if(Math.hypot(i.targetX-i.x,i.targetZ-i.z)>6)i.x=i.targetX,i.z=i.targetZ;else{const o=Math.min(1,e*10);i.x+=(i.targetX-i.x)*o,i.z+=(i.targetZ-i.z)*o}if(i.isNpc&&((n=i.npcLines)!=null&&n.length)&&(i.npcLineTimer=(i.npcLineTimer??4)-e,i.npcLineTimer<=0&&(i.npcLineTimer=8+Math.random()*7,this.showChatBubble(i.id,i.npcLines[Math.floor(Math.random()*i.npcLines.length)]))),i.moving&&(i.emote=null),i.emoteTimer>0&&(i.emoteElapsed+=e,i.emoteTimer-=e,i.emoteTimer<=0&&(i.emote=null)),i.bubbleTimer>0&&(i.bubbleTimer-=e,i.bubbleTimer<=0&&(i.bubbleEl.style.display="none")),i.animTimer+=e*(i.moving?i.isCustomSprite?7.5:8:2.6),i.frame=Math.floor(i.animTimer),i.isCustomSprite&&this.customTextures){const s=i.emote&&!i.moving?Mh[i.emote]:void 0;let o;if(s)o=this.customTextures[s.frames[Math.floor(i.emoteElapsed*s.fps)%s.frames.length]];else if(i.moving){const c=["walk1","walk2","walk3","walk2"];o=this.customTextures[c[i.frame%4]]}else o=this.customTextures.idle;i.material.map!==o&&(i.material.map=o,i.material.needsUpdate=!0)}else if(i.ctx&&i.ownTexture){const s=i.moving?"walk":i.emote?"emote":"idle",o=i.moving?i.frame%4:i.frame%2,c=i.moving?null:i.emote,f=`${s}:${o}:${c??""}:${i.appearanceKey}`;f!==i.lastRenderKey&&(Na(i.ctx,i.appearance,s,o,c),i.ownTexture.needsUpdate=!0,i.lastRenderKey=f)}this.floors||i.material.color.copy(this.activeTint);const a=i.isCustomSprite&&!i.moving?Math.sin(i.animTimer*1.4)*.018:0;i.mesh.scale.set(i.facing*i.charWidth*(1-a*.45),i.charHeight*(1+a),1);const r=Fa(this.map,i.x,i.z);i.mesh.position.set(i.x,r.y-(r.onRamp?.05:0),i.z),i.heartFx&&(i.heartFx.group.visible=i.visible,i.heartFx.group.position.set(i.x,r.y+i.charHeight*.56,i.z),i.heartFx.update(e,i.emote==="heart"&&!i.moving&&i.visible)),i.shadow.position.set(i.x,r.y+.025,i.z),i.shadow.rotation.set(Math.atan(-r.slopeZ),0,Math.atan(r.slopeX))}}updateCamera(e){if(!this.selfActor)return;const n=e>=1?1:1-Math.exp(-this.map.camera.followRate*e);this.camTargetX+=(this.selfActor.x-this.camTargetX)*n,this.camTargetY+=(Tt(this.map,this.selfActor.x,this.selfActor.z)-this.camTargetY)*n,this.camTargetZ+=(this.selfActor.z-this.camTargetZ)*n;const i=e>=1?1:1-Math.exp(-12*e);this.camDist+=(this.camTargetDist-this.camDist)*i;const a=Ua(this.map.camera,this.camDist);this.camPitchDeg=a.pitchDeg,this.camLookY=a.lookY;const r=this.camPitchDeg*Math.PI/180,s=this.camTargetY+this.camLookY+Math.sin(r)*this.camDist,o=Math.cos(r)*this.camDist;this.camera.position.set(this.camTargetX,s,this.camTargetZ+o),this.camera.lookAt(this.camTargetX,this.camTargetY+this.camLookY,this.camTargetZ)}updateOcclusion(){if(!this.selfActor)return;const e=this.selfActor.x,n=this.selfActor.z;for(const i of this.props){if(!i.def.occludePlayer)continue;const a=n<i.def.z-.15&&n>i.def.z-i.def.height*1.25&&Math.abs(e-i.def.x)<i.width*.52;a!==i.occluded&&(i.occluded=a,a?(i.material.alphaTest=.02,i.material.transparent=!0,i.material.depthWrite=!1,i.material.opacity=.34):(i.material.alphaTest=.35,i.material.transparent=!1,i.material.depthWrite=!0,i.material.opacity=1),i.material.needsUpdate=!0)}}projectPoint(e,n,i,a,r){if(!this.onThisFloor(e,i)||(this.projVec.set(e,n,i).project(this.camera),this.projVec.z<-1||this.projVec.z>1))return null;const s=(this.projVec.x*.5+.5)*a,o=(-this.projVec.y*.5+.5)*r;return s<-260||s>a+260||o<-200||o>r+200?null:{sx:s,sy:o,depth:this.projVec.z}}projectOverlay(){var i,a,r,s;if(!this.overlayEl)return;const e=this.renderer.domElement.clientWidth||1,n=this.renderer.domElement.clientHeight||1;(i=this.mineCtrl)==null||i.projectOverlay((o,c,f,v,p)=>this.projectPoint(o,c,f,v,p),e,n),(a=this.fishingCtrl)==null||a.projectOverlay((o,c,f,v,p)=>this.projectPoint(o,c,f,v,p),e,n),(r=this.farmCtrl)==null||r.projectOverlay((o,c,f,v,p)=>this.projectPoint(o,c,f,v,p),e,n),(s=this.floors)==null||s.projectOverlay((o,c,f,v,p)=>this.projectPoint(o,c,f,v,p),e,n,this.selfActor);for(const o of this.actors.values()){if(!o.visible){o.nameEl.style.visibility="hidden",o.bubbleEl.style.visibility="hidden",o.markEl&&Oa(o.markEl,null,0);continue}const c=this.floors?Tt(this.map,o.x,o.z):0,f=this.projectPoint(o.x,c-.05,o.z,e,n);if(f?(o.nameEl.style.visibility="visible",o.nameEl.style.transform=`translate3d(${f.sx.toFixed(1)}px, ${(f.sy+4).toFixed(1)}px, 0) translate(-50%, 0)`,o.nameEl.style.zIndex=String(Math.round((1-f.depth)*1e3))):o.nameEl.style.visibility="hidden",!o.markEl&&o.bubbleTimer<=0)continue;const v=o.emote==="sit"&&o.isCustomSprite?o.charHeight*.68:o.charHeight+.28,p=this.projectPoint(o.x,c+v,o.z,e,n);o.markEl&&Oa(o.markEl,p&&{x:p.sx,y:p.sy},p?Math.round((1-p.depth)*1e3)+1100:0),o.bubbleTimer>0&&(p?(o.bubbleEl.style.visibility="visible",o.bubbleEl.style.transform=`translate3d(${p.sx.toFixed(1)}px, ${(p.sy-(o.markEl?Zs:0)).toFixed(1)}px, 0) translate(-50%, -100%)`,o.bubbleEl.style.zIndex=String(Math.round((1-p.depth)*1e3)+1200)):o.bubbleEl.style.visibility="hidden")}for(const o of this.props){if(!o.labelEl)continue;const c=this.projectPoint(o.def.x,o.mesh.position.y+o.def.height+.35,o.def.z,e,n);c?(o.labelEl.style.visibility="visible",o.labelEl.style.transform=`translate3d(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,o.labelEl.style.zIndex=String(Math.round((1-c.depth)*1e3)+500)):o.labelEl.style.visibility="hidden"}}getMinimap(){var r,s,o;const e=this.selfActor;if(!e||this.destroyed)return null;const n=((r=this.floors)==null?void 0:r.index)??0;(!this.minimapBase||this.minimapFloor!==n)&&(this.minimapBase=js(this.map,n),this.minimapFloor=n);const i=[],a=(c,f)=>{for(const{x:v,z:p}of f)this.onThisFloor(v,p)&&i.push({x:v,z:p,mark:c})};a("plot",((s=this.farmCtrl)==null?void 0:s.ownPlots())??[]),a("resource",((o=this.mineCtrl)==null?void 0:o.spots())??[]);for(const c of this.actors.values())c!==e&&c.visible&&a(c.isNpc?"npc":"player",[c]);return{base:this.minimapBase,self:e,spots:i}}getDebugState(){return{fieldId:this.map.id,placeSeq:this.placeSeq,self:this.selfActor?{x:Number(this.selfActor.x.toFixed(2)),z:Number(this.selfActor.z.toFixed(2))}:null,occludedProps:this.props.filter(e=>e.occluded).map(e=>e.def.id),camDist:Number(this.camDist.toFixed(2)),camTargetDist:Number(this.camTargetDist.toFixed(2)),camPitchDeg:Number(this.camPitchDeg.toFixed(2)),camLookY:Number(this.camLookY.toFixed(2))}}disposeResources(){var e,n,i,a,r,s;if(!this.disposed){this.disposed=!0,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0;for(const o of this.actors.values())o.material.dispose(),(e=o.ownTexture)==null||e.dispose(),o.nameEl.remove(),(n=o.markEl)==null||n.remove(),o.bubbleEl.remove(),(i=o.heartFx)==null||i.dispose();this.actors.clear(),this.actorSnapshots.clear(),this.renderFailedIds.clear();for(const o of this.props)(a=o.labelEl)==null||a.remove();this.props=[],(r=this.floors)==null||r.dispose(),this.floors=null,this.interactiveMeshes=[],this.hitTargets.clear();for(const o of this.ownedGeometries)o.dispose();this.ownedGeometries=[];for(const o of this.ownedMaterials)o.dispose();this.ownedMaterials=[];for(const o of this.ownedTextures)o.dispose();this.ownedTextures=[],this.terrainSolidMeshes=[],this.walkableMeshes=[];for(const o of this.mineAlphaTextures)this.alphaMasks.delete(o);if(this.mineAlphaTextures=[],this.alphaMasks.clear(),this.customTextures=null,(s=this.overlayEl)==null||s.remove(),this.overlayEl=null,this.renderer){this.renderer.domElement.remove();try{this.renderer.forceContextLoss()}catch{}this.renderer.dispose()}}}destroy(){var e,n,i,a;if(!this.destroyed){if(this.destroyed=!0,this.sunsetActive&&this.opts.onSunsetStateChange(!1),this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("keyup",this.onKeyUpBound),window.removeEventListener("blur",this.onBlurBound),window.removeEventListener("pointermove",this.onPointerMoveBound),window.removeEventListener("pointerup",this.onPointerUpBound),window.removeEventListener("pointercancel",this.onPointerCancelBound),document.removeEventListener("visibilitychange",this.onVisibilityBound),this.renderer){const r=this.renderer.domElement;r.removeEventListener("pointerdown",this.onPointerDownBound),r.removeEventListener("lostpointercapture",this.onPointerCancelBound),r.removeEventListener("gesturestart",this.onGestureStartBound),r.removeEventListener("gesturechange",this.onGestureStartBound),r.removeEventListener("wheel",this.onWheelBound),r.removeEventListener("webglcontextlost",this.onContextLostBound),r.removeEventListener("webglcontextrestored",this.onContextRestoredBound)}this.mineCtrl&&(this.mineCtrl.flushLootOnDestroy(),this.mineCtrl.dispose(),this.mineCtrl=null,(n=(e=this.opts).onMiningHudChange)==null||n.call(e,null)),this.fishingCtrl&&(this.fishingCtrl.dispose(),this.fishingCtrl=null,(a=(i=this.opts).onFishingHudChange)==null||a.call(i,null)),this.farmCtrl&&(this.farmCtrl.dispose(),this.farmCtrl=null),this.disposeResources()}}}export{Fh as Field25DScene,Uh as fieldPictures};
