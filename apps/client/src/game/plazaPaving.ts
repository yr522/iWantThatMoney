import type { FieldMapDef } from '@moratorium/shared';
import { groundTexture, pixelTexture } from './fieldTiles';
import { PLAZA_GATES, PLAZA_RADIUS, PLAZA_ROADS } from './plazaPaths';

export const PAVING_SIZE = 48;
const TAU = 2*Math.PI;

// One deterministic ground painting. All the street curbs share a single outline at intersections.
export function plazaPaving(map:FieldMapDef, stone:CanvasImageSource, low:boolean) {
  const canvas=document.createElement('canvas');
  canvas.height=canvas.width=low?1152:2048;
  const c=canvas.getContext('2d')!;
  const scale=canvas.width/PAVING_SIZE;
  c.translate(canvas.width/2,canvas.height/2);
  c.scale(scale,scale);
  c.imageSmoothingEnabled=false;
  let seed=12059;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const pattern=(image:CanvasImageSource,size:number)=>{
    const p=c.createPattern(image,'repeat')!;
    const w=Number((image as HTMLImageElement).width);
    p.setTransform(new DOMMatrix().scale(size/w));
    return p;
  };
  const rock=pattern(stone,9.2);
  const grass=groundTexture('flower_grass');
  c.fillStyle=pattern(grass.image,4.6);
  c.fillRect(-24,-24,48,48);
  grass.dispose();
  c.fillStyle='rgba(213,198,89,.19)';
  c.fillRect(-24,-24,48,48);

  const roads=new Path2D();
  for(const points of PLAZA_ROADS){
    roads.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) roads.lineTo(...points[i]);
  }
  // Widen the doorstep of each building into a little forecourt.
  const pads=new Path2D();
  for(const p of map.props){
    if(!p.id.startsWith('bld-') && p.id!=='obj-market-stall')continue;
    const w=p.height*p.aspect*0.43;
    pads.moveTo(p.x-w+0.8,p.z+0.47);pads.lineTo(p.x+w-0.8,p.z+0.47);
  }
  for(const g of PLAZA_GATES){
    pads.moveTo(g.x-0.74,g.z);pads.lineTo(g.x+0.74,g.z);
  }
  c.lineJoin=c.lineCap='round';
  const borders:[number,string|CanvasPattern][]=[
    [0.52,'#49603a'],[0.4,'#775740'],[0.32,'#eed8ac'],[0.18,'#ab8865'],[0.09,'#786558'],[0,rock],
  ];
  for(const [edge,color] of borders){
    c.strokeStyle=color;
    c.lineWidth=3.36+edge*2;c.stroke(pads);
    c.lineWidth=2.8+edge*2;c.stroke(roads);
  }
  // Two quiet terraces off the south promenade, left clear for player gatherings.
  for (const s of [-1,1]) {
    const x=10.35*s;
    c.save();
    c.translate(x,14);
    c.beginPath();c.roundRect(-6.4,-3.3,12.8,6.6,2.6);
    c.fillStyle=rock;c.fill();
    for(const [w,color] of borders){
      if(w===0)continue;
      c.strokeStyle=color;c.lineWidth=w*1.22;c.stroke();
    }
    c.clip();
    for(let j=-4;j<4;j++)for(let k=-7;k<7;k++){
      c.fillStyle=(k+j)%2?'#45649c47':'#fff6df77';
      c.fillRect(k,j,.98,.98);
    }
    c.restore();
  }
  c.lineJoin='miter';
  const circle=(r:number,fill:string|CanvasPattern)=>{
    c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=fill;c.fill();
  };
  const line=(r:number,width:number,color:string)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  };
  const ring=(r:number,width:number,n:number,palette:string[],offset=0)=>{
    const step=TAU/n;
    for(let i=0;i<n;i++){
      const a=(i+offset)*step;
      c.beginPath();c.arc(0,0,r,a,a+step);c.arc(0,0,r-width,a+step,a,true);c.closePath();
      c.fillStyle=palette[Math.floor(rand()*palette.length)];c.fill();
      c.lineWidth=.025;c.strokeStyle='#806955';c.stroke();
      c.beginPath();c.arc(0,0,r-.03,a+.01,a+step-.01);c.lineWidth=.03;c.strokeStyle='#ffefc5a1';c.stroke();
    }
  };
  const jewel=(r:number,w:number,h:number,fill:string)=>{
    c.beginPath();c.moveTo(r-h,0);c.lineTo(r,-w);c.lineTo(r+h,0);c.lineTo(r,w);c.closePath();
    c.fillStyle=fill;c.fill();c.strokeStyle='#8f6041';c.lineWidth=.026;c.stroke();
  };
  const sand=['#d8c1a4','#e4cbaa','#f4dfbe','#e4ceb4','#d4bca2','#efd6b2'];
  const blue=['#536986','#748799','#788ca8','#647a99'];
  const r=PLAZA_RADIUS;
  circle(r+.07,'#83694b');
  circle(r,rock);
  ring(r,.35,56,sand);
  ring(5.9,.24,96,blue);
  line(5.61,.07,'#b08249');
  line(5.56,.035,'#ffe6a3');
  // A pale compass rose set into concentric courses of hand-sized pavers.
  for(let i=0;i<7;i++) ring(5.52-i*.44,.44,64-i*4,sand,(i%2)*.5);
  ring(2.44,.31,32,blue);
  ring(2.13,.42,26,sand);
  for(const rad of [2.08,2.47]){line(rad,.1,'#926039');line(rad,.058,'#eabd68');}
  for(let i=0;i<32;i++){
    c.rotate(TAU/32);
    if(i%4===0){
      const l=i%8===0?5.44:4.64;
      for(const s of [-1,1]){
        c.beginPath();c.moveTo(2.55,0);c.lineTo(2.86,s*.35);c.lineTo(l,0);c.closePath();
        c.fillStyle=s===1?'#7187a3':'#a6b3bd';c.fill();c.lineWidth=.036;c.strokeStyle='#976d46';c.stroke();
      }
      jewel(2.85,.116,.24,'#ffdc8b');
      jewel(5.78,.25,.22,'#f0c269');
    } else if(i%2===0) jewel(2.83,.12,.28,'#e8ae5d');
    else jewel(5.78,.07,.074,'#f7d286');
  }
  c.globalAlpha=.22;circle(5.53,rock);c.globalAlpha=1;
  // Chips, tiny fallen petals and contact shadows are baked, never animated meshes.
  for(let i=0;i<4900;i++){
    const x=rand()*46-23,z=rand()*46-23;
    c.fillStyle=i%2?'#653b212b':'#fff5c942';
    c.fillRect(x,z,.03+rand()*.085,.032+rand()*.028);
  }
  function shade(x:number,z:number,a:number,b:number){
    c.save();c.translate(x,z);c.scale(a,b);
    const g=c.createRadialGradient(0,0,.08,0,0,1);
    g.addColorStop(0,'#3a221574');g.addColorStop(.65,'#3a221536');g.addColorStop(1,'#3a221500');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  for(const prop of map.props) if(prop.shadowRx && prop.shadowRz) shade(prop.x,prop.z,prop.shadowRx*1.18,prop.shadowRz);
  shade(.08,.03,2.23,2.18);
  return pixelTexture(canvas);
}
