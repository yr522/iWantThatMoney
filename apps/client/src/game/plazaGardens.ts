import { PLAZA_FIXTURES } from '@moratorium/shared';
import * as THREE from 'three';
import { PLAZA_GATES } from './plazaPaths';
import { shadowMatrix, type FieldShadows } from './fieldShadows';
import { PlazaStone } from './plazaStone';
import type { TownLight } from './townLight';
import { MIRROR_LAYER } from './planarMirror';

const COMMON='./assets/maps/life-common/';
const TOWN='./assets/maps/town/';
const trees=COMMON+'oak.webp', evergreen=COMMON+'conifer.webp', bush=COMMON+'bush.webp';
const flowers=COMMON+'blossom.webp', roses=TOWN+'rep-bush.webp', bench='./assets/maps/solaris_farm/bench.webp';
const boulder=COMMON+'rock_pile.webp', crate='./assets/maps/solaris_ranch/bales.webp';
const birch=COMMON+'birch.webp', railing=TOWN+'rep-fence.webp';
export const GARDEN_ART=[trees,evergreen,bush,flowers,roses,bench,boulder,crate,birch,railing];

type Plant = [number,number,number,number]; // x, z, width, height
function gardens(){
  const groups=new Map<string,Plant[]>();
  const put=(url:string,...item:Plant)=>{
    const group=groups.get(url)??[];
    group.push(item);groups.set(url,group);
  };
  let seed=788;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const flowerBed=(x:number,z:number,w:number)=>{
    put(roses,x,z,w,w*.269);
    for(let i=-1;i<=1;i++){
      const h=.5+rand()*.23;
      put(flowers,x+i*w*.32,z+.15+rand()*.16,h*1.22,h);
    }
  };
  // The deep canopy, parapets and big trunks are beyond the walk limit.
  for(let i=-7;i<=7;i++){
    const h=7+rand()*6;
    put(i%2?trees:evergreen,i*4.75,-27-rand()*3,h*(i%2?1:.63),h);
  }
  for(const s of [-1,1]){
    for(let j=0;j<13;j++){
      const h=6.5+rand()*4;
      const z=-22+j*3.8;
      put(j%3?trees:evergreen,s*(26+rand()*2.2),z,h*(j%3?.97:.68),h);
      put(bush,s*22.8,z,4,2.44);
      put(roses,s*22.22,z+.4,4.2,1.15);
    }
    for(let j=0;j<6;j++){
      put(bush,s*(1.96+j*4),-23.8,5.2,2+rand()*.5);
      put(roses,s*(1.96+j*4),-22.26,4.4,1.22);
      put(bush,s*(1.96+j*4),22.65,4.8,1.6);
    }
    // Frame the north avenue around the guild and tailor.
    flowerBed(s*6.52,-15.65,4.3);
    flowerBed(s*11.8,-8.19,3.42);
    flowerBed(s*2.68,-17.38,2.02);
    put(bush,s*2.9,-17.66,2,1.42);
    // Low island beds and an open area for gathering south of the square.
    flowerBed(s*7.72,-2.43,3.26);
    flowerBed(s*6.61,-3.25,2.82);
    put(bush,s*8.2,-3.29,2.8,1.46);
    put(bush,s*7.24,-3.77,2.2,1.13);
    flowerBed(s*7.55,2.7,2.33);
    flowerBed(s*17.93,7.81,3.6);
    flowerBed(s*18.92,-4.91,3.32);
    for(let j=0;j<3;j++){
      flowerBed(s*(5.1+j*5.1),18.63+j*.74,3.85);
      flowerBed(s*(5.1+j*5.1),10.8,3.24);
    }
    put(roses,s*3.7,11.45,2.91,.86);
    put(roses,s*3.6,14.43,2.5,.67);
  }
  const art={bench,oak:trees,birch,pine:evergreen,rail:railing};
  for(const f of PLAZA_FIXTURES)put(art[f.kind],f.x,f.z,f.width,f.height);
  for(const gate of PLAZA_GATES){
    for(const s of [-1,1]){
      const x=gate.x+2.36*s,z=gate.z+.24;
      switch(gate.destination){
        case 'solaris_mine': put(boulder,x,z,1.85,1.56);break;
        case 'solaris_lumber': put(evergreen,x,z-.67,2.7,4.5);put(bush,x,z,1.47,1.04);break;
        case 'solaris_ranch': put(crate,x,z,1.6,1.4);break;
        default: flowerBed(x,z,1.82);
      }
    }
  }
  return groups;
}

// Colonnaded retaining wall and the city's blue tiled watchtowers. One copy per wall/tower style.
function parapet(){
  const s=new PlazaStone();
  const box=(w:number,h:number,d:number,x:number,y:number,color:number,z=0)=>
    s.part(new THREE.BoxGeometry(w,h,d).translate(x,y,z),color);
  box(4,.97,.46,0,.47,0xa78774);
  box(4,.19,.66,0,.1,0xfbe3ba);
  box(4,.2,.68,0,1,0xffe6bd);
  for(const x of [-1.5,-.5,.5,1.5]){
    box(.93,.67,.49,x,.54,0xf5d7b5);
    box(.68,.45,.52,x,.55,0xb79884);
    box(.54,.36,.55,x,.52,0xddc6ac);
  }
  box(.52,1.54,.72,1.75,.77,0xe4c8aa);
  box(.7,.19,.84,1.75,1.53,0xffefcf);
  s.part(new THREE.OctahedronGeometry(.25).translate(1.75,1.84,0),0xffb737,.65);
  return s.geometry();
}

