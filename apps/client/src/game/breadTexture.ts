import type { Stroke } from "./restaurantGame";
import type { BufferGeometry, CanvasTexture } from 'three';
import { hash2 } from './fieldTiles';
import { dots } from './kitchenScene';

const palette = [
  '#512323', '#762d20', '#9b3820', '#bb4820', '#d86122', '#e9812c',
  '#f9a43a', '#ffc452', '#ffdd75', '#ffed96', '#fff6bf', '#fffde1',
];
const w = 128, h = 88, rx = 48, rz = 32;
const halfPi = Math.PI / 2;
export const sample:Stroke[]=[-0.6,0,0.6].map(x=>({a:{x:x-0.19,z:-0.615},b:{x:x+0.19,z:0.615}}));
export const scoreLength = 0.615, scoreSlant = 0.19;

/** Unroll the dome from the crown so the pixels never pinch at the top.
 * Both the loaf and the raised cuts sample the same glaze. */
export function crustUV(geo: BufferGeometry, i: number, x: number, y: number, z: number) {
  const r = Math.hypot(x, z);
  const k = r > 1e-6 ? Math.atan2(r, y) / (halfPi * r) : 0;
  geo.attributes.uv.setXY(i, 0.5 + x * k * rx / w, 0.5 - z * k * rz / h);
}

// Highlights follow the four plump ridges between the diagonal cuts.
const gleams = [
  [-0.94, 0.29, 0.21, 0.135], [-0.33, 0.37, 0.21, 0.155],
  [0.27, 0.38, 0.205, 0.135], [0.84, 0.27, 0.166, 0.11],
];

const scoreScale=0.8;
export function groove(x:number,z:number,{a,b}:Stroke) {
  const dx=b.x-a.x, dz=b.z-a.z;
  const q=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
  const thickness=scoreScale*0.09*Math.min(1, Math.hypot(dx,dz)*1.6);
  return Math.hypot(x-a.x-dx*q,z-a.z-dz*q)-thickness*4*q*(1-q);
}

// Cache the nearest groove per texel. Each new stroke costs one fixed-size pass.
export function scoreMaps(base:CanvasTexture,raw:CanvasTexture,crust:CanvasTexture) {
  const ctx=(tex:CanvasTexture)=>(tex.image as HTMLCanvasElement).getContext('2d')!;
  const distance=new Float32Array(w*h);
  const dough=ctx(raw), toast=ctx(crust);
  return (stroke?:Stroke)=>{
    if (!stroke) {
      distance.fill(Infinity);
      dough.fillStyle='#ffffff';
      dough.fillRect(0,0,w,h);
      toast.drawImage(base.image as HTMLCanvasElement,0,0);
    } else {
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const u=(x+0.5-w/2)/rx,v=(y+0.5-h/2)/rz,r=Math.hypot(u,v);
        if (r>=0.91) continue;
        const k=Math.sin(r*halfPi)/r;
        const d=groove(u*k*1.42,v*k*0.9,stroke)/scoreScale;
        if (d>0.04 || d>=distance[y*w+x]) continue;
        distance[y*w+x]=d;
        dough.fillStyle=d<-0.012?'#bd7046':d<0.018?'#92542a':'#ffe4b6';
        toast.fillStyle=d<-0.012?palette[hash2(x,y,4)>0.55?9:8]:d<0.02?palette[2]:palette[5];
        dough.fillRect(x,y,1,1);
        toast.fillRect(x,y,1,1);
      }
    }
    raw.needsUpdate=crust.needsUpdate=true;
  };
}

export function paintCrust() {
  return dots(w, h, (x, y) => {
    const u = (x + 0.5 - w / 2) / rx, v = (y + 0.5 - h / 2) / rz;
    const r = Math.hypot(u, v);
    if (r >= 1.26) return palette[0];
    const k = Math.sin(r * halfPi) / r;
    const px = u * k * 1.42, z = v * k * 0.9, height = Math.cos(r * halfPi);
    const t = z / scoreLength, across = px - t * scoreSlant;
    const grain = hash2(x, y, 134);
    const fleck = (hash2(x >> 1, y >> 1, 74) - 0.5) * 0.72
      + (hash2(Math.floor(x / 5), Math.floor(y / 3), 65) - 0.5) * 0.74
      + (grain - 0.5) * 0.36;
    let shade = 1.6 + 6.1 * height - px * 0.7 + fleck;
    if (height > 0.32) {
      for (const [cx, cz, width, depth] of gleams) {
        const dx = (across - cx) / width;
        const dz = (z - cz + 0.04 * dx * dx) / depth;
        const shine = Math.max(0, 1 - (dx * dx + dz * dz) * 0.52);
        shade += shine * 2.85;
        if (shine > 0.54 && grain > 0.84) shade = 11;
      }
    }
    if (grain < 0.021) shade -= 1.15;
    return palette[Math.min(palette.length - 1, Math.max(0, Math.round(shade)))];
  });
}
