import type { Stroke } from "./restaurantGame";
import type { BufferGeometry, CanvasTexture } from 'three';
import { rampInto, rgb, smoothFbm2D, smoothTexture, smoothstep, type Rgb, type Texel } from './kitchenScene';

const palette = [
  '#512323', '#762d20', '#9b3820', '#bb4820', '#d86122', '#e9812c',
  '#f9a43a', '#ffc452', '#ffdd75', '#ffed96', '#fff6bf', '#fffde1',
];
const tones = palette.map(rgb);
// Same proportions as the original 128 × 88 map (rx/w and rz/h unchanged), at twice the resolution.
const w = 256, h = 176, rx = 96, rz = 64;
const halfPi = Math.PI / 2;
export const sample:Stroke[]=[-0.6,0,0.6].map(x=>({a:{x:x-0.19,z:-0.615},b:{x:x+0.19,z:0.615}}));
export const scoreLength = 0.615, scoreSlant = 0.19;

/** Unroll the dome from the crown so the texels never pinch at the top.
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

/** Colour at signed groove distance `d` from piecewise stops, blended linearly between them. */
function along(d: number, stops: readonly (readonly [number, Rgb])[], out: Texel) {
  let i = 0;
  while (i < stops.length - 2 && d > stops[i + 1][0]) i++;
  const [a, ca] = stops[i], [b, cb] = stops[i + 1];
  const t = Math.max(0, Math.min(1, (d - a) / (b - a)));
  out.r = ca[0] + (cb[0] - ca[0]) * t;
  out.g = ca[1] + (cb[1] - ca[1]) * t;
  out.b = ca[2] + (cb[2] - ca[2]) * t;
}
// The cut opens onto pale crumb, darkens at its lip, and leaves a light ridge before fading into the crust.
const doughStops = [[-1, rgb('#bd7046')], [-0.02, rgb('#bd7046')], [-0.004, rgb('#92542a')], [0.012, rgb('#92542a')], [0.028, rgb('#ffe4b6')], [1, rgb('#ffe4b6')]] as const;
const toastLip = [[-0.008, tones[2]], [0.014, tones[2]], [0.03, tones[5]], [1, tones[5]]] as const;
/** Beyond this distance a score leaves the texel alone; it fades in from FADE_FROM. */
const REACH = 0.06, FADE_FROM = 0.032;

// Cache the nearest groove per texel. Each new stroke costs one fixed-size pass.
// The maps are edited as pixel buffers and pushed back in one putImageData per stroke.
export function scoreMaps(base:CanvasTexture,raw:CanvasTexture,crust:CanvasTexture) {
  const ctx=(tex:CanvasTexture)=>(tex.image as HTMLCanvasElement).getContext('2d')!;
  const distance=new Float32Array(w*h);
  const dough=ctx(raw), toast=ctx(crust);
  const doughPx=dough.createImageData(w,h), toastPx=toast.createImageData(w,h);
  let basePx: Uint8ClampedArray | null = null;
  const c: Texel = { r:0, g:0, b:0, a:255 };
  return (stroke?:Stroke)=>{
    if (!stroke) {
      distance.fill(Infinity);
      doughPx.data.fill(255);
      basePx ??= ctx(base).getImageData(0,0,w,h).data;
      toastPx.data.set(basePx);
    } else {
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const u=(x+0.5-w/2)/rx,v=(y+0.5-h/2)/rz,r=Math.hypot(u,v);
        if (r>=0.91) continue;
        const k=Math.sin(r*halfPi)/r;
        const d=groove(u*k*1.42,v*k*0.9,stroke)/scoreScale;
        if (d>REACH || d>=distance[y*w+x]) continue;
        distance[y*w+x]=d;
        const fade=1-smoothstep(FADE_FROM,REACH,d), i=(y*w+x)*4;
        along(d,doughStops,c);
        blend(doughPx.data,i,c,fade);
        // Inside the cut the crust shows crumb, two warm tones drifting softly into each other.
        if (d < -0.008) {
          rampInto(c,tones,8+smoothFbm2D(x/10,y/10,4,2)*1.4);
          const into=smoothstep(-0.008,-0.02,d);
          blend(toastPx.data,i,c,fade*into);
          if (into<1) { along(d,toastLip,c); blend(toastPx.data,i,c,fade*(1-into)); }
        } else {
          along(d,toastLip,c);
          blend(toastPx.data,i,c,fade);
        }
      }
    }
    dough.putImageData(doughPx,0,0);
    toast.putImageData(toastPx,0,0);
    raw.needsUpdate=crust.needsUpdate=true;
  };
}

function blend(data: Uint8ClampedArray, i: number, c: Texel, t: number) {
  data[i] += (c.r - data[i]) * t;
  data[i + 1] += (c.g - data[i + 1]) * t;
  data[i + 2] += (c.b - data[i + 2]) * t;
  data[i + 3] = 255;
}

/** Golden crust: continuous palette shading, soft drifting tone and ridge highlights, with no texel blocks or specks. */
export function paintCrust() {
  return smoothTexture(w, h, (x, y, o) => {
    const u = (x + 0.5 - w / 2) / rx, v = (y + 0.5 - h / 2) / rz;
    const r = Math.hypot(u, v);
    if (r >= 1.26) {
      rampInto(o, tones, 0);
      return;
    }
    const k = Math.sin(r * halfPi) / r;
    const px = u * k * 1.42, z = v * k * 0.9, height = Math.cos(r * halfPi);
    const t = z / scoreLength, across = px - t * scoreSlant;
    // Continuous noise over the loaf's own surface, so the pattern keeps its size whatever the map resolution.
    const fleck = (smoothFbm2D(px * 3.2 + 7, z * 3.2 + 3, 74, 3) - 0.5) * 1.5
      + (smoothFbm2D(px * 9 + 1, z * 9 + 5, 65, 2) - 0.5) * 0.55;
    let shade = 1.6 + 6.1 * height - px * 0.7 + fleck;
    if (height > 0.32) {
      for (const [cx, cz, width, depth] of gleams) {
        const dx = (across - cx) / width;
        const dz = (z - cz + 0.04 * dx * dx) / depth;
        const shine = Math.max(0, 1 - (dx * dx + dz * dz) * 0.52);
        shade += shine * shine * (3 - 2 * shine) * 2.85;
      }
    }
    // Underneath, fade smoothly into the darkest tone.
    shade *= 1 - smoothstep(1.1, 1.26, r);
    rampInto(o, tones, shade);
  });
}
