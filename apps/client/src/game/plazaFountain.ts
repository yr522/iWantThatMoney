import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowTexture } from './fieldFloors';
import { createWaterfallTexture } from './fishingVisuals';
import type { GraphicsPreset } from './graphicsQuality';
import { MIRROR_LAYER, PlanarMirror } from './planarMirror';
import { ONCE_PER_PIXEL } from './fieldShadows';
import { PlazaStone } from './plazaStone';
import type { TownLight } from './townLight';

const TAU=Math.PI*2;
const IVORY=0xffe9c6, STONE=0xe6c49a, RECESS=0x906248, BRASS=0xf5a731, GOLD=0xffd663, BLUE=0x244b89;
const WATER_Y=.59;
const Z_SCALE=.78; // The original collision footprint measures 3.2 × 2.3 metres.

function masonry(){
  const stone=new PlazaStone();
  function drum(bottom:number,top:number,y:number,h:number,color:number){
    const shape=new THREE.CylinderGeometry(top,bottom,h,32).translate(0,y+h*.5,0);
    stone.part(shape,color,(color===BRASS||color===GOLD) ? .68 : .05);
  }
  function rim(r:number,y:number,w:number,color:number){
    stone.part(new THREE.TorusGeometry(r,w,6,48).rotateX(Math.PI/2).translate(0,y,0),color,.68);
  }
  function blocks(n:number,r:number,y:number,h:number,color:number){
    for(let j=0;j<n;j++){
      const start=(j-.5)*TAU/n+.006;
      const piece=new THREE.CylinderGeometry(r,r,h,4,1,true,start,TAU/n-.012);
      stone.part(piece.translate(0,y,0),j%3===1?color:IVORY);
    }
  }
  // Alternating shadow courses and bevels, with individually jointed facing stones.
  drum(1.79,1.79,.005,.092,RECESS);
  drum(1.79,1.72,.097,.075,IVORY);
  drum(1.66,1.66,.17,.085,STONE);
  drum(1.58,1.58,.25,.255,RECESS);
  blocks(24,1.598,.379,.227,STONE);
  rim(1.604,.25,.028,BRASS);
  drum(1.61,1.71,.502,.08,STONE);
  drum(1.67,1.62,.581,.006,BLUE);
  rim(1.618,.616,.1,IVORY);
  rim(1.514,.61,.022,GOLD);
  rim(1.714,.59,.02,BRASS);
  for(let i=0;i<16;i++){
    const t=i*TAU/16;
    if(i%2===0){
      stone.part(new THREE.BoxGeometry(.34,.43,.125).translate(0,.377,1.625).rotateY(t),BRASS,.44);
      stone.part(new THREE.BoxGeometry(.28,.38,.13).translate(0,.377,1.632).rotateY(t),BLUE);
    }
    if(i%2){
      stone.part(new THREE.BoxGeometry(.42,.022,.04).translate(0,.377,1.593).rotateY(t),BRASS,.4);
      stone.part(new THREE.OctahedronGeometry(1).scale(.122,.166,.046).translate(0,.377,1.599).rotateY(t),RECESS);
    }
    stone.part(new THREE.OctahedronGeometry(1).scale(.097,.145,.066).translate(0,.377,i%2?1.59:1.705).rotateY(t),GOLD,.85);
  }
  // A fluted stem supports the upper pool.
  drum(.54,.47,.588,.11,IVORY);
  drum(.45,.34,.696,.105,BRASS);
  drum(.33,.32,.8,.49,BLUE);
  for(let i=0;i<8;i++){
    stone.part(new THREE.CylinderGeometry(.06,.082,.5,7).translate(0,1.05,.335).rotateY(i*TAU/8),IVORY);
  }
  rim(.39,1.21,.054,GOLD);
  drum(.4,.68,1.23,.16,IVORY);
  drum(.68,.82,1.39,.075,STONE);
  drum(.817,.817,1.465,.135,RECESS);
  blocks(16,.827,1.53,.117,STONE);
  rim(.814,1.465,.026,BRASS);
  rim(.817,1.614,.072,IVORY);
  rim(.881,1.59,.022,GOLD);
  drum(.28,.21,1.595,.22,IVORY);
  rim(.235,1.785,.056,BRASS);
  drum(.215,.12,1.82,.34,BLUE);
  rim(.156,2.105,.046,GOLD);
  drum(.14,.3,2.13,.13,BRASS);
  return stone.geometry().scale(1,1,Z_SCALE);
}