function watchtower(){
  const s=new PlazaStone();
  const tier=(r:number,top:number,h:number,y:number,tint:number)=>s.part(
    new THREE.CylinderGeometry(top,r,h,12).toNonIndexed().rotateY(Math.PI/12).translate(0,y+h/2,0),tint);
  tier(2,1.69,6.85,0,0xeedbc1);
  for(let j=0;j<4;j++)tier(2-j*.07,2-j*.07,.17,.6+1.41*j,0xc49b76);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    s.part(new THREE.BoxGeometry(.42,1.13,.29).translate(0,5.56,1.65).rotateY(a),0x513c43);
    s.part(new THREE.BoxGeometry(.26,.91,.31).translate(0,5.56,1.65).rotateY(a),0xfdb855);
    s.part(new THREE.BoxGeometry(.55,.12,.56).translate(0,4.99,1.65).rotateY(a),0xffe9c3);
  }
  tier(1.82,2.1,.44,6.51,0xd69e57);
  for(let j=0;j<8;j++){
    const r=2.32-j*.27;
    tier(r,r-.355,.54,6.95+j*.49,j%2?0x4267a5:0x2f5392);
    tier(r,r,.08,6.95+j*.49,0x22355c);
    // Raised seams keep the roofs readable at the low camera angle.
    for(let k=0;k<12;k++){
      s.part(new THREE.BoxGeometry(.038,.59,.053).rotateX(-.56)
        .translate(0,7.21+j*.49,r-.16).rotateY((k+.5)*Math.PI/6),0x6d8ac3);
    }
  }
  tier(.25,.035,1.18,10.65,0xeeaa39);
  s.part(new THREE.OctahedronGeometry(.28).translate(0,11.68,0),0xffd970,.6);
  return s.geometry();
}

// Embroidered banners hang from the lamp arms on the main avenues.
function banner(){
  const s=new PlazaStone();
  s.part(new THREE.CylinderGeometry(.026,.026,1.15,8).rotateZ(Math.PI/2).translate(0,1.4,0),0x94542e);
  for(const sign of [-1,1]){
    s.part(new THREE.OctahedronGeometry(.075).translate(.58*sign,1.4,0),0xffbf50,.6);
  }
  for(const [w,top,low,col,z] of [
    [.41,1.38,.02,0xffb733,0],[.357,1.35,.108,0x3656a4,.008],[.296,1.31,.205,0x233f8c,.013],
  ]){
    const v=new THREE.Shape();
    v.moveTo(-w,top);v.lineTo(w,top);v.lineTo(w,low+.24);v.lineTo(0,low);v.lineTo(-w,low+.24);
    s.part(new THREE.ShapeGeometry(v).translate(0,0,z),col);
  }
  s.part(new THREE.OctahedronGeometry(1).scale(.093,.37,.064).translate(0,.84,.042),0xffdc65,.7);
  s.part(new THREE.OctahedronGeometry(1).scale(.238,.084,.068).translate(0,.84,.042),0xffdc65,.7);
  s.part(new THREE.TorusGeometry(.146,.014,4,16).translate(0,.84,.035),0xffdc65,.35);
  return s.geometry();
}

export function addPlazaGardens(scene:THREE.Scene,town:TownLight,plane:THREE.PlaneGeometry,
  textures:Map<string,THREE.Texture>,shadows:FieldShadows|null){
  const items:THREE.InstancedMesh[]=[];
  const materials=new Set<THREE.Material>();
  const matrix=new THREE.Matrix4();
  function instances(g:THREE.BufferGeometry,m:THREE.Material,n:number,reflect=false){
    const mesh=new THREE.InstancedMesh(g,m,n);
    if(reflect)mesh.layers.enable(MIRROR_LAYER);
    items.push(mesh);
    scene.add(mesh);
    return mesh;
  }
  for(const [url,plants] of gardens()){
    const tex=textures.get(url);
    if(!tex)continue;
    const sway=(url===trees || url===birch || url===flowers) ? .024 : 0;
    const mat=town.patch(new THREE.MeshBasicMaterial({map:tex,alphaTest:.4,side:THREE.DoubleSide}),{sway,cutaway:true});
    materials.add(mat);
    const group=instances(plane,mat,plants.length,true);
    const shadow=shadows?instances(plane,shadows.material(tex),plants.length):null;
    plants.forEach(([x,z,width,h],i)=>{
      group.setMatrixAt(i,matrix.makeScale(width,h,1).setPosition(x,0,z));
      if(shadow)shadow.setMatrixAt(i,shadowMatrix(matrix,width,h,x,z,{y:0,slopeX:0,slopeZ:0}));
    });
  }
  const frame=town.patch(new THREE.MeshBasicMaterial({vertexColors:true}),{cutaway:true,windows:true});
  materials.add(frame);
  const wall=parapet(), tower=watchtower(), flag=banner();
  const flags=instances(flag,frame,4);
  for(let i=0;i<4;i++) {
    flags.setMatrixAt(i,matrix.makeTranslation((i%2?1:-1)*(i<2?4.72:9.72),1.09,i<2?-5.47:2.23));
  }
  const walls=instances(wall,frame,48);
  const towers=instances(tower,frame,6);
  for(let s=0;s<4;s++){
    for(let k=0;k<12;k++){
      matrix.makeRotationY(s*Math.PI/2);
      matrix.setPosition(new THREE.Vector3(k*4-22,0,-23.6).applyMatrix4(matrix));
      walls.setMatrixAt(s*12+k,matrix);
    }
  }
  for(let i=0;i<6;i++)towers.setMatrixAt(i,matrix.makeTranslation((i%2?1:-1)*(i<2?8.9:24.7),0,i<4?-25.2:10.6));
  return {dispose(){
    for(const obj of items){obj.removeFromParent();obj.dispose();}
    for(const m of materials)m.dispose();
    wall.dispose();tower.dispose();flag.dispose();
  }};
}
