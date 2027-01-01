import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2 } from './fieldTiles';
import type { Stroke } from './restaurantGame';

type Face = {wall:THREE.Vector3[]; inside:boolean};
export type Piece = Face[];
/** Radius of the carrot along its length. */
export const carrotRadius=(x:number)=>0.27+x*0.116;
const V=THREE.Vector3;

// A convex root or butter pat. The bottom edge rests flat on the board.
export function ingredient(butter:boolean):Piece {
  const ring=(x:number)=>{
    const r=carrotRadius(x);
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
          const r=carrotRadius(v.x);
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

/** Edges of a piece straight from the knife, and once it is soft: the higher, the sharper. */
const CRISP = 16, TENDER = 5.5;

/**
 * A cut piece as one closed skin with two shapes: `position` as it was cut and `soft` as it is when cooked, its corners
 * worn round. It is centred on `middle`; `root` keeps where each point was in the whole carrot, from its axis (0) to its skin (1).
 */
export function softPiece(piece: Piece, fine = true) {
  const corners = piece.flatMap((f) => f.wall), box = new THREE.Box3().setFromPoints(corners);
  const middle = corners.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(corners.length);
  const reach = box.getSize(new THREE.Vector3()).multiplyScalar(0.5).max(new THREE.Vector3(0.01, 0.01, 0.01));
  const planes = piece.flatMap(({ wall }) => {
    // Summed over the whole outline, so corners in one line do no harm.
    const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 1; i < wall.length - 1; i++) n.add(a.subVectors(wall[i], wall[0]).cross(b.subVectors(wall[i + 1], wall[0])));
    if (n.lengthSq() < 1e-14) return [];
    n.normalize();
    const far = n.dot(wall[0]) - n.dot(middle);
    // Per unit of distance, whichever way round the outline runs.
    return [n.divideScalar(Math.sign(far) * Math.max(Math.abs(far), 0.004))];
  });
  const ball = new THREE.SphereGeometry(1, fine ? 36 : 22, fine ? 24 : 14);
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const geo = mergeVertices(ball, 1e-5);
  ball.dispose();
  const pos = geo.attributes.position, soft = new Float32Array(pos.count * 3), root = new Float32Array(pos.count);
  const way = new THREE.Vector3();
  const edge = (sharp: number) => planes.reduce((sum, n) => sum + Math.max(0, n.dot(way)) ** sharp, 0) ** (-1 / sharp);
  for (let i = 0; i < pos.count; i++) {
    way.fromBufferAttribute(pos, i).multiply(reach);
    const cut = edge(CRISP), tender = edge(TENDER) * 1.06;
    soft.set([way.x * tender, way.y * tender, way.z * tender], i * 3);
    pos.setXYZ(i, way.x * cut, way.y * cut, way.z * cut);
    const r = carrotRadius(middle.x + way.x * cut);
    root[i] = Math.hypot(middle.y + way.y * cut - r, middle.z + way.z * cut) / r;
  }
  geo.setAttribute('soft', new THREE.BufferAttribute(soft, 3));
  geo.setAttribute('root', new THREE.BufferAttribute(root, 1));
  // Normals of both shapes, taken from the same triangles.
  geo.computeVertexNormals();
  const crisp = pos.array.slice(), sharp = geo.attributes.normal;
  geo.deleteAttribute('normal');
  pos.array.set(soft);
  geo.computeVertexNormals();
  geo.setAttribute('softNormal', geo.attributes.normal);
  geo.setAttribute('normal', sharp);
  pos.array.set(crisp);
  geo.computeBoundingSphere();
  return { geo, middle, reach };
}

/** Places for pieces of these sizes (half their length) in a round pot: big and small mixed, pushed apart until they lie side by side. */
export function floating(sizes: readonly number[], rim = 0.95) {
  const n = sizes.length;
  const order = sizes.map((_, i) => i).sort((a, b) => hash2(a, 3, 457) - hash2(b, 3, 457));
  const seats = sizes.map(() => ({ x: 0, z: 0 }));
  order.forEach((i, k) => {
    const a = k * 2.4 + 0.5, r = n === 1 ? 0 : 0.76 * Math.sqrt((k + 0.5) / n);
    seats[i] = { x: Math.sin(a) * r, z: Math.cos(a) * r };
  });
  for (let round = n > 60 ? 8 : 40; round--;) {
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      const p = seats[i], q = seats[j], dx = p.x - q.x, dz = p.z - q.z, gap = Math.hypot(dx, dz) || 1e-3;
      const push = (0.86 * (sizes[i] + sizes[j]) - gap) / 2;
      if (push <= 0) continue;
      p.x += dx / gap * push; p.z += dz / gap * push;
      q.x -= dx / gap * push; q.z -= dz / gap * push;
    }
    seats.forEach((p, i) => {
      const far = Math.hypot(p.x, p.z), most = Math.max(0, rim - sizes[i]);
      if (far > most) { p.x *= most / far; p.z *= most / far; }
    });
  }
  return seats;
}