// A sun suspended in a pair of brass orbits. Only the armillary turns.
function sunDial(){
  const dial=new PlazaStone();
  dial.part(new THREE.SphereGeometry(.315,20,12),GOLD,1.35);
  dial.part(new THREE.TorusGeometry(.54,.035,6,40),BRASS,.9);
  dial.part(new THREE.TorusGeometry(.58,.021,6,40).rotateY(1.12).rotateZ(-.48),GOLD,.8);
  for(let k=0;k<12;k++){
    const r=k%3===0?.305:.198;
    dial.part(new THREE.OctahedronGeometry(1).scale(.079,r,.076).translate(0,.54,0).rotateZ(TAU*k/12),GOLD,1);
  }
  for(const s of [-1,1]) dial.part(new THREE.SphereGeometry(.077,8,6).translate(s*.526,.12*s,0),0x69dffe,.9);
  return dial.geometry();
}

function falls() {
  const flows:THREE.BufferGeometry[]=[];
  for(let i=0;i<8;i++){
    const a=(i+.5)*TAU/8;
    const path=new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0,1.62,.72),new THREE.Vector3(0,2.05,1.21),new THREE.Vector3(0,.58,1.26));
    const tube=new THREE.TubeGeometry(path,18,.089,8);
    const {uv}=tube.attributes;
    for(let j=0;j<uv.count;j++) uv.setXY(j,uv.getY(j)*.32+i*.13,1-uv.getX(j)*.83+i*.43);
    flows.push(tube.scale(1.42,1,1).rotateY(a));
  }
  const g=mergeGeometries(flows).scale(1,1,Z_SCALE);
  flows.forEach(f=>f.dispose());
  return g;
}

export class PlazaFountain {
  private readonly root=new THREE.Group();
  private readonly dial:THREE.Mesh;
  private readonly sheet=createWaterfallTexture();
  private readonly halo:THREE.Sprite;
  private readonly spray:THREE.BufferAttribute;
  private readonly ripples:THREE.InstancedMesh;
  private readonly wave=new THREE.Matrix4();
  private readonly shadow?:THREE.MeshBasicMaterial;
  private dialShadow?:THREE.Mesh;
  private readonly projection=new THREE.Matrix4().set(1,.52,0,0, 0,0,0,.019, 0,-.62,1,0, 0,0,0,1);
  private readonly mirror:PlanarMirror|null;
  private readonly owned=new Set<{dispose():void}>();

