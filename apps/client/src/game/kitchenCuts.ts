import * as THREE from 'three';
import type { Stroke } from './restaurantGame';

type Face = {wall:THREE.Vector3[]; inside:boolean};
type Piece = Face[];
const V=THREE.Vector3;

// A convex root or butter pat. The bottom edge rests flat on the board.
export function ingredient(butter:boolean):Piece {
  const ring=(x:number)=>{
    const r=0.27+x*0.116;
    if (butter) return [new V(x,0,-0.425),new V(x,0,0.425),new V(x,0.51,0.425),new V(x,0.51,-0.425)].reverse();
    return Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12;
      return new V(x,r*(1+Math.cos(a)),r*Math.sin(a));
    });
  };
  const left=ring(-1.42),right=ring(1.42);
  const sides=left.map((v,i)=>{
    const j=(i+1)%left.length;
    return {wall:[v,left[j],right[j],right[i]],inside:false};
  });
  return [...sides,{wall:left.slice().reverse(),inside:true},{wall:right,inside:true}];
}

// Intersect only pieces touched by this finite stroke. Cut each through its full depth.
export function split(piece:Piece,{a,b}:Stroke):Piece[] {
  const along=new V(b.x-a.x,0,b.z-a.z);
  const length=along.length();
  if (!length) return [piece];
  along.normalize();
  const normal=new V(along.z,0,-along.x), start=new V(a.x,0,a.z);
  const offset=normal.dot(start), origin=along.dot(start);
  const halves:Piece[]=[[],[]], seam:THREE.Vector3[]=[];
  let low=0, high=0;
  for(const {wall,inside} of piece) {
    const parts:THREE.Vector3[][]=[[],[]];
    for(let i=0;i<wall.length;i++) {
      const p=wall[i],q=wall[(i+1)%wall.length];
      const d=normal.dot(p)-offset, e=normal.dot(q)-offset;
      low=Math.min(low,d); high=Math.max(high,d);
      if(d<=0) parts[0].push(p);
      if(d>=0) parts[1].push(p);
      if(d===0) seam.push(p);
      if(d*e<0) {
        const v=p.clone().lerp(q,d/(d-e));
        seam.push(v);
        for(const side of parts) side.push(v);
      }
    }
    parts.forEach((points,j)=>{if(points.length>=3) halves[j].push({wall:points,inside});});
  }
  if (low> -0.006 || high<0.006) return [piece];
  const cap=seam.filter((p,i)=>seam.findIndex(q=>p.distanceToSquared(q)<1e-12)===i);
  const extent=cap.map(p=>along.dot(p)-origin);
  if(cap.length<3 || Math.min(...extent)>length || Math.max(...extent)<0) return [piece];
  const mid=new THREE.Box3().setFromPoints(cap).getCenter(new V());
  const center=along.dot(mid);
  const angle=(p:THREE.Vector3)=>Math.atan2(along.dot(p)-center,p.y-mid.y);
  cap.sort((p,q)=>angle(p)-angle(q));
  halves[0].push({wall:cap,inside:true});
  halves[1].push({wall:[...cap].reverse(),inside:true});
  return halves;
}

export function pieceGeometry(piece:Piece) {
  const bounds=new THREE.Box3().setFromPoints(piece.flatMap(f=>f.wall));
  const center=bounds.getCenter(new V());
  const pos:number[]=[], uv:number[]=[];
  const geo=new THREE.BufferGeometry();
  for(const inside of [false,true]) {
    const first=pos.length/3;
    for(const face of piece) {
      if (face.inside!==inside) continue;
      const wall=face.wall, root=wall[0];
      const across=new V().subVectors(wall[1],root);
      const normal=new V().crossVectors(across,new V().subVectors(wall[2],root)).normalize();
      const tangent=new V(-normal.z,0,normal.x).normalize();
      const side=wall.map(v=>tangent.dot(v));
      const lo=Math.min(...side), hi=Math.max(...side);
      for(let i=1;i<wall.length-1;i++) {
        for(const v of [root,wall[i],wall[i+1]]) {
          pos.push(v.x-center.x,v.y-center.y,v.z-center.z);
          const r=0.27+v.x*0.116;
          if(inside) uv.push((tangent.dot(v)-lo)/Math.max(hi-lo,1e-6),v.y/(2*r));
          else uv.push(Math.atan2(v.z,v.y-r)/(Math.PI*2)+0.5,(v.x+1.42)/2.84);
        }
      }
    }
    geo.addGroup(first,pos.length/3-first,inside?1:0);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  return {geo,center,width:bounds.max.x-bounds.min.x};
}
