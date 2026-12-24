var $r=Object.defineProperty;var Zr=(n,e,t)=>e in n?$r(n,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):n[e]=t;var D=(n,e,t)=>Zr(n,typeof e!="symbol"?e+"":e,t);import{c as jr,S as Lt,N as Dt,C as Ke,F as _r,M as jt,V as De,R as Jr,a as pt,W as Jt,b as it,L as Kt,H as Gn,U as Vt,D as ct,B as St,d as Qt,t as Qr,e as eo,f as Hn,p as to,w as Xt,g as no,E as io,h as dt,P as fn,A as ao,i as Pt,j as In,k as Oi,l as hn,m as pn,n as gr,o as ro,q as Yt,r as Un,s as oo,u as so,v as an,O as lo,x as co,y as fo,z as uo,G as ho,I as po,J as mo,K as _o,Q as go,T as vo,X as Eo,Y as So,Z as Mo,_ as xo,$ as To,a0 as Mi,a1 as Ao,a2 as mn,a3 as qn,a4 as bt,a5 as En,a6 as bo,a7 as Et,a8 as Ro,a9 as Co,aa as wo,ab as yo,ac as vr,ad as Po,ae as Lo,af as Do,ag as Er,ah as He,ai as Io,aj as Uo,ak as No,al as kt,am as Vn,an as wn,ao as Xe,ap as Sr,aq as Ht,ar as yt,as as Nn,at as Mr,au as xr,av as qt,aw as Tr,ax as Ct,ay as Fo,az as Oo,aA as Bo,aB as Ar,aC as Gt,aD as Go,aE as Ho,aF as Vo,aG as ko,aH as zo,aI as br,aJ as Wo,aK as Rr,aL as Cr,aM as $n,aN as Zn,aO as jn,aP as Jn,aQ as $e,aR as Ki,aS as qi,aT as $i,aU as Zi,aV as ji,aW as Ji,aX as Qi,aY as ea,aZ as ta,a_ as na,a$ as ia,b0 as aa,b1 as ra,b2 as oa,b3 as sa,b4 as la,b5 as ca,b6 as fa,b7 as da,b8 as ua,b9 as ha,ba as Qn,bb as pa,bc as ma,bd as Xo,be as _a,bf as ga,bg as va,bh as xi,bi as Ti,bj as Ai,bk as bi,bl as Ri,bm as Ci,bn as wi,bo as Yo,bp as Ea,bq as Ko,br as yn,bs as qo,bt as Sa,bu as Ma,bv as yi,bw as Pi,bx as Li,by as $o,bz as wr,bA as Zo,bB as kn,bC as jo,bD as Jo,bE as yr,bF as Pr,bG as xa,bH as Lr,bI as Ta,bJ as Dr,bK as _n,bL as en,bM as Qo,bN as ot,bO as es,bP as ts,bQ as ns,bR as Aa,bS as ht,bT as is,bU as as,bV as rs,bW as os,bX as ss,bY as ls,bZ as cs,b_ as fs,b$ as ds,c0 as us,c1 as hs,c2 as ps,c3 as ms,c4 as _s,c5 as gs,c6 as vs,c7 as Es,c8 as Fn,c9 as ba,ca as Ss,cb as Ms,cc as xs,cd as Ts,ce as As,cf as bs,cg as ei,ch as Rs,ci as Cs,cj as ws,ck as ys,cl as Ch}from"./fieldPictures-Ch44nAjB.js";import{s as Pn,t as Di,W as Ps,x as Ls,y as Ds,z as Tt,A as Is,D as Us,F as Ln,G as Ns,H as Ra,J as Bi,K as dn,L as sn,M as $t,N as Ca,O as Ir,P as Fs,Q as Ii,U as wa,V as ti,X as ya,Y as On,Z as Os,_ as Pa,$ as ni,a0 as Ur,a1 as Bs,a2 as La,a3 as rn,a4 as Gs,a5 as Hs,a6 as Vs,a7 as ks,a8 as Da,a9 as Ia,aa as ii,ab as ai,ac as ri,ad as oi,ae as si,af as zs,ag as Ws,ah as Ua,ai as Xs,aj as Ys}from"./index--sMx8QGC.js";const Rt=.5,Na=.14,Fa=new WeakMap;function Nr(n,e){const t=n.layout.floors[e],i=Fa.get(n)??[];if(Fa.set(n,i),i[e])return i[e];const a=t.cols/Rt,r=t.rows/Rt,s=new Uint8Array(a*r);for(let o=0;o<r;o++)for(let f=0;f<a;f++)s[o*a+f]=Ls(n,Math.round((t.minX+(f+.5)*Rt)*n.units),Math.round((t.minZ+(o+.5)*Rt)*n.units))?1:0;return i[e]={minX:t.minX,minZ:t.minZ,cols:a,rows:r,open:s}}function Ks(n,e){var t;(t=n.layout)!=null&&t.floors[e]&&Nr(n,e)}function un(n,e,t){const i=n.units;return Ds(n,Math.round(e.x*i),Math.round(e.z*i),Math.round(t.x*i),Math.round(t.z*i))}function Oa(n,e,t){const i=Math.hypot(t.x-e.x,t.z-e.z)||1,a=-(t.z-e.z)/i*Na,r=(t.x-e.x)/i*Na;return un(n,e,t)&&un(n,{x:e.x+a,z:e.z+r},{x:t.x+a,z:t.z+r})&&un(n,{x:e.x-a,z:e.z-r},{x:t.x-a,z:t.z-r})}function qs(n,e,t){const i=t.x-e.x,a=t.z-e.z,r=Math.max(0,Math.min(1,((n.x-e.x)*i+(n.z-e.z)*a)/(i*i+a*a||1)));return Math.hypot(e.x+i*r-n.x,e.z+a*r-n.z)}function li(n,e,t,i,a=()=>!0){const r=Math.floor((e-n.minX)/Rt),s=Math.floor((t-n.minZ)/Rt);let o=-1,f=1/0;for(let c=-i;c<=i;c++)for(let g=-i;g<=i;g++){const m=r+g,d=s+c;if(m<0||d<0||m>=n.cols||d>=n.rows||!n.open[d*n.cols+m])continue;const E={x:n.minX+(m+.5)*Rt,z:n.minZ+(d+.5)*Rt},b=Math.hypot(E.x-e,E.z-t);b<f&&a(E)&&(f=b,o=d*n.cols+m)}return o}function $s(n,e,t){if(!n.layout)return null;const i=Pn(n.layout,e.x,e.z);if(i<0||i!==Pn(n.layout,t.x,t.z))return null;const a=Ps+.1,r=n.layout.warps.flatMap(s=>[s.a,s.b]).filter(s=>Pn(n.layout,s.x,s.z)===i&&[e,t].every(o=>Math.hypot(o.x-s.x,o.z-s.z)>a));return Zs(n,i,e,t,(s,o)=>r.every(f=>qs(f,s,o)>a))}function Zs(n,e,t,i,a){const r=(v,_)=>a(v,_)&&un(n,v,_),s=(v,_)=>a(v,_)&&Oa(n,v,_);if(s(t,i))return[i];const o=r(t,i)?[i]:null,f=Nr(n,e),c=li(f,t.x,t.z,2,v=>r(t,v)),g=c<0?li(f,t.x,t.z,2):c,m=li(f,i.x,i.z,5,v=>a(v,v));if(g<0||m<0)return o;const d=v=>({x:f.minX+(v%f.cols+.5)*Rt,z:f.minZ+(Math.floor(v/f.cols)+.5)*Rt}),E=m%f.cols,b=Math.floor(m/f.cols),T=v=>{const _=Math.abs(v%f.cols-E),C=Math.abs(Math.floor(v/f.cols)-b);return Math.max(_,C)+.4142*Math.min(_,C)},h=new Float32Array(f.open.length).fill(1/0),l=new Int32Array(f.open.length).fill(-1),R=new Uint8Array(f.open.length),M=[],x=(v,_)=>{let C=M.push([v,_])-1;for(;C>0;){const k=C-1>>1;if(M[k][0]<=M[C][0])break;[M[k],M[C]]=[M[C],M[k]],C=k}},B=()=>{const v=M[0],_=M.pop();if(M.length){M[0]=_;for(let C=0;;){const k=2*C+1,G=k+1;let W=C;if(k<M.length&&M[k][0]<M[W][0]&&(W=k),G<M.length&&M[G][0]<M[W][0]&&(W=G),W===C)break;[M[W],M[C]]=[M[C],M[W]],C=W}}return v[1]};for(h[g]=0,x(T(g),g);M.length;){const v=B();if(R[v])continue;if(R[v]=1,v===m)break;const _=v%f.cols,C=Math.floor(v/f.cols);for(let k=-1;k<=1;k++)for(let G=-1;G<=1;G++){if(!k&&!G)continue;const W=_+G,j=C+k;if(W<0||j<0||W>=f.cols||j>=f.rows)continue;const V=j*f.cols+W;if(!f.open[V]||R[V])continue;let Q=h[v]+(k&&G?1.4142:1);if(!(Q>=h[V]||!r(d(v),d(V)))){if(!Oa(n,d(v),d(V))){if(Q+3>=h[V])continue;Q+=3}h[V]=Q,l[V]=v,x(Q+T(V),V)}}}if(!R[m])return o;const L=[];for(let v=m;v>=0;v=l[v])L.push(d(v));L.reverse(),r(L[L.length-1],i)&&L.push(i);const U=[];let H=t;for(let v=0;v<L.length;){let _=v;for(let C=v+1;C<L.length&&C<v+60;C++)s(H,L[C])&&(_=C);U.push(L[_]),H=L[_],v=_+1}return U}function js(n,e,t,i){for(;t.length&&Math.hypot(t[0].x-e.x,t[0].z-e.z)<.02;){const c=t.shift();un(n,e,c)&&(e=c)}if(!t.length)return{x:e.x,z:e.z,stuck:!1};const a=t[0].x-e.x,r=t[0].z-e.z,s=Math.hypot(a,r),o=Math.min(1,i/s),f=Di(n,e.x,e.z,a*o,r*o);return{x:f.x,z:f.z,stuck:Math.hypot(f.x-e.x,f.z-e.z)<Math.min(s,i)*.1}}const Js=4.6,Qs=7;function ci(n,e,t,i){var h;const a=(h=n.layout)==null?void 0:h.floors[Pn(n.layout,e,t)];if(!a)return null;const r=Tt(n,e,t),s=(l,R)=>l>=0&&R>=0&&l<a.cols&&R<a.rows?R*a.cols+l:-1,o=(l,R)=>{const M=s(l,R);return M>=0&&a.kind[M]===Is&&!a.bridge[M]},f=(l,R)=>{const M=Math.ceil(Math.hypot(l-e,R-t)/.1);for(let x=1;x<M;x++){const B=e+(l-e)*x/M,L=t+(R-t)*x/M;if(a.kind[s(Math.floor(B-a.minX),Math.floor(L-a.minZ))]===Us||Tt(n,B,L)>r+.6)return!0}return!1},c=i?Qs:Js;let g={x:e,z:t};if(i){const l=Math.min(1,(c-.5)/Math.max(.01,Math.hypot(i.x-e,i.z-t)));g={x:e+(i.x-e)*l,z:t+(i.z-t)*l}}const m=Math.floor(e-a.minX),d=Math.floor(t-a.minZ),E=Math.ceil(c),b=[];for(let l=d-E;l<=d+E;l++)for(let R=m-E;R<=m+E;R++){if(!o(R,l))continue;const M=a.waterY[s(R,l)],x={x:a.minX+R+.5,z:a.minZ+l+.5,waterY:M},B=Math.hypot(x.x-e,x.z-t);if(B>c||r<M||r-M>1)continue;const L=[[1,0],[-1,0],[0,1],[0,-1]].filter(([H,v])=>!o(R+H,l+v)).length,U=i?Math.hypot(x.x-g.x,x.z-g.z):Math.abs(B-2.6)+(l<d?1.4:0);i&&U>2.5||b.push({...x,score:U+L*(i?.15:.5)})}b.sort((l,R)=>l.score-R.score);const T=b.find(l=>!f(l.x,l.z));return T?{x:T.x,z:T.z,waterY:T.waterY}:null}/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function Fr(){let n=null,e=!1,t=null,i=null;function a(r,s){t(r,s),i=n.requestAnimationFrame(a)}return{start:function(){e!==!0&&t!==null&&(i=n.requestAnimationFrame(a),e=!0)},stop:function(){n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){n=r}}}function el(n){const e=new WeakMap;function t(o,f){const c=o.array,g=o.usage,m=c.byteLength,d=n.createBuffer();n.bindBuffer(f,d),n.bufferData(f,c,g),o.onUploadCallback();let E;if(c instanceof Float32Array)E=n.FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?E=n.HALF_FLOAT:E=n.UNSIGNED_SHORT;else if(c instanceof Int16Array)E=n.SHORT;else if(c instanceof Uint32Array)E=n.UNSIGNED_INT;else if(c instanceof Int32Array)E=n.INT;else if(c instanceof Int8Array)E=n.BYTE;else if(c instanceof Uint8Array)E=n.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)E=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:E,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:m}}function i(o,f,c){const g=f.array,m=f.updateRanges;if(n.bindBuffer(c,o),m.length===0)n.bufferSubData(c,0,g);else{m.sort((E,b)=>E.start-b.start);let d=0;for(let E=1;E<m.length;E++){const b=m[d],T=m[E];T.start<=b.start+b.count+1?b.count=Math.max(b.count,T.start+T.count-b.start):(++d,m[d]=T)}m.length=d+1;for(let E=0,b=m.length;E<b;E++){const T=m[E];n.bufferSubData(c,T.start*g.BYTES_PER_ELEMENT,g,T.start,T.count)}f.clearUpdateRanges()}f.onUploadCallback()}function a(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const f=e.get(o);f&&(n.deleteBuffer(f.buffer),e.delete(o))}function s(o,f){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const g=e.get(o);(!g||g.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=e.get(o);if(c===void 0)e.set(o,t(o,f));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(c.buffer,o,f),c.version=o.version}}return{get:a,remove:r,update:s}}var tl=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,nl=`#ifdef USE_ALPHAHASH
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
#endif`,il=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,al=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,rl=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,ol=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,sl=`#ifdef USE_AOMAP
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
#endif`,ll=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,cl=`#ifdef USE_BATCHING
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
#endif`,fl=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,dl=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,ul=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,hl=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,pl=`#ifdef USE_IRIDESCENCE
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
#endif`,ml=`#ifdef USE_BUMPMAP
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
#endif`,_l=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,gl=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,vl=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,El=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Sl=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Ml=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,xl=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Tl=`#if defined( USE_COLOR_ALPHA )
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
#endif`,Al=`#define PI 3.141592653589793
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
} // validated`,bl=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,Rl=`vec3 transformedNormal = objectNormal;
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
#endif`,Cl=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,wl=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,yl=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Pl=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Ll="gl_FragColor = linearToOutputTexel( gl_FragColor );",Dl=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Il=`#ifdef USE_ENVMAP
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
#endif`,Ul=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Nl=`#ifdef USE_ENVMAP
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
#endif`,Fl=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Ol=`#ifdef USE_ENVMAP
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
#endif`,Bl=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Gl=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Hl=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Vl=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,kl=`#ifdef USE_GRADIENTMAP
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
}`,zl=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Wl=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Xl=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Yl=`uniform bool receiveShadow;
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
#endif`,Kl=`#ifdef USE_ENVMAP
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
#endif`,ql=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,$l=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Zl=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,jl=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Jl=`PhysicalMaterial material;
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
#endif`,Ql=`struct PhysicalMaterial {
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
}`,ec=`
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
#endif`,tc=`#if defined( RE_IndirectDiffuse )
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
#endif`,nc=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,ic=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,ac=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,rc=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,oc=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,sc=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,lc=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,cc=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,fc=`#if defined( USE_POINTS_UV )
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
#endif`,dc=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,uc=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,hc=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,pc=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,mc=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,_c=`#ifdef USE_MORPHTARGETS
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
#endif`,gc=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,vc=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Ec=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Sc=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Mc=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,xc=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Tc=`#ifdef USE_NORMALMAP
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
#endif`,Ac=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,bc=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Rc=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Cc=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,wc=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,yc=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Pc=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Lc=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Dc=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Ic=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Uc=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Nc=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Fc=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Oc=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Bc=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Gc=`float getShadowMask() {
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
}`,Hc=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Vc=`#ifdef USE_SKINNING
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
#endif`,kc=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,zc=`#ifdef USE_SKINNING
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
#endif`,Wc=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Xc=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Yc=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Kc=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,qc=`#ifdef USE_TRANSMISSION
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
#endif`,$c=`#ifdef USE_TRANSMISSION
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
#endif`,Zc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,jc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Jc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Qc=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const ef=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,tf=`uniform sampler2D t2D;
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
}`,nf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,af=`#ifdef ENVMAP_TYPE_CUBE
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
}`,rf=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,of=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,sf=`#include <common>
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
}`,lf=`#if DEPTH_PACKING == 3200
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
}`,cf=`#define DISTANCE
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
}`,ff=`#define DISTANCE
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
}`,df=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,uf=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,hf=`uniform float scale;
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
}`,pf=`uniform vec3 diffuse;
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
}`,mf=`#include <common>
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
}`,_f=`uniform vec3 diffuse;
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
}`,gf=`#define LAMBERT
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
}`,vf=`#define LAMBERT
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
}`,Ef=`#define MATCAP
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
}`,Sf=`#define MATCAP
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
}`,Mf=`#define NORMAL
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
}`,xf=`#define NORMAL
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
}`,Tf=`#define PHONG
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
}`,Af=`#define PHONG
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
}`,bf=`#define STANDARD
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
}`,Rf=`#define STANDARD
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
}`,Cf=`#define TOON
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
}`,wf=`#define TOON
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
}`,yf=`uniform float size;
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
}`,Pf=`uniform vec3 diffuse;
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
}`,Lf=`#include <common>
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
}`,Df=`uniform vec3 color;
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
}`,If=`uniform float rotation;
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
}`,Uf=`uniform vec3 diffuse;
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
}`,ye={alphahash_fragment:tl,alphahash_pars_fragment:nl,alphamap_fragment:il,alphamap_pars_fragment:al,alphatest_fragment:rl,alphatest_pars_fragment:ol,aomap_fragment:sl,aomap_pars_fragment:ll,batching_pars_vertex:cl,batching_vertex:fl,begin_vertex:dl,beginnormal_vertex:ul,bsdfs:hl,iridescence_fragment:pl,bumpmap_pars_fragment:ml,clipping_planes_fragment:_l,clipping_planes_pars_fragment:gl,clipping_planes_pars_vertex:vl,clipping_planes_vertex:El,color_fragment:Sl,color_pars_fragment:Ml,color_pars_vertex:xl,color_vertex:Tl,common:Al,cube_uv_reflection_fragment:bl,defaultnormal_vertex:Rl,displacementmap_pars_vertex:Cl,displacementmap_vertex:wl,emissivemap_fragment:yl,emissivemap_pars_fragment:Pl,colorspace_fragment:Ll,colorspace_pars_fragment:Dl,envmap_fragment:Il,envmap_common_pars_fragment:Ul,envmap_pars_fragment:Nl,envmap_pars_vertex:Fl,envmap_physical_pars_fragment:Kl,envmap_vertex:Ol,fog_vertex:Bl,fog_pars_vertex:Gl,fog_fragment:Hl,fog_pars_fragment:Vl,gradientmap_pars_fragment:kl,lightmap_pars_fragment:zl,lights_lambert_fragment:Wl,lights_lambert_pars_fragment:Xl,lights_pars_begin:Yl,lights_toon_fragment:ql,lights_toon_pars_fragment:$l,lights_phong_fragment:Zl,lights_phong_pars_fragment:jl,lights_physical_fragment:Jl,lights_physical_pars_fragment:Ql,lights_fragment_begin:ec,lights_fragment_maps:tc,lights_fragment_end:nc,logdepthbuf_fragment:ic,logdepthbuf_pars_fragment:ac,logdepthbuf_pars_vertex:rc,logdepthbuf_vertex:oc,map_fragment:sc,map_pars_fragment:lc,map_particle_fragment:cc,map_particle_pars_fragment:fc,metalnessmap_fragment:dc,metalnessmap_pars_fragment:uc,morphinstance_vertex:hc,morphcolor_vertex:pc,morphnormal_vertex:mc,morphtarget_pars_vertex:_c,morphtarget_vertex:gc,normal_fragment_begin:vc,normal_fragment_maps:Ec,normal_pars_fragment:Sc,normal_pars_vertex:Mc,normal_vertex:xc,normalmap_pars_fragment:Tc,clearcoat_normal_fragment_begin:Ac,clearcoat_normal_fragment_maps:bc,clearcoat_pars_fragment:Rc,iridescence_pars_fragment:Cc,opaque_fragment:wc,packing:yc,premultiplied_alpha_fragment:Pc,project_vertex:Lc,dithering_fragment:Dc,dithering_pars_fragment:Ic,roughnessmap_fragment:Uc,roughnessmap_pars_fragment:Nc,shadowmap_pars_fragment:Fc,shadowmap_pars_vertex:Oc,shadowmap_vertex:Bc,shadowmask_pars_fragment:Gc,skinbase_vertex:Hc,skinning_pars_vertex:Vc,skinning_vertex:kc,skinnormal_vertex:zc,specularmap_fragment:Wc,specularmap_pars_fragment:Xc,tonemapping_fragment:Yc,tonemapping_pars_fragment:Kc,transmission_fragment:qc,transmission_pars_fragment:$c,uv_pars_fragment:Zc,uv_pars_vertex:jc,uv_vertex:Jc,worldpos_vertex:Qc,background_vert:ef,background_frag:tf,backgroundCube_vert:nf,backgroundCube_frag:af,cube_vert:rf,cube_frag:of,depth_vert:sf,depth_frag:lf,distanceRGBA_vert:cf,distanceRGBA_frag:ff,equirect_vert:df,equirect_frag:uf,linedashed_vert:hf,linedashed_frag:pf,meshbasic_vert:mf,meshbasic_frag:_f,meshlambert_vert:gf,meshlambert_frag:vf,meshmatcap_vert:Ef,meshmatcap_frag:Sf,meshnormal_vert:Mf,meshnormal_frag:xf,meshphong_vert:Tf,meshphong_frag:Af,meshphysical_vert:bf,meshphysical_frag:Rf,meshtoon_vert:Cf,meshtoon_frag:wf,points_vert:yf,points_frag:Pf,shadow_vert:Lf,shadow_frag:Df,sprite_vert:If,sprite_frag:Uf},te={common:{diffuse:{value:new Ke(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new He},alphaMap:{value:null},alphaMapTransform:{value:new He},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new He}},envmap:{envMap:{value:null},envMapRotation:{value:new He},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new He}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new He}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new He},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new He},normalScale:{value:new dt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new He},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new He}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new He}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new He}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ke(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Ke(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new He},alphaTest:{value:0},uvTransform:{value:new He}},sprite:{diffuse:{value:new Ke(16777215)},opacity:{value:1},center:{value:new dt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new He},alphaMap:{value:null},alphaMapTransform:{value:new He},alphaTest:{value:0}}},At={basic:{uniforms:ht([te.common,te.specularmap,te.envmap,te.aomap,te.lightmap,te.fog]),vertexShader:ye.meshbasic_vert,fragmentShader:ye.meshbasic_frag},lambert:{uniforms:ht([te.common,te.specularmap,te.envmap,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.fog,te.lights,{emissive:{value:new Ke(0)}}]),vertexShader:ye.meshlambert_vert,fragmentShader:ye.meshlambert_frag},phong:{uniforms:ht([te.common,te.specularmap,te.envmap,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.fog,te.lights,{emissive:{value:new Ke(0)},specular:{value:new Ke(1118481)},shininess:{value:30}}]),vertexShader:ye.meshphong_vert,fragmentShader:ye.meshphong_frag},standard:{uniforms:ht([te.common,te.envmap,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.roughnessmap,te.metalnessmap,te.fog,te.lights,{emissive:{value:new Ke(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ye.meshphysical_vert,fragmentShader:ye.meshphysical_frag},toon:{uniforms:ht([te.common,te.aomap,te.lightmap,te.emissivemap,te.bumpmap,te.normalmap,te.displacementmap,te.gradientmap,te.fog,te.lights,{emissive:{value:new Ke(0)}}]),vertexShader:ye.meshtoon_vert,fragmentShader:ye.meshtoon_frag},matcap:{uniforms:ht([te.common,te.bumpmap,te.normalmap,te.displacementmap,te.fog,{matcap:{value:null}}]),vertexShader:ye.meshmatcap_vert,fragmentShader:ye.meshmatcap_frag},points:{uniforms:ht([te.points,te.fog]),vertexShader:ye.points_vert,fragmentShader:ye.points_frag},dashed:{uniforms:ht([te.common,te.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ye.linedashed_vert,fragmentShader:ye.linedashed_frag},depth:{uniforms:ht([te.common,te.displacementmap]),vertexShader:ye.depth_vert,fragmentShader:ye.depth_frag},normal:{uniforms:ht([te.common,te.bumpmap,te.normalmap,te.displacementmap,{opacity:{value:1}}]),vertexShader:ye.meshnormal_vert,fragmentShader:ye.meshnormal_frag},sprite:{uniforms:ht([te.sprite,te.fog]),vertexShader:ye.sprite_vert,fragmentShader:ye.sprite_frag},background:{uniforms:{uvTransform:{value:new He},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ye.background_vert,fragmentShader:ye.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new He}},vertexShader:ye.backgroundCube_vert,fragmentShader:ye.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ye.cube_vert,fragmentShader:ye.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ye.equirect_vert,fragmentShader:ye.equirect_frag},distanceRGBA:{uniforms:ht([te.common,te.displacementmap,{referencePosition:{value:new De},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ye.distanceRGBA_vert,fragmentShader:ye.distanceRGBA_frag},shadow:{uniforms:ht([te.lights,te.fog,{color:{value:new Ke(0)},opacity:{value:1}}]),vertexShader:ye.shadow_vert,fragmentShader:ye.shadow_frag}};At.physical={uniforms:ht([At.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new He},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new He},clearcoatNormalScale:{value:new dt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new He},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new He},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new He},sheen:{value:0},sheenColor:{value:new Ke(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new He},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new He},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new He},transmissionSamplerSize:{value:new dt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new He},attenuationDistance:{value:0},attenuationColor:{value:new Ke(0)},specularColor:{value:new Ke(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new He},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new He},anisotropyVector:{value:new dt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new He}}]),vertexShader:ye.meshphysical_vert,fragmentShader:ye.meshphysical_frag};const Sn={r:0,b:0,g:0},Nt=new Lr,Nf=new jt;function Ff(n,e,t,i,a,r,s){const o=new Ke(0);let f=r===!0?0:1,c,g,m=null,d=0,E=null;function b(M){let x=M.isScene===!0?M.background:null;return x&&x.isTexture&&(x=(M.backgroundBlurriness>0?t:e).get(x)),x}function T(M){let x=!1;const B=b(M);B===null?l(o,f):B&&B.isColor&&(l(B,1),x=!0);const L=n.xr.getEnvironmentBlendMode();L==="additive"?i.buffers.color.setClear(0,0,0,1,s):L==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,s),(n.autoClear||x)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function h(M,x){const B=b(x);B&&(B.isCubeTexture||B.mapping===kn)?(g===void 0&&(g=new Xe(new Pr(1,1,1),new kt({name:"BackgroundCubeMaterial",uniforms:xa(At.backgroundCube.uniforms),vertexShader:At.backgroundCube.vertexShader,fragmentShader:At.backgroundCube.fragmentShader,side:St,depthTest:!1,depthWrite:!1,fog:!1})),g.geometry.deleteAttribute("normal"),g.geometry.deleteAttribute("uv"),g.onBeforeRender=function(L,U,H){this.matrixWorld.copyPosition(H.matrixWorld)},Object.defineProperty(g.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),a.update(g)),Nt.copy(x.backgroundRotation),Nt.x*=-1,Nt.y*=-1,Nt.z*=-1,B.isCubeTexture&&B.isRenderTargetTexture===!1&&(Nt.y*=-1,Nt.z*=-1),g.material.uniforms.envMap.value=B,g.material.uniforms.flipEnvMap.value=B.isCubeTexture&&B.isRenderTargetTexture===!1?-1:1,g.material.uniforms.backgroundBlurriness.value=x.backgroundBlurriness,g.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,g.material.uniforms.backgroundRotation.value.setFromMatrix4(Nf.makeRotationFromEuler(Nt)),g.material.toneMapped=it.getTransfer(B.colorSpace)!==$e,(m!==B||d!==B.version||E!==n.toneMapping)&&(g.material.needsUpdate=!0,m=B,d=B.version,E=n.toneMapping),g.layers.enableAll(),M.unshift(g,g.geometry,g.material,0,0,null)):B&&B.isTexture&&(c===void 0&&(c=new Xe(new Ct(2,2),new kt({name:"BackgroundMaterial",uniforms:xa(At.background.uniforms),vertexShader:At.background.vertexShader,fragmentShader:At.background.fragmentShader,side:Qt,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),a.update(c)),c.material.uniforms.t2D.value=B,c.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,c.material.toneMapped=it.getTransfer(B.colorSpace)!==$e,B.matrixAutoUpdate===!0&&B.updateMatrix(),c.material.uniforms.uvTransform.value.copy(B.matrix),(m!==B||d!==B.version||E!==n.toneMapping)&&(c.material.needsUpdate=!0,m=B,d=B.version,E=n.toneMapping),c.layers.enableAll(),M.unshift(c,c.geometry,c.material,0,0,null))}function l(M,x){M.getRGB(Sn,yr(n)),i.buffers.color.setClear(Sn.r,Sn.g,Sn.b,x,s)}function R(){g!==void 0&&(g.geometry.dispose(),g.material.dispose()),c!==void 0&&(c.geometry.dispose(),c.material.dispose())}return{getClearColor:function(){return o},setClearColor:function(M,x=1){o.set(M),f=x,l(o,f)},getClearAlpha:function(){return f},setClearAlpha:function(M){f=M,l(o,f)},render:T,addToRenderList:h,dispose:R}}function Of(n,e){const t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},a=d(null);let r=a,s=!1;function o(_,C,k,G,W){let j=!1;const V=m(G,k,C);r!==V&&(r=V,c(r.object)),j=E(_,G,k,W),j&&b(_,G,k,W),W!==null&&e.update(W,n.ELEMENT_ARRAY_BUFFER),(j||s)&&(s=!1,x(_,C,k,G),W!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(W).buffer))}function f(){return n.createVertexArray()}function c(_){return n.bindVertexArray(_)}function g(_){return n.deleteVertexArray(_)}function m(_,C,k){const G=k.wireframe===!0;let W=i[_.id];W===void 0&&(W={},i[_.id]=W);let j=W[C.id];j===void 0&&(j={},W[C.id]=j);let V=j[G];return V===void 0&&(V=d(f()),j[G]=V),V}function d(_){const C=[],k=[],G=[];for(let W=0;W<t;W++)C[W]=0,k[W]=0,G[W]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:k,attributeDivisors:G,object:_,attributes:{},index:null}}function E(_,C,k,G){const W=r.attributes,j=C.attributes;let V=0;const Q=k.getAttributes();for(const z in Q)if(Q[z].location>=0){const Me=W[z];let Pe=j[z];if(Pe===void 0&&(z==="instanceMatrix"&&_.instanceMatrix&&(Pe=_.instanceMatrix),z==="instanceColor"&&_.instanceColor&&(Pe=_.instanceColor)),Me===void 0||Me.attribute!==Pe||Pe&&Me.data!==Pe.data)return!0;V++}return r.attributesNum!==V||r.index!==G}function b(_,C,k,G){const W={},j=C.attributes;let V=0;const Q=k.getAttributes();for(const z in Q)if(Q[z].location>=0){let Me=j[z];Me===void 0&&(z==="instanceMatrix"&&_.instanceMatrix&&(Me=_.instanceMatrix),z==="instanceColor"&&_.instanceColor&&(Me=_.instanceColor));const Pe={};Pe.attribute=Me,Me&&Me.data&&(Pe.data=Me.data),W[z]=Pe,V++}r.attributes=W,r.attributesNum=V,r.index=G}function T(){const _=r.newAttributes;for(let C=0,k=_.length;C<k;C++)_[C]=0}function h(_){l(_,0)}function l(_,C){const k=r.newAttributes,G=r.enabledAttributes,W=r.attributeDivisors;k[_]=1,G[_]===0&&(n.enableVertexAttribArray(_),G[_]=1),W[_]!==C&&(n.vertexAttribDivisor(_,C),W[_]=C)}function R(){const _=r.newAttributes,C=r.enabledAttributes;for(let k=0,G=C.length;k<G;k++)C[k]!==_[k]&&(n.disableVertexAttribArray(k),C[k]=0)}function M(_,C,k,G,W,j,V){V===!0?n.vertexAttribIPointer(_,C,k,W,j):n.vertexAttribPointer(_,C,k,G,W,j)}function x(_,C,k,G){T();const W=G.attributes,j=k.getAttributes(),V=C.defaultAttributeValues;for(const Q in j){const z=j[Q];if(z.location>=0){let me=W[Q];if(me===void 0&&(Q==="instanceMatrix"&&_.instanceMatrix&&(me=_.instanceMatrix),Q==="instanceColor"&&_.instanceColor&&(me=_.instanceColor)),me!==void 0){const Me=me.normalized,Pe=me.itemSize,Ve=e.get(me);if(Ve===void 0)continue;const Je=Ve.buffer,Y=Ve.type,ee=Ve.bytesPerElement,he=Y===n.INT||Y===n.UNSIGNED_INT||me.gpuType===Ar;if(me.isInterleavedBufferAttribute){const ae=me.data,xe=ae.stride,Re=me.offset;if(ae.isInstancedInterleavedBuffer){for(let Le=0;Le<z.locationSize;Le++)l(z.location+Le,ae.meshPerAttribute);_.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=ae.meshPerAttribute*ae.count)}else for(let Le=0;Le<z.locationSize;Le++)h(z.location+Le);n.bindBuffer(n.ARRAY_BUFFER,Je);for(let Le=0;Le<z.locationSize;Le++)M(z.location+Le,Pe/z.locationSize,Y,Me,xe*ee,(Re+Pe/z.locationSize*Le)*ee,he)}else{if(me.isInstancedBufferAttribute){for(let ae=0;ae<z.locationSize;ae++)l(z.location+ae,me.meshPerAttribute);_.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=me.meshPerAttribute*me.count)}else for(let ae=0;ae<z.locationSize;ae++)h(z.location+ae);n.bindBuffer(n.ARRAY_BUFFER,Je);for(let ae=0;ae<z.locationSize;ae++)M(z.location+ae,Pe/z.locationSize,Y,Me,Pe*ee,Pe/z.locationSize*ae*ee,he)}}else if(V!==void 0){const Me=V[Q];if(Me!==void 0)switch(Me.length){case 2:n.vertexAttrib2fv(z.location,Me);break;case 3:n.vertexAttrib3fv(z.location,Me);break;case 4:n.vertexAttrib4fv(z.location,Me);break;default:n.vertexAttrib1fv(z.location,Me)}}}}R()}function B(){H();for(const _ in i){const C=i[_];for(const k in C){const G=C[k];for(const W in G)g(G[W].object),delete G[W];delete C[k]}delete i[_]}}function L(_){if(i[_.id]===void 0)return;const C=i[_.id];for(const k in C){const G=C[k];for(const W in G)g(G[W].object),delete G[W];delete C[k]}delete i[_.id]}function U(_){for(const C in i){const k=i[C];if(k[_.id]===void 0)continue;const G=k[_.id];for(const W in G)g(G[W].object),delete G[W];delete k[_.id]}}function H(){v(),s=!0,r!==a&&(r=a,c(r.object))}function v(){a.geometry=null,a.program=null,a.wireframe=!1}return{setup:o,reset:H,resetDefaultState:v,dispose:B,releaseStatesOfGeometry:L,releaseStatesOfProgram:U,initAttributes:T,enableAttribute:h,disableUnusedAttributes:R}}function Bf(n,e,t){let i;function a(c){i=c}function r(c,g){n.drawArrays(i,c,g),t.update(g,i,1)}function s(c,g,m){m!==0&&(n.drawArraysInstanced(i,c,g,m),t.update(g,i,m))}function o(c,g,m){if(m===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,c,0,g,0,m);let E=0;for(let b=0;b<m;b++)E+=g[b];t.update(E,i,1)}function f(c,g,m,d){if(m===0)return;const E=e.get("WEBGL_multi_draw");if(E===null)for(let b=0;b<c.length;b++)s(c[b],g[b],d[b]);else{E.multiDrawArraysInstancedWEBGL(i,c,0,g,0,d,0,m);let b=0;for(let T=0;T<m;T++)b+=g[T]*d[T];t.update(b,i,1)}}this.setMode=a,this.render=r,this.renderInstances=s,this.renderMultiDraw=o,this.renderMultiDrawInstances=f}function Gf(n,e,t,i){let a;function r(){if(a!==void 0)return a;if(e.has("EXT_texture_filter_anisotropic")===!0){const U=e.get("EXT_texture_filter_anisotropic");a=n.getParameter(U.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else a=0;return a}function s(U){return!(U!==Pt&&i.convert(U)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(U){const H=U===Gn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(U!==Vt&&i.convert(U)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&U!==Gt&&!H)}function f(U){if(U==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";U="mediump"}return U==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const g=f(c);g!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",g,"instead."),c=g);const m=t.logarithmicDepthBuffer===!0,d=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),E=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),b=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),T=n.getParameter(n.MAX_TEXTURE_SIZE),h=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),l=n.getParameter(n.MAX_VERTEX_ATTRIBS),R=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),M=n.getParameter(n.MAX_VARYING_VECTORS),x=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),B=b>0,L=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:f,textureFormatReadable:s,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:m,reverseDepthBuffer:d,maxTextures:E,maxVertexTextures:b,maxTextureSize:T,maxCubemapSize:h,maxAttributes:l,maxVertexUniforms:R,maxVaryings:M,maxFragmentUniforms:x,vertexTextures:B,maxSamples:L}}function Hf(n){const e=this;let t=null,i=0,a=!1,r=!1;const s=new Er,o=new He,f={value:null,needsUpdate:!1};this.uniform=f,this.numPlanes=0,this.numIntersection=0,this.init=function(m,d){const E=m.length!==0||d||i!==0||a;return a=d,i=m.length,E},this.beginShadows=function(){r=!0,g(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(m,d){t=g(m,d,0)},this.setState=function(m,d,E){const b=m.clippingPlanes,T=m.clipIntersection,h=m.clipShadows,l=n.get(m);if(!a||b===null||b.length===0||r&&!h)r?g(null):c();else{const R=r?0:i,M=R*4;let x=l.clippingState||null;f.value=x,x=g(b,d,M,E);for(let B=0;B!==M;++B)x[B]=t[B];l.clippingState=x,this.numIntersection=T?this.numPlanes:0,this.numPlanes+=R}};function c(){f.value!==t&&(f.value=t,f.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function g(m,d,E,b){const T=m!==null?m.length:0;let h=null;if(T!==0){if(h=f.value,b!==!0||h===null){const l=E+T*4,R=d.matrixWorldInverse;o.getNormalMatrix(R),(h===null||h.length<l)&&(h=new Float32Array(l));for(let M=0,x=E;M!==T;++M,x+=4)s.copy(m[M]).applyMatrix4(R,o),s.normal.toArray(h,x),h[x+3]=s.constant}f.value=h,f.needsUpdate=!0}return e.numPlanes=T,e.numIntersection=0,h}}function Vf(n){let e=new WeakMap;function t(s,o){return o===Pi?s.mapping=_n:o===Li&&(s.mapping=en),s}function i(s){if(s&&s.isTexture){const o=s.mapping;if(o===Pi||o===Li)if(e.has(s)){const f=e.get(s).texture;return t(f,s.mapping)}else{const f=s.image;if(f&&f.height>0){const c=new $o(f.height);return c.fromEquirectangularTexture(n,s),e.set(s,c),s.addEventListener("dispose",a),t(c.texture,s.mapping)}else return null}}return s}function a(s){const o=s.target;o.removeEventListener("dispose",a);const f=e.get(o);f!==void 0&&(e.delete(o),f.dispose())}function r(){e=new WeakMap}return{get:i,dispose:r}}const Zt=4,Ba=[.125,.215,.35,.446,.526,.582],Bt=20,fi=new Qo,Ga=new Ke;let di=null,ui=0,hi=0,pi=!1;const Ot=(1+Math.sqrt(5))/2,Wt=1/Ot,Ha=[new De(-Ot,Wt,0),new De(Ot,Wt,0),new De(-Wt,0,Ot),new De(Wt,0,Ot),new De(0,Ot,-Wt),new De(0,Ot,Wt),new De(-1,1,-1),new De(1,1,-1),new De(-1,1,1),new De(1,1,1)];class Va{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,i=.1,a=100){di=this._renderer.getRenderTarget(),ui=this._renderer.getActiveCubeFace(),hi=this._renderer.getActiveMipmapLevel(),pi=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(e,i,a,r),t>0&&this._blur(r,0,0,t),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Wa(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=za(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(di,ui,hi),this._renderer.xr.enabled=pi,e.scissorTest=!1,Mn(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===_n||e.mapping===en?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),di=this._renderer.getRenderTarget(),ui=this._renderer.getActiveCubeFace(),hi=this._renderer.getActiveMipmapLevel(),pi=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:bt,minFilter:bt,generateMipmaps:!1,type:Gn,format:Pt,colorSpace:Hn,depthBuffer:!1},a=ka(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=ka(e,t,i);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=kf(r)),this._blurMaterial=zf(r,e,t)}return a}_compileMaterial(e){const t=new Xe(this._lodPlanes[0],e);this._renderer.compile(t,fi)}_sceneToCubeUV(e,t,i,a){const o=new fn(90,1,t,i),f=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],g=this._renderer,m=g.autoClear,d=g.toneMapping;g.getClearColor(Ga),g.toneMapping=Dt,g.autoClear=!1;const E=new ot({name:"PMREM.Background",side:St,depthWrite:!1,depthTest:!1}),b=new Xe(new Pr,E);let T=!1;const h=e.background;h?h.isColor&&(E.color.copy(h),e.background=null,T=!0):(E.color.copy(Ga),T=!0);for(let l=0;l<6;l++){const R=l%3;R===0?(o.up.set(0,f[l],0),o.lookAt(c[l],0,0)):R===1?(o.up.set(0,0,f[l]),o.lookAt(0,c[l],0)):(o.up.set(0,f[l],0),o.lookAt(0,0,c[l]));const M=this._cubeSize;Mn(a,R*M,l>2?M:0,M,M),g.setRenderTarget(a),T&&g.render(b,o),g.render(e,o)}b.geometry.dispose(),b.material.dispose(),g.toneMapping=d,g.autoClear=m,e.background=h}_textureToCubeUV(e,t){const i=this._renderer,a=e.mapping===_n||e.mapping===en;a?(this._cubemapMaterial===null&&(this._cubemapMaterial=Wa()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=za());const r=a?this._cubemapMaterial:this._equirectMaterial,s=new Xe(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=e;const f=this._cubeSize;Mn(t,0,0,3*f,2*f),i.setRenderTarget(t),i.render(s,fi)}_applyPMREM(e){const t=this._renderer,i=t.autoClear;t.autoClear=!1;const a=this._lodPlanes.length;for(let r=1;r<a;r++){const s=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=Ha[(a-r-1)%Ha.length];this._blur(e,r-1,r,s,o)}t.autoClear=i}_blur(e,t,i,a,r){const s=this._pingPongRenderTarget;this._halfBlur(e,s,t,i,a,"latitudinal",r),this._halfBlur(s,e,i,i,a,"longitudinal",r)}_halfBlur(e,t,i,a,r,s,o){const f=this._renderer,c=this._blurMaterial;s!=="latitudinal"&&s!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const g=3,m=new Xe(this._lodPlanes[a],c),d=c.uniforms,E=this._sizeLods[i]-1,b=isFinite(r)?Math.PI/(2*E):2*Math.PI/(2*Bt-1),T=r/b,h=isFinite(r)?1+Math.floor(g*T):Bt;h>Bt&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${h} samples when the maximum is set to ${Bt}`);const l=[];let R=0;for(let U=0;U<Bt;++U){const H=U/T,v=Math.exp(-H*H/2);l.push(v),U===0?R+=v:U<h&&(R+=2*v)}for(let U=0;U<l.length;U++)l[U]=l[U]/R;d.envMap.value=e.texture,d.samples.value=h,d.weights.value=l,d.latitudinal.value=s==="latitudinal",o&&(d.poleAxis.value=o);const{_lodMax:M}=this;d.dTheta.value=b,d.mipInt.value=M-i;const x=this._sizeLods[a],B=3*x*(a>M-Zt?a-M+Zt:0),L=4*(this._cubeSize-x);Mn(t,B,L,3*x,2*x),f.setRenderTarget(t),f.render(m,fi)}}function kf(n){const e=[],t=[],i=[];let a=n;const r=n-Zt+1+Ba.length;for(let s=0;s<r;s++){const o=Math.pow(2,a);t.push(o);let f=1/o;s>n-Zt?f=Ba[s-n+Zt-1]:s===0&&(f=0),i.push(f);const c=1/(o-2),g=-c,m=1+c,d=[g,g,m,g,m,m,g,g,m,m,g,m],E=6,b=6,T=3,h=2,l=1,R=new Float32Array(T*b*E),M=new Float32Array(h*b*E),x=new Float32Array(l*b*E);for(let L=0;L<E;L++){const U=L%3*2/3-1,H=L>2?0:-1,v=[U,H,0,U+2/3,H,0,U+2/3,H+1,0,U,H,0,U+2/3,H+1,0,U,H+1,0];R.set(v,T*b*L),M.set(d,h*b*L);const _=[L,L,L,L,L,L];x.set(_,l*b*L)}const B=new Vn;B.setAttribute("position",new wn(R,T)),B.setAttribute("uv",new wn(M,h)),B.setAttribute("faceIndex",new wn(x,l)),e.push(B),a>Zt&&a--}return{lodPlanes:e,sizeLods:t,sigmas:i}}function ka(n,e,t){const i=new Jt(n,e,t);return i.texture.mapping=kn,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Mn(n,e,t,i,a){n.viewport.set(e,t,i,a),n.scissor.set(e,t,i,a)}function zf(n,e,t){const i=new Float32Array(Bt),a=new De(0,1,0);return new kt({name:"SphericalGaussianBlur",defines:{n:Bt,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:a}},vertexShader:Gi(),fragmentShader:`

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
		`,blending:Ht,depthTest:!1,depthWrite:!1})}function za(){return new kt({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Gi(),fragmentShader:`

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
		`,blending:Ht,depthTest:!1,depthWrite:!1})}function Wa(){return new kt({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Gi(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Ht,depthTest:!1,depthWrite:!1})}function Gi(){return`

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
	`}function Wf(n){let e=new WeakMap,t=null;function i(o){if(o&&o.isTexture){const f=o.mapping,c=f===Pi||f===Li,g=f===_n||f===en;if(c||g){let m=e.get(o);const d=m!==void 0?m.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==d)return t===null&&(t=new Va(n)),m=c?t.fromEquirectangular(o,m):t.fromCubemap(o,m),m.texture.pmremVersion=o.pmremVersion,e.set(o,m),m.texture;if(m!==void 0)return m.texture;{const E=o.image;return c&&E&&E.height>0||g&&E&&a(E)?(t===null&&(t=new Va(n)),m=c?t.fromEquirectangular(o):t.fromCubemap(o),m.texture.pmremVersion=o.pmremVersion,e.set(o,m),o.addEventListener("dispose",r),m.texture):null}}}return o}function a(o){let f=0;const c=6;for(let g=0;g<c;g++)o[g]!==void 0&&f++;return f===c}function r(o){const f=o.target;f.removeEventListener("dispose",r);const c=e.get(f);c!==void 0&&(e.delete(f),c.dispose())}function s(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:i,dispose:s}}function Xf(n){const e={};function t(i){if(e[i]!==void 0)return e[i];let a;switch(i){case"WEBGL_depth_texture":a=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":a=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":a=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":a=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:a=n.getExtension(i)}return e[i]=a,a}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){const a=t(i);return a===null&&Xt("THREE.WebGLRenderer: "+i+" extension not supported."),a}}}function Yf(n,e,t,i){const a={},r=new WeakMap;function s(m){const d=m.target;d.index!==null&&e.remove(d.index);for(const b in d.attributes)e.remove(d.attributes[b]);d.removeEventListener("dispose",s),delete a[d.id];const E=r.get(d);E&&(e.remove(E),r.delete(d)),i.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,t.memory.geometries--}function o(m,d){return a[d.id]===!0||(d.addEventListener("dispose",s),a[d.id]=!0,t.memory.geometries++),d}function f(m){const d=m.attributes;for(const E in d)e.update(d[E],n.ARRAY_BUFFER)}function c(m){const d=[],E=m.index,b=m.attributes.position;let T=0;if(E!==null){const R=E.array;T=E.version;for(let M=0,x=R.length;M<x;M+=3){const B=R[M+0],L=R[M+1],U=R[M+2];d.push(B,L,L,U,U,B)}}else if(b!==void 0){const R=b.array;T=b.version;for(let M=0,x=R.length/3-1;M<x;M+=3){const B=M+0,L=M+1,U=M+2;d.push(B,L,L,U,U,B)}}else return;const h=new(ns(d)?es:ts)(d,1);h.version=T;const l=r.get(m);l&&e.remove(l),r.set(m,h)}function g(m){const d=r.get(m);if(d){const E=m.index;E!==null&&d.version<E.version&&c(m)}else c(m);return r.get(m)}return{get:o,update:f,getWireframeAttribute:g}}function Kf(n,e,t){let i;function a(d){i=d}let r,s;function o(d){r=d.type,s=d.bytesPerElement}function f(d,E){n.drawElements(i,E,r,d*s),t.update(E,i,1)}function c(d,E,b){b!==0&&(n.drawElementsInstanced(i,E,r,d*s,b),t.update(E,i,b))}function g(d,E,b){if(b===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,E,0,r,d,0,b);let h=0;for(let l=0;l<b;l++)h+=E[l];t.update(h,i,1)}function m(d,E,b,T){if(b===0)return;const h=e.get("WEBGL_multi_draw");if(h===null)for(let l=0;l<d.length;l++)c(d[l]/s,E[l],T[l]);else{h.multiDrawElementsInstancedWEBGL(i,E,0,r,d,0,T,0,b);let l=0;for(let R=0;R<b;R++)l+=E[R]*T[R];t.update(l,i,1)}}this.setMode=a,this.setIndex=o,this.render=f,this.renderInstances=c,this.renderMultiDraw=g,this.renderMultiDrawInstances=m}function qf(n){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,s,o){switch(t.calls++,s){case n.TRIANGLES:t.triangles+=o*(r/3);break;case n.LINES:t.lines+=o*(r/2);break;case n.LINE_STRIP:t.lines+=o*(r-1);break;case n.LINE_LOOP:t.lines+=o*r;break;case n.POINTS:t.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",s);break}}function a(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:a,update:i}}function $f(n,e,t){const i=new WeakMap,a=new pt;function r(s,o,f){const c=s.morphTargetInfluences,g=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,m=g!==void 0?g.length:0;let d=i.get(o);if(d===void 0||d.count!==m){let v=function(){U.dispose(),i.delete(o),o.removeEventListener("dispose",v)};d!==void 0&&d.texture.dispose();const E=o.morphAttributes.position!==void 0,b=o.morphAttributes.normal!==void 0,T=o.morphAttributes.color!==void 0,h=o.morphAttributes.position||[],l=o.morphAttributes.normal||[],R=o.morphAttributes.color||[];let M=0;E===!0&&(M=1),b===!0&&(M=2),T===!0&&(M=3);let x=o.attributes.position.count*M,B=1;x>e.maxTextureSize&&(B=Math.ceil(x/e.maxTextureSize),x=e.maxTextureSize);const L=new Float32Array(x*B*4*m),U=new wr(L,x,B,m);U.type=Gt,U.needsUpdate=!0;const H=M*4;for(let _=0;_<m;_++){const C=h[_],k=l[_],G=R[_],W=x*B*4*_;for(let j=0;j<C.count;j++){const V=j*H;E===!0&&(a.fromBufferAttribute(C,j),L[W+V+0]=a.x,L[W+V+1]=a.y,L[W+V+2]=a.z,L[W+V+3]=0),b===!0&&(a.fromBufferAttribute(k,j),L[W+V+4]=a.x,L[W+V+5]=a.y,L[W+V+6]=a.z,L[W+V+7]=0),T===!0&&(a.fromBufferAttribute(G,j),L[W+V+8]=a.x,L[W+V+9]=a.y,L[W+V+10]=a.z,L[W+V+11]=G.itemSize===4?a.w:1)}}d={count:m,texture:U,size:new dt(x,B)},i.set(o,d),o.addEventListener("dispose",v)}if(s.isInstancedMesh===!0&&s.morphTexture!==null)f.getUniforms().setValue(n,"morphTexture",s.morphTexture,t);else{let E=0;for(let T=0;T<c.length;T++)E+=c[T];const b=o.morphTargetsRelative?1:1-E;f.getUniforms().setValue(n,"morphTargetBaseInfluence",b),f.getUniforms().setValue(n,"morphTargetInfluences",c)}f.getUniforms().setValue(n,"morphTargetsTexture",d.texture,t),f.getUniforms().setValue(n,"morphTargetsTextureSize",d.size)}return{update:r}}function Zf(n,e,t,i){let a=new WeakMap;function r(f){const c=i.render.frame,g=f.geometry,m=e.get(f,g);if(a.get(m)!==c&&(e.update(m),a.set(m,c)),f.isInstancedMesh&&(f.hasEventListener("dispose",o)===!1&&f.addEventListener("dispose",o),a.get(f)!==c&&(t.update(f.instanceMatrix,n.ARRAY_BUFFER),f.instanceColor!==null&&t.update(f.instanceColor,n.ARRAY_BUFFER),a.set(f,c))),f.isSkinnedMesh){const d=f.skeleton;a.get(d)!==c&&(d.update(),a.set(d,c))}return m}function s(){a=new WeakMap}function o(f){const c=f.target;c.removeEventListener("dispose",o),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:r,dispose:s}}const Or=new Tr,Xa=new gr(1,1),Br=new wr,Gr=new hs,Hr=new us,Ya=[],Ka=[],qa=new Float32Array(16),$a=new Float32Array(9),Za=new Float32Array(4);function tn(n,e,t){const i=n[0];if(i<=0||i>0)return n;const a=e*t;let r=Ya[a];if(r===void 0&&(r=new Float32Array(a),Ya[a]=r),e!==0){i.toArray(r,0);for(let s=1,o=0;s!==e;++s)o+=t,n[s].toArray(r,o)}return r}function at(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function rt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function zn(n,e){let t=Ka[e];t===void 0&&(t=new Int32Array(e),Ka[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function jf(n,e){const t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function Jf(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(at(t,e))return;n.uniform2fv(this.addr,e),rt(t,e)}}function Qf(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(at(t,e))return;n.uniform3fv(this.addr,e),rt(t,e)}}function ed(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(at(t,e))return;n.uniform4fv(this.addr,e),rt(t,e)}}function td(n,e){const t=this.cache,i=e.elements;if(i===void 0){if(at(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),rt(t,e)}else{if(at(t,i))return;Za.set(i),n.uniformMatrix2fv(this.addr,!1,Za),rt(t,i)}}function nd(n,e){const t=this.cache,i=e.elements;if(i===void 0){if(at(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),rt(t,e)}else{if(at(t,i))return;$a.set(i),n.uniformMatrix3fv(this.addr,!1,$a),rt(t,i)}}function id(n,e){const t=this.cache,i=e.elements;if(i===void 0){if(at(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),rt(t,e)}else{if(at(t,i))return;qa.set(i),n.uniformMatrix4fv(this.addr,!1,qa),rt(t,i)}}function ad(n,e){const t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function rd(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(at(t,e))return;n.uniform2iv(this.addr,e),rt(t,e)}}function od(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(at(t,e))return;n.uniform3iv(this.addr,e),rt(t,e)}}function sd(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(at(t,e))return;n.uniform4iv(this.addr,e),rt(t,e)}}function ld(n,e){const t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function cd(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(at(t,e))return;n.uniform2uiv(this.addr,e),rt(t,e)}}function fd(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(at(t,e))return;n.uniform3uiv(this.addr,e),rt(t,e)}}function dd(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(at(t,e))return;n.uniform4uiv(this.addr,e),rt(t,e)}}function ud(n,e,t){const i=this.cache,a=t.allocateTextureUnit();i[0]!==a&&(n.uniform1i(this.addr,a),i[0]=a);let r;this.type===n.SAMPLER_2D_SHADOW?(Xa.compareFunction=vr,r=Xa):r=Or,t.setTexture2D(e||r,a)}function hd(n,e,t){const i=this.cache,a=t.allocateTextureUnit();i[0]!==a&&(n.uniform1i(this.addr,a),i[0]=a),t.setTexture3D(e||Gr,a)}function pd(n,e,t){const i=this.cache,a=t.allocateTextureUnit();i[0]!==a&&(n.uniform1i(this.addr,a),i[0]=a),t.setTextureCube(e||Hr,a)}function md(n,e,t){const i=this.cache,a=t.allocateTextureUnit();i[0]!==a&&(n.uniform1i(this.addr,a),i[0]=a),t.setTexture2DArray(e||Br,a)}function _d(n){switch(n){case 5126:return jf;case 35664:return Jf;case 35665:return Qf;case 35666:return ed;case 35674:return td;case 35675:return nd;case 35676:return id;case 5124:case 35670:return ad;case 35667:case 35671:return rd;case 35668:case 35672:return od;case 35669:case 35673:return sd;case 5125:return ld;case 36294:return cd;case 36295:return fd;case 36296:return dd;case 35678:case 36198:case 36298:case 36306:case 35682:return ud;case 35679:case 36299:case 36307:return hd;case 35680:case 36300:case 36308:case 36293:return pd;case 36289:case 36303:case 36311:case 36292:return md}}function gd(n,e){n.uniform1fv(this.addr,e)}function vd(n,e){const t=tn(e,this.size,2);n.uniform2fv(this.addr,t)}function Ed(n,e){const t=tn(e,this.size,3);n.uniform3fv(this.addr,t)}function Sd(n,e){const t=tn(e,this.size,4);n.uniform4fv(this.addr,t)}function Md(n,e){const t=tn(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function xd(n,e){const t=tn(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function Td(n,e){const t=tn(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function Ad(n,e){n.uniform1iv(this.addr,e)}function bd(n,e){n.uniform2iv(this.addr,e)}function Rd(n,e){n.uniform3iv(this.addr,e)}function Cd(n,e){n.uniform4iv(this.addr,e)}function wd(n,e){n.uniform1uiv(this.addr,e)}function yd(n,e){n.uniform2uiv(this.addr,e)}function Pd(n,e){n.uniform3uiv(this.addr,e)}function Ld(n,e){n.uniform4uiv(this.addr,e)}function Dd(n,e,t){const i=this.cache,a=e.length,r=zn(t,a);at(i,r)||(n.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)t.setTexture2D(e[s]||Or,r[s])}function Id(n,e,t){const i=this.cache,a=e.length,r=zn(t,a);at(i,r)||(n.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)t.setTexture3D(e[s]||Gr,r[s])}function Ud(n,e,t){const i=this.cache,a=e.length,r=zn(t,a);at(i,r)||(n.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)t.setTextureCube(e[s]||Hr,r[s])}function Nd(n,e,t){const i=this.cache,a=e.length,r=zn(t,a);at(i,r)||(n.uniform1iv(this.addr,r),rt(i,r));for(let s=0;s!==a;++s)t.setTexture2DArray(e[s]||Br,r[s])}function Fd(n){switch(n){case 5126:return gd;case 35664:return vd;case 35665:return Ed;case 35666:return Sd;case 35674:return Md;case 35675:return xd;case 35676:return Td;case 5124:case 35670:return Ad;case 35667:case 35671:return bd;case 35668:case 35672:return Rd;case 35669:case 35673:return Cd;case 5125:return wd;case 36294:return yd;case 36295:return Pd;case 36296:return Ld;case 35678:case 36198:case 36298:case 36306:case 35682:return Dd;case 35679:case 36299:case 36307:return Id;case 35680:case 36300:case 36308:case 36293:return Ud;case 36289:case 36303:case 36311:case 36292:return Nd}}class Od{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=_d(t.type)}}class Bd{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Fd(t.type)}}class Gd{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){const a=this.seq;for(let r=0,s=a.length;r!==s;++r){const o=a[r];o.setValue(e,t[o.id],i)}}}const mi=/(\w+)(\])?(\[|\.)?/g;function ja(n,e){n.seq.push(e),n.map[e.id]=e}function Hd(n,e,t){const i=n.name,a=i.length;for(mi.lastIndex=0;;){const r=mi.exec(i),s=mi.lastIndex;let o=r[1];const f=r[2]==="]",c=r[3];if(f&&(o=o|0),c===void 0||c==="["&&s+2===a){ja(t,c===void 0?new Od(o,n,e):new Bd(o,n,e));break}else{let m=t.map[o];m===void 0&&(m=new Gd(o),ja(t,m)),t=m}}}class Dn{constructor(e,t){this.seq=[],this.map={};const i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<i;++a){const r=e.getActiveUniform(t,a),s=e.getUniformLocation(t,r.name);Hd(r,s,this)}}setValue(e,t,i,a){const r=this.map[t];r!==void 0&&r.setValue(e,i,a)}setOptional(e,t,i){const a=t[i];a!==void 0&&this.setValue(e,i,a)}static upload(e,t,i,a){for(let r=0,s=t.length;r!==s;++r){const o=t[r],f=i[o.id];f.needsUpdate!==!1&&o.setValue(e,f.value,a)}}static seqWithValue(e,t){const i=[];for(let a=0,r=e.length;a!==r;++a){const s=e[a];s.id in t&&i.push(s)}return i}}function Ja(n,e,t){const i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}const Vd=37297;let kd=0;function zd(n,e){const t=n.split(`
`),i=[],a=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let s=a;s<r;s++){const o=s+1;i.push(`${o===e?">":" "} ${o}: ${t[s]}`)}return i.join(`
`)}const Qa=new He;function Wd(n){it._getMatrix(Qa,it.workingColorSpace,n);const e=`mat3( ${Qa.elements.map(t=>t.toFixed(4))} )`;switch(it.getTransfer(n)){case Dr:return[e,"LinearTransferOETF"];case $e:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[e,"LinearTransferOETF"]}}function er(n,e,t){const i=n.getShaderParameter(e,n.COMPILE_STATUS),a=n.getShaderInfoLog(e).trim();if(i&&a==="")return"";const r=/ERROR: 0:(\d+)/.exec(a);if(r){const s=parseInt(r[1]);return t.toUpperCase()+`

`+a+`

`+zd(n.getShaderSource(e),s)}else return a}function Xd(n,e){const t=Wd(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function Yd(n,e){let t;switch(e){case ds:t="Linear";break;case fs:t="Reinhard";break;case cs:t="Cineon";break;case ls:t="ACESFilmic";break;case ss:t="AgX";break;case os:t="Neutral";break;case rs:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const xn=new De;function Kd(){it.getLuminanceCoefficients(xn);const n=xn.x.toFixed(4),e=xn.y.toFixed(4),t=xn.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function qd(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ln).join(`
`)}function $d(n){const e=[];for(const t in n){const i=n[t];i!==!1&&e.push("#define "+t+" "+i)}return e.join(`
`)}function Zd(n,e){const t={},i=n.getProgramParameter(e,n.ACTIVE_ATTRIBUTES);for(let a=0;a<i;a++){const r=n.getActiveAttrib(e,a),s=r.name;let o=1;r.type===n.FLOAT_MAT2&&(o=2),r.type===n.FLOAT_MAT3&&(o=3),r.type===n.FLOAT_MAT4&&(o=4),t[s]={type:r.type,location:n.getAttribLocation(e,s),locationSize:o}}return t}function ln(n){return n!==""}function tr(n,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function nr(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const jd=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ui(n){return n.replace(jd,Qd)}const Jd=new Map;function Qd(n,e){let t=ye[e];if(t===void 0){const i=Jd.get(e);if(i!==void 0)t=ye[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i);else throw new Error("Can not resolve #include <"+e+">")}return Ui(t)}const eu=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function ir(n){return n.replace(eu,tu)}function tu(n,e,t,i){let a="";for(let r=parseInt(e);r<parseInt(t);r++)a+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return a}function ar(n){let e=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?e+=`
#define HIGH_PRECISION`:n.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function nu(n){let e="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===Sr?e="SHADOWMAP_TYPE_PCF":n.shadowMapType===as?e="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===yt&&(e="SHADOWMAP_TYPE_VSM"),e}function iu(n){let e="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case _n:case en:e="ENVMAP_TYPE_CUBE";break;case kn:e="ENVMAP_TYPE_CUBE_UV";break}return e}function au(n){let e="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case en:e="ENVMAP_MODE_REFRACTION";break}return e}function ru(n){let e="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case gs:e="ENVMAP_BLENDING_MULTIPLY";break;case _s:e="ENVMAP_BLENDING_MIX";break;case ms:e="ENVMAP_BLENDING_ADD";break}return e}function ou(n){const e=n.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,i=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:i,maxMip:t}}function su(n,e,t,i){const a=n.getContext(),r=t.defines;let s=t.vertexShader,o=t.fragmentShader;const f=nu(t),c=iu(t),g=au(t),m=ru(t),d=ou(t),E=qd(t),b=$d(r),T=a.createProgram();let h,l,R=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(h=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,b].filter(ln).join(`
`),h.length>0&&(h+=`
`),l=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,b].filter(ln).join(`
`),l.length>0&&(l+=`
`)):(h=[ar(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,b,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+g:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+f:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ln).join(`
`),l=[ar(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,b,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+g:"",t.envMap?"#define "+m:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+f:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Dt?"#define TONE_MAPPING":"",t.toneMapping!==Dt?ye.tonemapping_pars_fragment:"",t.toneMapping!==Dt?Yd("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",ye.colorspace_pars_fragment,Xd("linearToOutputTexel",t.outputColorSpace),Kd(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(ln).join(`
`)),s=Ui(s),s=tr(s,t),s=nr(s,t),o=Ui(o),o=tr(o,t),o=nr(o,t),s=ir(s),o=ir(o),t.isRawShaderMaterial!==!0&&(R=`#version 300 es
`,h=[E,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+h,l=["#define varying in",t.glslVersion===Aa?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Aa?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+l);const M=R+h+s,x=R+l+o,B=Ja(a,a.VERTEX_SHADER,M),L=Ja(a,a.FRAGMENT_SHADER,x);a.attachShader(T,B),a.attachShader(T,L),t.index0AttributeName!==void 0?a.bindAttribLocation(T,0,t.index0AttributeName):t.morphTargets===!0&&a.bindAttribLocation(T,0,"position"),a.linkProgram(T);function U(C){if(n.debug.checkShaderErrors){const k=a.getProgramInfoLog(T).trim(),G=a.getShaderInfoLog(B).trim(),W=a.getShaderInfoLog(L).trim();let j=!0,V=!0;if(a.getProgramParameter(T,a.LINK_STATUS)===!1)if(j=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(a,T,B,L);else{const Q=er(a,B,"vertex"),z=er(a,L,"fragment");console.error("THREE.WebGLProgram: Shader Error "+a.getError()+" - VALIDATE_STATUS "+a.getProgramParameter(T,a.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+k+`
`+Q+`
`+z)}else k!==""?console.warn("THREE.WebGLProgram: Program Info Log:",k):(G===""||W==="")&&(V=!1);V&&(C.diagnostics={runnable:j,programLog:k,vertexShader:{log:G,prefix:h},fragmentShader:{log:W,prefix:l}})}a.deleteShader(B),a.deleteShader(L),H=new Dn(a,T),v=Zd(a,T)}let H;this.getUniforms=function(){return H===void 0&&U(this),H};let v;this.getAttributes=function(){return v===void 0&&U(this),v};let _=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return _===!1&&(_=a.getProgramParameter(T,Vd)),_},this.destroy=function(){i.releaseStatesOfProgram(this),a.deleteProgram(T),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=kd++,this.cacheKey=e,this.usedTimes=1,this.program=T,this.vertexShader=B,this.fragmentShader=L,this}let lu=0;class cu{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,i=e.fragmentShader,a=this._getShaderStage(t),r=this._getShaderStage(i),s=this._getShaderCacheForMaterial(e);return s.has(a)===!1&&(s.add(a),a.usedTimes++),s.has(r)===!1&&(s.add(r),r.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){const t=this.shaderCache;let i=t.get(e);return i===void 0&&(i=new fu(e),t.set(e,i)),i}}class fu{constructor(e){this.id=lu++,this.code=e,this.usedTimes=0}}function du(n,e,t,i,a,r,s){const o=new is,f=new cu,c=new Set,g=[],m=a.logarithmicDepthBuffer,d=a.vertexTextures;let E=a.precision;const b={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function T(v){return c.add(v),v===0?"uv":`uv${v}`}function h(v,_,C,k,G){const W=k.fog,j=G.geometry,V=v.isMeshStandardMaterial?k.environment:null,Q=(v.isMeshStandardMaterial?t:e).get(v.envMap||V),z=Q&&Q.mapping===kn?Q.image.height:null,me=b[v.type];v.precision!==null&&(E=a.getMaxPrecision(v.precision),E!==v.precision&&console.warn("THREE.WebGLProgram.getParameters:",v.precision,"not supported, using",E,"instead."));const Me=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,Pe=Me!==void 0?Me.length:0;let Ve=0;j.morphAttributes.position!==void 0&&(Ve=1),j.morphAttributes.normal!==void 0&&(Ve=2),j.morphAttributes.color!==void 0&&(Ve=3);let Je,Y,ee,he;if(me){const We=At[me];Je=We.vertexShader,Y=We.fragmentShader}else Je=v.vertexShader,Y=v.fragmentShader,f.update(v),ee=f.getVertexShaderID(v),he=f.getFragmentShaderID(v);const ae=n.getRenderTarget(),xe=n.state.buffers.depth.getReversed(),Re=G.isInstancedMesh===!0,Le=G.isBatchedMesh===!0,je=!!v.map,Fe=!!v.matcap,tt=!!Q,A=!!v.aoMap,_t=!!v.lightMap,Ie=!!v.bumpMap,Ue=!!v.normalMap,_e=!!v.displacementMap,qe=!!v.emissiveMap,ge=!!v.metalnessMap,S=!!v.roughnessMap,u=v.anisotropy>0,I=v.clearcoat>0,K=v.dispersion>0,$=v.iridescence>0,X=v.sheen>0,pe=v.transmission>0,re=u&&!!v.anisotropyMap,ce=I&&!!v.clearcoatMap,Oe=I&&!!v.clearcoatNormalMap,J=I&&!!v.clearcoatRoughnessMap,fe=$&&!!v.iridescenceMap,Se=$&&!!v.iridescenceThicknessMap,Te=X&&!!v.sheenColorMap,de=X&&!!v.sheenRoughnessMap,Ne=!!v.specularMap,we=!!v.specularColorMap,Ye=!!v.specularIntensityMap,w=pe&&!!v.transmissionMap,ne=pe&&!!v.thicknessMap,O=!!v.gradientMap,q=!!v.alphaMap,se=v.alphaTest>0,oe=!!v.alphaHash,Ce=!!v.extensions;let Qe=Dt;v.toneMapped&&(ae===null||ae.isXRRenderTarget===!0)&&(Qe=n.toneMapping);const lt={shaderID:me,shaderType:v.type,shaderName:v.name,vertexShader:Je,fragmentShader:Y,defines:v.defines,customVertexShaderID:ee,customFragmentShaderID:he,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:E,batching:Le,batchingColor:Le&&G._colorsTexture!==null,instancing:Re,instancingColor:Re&&G.instanceColor!==null,instancingMorph:Re&&G.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:ae===null?n.outputColorSpace:ae.isXRRenderTarget===!0?ae.texture.colorSpace:Hn,alphaToCoverage:!!v.alphaToCoverage,map:je,matcap:Fe,envMap:tt,envMapMode:tt&&Q.mapping,envMapCubeUVHeight:z,aoMap:A,lightMap:_t,bumpMap:Ie,normalMap:Ue,displacementMap:d&&_e,emissiveMap:qe,normalMapObjectSpace:Ue&&v.normalMapType===Jo,normalMapTangentSpace:Ue&&v.normalMapType===jo,metalnessMap:ge,roughnessMap:S,anisotropy:u,anisotropyMap:re,clearcoat:I,clearcoatMap:ce,clearcoatNormalMap:Oe,clearcoatRoughnessMap:J,dispersion:K,iridescence:$,iridescenceMap:fe,iridescenceThicknessMap:Se,sheen:X,sheenColorMap:Te,sheenRoughnessMap:de,specularMap:Ne,specularColorMap:we,specularIntensityMap:Ye,transmission:pe,transmissionMap:w,thicknessMap:ne,gradientMap:O,opaque:v.transparent===!1&&v.blending===yn&&v.alphaToCoverage===!1,alphaMap:q,alphaTest:se,alphaHash:oe,combine:v.combine,mapUv:je&&T(v.map.channel),aoMapUv:A&&T(v.aoMap.channel),lightMapUv:_t&&T(v.lightMap.channel),bumpMapUv:Ie&&T(v.bumpMap.channel),normalMapUv:Ue&&T(v.normalMap.channel),displacementMapUv:_e&&T(v.displacementMap.channel),emissiveMapUv:qe&&T(v.emissiveMap.channel),metalnessMapUv:ge&&T(v.metalnessMap.channel),roughnessMapUv:S&&T(v.roughnessMap.channel),anisotropyMapUv:re&&T(v.anisotropyMap.channel),clearcoatMapUv:ce&&T(v.clearcoatMap.channel),clearcoatNormalMapUv:Oe&&T(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:J&&T(v.clearcoatRoughnessMap.channel),iridescenceMapUv:fe&&T(v.iridescenceMap.channel),iridescenceThicknessMapUv:Se&&T(v.iridescenceThicknessMap.channel),sheenColorMapUv:Te&&T(v.sheenColorMap.channel),sheenRoughnessMapUv:de&&T(v.sheenRoughnessMap.channel),specularMapUv:Ne&&T(v.specularMap.channel),specularColorMapUv:we&&T(v.specularColorMap.channel),specularIntensityMapUv:Ye&&T(v.specularIntensityMap.channel),transmissionMapUv:w&&T(v.transmissionMap.channel),thicknessMapUv:ne&&T(v.thicknessMap.channel),alphaMapUv:q&&T(v.alphaMap.channel),vertexTangents:!!j.attributes.tangent&&(Ue||u),vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pointsUvs:G.isPoints===!0&&!!j.attributes.uv&&(je||q),fog:!!W,useFog:v.fog===!0,fogExp2:!!W&&W.isFogExp2,flatShading:v.flatShading===!0,sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:m,reverseDepthBuffer:xe,skinning:G.isSkinnedMesh===!0,morphTargets:j.morphAttributes.position!==void 0,morphNormals:j.morphAttributes.normal!==void 0,morphColors:j.morphAttributes.color!==void 0,morphTargetsCount:Pe,morphTextureStride:Ve,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbes:_.numLightProbes,numClippingPlanes:s.numPlanes,numClipIntersection:s.numIntersection,dithering:v.dithering,shadowMapEnabled:n.shadowMap.enabled&&C.length>0,shadowMapType:n.shadowMap.type,toneMapping:Qe,decodeVideoTexture:je&&v.map.isVideoTexture===!0&&it.getTransfer(v.map.colorSpace)===$e,decodeVideoTextureEmissive:qe&&v.emissiveMap.isVideoTexture===!0&&it.getTransfer(v.emissiveMap.colorSpace)===$e,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===ct,flipSided:v.side===St,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:Ce&&v.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ce&&v.extensions.multiDraw===!0||Le)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return lt.vertexUv1s=c.has(1),lt.vertexUv2s=c.has(2),lt.vertexUv3s=c.has(3),c.clear(),lt}function l(v){const _=[];if(v.shaderID?_.push(v.shaderID):(_.push(v.customVertexShaderID),_.push(v.customFragmentShaderID)),v.defines!==void 0)for(const C in v.defines)_.push(C),_.push(v.defines[C]);return v.isRawShaderMaterial===!1&&(R(_,v),M(_,v),_.push(n.outputColorSpace)),_.push(v.customProgramCacheKey),_.join()}function R(v,_){v.push(_.precision),v.push(_.outputColorSpace),v.push(_.envMapMode),v.push(_.envMapCubeUVHeight),v.push(_.mapUv),v.push(_.alphaMapUv),v.push(_.lightMapUv),v.push(_.aoMapUv),v.push(_.bumpMapUv),v.push(_.normalMapUv),v.push(_.displacementMapUv),v.push(_.emissiveMapUv),v.push(_.metalnessMapUv),v.push(_.roughnessMapUv),v.push(_.anisotropyMapUv),v.push(_.clearcoatMapUv),v.push(_.clearcoatNormalMapUv),v.push(_.clearcoatRoughnessMapUv),v.push(_.iridescenceMapUv),v.push(_.iridescenceThicknessMapUv),v.push(_.sheenColorMapUv),v.push(_.sheenRoughnessMapUv),v.push(_.specularMapUv),v.push(_.specularColorMapUv),v.push(_.specularIntensityMapUv),v.push(_.transmissionMapUv),v.push(_.thicknessMapUv),v.push(_.combine),v.push(_.fogExp2),v.push(_.sizeAttenuation),v.push(_.morphTargetsCount),v.push(_.morphAttributeCount),v.push(_.numDirLights),v.push(_.numPointLights),v.push(_.numSpotLights),v.push(_.numSpotLightMaps),v.push(_.numHemiLights),v.push(_.numRectAreaLights),v.push(_.numDirLightShadows),v.push(_.numPointLightShadows),v.push(_.numSpotLightShadows),v.push(_.numSpotLightShadowsWithMaps),v.push(_.numLightProbes),v.push(_.shadowMapType),v.push(_.toneMapping),v.push(_.numClippingPlanes),v.push(_.numClipIntersection),v.push(_.depthPacking)}function M(v,_){o.disableAll(),_.supportsVertexTextures&&o.enable(0),_.instancing&&o.enable(1),_.instancingColor&&o.enable(2),_.instancingMorph&&o.enable(3),_.matcap&&o.enable(4),_.envMap&&o.enable(5),_.normalMapObjectSpace&&o.enable(6),_.normalMapTangentSpace&&o.enable(7),_.clearcoat&&o.enable(8),_.iridescence&&o.enable(9),_.alphaTest&&o.enable(10),_.vertexColors&&o.enable(11),_.vertexAlphas&&o.enable(12),_.vertexUv1s&&o.enable(13),_.vertexUv2s&&o.enable(14),_.vertexUv3s&&o.enable(15),_.vertexTangents&&o.enable(16),_.anisotropy&&o.enable(17),_.alphaHash&&o.enable(18),_.batching&&o.enable(19),_.dispersion&&o.enable(20),_.batchingColor&&o.enable(21),v.push(o.mask),o.disableAll(),_.fog&&o.enable(0),_.useFog&&o.enable(1),_.flatShading&&o.enable(2),_.logarithmicDepthBuffer&&o.enable(3),_.reverseDepthBuffer&&o.enable(4),_.skinning&&o.enable(5),_.morphTargets&&o.enable(6),_.morphNormals&&o.enable(7),_.morphColors&&o.enable(8),_.premultipliedAlpha&&o.enable(9),_.shadowMapEnabled&&o.enable(10),_.doubleSided&&o.enable(11),_.flipSided&&o.enable(12),_.useDepthPacking&&o.enable(13),_.dithering&&o.enable(14),_.transmission&&o.enable(15),_.sheen&&o.enable(16),_.opaque&&o.enable(17),_.pointsUvs&&o.enable(18),_.decodeVideoTexture&&o.enable(19),_.decodeVideoTextureEmissive&&o.enable(20),_.alphaToCoverage&&o.enable(21),v.push(o.mask)}function x(v){const _=b[v.type];let C;if(_){const k=At[_];C=Zo.clone(k.uniforms)}else C=v.uniforms;return C}function B(v,_){let C;for(let k=0,G=g.length;k<G;k++){const W=g[k];if(W.cacheKey===_){C=W,++C.usedTimes;break}}return C===void 0&&(C=new su(n,_,v,r),g.push(C)),C}function L(v){if(--v.usedTimes===0){const _=g.indexOf(v);g[_]=g[g.length-1],g.pop(),v.destroy()}}function U(v){f.remove(v)}function H(){f.dispose()}return{getParameters:h,getProgramCacheKey:l,getUniforms:x,acquireProgram:B,releaseProgram:L,releaseShaderCache:U,programs:g,dispose:H}}function uu(){let n=new WeakMap;function e(s){return n.has(s)}function t(s){let o=n.get(s);return o===void 0&&(o={},n.set(s,o)),o}function i(s){n.delete(s)}function a(s,o,f){n.get(s)[o]=f}function r(){n=new WeakMap}return{has:e,get:t,remove:i,update:a,dispose:r}}function hu(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.z!==e.z?n.z-e.z:n.id-e.id}function rr(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function or(){const n=[];let e=0;const t=[],i=[],a=[];function r(){e=0,t.length=0,i.length=0,a.length=0}function s(m,d,E,b,T,h){let l=n[e];return l===void 0?(l={id:m.id,object:m,geometry:d,material:E,groupOrder:b,renderOrder:m.renderOrder,z:T,group:h},n[e]=l):(l.id=m.id,l.object=m,l.geometry=d,l.material=E,l.groupOrder=b,l.renderOrder=m.renderOrder,l.z=T,l.group=h),e++,l}function o(m,d,E,b,T,h){const l=s(m,d,E,b,T,h);E.transmission>0?i.push(l):E.transparent===!0?a.push(l):t.push(l)}function f(m,d,E,b,T,h){const l=s(m,d,E,b,T,h);E.transmission>0?i.unshift(l):E.transparent===!0?a.unshift(l):t.unshift(l)}function c(m,d){t.length>1&&t.sort(m||hu),i.length>1&&i.sort(d||rr),a.length>1&&a.sort(d||rr)}function g(){for(let m=e,d=n.length;m<d;m++){const E=n[m];if(E.id===null)break;E.id=null,E.object=null,E.geometry=null,E.material=null,E.group=null}}return{opaque:t,transmissive:i,transparent:a,init:r,push:o,unshift:f,finish:g,sort:c}}function pu(){let n=new WeakMap;function e(i,a){const r=n.get(i);let s;return r===void 0?(s=new or,n.set(i,[s])):a>=r.length?(s=new or,r.push(s)):s=r[a],s}function t(){n=new WeakMap}return{get:e,dispose:t}}function mu(){const n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new De,color:new Ke};break;case"SpotLight":t={position:new De,direction:new De,color:new Ke,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new De,color:new Ke,distance:0,decay:0};break;case"HemisphereLight":t={direction:new De,skyColor:new Ke,groundColor:new Ke};break;case"RectAreaLight":t={color:new Ke,position:new De,halfWidth:new De,halfHeight:new De};break}return n[e.id]=t,t}}}function _u(){const n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new dt};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new dt};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new dt,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[e.id]=t,t}}}let gu=0;function vu(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function Eu(n){const e=new mu,t=_u(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)i.probe.push(new De);const a=new De,r=new jt,s=new jt;function o(c){let g=0,m=0,d=0;for(let v=0;v<9;v++)i.probe[v].set(0,0,0);let E=0,b=0,T=0,h=0,l=0,R=0,M=0,x=0,B=0,L=0,U=0;c.sort(vu);for(let v=0,_=c.length;v<_;v++){const C=c[v],k=C.color,G=C.intensity,W=C.distance,j=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)g+=k.r*G,m+=k.g*G,d+=k.b*G;else if(C.isLightProbe){for(let V=0;V<9;V++)i.probe[V].addScaledVector(C.sh.coefficients[V],G);U++}else if(C.isDirectionalLight){const V=e.get(C);if(V.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){const Q=C.shadow,z=t.get(C);z.shadowIntensity=Q.intensity,z.shadowBias=Q.bias,z.shadowNormalBias=Q.normalBias,z.shadowRadius=Q.radius,z.shadowMapSize=Q.mapSize,i.directionalShadow[E]=z,i.directionalShadowMap[E]=j,i.directionalShadowMatrix[E]=C.shadow.matrix,R++}i.directional[E]=V,E++}else if(C.isSpotLight){const V=e.get(C);V.position.setFromMatrixPosition(C.matrixWorld),V.color.copy(k).multiplyScalar(G),V.distance=W,V.coneCos=Math.cos(C.angle),V.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),V.decay=C.decay,i.spot[T]=V;const Q=C.shadow;if(C.map&&(i.spotLightMap[B]=C.map,B++,Q.updateMatrices(C),C.castShadow&&L++),i.spotLightMatrix[T]=Q.matrix,C.castShadow){const z=t.get(C);z.shadowIntensity=Q.intensity,z.shadowBias=Q.bias,z.shadowNormalBias=Q.normalBias,z.shadowRadius=Q.radius,z.shadowMapSize=Q.mapSize,i.spotShadow[T]=z,i.spotShadowMap[T]=j,x++}T++}else if(C.isRectAreaLight){const V=e.get(C);V.color.copy(k).multiplyScalar(G),V.halfWidth.set(C.width*.5,0,0),V.halfHeight.set(0,C.height*.5,0),i.rectArea[h]=V,h++}else if(C.isPointLight){const V=e.get(C);if(V.color.copy(C.color).multiplyScalar(C.intensity),V.distance=C.distance,V.decay=C.decay,C.castShadow){const Q=C.shadow,z=t.get(C);z.shadowIntensity=Q.intensity,z.shadowBias=Q.bias,z.shadowNormalBias=Q.normalBias,z.shadowRadius=Q.radius,z.shadowMapSize=Q.mapSize,z.shadowCameraNear=Q.camera.near,z.shadowCameraFar=Q.camera.far,i.pointShadow[b]=z,i.pointShadowMap[b]=j,i.pointShadowMatrix[b]=C.shadow.matrix,M++}i.point[b]=V,b++}else if(C.isHemisphereLight){const V=e.get(C);V.skyColor.copy(C.color).multiplyScalar(G),V.groundColor.copy(C.groundColor).multiplyScalar(G),i.hemi[l]=V,l++}}h>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=te.LTC_FLOAT_1,i.rectAreaLTC2=te.LTC_FLOAT_2):(i.rectAreaLTC1=te.LTC_HALF_1,i.rectAreaLTC2=te.LTC_HALF_2)),i.ambient[0]=g,i.ambient[1]=m,i.ambient[2]=d;const H=i.hash;(H.directionalLength!==E||H.pointLength!==b||H.spotLength!==T||H.rectAreaLength!==h||H.hemiLength!==l||H.numDirectionalShadows!==R||H.numPointShadows!==M||H.numSpotShadows!==x||H.numSpotMaps!==B||H.numLightProbes!==U)&&(i.directional.length=E,i.spot.length=T,i.rectArea.length=h,i.point.length=b,i.hemi.length=l,i.directionalShadow.length=R,i.directionalShadowMap.length=R,i.pointShadow.length=M,i.pointShadowMap.length=M,i.spotShadow.length=x,i.spotShadowMap.length=x,i.directionalShadowMatrix.length=R,i.pointShadowMatrix.length=M,i.spotLightMatrix.length=x+B-L,i.spotLightMap.length=B,i.numSpotLightShadowsWithMaps=L,i.numLightProbes=U,H.directionalLength=E,H.pointLength=b,H.spotLength=T,H.rectAreaLength=h,H.hemiLength=l,H.numDirectionalShadows=R,H.numPointShadows=M,H.numSpotShadows=x,H.numSpotMaps=B,H.numLightProbes=U,i.version=gu++)}function f(c,g){let m=0,d=0,E=0,b=0,T=0;const h=g.matrixWorldInverse;for(let l=0,R=c.length;l<R;l++){const M=c[l];if(M.isDirectionalLight){const x=i.directional[m];x.direction.setFromMatrixPosition(M.matrixWorld),a.setFromMatrixPosition(M.target.matrixWorld),x.direction.sub(a),x.direction.transformDirection(h),m++}else if(M.isSpotLight){const x=i.spot[E];x.position.setFromMatrixPosition(M.matrixWorld),x.position.applyMatrix4(h),x.direction.setFromMatrixPosition(M.matrixWorld),a.setFromMatrixPosition(M.target.matrixWorld),x.direction.sub(a),x.direction.transformDirection(h),E++}else if(M.isRectAreaLight){const x=i.rectArea[b];x.position.setFromMatrixPosition(M.matrixWorld),x.position.applyMatrix4(h),s.identity(),r.copy(M.matrixWorld),r.premultiply(h),s.extractRotation(r),x.halfWidth.set(M.width*.5,0,0),x.halfHeight.set(0,M.height*.5,0),x.halfWidth.applyMatrix4(s),x.halfHeight.applyMatrix4(s),b++}else if(M.isPointLight){const x=i.point[d];x.position.setFromMatrixPosition(M.matrixWorld),x.position.applyMatrix4(h),d++}else if(M.isHemisphereLight){const x=i.hemi[T];x.direction.setFromMatrixPosition(M.matrixWorld),x.direction.transformDirection(h),T++}}}return{setup:o,setupView:f,state:i}}function sr(n){const e=new Eu(n),t=[],i=[];function a(g){c.camera=g,t.length=0,i.length=0}function r(g){t.push(g)}function s(g){i.push(g)}function o(){e.setup(t)}function f(g){e.setupView(t,g)}const c={lightsArray:t,shadowsArray:i,camera:null,lights:e,transmissionRenderTarget:{}};return{init:a,state:c,setupLights:o,setupLightsView:f,pushLight:r,pushShadow:s}}function Su(n){let e=new WeakMap;function t(a,r=0){const s=e.get(a);let o;return s===void 0?(o=new sr(n),e.set(a,[o])):r>=s.length?(o=new sr(n),s.push(o)):o=s[r],o}function i(){e=new WeakMap}return{get:t,dispose:i}}const Mu=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,xu=`uniform sampler2D shadow_pass;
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
}`;function Tu(n,e,t){let i=new _r;const a=new dt,r=new dt,s=new pt,o=new Io({depthPacking:Uo}),f=new No,c={},g=t.maxTextureSize,m={[Qt]:St,[St]:Qt,[ct]:ct},d=new kt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new dt},radius:{value:4}},vertexShader:Mu,fragmentShader:xu}),E=d.clone();E.defines.HORIZONTAL_PASS=1;const b=new Vn;b.setAttribute("position",new wn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const T=new Xe(b,d),h=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Sr;let l=this.type;this.render=function(L,U,H){if(h.enabled===!1||h.autoUpdate===!1&&h.needsUpdate===!1||L.length===0)return;const v=n.getRenderTarget(),_=n.getActiveCubeFace(),C=n.getActiveMipmapLevel(),k=n.state;k.setBlending(Ht),k.buffers.color.setClear(1,1,1,1),k.buffers.depth.setTest(!0),k.setScissorTest(!1);const G=l!==yt&&this.type===yt,W=l===yt&&this.type!==yt;for(let j=0,V=L.length;j<V;j++){const Q=L[j],z=Q.shadow;if(z===void 0){console.warn("THREE.WebGLShadowMap:",Q,"has no shadow.");continue}if(z.autoUpdate===!1&&z.needsUpdate===!1)continue;a.copy(z.mapSize);const me=z.getFrameExtents();if(a.multiply(me),r.copy(z.mapSize),(a.x>g||a.y>g)&&(a.x>g&&(r.x=Math.floor(g/me.x),a.x=r.x*me.x,z.mapSize.x=r.x),a.y>g&&(r.y=Math.floor(g/me.y),a.y=r.y*me.y,z.mapSize.y=r.y)),z.map===null||G===!0||W===!0){const Pe=this.type!==yt?{minFilter:Et,magFilter:Et}:{};z.map!==null&&z.map.dispose(),z.map=new Jt(a.x,a.y,Pe),z.map.texture.name=Q.name+".shadowMap",z.camera.updateProjectionMatrix()}n.setRenderTarget(z.map),n.clear();const Me=z.getViewportCount();for(let Pe=0;Pe<Me;Pe++){const Ve=z.getViewport(Pe);s.set(r.x*Ve.x,r.y*Ve.y,r.x*Ve.z,r.y*Ve.w),k.viewport(s),z.updateMatrices(Q,Pe),i=z.getFrustum(),x(U,H,z.camera,Q,this.type)}z.isPointLightShadow!==!0&&this.type===yt&&R(z,H),z.needsUpdate=!1}l=this.type,h.needsUpdate=!1,n.setRenderTarget(v,_,C)};function R(L,U){const H=e.update(T);d.defines.VSM_SAMPLES!==L.blurSamples&&(d.defines.VSM_SAMPLES=L.blurSamples,E.defines.VSM_SAMPLES=L.blurSamples,d.needsUpdate=!0,E.needsUpdate=!0),L.mapPass===null&&(L.mapPass=new Jt(a.x,a.y)),d.uniforms.shadow_pass.value=L.map.texture,d.uniforms.resolution.value=L.mapSize,d.uniforms.radius.value=L.radius,n.setRenderTarget(L.mapPass),n.clear(),n.renderBufferDirect(U,null,H,d,T,null),E.uniforms.shadow_pass.value=L.mapPass.texture,E.uniforms.resolution.value=L.mapSize,E.uniforms.radius.value=L.radius,n.setRenderTarget(L.map),n.clear(),n.renderBufferDirect(U,null,H,E,T,null)}function M(L,U,H,v){let _=null;const C=H.isPointLight===!0?L.customDistanceMaterial:L.customDepthMaterial;if(C!==void 0)_=C;else if(_=H.isPointLight===!0?f:o,n.localClippingEnabled&&U.clipShadows===!0&&Array.isArray(U.clippingPlanes)&&U.clippingPlanes.length!==0||U.displacementMap&&U.displacementScale!==0||U.alphaMap&&U.alphaTest>0||U.map&&U.alphaTest>0){const k=_.uuid,G=U.uuid;let W=c[k];W===void 0&&(W={},c[k]=W);let j=W[G];j===void 0&&(j=_.clone(),W[G]=j,U.addEventListener("dispose",B)),_=j}if(_.visible=U.visible,_.wireframe=U.wireframe,v===yt?_.side=U.shadowSide!==null?U.shadowSide:U.side:_.side=U.shadowSide!==null?U.shadowSide:m[U.side],_.alphaMap=U.alphaMap,_.alphaTest=U.alphaTest,_.map=U.map,_.clipShadows=U.clipShadows,_.clippingPlanes=U.clippingPlanes,_.clipIntersection=U.clipIntersection,_.displacementMap=U.displacementMap,_.displacementScale=U.displacementScale,_.displacementBias=U.displacementBias,_.wireframeLinewidth=U.wireframeLinewidth,_.linewidth=U.linewidth,H.isPointLight===!0&&_.isMeshDistanceMaterial===!0){const k=n.properties.get(_);k.light=H}return _}function x(L,U,H,v,_){if(L.visible===!1)return;if(L.layers.test(U.layers)&&(L.isMesh||L.isLine||L.isPoints)&&(L.castShadow||L.receiveShadow&&_===yt)&&(!L.frustumCulled||i.intersectsObject(L))){L.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse,L.matrixWorld);const G=e.update(L),W=L.material;if(Array.isArray(W)){const j=G.groups;for(let V=0,Q=j.length;V<Q;V++){const z=j[V],me=W[z.materialIndex];if(me&&me.visible){const Me=M(L,me,v,_);L.onBeforeShadow(n,L,U,H,G,Me,z),n.renderBufferDirect(H,null,G,Me,L,z),L.onAfterShadow(n,L,U,H,G,Me,z)}}}else if(W.visible){const j=M(L,W,v,_);L.onBeforeShadow(n,L,U,H,G,j,null),n.renderBufferDirect(H,null,G,j,L,null),L.onAfterShadow(n,L,U,H,G,j,null)}}const k=L.children;for(let G=0,W=k.length;G<W;G++)x(k[G],U,H,v,_)}function B(L){L.target.removeEventListener("dispose",B);for(const H in c){const v=c[H],_=L.target.uuid;_ in v&&(v[_].dispose(),delete v[_])}}}const Au={[wi]:Ci,[Ri]:Ti,[bi]:xi,[Un]:Ai,[Ci]:wi,[Ti]:Ri,[xi]:bi,[Ai]:Un};function bu(n,e){function t(){let w=!1;const ne=new pt;let O=null;const q=new pt(0,0,0,0);return{setMask:function(se){O!==se&&!w&&(n.colorMask(se,se,se,se),O=se)},setLocked:function(se){w=se},setClear:function(se,oe,Ce,Qe,lt){lt===!0&&(se*=Qe,oe*=Qe,Ce*=Qe),ne.set(se,oe,Ce,Qe),q.equals(ne)===!1&&(n.clearColor(se,oe,Ce,Qe),q.copy(ne))},reset:function(){w=!1,O=null,q.set(-1,0,0,0)}}}function i(){let w=!1,ne=!1,O=null,q=null,se=null;return{setReversed:function(oe){if(ne!==oe){const Ce=e.get("EXT_clip_control");ne?Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.ZERO_TO_ONE_EXT):Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.NEGATIVE_ONE_TO_ONE_EXT);const Qe=se;se=null,this.setClear(Qe)}ne=oe},getReversed:function(){return ne},setTest:function(oe){oe?ae(n.DEPTH_TEST):xe(n.DEPTH_TEST)},setMask:function(oe){O!==oe&&!w&&(n.depthMask(oe),O=oe)},setFunc:function(oe){if(ne&&(oe=Au[oe]),q!==oe){switch(oe){case wi:n.depthFunc(n.NEVER);break;case Ci:n.depthFunc(n.ALWAYS);break;case Ri:n.depthFunc(n.LESS);break;case Un:n.depthFunc(n.LEQUAL);break;case bi:n.depthFunc(n.EQUAL);break;case Ai:n.depthFunc(n.GEQUAL);break;case Ti:n.depthFunc(n.GREATER);break;case xi:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}q=oe}},setLocked:function(oe){w=oe},setClear:function(oe){se!==oe&&(ne&&(oe=1-oe),n.clearDepth(oe),se=oe)},reset:function(){w=!1,O=null,q=null,se=null,ne=!1}}}function a(){let w=!1,ne=null,O=null,q=null,se=null,oe=null,Ce=null,Qe=null,lt=null;return{setTest:function(We){w||(We?ae(n.STENCIL_TEST):xe(n.STENCIL_TEST))},setMask:function(We){ne!==We&&!w&&(n.stencilMask(We),ne=We)},setFunc:function(We,Mt,wt){(O!==We||q!==Mt||se!==wt)&&(n.stencilFunc(We,Mt,wt),O=We,q=Mt,se=wt)},setOp:function(We,Mt,wt){(oe!==We||Ce!==Mt||Qe!==wt)&&(n.stencilOp(We,Mt,wt),oe=We,Ce=Mt,Qe=wt)},setLocked:function(We){w=We},setClear:function(We){lt!==We&&(n.clearStencil(We),lt=We)},reset:function(){w=!1,ne=null,O=null,q=null,se=null,oe=null,Ce=null,Qe=null,lt=null}}}const r=new t,s=new i,o=new a,f=new WeakMap,c=new WeakMap;let g={},m={},d=new WeakMap,E=[],b=null,T=!1,h=null,l=null,R=null,M=null,x=null,B=null,L=null,U=new Ke(0,0,0),H=0,v=!1,_=null,C=null,k=null,G=null,W=null;const j=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let V=!1,Q=0;const z=n.getParameter(n.VERSION);z.indexOf("WebGL")!==-1?(Q=parseFloat(/^WebGL (\d)/.exec(z)[1]),V=Q>=1):z.indexOf("OpenGL ES")!==-1&&(Q=parseFloat(/^OpenGL ES (\d)/.exec(z)[1]),V=Q>=2);let me=null,Me={};const Pe=n.getParameter(n.SCISSOR_BOX),Ve=n.getParameter(n.VIEWPORT),Je=new pt().fromArray(Pe),Y=new pt().fromArray(Ve);function ee(w,ne,O,q){const se=new Uint8Array(4),oe=n.createTexture();n.bindTexture(w,oe),n.texParameteri(w,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(w,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let Ce=0;Ce<O;Ce++)w===n.TEXTURE_3D||w===n.TEXTURE_2D_ARRAY?n.texImage3D(ne,0,n.RGBA,1,1,q,0,n.RGBA,n.UNSIGNED_BYTE,se):n.texImage2D(ne+Ce,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,se);return oe}const he={};he[n.TEXTURE_2D]=ee(n.TEXTURE_2D,n.TEXTURE_2D,1),he[n.TEXTURE_CUBE_MAP]=ee(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),he[n.TEXTURE_2D_ARRAY]=ee(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),he[n.TEXTURE_3D]=ee(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),s.setClear(1),o.setClear(0),ae(n.DEPTH_TEST),s.setFunc(Un),Ie(!1),Ue(Ea),ae(n.CULL_FACE),A(Ht);function ae(w){g[w]!==!0&&(n.enable(w),g[w]=!0)}function xe(w){g[w]!==!1&&(n.disable(w),g[w]=!1)}function Re(w,ne){return m[w]!==ne?(n.bindFramebuffer(w,ne),m[w]=ne,w===n.DRAW_FRAMEBUFFER&&(m[n.FRAMEBUFFER]=ne),w===n.FRAMEBUFFER&&(m[n.DRAW_FRAMEBUFFER]=ne),!0):!1}function Le(w,ne){let O=E,q=!1;if(w){O=d.get(ne),O===void 0&&(O=[],d.set(ne,O));const se=w.textures;if(O.length!==se.length||O[0]!==n.COLOR_ATTACHMENT0){for(let oe=0,Ce=se.length;oe<Ce;oe++)O[oe]=n.COLOR_ATTACHMENT0+oe;O.length=se.length,q=!0}}else O[0]!==n.BACK&&(O[0]=n.BACK,q=!0);q&&n.drawBuffers(O)}function je(w){return b!==w?(n.useProgram(w),b=w,!0):!1}const Fe={[an]:n.FUNC_ADD,[so]:n.FUNC_SUBTRACT,[oo]:n.FUNC_REVERSE_SUBTRACT};Fe[vs]=n.MIN,Fe[Es]=n.MAX;const tt={[To]:n.ZERO,[xo]:n.ONE,[Mo]:n.SRC_COLOR,[So]:n.SRC_ALPHA,[Eo]:n.SRC_ALPHA_SATURATE,[vo]:n.DST_COLOR,[go]:n.DST_ALPHA,[_o]:n.ONE_MINUS_SRC_COLOR,[mo]:n.ONE_MINUS_SRC_ALPHA,[po]:n.ONE_MINUS_DST_COLOR,[ho]:n.ONE_MINUS_DST_ALPHA,[uo]:n.CONSTANT_COLOR,[fo]:n.ONE_MINUS_CONSTANT_COLOR,[co]:n.CONSTANT_ALPHA,[lo]:n.ONE_MINUS_CONSTANT_ALPHA};function A(w,ne,O,q,se,oe,Ce,Qe,lt,We){if(w===Ht){T===!0&&(xe(n.BLEND),T=!1);return}if(T===!1&&(ae(n.BLEND),T=!0),w!==qo){if(w!==h||We!==v){if((l!==an||x!==an)&&(n.blendEquation(n.FUNC_ADD),l=an,x=an),We)switch(w){case yn:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case yi:n.blendFunc(n.ONE,n.ONE);break;case Ma:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Sa:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",w);break}else switch(w){case yn:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case yi:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case Ma:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Sa:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",w);break}R=null,M=null,B=null,L=null,U.set(0,0,0),H=0,h=w,v=We}return}se=se||ne,oe=oe||O,Ce=Ce||q,(ne!==l||se!==x)&&(n.blendEquationSeparate(Fe[ne],Fe[se]),l=ne,x=se),(O!==R||q!==M||oe!==B||Ce!==L)&&(n.blendFuncSeparate(tt[O],tt[q],tt[oe],tt[Ce]),R=O,M=q,B=oe,L=Ce),(Qe.equals(U)===!1||lt!==H)&&(n.blendColor(Qe.r,Qe.g,Qe.b,lt),U.copy(Qe),H=lt),h=w,v=!1}function _t(w,ne){w.side===ct?xe(n.CULL_FACE):ae(n.CULL_FACE);let O=w.side===St;ne&&(O=!O),Ie(O),w.blending===yn&&w.transparent===!1?A(Ht):A(w.blending,w.blendEquation,w.blendSrc,w.blendDst,w.blendEquationAlpha,w.blendSrcAlpha,w.blendDstAlpha,w.blendColor,w.blendAlpha,w.premultipliedAlpha),s.setFunc(w.depthFunc),s.setTest(w.depthTest),s.setMask(w.depthWrite),r.setMask(w.colorWrite);const q=w.stencilWrite;o.setTest(q),q&&(o.setMask(w.stencilWriteMask),o.setFunc(w.stencilFunc,w.stencilRef,w.stencilFuncMask),o.setOp(w.stencilFail,w.stencilZFail,w.stencilZPass)),qe(w.polygonOffset,w.polygonOffsetFactor,w.polygonOffsetUnits),w.alphaToCoverage===!0?ae(n.SAMPLE_ALPHA_TO_COVERAGE):xe(n.SAMPLE_ALPHA_TO_COVERAGE)}function Ie(w){_!==w&&(w?n.frontFace(n.CW):n.frontFace(n.CCW),_=w)}function Ue(w){w!==Yo?(ae(n.CULL_FACE),w!==C&&(w===Ea?n.cullFace(n.BACK):w===Ko?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):xe(n.CULL_FACE),C=w}function _e(w){w!==k&&(V&&n.lineWidth(w),k=w)}function qe(w,ne,O){w?(ae(n.POLYGON_OFFSET_FILL),(G!==ne||W!==O)&&(n.polygonOffset(ne,O),G=ne,W=O)):xe(n.POLYGON_OFFSET_FILL)}function ge(w){w?ae(n.SCISSOR_TEST):xe(n.SCISSOR_TEST)}function S(w){w===void 0&&(w=n.TEXTURE0+j-1),me!==w&&(n.activeTexture(w),me=w)}function u(w,ne,O){O===void 0&&(me===null?O=n.TEXTURE0+j-1:O=me);let q=Me[O];q===void 0&&(q={type:void 0,texture:void 0},Me[O]=q),(q.type!==w||q.texture!==ne)&&(me!==O&&(n.activeTexture(O),me=O),n.bindTexture(w,ne||he[w]),q.type=w,q.texture=ne)}function I(){const w=Me[me];w!==void 0&&w.type!==void 0&&(n.bindTexture(w.type,null),w.type=void 0,w.texture=void 0)}function K(){try{n.compressedTexImage2D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function $(){try{n.compressedTexImage3D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function X(){try{n.texSubImage2D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function pe(){try{n.texSubImage3D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function re(){try{n.compressedTexSubImage2D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function ce(){try{n.compressedTexSubImage3D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function Oe(){try{n.texStorage2D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function J(){try{n.texStorage3D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function fe(){try{n.texImage2D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function Se(){try{n.texImage3D.apply(n,arguments)}catch(w){console.error("THREE.WebGLState:",w)}}function Te(w){Je.equals(w)===!1&&(n.scissor(w.x,w.y,w.z,w.w),Je.copy(w))}function de(w){Y.equals(w)===!1&&(n.viewport(w.x,w.y,w.z,w.w),Y.copy(w))}function Ne(w,ne){let O=c.get(ne);O===void 0&&(O=new WeakMap,c.set(ne,O));let q=O.get(w);q===void 0&&(q=n.getUniformBlockIndex(ne,w.name),O.set(w,q))}function we(w,ne){const q=c.get(ne).get(w);f.get(ne)!==q&&(n.uniformBlockBinding(ne,q,w.__bindingPointIndex),f.set(ne,q))}function Ye(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),s.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),g={},me=null,Me={},m={},d=new WeakMap,E=[],b=null,T=!1,h=null,l=null,R=null,M=null,x=null,B=null,L=null,U=new Ke(0,0,0),H=0,v=!1,_=null,C=null,k=null,G=null,W=null,Je.set(0,0,n.canvas.width,n.canvas.height),Y.set(0,0,n.canvas.width,n.canvas.height),r.reset(),s.reset(),o.reset()}return{buffers:{color:r,depth:s,stencil:o},enable:ae,disable:xe,bindFramebuffer:Re,drawBuffers:Le,useProgram:je,setBlending:A,setMaterial:_t,setFlipSided:Ie,setCullFace:Ue,setLineWidth:_e,setPolygonOffset:qe,setScissorTest:ge,activeTexture:S,bindTexture:u,unbindTexture:I,compressedTexImage2D:K,compressedTexImage3D:$,texImage2D:fe,texImage3D:Se,updateUBOMapping:Ne,uniformBlockBinding:we,texStorage2D:Oe,texStorage3D:J,texSubImage2D:X,texSubImage3D:pe,compressedTexSubImage2D:re,compressedTexSubImage3D:ce,scissor:Te,viewport:de,reset:Ye}}function Ru(n,e,t,i,a,r,s){const o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,f=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new dt,g=new WeakMap;let m;const d=new WeakMap;let E=!1;try{E=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function b(S,u){return E?new OffscreenCanvas(S,u):ps("canvas")}function T(S,u,I){let K=1;const $=ge(S);if(($.width>I||$.height>I)&&(K=I/Math.max($.width,$.height)),K<1)if(typeof HTMLImageElement<"u"&&S instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&S instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&S instanceof ImageBitmap||typeof VideoFrame<"u"&&S instanceof VideoFrame){const X=Math.floor(K*$.width),pe=Math.floor(K*$.height);m===void 0&&(m=b(X,pe));const re=u?b(X,pe):m;return re.width=X,re.height=pe,re.getContext("2d").drawImage(S,0,0,X,pe),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+$.width+"x"+$.height+") to ("+X+"x"+pe+")."),re}else return"data"in S&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+$.width+"x"+$.height+")."),S;return S}function h(S){return S.generateMipmaps}function l(S){n.generateMipmap(S)}function R(S){return S.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:S.isWebGL3DRenderTarget?n.TEXTURE_3D:S.isWebGLArrayRenderTarget||S.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function M(S,u,I,K,$=!1){if(S!==null){if(n[S]!==void 0)return n[S];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+S+"'")}let X=u;if(u===n.RED&&(I===n.FLOAT&&(X=n.R32F),I===n.HALF_FLOAT&&(X=n.R16F),I===n.UNSIGNED_BYTE&&(X=n.R8)),u===n.RED_INTEGER&&(I===n.UNSIGNED_BYTE&&(X=n.R8UI),I===n.UNSIGNED_SHORT&&(X=n.R16UI),I===n.UNSIGNED_INT&&(X=n.R32UI),I===n.BYTE&&(X=n.R8I),I===n.SHORT&&(X=n.R16I),I===n.INT&&(X=n.R32I)),u===n.RG&&(I===n.FLOAT&&(X=n.RG32F),I===n.HALF_FLOAT&&(X=n.RG16F),I===n.UNSIGNED_BYTE&&(X=n.RG8)),u===n.RG_INTEGER&&(I===n.UNSIGNED_BYTE&&(X=n.RG8UI),I===n.UNSIGNED_SHORT&&(X=n.RG16UI),I===n.UNSIGNED_INT&&(X=n.RG32UI),I===n.BYTE&&(X=n.RG8I),I===n.SHORT&&(X=n.RG16I),I===n.INT&&(X=n.RG32I)),u===n.RGB_INTEGER&&(I===n.UNSIGNED_BYTE&&(X=n.RGB8UI),I===n.UNSIGNED_SHORT&&(X=n.RGB16UI),I===n.UNSIGNED_INT&&(X=n.RGB32UI),I===n.BYTE&&(X=n.RGB8I),I===n.SHORT&&(X=n.RGB16I),I===n.INT&&(X=n.RGB32I)),u===n.RGBA_INTEGER&&(I===n.UNSIGNED_BYTE&&(X=n.RGBA8UI),I===n.UNSIGNED_SHORT&&(X=n.RGBA16UI),I===n.UNSIGNED_INT&&(X=n.RGBA32UI),I===n.BYTE&&(X=n.RGBA8I),I===n.SHORT&&(X=n.RGBA16I),I===n.INT&&(X=n.RGBA32I)),u===n.RGB&&I===n.UNSIGNED_INT_5_9_9_9_REV&&(X=n.RGB9_E5),u===n.RGBA){const pe=$?Dr:it.getTransfer(K);I===n.FLOAT&&(X=n.RGBA32F),I===n.HALF_FLOAT&&(X=n.RGBA16F),I===n.UNSIGNED_BYTE&&(X=pe===$e?n.SRGB8_ALPHA8:n.RGBA8),I===n.UNSIGNED_SHORT_4_4_4_4&&(X=n.RGBA4),I===n.UNSIGNED_SHORT_5_5_5_1&&(X=n.RGB5_A1)}return(X===n.R16F||X===n.R32F||X===n.RG16F||X===n.RG32F||X===n.RGBA16F||X===n.RGBA32F)&&e.get("EXT_color_buffer_float"),X}function x(S,u){let I;return S?u===null||u===pn||u===hn?I=n.DEPTH24_STENCIL8:u===Gt?I=n.DEPTH32F_STENCIL8:u===Nn&&(I=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):u===null||u===pn||u===hn?I=n.DEPTH_COMPONENT24:u===Gt?I=n.DEPTH_COMPONENT32F:u===Nn&&(I=n.DEPTH_COMPONENT16),I}function B(S,u){return h(S)===!0||S.isFramebufferTexture&&S.minFilter!==Et&&S.minFilter!==bt?Math.log2(Math.max(u.width,u.height))+1:S.mipmaps!==void 0&&S.mipmaps.length>0?S.mipmaps.length:S.isCompressedTexture&&Array.isArray(S.image)?u.mipmaps.length:1}function L(S){const u=S.target;u.removeEventListener("dispose",L),H(u),u.isVideoTexture&&g.delete(u)}function U(S){const u=S.target;u.removeEventListener("dispose",U),_(u)}function H(S){const u=i.get(S);if(u.__webglInit===void 0)return;const I=S.source,K=d.get(I);if(K){const $=K[u.__cacheKey];$.usedTimes--,$.usedTimes===0&&v(S),Object.keys(K).length===0&&d.delete(I)}i.remove(S)}function v(S){const u=i.get(S);n.deleteTexture(u.__webglTexture);const I=S.source,K=d.get(I);delete K[u.__cacheKey],s.memory.textures--}function _(S){const u=i.get(S);if(S.depthTexture&&(S.depthTexture.dispose(),i.remove(S.depthTexture)),S.isWebGLCubeRenderTarget)for(let K=0;K<6;K++){if(Array.isArray(u.__webglFramebuffer[K]))for(let $=0;$<u.__webglFramebuffer[K].length;$++)n.deleteFramebuffer(u.__webglFramebuffer[K][$]);else n.deleteFramebuffer(u.__webglFramebuffer[K]);u.__webglDepthbuffer&&n.deleteRenderbuffer(u.__webglDepthbuffer[K])}else{if(Array.isArray(u.__webglFramebuffer))for(let K=0;K<u.__webglFramebuffer.length;K++)n.deleteFramebuffer(u.__webglFramebuffer[K]);else n.deleteFramebuffer(u.__webglFramebuffer);if(u.__webglDepthbuffer&&n.deleteRenderbuffer(u.__webglDepthbuffer),u.__webglMultisampledFramebuffer&&n.deleteFramebuffer(u.__webglMultisampledFramebuffer),u.__webglColorRenderbuffer)for(let K=0;K<u.__webglColorRenderbuffer.length;K++)u.__webglColorRenderbuffer[K]&&n.deleteRenderbuffer(u.__webglColorRenderbuffer[K]);u.__webglDepthRenderbuffer&&n.deleteRenderbuffer(u.__webglDepthRenderbuffer)}const I=S.textures;for(let K=0,$=I.length;K<$;K++){const X=i.get(I[K]);X.__webglTexture&&(n.deleteTexture(X.__webglTexture),s.memory.textures--),i.remove(I[K])}i.remove(S)}let C=0;function k(){C=0}function G(){const S=C;return S>=a.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+S+" texture units while this GPU supports only "+a.maxTextures),C+=1,S}function W(S){const u=[];return u.push(S.wrapS),u.push(S.wrapT),u.push(S.wrapR||0),u.push(S.magFilter),u.push(S.minFilter),u.push(S.anisotropy),u.push(S.internalFormat),u.push(S.format),u.push(S.type),u.push(S.generateMipmaps),u.push(S.premultiplyAlpha),u.push(S.flipY),u.push(S.unpackAlignment),u.push(S.colorSpace),u.join()}function j(S,u){const I=i.get(S);if(S.isVideoTexture&&_e(S),S.isRenderTargetTexture===!1&&S.version>0&&I.__version!==S.version){const K=S.image;if(K===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(K.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Y(I,S,u);return}}t.bindTexture(n.TEXTURE_2D,I.__webglTexture,n.TEXTURE0+u)}function V(S,u){const I=i.get(S);if(S.version>0&&I.__version!==S.version){Y(I,S,u);return}t.bindTexture(n.TEXTURE_2D_ARRAY,I.__webglTexture,n.TEXTURE0+u)}function Q(S,u){const I=i.get(S);if(S.version>0&&I.__version!==S.version){Y(I,S,u);return}t.bindTexture(n.TEXTURE_3D,I.__webglTexture,n.TEXTURE0+u)}function z(S,u){const I=i.get(S);if(S.version>0&&I.__version!==S.version){ee(I,S,u);return}t.bindTexture(n.TEXTURE_CUBE_MAP,I.__webglTexture,n.TEXTURE0+u)}const me={[mn]:n.REPEAT,[Ao]:n.CLAMP_TO_EDGE,[Mi]:n.MIRRORED_REPEAT},Me={[Et]:n.NEAREST,[bo]:n.NEAREST_MIPMAP_NEAREST,[En]:n.NEAREST_MIPMAP_LINEAR,[bt]:n.LINEAR,[qn]:n.LINEAR_MIPMAP_NEAREST,[Kt]:n.LINEAR_MIPMAP_LINEAR},Pe={[Do]:n.NEVER,[Lo]:n.ALWAYS,[Po]:n.LESS,[vr]:n.LEQUAL,[yo]:n.EQUAL,[wo]:n.GEQUAL,[Co]:n.GREATER,[Ro]:n.NOTEQUAL};function Ve(S,u){if(u.type===Gt&&e.has("OES_texture_float_linear")===!1&&(u.magFilter===bt||u.magFilter===qn||u.magFilter===En||u.magFilter===Kt||u.minFilter===bt||u.minFilter===qn||u.minFilter===En||u.minFilter===Kt)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(S,n.TEXTURE_WRAP_S,me[u.wrapS]),n.texParameteri(S,n.TEXTURE_WRAP_T,me[u.wrapT]),(S===n.TEXTURE_3D||S===n.TEXTURE_2D_ARRAY)&&n.texParameteri(S,n.TEXTURE_WRAP_R,me[u.wrapR]),n.texParameteri(S,n.TEXTURE_MAG_FILTER,Me[u.magFilter]),n.texParameteri(S,n.TEXTURE_MIN_FILTER,Me[u.minFilter]),u.compareFunction&&(n.texParameteri(S,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(S,n.TEXTURE_COMPARE_FUNC,Pe[u.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(u.magFilter===Et||u.minFilter!==En&&u.minFilter!==Kt||u.type===Gt&&e.has("OES_texture_float_linear")===!1)return;if(u.anisotropy>1||i.get(u).__currentAnisotropy){const I=e.get("EXT_texture_filter_anisotropic");n.texParameterf(S,I.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(u.anisotropy,a.getMaxAnisotropy())),i.get(u).__currentAnisotropy=u.anisotropy}}}function Je(S,u){let I=!1;S.__webglInit===void 0&&(S.__webglInit=!0,u.addEventListener("dispose",L));const K=u.source;let $=d.get(K);$===void 0&&($={},d.set(K,$));const X=W(u);if(X!==S.__cacheKey){$[X]===void 0&&($[X]={texture:n.createTexture(),usedTimes:0},s.memory.textures++,I=!0),$[X].usedTimes++;const pe=$[S.__cacheKey];pe!==void 0&&($[S.__cacheKey].usedTimes--,pe.usedTimes===0&&v(u)),S.__cacheKey=X,S.__webglTexture=$[X].texture}return I}function Y(S,u,I){let K=n.TEXTURE_2D;(u.isDataArrayTexture||u.isCompressedArrayTexture)&&(K=n.TEXTURE_2D_ARRAY),u.isData3DTexture&&(K=n.TEXTURE_3D);const $=Je(S,u),X=u.source;t.bindTexture(K,S.__webglTexture,n.TEXTURE0+I);const pe=i.get(X);if(X.version!==pe.__version||$===!0){t.activeTexture(n.TEXTURE0+I);const re=it.getPrimaries(it.workingColorSpace),ce=u.colorSpace===Yt?null:it.getPrimaries(u.colorSpace),Oe=u.colorSpace===Yt||re===ce?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,u.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,u.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,u.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Oe);let J=T(u.image,!1,a.maxTextureSize);J=qe(u,J);const fe=r.convert(u.format,u.colorSpace),Se=r.convert(u.type);let Te=M(u.internalFormat,fe,Se,u.colorSpace,u.isVideoTexture);Ve(K,u);let de;const Ne=u.mipmaps,we=u.isVideoTexture!==!0,Ye=pe.__version===void 0||$===!0,w=X.dataReady,ne=B(u,J);if(u.isDepthTexture)Te=x(u.format===In,u.type),Ye&&(we?t.texStorage2D(n.TEXTURE_2D,1,Te,J.width,J.height):t.texImage2D(n.TEXTURE_2D,0,Te,J.width,J.height,0,fe,Se,null));else if(u.isDataTexture)if(Ne.length>0){we&&Ye&&t.texStorage2D(n.TEXTURE_2D,ne,Te,Ne[0].width,Ne[0].height);for(let O=0,q=Ne.length;O<q;O++)de=Ne[O],we?w&&t.texSubImage2D(n.TEXTURE_2D,O,0,0,de.width,de.height,fe,Se,de.data):t.texImage2D(n.TEXTURE_2D,O,Te,de.width,de.height,0,fe,Se,de.data);u.generateMipmaps=!1}else we?(Ye&&t.texStorage2D(n.TEXTURE_2D,ne,Te,J.width,J.height),w&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,J.width,J.height,fe,Se,J.data)):t.texImage2D(n.TEXTURE_2D,0,Te,J.width,J.height,0,fe,Se,J.data);else if(u.isCompressedTexture)if(u.isCompressedArrayTexture){we&&Ye&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ne,Te,Ne[0].width,Ne[0].height,J.depth);for(let O=0,q=Ne.length;O<q;O++)if(de=Ne[O],u.format!==Pt)if(fe!==null)if(we){if(w)if(u.layerUpdates.size>0){const se=Ta(de.width,de.height,u.format,u.type);for(const oe of u.layerUpdates){const Ce=de.data.subarray(oe*se/de.data.BYTES_PER_ELEMENT,(oe+1)*se/de.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,O,0,0,oe,de.width,de.height,1,fe,Ce)}u.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,O,0,0,0,de.width,de.height,J.depth,fe,de.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,O,Te,de.width,de.height,J.depth,0,de.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else we?w&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,O,0,0,0,de.width,de.height,J.depth,fe,Se,de.data):t.texImage3D(n.TEXTURE_2D_ARRAY,O,Te,de.width,de.height,J.depth,0,fe,Se,de.data)}else{we&&Ye&&t.texStorage2D(n.TEXTURE_2D,ne,Te,Ne[0].width,Ne[0].height);for(let O=0,q=Ne.length;O<q;O++)de=Ne[O],u.format!==Pt?fe!==null?we?w&&t.compressedTexSubImage2D(n.TEXTURE_2D,O,0,0,de.width,de.height,fe,de.data):t.compressedTexImage2D(n.TEXTURE_2D,O,Te,de.width,de.height,0,de.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):we?w&&t.texSubImage2D(n.TEXTURE_2D,O,0,0,de.width,de.height,fe,Se,de.data):t.texImage2D(n.TEXTURE_2D,O,Te,de.width,de.height,0,fe,Se,de.data)}else if(u.isDataArrayTexture)if(we){if(Ye&&t.texStorage3D(n.TEXTURE_2D_ARRAY,ne,Te,J.width,J.height,J.depth),w)if(u.layerUpdates.size>0){const O=Ta(J.width,J.height,u.format,u.type);for(const q of u.layerUpdates){const se=J.data.subarray(q*O/J.data.BYTES_PER_ELEMENT,(q+1)*O/J.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,q,J.width,J.height,1,fe,Se,se)}u.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,J.width,J.height,J.depth,fe,Se,J.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,Te,J.width,J.height,J.depth,0,fe,Se,J.data);else if(u.isData3DTexture)we?(Ye&&t.texStorage3D(n.TEXTURE_3D,ne,Te,J.width,J.height,J.depth),w&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,J.width,J.height,J.depth,fe,Se,J.data)):t.texImage3D(n.TEXTURE_3D,0,Te,J.width,J.height,J.depth,0,fe,Se,J.data);else if(u.isFramebufferTexture){if(Ye)if(we)t.texStorage2D(n.TEXTURE_2D,ne,Te,J.width,J.height);else{let O=J.width,q=J.height;for(let se=0;se<ne;se++)t.texImage2D(n.TEXTURE_2D,se,Te,O,q,0,fe,Se,null),O>>=1,q>>=1}}else if(Ne.length>0){if(we&&Ye){const O=ge(Ne[0]);t.texStorage2D(n.TEXTURE_2D,ne,Te,O.width,O.height)}for(let O=0,q=Ne.length;O<q;O++)de=Ne[O],we?w&&t.texSubImage2D(n.TEXTURE_2D,O,0,0,fe,Se,de):t.texImage2D(n.TEXTURE_2D,O,Te,fe,Se,de);u.generateMipmaps=!1}else if(we){if(Ye){const O=ge(J);t.texStorage2D(n.TEXTURE_2D,ne,Te,O.width,O.height)}w&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,fe,Se,J)}else t.texImage2D(n.TEXTURE_2D,0,Te,fe,Se,J);h(u)&&l(K),pe.__version=X.version,u.onUpdate&&u.onUpdate(u)}S.__version=u.version}function ee(S,u,I){if(u.image.length!==6)return;const K=Je(S,u),$=u.source;t.bindTexture(n.TEXTURE_CUBE_MAP,S.__webglTexture,n.TEXTURE0+I);const X=i.get($);if($.version!==X.__version||K===!0){t.activeTexture(n.TEXTURE0+I);const pe=it.getPrimaries(it.workingColorSpace),re=u.colorSpace===Yt?null:it.getPrimaries(u.colorSpace),ce=u.colorSpace===Yt||pe===re?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,u.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,u.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,u.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,ce);const Oe=u.isCompressedTexture||u.image[0].isCompressedTexture,J=u.image[0]&&u.image[0].isDataTexture,fe=[];for(let q=0;q<6;q++)!Oe&&!J?fe[q]=T(u.image[q],!0,a.maxCubemapSize):fe[q]=J?u.image[q].image:u.image[q],fe[q]=qe(u,fe[q]);const Se=fe[0],Te=r.convert(u.format,u.colorSpace),de=r.convert(u.type),Ne=M(u.internalFormat,Te,de,u.colorSpace),we=u.isVideoTexture!==!0,Ye=X.__version===void 0||K===!0,w=$.dataReady;let ne=B(u,Se);Ve(n.TEXTURE_CUBE_MAP,u);let O;if(Oe){we&&Ye&&t.texStorage2D(n.TEXTURE_CUBE_MAP,ne,Ne,Se.width,Se.height);for(let q=0;q<6;q++){O=fe[q].mipmaps;for(let se=0;se<O.length;se++){const oe=O[se];u.format!==Pt?Te!==null?we?w&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,0,0,oe.width,oe.height,Te,oe.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,Ne,oe.width,oe.height,0,oe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):we?w&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,0,0,oe.width,oe.height,Te,de,oe.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se,Ne,oe.width,oe.height,0,Te,de,oe.data)}}}else{if(O=u.mipmaps,we&&Ye){O.length>0&&ne++;const q=ge(fe[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,ne,Ne,q.width,q.height)}for(let q=0;q<6;q++)if(J){we?w&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,0,0,fe[q].width,fe[q].height,Te,de,fe[q].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,Ne,fe[q].width,fe[q].height,0,Te,de,fe[q].data);for(let se=0;se<O.length;se++){const Ce=O[se].image[q].image;we?w&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,0,0,Ce.width,Ce.height,Te,de,Ce.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,Ne,Ce.width,Ce.height,0,Te,de,Ce.data)}}else{we?w&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,0,0,Te,de,fe[q]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,0,Ne,Te,de,fe[q]);for(let se=0;se<O.length;se++){const oe=O[se];we?w&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,0,0,Te,de,oe.image[q]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+q,se+1,Ne,Te,de,oe.image[q])}}}h(u)&&l(n.TEXTURE_CUBE_MAP),X.__version=$.version,u.onUpdate&&u.onUpdate(u)}S.__version=u.version}function he(S,u,I,K,$,X){const pe=r.convert(I.format,I.colorSpace),re=r.convert(I.type),ce=M(I.internalFormat,pe,re,I.colorSpace),Oe=i.get(u),J=i.get(I);if(J.__renderTarget=u,!Oe.__hasExternalTextures){const fe=Math.max(1,u.width>>X),Se=Math.max(1,u.height>>X);$===n.TEXTURE_3D||$===n.TEXTURE_2D_ARRAY?t.texImage3D($,X,ce,fe,Se,u.depth,0,pe,re,null):t.texImage2D($,X,ce,fe,Se,0,pe,re,null)}t.bindFramebuffer(n.FRAMEBUFFER,S),Ue(u)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,K,$,J.__webglTexture,0,Ie(u)):($===n.TEXTURE_2D||$>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&$<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,K,$,J.__webglTexture,X),t.bindFramebuffer(n.FRAMEBUFFER,null)}function ae(S,u,I){if(n.bindRenderbuffer(n.RENDERBUFFER,S),u.depthBuffer){const K=u.depthTexture,$=K&&K.isDepthTexture?K.type:null,X=x(u.stencilBuffer,$),pe=u.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,re=Ie(u);Ue(u)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,re,X,u.width,u.height):I?n.renderbufferStorageMultisample(n.RENDERBUFFER,re,X,u.width,u.height):n.renderbufferStorage(n.RENDERBUFFER,X,u.width,u.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,pe,n.RENDERBUFFER,S)}else{const K=u.textures;for(let $=0;$<K.length;$++){const X=K[$],pe=r.convert(X.format,X.colorSpace),re=r.convert(X.type),ce=M(X.internalFormat,pe,re,X.colorSpace),Oe=Ie(u);I&&Ue(u)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,Oe,ce,u.width,u.height):Ue(u)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Oe,ce,u.width,u.height):n.renderbufferStorage(n.RENDERBUFFER,ce,u.width,u.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function xe(S,u){if(u&&u.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(n.FRAMEBUFFER,S),!(u.depthTexture&&u.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const K=i.get(u.depthTexture);K.__renderTarget=u,(!K.__webglTexture||u.depthTexture.image.width!==u.width||u.depthTexture.image.height!==u.height)&&(u.depthTexture.image.width=u.width,u.depthTexture.image.height=u.height,u.depthTexture.needsUpdate=!0),j(u.depthTexture,0);const $=K.__webglTexture,X=Ie(u);if(u.depthTexture.format===Oi)Ue(u)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,$,0,X):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,$,0);else if(u.depthTexture.format===In)Ue(u)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,$,0,X):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,$,0);else throw new Error("Unknown depthTexture format")}function Re(S){const u=i.get(S),I=S.isWebGLCubeRenderTarget===!0;if(u.__boundDepthTexture!==S.depthTexture){const K=S.depthTexture;if(u.__depthDisposeCallback&&u.__depthDisposeCallback(),K){const $=()=>{delete u.__boundDepthTexture,delete u.__depthDisposeCallback,K.removeEventListener("dispose",$)};K.addEventListener("dispose",$),u.__depthDisposeCallback=$}u.__boundDepthTexture=K}if(S.depthTexture&&!u.__autoAllocateDepthBuffer){if(I)throw new Error("target.depthTexture not supported in Cube render targets");xe(u.__webglFramebuffer,S)}else if(I){u.__webglDepthbuffer=[];for(let K=0;K<6;K++)if(t.bindFramebuffer(n.FRAMEBUFFER,u.__webglFramebuffer[K]),u.__webglDepthbuffer[K]===void 0)u.__webglDepthbuffer[K]=n.createRenderbuffer(),ae(u.__webglDepthbuffer[K],S,!1);else{const $=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,X=u.__webglDepthbuffer[K];n.bindRenderbuffer(n.RENDERBUFFER,X),n.framebufferRenderbuffer(n.FRAMEBUFFER,$,n.RENDERBUFFER,X)}}else if(t.bindFramebuffer(n.FRAMEBUFFER,u.__webglFramebuffer),u.__webglDepthbuffer===void 0)u.__webglDepthbuffer=n.createRenderbuffer(),ae(u.__webglDepthbuffer,S,!1);else{const K=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,$=u.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,$),n.framebufferRenderbuffer(n.FRAMEBUFFER,K,n.RENDERBUFFER,$)}t.bindFramebuffer(n.FRAMEBUFFER,null)}function Le(S,u,I){const K=i.get(S);u!==void 0&&he(K.__webglFramebuffer,S,S.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),I!==void 0&&Re(S)}function je(S){const u=S.texture,I=i.get(S),K=i.get(u);S.addEventListener("dispose",U);const $=S.textures,X=S.isWebGLCubeRenderTarget===!0,pe=$.length>1;if(pe||(K.__webglTexture===void 0&&(K.__webglTexture=n.createTexture()),K.__version=u.version,s.memory.textures++),X){I.__webglFramebuffer=[];for(let re=0;re<6;re++)if(u.mipmaps&&u.mipmaps.length>0){I.__webglFramebuffer[re]=[];for(let ce=0;ce<u.mipmaps.length;ce++)I.__webglFramebuffer[re][ce]=n.createFramebuffer()}else I.__webglFramebuffer[re]=n.createFramebuffer()}else{if(u.mipmaps&&u.mipmaps.length>0){I.__webglFramebuffer=[];for(let re=0;re<u.mipmaps.length;re++)I.__webglFramebuffer[re]=n.createFramebuffer()}else I.__webglFramebuffer=n.createFramebuffer();if(pe)for(let re=0,ce=$.length;re<ce;re++){const Oe=i.get($[re]);Oe.__webglTexture===void 0&&(Oe.__webglTexture=n.createTexture(),s.memory.textures++)}if(S.samples>0&&Ue(S)===!1){I.__webglMultisampledFramebuffer=n.createFramebuffer(),I.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,I.__webglMultisampledFramebuffer);for(let re=0;re<$.length;re++){const ce=$[re];I.__webglColorRenderbuffer[re]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,I.__webglColorRenderbuffer[re]);const Oe=r.convert(ce.format,ce.colorSpace),J=r.convert(ce.type),fe=M(ce.internalFormat,Oe,J,ce.colorSpace,S.isXRRenderTarget===!0),Se=Ie(S);n.renderbufferStorageMultisample(n.RENDERBUFFER,Se,fe,S.width,S.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+re,n.RENDERBUFFER,I.__webglColorRenderbuffer[re])}n.bindRenderbuffer(n.RENDERBUFFER,null),S.depthBuffer&&(I.__webglDepthRenderbuffer=n.createRenderbuffer(),ae(I.__webglDepthRenderbuffer,S,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(X){t.bindTexture(n.TEXTURE_CUBE_MAP,K.__webglTexture),Ve(n.TEXTURE_CUBE_MAP,u);for(let re=0;re<6;re++)if(u.mipmaps&&u.mipmaps.length>0)for(let ce=0;ce<u.mipmaps.length;ce++)he(I.__webglFramebuffer[re][ce],S,u,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+re,ce);else he(I.__webglFramebuffer[re],S,u,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+re,0);h(u)&&l(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(pe){for(let re=0,ce=$.length;re<ce;re++){const Oe=$[re],J=i.get(Oe);t.bindTexture(n.TEXTURE_2D,J.__webglTexture),Ve(n.TEXTURE_2D,Oe),he(I.__webglFramebuffer,S,Oe,n.COLOR_ATTACHMENT0+re,n.TEXTURE_2D,0),h(Oe)&&l(n.TEXTURE_2D)}t.unbindTexture()}else{let re=n.TEXTURE_2D;if((S.isWebGL3DRenderTarget||S.isWebGLArrayRenderTarget)&&(re=S.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(re,K.__webglTexture),Ve(re,u),u.mipmaps&&u.mipmaps.length>0)for(let ce=0;ce<u.mipmaps.length;ce++)he(I.__webglFramebuffer[ce],S,u,n.COLOR_ATTACHMENT0,re,ce);else he(I.__webglFramebuffer,S,u,n.COLOR_ATTACHMENT0,re,0);h(u)&&l(re),t.unbindTexture()}S.depthBuffer&&Re(S)}function Fe(S){const u=S.textures;for(let I=0,K=u.length;I<K;I++){const $=u[I];if(h($)){const X=R(S),pe=i.get($).__webglTexture;t.bindTexture(X,pe),l(X),t.unbindTexture()}}}const tt=[],A=[];function _t(S){if(S.samples>0){if(Ue(S)===!1){const u=S.textures,I=S.width,K=S.height;let $=n.COLOR_BUFFER_BIT;const X=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,pe=i.get(S),re=u.length>1;if(re)for(let ce=0;ce<u.length;ce++)t.bindFramebuffer(n.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ce,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,pe.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ce,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,pe.__webglMultisampledFramebuffer),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,pe.__webglFramebuffer);for(let ce=0;ce<u.length;ce++){if(S.resolveDepthBuffer&&(S.depthBuffer&&($|=n.DEPTH_BUFFER_BIT),S.stencilBuffer&&S.resolveStencilBuffer&&($|=n.STENCIL_BUFFER_BIT)),re){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,pe.__webglColorRenderbuffer[ce]);const Oe=i.get(u[ce]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,Oe,0)}n.blitFramebuffer(0,0,I,K,0,0,I,K,$,n.NEAREST),f===!0&&(tt.length=0,A.length=0,tt.push(n.COLOR_ATTACHMENT0+ce),S.depthBuffer&&S.resolveDepthBuffer===!1&&(tt.push(X),A.push(X),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,A)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,tt))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),re)for(let ce=0;ce<u.length;ce++){t.bindFramebuffer(n.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ce,n.RENDERBUFFER,pe.__webglColorRenderbuffer[ce]);const Oe=i.get(u[ce]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,pe.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ce,n.TEXTURE_2D,Oe,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,pe.__webglMultisampledFramebuffer)}else if(S.depthBuffer&&S.resolveDepthBuffer===!1&&f){const u=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[u])}}}function Ie(S){return Math.min(a.maxSamples,S.samples)}function Ue(S){const u=i.get(S);return S.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&u.__useRenderToTexture!==!1}function _e(S){const u=s.render.frame;g.get(S)!==u&&(g.set(S,u),S.update())}function qe(S,u){const I=S.colorSpace,K=S.format,$=S.type;return S.isCompressedTexture===!0||S.isVideoTexture===!0||I!==Hn&&I!==Yt&&(it.getTransfer(I)===$e?(K!==Pt||$!==Vt)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",I)),u}function ge(S){return typeof HTMLImageElement<"u"&&S instanceof HTMLImageElement?(c.width=S.naturalWidth||S.width,c.height=S.naturalHeight||S.height):typeof VideoFrame<"u"&&S instanceof VideoFrame?(c.width=S.displayWidth,c.height=S.displayHeight):(c.width=S.width,c.height=S.height),c}this.allocateTextureUnit=G,this.resetTextureUnits=k,this.setTexture2D=j,this.setTexture2DArray=V,this.setTexture3D=Q,this.setTextureCube=z,this.rebindTextures=Le,this.setupRenderTarget=je,this.updateRenderTargetMipmap=Fe,this.updateMultisampleRenderTarget=_t,this.setupDepthRenderbuffer=Re,this.setupFrameBufferTexture=he,this.useMultisampledRTT=Ue}function Cu(n,e){function t(i,a=Yt){let r;const s=it.getTransfer(a);if(i===Vt)return n.UNSIGNED_BYTE;if(i===Mr)return n.UNSIGNED_SHORT_4_4_4_4;if(i===xr)return n.UNSIGNED_SHORT_5_5_5_1;if(i===Fo)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===Oo)return n.BYTE;if(i===Bo)return n.SHORT;if(i===Nn)return n.UNSIGNED_SHORT;if(i===Ar)return n.INT;if(i===pn)return n.UNSIGNED_INT;if(i===Gt)return n.FLOAT;if(i===Gn)return n.HALF_FLOAT;if(i===Go)return n.ALPHA;if(i===Ho)return n.RGB;if(i===Pt)return n.RGBA;if(i===Vo)return n.LUMINANCE;if(i===ko)return n.LUMINANCE_ALPHA;if(i===Oi)return n.DEPTH_COMPONENT;if(i===In)return n.DEPTH_STENCIL;if(i===zo)return n.RED;if(i===br)return n.RED_INTEGER;if(i===Wo)return n.RG;if(i===Rr)return n.RG_INTEGER;if(i===Cr)return n.RGBA_INTEGER;if(i===$n||i===Zn||i===jn||i===Jn)if(s===$e)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===$n)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Zn)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===jn)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Jn)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===$n)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Zn)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===jn)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Jn)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Ki||i===qi||i===$i||i===Zi)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===Ki)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===qi)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===$i)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===Zi)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===ji||i===Ji||i===Qi)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(i===ji||i===Ji)return s===$e?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===Qi)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===ea||i===ta||i===na||i===ia||i===aa||i===ra||i===oa||i===sa||i===la||i===ca||i===fa||i===da||i===ua||i===ha)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(i===ea)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===ta)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===na)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===ia)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===aa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===ra)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===oa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===sa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===la)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===ca)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===fa)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===da)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===ua)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===ha)return s===$e?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Qn||i===pa||i===ma)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(i===Qn)return s===$e?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===pa)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===ma)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===Xo||i===_a||i===ga||i===va)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(i===Qn)return r.COMPRESSED_RED_RGTC1_EXT;if(i===_a)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===ga)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===va)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===hn?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:t}}const wu={type:"move"};class _i{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new qt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new qt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new De,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new De),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new qt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new De,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new De),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let a=null,r=null,s=null;const o=this._targetRay,f=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){s=!0;for(const T of e.hand.values()){const h=t.getJointPose(T,i),l=this._getHandJoint(c,T);h!==null&&(l.matrix.fromArray(h.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,l.jointRadius=h.radius),l.visible=h!==null}const g=c.joints["index-finger-tip"],m=c.joints["thumb-tip"],d=g.position.distanceTo(m.position),E=.02,b=.005;c.inputState.pinching&&d>E+b?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=E-b&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else f!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,i),r!==null&&(f.matrix.fromArray(r.transform.matrix),f.matrix.decompose(f.position,f.rotation,f.scale),f.matrixWorldNeedsUpdate=!0,r.linearVelocity?(f.hasLinearVelocity=!0,f.linearVelocity.copy(r.linearVelocity)):f.hasLinearVelocity=!1,r.angularVelocity?(f.hasAngularVelocity=!0,f.angularVelocity.copy(r.angularVelocity)):f.hasAngularVelocity=!1));o!==null&&(a=t.getPose(e.targetRaySpace,i),a===null&&r!==null&&(a=r),a!==null&&(o.matrix.fromArray(a.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,a.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(a.linearVelocity)):o.hasLinearVelocity=!1,a.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(a.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(wu)))}return o!==null&&(o.visible=a!==null),f!==null&&(f.visible=r!==null),c!==null&&(c.visible=s!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const i=new qt;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}}const yu=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Pu=`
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

}`;class Lu{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,i){if(this.texture===null){const a=new Tr,r=e.properties.get(a);r.__webglTexture=t.texture,(t.depthNear!=i.depthNear||t.depthFar!=i.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=a}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,i=new kt({vertexShader:yu,fragmentShader:Pu,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Xe(new Ct(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class Du extends io{constructor(e,t){super();const i=this;let a=null,r=1,s=null,o="local-floor",f=1,c=null,g=null,m=null,d=null,E=null,b=null;const T=new Lu,h=t.getContextAttributes();let l=null,R=null;const M=[],x=[],B=new dt;let L=null;const U=new fn;U.viewport=new pt;const H=new fn;H.viewport=new pt;const v=[U,H],_=new ao;let C=null,k=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let ee=M[Y];return ee===void 0&&(ee=new _i,M[Y]=ee),ee.getTargetRaySpace()},this.getControllerGrip=function(Y){let ee=M[Y];return ee===void 0&&(ee=new _i,M[Y]=ee),ee.getGripSpace()},this.getHand=function(Y){let ee=M[Y];return ee===void 0&&(ee=new _i,M[Y]=ee),ee.getHandSpace()};function G(Y){const ee=x.indexOf(Y.inputSource);if(ee===-1)return;const he=M[ee];he!==void 0&&(he.update(Y.inputSource,Y.frame,c||s),he.dispatchEvent({type:Y.type,data:Y.inputSource}))}function W(){a.removeEventListener("select",G),a.removeEventListener("selectstart",G),a.removeEventListener("selectend",G),a.removeEventListener("squeeze",G),a.removeEventListener("squeezestart",G),a.removeEventListener("squeezeend",G),a.removeEventListener("end",W),a.removeEventListener("inputsourceschange",j);for(let Y=0;Y<M.length;Y++){const ee=x[Y];ee!==null&&(x[Y]=null,M[Y].disconnect(ee))}C=null,k=null,T.reset(),e.setRenderTarget(l),E=null,d=null,m=null,a=null,R=null,Je.stop(),i.isPresenting=!1,e.setPixelRatio(L),e.setSize(B.width,B.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){r=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){o=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||s},this.setReferenceSpace=function(Y){c=Y},this.getBaseLayer=function(){return d!==null?d:E},this.getBinding=function(){return m},this.getFrame=function(){return b},this.getSession=function(){return a},this.setSession=async function(Y){if(a=Y,a!==null){if(l=e.getRenderTarget(),a.addEventListener("select",G),a.addEventListener("selectstart",G),a.addEventListener("selectend",G),a.addEventListener("squeeze",G),a.addEventListener("squeezestart",G),a.addEventListener("squeezeend",G),a.addEventListener("end",W),a.addEventListener("inputsourceschange",j),h.xrCompatible!==!0&&await t.makeXRCompatible(),L=e.getPixelRatio(),e.getSize(B),a.renderState.layers===void 0){const ee={antialias:h.antialias,alpha:!0,depth:h.depth,stencil:h.stencil,framebufferScaleFactor:r};E=new XRWebGLLayer(a,t,ee),a.updateRenderState({baseLayer:E}),e.setPixelRatio(1),e.setSize(E.framebufferWidth,E.framebufferHeight,!1),R=new Jt(E.framebufferWidth,E.framebufferHeight,{format:Pt,type:Vt,colorSpace:e.outputColorSpace,stencilBuffer:h.stencil})}else{let ee=null,he=null,ae=null;h.depth&&(ae=h.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,ee=h.stencil?In:Oi,he=h.stencil?hn:pn);const xe={colorFormat:t.RGBA8,depthFormat:ae,scaleFactor:r};m=new XRWebGLBinding(a,t),d=m.createProjectionLayer(xe),a.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),R=new Jt(d.textureWidth,d.textureHeight,{format:Pt,type:Vt,depthTexture:new gr(d.textureWidth,d.textureHeight,he,void 0,void 0,void 0,void 0,void 0,void 0,ee),stencilBuffer:h.stencil,colorSpace:e.outputColorSpace,samples:h.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1})}R.isXRRenderTarget=!0,this.setFoveation(f),c=null,s=await a.requestReferenceSpace(o),Je.setContext(a),Je.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(a!==null)return a.environmentBlendMode},this.getDepthTexture=function(){return T.getDepthTexture()};function j(Y){for(let ee=0;ee<Y.removed.length;ee++){const he=Y.removed[ee],ae=x.indexOf(he);ae>=0&&(x[ae]=null,M[ae].disconnect(he))}for(let ee=0;ee<Y.added.length;ee++){const he=Y.added[ee];let ae=x.indexOf(he);if(ae===-1){for(let Re=0;Re<M.length;Re++)if(Re>=x.length){x.push(he),ae=Re;break}else if(x[Re]===null){x[Re]=he,ae=Re;break}if(ae===-1)break}const xe=M[ae];xe&&xe.connect(he)}}const V=new De,Q=new De;function z(Y,ee,he){V.setFromMatrixPosition(ee.matrixWorld),Q.setFromMatrixPosition(he.matrixWorld);const ae=V.distanceTo(Q),xe=ee.projectionMatrix.elements,Re=he.projectionMatrix.elements,Le=xe[14]/(xe[10]-1),je=xe[14]/(xe[10]+1),Fe=(xe[9]+1)/xe[5],tt=(xe[9]-1)/xe[5],A=(xe[8]-1)/xe[0],_t=(Re[8]+1)/Re[0],Ie=Le*A,Ue=Le*_t,_e=ae/(-A+_t),qe=_e*-A;if(ee.matrixWorld.decompose(Y.position,Y.quaternion,Y.scale),Y.translateX(qe),Y.translateZ(_e),Y.matrixWorld.compose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldInverse.copy(Y.matrixWorld).invert(),xe[10]===-1)Y.projectionMatrix.copy(ee.projectionMatrix),Y.projectionMatrixInverse.copy(ee.projectionMatrixInverse);else{const ge=Le+_e,S=je+_e,u=Ie-qe,I=Ue+(ae-qe),K=Fe*je/S*ge,$=tt*je/S*ge;Y.projectionMatrix.makePerspective(u,I,K,$,ge,S),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert()}}function me(Y,ee){ee===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(ee.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(a===null)return;let ee=Y.near,he=Y.far;T.texture!==null&&(T.depthNear>0&&(ee=T.depthNear),T.depthFar>0&&(he=T.depthFar)),_.near=H.near=U.near=ee,_.far=H.far=U.far=he,(C!==_.near||k!==_.far)&&(a.updateRenderState({depthNear:_.near,depthFar:_.far}),C=_.near,k=_.far),U.layers.mask=Y.layers.mask|2,H.layers.mask=Y.layers.mask|4,_.layers.mask=U.layers.mask|H.layers.mask;const ae=Y.parent,xe=_.cameras;me(_,ae);for(let Re=0;Re<xe.length;Re++)me(xe[Re],ae);xe.length===2?z(_,U,H):_.projectionMatrix.copy(U.projectionMatrix),Me(Y,_,ae)};function Me(Y,ee,he){he===null?Y.matrix.copy(ee.matrixWorld):(Y.matrix.copy(he.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(ee.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(ee.projectionMatrix),Y.projectionMatrixInverse.copy(ee.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=ro*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return _},this.getFoveation=function(){if(!(d===null&&E===null))return f},this.setFoveation=function(Y){f=Y,d!==null&&(d.fixedFoveation=Y),E!==null&&E.fixedFoveation!==void 0&&(E.fixedFoveation=Y)},this.hasDepthSensing=function(){return T.texture!==null},this.getDepthSensingMesh=function(){return T.getMesh(_)};let Pe=null;function Ve(Y,ee){if(g=ee.getViewerPose(c||s),b=ee,g!==null){const he=g.views;E!==null&&(e.setRenderTargetFramebuffer(R,E.framebuffer),e.setRenderTarget(R));let ae=!1;he.length!==_.cameras.length&&(_.cameras.length=0,ae=!0);for(let Re=0;Re<he.length;Re++){const Le=he[Re];let je=null;if(E!==null)je=E.getViewport(Le);else{const tt=m.getViewSubImage(d,Le);je=tt.viewport,Re===0&&(e.setRenderTargetTextures(R,tt.colorTexture,d.ignoreDepthValues?void 0:tt.depthStencilTexture),e.setRenderTarget(R))}let Fe=v[Re];Fe===void 0&&(Fe=new fn,Fe.layers.enable(Re),Fe.viewport=new pt,v[Re]=Fe),Fe.matrix.fromArray(Le.transform.matrix),Fe.matrix.decompose(Fe.position,Fe.quaternion,Fe.scale),Fe.projectionMatrix.fromArray(Le.projectionMatrix),Fe.projectionMatrixInverse.copy(Fe.projectionMatrix).invert(),Fe.viewport.set(je.x,je.y,je.width,je.height),Re===0&&(_.matrix.copy(Fe.matrix),_.matrix.decompose(_.position,_.quaternion,_.scale)),ae===!0&&_.cameras.push(Fe)}const xe=a.enabledFeatures;if(xe&&xe.includes("depth-sensing")){const Re=m.getDepthInformation(he[0]);Re&&Re.isValid&&Re.texture&&T.init(e,Re,a.renderState)}}for(let he=0;he<M.length;he++){const ae=x[he],xe=M[he];ae!==null&&xe!==void 0&&xe.update(ae,ee,c||s)}Pe&&Pe(Y,ee),ee.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:ee}),b=null}const Je=new Fr;Je.setAnimationLoop(Ve),this.setAnimationLoop=function(Y){Pe=Y},this.dispose=function(){}}}const Ft=new Lr,Iu=new jt;function Uu(n,e){function t(h,l){h.matrixAutoUpdate===!0&&h.updateMatrix(),l.value.copy(h.matrix)}function i(h,l){l.color.getRGB(h.fogColor.value,yr(n)),l.isFog?(h.fogNear.value=l.near,h.fogFar.value=l.far):l.isFogExp2&&(h.fogDensity.value=l.density)}function a(h,l,R,M,x){l.isMeshBasicMaterial||l.isMeshLambertMaterial?r(h,l):l.isMeshToonMaterial?(r(h,l),m(h,l)):l.isMeshPhongMaterial?(r(h,l),g(h,l)):l.isMeshStandardMaterial?(r(h,l),d(h,l),l.isMeshPhysicalMaterial&&E(h,l,x)):l.isMeshMatcapMaterial?(r(h,l),b(h,l)):l.isMeshDepthMaterial?r(h,l):l.isMeshDistanceMaterial?(r(h,l),T(h,l)):l.isMeshNormalMaterial?r(h,l):l.isLineBasicMaterial?(s(h,l),l.isLineDashedMaterial&&o(h,l)):l.isPointsMaterial?f(h,l,R,M):l.isSpriteMaterial?c(h,l):l.isShadowMaterial?(h.color.value.copy(l.color),h.opacity.value=l.opacity):l.isShaderMaterial&&(l.uniformsNeedUpdate=!1)}function r(h,l){h.opacity.value=l.opacity,l.color&&h.diffuse.value.copy(l.color),l.emissive&&h.emissive.value.copy(l.emissive).multiplyScalar(l.emissiveIntensity),l.map&&(h.map.value=l.map,t(l.map,h.mapTransform)),l.alphaMap&&(h.alphaMap.value=l.alphaMap,t(l.alphaMap,h.alphaMapTransform)),l.bumpMap&&(h.bumpMap.value=l.bumpMap,t(l.bumpMap,h.bumpMapTransform),h.bumpScale.value=l.bumpScale,l.side===St&&(h.bumpScale.value*=-1)),l.normalMap&&(h.normalMap.value=l.normalMap,t(l.normalMap,h.normalMapTransform),h.normalScale.value.copy(l.normalScale),l.side===St&&h.normalScale.value.negate()),l.displacementMap&&(h.displacementMap.value=l.displacementMap,t(l.displacementMap,h.displacementMapTransform),h.displacementScale.value=l.displacementScale,h.displacementBias.value=l.displacementBias),l.emissiveMap&&(h.emissiveMap.value=l.emissiveMap,t(l.emissiveMap,h.emissiveMapTransform)),l.specularMap&&(h.specularMap.value=l.specularMap,t(l.specularMap,h.specularMapTransform)),l.alphaTest>0&&(h.alphaTest.value=l.alphaTest);const R=e.get(l),M=R.envMap,x=R.envMapRotation;M&&(h.envMap.value=M,Ft.copy(x),Ft.x*=-1,Ft.y*=-1,Ft.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(Ft.y*=-1,Ft.z*=-1),h.envMapRotation.value.setFromMatrix4(Iu.makeRotationFromEuler(Ft)),h.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,h.reflectivity.value=l.reflectivity,h.ior.value=l.ior,h.refractionRatio.value=l.refractionRatio),l.lightMap&&(h.lightMap.value=l.lightMap,h.lightMapIntensity.value=l.lightMapIntensity,t(l.lightMap,h.lightMapTransform)),l.aoMap&&(h.aoMap.value=l.aoMap,h.aoMapIntensity.value=l.aoMapIntensity,t(l.aoMap,h.aoMapTransform))}function s(h,l){h.diffuse.value.copy(l.color),h.opacity.value=l.opacity,l.map&&(h.map.value=l.map,t(l.map,h.mapTransform))}function o(h,l){h.dashSize.value=l.dashSize,h.totalSize.value=l.dashSize+l.gapSize,h.scale.value=l.scale}function f(h,l,R,M){h.diffuse.value.copy(l.color),h.opacity.value=l.opacity,h.size.value=l.size*R,h.scale.value=M*.5,l.map&&(h.map.value=l.map,t(l.map,h.uvTransform)),l.alphaMap&&(h.alphaMap.value=l.alphaMap,t(l.alphaMap,h.alphaMapTransform)),l.alphaTest>0&&(h.alphaTest.value=l.alphaTest)}function c(h,l){h.diffuse.value.copy(l.color),h.opacity.value=l.opacity,h.rotation.value=l.rotation,l.map&&(h.map.value=l.map,t(l.map,h.mapTransform)),l.alphaMap&&(h.alphaMap.value=l.alphaMap,t(l.alphaMap,h.alphaMapTransform)),l.alphaTest>0&&(h.alphaTest.value=l.alphaTest)}function g(h,l){h.specular.value.copy(l.specular),h.shininess.value=Math.max(l.shininess,1e-4)}function m(h,l){l.gradientMap&&(h.gradientMap.value=l.gradientMap)}function d(h,l){h.metalness.value=l.metalness,l.metalnessMap&&(h.metalnessMap.value=l.metalnessMap,t(l.metalnessMap,h.metalnessMapTransform)),h.roughness.value=l.roughness,l.roughnessMap&&(h.roughnessMap.value=l.roughnessMap,t(l.roughnessMap,h.roughnessMapTransform)),l.envMap&&(h.envMapIntensity.value=l.envMapIntensity)}function E(h,l,R){h.ior.value=l.ior,l.sheen>0&&(h.sheenColor.value.copy(l.sheenColor).multiplyScalar(l.sheen),h.sheenRoughness.value=l.sheenRoughness,l.sheenColorMap&&(h.sheenColorMap.value=l.sheenColorMap,t(l.sheenColorMap,h.sheenColorMapTransform)),l.sheenRoughnessMap&&(h.sheenRoughnessMap.value=l.sheenRoughnessMap,t(l.sheenRoughnessMap,h.sheenRoughnessMapTransform))),l.clearcoat>0&&(h.clearcoat.value=l.clearcoat,h.clearcoatRoughness.value=l.clearcoatRoughness,l.clearcoatMap&&(h.clearcoatMap.value=l.clearcoatMap,t(l.clearcoatMap,h.clearcoatMapTransform)),l.clearcoatRoughnessMap&&(h.clearcoatRoughnessMap.value=l.clearcoatRoughnessMap,t(l.clearcoatRoughnessMap,h.clearcoatRoughnessMapTransform)),l.clearcoatNormalMap&&(h.clearcoatNormalMap.value=l.clearcoatNormalMap,t(l.clearcoatNormalMap,h.clearcoatNormalMapTransform),h.clearcoatNormalScale.value.copy(l.clearcoatNormalScale),l.side===St&&h.clearcoatNormalScale.value.negate())),l.dispersion>0&&(h.dispersion.value=l.dispersion),l.iridescence>0&&(h.iridescence.value=l.iridescence,h.iridescenceIOR.value=l.iridescenceIOR,h.iridescenceThicknessMinimum.value=l.iridescenceThicknessRange[0],h.iridescenceThicknessMaximum.value=l.iridescenceThicknessRange[1],l.iridescenceMap&&(h.iridescenceMap.value=l.iridescenceMap,t(l.iridescenceMap,h.iridescenceMapTransform)),l.iridescenceThicknessMap&&(h.iridescenceThicknessMap.value=l.iridescenceThicknessMap,t(l.iridescenceThicknessMap,h.iridescenceThicknessMapTransform))),l.transmission>0&&(h.transmission.value=l.transmission,h.transmissionSamplerMap.value=R.texture,h.transmissionSamplerSize.value.set(R.width,R.height),l.transmissionMap&&(h.transmissionMap.value=l.transmissionMap,t(l.transmissionMap,h.transmissionMapTransform)),h.thickness.value=l.thickness,l.thicknessMap&&(h.thicknessMap.value=l.thicknessMap,t(l.thicknessMap,h.thicknessMapTransform)),h.attenuationDistance.value=l.attenuationDistance,h.attenuationColor.value.copy(l.attenuationColor)),l.anisotropy>0&&(h.anisotropyVector.value.set(l.anisotropy*Math.cos(l.anisotropyRotation),l.anisotropy*Math.sin(l.anisotropyRotation)),l.anisotropyMap&&(h.anisotropyMap.value=l.anisotropyMap,t(l.anisotropyMap,h.anisotropyMapTransform))),h.specularIntensity.value=l.specularIntensity,h.specularColor.value.copy(l.specularColor),l.specularColorMap&&(h.specularColorMap.value=l.specularColorMap,t(l.specularColorMap,h.specularColorMapTransform)),l.specularIntensityMap&&(h.specularIntensityMap.value=l.specularIntensityMap,t(l.specularIntensityMap,h.specularIntensityMapTransform))}function b(h,l){l.matcap&&(h.matcap.value=l.matcap)}function T(h,l){const R=e.get(l).light;h.referencePosition.value.setFromMatrixPosition(R.matrixWorld),h.nearDistance.value=R.shadow.camera.near,h.farDistance.value=R.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:a}}function Nu(n,e,t,i){let a={},r={},s=[];const o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function f(R,M){const x=M.program;i.uniformBlockBinding(R,x)}function c(R,M){let x=a[R.id];x===void 0&&(b(R),x=g(R),a[R.id]=x,R.addEventListener("dispose",h));const B=M.program;i.updateUBOMapping(R,B);const L=e.render.frame;r[R.id]!==L&&(d(R),r[R.id]=L)}function g(R){const M=m();R.__bindingPointIndex=M;const x=n.createBuffer(),B=R.__size,L=R.usage;return n.bindBuffer(n.UNIFORM_BUFFER,x),n.bufferData(n.UNIFORM_BUFFER,B,L),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,M,x),x}function m(){for(let R=0;R<o;R++)if(s.indexOf(R)===-1)return s.push(R),R;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(R){const M=a[R.id],x=R.uniforms,B=R.__cache;n.bindBuffer(n.UNIFORM_BUFFER,M);for(let L=0,U=x.length;L<U;L++){const H=Array.isArray(x[L])?x[L]:[x[L]];for(let v=0,_=H.length;v<_;v++){const C=H[v];if(E(C,L,v,B)===!0){const k=C.__offset,G=Array.isArray(C.value)?C.value:[C.value];let W=0;for(let j=0;j<G.length;j++){const V=G[j],Q=T(V);typeof V=="number"||typeof V=="boolean"?(C.__data[0]=V,n.bufferSubData(n.UNIFORM_BUFFER,k+W,C.__data)):V.isMatrix3?(C.__data[0]=V.elements[0],C.__data[1]=V.elements[1],C.__data[2]=V.elements[2],C.__data[3]=0,C.__data[4]=V.elements[3],C.__data[5]=V.elements[4],C.__data[6]=V.elements[5],C.__data[7]=0,C.__data[8]=V.elements[6],C.__data[9]=V.elements[7],C.__data[10]=V.elements[8],C.__data[11]=0):(V.toArray(C.__data,W),W+=Q.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,k,C.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function E(R,M,x,B){const L=R.value,U=M+"_"+x;if(B[U]===void 0)return typeof L=="number"||typeof L=="boolean"?B[U]=L:B[U]=L.clone(),!0;{const H=B[U];if(typeof L=="number"||typeof L=="boolean"){if(H!==L)return B[U]=L,!0}else if(H.equals(L)===!1)return H.copy(L),!0}return!1}function b(R){const M=R.uniforms;let x=0;const B=16;for(let U=0,H=M.length;U<H;U++){const v=Array.isArray(M[U])?M[U]:[M[U]];for(let _=0,C=v.length;_<C;_++){const k=v[_],G=Array.isArray(k.value)?k.value:[k.value];for(let W=0,j=G.length;W<j;W++){const V=G[W],Q=T(V),z=x%B,me=z%Q.boundary,Me=z+me;x+=me,Me!==0&&B-Me<Q.storage&&(x+=B-Me),k.__data=new Float32Array(Q.storage/Float32Array.BYTES_PER_ELEMENT),k.__offset=x,x+=Q.storage}}}const L=x%B;return L>0&&(x+=B-L),R.__size=x,R.__cache={},this}function T(R){const M={boundary:0,storage:0};return typeof R=="number"||typeof R=="boolean"?(M.boundary=4,M.storage=4):R.isVector2?(M.boundary=8,M.storage=8):R.isVector3||R.isColor?(M.boundary=16,M.storage=12):R.isVector4?(M.boundary=16,M.storage=16):R.isMatrix3?(M.boundary=48,M.storage=48):R.isMatrix4?(M.boundary=64,M.storage=64):R.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",R),M}function h(R){const M=R.target;M.removeEventListener("dispose",h);const x=s.indexOf(M.__bindingPointIndex);s.splice(x,1),n.deleteBuffer(a[M.id]),delete a[M.id],delete r[M.id]}function l(){for(const R in a)n.deleteBuffer(a[R]);s=[],a={},r={}}return{bind:f,update:c,dispose:l}}class Fu{constructor(e={}){const{canvas:t=jr(),context:i=null,depth:a=!0,stencil:r=!1,alpha:s=!1,antialias:o=!1,premultipliedAlpha:f=!0,preserveDrawingBuffer:c=!1,powerPreference:g="default",failIfMajorPerformanceCaveat:m=!1,reverseDepthBuffer:d=!1}=e;this.isWebGLRenderer=!0;let E;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");E=i.getContextAttributes().alpha}else E=s;const b=new Uint32Array(4),T=new Int32Array(4);let h=null,l=null;const R=[],M=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Lt,this.toneMapping=Dt,this.toneMappingExposure=1;const x=this;let B=!1,L=0,U=0,H=null,v=-1,_=null;const C=new pt,k=new pt;let G=null;const W=new Ke(0);let j=0,V=t.width,Q=t.height,z=1,me=null,Me=null;const Pe=new pt(0,0,V,Q),Ve=new pt(0,0,V,Q);let Je=!1;const Y=new _r;let ee=!1,he=!1;const ae=new jt,xe=new jt,Re=new De,Le=new pt,je={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Fe=!1;function tt(){return H===null?z:1}let A=i;function _t(p,y){return t.getContext(p,y)}try{const p={alpha:!0,depth:a,stencil:r,antialias:o,premultipliedAlpha:f,preserveDrawingBuffer:c,powerPreference:g,failIfMajorPerformanceCaveat:m};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Jr}`),t.addEventListener("webglcontextlost",q,!1),t.addEventListener("webglcontextrestored",se,!1),t.addEventListener("webglcontextcreationerror",oe,!1),A===null){const y="webgl2";if(A=_t(y,p),A===null)throw _t(y)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(p){throw console.error("THREE.WebGLRenderer: "+p.message),p}let Ie,Ue,_e,qe,ge,S,u,I,K,$,X,pe,re,ce,Oe,J,fe,Se,Te,de,Ne,we,Ye,w;function ne(){Ie=new Xf(A),Ie.init(),we=new Cu(A,Ie),Ue=new Gf(A,Ie,e,we),_e=new bu(A,Ie),Ue.reverseDepthBuffer&&d&&_e.buffers.depth.setReversed(!0),qe=new qf(A),ge=new uu,S=new Ru(A,Ie,_e,ge,Ue,we,qe),u=new Vf(x),I=new Wf(x),K=new el(A),Ye=new Of(A,K),$=new Yf(A,K,qe,Ye),X=new Zf(A,$,K,qe),Te=new $f(A,Ue,S),J=new Hf(ge),pe=new du(x,u,I,Ie,Ue,Ye,J),re=new Uu(x,ge),ce=new pu,Oe=new Su(Ie),Se=new Ff(x,u,I,_e,X,E,f),fe=new Tu(x,X,Ue),w=new Nu(A,qe,Ue,_e),de=new Bf(A,Ie,qe),Ne=new Kf(A,Ie,qe),qe.programs=pe.programs,x.capabilities=Ue,x.extensions=Ie,x.properties=ge,x.renderLists=ce,x.shadowMap=fe,x.state=_e,x.info=qe}ne();const O=new Du(x,A);this.xr=O,this.getContext=function(){return A},this.getContextAttributes=function(){return A.getContextAttributes()},this.forceContextLoss=function(){const p=Ie.get("WEBGL_lose_context");p&&p.loseContext()},this.forceContextRestore=function(){const p=Ie.get("WEBGL_lose_context");p&&p.restoreContext()},this.getPixelRatio=function(){return z},this.setPixelRatio=function(p){p!==void 0&&(z=p,this.setSize(V,Q,!1))},this.getSize=function(p){return p.set(V,Q)},this.setSize=function(p,y,N=!0){if(O.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}V=p,Q=y,t.width=Math.floor(p*z),t.height=Math.floor(y*z),N===!0&&(t.style.width=p+"px",t.style.height=y+"px"),this.setViewport(0,0,p,y)},this.getDrawingBufferSize=function(p){return p.set(V*z,Q*z).floor()},this.setDrawingBufferSize=function(p,y,N){V=p,Q=y,z=N,t.width=Math.floor(p*N),t.height=Math.floor(y*N),this.setViewport(0,0,p,y)},this.getCurrentViewport=function(p){return p.copy(C)},this.getViewport=function(p){return p.copy(Pe)},this.setViewport=function(p,y,N,F){p.isVector4?Pe.set(p.x,p.y,p.z,p.w):Pe.set(p,y,N,F),_e.viewport(C.copy(Pe).multiplyScalar(z).round())},this.getScissor=function(p){return p.copy(Ve)},this.setScissor=function(p,y,N,F){p.isVector4?Ve.set(p.x,p.y,p.z,p.w):Ve.set(p,y,N,F),_e.scissor(k.copy(Ve).multiplyScalar(z).round())},this.getScissorTest=function(){return Je},this.setScissorTest=function(p){_e.setScissorTest(Je=p)},this.setOpaqueSort=function(p){me=p},this.setTransparentSort=function(p){Me=p},this.getClearColor=function(p){return p.copy(Se.getClearColor())},this.setClearColor=function(){Se.setClearColor.apply(Se,arguments)},this.getClearAlpha=function(){return Se.getClearAlpha()},this.setClearAlpha=function(){Se.setClearAlpha.apply(Se,arguments)},this.clear=function(p=!0,y=!0,N=!0){let F=0;if(p){let P=!1;if(H!==null){const Z=H.texture.format;P=Z===Cr||Z===Rr||Z===br}if(P){const Z=H.texture.type,ie=Z===Vt||Z===pn||Z===Nn||Z===hn||Z===Mr||Z===xr,le=Se.getClearColor(),ue=Se.getClearAlpha(),Ae=le.r,be=le.g,ve=le.b;ie?(b[0]=Ae,b[1]=be,b[2]=ve,b[3]=ue,A.clearBufferuiv(A.COLOR,0,b)):(T[0]=Ae,T[1]=be,T[2]=ve,T[3]=ue,A.clearBufferiv(A.COLOR,0,T))}else F|=A.COLOR_BUFFER_BIT}y&&(F|=A.DEPTH_BUFFER_BIT),N&&(F|=A.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),A.clear(F)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",q,!1),t.removeEventListener("webglcontextrestored",se,!1),t.removeEventListener("webglcontextcreationerror",oe,!1),Se.dispose(),ce.dispose(),Oe.dispose(),ge.dispose(),u.dispose(),I.dispose(),X.dispose(),Ye.dispose(),w.dispose(),pe.dispose(),O.dispose(),O.removeEventListener("sessionstart",Hi),O.removeEventListener("sessionend",Vi),It.stop()};function q(p){p.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),B=!0}function se(){console.log("THREE.WebGLRenderer: Context Restored."),B=!1;const p=qe.autoReset,y=fe.enabled,N=fe.autoUpdate,F=fe.needsUpdate,P=fe.type;ne(),qe.autoReset=p,fe.enabled=y,fe.autoUpdate=N,fe.needsUpdate=F,fe.type=P}function oe(p){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",p.statusMessage)}function Ce(p){const y=p.target;y.removeEventListener("dispose",Ce),Qe(y)}function Qe(p){lt(p),ge.remove(p)}function lt(p){const y=ge.get(p).programs;y!==void 0&&(y.forEach(function(N){pe.releaseProgram(N)}),p.isShaderMaterial&&pe.releaseShaderCache(p))}this.renderBufferDirect=function(p,y,N,F,P,Z){y===null&&(y=je);const ie=P.isMesh&&P.matrixWorld.determinant()<0,le=Wr(p,y,N,F,P);_e.setMaterial(F,ie);let ue=N.index,Ae=1;if(F.wireframe===!0){if(ue=$.getWireframeAttribute(N),ue===void 0)return;Ae=2}const be=N.drawRange,ve=N.attributes.position;let Be=be.start*Ae,ke=(be.start+be.count)*Ae;Z!==null&&(Be=Math.max(Be,Z.start*Ae),ke=Math.min(ke,(Z.start+Z.count)*Ae)),ue!==null?(Be=Math.max(Be,0),ke=Math.min(ke,ue.count)):ve!=null&&(Be=Math.max(Be,0),ke=Math.min(ke,ve.count));const nt=ke-Be;if(nt<0||nt===1/0)return;Ye.setup(P,F,le,N,ue);let et,Ge=de;if(ue!==null&&(et=K.get(ue),Ge=Ne,Ge.setIndex(et)),P.isMesh)F.wireframe===!0?(_e.setLineWidth(F.wireframeLinewidth*tt()),Ge.setMode(A.LINES)):Ge.setMode(A.TRIANGLES);else if(P.isLine){let Ee=F.linewidth;Ee===void 0&&(Ee=1),_e.setLineWidth(Ee*tt()),P.isLineSegments?Ge.setMode(A.LINES):P.isLineLoop?Ge.setMode(A.LINE_LOOP):Ge.setMode(A.LINE_STRIP)}else P.isPoints?Ge.setMode(A.POINTS):P.isSprite&&Ge.setMode(A.TRIANGLES);if(P.isBatchedMesh)if(P._multiDrawInstances!==null)Ge.renderMultiDrawInstances(P._multiDrawStarts,P._multiDrawCounts,P._multiDrawCount,P._multiDrawInstances);else if(Ie.get("WEBGL_multi_draw"))Ge.renderMultiDraw(P._multiDrawStarts,P._multiDrawCounts,P._multiDrawCount);else{const Ee=P._multiDrawStarts,st=P._multiDrawCounts,ze=P._multiDrawCount,xt=ue?K.get(ue).bytesPerElement:1,zt=ge.get(F).currentProgram.getUniforms();for(let mt=0;mt<ze;mt++)zt.setValue(A,"_gl_DrawID",mt),Ge.render(Ee[mt]/xt,st[mt])}else if(P.isInstancedMesh)Ge.renderInstances(Be,nt,P.count);else if(N.isInstancedBufferGeometry){const Ee=N._maxInstanceCount!==void 0?N._maxInstanceCount:1/0,st=Math.min(N.instanceCount,Ee);Ge.renderInstances(Be,nt,st)}else Ge.render(Be,nt)};function We(p,y,N){p.transparent===!0&&p.side===ct&&p.forceSinglePass===!1?(p.side=St,p.needsUpdate=!0,vn(p,y,N),p.side=Qt,p.needsUpdate=!0,vn(p,y,N),p.side=ct):vn(p,y,N)}this.compile=function(p,y,N=null){N===null&&(N=p),l=Oe.get(N),l.init(y),M.push(l),N.traverseVisible(function(P){P.isLight&&P.layers.test(y.layers)&&(l.pushLight(P),P.castShadow&&l.pushShadow(P))}),p!==N&&p.traverseVisible(function(P){P.isLight&&P.layers.test(y.layers)&&(l.pushLight(P),P.castShadow&&l.pushShadow(P))}),l.setupLights();const F=new Set;return p.traverse(function(P){if(!(P.isMesh||P.isPoints||P.isLine||P.isSprite))return;const Z=P.material;if(Z)if(Array.isArray(Z))for(let ie=0;ie<Z.length;ie++){const le=Z[ie];We(le,N,P),F.add(le)}else We(Z,N,P),F.add(Z)}),M.pop(),l=null,F},this.compileAsync=function(p,y,N=null){const F=this.compile(p,y,N);return new Promise(P=>{function Z(){if(F.forEach(function(ie){ge.get(ie).currentProgram.isReady()&&F.delete(ie)}),F.size===0){P(p);return}setTimeout(Z,10)}Ie.get("KHR_parallel_shader_compile")!==null?Z():setTimeout(Z,10)})};let Mt=null;function wt(p){Mt&&Mt(p)}function Hi(){It.stop()}function Vi(){It.start()}const It=new Fr;It.setAnimationLoop(wt),typeof self<"u"&&It.setContext(self),this.setAnimationLoop=function(p){Mt=p,O.setAnimationLoop(p),p===null?It.stop():It.start()},O.addEventListener("sessionstart",Hi),O.addEventListener("sessionend",Vi),this.render=function(p,y){if(y!==void 0&&y.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(B===!0)return;if(p.matrixWorldAutoUpdate===!0&&p.updateMatrixWorld(),y.parent===null&&y.matrixWorldAutoUpdate===!0&&y.updateMatrixWorld(),O.enabled===!0&&O.isPresenting===!0&&(O.cameraAutoUpdate===!0&&O.updateCamera(y),y=O.getCamera()),p.isScene===!0&&p.onBeforeRender(x,p,y,H),l=Oe.get(p,M.length),l.init(y),M.push(l),xe.multiplyMatrices(y.projectionMatrix,y.matrixWorldInverse),Y.setFromProjectionMatrix(xe),he=this.localClippingEnabled,ee=J.init(this.clippingPlanes,he),h=ce.get(p,R.length),h.init(),R.push(h),O.enabled===!0&&O.isPresenting===!0){const Z=x.xr.getDepthSensingMesh();Z!==null&&Yn(Z,y,-1/0,x.sortObjects)}Yn(p,y,0,x.sortObjects),h.finish(),x.sortObjects===!0&&h.sort(me,Me),Fe=O.enabled===!1||O.isPresenting===!1||O.hasDepthSensing()===!1,Fe&&Se.addToRenderList(h,p),this.info.render.frame++,ee===!0&&J.beginShadows();const N=l.state.shadowsArray;fe.render(N,p,y),ee===!0&&J.endShadows(),this.info.autoReset===!0&&this.info.reset();const F=h.opaque,P=h.transmissive;if(l.setupLights(),y.isArrayCamera){const Z=y.cameras;if(P.length>0)for(let ie=0,le=Z.length;ie<le;ie++){const ue=Z[ie];zi(F,P,p,ue)}Fe&&Se.render(p);for(let ie=0,le=Z.length;ie<le;ie++){const ue=Z[ie];ki(h,p,ue,ue.viewport)}}else P.length>0&&zi(F,P,p,y),Fe&&Se.render(p),ki(h,p,y);H!==null&&(S.updateMultisampleRenderTarget(H),S.updateRenderTargetMipmap(H)),p.isScene===!0&&p.onAfterRender(x,p,y),Ye.resetDefaultState(),v=-1,_=null,M.pop(),M.length>0?(l=M[M.length-1],ee===!0&&J.setGlobalState(x.clippingPlanes,l.state.camera)):l=null,R.pop(),R.length>0?h=R[R.length-1]:h=null};function Yn(p,y,N,F){if(p.visible===!1)return;if(p.layers.test(y.layers)){if(p.isGroup)N=p.renderOrder;else if(p.isLOD)p.autoUpdate===!0&&p.update(y);else if(p.isLight)l.pushLight(p),p.castShadow&&l.pushShadow(p);else if(p.isSprite){if(!p.frustumCulled||Y.intersectsSprite(p)){F&&Le.setFromMatrixPosition(p.matrixWorld).applyMatrix4(xe);const ie=X.update(p),le=p.material;le.visible&&h.push(p,ie,le,N,Le.z,null)}}else if((p.isMesh||p.isLine||p.isPoints)&&(!p.frustumCulled||Y.intersectsObject(p))){const ie=X.update(p),le=p.material;if(F&&(p.boundingSphere!==void 0?(p.boundingSphere===null&&p.computeBoundingSphere(),Le.copy(p.boundingSphere.center)):(ie.boundingSphere===null&&ie.computeBoundingSphere(),Le.copy(ie.boundingSphere.center)),Le.applyMatrix4(p.matrixWorld).applyMatrix4(xe)),Array.isArray(le)){const ue=ie.groups;for(let Ae=0,be=ue.length;Ae<be;Ae++){const ve=ue[Ae],Be=le[ve.materialIndex];Be&&Be.visible&&h.push(p,ie,Be,N,Le.z,ve)}}else le.visible&&h.push(p,ie,le,N,Le.z,null)}}const Z=p.children;for(let ie=0,le=Z.length;ie<le;ie++)Yn(Z[ie],y,N,F)}function ki(p,y,N,F){const P=p.opaque,Z=p.transmissive,ie=p.transparent;l.setupLightsView(N),ee===!0&&J.setGlobalState(x.clippingPlanes,N),F&&_e.viewport(C.copy(F)),P.length>0&&gn(P,y,N),Z.length>0&&gn(Z,y,N),ie.length>0&&gn(ie,y,N),_e.buffers.depth.setTest(!0),_e.buffers.depth.setMask(!0),_e.buffers.color.setMask(!0),_e.setPolygonOffset(!1)}function zi(p,y,N,F){if((N.isScene===!0?N.overrideMaterial:null)!==null)return;l.state.transmissionRenderTarget[F.id]===void 0&&(l.state.transmissionRenderTarget[F.id]=new Jt(1,1,{generateMipmaps:!0,type:Ie.has("EXT_color_buffer_half_float")||Ie.has("EXT_color_buffer_float")?Gn:Vt,minFilter:Kt,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:it.workingColorSpace}));const Z=l.state.transmissionRenderTarget[F.id],ie=F.viewport||C;Z.setSize(ie.z,ie.w);const le=x.getRenderTarget();x.setRenderTarget(Z),x.getClearColor(W),j=x.getClearAlpha(),j<1&&x.setClearColor(16777215,.5),x.clear(),Fe&&Se.render(N);const ue=x.toneMapping;x.toneMapping=Dt;const Ae=F.viewport;if(F.viewport!==void 0&&(F.viewport=void 0),l.setupLightsView(F),ee===!0&&J.setGlobalState(x.clippingPlanes,F),gn(p,N,F),S.updateMultisampleRenderTarget(Z),S.updateRenderTargetMipmap(Z),Ie.has("WEBGL_multisampled_render_to_texture")===!1){let be=!1;for(let ve=0,Be=y.length;ve<Be;ve++){const ke=y[ve],nt=ke.object,et=ke.geometry,Ge=ke.material,Ee=ke.group;if(Ge.side===ct&&nt.layers.test(F.layers)){const st=Ge.side;Ge.side=St,Ge.needsUpdate=!0,Wi(nt,N,F,et,Ge,Ee),Ge.side=st,Ge.needsUpdate=!0,be=!0}}be===!0&&(S.updateMultisampleRenderTarget(Z),S.updateRenderTargetMipmap(Z))}x.setRenderTarget(le),x.setClearColor(W,j),Ae!==void 0&&(F.viewport=Ae),x.toneMapping=ue}function gn(p,y,N){const F=y.isScene===!0?y.overrideMaterial:null;for(let P=0,Z=p.length;P<Z;P++){const ie=p[P],le=ie.object,ue=ie.geometry,Ae=F===null?ie.material:F,be=ie.group;le.layers.test(N.layers)&&Wi(le,y,N,ue,Ae,be)}}function Wi(p,y,N,F,P,Z){p.onBeforeRender(x,y,N,F,P,Z),p.modelViewMatrix.multiplyMatrices(N.matrixWorldInverse,p.matrixWorld),p.normalMatrix.getNormalMatrix(p.modelViewMatrix),P.onBeforeRender(x,y,N,F,p,Z),P.transparent===!0&&P.side===ct&&P.forceSinglePass===!1?(P.side=St,P.needsUpdate=!0,x.renderBufferDirect(N,y,F,P,p,Z),P.side=Qt,P.needsUpdate=!0,x.renderBufferDirect(N,y,F,P,p,Z),P.side=ct):x.renderBufferDirect(N,y,F,P,p,Z),p.onAfterRender(x,y,N,F,P,Z)}function vn(p,y,N){y.isScene!==!0&&(y=je);const F=ge.get(p),P=l.state.lights,Z=l.state.shadowsArray,ie=P.state.version,le=pe.getParameters(p,P.state,Z,y,N),ue=pe.getProgramCacheKey(le);let Ae=F.programs;F.environment=p.isMeshStandardMaterial?y.environment:null,F.fog=y.fog,F.envMap=(p.isMeshStandardMaterial?I:u).get(p.envMap||F.environment),F.envMapRotation=F.environment!==null&&p.envMap===null?y.environmentRotation:p.envMapRotation,Ae===void 0&&(p.addEventListener("dispose",Ce),Ae=new Map,F.programs=Ae);let be=Ae.get(ue);if(be!==void 0){if(F.currentProgram===be&&F.lightsStateVersion===ie)return Yi(p,le),be}else le.uniforms=pe.getUniforms(p),p.onBeforeCompile(le,x),be=pe.acquireProgram(le,ue),Ae.set(ue,be),F.uniforms=le.uniforms;const ve=F.uniforms;return(!p.isShaderMaterial&&!p.isRawShaderMaterial||p.clipping===!0)&&(ve.clippingPlanes=J.uniform),Yi(p,le),F.needsLights=Yr(p),F.lightsStateVersion=ie,F.needsLights&&(ve.ambientLightColor.value=P.state.ambient,ve.lightProbe.value=P.state.probe,ve.directionalLights.value=P.state.directional,ve.directionalLightShadows.value=P.state.directionalShadow,ve.spotLights.value=P.state.spot,ve.spotLightShadows.value=P.state.spotShadow,ve.rectAreaLights.value=P.state.rectArea,ve.ltc_1.value=P.state.rectAreaLTC1,ve.ltc_2.value=P.state.rectAreaLTC2,ve.pointLights.value=P.state.point,ve.pointLightShadows.value=P.state.pointShadow,ve.hemisphereLights.value=P.state.hemi,ve.directionalShadowMap.value=P.state.directionalShadowMap,ve.directionalShadowMatrix.value=P.state.directionalShadowMatrix,ve.spotShadowMap.value=P.state.spotShadowMap,ve.spotLightMatrix.value=P.state.spotLightMatrix,ve.spotLightMap.value=P.state.spotLightMap,ve.pointShadowMap.value=P.state.pointShadowMap,ve.pointShadowMatrix.value=P.state.pointShadowMatrix),F.currentProgram=be,F.uniformsList=null,be}function Xi(p){if(p.uniformsList===null){const y=p.currentProgram.getUniforms();p.uniformsList=Dn.seqWithValue(y.seq,p.uniforms)}return p.uniformsList}function Yi(p,y){const N=ge.get(p);N.outputColorSpace=y.outputColorSpace,N.batching=y.batching,N.batchingColor=y.batchingColor,N.instancing=y.instancing,N.instancingColor=y.instancingColor,N.instancingMorph=y.instancingMorph,N.skinning=y.skinning,N.morphTargets=y.morphTargets,N.morphNormals=y.morphNormals,N.morphColors=y.morphColors,N.morphTargetsCount=y.morphTargetsCount,N.numClippingPlanes=y.numClippingPlanes,N.numIntersection=y.numClipIntersection,N.vertexAlphas=y.vertexAlphas,N.vertexTangents=y.vertexTangents,N.toneMapping=y.toneMapping}function Wr(p,y,N,F,P){y.isScene!==!0&&(y=je),S.resetTextureUnits();const Z=y.fog,ie=F.isMeshStandardMaterial?y.environment:null,le=H===null?x.outputColorSpace:H.isXRRenderTarget===!0?H.texture.colorSpace:Hn,ue=(F.isMeshStandardMaterial?I:u).get(F.envMap||ie),Ae=F.vertexColors===!0&&!!N.attributes.color&&N.attributes.color.itemSize===4,be=!!N.attributes.tangent&&(!!F.normalMap||F.anisotropy>0),ve=!!N.morphAttributes.position,Be=!!N.morphAttributes.normal,ke=!!N.morphAttributes.color;let nt=Dt;F.toneMapped&&(H===null||H.isXRRenderTarget===!0)&&(nt=x.toneMapping);const et=N.morphAttributes.position||N.morphAttributes.normal||N.morphAttributes.color,Ge=et!==void 0?et.length:0,Ee=ge.get(F),st=l.state.lights;if(ee===!0&&(he===!0||p!==_)){const ft=p===_&&F.id===v;J.setState(F,p,ft)}let ze=!1;F.version===Ee.__version?(Ee.needsLights&&Ee.lightsStateVersion!==st.state.version||Ee.outputColorSpace!==le||P.isBatchedMesh&&Ee.batching===!1||!P.isBatchedMesh&&Ee.batching===!0||P.isBatchedMesh&&Ee.batchingColor===!0&&P.colorTexture===null||P.isBatchedMesh&&Ee.batchingColor===!1&&P.colorTexture!==null||P.isInstancedMesh&&Ee.instancing===!1||!P.isInstancedMesh&&Ee.instancing===!0||P.isSkinnedMesh&&Ee.skinning===!1||!P.isSkinnedMesh&&Ee.skinning===!0||P.isInstancedMesh&&Ee.instancingColor===!0&&P.instanceColor===null||P.isInstancedMesh&&Ee.instancingColor===!1&&P.instanceColor!==null||P.isInstancedMesh&&Ee.instancingMorph===!0&&P.morphTexture===null||P.isInstancedMesh&&Ee.instancingMorph===!1&&P.morphTexture!==null||Ee.envMap!==ue||F.fog===!0&&Ee.fog!==Z||Ee.numClippingPlanes!==void 0&&(Ee.numClippingPlanes!==J.numPlanes||Ee.numIntersection!==J.numIntersection)||Ee.vertexAlphas!==Ae||Ee.vertexTangents!==be||Ee.morphTargets!==ve||Ee.morphNormals!==Be||Ee.morphColors!==ke||Ee.toneMapping!==nt||Ee.morphTargetsCount!==Ge)&&(ze=!0):(ze=!0,Ee.__version=F.version);let xt=Ee.currentProgram;ze===!0&&(xt=vn(F,y,P));let zt=!1,mt=!1,nn=!1;const Ze=xt.getUniforms(),gt=Ee.uniforms;if(_e.useProgram(xt.program)&&(zt=!0,mt=!0,nn=!0),F.id!==v&&(v=F.id,mt=!0),zt||_!==p){_e.buffers.depth.getReversed()?(ae.copy(p.projectionMatrix),Qr(ae),eo(ae),Ze.setValue(A,"projectionMatrix",ae)):Ze.setValue(A,"projectionMatrix",p.projectionMatrix),Ze.setValue(A,"viewMatrix",p.matrixWorldInverse);const ut=Ze.map.cameraPosition;ut!==void 0&&ut.setValue(A,Re.setFromMatrixPosition(p.matrixWorld)),Ue.logarithmicDepthBuffer&&Ze.setValue(A,"logDepthBufFC",2/(Math.log(p.far+1)/Math.LN2)),(F.isMeshPhongMaterial||F.isMeshToonMaterial||F.isMeshLambertMaterial||F.isMeshBasicMaterial||F.isMeshStandardMaterial||F.isShaderMaterial)&&Ze.setValue(A,"isOrthographic",p.isOrthographicCamera===!0),_!==p&&(_=p,mt=!0,nn=!0)}if(P.isSkinnedMesh){Ze.setOptional(A,P,"bindMatrix"),Ze.setOptional(A,P,"bindMatrixInverse");const ft=P.skeleton;ft&&(ft.boneTexture===null&&ft.computeBoneTexture(),Ze.setValue(A,"boneTexture",ft.boneTexture,S))}P.isBatchedMesh&&(Ze.setOptional(A,P,"batchingTexture"),Ze.setValue(A,"batchingTexture",P._matricesTexture,S),Ze.setOptional(A,P,"batchingIdTexture"),Ze.setValue(A,"batchingIdTexture",P._indirectTexture,S),Ze.setOptional(A,P,"batchingColorTexture"),P._colorsTexture!==null&&Ze.setValue(A,"batchingColorTexture",P._colorsTexture,S));const vt=N.morphAttributes;if((vt.position!==void 0||vt.normal!==void 0||vt.color!==void 0)&&Te.update(P,N,xt),(mt||Ee.receiveShadow!==P.receiveShadow)&&(Ee.receiveShadow=P.receiveShadow,Ze.setValue(A,"receiveShadow",P.receiveShadow)),F.isMeshGouraudMaterial&&F.envMap!==null&&(gt.envMap.value=ue,gt.flipEnvMap.value=ue.isCubeTexture&&ue.isRenderTargetTexture===!1?-1:1),F.isMeshStandardMaterial&&F.envMap===null&&y.environment!==null&&(gt.envMapIntensity.value=y.environmentIntensity),mt&&(Ze.setValue(A,"toneMappingExposure",x.toneMappingExposure),Ee.needsLights&&Xr(gt,nn),Z&&F.fog===!0&&re.refreshFogUniforms(gt,Z),re.refreshMaterialUniforms(gt,F,z,Q,l.state.transmissionRenderTarget[p.id]),Dn.upload(A,Xi(Ee),gt,S)),F.isShaderMaterial&&F.uniformsNeedUpdate===!0&&(Dn.upload(A,Xi(Ee),gt,S),F.uniformsNeedUpdate=!1),F.isSpriteMaterial&&Ze.setValue(A,"center",P.center),Ze.setValue(A,"modelViewMatrix",P.modelViewMatrix),Ze.setValue(A,"normalMatrix",P.normalMatrix),Ze.setValue(A,"modelMatrix",P.matrixWorld),F.isShaderMaterial||F.isRawShaderMaterial){const ft=F.uniformsGroups;for(let ut=0,Kn=ft.length;ut<Kn;ut++){const Ut=ft[ut];w.update(Ut,xt),w.bind(Ut,xt)}}return xt}function Xr(p,y){p.ambientLightColor.needsUpdate=y,p.lightProbe.needsUpdate=y,p.directionalLights.needsUpdate=y,p.directionalLightShadows.needsUpdate=y,p.pointLights.needsUpdate=y,p.pointLightShadows.needsUpdate=y,p.spotLights.needsUpdate=y,p.spotLightShadows.needsUpdate=y,p.rectAreaLights.needsUpdate=y,p.hemisphereLights.needsUpdate=y}function Yr(p){return p.isMeshLambertMaterial||p.isMeshToonMaterial||p.isMeshPhongMaterial||p.isMeshStandardMaterial||p.isShadowMaterial||p.isShaderMaterial&&p.lights===!0}this.getActiveCubeFace=function(){return L},this.getActiveMipmapLevel=function(){return U},this.getRenderTarget=function(){return H},this.setRenderTargetTextures=function(p,y,N){ge.get(p.texture).__webglTexture=y,ge.get(p.depthTexture).__webglTexture=N;const F=ge.get(p);F.__hasExternalTextures=!0,F.__autoAllocateDepthBuffer=N===void 0,F.__autoAllocateDepthBuffer||Ie.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),F.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(p,y){const N=ge.get(p);N.__webglFramebuffer=y,N.__useDefaultFramebuffer=y===void 0},this.setRenderTarget=function(p,y=0,N=0){H=p,L=y,U=N;let F=!0,P=null,Z=!1,ie=!1;if(p){const ue=ge.get(p);if(ue.__useDefaultFramebuffer!==void 0)_e.bindFramebuffer(A.FRAMEBUFFER,null),F=!1;else if(ue.__webglFramebuffer===void 0)S.setupRenderTarget(p);else if(ue.__hasExternalTextures)S.rebindTextures(p,ge.get(p.texture).__webglTexture,ge.get(p.depthTexture).__webglTexture);else if(p.depthBuffer){const ve=p.depthTexture;if(ue.__boundDepthTexture!==ve){if(ve!==null&&ge.has(ve)&&(p.width!==ve.image.width||p.height!==ve.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");S.setupDepthRenderbuffer(p)}}const Ae=p.texture;(Ae.isData3DTexture||Ae.isDataArrayTexture||Ae.isCompressedArrayTexture)&&(ie=!0);const be=ge.get(p).__webglFramebuffer;p.isWebGLCubeRenderTarget?(Array.isArray(be[y])?P=be[y][N]:P=be[y],Z=!0):p.samples>0&&S.useMultisampledRTT(p)===!1?P=ge.get(p).__webglMultisampledFramebuffer:Array.isArray(be)?P=be[N]:P=be,C.copy(p.viewport),k.copy(p.scissor),G=p.scissorTest}else C.copy(Pe).multiplyScalar(z).floor(),k.copy(Ve).multiplyScalar(z).floor(),G=Je;if(_e.bindFramebuffer(A.FRAMEBUFFER,P)&&F&&_e.drawBuffers(p,P),_e.viewport(C),_e.scissor(k),_e.setScissorTest(G),Z){const ue=ge.get(p.texture);A.framebufferTexture2D(A.FRAMEBUFFER,A.COLOR_ATTACHMENT0,A.TEXTURE_CUBE_MAP_POSITIVE_X+y,ue.__webglTexture,N)}else if(ie){const ue=ge.get(p.texture),Ae=y||0;A.framebufferTextureLayer(A.FRAMEBUFFER,A.COLOR_ATTACHMENT0,ue.__webglTexture,N||0,Ae)}v=-1},this.readRenderTargetPixels=function(p,y,N,F,P,Z,ie){if(!(p&&p.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let le=ge.get(p).__webglFramebuffer;if(p.isWebGLCubeRenderTarget&&ie!==void 0&&(le=le[ie]),le){_e.bindFramebuffer(A.FRAMEBUFFER,le);try{const ue=p.texture,Ae=ue.format,be=ue.type;if(!Ue.textureFormatReadable(Ae)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Ue.textureTypeReadable(be)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}y>=0&&y<=p.width-F&&N>=0&&N<=p.height-P&&A.readPixels(y,N,F,P,we.convert(Ae),we.convert(be),Z)}finally{const ue=H!==null?ge.get(H).__webglFramebuffer:null;_e.bindFramebuffer(A.FRAMEBUFFER,ue)}}},this.readRenderTargetPixelsAsync=async function(p,y,N,F,P,Z,ie){if(!(p&&p.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let le=ge.get(p).__webglFramebuffer;if(p.isWebGLCubeRenderTarget&&ie!==void 0&&(le=le[ie]),le){const ue=p.texture,Ae=ue.format,be=ue.type;if(!Ue.textureFormatReadable(Ae))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ue.textureTypeReadable(be))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(y>=0&&y<=p.width-F&&N>=0&&N<=p.height-P){_e.bindFramebuffer(A.FRAMEBUFFER,le);const ve=A.createBuffer();A.bindBuffer(A.PIXEL_PACK_BUFFER,ve),A.bufferData(A.PIXEL_PACK_BUFFER,Z.byteLength,A.STREAM_READ),A.readPixels(y,N,F,P,we.convert(Ae),we.convert(be),0);const Be=H!==null?ge.get(H).__webglFramebuffer:null;_e.bindFramebuffer(A.FRAMEBUFFER,Be);const ke=A.fenceSync(A.SYNC_GPU_COMMANDS_COMPLETE,0);return A.flush(),await to(A,ke,4),A.bindBuffer(A.PIXEL_PACK_BUFFER,ve),A.getBufferSubData(A.PIXEL_PACK_BUFFER,0,Z),A.deleteBuffer(ve),A.deleteSync(ke),Z}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(p,y=null,N=0){p.isTexture!==!0&&(Xt("WebGLRenderer: copyFramebufferToTexture function signature has changed."),y=arguments[0]||null,p=arguments[1]);const F=Math.pow(2,-N),P=Math.floor(p.image.width*F),Z=Math.floor(p.image.height*F),ie=y!==null?y.x:0,le=y!==null?y.y:0;S.setTexture2D(p,0),A.copyTexSubImage2D(A.TEXTURE_2D,N,0,0,ie,le,P,Z),_e.unbindTexture()};const Kr=A.createFramebuffer(),qr=A.createFramebuffer();this.copyTextureToTexture=function(p,y,N=null,F=null,P=0,Z=null){p.isTexture!==!0&&(Xt("WebGLRenderer: copyTextureToTexture function signature has changed."),F=arguments[0]||null,p=arguments[1],y=arguments[2],Z=arguments[3]||0,N=null),Z===null&&(P!==0?(Xt("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),Z=P,P=0):Z=0);let ie,le,ue,Ae,be,ve,Be,ke,nt;const et=p.isCompressedTexture?p.mipmaps[Z]:p.image;if(N!==null)ie=N.max.x-N.min.x,le=N.max.y-N.min.y,ue=N.isBox3?N.max.z-N.min.z:1,Ae=N.min.x,be=N.min.y,ve=N.isBox3?N.min.z:0;else{const vt=Math.pow(2,-P);ie=Math.floor(et.width*vt),le=Math.floor(et.height*vt),p.isDataArrayTexture?ue=et.depth:p.isData3DTexture?ue=Math.floor(et.depth*vt):ue=1,Ae=0,be=0,ve=0}F!==null?(Be=F.x,ke=F.y,nt=F.z):(Be=0,ke=0,nt=0);const Ge=we.convert(y.format),Ee=we.convert(y.type);let st;y.isData3DTexture?(S.setTexture3D(y,0),st=A.TEXTURE_3D):y.isDataArrayTexture||y.isCompressedArrayTexture?(S.setTexture2DArray(y,0),st=A.TEXTURE_2D_ARRAY):(S.setTexture2D(y,0),st=A.TEXTURE_2D),A.pixelStorei(A.UNPACK_FLIP_Y_WEBGL,y.flipY),A.pixelStorei(A.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),A.pixelStorei(A.UNPACK_ALIGNMENT,y.unpackAlignment);const ze=A.getParameter(A.UNPACK_ROW_LENGTH),xt=A.getParameter(A.UNPACK_IMAGE_HEIGHT),zt=A.getParameter(A.UNPACK_SKIP_PIXELS),mt=A.getParameter(A.UNPACK_SKIP_ROWS),nn=A.getParameter(A.UNPACK_SKIP_IMAGES);A.pixelStorei(A.UNPACK_ROW_LENGTH,et.width),A.pixelStorei(A.UNPACK_IMAGE_HEIGHT,et.height),A.pixelStorei(A.UNPACK_SKIP_PIXELS,Ae),A.pixelStorei(A.UNPACK_SKIP_ROWS,be),A.pixelStorei(A.UNPACK_SKIP_IMAGES,ve);const Ze=p.isDataArrayTexture||p.isData3DTexture,gt=y.isDataArrayTexture||y.isData3DTexture;if(p.isDepthTexture){const vt=ge.get(p),ft=ge.get(y),ut=ge.get(vt.__renderTarget),Kn=ge.get(ft.__renderTarget);_e.bindFramebuffer(A.READ_FRAMEBUFFER,ut.__webglFramebuffer),_e.bindFramebuffer(A.DRAW_FRAMEBUFFER,Kn.__webglFramebuffer);for(let Ut=0;Ut<ue;Ut++)Ze&&(A.framebufferTextureLayer(A.READ_FRAMEBUFFER,A.COLOR_ATTACHMENT0,ge.get(p).__webglTexture,P,ve+Ut),A.framebufferTextureLayer(A.DRAW_FRAMEBUFFER,A.COLOR_ATTACHMENT0,ge.get(y).__webglTexture,Z,nt+Ut)),A.blitFramebuffer(Ae,be,ie,le,Be,ke,ie,le,A.DEPTH_BUFFER_BIT,A.NEAREST);_e.bindFramebuffer(A.READ_FRAMEBUFFER,null),_e.bindFramebuffer(A.DRAW_FRAMEBUFFER,null)}else if(P!==0||p.isRenderTargetTexture||ge.has(p)){const vt=ge.get(p),ft=ge.get(y);_e.bindFramebuffer(A.READ_FRAMEBUFFER,Kr),_e.bindFramebuffer(A.DRAW_FRAMEBUFFER,qr);for(let ut=0;ut<ue;ut++)Ze?A.framebufferTextureLayer(A.READ_FRAMEBUFFER,A.COLOR_ATTACHMENT0,vt.__webglTexture,P,ve+ut):A.framebufferTexture2D(A.READ_FRAMEBUFFER,A.COLOR_ATTACHMENT0,A.TEXTURE_2D,vt.__webglTexture,P),gt?A.framebufferTextureLayer(A.DRAW_FRAMEBUFFER,A.COLOR_ATTACHMENT0,ft.__webglTexture,Z,nt+ut):A.framebufferTexture2D(A.DRAW_FRAMEBUFFER,A.COLOR_ATTACHMENT0,A.TEXTURE_2D,ft.__webglTexture,Z),P!==0?A.blitFramebuffer(Ae,be,ie,le,Be,ke,ie,le,A.COLOR_BUFFER_BIT,A.NEAREST):gt?A.copyTexSubImage3D(st,Z,Be,ke,nt+ut,Ae,be,ie,le):A.copyTexSubImage2D(st,Z,Be,ke,Ae,be,ie,le);_e.bindFramebuffer(A.READ_FRAMEBUFFER,null),_e.bindFramebuffer(A.DRAW_FRAMEBUFFER,null)}else gt?p.isDataTexture||p.isData3DTexture?A.texSubImage3D(st,Z,Be,ke,nt,ie,le,ue,Ge,Ee,et.data):y.isCompressedArrayTexture?A.compressedTexSubImage3D(st,Z,Be,ke,nt,ie,le,ue,Ge,et.data):A.texSubImage3D(st,Z,Be,ke,nt,ie,le,ue,Ge,Ee,et):p.isDataTexture?A.texSubImage2D(A.TEXTURE_2D,Z,Be,ke,ie,le,Ge,Ee,et.data):p.isCompressedTexture?A.compressedTexSubImage2D(A.TEXTURE_2D,Z,Be,ke,et.width,et.height,Ge,et.data):A.texSubImage2D(A.TEXTURE_2D,Z,Be,ke,ie,le,Ge,Ee,et);A.pixelStorei(A.UNPACK_ROW_LENGTH,ze),A.pixelStorei(A.UNPACK_IMAGE_HEIGHT,xt),A.pixelStorei(A.UNPACK_SKIP_PIXELS,zt),A.pixelStorei(A.UNPACK_SKIP_ROWS,mt),A.pixelStorei(A.UNPACK_SKIP_IMAGES,nn),Z===0&&y.generateMipmaps&&A.generateMipmap(st),_e.unbindTexture()},this.copyTextureToTexture3D=function(p,y,N=null,F=null,P=0){return p.isTexture!==!0&&(Xt("WebGLRenderer: copyTextureToTexture3D function signature has changed."),N=arguments[0]||null,F=arguments[1]||null,p=arguments[2],y=arguments[3],P=arguments[4]||0),Xt('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(p,y,N,F,P)},this.initRenderTarget=function(p){ge.get(p).__webglFramebuffer===void 0&&S.setupRenderTarget(p)},this.initTexture=function(p){p.isCubeTexture?S.setTextureCube(p,0):p.isData3DTexture?S.setTexture3D(p,0):p.isDataArrayTexture||p.isCompressedArrayTexture?S.setTexture2DArray(p,0):S.setTexture2D(p,0),_e.unbindTexture()},this.resetState=function(){L=0,U=0,H=null,_e.reset(),Ye.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return no}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorspace=it._getDrawingBufferColorSpace(e),t.unpackColorSpace=it._getUnpackColorSpace()}}const Ou="#ff1f8f",Bu=.2,Gu=1.2,Hu=3,Tn=.3,Vu=2.54,lr=[16740277,16748487,16757721],ku=10,zu=.18,Wu=1.5,Xu=1.35;let gi=null,An=null,bn=null;function cr(n){n.beginPath(),n.moveTo(0,40),n.bezierCurveTo(-16,27,-50,6,-50,-18),n.bezierCurveTo(-50,-34,-38,-43,-25,-43),n.bezierCurveTo(-13,-43,-4,-35,0,-25),n.bezierCurveTo(4,-35,13,-43,25,-43),n.bezierCurveTo(38,-43,50,-34,50,-18),n.bezierCurveTo(50,6,16,27,0,40),n.closePath()}function fr(){if(gi||(gi=new Ct(1,1)),!An){const n=document.createElement("canvas");n.width=256,n.height=256;const e=n.getContext("2d");if(e){e.save(),e.translate(128,130),e.scale(2,2),e.lineJoin="round",e.lineCap="round",e.strokeStyle=Ou;for(const[t,i]of[[9,.16],[5,.32],[2.2,1]])e.globalAlpha=i,e.lineWidth=t,cr(e),e.stroke();e.restore()}An=new Fn(n),An.colorSpace=Lt}if(!bn){const n=document.createElement("canvas");n.width=64,n.height=64;const e=n.getContext("2d");e&&(e.save(),e.translate(32,33),e.scale(.56,.56),e.fillStyle="#ffffff",cr(e),e.fill(),e.restore()),bn=new Fn(n),bn.colorSpace=Lt}return{plane:gi,ringTex:An,miniTex:bn}}class Yu{constructor(){D(this,"group",new qt);D(this,"rings",[]);D(this,"minis",[]);D(this,"cooldown",0);D(this,"spawned",0);D(this,"miniCooldown",0);D(this,"miniSpawned",0)}restart(){this.cooldown=0,this.spawned=0,this.miniCooldown=0,this.miniSpawned=0}update(e,t){t?this.spawned<Hu&&(this.cooldown-=e,this.cooldown<=0&&(this.cooldown=Bu,this.spawned+=1,this.spawnRing())):this.restart(),t&&this.miniSpawned<ku&&(this.miniCooldown-=e,this.miniCooldown<=0&&(this.miniCooldown=zu,this.spawnMini()));for(const i of this.rings){if(!i.active)continue;i.age+=e;const a=i.age/Gu;if(a>=1){i.active=!1,i.mesh.visible=!1;continue}const r=1-(1-a)*(1-a),s=Tn+(Vu-Tn)*r;i.mesh.scale.set(s,s,1),i.mat.opacity=Math.pow(1-a,1.4)}for(const i of this.minis){if(!i.active)continue;i.age+=e;const a=i.age/Wu;if(a>=1){i.active=!1,i.mesh.visible=!1;continue}const r=Math.sin(i.age*4.5+i.phase);i.mesh.position.set(i.x+r*.14,i.y+Xu*a,.06),i.mesh.rotation.z=-r*.25;const s=i.size*(.7+.3*Math.min(1,a*4));i.mesh.scale.set(s,s,1),i.mat.opacity=Math.min(1,a*6)*(1-a*a)}}spawnRing(){let e=this.rings.find(t=>!t.active);if(!e){const{plane:t,ringTex:i}=fr(),a=new ot({map:i,transparent:!0,depthWrite:!1,side:ct}),r=new Xe(t,a);r.position.set(0,0,-.06),e={mesh:r,mat:a,age:0,active:!1},this.rings.push(e),this.group.add(r)}e.age=0,e.active=!0,e.mesh.scale.set(Tn,Tn,1),e.mat.opacity=1,e.mesh.visible=!0,e.mesh.renderOrder=10+this.spawned}spawnMini(){let e=this.minis.find(i=>!i.active);if(!e){const{plane:i,miniTex:a}=fr(),r=new ot({map:a,transparent:!0,depthWrite:!1,side:ct}),s=new Xe(i,r);s.position.set(0,0,.06),s.renderOrder=30,e={mesh:s,mat:r,age:0,active:!1,x:0,y:0,size:0,phase:0},this.minis.push(e),this.group.add(s)}const t=this.miniSpawned%2===0?-1:1;this.miniSpawned+=1,e.age=0,e.active=!0,e.x=t*(.12+Math.random()*.45),e.y=-(.22+Math.random()*.38),e.size=.16+Math.random()*.12,e.phase=Math.random()*Math.PI*2,e.mat.color.setHex(lr[Math.floor(Math.random()*lr.length)]),e.mat.opacity=0,e.mesh.position.set(e.x,e.y,.06),e.mesh.visible=!0}dispose(){this.group.removeFromParent();for(const e of this.rings)e.mat.dispose();for(const e of this.minis)e.mat.dispose();this.rings=[],this.minis=[]}}const Ku="#17141c";function dr(n,e){if(typeof document>"u")return null;const t=document.createElement("canvas");t.width=n,t.height=e;const i=t.getContext("2d");return i?{canvas:t,ctx:i}:null}function Wn(n,e=!1,t=!1){const i=new Fn(n);return i.colorSpace=Lt,i.magFilter=Et,i.minFilter=Et,i.generateMipmaps=!1,e&&(i.wrapS=mn),t&&(i.wrapT=mn),i.needsUpdate=!0,i}function qu(n,e,t){const i=n.getImageData(0,0,e,t),a=i.data;for(let r=3;r<a.length;r+=4)a[r]=a[r]>=110?255:0;n.putImageData(i,0,0)}function Xn(n,e,t,i){const a=Math.floor(n/t),r=Math.floor(e/t),s=dr(a,r),o=dr(n,e);return!s||!o?null:(i(s.ctx,a,r),qu(s.ctx,a,r),o.ctx.imageSmoothingEnabled=!1,o.ctx.drawImage(s.canvas,0,0,n,e),o.canvas)}function $u(){const n=Xn(64,128,2,(e,t,i)=>{e.fillStyle="#4f9fcb",e.fillRect(0,0,t,i);for(let a=0;a<t;a++){const r=(a*37+11)%17,s=r<4?"#3b84b2":r>13?"#6fbde3":null;s&&(e.fillStyle=s,e.fillRect(a,0,1,i));for(let o=0;o<3;o++){const f=(a*23+o*41)%i,c=4+(a*7+o*5)%9;e.fillStyle=o===0?"#e8f9ff":"#a6e4f7";for(let g=0;g<c;g++)e.fillRect(a,(f+g)%i,1,1)}}});return n?Wn(n,!0,!0):null}function Zu(){const n=Xn(128,32,2,(e,t,i)=>{e.clearRect(0,0,t,i);const a=[[4,9,4],[12,7,5],[21,10,4],[29,8,5],[38,9,4],[46,7,5],[55,10,4],[62,8,3],[8,12,3],[25,12,3],[42,12,3],[58,12,3]];for(const[r,s,o]of a)for(let f=-o;f<=o;f++)for(let c=-o;c<=o;c++){const g=Math.hypot(c,f);g>o||(e.fillStyle=g>o-1.2?"#bfeaf7":"#f4fbff",e.fillRect(((r+c)%t+t)%t,s+f,1,1))}});return n?Wn(n,!0,!1):null}function ju(){const n=Xn(24,24,2,e=>{e.fillStyle=Ku,e.fillRect(5,1,2,2),e.fillRect(4,3,4,8),e.fillRect(5,11,2,1),e.fillStyle="#d93636",e.fillRect(5,3,2,4),e.fillStyle="#ff6b6b",e.fillRect(5,3,1,2),e.fillStyle="#f4f1ea",e.fillRect(5,7,2,3)});return n?Wn(n):null}function Ju(){const n=Xn(64,64,2,(e,t,i)=>{const a=t/2,r=i/2;for(let s=0;s<i;s++)for(let o=0;o<t;o++){const f=Math.hypot(o+.5-a,s+.5-r);f>=11&&f<=14&&(e.fillStyle=f>=12.2&&f<=13.2?"#e8f9ff":"#7ad3f0",e.fillRect(o,s,1,1))}});return n?Wn(n):null}const ur=1.6;function Qu(n){const t=[{y:n.topY+.012,z:n.z-.06},{y:n.topY-.1,z:n.z+.2},{y:n.bottomY+.01,z:n.z+.2}],i=[0];for(let c=1;c<t.length;c++)i.push(i[c-1]+Math.hypot(t[c].y-t[c-1].y,t[c].z-t[c-1].z));const a=i[i.length-1],r=n.maxX-n.minX,s=[],o=[];for(let c=0;c<t.length-1;c++){const g=t[c],m=t[c+1],d=(a-i[c])/ur,E=(a-i[c+1])/ur;for(const[b,T,h,l]of[[n.minX,m,0,E],[n.maxX,m,r,E],[n.maxX,g,r,d],[n.minX,m,0,E],[n.maxX,g,r,d],[n.minX,g,0,d]])s.push(b,T.y,T.z),o.push(h,l)}const f=new Vn;return f.setAttribute("position",new ba(s,3)),f.setAttribute("uv",new ba(o,2)),f.computeBoundingSphere(),f}const eh=2600,hr=.85,th=1.9;class nh{constructor(e){D(this,"o");D(this,"lifeLevel");D(this,"state","idle");D(this,"bobberX",0);D(this,"bobberZ",0);D(this,"castWaterY",0);D(this,"castAtMs",0);D(this,"biteAtMs",0);D(this,"biteExpireMs",0);D(this,"nearWater",!1);D(this,"checkedAt",{x:1/0,z:1/0});D(this,"seenAt",{x:1/0,z:1/0});D(this,"recentCatch",null);D(this,"catchSeq",0);D(this,"hudDirty",!0);D(this,"lastHudEmitMs",0);D(this,"sceneObjects",[]);D(this,"geometries",[]);D(this,"materials",[]);D(this,"textures",[]);D(this,"waterMeshes",[]);D(this,"solidMeshes",[]);D(this,"waterfalls",[]);D(this,"bobberMesh");D(this,"ringMesh");D(this,"ringMat");D(this,"ringAge",99);D(this,"lineGeo");D(this,"lineMesh");D(this,"biteBadgeEl");D(this,"floaters",[]);D(this,"disposed",!1);this.o=e,this.lifeLevel=e.initialLifeLevel;for(const s of e.cfg.waterfalls??[])this.buildWaterfall(s);const t=this.ownTex(ju()),i=this.ownMat(new ot({map:t??void 0,color:t?16777215:14235190,transparent:!0,alphaTest:.1}));this.bobberMesh=this.add(new Xe(e.unitPlane,i)),this.bobberMesh.scale.set(.45,.45,1),this.bobberMesh.visible=!1;const a=this.ownTex(Ju());this.ringMat=this.ownMat(new ot({map:a??void 0,color:16777215,transparent:!0,opacity:0,depthWrite:!1})),this.ringMesh=this.add(new Xe(e.unitPlane,this.ringMat)),this.ringMesh.rotation.x=-Math.PI/2,this.ringMesh.visible=!1,this.lineGeo=this.ownGeo(new Vn().setFromPoints([new De,new De]));const r=this.ownMat(new Ss({color:15394003,transparent:!0,opacity:.85}));this.lineMesh=this.add(new Ms(this.lineGeo,r)),this.lineMesh.visible=!1,this.lineMesh.frustumCulled=!1,this.biteBadgeEl=document.createElement("div"),this.biteBadgeEl.className="mine-node-tag",this.biteBadgeEl.style.display="none",this.biteBadgeEl.style.pointerEvents="none",this.biteBadgeEl.innerHTML='<span class="mine-node-badge" style="background:#b3262e;color:#f4f1ea;border-color:#1e1e1e;">! 입질! [Z / 클릭]</span>',e.overlayEl.appendChild(this.biteBadgeEl)}ownGeo(e){return this.geometries.push(e),e}ownMat(e){return this.materials.push(e),e}ownTex(e){return e&&this.textures.push(e),e}add(e){return this.o.scene.add(e),this.sceneObjects.push(e),e}buildWaterfall(e){const t=this.ownTex($u()),i=this.ownMat(new ot({map:t??void 0,color:t?16777215:7323107,transparent:!0,opacity:.94,side:ct,depthWrite:!1})),a=this.add(new Xe(this.ownGeo(Qu(e)),i));a.renderOrder=1,this.solidMeshes.push(a);const r=e.maxX-e.minX,s=(e.minX+e.maxX)/2,o=this.ownTex(Zu()),f=this.ownTex(o?o.clone():null);o&&o.repeat.set(Math.max(1,Math.round(r+.8)),1),f&&(f.repeat.set(Math.max(1,Math.round(r+.4)),1),f.needsUpdate=!0);const c=h=>this.ownMat(new ot({map:h??void 0,color:h?16777215:16055295,transparent:!0,opacity:.9,alphaTest:.05,depthWrite:!1,side:ct})),g=c(o),m=c(f),d=this.ownGeo(new Ct(r+.8,.9));d.rotateX(-Math.PI/2);const E=this.add(new Xe(d,g));E.position.set(s,e.bottomY+.015,e.z+.62),E.renderOrder=2;const b=this.ownGeo(new Ct(r+.4,.5));b.translate(0,.25,0);const T=this.add(new Xe(b,m));T.position.set(s,e.bottomY-.04,e.z+.26),T.renderOrder=2,this.waterfalls.push({sheetTex:t,foamFlatTex:o,foamWallTex:f,foamFlat:E,foamWall:T,foamFlatMat:g,foamWallMat:m,phase:0})}setLifeLevel(e){this.lifeLevel=Math.max(1,Math.floor(e||1))}isActive(){return this.state!=="idle"}isBiting(){return this.state==="biting"}setWaterSurfaces(e){this.waterMeshes.splice(0,this.waterMeshes.length,...e)}pickWater(e,t){var r;const i=e.intersectObjects(this.waterMeshes,!1)[0];if(!i)return null;const a=((r=e.intersectObjects(this.solidMeshes,!1).find(s=>s.object.visible))==null?void 0:r.distance)??1/0;return i.distance<Math.min(t,a)-1e-4?{x:i.point.x,z:i.point.z}:null}handleZPress(e,t){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}if(this.state==="waiting"){this.cancel(!0);return}this.tryCast(e,t)}}handleLakeClick(e,t,i){if(!this.disposed){if(this.state==="biting"){this.reelIn();return}this.state!=="waiting"&&this.tryCast(e,t,i)}}cancel(e=!1){var t,i;this.state!=="idle"&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.hudDirty=!0,e||(i=(t=this.o).onNotice)==null||i.call(t,"낚시를 중단했어요."))}tryCast(e,t,i){var o,f,c,g;if(!ci(this.o.map,e,t)){(f=(o=this.o).onNotice)==null||f.call(o,"물가 가까이에서 낚싯대를 던져 주세요.");return}const a=ci(this.o.map,e,t,i);if(!a){(g=(c=this.o).onNotice)==null||g.call(c,"거기까지는 줄이 안 닿아요. 조금 더 가까운 물을 눌러 주세요.");return}if(this.o.mayFish&&!this.o.mayFish())return;this.bobberX=a.x,this.bobberZ=a.z,this.castWaterY=a.waterY;const r=performance.now();this.castAtMs=r;const s=this.o.cfg.minWaitSec+Math.random()*Math.max(0,this.o.cfg.maxWaitSec-this.o.cfg.minWaitSec);this.biteAtMs=r+s*1e3,this.biteExpireMs=this.biteAtMs+this.o.cfg.biteWindowSec*1e3,this.state="waiting",this.bobberMesh.visible=!0,this.lineMesh.visible=!0,this.triggerRing(this.bobberX,this.bobberZ),Ln.playMagic(),this.hudDirty=!0}reelIn(){var s,o,f,c,g,m;if(this.state!=="biting")return;if(this.o.mayFish&&!this.o.mayFish())return this.cancel(!0);const e=Ns(this.lifeLevel,this.o.cfg.enhanceStoneChance);this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",this.triggerRing(this.bobberX,this.bobberZ);const t=(o=(s=this.o).onLootCollected)==null?void 0:o.call(s,{kind:"life_material",materialId:e.materialId,name:e.name,color:e.color,amount:1});e.enhanceStone&&((c=(f=this.o).onLootCollected)==null||c.call(f,{kind:"enhance_stone",name:"강화석",color:"#7FD6C2",amount:1})),(m=(g=this.o).onExpGain)==null||m.call(g,e.lifeExp,e.name),Ln.playCoin();const i=t&&t.capped?" (가득 참)":"",a=e.enhanceStone?" + 강화석 1":"",r=`${e.name} 1마리${a}${i}`;this.recentCatch={id:`fish_${++this.catchSeq}`,text:r,color:e.color,atMs:performance.now()},this.spawnFloater(`+${e.name}`,this.bobberX,this.castWaterY+.75,this.bobberZ,e.color),this.hudDirty=!0}triggerRing(e,t){this.ringAge=0,this.ringMesh.position.set(e,this.castWaterY+.02,t),this.ringMesh.visible=!0}spawnFloater(e,t,i,a,r){const s=document.createElement("div");s.className="mine-floater",s.style.display="none",s.textContent=e,s.style.color=r,this.o.overlayEl.appendChild(s),this.floaters.push({el:s,x:t,y:i,z:a,age:0})}update(e,t,i,a){var f,c,g,m;if(this.disposed)return;const r=performance.now(),s=Math.hypot(t-this.checkedAt.x,i-this.checkedAt.z),o=t===this.seenAt.x&&i===this.seenAt.z;if(this.seenAt={x:t,z:i},s>.2||o&&s>0){this.checkedAt={x:t,z:i};const d=ci(this.o.map,t,i)!==null;d!==this.nearWater&&(this.nearWater=d,this.hudDirty=!0)}this.recentCatch&&r-this.recentCatch.atMs>eh&&(this.recentCatch=null,this.hudDirty=!0),this.state==="waiting"&&r>=this.biteAtMs?(this.state="biting",this.triggerRing(this.bobberX,this.bobberZ),Ln.playMagic(),this.hudDirty=!0):this.state==="biting"&&r>=this.biteExpireMs&&(this.state="idle",this.bobberMesh.visible=!1,this.lineMesh.visible=!1,this.biteBadgeEl.style.display="none",(c=(f=this.o).onNotice)==null||c.call(f,"입질을 놓쳤어요! 다시 낚싯대를 던져 보세요."),this.hudDirty=!0);for(const d of this.waterfalls){d.phase+=e,d.sheetTex&&(d.sheetTex.offset.y=(d.sheetTex.offset.y+e*th)%1),d.foamFlatTex&&(d.foamFlatTex.offset.x=(d.foamFlatTex.offset.x+e*.35)%1),d.foamWallTex&&(d.foamWallTex.offset.x=(d.foamWallTex.offset.x-e*.55+1)%1);const E=Math.sin(d.phase*7.5);d.foamWall.scale.set(1,.85+E*.18,1),d.foamFlat.scale.set(1,1,.9+Math.sin(d.phase*4.3)*.12),d.foamWallMat.opacity=.78+E*.14,d.foamFlatMat.opacity=.72+Math.sin(d.phase*5.1+1.3)*.12}if(this.state!=="idle"){const d=(r-this.castAtMs)/1e3,E=this.castWaterY,b=this.state==="biting"?E-.03+Math.sin(d*26)*.1:E+.08+Math.sin(d*3.5)*.03;this.bobberMesh.position.set(this.bobberX,b,this.bobberZ);const T=this.lineGeo.getAttribute("position");T.setXYZ(0,t,a+1.15,i),T.setXYZ(1,this.bobberX,b+.12,this.bobberZ),T.needsUpdate=!0}if(this.ringMesh.visible){this.ringAge+=e;const d=.65;if(this.ringAge>=d)this.ringMesh.visible=!1;else{const E=this.ringAge/d,b=.55+E*1.45;this.ringMesh.scale.set(b,b,1),this.ringMat.opacity=(1-E)*.85}}for(const d of this.floaters)d.age+=e;if(this.hudDirty||this.state==="biting"&&r-this.lastHudEmitMs>60){this.hudDirty=!1,this.lastHudEmitMs=r;const d=this.state==="biting"?Math.max(0,Math.min(100,(this.biteExpireMs-r)/Math.max(1,this.biteExpireMs-this.biteAtMs)*100)):0;(m=(g=this.o).onHudChange)==null||m.call(g,{state:this.state,nearWater:this.nearWater,biteRemainPct:d,recentCatch:this.recentCatch?{id:this.recentCatch.id,text:this.recentCatch.text,color:this.recentCatch.color}:null})}}projectOverlay(e,t,i){if(!this.disposed){if(this.state==="biting"){const a=e(this.bobberX,this.castWaterY+.72,this.bobberZ,t,i);a?(this.biteBadgeEl.style.display="block",this.biteBadgeEl.style.left=`${a.sx}px`,this.biteBadgeEl.style.top=`${a.sy}px`):this.biteBadgeEl.style.display="none"}else this.biteBadgeEl.style.display="none";for(let a=this.floaters.length-1;a>=0;a--){const r=this.floaters[a];if(r.age>=hr){r.el.remove(),this.floaters.splice(a,1);continue}const s=e(r.x,r.y+r.age*1.1,r.z,t,i);s?(r.el.style.display="block",r.el.style.left=`${s.sx}px`,r.el.style.top=`${s.sy}px`,r.el.style.opacity=`${Math.max(0,1-r.age/hr)}`):r.el.style.display="none"}}}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.sceneObjects)this.o.scene.remove(e);this.sceneObjects.length=0,this.waterMeshes.length=0,this.solidMeshes.length=0,this.waterfalls.length=0;for(const e of this.geometries)e.dispose();for(const e of this.materials)e.dispose();for(const e of this.textures)e.dispose();this.geometries.length=0,this.materials.length=0,this.textures.length=0,this.biteBadgeEl.remove();for(const e of this.floaters)e.el.remove();this.floaters=[]}}}class Vr extends Error{}const pr=6e3,ih=1500,Ni=1.5,Fi=1.2,Bn=.07,ah=Ni*2+Bn+.3,mr=Fi*2+Bn+.3,rh=1.25,oh=64/80,Rn=236,vi={empty:14206875,mine:15781748,other:10992088},on=n=>`${n.toLocaleString("ko-KR")}G`,Cn=n=>{const e=Math.max(0,Math.ceil(n/1e3));return e>=3600?`${Math.floor(e/3600)}시간 ${Math.floor(e%3600/60)}분`:`${Math.floor(e/60)}:${String(e%60).padStart(2,"0")}`};class sh{constructor(e){D(this,"o");D(this,"ownedGeos",[]);D(this,"ownedMats",[]);D(this,"textures",new Map);D(this,"materials",new Map);D(this,"frameMats");D(this,"groundGeo");D(this,"frameGeo");D(this,"cursor");D(this,"cursorMat");D(this,"plots",[]);D(this,"meshToTile",new Map);D(this,"interactive",[]);D(this,"panelEl");D(this,"state",null);D(this,"clockOffset",0);D(this,"selection",null);D(this,"selectedCrop","sun_wheat");D(this,"busy",!1);D(this,"fetching",!1);D(this,"refreshSeq",0);D(this,"mutationSeq",0);D(this,"rev",0);D(this,"plotJson",[]);D(this,"liveText","");D(this,"pollTimer",pr/1e3);D(this,"lastFetchAt",0);D(this,"failedOnce",!1);D(this,"panelKey","");D(this,"panelSize",{w:Rn,h:140});D(this,"liveEl",null);D(this,"time",0);D(this,"disposed",!1);this.o=e,this.groundGeo=new Ct(Ni,Fi),this.groundGeo.rotateX(-Math.PI/2),this.frameGeo=new Ct(ah,mr),this.frameGeo.rotateX(-Math.PI/2),this.ownedGeos.push(this.groundGeo,this.frameGeo);const t=(i,a={})=>{const r=new ot({color:i,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,...a});return this.ownedMats.push(r),r};this.frameMats={empty:t(vi.empty),mine:t(vi.mine),other:t(vi.other)},this.cursorMat=t(16773800,{transparent:!0,opacity:.55,depthWrite:!1,polygonOffsetFactor:-3}),this.cursor=new Xe(this.groundGeo,this.cursorMat),this.cursor.visible=!1,this.cursor.scale.set(1.04,1,1.06),e.scene.add(this.cursor);for(const i of Ra)this.plots.push(this.buildPlot(i.plotIndex,i.x,i.z));this.panelEl=document.createElement("div"),this.panelEl.className="ui-panel",this.panelEl.setAttribute("role","dialog"),this.panelEl.setAttribute("aria-label","농장 장부"),this.panelEl.style.cssText=`position:absolute;left:0;top:0;width:${Rn}px;box-sizing:border-box;padding:10px 12px;pointer-events:auto;visibility:hidden;z-index:20;max-height:calc(100% - 24px);overflow-y:auto;overscroll-behavior:contain;font-family:Pretendard,sans-serif;color:var(--ui-text,#1E1E1E);display:flex;flex-direction:column;gap:8px;`,e.overlayEl.appendChild(this.panelEl),this.refresh()}buildPlot(e,t,i){const a=new Xe(this.frameGeo,this.frameMats.empty);a.position.set(t,.015,i),this.o.scene.add(a);const r=[];for(let c=0;c<Bi;c++){const g=c%2,m=c>>1,d=t+(g-.5)*(Ni+Bn),E=i+(m-.5)*(Fi+Bn),b="soil_untilled",T=new Xe(this.groundGeo,this.material(b));T.position.set(d,.03,E),this.o.scene.add(T);const h=new Xe(this.o.unitPlane,this.material("crop_growing"));h.position.set(d,0,E+.2),h.visible=!1,this.o.scene.add(h);const l={plotIndex:e,tileIndex:c,x:d,z:E,ground:T,crop:h,groundKey:b,cropKey:"",cropScale:1,phase:(e*7+c*3)%6.28,status:"untilled"};r.push(l),this.meshToTile.set(T,l),this.meshToTile.set(h,l),this.interactive.push(T,h)}const s=document.createElement("div");s.style.cssText="position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:2px;";const o=document.createElement("span");o.style.cssText="padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;border:1px solid var(--ui-line-strong,#1E1E1E);";const f=document.createElement("span");return f.style.cssText="display:none;padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);",f.textContent="💧 물 필요",s.append(o,f),this.o.overlayEl.appendChild(s),{plotIndex:e,cx:t,cz:i,frame:a,tiles:r,badgeEl:s,ownerEl:o,waterEl:f,badgeKey:""}}material(e){const t=this.materials.get(e);if(t)return t;let i=this.textures.get(e);if(!i){const s=xs(e);s&&(this.textures.set(e,s),i=s)}const a=e.startsWith("crop_"),r=new ot({map:i??null,color:i?16777215:9071168,alphaTest:a?.35:0,side:a?ct:Qt,polygonOffset:!a,polygonOffsetFactor:-2,polygonOffsetUnits:-2});return this.materials.set(e,r),this.ownedMats.push(r),r}async refresh(){var i,a;if(this.fetching||this.disposed)return;this.fetching=!0,this.lastFetchAt=performance.now();const e=++this.refreshSeq,t=this.mutationSeq;try{const r=await this.o.backend.fetchState();if(this.disposed)return;if(e!==this.refreshSeq||t!==this.mutationSeq){this.pollTimer=Math.min(this.pollTimer,.5);return}this.failedOnce=!1,this.state=r,this.clockOffset=r.serverNow-Date.now(),this.applyState()}catch(r){!this.failedOnce&&!this.disposed&&((a=(i=this.o).onNotice)==null||a.call(i,r instanceof Error?r.message:"농장 정보를 불러오지 못했어요.")),this.failedOnce=!0}finally{this.fetching=!1}}now(){return Date.now()+this.clockOffset}applyState(){if(this.state){for(const e of this.state.plots)this.applyPlot(e);this.renderPanel()}}plotState(e){var t;return(t=this.state)==null?void 0:t.plots[e]}applyPlot(e){const t=this.plots[e.plotIndex];if(!t||!this.state)return;this.state.plots[e.plotIndex]=e;const i=JSON.stringify(e);i!==this.plotJson[e.plotIndex]&&(this.plotJson[e.plotIndex]=i,this.rev++),t.frame.material=e.isMine?this.frameMats.mine:e.ownerNickname?this.frameMats.other:this.frameMats.empty;let a=!1;for(const f of e.tiles){const c=t.tiles[f.tileIndex];if(!c)continue;c.status=f.status;const g=f.status==="untilled"?"soil_untilled":"soil_tilled";if(g!==c.groundKey&&(c.groundKey=g,c.ground.material=this.material(g)),(f.status==="growing"||f.status==="needs_water"||f.status==="withered"||f.status==="ready")&&dn(f.cropId)){const E=`${f.status==="withered"?"crop_withered":f.status==="ready"?"crop_ready":f.status==="needs_water"?"crop_needs_water":"crop_growing"}:${f.cropId}`;E!==c.cropKey&&(c.cropKey=E,c.crop.material=this.material(E));const b=f.totalStages>1?f.stage/(f.totalStages-1):1;c.cropScale=f.status==="ready"||f.status==="withered"?1:.55+.4*b,c.crop.visible=!0}else c.cropKey="",c.crop.visible=!1;f.status==="needs_water"&&(a=!0)}const r=this.state.nextPlotPrice,s=e.isMine?"내 밭":e.ownerNickname??`빈 땅 · ${r===null?"구매 한도":on(r)}`,o=`${s}|${e.isMine}|${e.ownerNickname===null}|${a}`;if(o!==t.badgeKey){t.badgeKey=o,t.ownerEl.textContent=s;const f=e.isMine;t.ownerEl.style.background=f?"var(--ui-text,#1E1E1E)":"var(--ui-panel-solid,#F4F1EA)",t.ownerEl.style.color=f?"var(--ui-panel-solid,#F4F1EA)":"var(--ui-text,#1E1E1E)",t.waterEl.style.display=a?"block":"none"}}getInteractiveMeshes(){return this.interactive}pick(e){const t=e.intersectObjects(this.interactive,!1);for(const i of t){if(!i.object.visible)continue;const a=this.meshToTile.get(i.object);if(a)return{plotIndex:a.plotIndex,tileIndex:a.tileIndex,distance:i.distance}}return null}select(e,t){var r;const i=(r=this.plots[e])==null?void 0:r.tiles[t];this.selection={plotIndex:e,tileIndex:t},i&&(this.cursor.position.set(i.x,.05,i.z),this.cursor.visible=!0),this.renderPanel(!0);const a=Ra[e];return{x:(i==null?void 0:i.x)??0,z:((a==null?void 0:a.z)??0)+(i&&a&&i.z<a.z?-2:2)}}closePanel(){this.selection&&(this.selection=null,this.cursor.visible=!1,this.panelKey="",this.panelEl.style.visibility="hidden")}async run(e,t,i){var a,r,s,o,f,c,g;if(!(this.busy||this.disposed||((r=(a=this.o).mayAct)==null?void 0:r.call(a))===!1)){this.busy=!0,this.mutationSeq++,this.renderPanel();try{const m=e==="buy"&&((s=this.state)==null?void 0:s.nextPlotPrice)!=null?{...t,expectedPrice:this.state.nextPlotPrice}:t,d=await this.o.backend.act(e,m);if(this.disposed)return;if(this.mutationSeq++,this.state&&d.myPlotCount!==void 0){this.state.myPlotCount=d.myPlotCount,this.state.nextPlotPrice=d.nextPlotPrice??null,this.rev++;for(const E of this.state.plots)this.applyPlot(E)}this.applyPlot(d.plot),(f=(o=this.o).onNotice)==null||f.call(o,i(d))}catch(m){if(this.disposed)return;this.mutationSeq++,(g=(c=this.o).onNotice)==null||g.call(c,m instanceof Vr||m instanceof Error?m.message:"농장 일을 처리하지 못했어요."),this.refresh()}finally{this.busy=!1,this.disposed||this.renderPanel()}}}btn(e,t,i,a=!1){const r=document.createElement("button");return r.type="button",r.className=t==="cta"?"ui-btn-point":"ui-btn-sub",r.textContent=e,r.disabled=a||this.busy,r.style.cssText="min-height:44px;min-width:44px;width:100%;font-size:14px;",r.addEventListener("click",i),r}line(e,t=!1){const i=document.createElement("div");return i.textContent=e,i.style.cssText=`font-size:${t?15:13}px;font-weight:${t?800:500};line-height:1.35;`,i}renderPanel(e=!1){const t=this.selection,i=t?this.plotState(t.plotIndex):void 0;if(!t||!i||!this.state){this.panelEl.style.visibility="hidden";return}const a=i.tiles[t.tileIndex],r=this.o.host.getProfile().gold??0,s=`${this.rev}|${t.plotIndex}.${t.tileIndex}|${r}|${this.busy}|${this.selectedCrop}`;if(!e&&s===this.panelKey)return;this.panelKey=s,this.liveEl=null,this.liveText="";const o=[],f=i.isMine?`내 농장 ${t.plotIndex+1}번 · ${t.tileIndex+1}칸`:i.ownerNickname?`${i.ownerNickname} 님의 농장`:`빈 땅 ${t.plotIndex+1}번`;o.push(this.line(f,!0));const c=d=>{const E=this.line(d());this.liveEl={el:E,text:d},o.push(E)},g=d=>d===null?0:d-this.now();if(!i.isMine&&!i.ownerNickname){const d=this.state.nextPlotPrice;o.push(this.line(`내 부지 ${this.state.myPlotCount}/${sn}`)),d===null?o.push(this.line("부지를 모두 가졌어요.")):(o.push(this.line(`다음 부지 가격 ${on(d)} · 보유 ${on(r)}`)),o.push(this.btn(`땅 구매 (${on(d)})`,"cta",()=>void this.run("buy",{plotIndex:t.plotIndex},()=>`${t.plotIndex+1}번 부지를 샀어요.`),r<d)))}else if(i.isMine&&a){const d=dn(a.cropId)?$t[a.cropId]:null,E=Ca[a.grade]??Ca[0],b=`밭 등급 ${E.name}`;switch(a.status){case"untilled":case"withered":{a.status==="withered"&&o.push(this.line("작물이 시들었어요. 다시 갈아 주세요.")),o.push(this.line(E.pityCap>0?`${b} · 실패 ${a.failCount??0}/${E.pityCap}`:`${b} · 최고 등급`)),o.push(this.btn("개간하기","cta",()=>void this.run("till",{plotIndex:t.plotIndex,tileIndex:t.tileIndex},()=>"밭을 갈았어요.")));break}case"tilled":{o.push(this.line(b));const T=document.createElement("div");T.style.cssText="display:flex;flex-direction:column;gap:4px;";for(const l of Fs){const R=$t[l],M=this.btn(`${R.name} ${on(R.seedPrice)}`,"sub",()=>{this.selectedCrop=l,this.renderPanel(!0)});M.setAttribute("aria-pressed",String(l===this.selectedCrop)),M.style.minHeight="44px",l===this.selectedCrop&&(M.style.borderColor="var(--ui-text,#1E1E1E)"),l===this.selectedCrop&&(M.style.fontWeight="800"),T.appendChild(M)}o.push(T);const h=$t[this.selectedCrop];o.push(this.btn("심기","cta",()=>void this.run("plant",{plotIndex:t.plotIndex,tileIndex:t.tileIndex,cropId:h.id},()=>`${h.name}을(를) 심었어요.`),r<h.seedPrice));break}case"growing":o.push(this.line(`${(d==null?void 0:d.name)??"작물"} · 성장 ${a.stage+1}/${a.totalStages}`)),c(()=>a.stage+1>=a.totalStages?`수확까지 ${Cn(g(a.readyAtMs))}`:`다음 단계까지 ${Cn(g(a.nextEventAtMs))}`);break;case"needs_water":o.push(this.line(`${(d==null?void 0:d.name)??"작물"} · 물이 필요해요`)),c(()=>`시들기까지 ${Cn(g(a.witherAtMs))}`),o.push(this.btn("물주기","cta",()=>void this.run("water",{plotIndex:t.plotIndex,tileIndex:t.tileIndex},()=>"물을 줬어요.")));break;case"ready":{const T=a.cropId?Ir(a.cropId,a.grade):0;o.push(this.line(`${(d==null?void 0:d.name)??"작물"} 수확 가능 · ${b}`)),o.push(this.line(`예상 수확 ×${T} · 농사 EXP +${(d==null?void 0:d.lifeExp)??0}`)),o.push(this.btn("수확하기","cta",()=>void this.run("harvest",{plotIndex:t.plotIndex,tileIndex:t.tileIndex},()=>`${(d==null?void 0:d.name)??"작물"} ×${T}을(를) 거뒀어요.`)));break}}}else if(a){const d=dn(a.cropId)?$t[a.cropId]:null;if(a.status==="needs_water")o.push(this.line(`${(d==null?void 0:d.name)??"작물"}이(가) 목말라요.`)),c(()=>`시들기까지 ${Cn(g(a.witherAtMs))}`),o.push(this.btn(`물주기 도와주기 (+${Ii} 농사 EXP)`,"cta",()=>void this.run("water",{plotIndex:t.plotIndex,tileIndex:t.tileIndex},E=>E.helperExp?`물을 줬어요. 농사 EXP +${E.helperExp}`:"물을 줬어요. (잠시 후에 다시 도우면 EXP를 받아요)")));else{const E=a.status==="growing"?`${(d==null?void 0:d.name)??"작물"}이(가) 자라는 중이에요.`:a.status==="ready"?`${(d==null?void 0:d.name)??"작물"}이(가) 다 익었어요.`:a.status==="withered"?"작물이 시들었어요.":"비어 있는 밭이에요.";o.push(this.line(E)),o.push(this.line("수확은 밭 주인만 할 수 있어요."))}}const m=this.btn("닫기","sub",()=>this.closePanel());m.style.minHeight="44px",o.push(m),this.panelEl.replaceChildren(...o),this.panelSize={w:Rn,h:0}}update(e){if(this.disposed)return;this.time+=e,this.pollTimer-=e;const t=performance.now()-this.lastFetchAt;let i=this.pollTimer<=0;if(!i&&this.state&&t>ih){const a=this.now();i=this.state.plots.some(r=>r.tiles.some(s=>s.nextEventAtMs!==null&&s.nextEventAtMs<=a))}i&&!this.busy&&!this.fetching&&!document.hidden?(this.pollTimer=pr/1e3,this.refresh()):this.pollTimer<=0&&(this.pollTimer=1);for(const a of this.plots)for(const r of a.tiles){if(!r.crop.visible)continue;const s=r.status==="needs_water"?Math.sin(this.time*6+r.phase)*.03:0,o=r.status==="ready"?1+Math.sin(this.time*3+r.phase)*.035:1,f=rh*r.cropScale*o;r.crop.scale.set(f*oh*(1+s),f,1)}if(this.cursor.visible&&(this.cursorMat.opacity=.4+Math.sin(this.time*5)*.15),this.liveEl){const a=this.liveEl.text();a!==this.liveText&&(this.liveText=a,this.liveEl.el.textContent=a)}this.selection&&this.renderPanel()}projectOverlay(e,t,i){var m;if(this.disposed)return;for(const d of this.plots){const E=e(d.cx,.15,d.cz-mr/2-.05,t,i);if(!E||!this.state){d.badgeEl.style.visibility="hidden";continue}d.badgeEl.style.visibility="visible",d.badgeEl.style.transform=`translate(${E.sx.toFixed(1)}px,${E.sy.toFixed(1)}px) translate(-50%,-100%)`}const a=this.selection,r=a?(m=this.plots[a.plotIndex])==null?void 0:m.tiles[a.tileIndex]:null;if(!a||!r||!this.panelKey)return;const s=e(r.x,1.6,r.z,t,i);if(!s){this.panelEl.style.visibility="hidden";return}const o=this.panelEl.offsetWidth||Rn,f=this.panelEl.offsetHeight||this.panelSize.h||140,c=Math.max(8,Math.min(t-o-8,s.sx-o/2)),g=Math.max(8,Math.min(i-f-8,s.sy-f-10));this.panelEl.style.visibility="visible",this.panelEl.style.transform=`translate(${c.toFixed(0)}px,${g.toFixed(0)}px)`}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.plots){this.o.scene.remove(e.frame);for(const t of e.tiles)this.o.scene.remove(t.ground),this.o.scene.remove(t.crop);e.badgeEl.remove()}this.o.scene.remove(this.cursor),this.panelEl.remove();for(const e of this.ownedGeos)e.dispose();for(const e of this.ownedMats)e.dispose();for(const e of this.textures.values())e.dispose();this.textures.clear(),this.materials.clear(),this.meshToTile.clear(),this.interactive.length=0,this.plots.length=0}}}const kr="moratorium_farm_demo_v1",lh="이웃 농부 보리",ch=1,cn=()=>({tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0,grade:0,failCount:0}),zr=()=>({owner:null,lastActionAt:0,tiles:Array.from({length:Bi},cn)});function fh(n){const e=Array.from({length:Ur},zr);return e[ch]={owner:"npc",lastActionAt:n,tiles:[{...cn(),tilled:!0,cropId:"sun_wheat",plantedAt:n-36e5,grade:1},{...cn(),tilled:!0,cropId:"amber_carrot",plantedAt:n-36e5},{...cn(),tilled:!0},cn()]},e}function dh(n){try{const e=JSON.parse(localStorage.getItem(kr)??"null");if(Array.isArray(e)&&e.length===Ur&&e.every(t=>Array.isArray(t==null?void 0:t.tiles)&&t.tiles.length===Bi))return e}catch{}return fh(n)}function uh(n){let e=dh(Date.now());const t=()=>{try{localStorage.setItem(kr,JSON.stringify(e))}catch{}},i=()=>e.filter(o=>o.owner==="me").length,a=(o,f)=>{const c=e[o],g=c.owner==="me";return{plotIndex:o,ownerNickname:c.owner==="npc"?lh:c.owner==="me"?n.getProfile().nickname:null,isMine:g,tiles:c.tiles.map((m,d)=>({tileIndex:d,grade:m.grade,cropId:m.cropId,...wa(m,f),...g?{failCount:m.failCount}:{}}))}},r=o=>{const f=i();return{serverNow:o,myPlotCount:f,nextPlotPrice:f<sn?ni[f]:null,plots:e.map((c,g)=>a(g,o))}},s=o=>new Vr(o);return{async fetchState(){return r(Date.now())},async act(o,f){var h;const c=Date.now(),g=e[f.plotIndex];if(!g)throw s("그런 농장 부지는 없습니다.");const m=n.getProfile().gold??0,d=f.tileIndex===void 0?void 0:g.tiles[f.tileIndex],E=d?wa(d,c).status:null;let b;if(o==="buy"){if(g.owner)throw s("이미 다른 분이 산 부지입니다.");const l=i();if(l>=sn)throw s(`농장 부지는 최대 ${sn}곳까지 살 수 있어요.`);const R=ni[l];if(f.expectedPrice!==void 0&&f.expectedPrice!==R)throw s("부지 가격이 바뀌었어요. 다시 확인해 주세요.");if(m<R)throw s("골드가 부족합니다.");e[f.plotIndex]={...zr(),owner:"me",lastActionAt:c},n.patchProfile(M=>({...M,gold:(M.gold??0)-R}))}else{if(!d)throw s("그런 밭은 없습니다.");const l=g.owner==="me";if(o==="water"){if(!g.owner)throw s("주인이 없는 부지예요.");if(E!=="needs_water")throw s("지금은 물이 필요하지 않아요.");d.lastWateredAt=c,d.waterCount+=1,l?g.lastActionAt=c:(b=Ii,n.patchProfile(R=>{const M=ti(R);return{...M,lifeLicenses:ya(On(M),"farming",Ii).licenses}}))}else{if(!l)throw s("내 농장 부지가 아닙니다.");if(g.lastActionAt=c,o==="till"){if(E!=="untilled"&&E!=="withered")throw s("이미 갈아 둔 밭이에요.");const R=Os(d.grade,d.failCount);Object.assign(d,{tilled:!0,grade:R.grade,failCount:R.failCount,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0})}else if(o==="plant"){if(!dn(f.cropId))throw s("심을 수 없는 작물입니다.");const R=$t[f.cropId];if(E!=="tilled")throw s("먼저 밭을 갈아야 해요.");if(m<R.seedPrice)throw s("골드가 부족합니다.");Object.assign(d,{cropId:R.id,plantedAt:c,lastWateredAt:null,waterCount:0}),n.patchProfile(M=>({...M,gold:(M.gold??0)-R.seedPrice}))}else{if(E!=="ready"||!dn(d.cropId))throw s("아직 수확할 수 없어요.");const R=$t[d.cropId],M=Ir(R.id,d.grade);if((((h=ti(n.getProfile()).lifeMaterials)==null?void 0:h[R.materialId])??0)+M>Pa)throw s(`재료 보유 상한(${Pa.toLocaleString("en-US")})을 초과해 수확할 수 없습니다.`);Object.assign(d,{tilled:!1,cropId:null,plantedAt:null,lastWateredAt:null,waterCount:0}),n.patchProfile(B=>{var H;const L=ti(B),U=((H=L.lifeMaterials)==null?void 0:H[R.materialId])??0;return{...L,lifeLicenses:ya(On(L),"farming",R.lifeExp).licenses,lifeMaterials:{...L.lifeMaterials,[R.materialId]:U+M}}})}}}t();const T=i();return{plot:a(f.plotIndex,c),helperExp:b,...o==="buy"?{myPlotCount:T,nextPlotPrice:T<sn?ni[T]:null}:{}}}}}const hh=new Set(["reed","fern","flowers","sun","apple"]),ph={wave:{frames:["hello1","hello2","hello3","hello2"],fps:8},heart:{frames:["heart"],fps:1},sit:{frames:["sit"],fps:1}},Ei=["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"],mh=4.2,_h=n=>n==="sit"?1/0:mh,gh=new Er(new De(0,1,0),0),vh=2.65,Eh=512/768,Sh=2.25,Mh=64/96,xh=16,Th=150,Si=90,Ah=96;class yh{constructor(e,t,i="solaris_plaza"){D(this,"host");D(this,"opts");D(this,"map");D(this,"placeSeq");D(this,"renderer");D(this,"scene");D(this,"camera");D(this,"unitPlane");D(this,"shadowGeo");D(this,"shadowMat");D(this,"ownedGeometries",[]);D(this,"ownedMaterials",[]);D(this,"ownedTextures",[]);D(this,"alphaMasks",new Map);D(this,"customTextures",null);D(this,"raycaster",new Ts);D(this,"pointerNdc",new dt);D(this,"projVec",new De);D(this,"props",[]);D(this,"interactiveMeshes",[]);D(this,"walkableMeshes",[]);D(this,"terrainSolidMeshes",[]);D(this,"hitTargets",new Map);D(this,"actors",new Map);D(this,"actorSnapshots",new Map);D(this,"renderFailedIds",new Set);D(this,"blockedIds",new Set);D(this,"selfActor");D(this,"mineCtrl",null);D(this,"mineAlphaTextures",[]);D(this,"fishingCtrl",null);D(this,"farmCtrl",null);D(this,"latestProfile");D(this,"selfLifeLevel",1);D(this,"portalGlowMesh",null);D(this,"portalPulse",0);D(this,"sunMesh",null);D(this,"handGroup",null);D(this,"sunsetActive",!1);D(this,"sunsetElapsed",0);D(this,"manualLighting","day");D(this,"activeTint",new Ke(16777215));D(this,"skyColor",new Ke(7648238));D(this,"fog");D(this,"overlayEl",null);D(this,"keys",new Set);D(this,"clickTarget",null);D(this,"route",[]);D(this,"walkGoal",{x:0,z:0});D(this,"replans",0);D(this,"heldThrough",new Set);D(this,"floors",null);D(this,"fadeEl",null);D(this,"fieldTime",0);D(this,"inputPaused",!1);D(this,"camTargetX",0);D(this,"camTargetY",0);D(this,"camTargetZ",0);D(this,"camDist");D(this,"camTargetDist");D(this,"camPitchDeg");D(this,"camLookY");D(this,"syncTimer",0);D(this,"lastSyncedWire",{x:0,z:0});D(this,"pendingMoves",[]);D(this,"pendingCorrection",null);D(this,"lastTimeMs",0);D(this,"rafId",0);D(this,"destroyed",!1);D(this,"disposed",!1);D(this,"contextLost",!1);D(this,"contextLostTimer",0);D(this,"consecutiveFrameErrors",0);D(this,"lastResize",{w:0,h:0,dpr:0});D(this,"pointerDownPos",null);D(this,"activePointers",new Map);D(this,"primaryPointerId",null);D(this,"pinchActive",!1);D(this,"pinchIds",null);D(this,"pinchStartSpan",0);D(this,"pinchStartCamDist",0);D(this,"suppressNextTap",!1);D(this,"onKeyDownBound");D(this,"onKeyUpBound");D(this,"onBlurBound");D(this,"onVisibilityBound");D(this,"onPointerDownBound");D(this,"onPointerUpBound");D(this,"onPointerMoveBound");D(this,"onPointerCancelBound");D(this,"onGestureStartBound");D(this,"onWheelBound");D(this,"onContextLostBound");D(this,"onContextRestoredBound");D(this,"loop",e=>{var i,a;if(this.destroyed||(this.rafId=window.requestAnimationFrame(this.loop),this.contextLost))return;const t=Math.min(.05,Math.max(.001,(e-this.lastTimeMs)/1e3));this.lastTimeMs=e;try{this.update(t),this.renderer.render(this.scene,this.camera),this.projectOverlay(),this.consecutiveFrameErrors=0}catch(r){this.consecutiveFrameErrors++,console.error("[field25d] frame error",r),this.consecutiveFrameErrors>=3&&(this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),(a=(i=this.opts).onContextLost)==null||a.call(i))}});this.host=e,this.opts=t,this.latestProfile=t.profile,this.map=Bs[i],this.placeSeq=t.placeSeq??0;const a=La(this.map.camera,this.map.camera.defaultDist);this.camDist=a.dist,this.camTargetDist=a.dist,this.camPitchDeg=a.pitchDeg,this.camLookY=a.lookY,this.blockedIds=new Set(t.profile.blockedIds??[]),this.skyColor.setHex(this.map.lighting.day.sky),this.selfLifeLevel=On(t.profile)[this.lifeSkill].level,this.onKeyDownBound=this.handleKeyDown.bind(this),this.onKeyUpBound=this.handleKeyUp.bind(this),this.onBlurBound=()=>this.clearHeldInput(),this.onVisibilityBound=()=>{document.hidden?(this.clearHeldInput(),window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0):this.contextLost&&this.scheduleContextLostFallback()},this.onPointerDownBound=this.handlePointerDown.bind(this),this.onPointerUpBound=this.handlePointerUp.bind(this),this.onPointerMoveBound=this.handlePointerMove.bind(this),this.onPointerCancelBound=this.handlePointerCancel.bind(this),this.onGestureStartBound=r=>r.preventDefault(),this.onWheelBound=this.handleWheel.bind(this),this.onContextLostBound=r=>{r.preventDefault(),this.contextLost=!0,this.scheduleContextLostFallback()},this.onContextRestoredBound=()=>{this.contextLost=!1,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,this.lastTimeMs=performance.now()}}get lifeSkill(){return this.map.mining?this.map.mining.activity??"mining":this.map.fishing?"fishing":"farming"}getEffectiveDpr(){var t;const e=typeof window<"u"&&(((t=window.matchMedia)==null?void 0:t.call(window,"(pointer: coarse)").matches)||window.innerWidth<=820);return Math.min(window.devicePixelRatio||1,e?1.5:2)}scheduleContextLostFallback(){window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0,!(this.destroyed||!this.contextLost||document.hidden)&&(this.contextLostTimer=window.setTimeout(()=>{var e,t;!this.destroyed&&this.contextLost&&!document.hidden&&((t=(e=this.opts).onContextLost)==null||t.call(e))},1e4))}async init(){var f;const e=Math.max(1,this.host.clientWidth||1280),t=Math.max(1,this.host.clientHeight||720),i=this.getEffectiveDpr(),a=new Fu({antialias:!0,alpha:!1,powerPreference:"high-performance"});a.setPixelRatio(i),a.setSize(e,t,!1),this.lastResize={w:e,h:t,dpr:i},a.outputColorSpace=Lt,a.localClippingEnabled=!0,a.domElement.style.cssText="display:block;width:100%;height:100%;touch-action:none;",a.domElement.style.cursor=rn.default,this.renderer=a;const{lighting:r}=this.map;if(this.scene=new As,this.scene.background=this.skyColor.clone(),this.fog=new bs(r.day.fog,r.fogNear,r.fogFar),this.scene.fog=this.fog,this.camera=new fn(this.map.camera.fov,e/t,.2,220),this.unitPlane=new Ct(1,1),this.unitPlane.translate(0,.5,0),this.ownedGeometries.push(this.unitPlane),this.shadowGeo=new ei(1,20),this.shadowGeo.rotateX(-Math.PI/2),this.ownedGeometries.push(this.shadowGeo),this.shadowMat=new ot({color:2503250,transparent:!0,opacity:.24,depthWrite:!1}),this.ownedMaterials.push(this.shadowMat),this.destroyed){this.disposeResources();return}this.host.innerHTML="",this.host.appendChild(a.domElement);const s=document.createElement("div");if(s.setAttribute("data-plaza-text-overlay","true"),s.style.cssText="position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:10;user-select:none;",this.host.appendChild(s),this.overlayEl=s,this.map.layout){const c=document.createElement("div");c.className="field-vignette",this.fadeEl=document.createElement("div"),this.fadeEl.className="field-warp-fade",s.append(c,this.fadeEl);const g=window.matchMedia("(pointer: coarse)").matches;this.floors=new Rs(this.scene,this.map.layout,this.map.id,s,g,(m,d)=>Tt(this.map,m,d),(m,d)=>{var E,b;this.inputPaused||((E=this.mineCtrl)==null||E.cancelMining(),(b=this.fishingCtrl)==null||b.cancel(),this.walkTo(m,d))})}if(this.buildSkyAndHand(),await Promise.all([this.buildFloorAndBackdrop(),this.buildProps(),this.loadCustomSprites()]),this.destroyed){this.disposeResources();return}if(this.buildSelfActor(this.opts.profile),this.pendingCorrection){const c=this.pendingCorrection;this.pendingCorrection=null,this.applyServerPosition(c)}if(this.syncFloor(),this.camTargetX=this.selfActor.x,this.camTargetY=Tt(this.map,this.selfActor.x,this.selfActor.z),this.camTargetZ=this.selfActor.z,this.updateCamera(1),this.map.mining&&this.overlayEl){this.mineCtrl=new Cs({scene:this.scene,unitPlane:this.unitPlane,shadowGeo:this.shadowGeo,shadowMat:this.shadowMat,overlayEl:this.overlayEl,map:this.map,cfg:this.map.mining,initialLifeLevel:this.selfLifeLevel,onNodeSprite:c=>this.maskNodeSprite(c),onHudChange:c=>{var g,m;return(m=(g=this.opts).onMiningHudChange)==null?void 0:m.call(g,c)},onLootCollected:c=>{var g,m;return(m=(g=this.opts).onMiningLoot)==null?void 0:m.call(g,c)},onExpGain:c=>{var g,m;return(m=(g=this.opts).onLifeExp)==null?void 0:m.call(g,this.lifeSkill,c)},onNotice:c=>{var g,m;return(m=(g=this.opts).onFieldNotice)==null?void 0:m.call(g,c)}});for(const c of this.mineCtrl.getVeinTextures())this.maskNodeSprite(c)}if(this.map.fishing&&this.overlayEl&&(this.fishingCtrl=new nh({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,map:this.map,cfg:this.map.fishing,initialLifeLevel:this.selfLifeLevel,mayFish:()=>this.opts.mayGather(),onHudChange:c=>{var g,m;return(m=(g=this.opts).onFishingHudChange)==null?void 0:m.call(g,c)},onLootCollected:c=>{var g,m;return(m=(g=this.opts).onMiningLoot)==null?void 0:m.call(g,c)},onExpGain:c=>{var g,m;return(m=(g=this.opts).onLifeExp)==null?void 0:m.call(g,this.lifeSkill,c)},onNotice:c=>{var g,m;return(m=(g=this.opts).onFieldNotice)==null?void 0:m.call(g,c)}}),(f=this.floors)!=null&&f.current&&this.fishingCtrl.setWaterSurfaces(this.floors.current.water)),this.map.id==="solaris_farm"&&this.overlayEl){const c=this.opts.farm??{getProfile:()=>this.latestProfile,patchProfile:()=>{}};this.farmCtrl=new sh({scene:this.scene,unitPlane:this.unitPlane,overlayEl:this.overlayEl,backend:c.remote??uh({getProfile:()=>this.latestProfile,patchProfile:g=>c.patchProfile(g)}),host:{getProfile:()=>this.latestProfile},mayAct:c.mayAct,onNotice:g=>{var m,d;return(d=(m=this.opts).onFieldNotice)==null?void 0:d.call(m,g)}})}for(const c of this.map.npcs){const g=Gs.find(m=>m.id===c.id);g&&this.upsertActor({...g,x:c.x,y:c.z,facing:c.facing})}window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("keyup",this.onKeyUpBound),window.addEventListener("blur",this.onBlurBound),document.addEventListener("visibilitychange",this.onVisibilityBound);const o=a.domElement;o.addEventListener("pointerdown",this.onPointerDownBound),window.addEventListener("pointermove",this.onPointerMoveBound),window.addEventListener("pointerup",this.onPointerUpBound),window.addEventListener("pointercancel",this.onPointerCancelBound),o.addEventListener("lostpointercapture",this.onPointerCancelBound),o.addEventListener("gesturestart",this.onGestureStartBound,{passive:!1}),o.addEventListener("gesturechange",this.onGestureStartBound,{passive:!1}),o.addEventListener("wheel",this.onWheelBound,{passive:!1}),o.addEventListener("webglcontextlost",this.onContextLostBound),o.addEventListener("webglcontextrestored",this.onContextRestoredBound),this.lastTimeMs=performance.now(),this.rafId=window.requestAnimationFrame(this.loop)}async loadTexture(e,t=!1){if(e.startsWith("procedural:")){const i=ws(e.slice(11));if(!i)return console.warn(`[field25d] unknown procedural texture: ${e}`),null;i.colorSpace=Lt,i.magFilter=t?bt:Et,i.minFilter=t?bt:Et,this.ownedTextures.push(i);const a=this.buildAlphaMask(i);return a&&this.alphaMasks.set(i,a),i}return new Promise(i=>{let a=!1;window.setTimeout(()=>{a=!0,i(null)},Hs),new ys().load(Vs(e),s=>{if(this.destroyed||a){s.dispose(),i(null);return}s.colorSpace=Lt,s.magFilter=t?bt:Et,s.minFilter=t?Kt:bt,this.ownedTextures.push(s);const o=this.buildAlphaMask(s);o&&this.alphaMasks.set(s,o),i(s)},void 0,()=>{console.warn(`[field25d] failed to load texture: ${e}`),i(null)})})}buildAlphaMask(e){try{const t=e.image,i=(t==null?void 0:t.naturalWidth)||(t==null?void 0:t.width)||0,a=(t==null?void 0:t.naturalHeight)||(t==null?void 0:t.height)||0;if(!(i>0&&a>0))return null;const r=Math.min(1,Ah/Math.max(i,a)),s=Math.max(1,Math.round(i*r)),o=Math.max(1,Math.round(a*r)),f=document.createElement("canvas");f.width=s,f.height=o;const c=f.getContext("2d",{willReadFrequently:!0});if(!c)return null;c.drawImage(t,0,0,s,o);const g=c.getImageData(0,0,s,o).data,m=new Uint8Array(s*o);for(let d=0;d<m.length;d++)m[d]=g[d*4+3];return{w:s,h:o,alpha:m}}catch{return null}}async loadCustomSprites(){const e=Object.keys(Ys),t=await Promise.all(e.map(i=>this.loadTexture(ks(i),!0)));this.destroyed||t.every(i=>i!==null)&&(this.customTextures=Object.fromEntries(e.map((i,a)=>[i,t[a]])))}buildSkyAndHand(){if(!this.map.lighting.hasSunsetHand)return;const e=this.map.lighting.sunPos??{x:1.5,y:22,z:-46},t=new ei(4.2,32),i=new ot({color:16774084,fog:!1,depthWrite:!1});this.ownedGeometries.push(t),this.ownedMaterials.push(i);const a=new Xe(t,i);a.position.set(e.x,e.y,e.z),this.scene.add(a),this.sunMesh=a;const r=new qt,s=new ot({color:1448236,transparent:!0,opacity:.94,fog:!1}),o=new ot({color:15777872,transparent:!0,opacity:.72,fog:!1});this.ownedMaterials.push(s,o);const f=(g,m,d,E,b,T,h=0)=>{const l=new Ct(g,m);this.ownedGeometries.push(l);const R=new Xe(l,T);R.position.set(d,E,b),R.rotation.z=h,r.add(R)};f(5.6,12,0,10,0,s),f(5.9,12,0,10,-.05,o),f(7.8,5.4,0,2.2,.05,s),f(8.1,5.7,0,2.2,-.05,o);const c=[[-3.1,-2.5,.2],[-1.55,-3.2,.08],[0,-3.5,0],[1.55,-3.1,-.08],[3.1,-2.2,-.2]];for(const[g,m,d]of c)f(1.15,5,g,m,.05,s,d),f(1.3,5.15,g,m,-.05,o,d);r.position.set(e.x,e.y+20,e.z+1),r.visible=!1,this.scene.add(r),this.handGroup=r}async buildFloorAndBackdrop(){if(this.map.layout)return;const{floor:e,backdrop:t}=this.map,i=new Ct(e.width,e.depth);i.rotateX(-Math.PI/2),this.ownedGeometries.push(i);const a=await this.loadTexture(e.texture,!1);if(this.destroyed)return;a&&(a.wrapS=e.mirrored?Mi:mn,a.wrapT=e.mirrored?Mi:mn,a.repeat.set(e.repeatX,e.repeatZ),a.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy()));const r=new ot({map:a??void 0,color:a?16777215:15195334});this.ownedMaterials.push(r);const s=new Xe(i,r);this.scene.add(s),this.walkableMeshes.push(s);const o=await this.loadTexture(t.texture,!0);if(!this.destroyed&&o){const f=new ot({map:o,transparent:!0,alphaTest:.05,depthWrite:!1});this.ownedMaterials.push(f);const c=new Xe(this.unitPlane,f);c.scale.set(t.width,t.height,1),c.position.set(0,-.05,t.z),this.scene.add(c)}}wallDistance(e=!1){const t=e?[...this.walkableMeshes,...this.terrainSolidMeshes]:this.terrainSolidMeshes,i=this.raycaster.intersectObjects(t,!1).find(a=>{var r;return a.object.visible&&!((r=this.floors)!=null&&r.seesThrough(a.point,this.camera.position))});return(i==null?void 0:i.distance)??1/0}maskNodeSprite(e){const t=this.buildAlphaMask(e);t&&(this.alphaMasks.set(e,t),this.mineAlphaTextures.push(e))}async buildProps(){var i;const e=Array.from(new Set(this.map.props.map(a=>a.tex))),t=new Map;if(await Promise.all(e.map(async a=>{const r=await this.loadTexture(a,!1);r&&t.set(a,r)})),!this.destroyed)for(const a of this.map.props){const r=t.get(a.tex);if(!r)continue;const s=a.height*a.aspect,{x:o,z:f}=a,c=new ot({map:r,alphaTest:.35,transparent:!1,depthWrite:!0,side:ct});if(this.ownedMaterials.push(c),this.floors){const b=(i=this.map.layout)==null?void 0:i.def.propKinds.find(T=>a.tex.endsWith(`/${T.k}.webp`));this.floors.patch(c,{glow:b!=null&&b.glow?.9:a.action?.7:0,sway:hh.has((b==null?void 0:b.k)??"")?.09:0})}const g=Tt(this.map,o,f),m=new Xe(this.unitPlane,c);if(m.scale.set(a.flip?-s:s,a.height,1),m.position.set(o,g,f),this.scene.add(m),a.shadowRx&&a.shadowRz){const b=new Xe(this.shadowGeo,this.shadowMat);b.position.set(o,g+.015,f),b.scale.set(a.shadowRx,1,a.shadowRz),this.scene.add(b)}const d={def:a,mesh:m,material:c,width:s,occluded:!1};if(a.action&&(this.interactiveMeshes.push(m),this.hitTargets.set(m,{kind:"prop",id:a.id,action:a.action,prop:d})),a.portalGlow){const b=new ei(1.15,24),T=new ot({color:8177406,transparent:!0,opacity:.45,blending:yi,depthWrite:!1});this.ownedGeometries.push(b),this.ownedMaterials.push(T);const h=new Xe(b,T);h.position.set(a.x,g+a.height*.42,a.z+.08),this.scene.add(h),this.portalGlowMesh=h}let E;a.label&&this.overlayEl&&(E=document.createElement("div"),E.textContent=a.label,E.style.cssText=["position:absolute","left:0","top:0","font-family:Pretendard,sans-serif","font-size:13px","font-weight:700","color:#FFF8E7","text-shadow:0 1px 3px #1E2944,1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","white-space:nowrap","will-change:transform","visibility:hidden"].join(";"),a.action&&(E.style.pointerEvents="auto",E.style.cursor=rn.pointer,E.addEventListener("pointerdown",b=>{b.stopPropagation(),this.inputPaused||this.runTownAction(a.action)})),this.overlayEl.appendChild(E)),d.labelEl=E,this.props.push(d)}}createActor(e,t){var R;const i=!e.isNpc&&this.customTextures!==null,a=i?vh:Sh,r=a*(i?Eh:Mh);let s,o,f,c;i&&this.customTextures?c=this.customTextures.idle:(s=document.createElement("canvas"),s.width=64,s.height=96,o=s.getContext("2d",{willReadFrequently:!0}),o&&Da(o,e.appearance,"idle",0,null),f=new Fn(s),f.colorSpace=Lt,f.magFilter=Et,f.minFilter=Et,c=f);const g=new ot({map:c,alphaTest:.35,transparent:!1,depthWrite:!0,side:ct}),m=new Xe(this.unitPlane,g),d=(t==null?void 0:t.x)??e.x,E=(t==null?void 0:t.z)??e.y,b=Ia(this.map,d,E);m.position.set(d,b.y-(b.onRamp?.05:0),E),m.scale.set(e.facing*r,a,1),this.scene.add(m);const T=new Xe(this.shadowGeo,this.shadowMat);T.position.set(d,b.y+.025,E),T.rotation.set(Math.atan(-b.slopeZ),0,Math.atan(b.slopeX)),T.scale.set(.42,1,.24),this.scene.add(T),e.id!==this.opts.profile.id&&(this.interactiveMeshes.push(m),this.hitTargets.set(m,{kind:e.isNpc?"npc":"player",id:e.id,action:e.action})),this.actorSnapshots.set(e.id,e);const h=document.createElement("div");h.textContent=e.isNpc?`${e.nickname}${e.title?`
${e.title}`:""}`:ii(e),h.style.cssText=["position:absolute","left:0","top:0","font-family:var(--font-editorial)","font-size:13px","font-weight:700","line-height:1.2",`white-space:${e.isNpc?"pre":"nowrap"}`,`text-align:${e.isNpc?"center":"left"}`,`color:${e.isNpc?"#FFF3C4":"#FFFFFF"}`,"text-shadow:0 1px 3px rgba(30,41,68,0.95),1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944","will-change:transform","visibility:hidden"].join(";");const l=document.createElement("div");return l.style.cssText=["position:absolute","left:0","top:0","display:none","font-family:var(--font-editorial)","font-size:13px","line-height:1.4","color:#1A2238","background:rgba(255,253,248,0.96)","border:1.5px solid #C9963B","border-radius:10px","padding:6px 12px","max-width:220px","text-align:center","word-break:keep-all","overflow-wrap:break-word","box-shadow:0 4px 12px rgba(26,34,56,0.18)","will-change:transform"].join(";"),(R=this.overlayEl)==null||R.append(h,l),{id:e.id,mesh:m,material:g,shadow:T,nameEl:h,bubbleEl:l,bubbleTimer:0,x:d,z:E,targetX:d,targetZ:E,facing:e.facing,moving:e.moving,emote:e.emote==="sit"?"sit":null,emoteTimer:e.emote==="sit"?1/0:0,emoteElapsed:0,appearanceKey:JSON.stringify(e.appearance),appearance:e.appearance,animTimer:Math.random()*10,frame:0,isNpc:e.isNpc,npcLineTimer:2+Math.random()*5,npcLines:e.lines,npcAction:e.action,npcGreet:e.greet,isCustomSprite:i,charHeight:a,charWidth:r,canvas:s,ctx:o,ownTexture:f,lastRenderKey:"idle:0::",visible:!0}}walkTo(e,t,i=0){const{bounds:a,units:r}=this.map;this.replans=i;const s={x:Math.max(a.minX/r,Math.min(a.maxX/r,e)),z:Math.max(a.minZ/r,Math.min(a.maxZ/r,t))},o=this.map.layout&&this.selfActor?$s(this.map,this.selfActor,s):null;this.walkGoal=s,this.clickTarget=(o==null?void 0:o[0])??s,this.route=(o==null?void 0:o.slice(1))??[]}syncFloor(){var r,s,o,f,c,g,m,d;const e=this.floors,t=this.selfActor;if(!e||!t)return;const i=e.index>=0?e.stepInto(t.x,t.z):null;if(i){this.clickTarget=null;for(const E of this.keys)this.heldThrough.add(E);if(this.keys.clear(),t.moving=!1,(r=this.mineCtrl)==null||r.cancelMining(),(s=this.fishingCtrl)==null||s.cancel(!0),this.opts.onFieldWarp)this.emitMoveSync(!1),this.opts.onFieldWarp(i);else{const E=e.exitOf(i,t.x,t.z);E&&(t.x=E.x,t.z=E.z)}}const a=e.index;e.enterAt(t.x,t.z),e.index!==a&&(this.clickTarget=null,this.camTargetX=t.x,this.camTargetY=Tt(this.map,t.x,t.z),this.camTargetZ=t.z,this.walkableMeshes=[...((o=e.current)==null?void 0:o.walkable)??[]],this.terrainSolidMeshes=[...((f=e.current)==null?void 0:f.solid)??[]],(g=this.fishingCtrl)==null||g.setWaterSurfaces(((c=e.current)==null?void 0:c.water)??[]),a>=0&&((m=this.mineCtrl)==null||m.settleDrops()),Ks(this.map,e.index),a>=0&&((d=this.fadeEl)==null||d.animate([{opacity:1},{opacity:1,offset:.3},{opacity:0}],{duration:650,easing:"ease-out"})))}onThisFloor(e,t){return!this.floors||this.floors.floorAt(e,t)===this.floors.index}buildSelfActor(e){var a;const t=this.opts.initialSelf?ai(this.map,{x:this.opts.initialSelf.x,z:this.opts.initialSelf.z}):this.opts.fromInn?ai(this.map,this.map.spawns.fromInn):ai(this.map,this.map.spawns.default),i=ri(t.x,t.z,this.map.units);this.lastSyncedWire={x:t.x,z:t.z},this.selfActor=this.createActor({id:e.id,nickname:e.nickname,title:e.title,classId:e.classId,level:e.level,x:t.x,y:t.z,facing:((a=this.opts.initialSelf)==null?void 0:a.facing)??1,moving:!1,appearance:e.appearance},i),this.actors.set(e.id,this.selfActor),this.setSelfFighting(this.opts.fighting)}upsertActor(e){var a;if(e.id===((a=this.selfActor)==null?void 0:a.id))return;this.actorSnapshots.set(e.id,e);const t=e.isNpc?{x:e.x,z:e.y}:ri(e.x,e.y,this.map.units),i=this.actors.get(e.id);if(!i){const r=this.createActor(e,t);r.visible=!this.blockedIds.has(e.id),r.mesh.visible=r.visible,r.shadow.visible=r.visible,this.actors.set(e.id,r),oi(r,!!e.fighting,this.overlayEl);return}if(!e.isNpc){const r=ii(e);i.nameEl.textContent!==r&&(i.nameEl.textContent=r)}if(oi(i,!!e.fighting,this.overlayEl),i.targetX=t.x,i.targetZ=t.z,i.facing=e.facing,i.moving=e.moving,!i.isCustomSprite){const r=JSON.stringify(e.appearance);r!==i.appearanceKey&&(i.appearance=e.appearance,i.appearanceKey=r,i.lastRenderKey="")}}syncRemotePlayers(e){if(!this.selfActor||this.destroyed)return;const t=new Set(this.map.npcs.map(a=>a.id)),i=new Set([this.selfActor.id,...t]);for(const a of e){i.add(a.id);try{this.upsertActor(a)}catch(r){this.renderFailedIds.has(a.id)||(this.renderFailedIds.add(a.id),console.warn(`[field25d] failed to render player ${a.id}`,r))}}for(const[a,r]of this.actors.entries())i.has(a)||(this.removeActor(r),this.actors.delete(a))}removeActor(e){var i,a,r;const t=this.interactiveMeshes.indexOf(e.mesh);t>=0&&this.interactiveMeshes.splice(t,1),this.hitTargets.delete(e.mesh),this.actorSnapshots.delete(e.id),this.renderFailedIds.delete(e.id),this.scene.remove(e.mesh),this.scene.remove(e.shadow),e.material.dispose(),(i=e.ownTexture)==null||i.dispose(),e.nameEl.remove(),(a=e.markEl)==null||a.remove(),e.bubbleEl.remove(),(r=e.heartFx)==null||r.dispose()}setSelfFighting(e){this.selfActor&&oi(this.selfActor,e,this.overlayEl)}updateSelfProfile(e){var i;if(this.latestProfile=e,this.selfLifeLevel=On(e)[this.lifeSkill].level,(i=this.fishingCtrl)==null||i.setLifeLevel(this.selfLifeLevel),!this.selfActor)return;this.selfActor.nameEl.textContent=ii(e),this.blockedIds=new Set(e.blockedIds??[]);for(const[a,r]of this.actors.entries())a!==this.selfActor.id&&(r.visible=!this.blockedIds.has(a),r.mesh.visible=r.visible,r.shadow.visible=r.visible);const t=JSON.stringify(e.appearance);t!==this.selfActor.appearanceKey&&!this.selfActor.isCustomSprite&&(this.selfActor.appearance=e.appearance,this.selfActor.appearanceKey=t,this.selfActor.lastRenderKey="")}showChatBubble(e,t){const i=this.actors.get(e);!i||this.blockedIds.has(e)||(i.bubbleEl.textContent=t.slice(0,48),i.bubbleEl.style.display="block",i.bubbleTimer=5)}emitMoveSync(e){const t=this.selfActor;if(!t)return;const i=si(this.map,t.x,t.z),a=this.opts.onMoveSync(i.x,i.z,t.facing,e,this.placeSeq);if(typeof a=="number"){const r=(i.x-this.lastSyncedWire.x)/this.map.units,s=(i.z-this.lastSyncedWire.z)/this.map.units;this.pendingMoves.push({seq:a,dx:r,dz:s}),this.pendingMoves.length>xh&&this.pendingMoves.shift(),this.lastSyncedWire=i}}playSelfEmote(e){var a,r;const t=this.selfActor;if(!t||Ei.some(s=>this.keys.has(s)))return null;(a=this.mineCtrl)==null||a.cancelMining(),(r=this.fishingCtrl)==null||r.cancel(!0),this.clickTarget=null,t.moving=!1,this.emitMoveSync(!1);const i=e==="sit"&&t.emote==="sit"?null:e;return this.setEmote(t,i),i}playRemoteEmote(e,t){const i=this.actors.get(e);!i||i===this.selfActor||(t&&(i.moving=!1),this.setEmote(i,t))}setEmote(e,t){e.emote=t,e.emoteTimer=t?_h(t):0,e.emoteElapsed=0,t==="heart"&&(e.heartFx||(e.heartFx=new Yu,this.scene.add(e.heartFx.group)),e.heartFx.restart())}triggerGiantHandSunset(){this.sunsetActive||!this.map.lighting.hasSunsetHand||(this.sunsetActive=!0,this.sunsetElapsed=0,this.opts.onSunsetStateChange(!0),Ln.playSunsetBell())}setLightingMode(e){this.manualLighting=e}setZoom(e){const i=(Math.max(1,Math.min(1.6,e))-1)/.6,{minDist:a,maxDist:r,defaultDist:s}=this.map.camera;this.camTargetDist=Math.max(a,Math.min(r,s-i*(s-a)))}resize(e,t){if(this.destroyed||!this.renderer||!this.camera)return;const i=Math.max(1,e),a=Math.max(1,t),r=this.getEffectiveDpr();this.lastResize.w===i&&this.lastResize.h===a&&this.lastResize.dpr===r||(this.lastResize={w:i,h:a,dpr:r},this.renderer.setPixelRatio(r),this.renderer.setSize(i,a,!1),this.camera.aspect=i/a,this.camera.updateProjectionMatrix())}captureCanvasDataUrl(){return this.destroyed||!this.renderer?"":(this.renderer.render(this.scene,this.camera),this.renderer.domElement.toDataURL("image/png"))}setPlaceSeq(e){this.placeSeq=e,this.pendingMoves=[]}applyServerPosition(e){var o,f;if(!this.selfActor){(e.placeSeq===this.placeSeq||e.reason==="welcome"||e.reason==="place")&&(this.pendingCorrection=e);return}if(e.placeSeq!==this.placeSeq)return;const t=this.selfActor,i=ri(e.x,e.y,this.map.units),a=si(this.map,t.x,t.z),r=Math.hypot(a.x-e.x,a.z-e.y);this.pendingMoves=this.pendingMoves.filter(c=>c.seq>e.ackSeq);const s=e.reason==="welcome"||e.reason==="place";if(s)t.x=i.x,t.z=i.z,this.pendingMoves=[],this.clickTarget=null,this.camTargetX=t.x,this.camTargetZ=t.z;else if(r>Th&&this.pendingMoves.length===0)t.x=i.x,t.z=i.z,this.clickTarget=null;else{let c=i.x,g=i.z;for(const m of this.pendingMoves){const d=Di(this.map,c,g,m.dx,m.dz);c=d.x,g=d.z}t.x=c,t.z=g}if((o=this.mineCtrl)!=null&&o.isMining()){const c=this.mineCtrl.getActiveNodePos(),g=((f=this.map.mining)==null?void 0:f.interactRangeWorld)??0;(s||!c||Math.hypot(c.x-t.x,c.z-t.z)>g)&&this.mineCtrl.cancelMining()}t.facing=e.facing,e.moving||(t.moving=!1),this.lastSyncedWire=si(this.map,t.x,t.z)}setInputPaused(e){this.inputPaused=e,e&&this.clearHeldInput()}clearHeldInput(){var e,t;this.keys.clear(),this.activePointers.clear(),this.primaryPointerId=null,this.pointerDownPos=null,this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0,this.suppressNextTap=!1,(e=this.mineCtrl)==null||e.cancelMining(),(t=this.fishingCtrl)==null||t.cancel(!0),this.clickTarget=null,this.selfActor&&this.selfActor.moving&&(this.selfActor.moving=!1,this.emitMoveSync(!1))}handleKeyDown(e){if(this.inputPaused)return;const t=e.target,i=t==null?void 0:t.tagName;if(!(i==="INPUT"||i==="TEXTAREA")&&!e.isComposing){if(this.heldThrough.has(e.code)){if(e.repeat)return;this.heldThrough.delete(e.code)}if(this.mineCtrl){if(this.canUseMineKey(e,t)){this.triggerMineAction();return}if(e.code==="KeyZ")return;Ei.includes(e.code)&&this.mineCtrl.cancelMining()}if(this.fishingCtrl){if(this.canUseMineKey(e,t)){this.triggerFishingAction();return}if(e.code==="KeyZ")return;Ei.includes(e.code)&&this.fishingCtrl.cancel()}this.keys.add(e.code)}}canUseMineKey(e,t){if(e.code!=="KeyZ"||this.inputPaused||e.isComposing||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return!1;const i=t==null?void 0:t.tagName;return!(i==="INPUT"||i==="TEXTAREA"||i==="SELECT"||t!=null&&t.isContentEditable)}triggerMineAction(){const e=this.mineCtrl,t=this.selfActor;!e||!t||this.inputPaused||e.isMining()||this.beginMining(t.x,t.z)}beginMining(e,t,i){var o,f;const a=this.mineCtrl,r=this.selfActor;if(!a||!r||!this.opts.mayGather())return!1;const s=a.tryStartMining(e,t,this.selfLifeLevel,i);return s.started?(r.emote==="sit"&&(this.setEmote(r,null),(f=(o=this.opts).onEmoteClear)==null||f.call(o)),this.clickTarget=null,this.keys.clear(),typeof s.faceX=="number"&&Math.abs(s.faceX-r.x)>.05&&(r.facing=s.faceX>=r.x?1:-1),r.moving&&(r.moving=!1,this.emitMoveSync(!1)),!0):!1}cancelMining(){var e;(e=this.mineCtrl)==null||e.cancelMining()}triggerFishingAction(){var i,a;const e=this.fishingCtrl,t=this.selfActor;!e||!t||this.inputPaused||(t.emote==="sit"&&(this.setEmote(t,null),(a=(i=this.opts).onEmoteClear)==null||a.call(i)),this.clickTarget=null,this.keys.clear(),t.moving&&(t.moving=!1,this.emitMoveSync(!1)),e.handleZPress(t.x,t.z))}cancelFishing(){var e;(e=this.fishingCtrl)==null||e.cancel()}handleKeyUp(e){this.keys.delete(e.code),this.heldThrough.delete(e.code)}setPointerFromEvent(e){const t=this.renderer.domElement.getBoundingClientRect();this.pointerNdc.x=(e.clientX-t.left)/Math.max(1,t.width)*2-1,this.pointerNdc.y=-((e.clientY-t.top)/Math.max(1,t.height))*2+1}syncPinchAnchor(){const e=Array.from(this.activePointers.entries());if(e.length<2)return;const[t,i]=e[0],[a,r]=e[1];this.pinchIds!==null&&this.pinchIds[0]===t&&this.pinchIds[1]===a||(this.pinchIds=[t,a],this.pinchStartSpan=Math.max(12,Math.hypot(i.x-r.x,i.y-r.y)),this.pinchStartCamDist=this.camTargetDist)}handlePointerDown(e){if(!(this.inputPaused||e.target!==this.renderer.domElement)&&!(e.pointerType==="mouse"&&e.button!==0)){if(e.pointerType==="touch"){this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY}),this.activePointers.size===1?(this.primaryPointerId=e.pointerId,this.pointerDownPos=this.suppressNextTap?null:{x:e.clientX,y:e.clientY}):this.activePointers.size>=2&&(this.pinchActive=!0,this.suppressNextTap=!0,this.pointerDownPos=null,this.primaryPointerId=null,this.pinchIds=null,this.syncPinchAnchor());return}this.pinchActive||this.activePointers.size>0||(this.primaryPointerId=null,this.pointerDownPos=null,this.handleGroundOrTargetClick(e))}}handlePointerCancel(e){this.activePointers.delete(e.pointerId),this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.pinchActive&&this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),e.pointerId===this.primaryPointerId&&(this.primaryPointerId=null,this.pointerDownPos=null)}pickVisibleHit(){var e;return((e=this.pickVisibleHitEntry())==null?void 0:e.target)??null}pickVisibleHitEntry(){var t,i;const e=this.raycaster.intersectObjects(this.interactiveMeshes,!1);for(const a of e){if(!a.object.visible||!a.uv||!this.onThisFloor(a.object.position.x,a.object.position.z))continue;const r=this.hitTargets.get(a.object);if(!r)continue;const{x:s,y:o}=a.uv;if(r.kind==="prop"){if((t=r.prop)!=null&&t.occluded)continue;const d=(i=r.prop)==null?void 0:i.def.hitRect;if(d&&(s<d.minU||s>d.maxU||o<d.minV||o>d.maxV))continue}else if(this.blockedIds.has(r.id))continue;const f=a.object,c=Array.isArray(f.material)?f.material[0]:f.material,g=c&&"map"in c?c.map:null,m=g?this.alphaMasks.get(g):void 0;if(m){const d=Math.max(0,Math.min(m.w-1,Math.floor(s*m.w))),E=Math.max(0,Math.min(m.h-1,Math.floor((1-o)*m.h)));if(m.alpha[E*m.w+d]<Si)continue}else if(r.kind==="player"||r.kind==="npc"){const d=this.actors.get(r.id);if(d!=null&&d.ctx){const E=Math.max(0,Math.min(63,Math.floor(s*64))),b=Math.max(0,Math.min(95,Math.floor((1-o)*96)));try{if(d.ctx.getImageData(E,b,1,1).data[3]<Si)continue}catch{}}}return{target:r,distance:a.distance}}return null}handlePointerMove(e){var t;if(this.activePointers.has(e.pointerId)&&this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY}),this.pinchActive&&this.activePointers.size>=2){if(this.inputPaused||this.destroyed)return;if(this.syncPinchAnchor(),this.pinchStartSpan>0&&this.pinchIds){const i=this.activePointers.get(this.pinchIds[0]),a=this.activePointers.get(this.pinchIds[1]);if(i&&a){const r=Math.max(12,Math.hypot(i.x-a.x,i.y-a.y)),s=this.pinchStartCamDist*(this.pinchStartSpan/r),{minDist:o,maxDist:f}=this.map.camera,c=Math.max(o,Math.min(f,s));this.camTargetDist=c,c!==s&&(this.pinchStartSpan=r,this.pinchStartCamDist=c)}}return}if(e.pointerType==="mouse"){if(this.inputPaused||e.target!==this.renderer.domElement||this.destroyed){(t=this.renderer)!=null&&t.domElement&&(this.renderer.domElement.style.cursor=rn.default);return}this.setPointerFromEvent(e),this.raycaster.setFromCamera(this.pointerNdc,this.camera),this.renderer.domElement.style.cursor=this.pickVisibleHit()||this.pickMineNode()||this.pickFarmTile()?rn.pointer:rn.default}}pickFarmTile(){const e=this.farmCtrl;if(!e)return null;const t=e.pick(this.raycaster);if(!t||this.floors&&this.floors.index!==0)return null;const i=this.pickVisibleHitEntry();return Math.min((i==null?void 0:i.distance)??1/0,this.wallDistance())<t.distance?null:t}pickMineNode(){const e=this.mineCtrl;if(!e)return null;const t=this.raycaster.intersectObjects(e.getInteractiveMeshes(),!1);for(const i of t){if(!i.object.visible||!i.uv||!this.onThisFloor(i.object.position.x,i.object.position.z))continue;const a=i.object.material,r=a.map?this.alphaMasks.get(a.map):void 0;if(r){const f=Math.max(0,Math.min(r.w-1,Math.floor(i.uv.x*r.w))),c=Math.max(0,Math.min(r.h-1,Math.floor((1-i.uv.y)*r.h)));if(r.alpha[c*r.w+f]<Si)continue}const s=e.getNodeIdForMesh(i.object);if(!s)continue;const o=this.pickVisibleHitEntry();return o&&o.distance<i.distance?null:s}return null}handlePointerUp(e){if(e.pointerType==="touch"){const i=this.activePointers.delete(e.pointerId);if(this.pinchActive){this.activePointers.size<2?(this.pinchActive=!1,this.pinchIds=null,this.pinchStartSpan=0):this.syncPinchAnchor(),this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(this.suppressNextTap){this.activePointers.size===0&&(this.suppressNextTap=!1),this.pointerDownPos=null,this.primaryPointerId=null;return}if(!i||e.pointerId!==this.primaryPointerId)return}else return;const t=this.pointerDownPos;this.pointerDownPos=null,this.primaryPointerId=null,!(!t||this.inputPaused||e.target!==this.renderer.domElement)&&(Math.hypot(e.clientX-t.x,e.clientY-t.y)>14||this.handleGroundOrTargetClick(e))}handleGroundOrTargetClick(e){var s;this.setPointerFromEvent(e),this.raycaster.setFromCamera(this.pointerNdc,this.camera);const t=this.pickVisibleHit();if(this.farmCtrl){const o=this.pickFarmTile();if(o){const f=this.farmCtrl.select(o.plotIndex,o.tileIndex);this.walkTo(f.x,f.z);return}t||this.farmCtrl.closePanel()}if(this.mineCtrl){const o=this.pickMineNode();if(o){if(this.mineCtrl.getActiveNodeId()===o)return;this.mineCtrl.cancelMining();const f=this.selfActor;if(f&&this.beginMining(f.x,f.z,o))return;const c=this.mineCtrl.getNodePos(o);if(c&&f){const m=zs(this.map,c.x,c.z)??{x:c.x+Math.sign(f.x-c.x||1)*.9,z:c.z};this.walkTo(m.x,m.z)}return}this.mineCtrl.cancelMining()}if(t){if(t.kind==="prop"&&t.action){this.runTownAction(t.action);return}if(t.kind==="npc"){const o=this.actors.get(t.id);if(o&&(o.npcLineTimer=10),o&&t.action&&t.action!=="dungeon"&&Ws.has(t.id)){const f=this.actorSnapshots.get(o.id);this.opts.onNpcTalk({id:o.id,name:(f==null?void 0:f.nickname)??"집배원 포코",lines:[o.npcGreet,...(o.npcLines??[]).slice(0,2)].filter(c=>!!c),appearance:o.appearance,action:t.action});return}o!=null&&o.npcGreet&&this.showChatBubble(o.id,o.npcGreet),t.action&&this.runTownAction(t.action);return}if(t.kind==="player"){const o=this.actorSnapshots.get(t.id);o&&this.opts.onSelectPlayer(o);return}}if(this.fishingCtrl&&this.selfActor){if(this.fishingCtrl.isBiting()){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,{x:this.selfActor.x,z:this.selfActor.z});return}const o=this.fishingCtrl.pickWater(this.raycaster,this.wallDistance(!0));if(o){this.clickTarget=null,this.fishingCtrl.handleLakeClick(this.selfActor.x,this.selfActor.z,o);return}}const i=new De,a=this.walkableMeshes.length?this.raycaster.intersectObjects(this.walkableMeshes,!1):[];if(a.length>0?(i.copy(a[0].point),!0):!!this.raycaster.ray.intersectPlane(gh,i)){(s=this.fishingCtrl)==null||s.cancel();const{bounds:o,units:f,backdrop:c}=this.map,g=o.minX/f,m=o.maxX/f,d=o.minZ/f,E=o.maxZ/f,b=2.5;if(i.z<c.z||i.x<g-b||i.x>m+b||i.z<d-b||i.z>E+b)return;this.onThisFloor(i.x,i.z)&&this.walkTo(i.x,i.z)}}handleWheel(e){if(this.inputPaused||e.target!==this.renderer.domElement)return;e.preventDefault();const{minDist:t,maxDist:i}=this.map.camera;this.camTargetDist=Math.max(t,Math.min(i,this.camTargetDist+Math.sign(e.deltaY)*1.15))}triggerTownAction(e){this.runTownAction(e)}runTownAction(e){e==="dungeon"?this.opts.onEnterDungeon():this.opts.onTownAction(e)}update(e){var t,i,a;if(this.updateLightingAndSunset(e),this.updateSelfMovement(e),this.syncFloor(),this.updateActors(e),this.updateCamera(e),this.updateOcclusion(),(t=this.mineCtrl)==null||t.update(e,this.selfActor.x,this.selfActor.z,this.selfLifeLevel),(i=this.fishingCtrl)==null||i.update(e,this.selfActor.x,this.selfActor.z,Tt(this.map,this.selfActor.x,this.selfActor.z)),(a=this.farmCtrl)==null||a.update(e),this.floors){this.fieldTime+=e;const{x:r,z:s}=this.selfActor;this.floors.update(this.fieldTime,{x:r,y:Tt(this.map,r,s),z:s},this.activeTint)}if(this.portalGlowMesh){this.portalPulse+=e*3;const r=.92+Math.sin(this.portalPulse)*.14;this.portalGlowMesh.scale.set(r,r,1),this.portalGlowMesh.material.opacity=.36+Math.sin(this.portalPulse)*.14}}updateLightingAndSunset(e){const{lighting:t}=this.map,i=t.sunPos??{x:1.5,y:22,z:-46};let a=this.manualLighting==="day"?0:this.manualLighting==="sunset"?.52:.94;if(this.sunsetActive&&t.hasSunsetHand)if(this.sunsetElapsed+=e,this.sunsetElapsed<3){const s=this.sunsetElapsed/3,o=1-Math.pow(1-s,3);this.handGroup&&(this.handGroup.visible=!0,this.handGroup.position.set(i.x,i.y+20-o*19,i.z+1)),this.sunMesh&&this.sunMesh.position.set(i.x,i.y,i.z),a=s*.45}else if(this.sunsetElapsed<6.2){const s=(this.sunsetElapsed-3)/3.2;this.handGroup&&this.handGroup.position.set(i.x,i.y+1-s*16,i.z+1),this.sunMesh&&this.sunMesh.position.set(i.x,i.y-s*16,i.z),a=.45+s*.55}else if(this.sunsetElapsed<9.5)this.handGroup&&(this.handGroup.visible=!1),a=.95;else if(this.sunsetElapsed<11.5){const s=(this.sunsetElapsed-9.5)/2;this.sunMesh&&this.sunMesh.position.set(i.x,i.y-16+s*16,i.z),a=.95*(1-s)}else this.sunsetActive=!1,this.handGroup&&(this.handGroup.visible=!1),this.sunMesh&&this.sunMesh.position.set(i.x,i.y,i.z),this.opts.onSunsetStateChange(!1);else if(this.handGroup&&(this.handGroup.visible=!1),this.sunMesh){const s=a>.72?-16:a>.25?-8:0;this.sunMesh.position.set(i.x,i.y+s,i.z)}const r=a>.72?t.twilight:a>.25?t.sunset:t.day;if(this.skyColor.setHex(r.sky),this.fog.color.setHex(r.fog),this.activeTint.setHex(r.tint),this.scene.background=this.skyColor,this.floors){this.skyColor.set(this.floors.mood.sky).multiply(this.activeTint),this.fog.color.set(this.floors.mood.fog).multiply(this.activeTint);return}for(const s of this.props)s.material.color.copy(this.activeTint)}updateSelfMovement(e){const t=this.selfActor;if(!t)return;let i=0,a=0;(this.keys.has("KeyA")||this.keys.has("ArrowLeft"))&&(i-=1),(this.keys.has("KeyD")||this.keys.has("ArrowRight"))&&(i+=1),(this.keys.has("KeyW")||this.keys.has("ArrowUp"))&&(a-=1),(this.keys.has("KeyS")||this.keys.has("ArrowDown"))&&(a+=1);const r=this.map.walkSpeed;if(i!==0||a!==0){this.clickTarget=null,t.emote=null;const s=Math.hypot(i,a),o=Di(this.map,t.x,t.z,i/s*r*e,a/s*r*e);t.x=o.x,t.z=o.z,i!==0&&(t.facing=i>0?1:-1),t.moving=!0}else if(this.clickTarget){const s=this.clickTarget.x-t.x,o=this.clickTarget.z-t.z;if(Math.hypot(s,o)<.02&&!this.route.length)this.clickTarget=null,t.moving=!1;else{const c=[this.clickTarget,...this.route],g=js(this.map,t,c,r*e);this.clickTarget=c[0]??null,this.route=c.slice(1),t.x=g.x,t.z=g.z,Math.abs(s)>.02&&(t.facing=s>=0?1:-1),t.moving=!0,t.emote=null,g.stuck&&e>0&&(this.map.layout&&this.replans<2?this.walkTo(this.walkGoal.x,this.walkGoal.z,this.replans+1):(this.clickTarget=null,t.moving=!1))}}else t.moving=!1;this.syncTimer+=e,this.syncTimer>=.1&&(this.syncTimer=0,this.emitMoveSync(t.moving))}updateActors(e){var t;for(const i of this.actors.values()){if(i!==this.selfActor&&!i.isNpc)if(Math.hypot(i.targetX-i.x,i.targetZ-i.z)>6)i.x=i.targetX,i.z=i.targetZ;else{const o=Math.min(1,e*10);i.x+=(i.targetX-i.x)*o,i.z+=(i.targetZ-i.z)*o}if(i.isNpc&&((t=i.npcLines)!=null&&t.length)&&(i.npcLineTimer=(i.npcLineTimer??4)-e,i.npcLineTimer<=0&&(i.npcLineTimer=8+Math.random()*7,this.showChatBubble(i.id,i.npcLines[Math.floor(Math.random()*i.npcLines.length)]))),i.moving&&(i.emote=null),i.emoteTimer>0&&(i.emoteElapsed+=e,i.emoteTimer-=e,i.emoteTimer<=0&&(i.emote=null)),i.bubbleTimer>0&&(i.bubbleTimer-=e,i.bubbleTimer<=0&&(i.bubbleEl.style.display="none")),i.animTimer+=e*(i.moving?i.isCustomSprite?7.5:8:2.6),i.frame=Math.floor(i.animTimer),i.isCustomSprite&&this.customTextures){const s=i.emote&&!i.moving?ph[i.emote]:void 0;let o;if(s)o=this.customTextures[s.frames[Math.floor(i.emoteElapsed*s.fps)%s.frames.length]];else if(i.moving){const f=["walk1","walk2","walk3","walk2"];o=this.customTextures[f[i.frame%4]]}else o=this.customTextures.idle;i.material.map!==o&&(i.material.map=o,i.material.needsUpdate=!0)}else if(i.ctx&&i.ownTexture){const s=i.moving?"walk":i.emote?"emote":"idle",o=i.moving?i.frame%4:i.frame%2,f=i.moving?null:i.emote,c=`${s}:${o}:${f??""}:${i.appearanceKey}`;c!==i.lastRenderKey&&(Da(i.ctx,i.appearance,s,o,f),i.ownTexture.needsUpdate=!0,i.lastRenderKey=c)}this.floors||i.material.color.copy(this.activeTint);const a=i.isCustomSprite&&!i.moving?Math.sin(i.animTimer*1.4)*.018:0;i.mesh.scale.set(i.facing*i.charWidth*(1-a*.45),i.charHeight*(1+a),1);const r=Ia(this.map,i.x,i.z);i.mesh.position.set(i.x,r.y-(r.onRamp?.05:0),i.z),i.heartFx&&(i.heartFx.group.visible=i.visible,i.heartFx.group.position.set(i.x,r.y+i.charHeight*.56,i.z),i.heartFx.update(e,i.emote==="heart"&&!i.moving&&i.visible)),i.shadow.position.set(i.x,r.y+.025,i.z),i.shadow.rotation.set(Math.atan(-r.slopeZ),0,Math.atan(r.slopeX))}}updateCamera(e){if(!this.selfActor)return;const t=e>=1?1:1-Math.exp(-this.map.camera.followRate*e);this.camTargetX+=(this.selfActor.x-this.camTargetX)*t,this.camTargetY+=(Tt(this.map,this.selfActor.x,this.selfActor.z)-this.camTargetY)*t,this.camTargetZ+=(this.selfActor.z-this.camTargetZ)*t;const i=e>=1?1:1-Math.exp(-12*e);this.camDist+=(this.camTargetDist-this.camDist)*i;const a=La(this.map.camera,this.camDist);this.camPitchDeg=a.pitchDeg,this.camLookY=a.lookY;const r=this.camPitchDeg*Math.PI/180,s=this.camTargetY+this.camLookY+Math.sin(r)*this.camDist,o=Math.cos(r)*this.camDist;this.camera.position.set(this.camTargetX,s,this.camTargetZ+o),this.camera.lookAt(this.camTargetX,this.camTargetY+this.camLookY,this.camTargetZ)}updateOcclusion(){if(!this.selfActor)return;const e=this.selfActor.x,t=this.selfActor.z;for(const i of this.props){if(!i.def.occludePlayer)continue;const a=t<i.def.z-.15&&t>i.def.z-i.def.height*1.25&&Math.abs(e-i.def.x)<i.width*.52;a!==i.occluded&&(i.occluded=a,a?(i.material.alphaTest=.02,i.material.transparent=!0,i.material.depthWrite=!1,i.material.opacity=.34):(i.material.alphaTest=.35,i.material.transparent=!1,i.material.depthWrite=!0,i.material.opacity=1),i.material.needsUpdate=!0)}}projectPoint(e,t,i,a,r){if(!this.onThisFloor(e,i)||(this.projVec.set(e,t,i).project(this.camera),this.projVec.z<-1||this.projVec.z>1))return null;const s=(this.projVec.x*.5+.5)*a,o=(-this.projVec.y*.5+.5)*r;return s<-260||s>a+260||o<-200||o>r+200?null:{sx:s,sy:o,depth:this.projVec.z}}projectOverlay(){var i,a,r,s;if(!this.overlayEl)return;const e=this.renderer.domElement.clientWidth||1,t=this.renderer.domElement.clientHeight||1;(i=this.mineCtrl)==null||i.projectOverlay((o,f,c,g,m)=>this.projectPoint(o,f,c,g,m),e,t),(a=this.fishingCtrl)==null||a.projectOverlay((o,f,c,g,m)=>this.projectPoint(o,f,c,g,m),e,t),(r=this.farmCtrl)==null||r.projectOverlay((o,f,c,g,m)=>this.projectPoint(o,f,c,g,m),e,t),(s=this.floors)==null||s.projectOverlay((o,f,c,g,m)=>this.projectPoint(o,f,c,g,m),e,t,this.selfActor);for(const o of this.actors.values()){if(!o.visible){o.nameEl.style.visibility="hidden",o.bubbleEl.style.visibility="hidden",o.markEl&&Ua(o.markEl,null,0);continue}const f=this.floors?Tt(this.map,o.x,o.z):0,c=this.projectPoint(o.x,f-.05,o.z,e,t);if(c?(o.nameEl.style.visibility="visible",o.nameEl.style.transform=`translate3d(${c.sx.toFixed(1)}px, ${(c.sy+4).toFixed(1)}px, 0) translate(-50%, 0)`,o.nameEl.style.zIndex=String(Math.round((1-c.depth)*1e3))):o.nameEl.style.visibility="hidden",!o.markEl&&o.bubbleTimer<=0)continue;const g=o.emote==="sit"&&o.isCustomSprite?o.charHeight*.68:o.charHeight+.28,m=this.projectPoint(o.x,f+g,o.z,e,t);o.markEl&&Ua(o.markEl,m&&{x:m.sx,y:m.sy},m?Math.round((1-m.depth)*1e3)+1100:0),o.bubbleTimer>0&&(m?(o.bubbleEl.style.visibility="visible",o.bubbleEl.style.transform=`translate3d(${m.sx.toFixed(1)}px, ${(m.sy-(o.markEl?Xs:0)).toFixed(1)}px, 0) translate(-50%, -100%)`,o.bubbleEl.style.zIndex=String(Math.round((1-m.depth)*1e3)+1200)):o.bubbleEl.style.visibility="hidden")}for(const o of this.props){if(!o.labelEl)continue;const f=this.projectPoint(o.def.x,o.mesh.position.y+o.def.height+.35,o.def.z,e,t);f?(o.labelEl.style.visibility="visible",o.labelEl.style.transform=`translate3d(${f.sx.toFixed(1)}px, ${f.sy.toFixed(1)}px, 0) translate(-50%, -100%)`,o.labelEl.style.zIndex=String(Math.round((1-f.depth)*1e3)+500)):o.labelEl.style.visibility="hidden"}}getDebugState(){return{fieldId:this.map.id,placeSeq:this.placeSeq,self:this.selfActor?{x:Number(this.selfActor.x.toFixed(2)),z:Number(this.selfActor.z.toFixed(2))}:null,occludedProps:this.props.filter(e=>e.occluded).map(e=>e.def.id),camDist:Number(this.camDist.toFixed(2)),camTargetDist:Number(this.camTargetDist.toFixed(2)),camPitchDeg:Number(this.camPitchDeg.toFixed(2)),camLookY:Number(this.camLookY.toFixed(2))}}disposeResources(){var e,t,i,a,r,s;if(!this.disposed){this.disposed=!0,window.clearTimeout(this.contextLostTimer),this.contextLostTimer=0;for(const o of this.actors.values())o.material.dispose(),(e=o.ownTexture)==null||e.dispose(),o.nameEl.remove(),(t=o.markEl)==null||t.remove(),o.bubbleEl.remove(),(i=o.heartFx)==null||i.dispose();this.actors.clear(),this.actorSnapshots.clear(),this.renderFailedIds.clear();for(const o of this.props)(a=o.labelEl)==null||a.remove();this.props=[],(r=this.floors)==null||r.dispose(),this.floors=null,this.interactiveMeshes=[],this.hitTargets.clear();for(const o of this.ownedGeometries)o.dispose();this.ownedGeometries=[];for(const o of this.ownedMaterials)o.dispose();this.ownedMaterials=[];for(const o of this.ownedTextures)o.dispose();this.ownedTextures=[],this.terrainSolidMeshes=[],this.walkableMeshes=[];for(const o of this.mineAlphaTextures)this.alphaMasks.delete(o);if(this.mineAlphaTextures=[],this.alphaMasks.clear(),this.customTextures=null,(s=this.overlayEl)==null||s.remove(),this.overlayEl=null,this.renderer){this.renderer.domElement.remove();try{this.renderer.forceContextLoss()}catch{}this.renderer.dispose()}}}destroy(){var e,t,i,a;if(!this.destroyed){if(this.destroyed=!0,this.sunsetActive&&this.opts.onSunsetStateChange(!1),this.rafId&&(window.cancelAnimationFrame(this.rafId),this.rafId=0),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("keyup",this.onKeyUpBound),window.removeEventListener("blur",this.onBlurBound),window.removeEventListener("pointermove",this.onPointerMoveBound),window.removeEventListener("pointerup",this.onPointerUpBound),window.removeEventListener("pointercancel",this.onPointerCancelBound),document.removeEventListener("visibilitychange",this.onVisibilityBound),this.renderer){const r=this.renderer.domElement;r.removeEventListener("pointerdown",this.onPointerDownBound),r.removeEventListener("lostpointercapture",this.onPointerCancelBound),r.removeEventListener("gesturestart",this.onGestureStartBound),r.removeEventListener("gesturechange",this.onGestureStartBound),r.removeEventListener("wheel",this.onWheelBound),r.removeEventListener("webglcontextlost",this.onContextLostBound),r.removeEventListener("webglcontextrestored",this.onContextRestoredBound)}this.mineCtrl&&(this.mineCtrl.flushLootOnDestroy(),this.mineCtrl.dispose(),this.mineCtrl=null,(t=(e=this.opts).onMiningHudChange)==null||t.call(e,null)),this.fishingCtrl&&(this.fishingCtrl.dispose(),this.fishingCtrl=null,(a=(i=this.opts).onFishingHudChange)==null||a.call(i,null)),this.farmCtrl&&(this.farmCtrl.dispose(),this.farmCtrl=null),this.disposeResources()}}}export{yh as Field25DScene,Ch as fieldPictures};