  constructor(private readonly scene:THREE.Scene,renderer:THREE.WebGLRenderer,town:TownLight,preset:GraphicsPreset){
    const root=this.root;
    this.mirror=preset.mirror?new PlanarMirror(renderer,{
      y:WATER_Y,bounds:{minX:-1.57,maxX:1.57,minZ:-1.23,maxZ:1.23},spread:.065,
    },preset.mirror):null;
    this.resize(renderer.domElement.width,renderer.domElement.height);
    const mesh=(g:THREE.BufferGeometry,m:THREE.Material,reflect=true)=>{
      const obj=new THREE.Mesh(g,m);
      this.owned.add(g);this.owned.add(m);
      if(reflect)obj.layers.enable(MIRROR_LAYER);
      root.add(obj);
      return obj;
    };
    const relief=town.patch(new THREE.MeshBasicMaterial({vertexColors:true}),{cutaway:true});
    const stone=mesh(masonry(),relief);
    this.dial=mesh(sunDial(),town.patch(new THREE.MeshBasicMaterial({vertexColors:true}),{cutaway:true,glow:.48}));
    const light=glowTexture(64,64,(x,y)=>Math.max(0,1-2*Math.hypot(x-.5,y-.5))**2);
    const glow=new THREE.SpriteMaterial({map:light,blending:THREE.AdditiveBlending,color:0xffb940,depthWrite:false});
    this.halo=new THREE.Sprite(glow);
    this.halo.scale.setScalar(2.4);
    root.add(this.halo);
    this.owned.add(light);this.owned.add(glow);
    if(preset.shadows){
      const shade=this.shadow=new THREE.MeshBasicMaterial({
        ...ONCE_PER_PIXEL,side:THREE.DoubleSide,forceSinglePass:true,color:0x000000,
        transparent:true,opacity:.32,depthWrite:false,
      });
      const base=mesh(stone.geometry,shade,false);
      base.matrixAutoUpdate=false;
      base.matrix.copy(this.projection);
      this.dialShadow=mesh(this.dial.geometry,shade,false);
      this.dialShadow.matrixAutoUpdate=false;
    }
    const pool=(r:number,y:number)=>new THREE.CircleGeometry(r,48).rotateX(-Math.PI/2).scale(1,1,Z_SCALE).translate(0,y,0);
    const water=town.basin(this.mirror);
    water.side=THREE.FrontSide;
    mesh(pool(1.57,WATER_Y+.009),water,false);
    const upper=town.basin(null);
    upper.side=THREE.FrontSide;
    mesh(pool(.805,1.627),upper,false);
    const flow=town.patch(new THREE.MeshBasicMaterial({map:this.sheet,transparent:true,opacity:.9}),{glow:.17,cutaway:true});
    mesh(falls(),flow).renderOrder=2;
    const ring=new THREE.RingGeometry(.85,1,16).rotateX(-Math.PI/2);
    const foam=new THREE.MeshBasicMaterial({color:0xe1ffff,opacity:.76,transparent:true,depthWrite:false});
    this.ripples=new THREE.InstancedMesh(ring,foam,16);
    this.ripples.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ripples.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,WATER_Y,0),1.7);
    this.ripples.renderOrder=1;
    this.owned.add(this.ripples);this.owned.add(foam);this.owned.add(ring);
    root.add(this.ripples);
    const spray=new THREE.BufferGeometry();
    this.spray=new THREE.BufferAttribute(new Float32Array(Math.round(16*preset.particles)*8*3),3).setUsage(THREE.DynamicDrawUsage);
    spray.setAttribute('position',this.spray);
    spray.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.77,0),1.7);
    const mist=new THREE.PointsMaterial({color:0xdeffff,size:.065,transparent:true,opacity:.88,depthWrite:false});
    const drops=new THREE.Points(spray,mist);
    drops.renderOrder=3;
    root.add(drops);this.owned.add(mist);this.owned.add(spray);
    scene.add(root);
  }

  resize(w:number,h:number){this.mirror?.resize(w,h);}
  reflect(camera:THREE.PerspectiveCamera){
    this.mirror?.render(this.scene,camera);
  }

  update(time:number,shadow:number){
    this.dial.position.y=3.085+.048*Math.sin(time*1.65);
    this.halo.position.copy(this.dial.position);
    this.halo.material.opacity=.35+.58*(1-shadow)+.05*Math.sin(time*2);
    this.dial.rotation.set(.06*Math.cos(time),.18*Math.sin(time*.7),time*.12);
    if(this.shadow && this.dialShadow){
      this.shadow.opacity=shadow*.36;
      this.dial.updateMatrix();
      this.dialShadow.matrix.multiplyMatrices(this.projection,this.dial.matrix);
      this.dialShadow.matrixWorldNeedsUpdate=true;
    }
    for(let i=0;i<16;i++){
      const a=(i+.5)*TAU/8;
      const t=(time*1.65+(i%8)*.31+Math.floor(i/8)*.5)%1;
      const radius=.085+t*.164;
      this.wave.makeScale(radius,1,radius*Z_SCALE);
      this.wave.setPosition(1.26*Math.sin(a),WATER_Y+.016,Z_SCALE*1.26*Math.cos(a));
      this.ripples.setMatrixAt(i,this.wave);
    }
    this.ripples.instanceMatrix.needsUpdate=true;
    if(this.sheet)this.sheet.offset.y=time*.92%1;
    for(let i=0;i<this.spray.count;i++){
      const t=(time*(1.8+(i%5)*.24)+i*.618)%1;
      const angle=(i%8+.5)*TAU/8;
      const r=1.26+(.07+t*.2)*Math.cos(i*2.21);
      const a=angle+(.045+t*.108)*Math.sin(i*2.21);
      this.spray.setXYZ(i,r*Math.sin(a),WATER_Y+.02+4*t*(1-t)*(.053+(i%7)*.034),Z_SCALE*r*Math.cos(a));
    }
    this.spray.needsUpdate=true;
  }

  dispose(){
    this.root.removeFromParent();
    this.mirror?.dispose();
    this.sheet?.dispose();
    for(const resource of this.owned)resource.dispose();
  }
}
