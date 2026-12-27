import * as THREE from 'three';
import { ingredient, split, pieceGeometry } from './kitchenCuts';
import { KitchenScene, SHOTS, clamp01, dots, mottled } from './kitchenScene';
import { hash2 } from './fieldTiles';
import { Cooking, GOLD, SHAKER, TAU, cookingHeat, vertical, type Stroke } from './restaurantGame';
import { crustUV, paintCrust, groove, sample, scoreMaps } from './breadTexture';

const V = THREE.Vector3;
const footRadius = 0.56, boardSurface = 0.19;
const prep = { pos: new V(0, 5.5, 6), look: new V(0, 0.6, 0) };
const ovenView = { pos: new V(0, 2.6, 7.8), look: new V(0, 0.83, 0) };
// A little steeper than the dairy's result view, so the scores on the loaf and the stew itself can be seen.
const served = { pos: new V(0, 5, 4.5), look: new V(0, 0.45, 0) };
const menuView = { pos: new V(0, 3.9, 5.9), look: new V(0, 0.7, 0) };
const milk = new THREE.Color('#fff0c6');
// Seen from above, a tall dish looks set back on its board, so the finished one stands a little towards the player.
const servedForward = 0.6;
function brown(material: THREE.MeshLambertMaterial, amount: number, burn=0) {
  // Fade the lit dough into the painted glaze as the heat rises.
  material.color.copy(milk).multiplyScalar(1 - amount);
  material.emissive.setScalar(amount);
  material.userData.burn.value=burn;
}
/** Salt clumps: how many can fall at once, grains in each, and the broth they melt into. */
const SALT_CLUMPS = 6, SALT_GRAINS = 12, BROTH_TOP = 1.18, SALT_FALL = 9;
const shakerStand = new V(SHAKER.home.x, 0, 0.35);
const here = (object: THREE.Object3D, x: number, y: number, z: number) => {
  object.position.set(x, y, z);
  return object;
};

/** Scenes are mounted once per restaurant visit. Only the sliced ingredients are rebuilt when a cut is made. */
export class RestaurantScene extends KitchenScene {
  private readonly tip = new V();
  private readonly axis = new V();
  private readonly boardTop = this.board();
  private readonly stacked = window.matchMedia('(max-width:640px) and (orientation:portrait)');
  private readonly flour = this.flourWell();
  private readonly puddle = new THREE.Mesh(this.own(new THREE.CircleGeometry(0.53, 32)), this.own(new THREE.MeshBasicMaterial({ color: '#fff' })));
  private readonly jug = this.buildJug();
  private readonly stream = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.082, 0.068, 1, 10)), this.own(new THREE.MeshBasicMaterial({ color: '#fffdf2' })));
  private readonly baseCrust=this.own(paintCrust());
  private readonly crust=this.own(paintCrust());
  private readonly dough=this.own(paintCrust());
  private readonly drawScore=scoreMaps(this.baseCrust,this.dough,this.crust);
  private readonly line=new THREE.Line(this.own(new THREE.BufferGeometry().setFromPoints([new V(),new V()])),this.own(new THREE.LineBasicMaterial({color:'#fff9a6',depthTest:false,transparent:true})));
  private readonly loaf = this.bread();
  private readonly oven = this.brickOven();
  private readonly pot = this.buildPot();
  private readonly spoon = this.buildSpoon();
  private readonly stock = this.own(dots(64,64,(x,y)=>{
    const r=Math.hypot(x-32,y-32);
    if (r>30) return '#b97536';
    if (hash2(x,y,444)>0.985 || Math.abs(r+Math.sin(x*0.32)-23)<0.48) return '#fff4bd';
    return hash2(x>>2,y>>2,445)>0.55?'#e7b667':'#edbf72';
  }));
  private readonly soup = this.broth();
  private readonly bowls=[this.bowl(-1),this.bowl(1)];
  private readonly served=this.broth();
  private readonly platedLoaf=this.bread();
  private readonly peel=this.block(3.06,0.1,2.06,this.toonMaterial({map:this.own(dots(48,48,mottled(['#a95c27','#bd7134','#d28641'],4,14)))}));
  private readonly breadPlate = this.board();
  private readonly soupPlate = this.board();
  private readonly shaker = this.buildShaker();
  private readonly salt = this.saltGrains();
  private readonly grain = new THREE.Object3D();

  constructor(host: HTMLElement) {
    super(host);
    this.puddle.rotation.x = -Math.PI/2;
    this.bench.add(this.flour, this.puddle, this.boardTop, this.jug, this.stream, this.loaf, this.oven, this.soup, this.peel, this.shaker);
    const baked = this.platedLoaf;
    brown(baked.material, 1);
    this.breadPlate.add(this.food(0.2, baked));
    const bowl = this.turned([[0,0],[footRadius,0],[0.6,0.09],[0.86,0.22],[1.08,0.48],[1.22,0.9],[1.18,0.95],[1.1,0.93],[1,0.5],[0,0.3]], this.toonMaterial({color:'#fff0d2'}),48);
    const stripe = this.ringShape(1.17, 0.035, this.toonMaterial({color:'#3876a8'}));
    stripe.rotation.x = Math.PI / 2;
    const rim = stripe.clone();
    rim.scale.setScalar(0.96);
    const served = this.served;
    served.scale.setScalar(1.105);
    this.soupPlate.add(this.food(boardSurface, bowl, here(stripe,0,0.75,0), here(rim,0,0.62,0), here(served,0,0.86,0)));
    this.scene.add(this.breadPlate, this.soupPlate);
    this.solid(this.scene);
    this.stream.castShadow = false;
    this.line.frustumCulled=false;
    this.line.renderOrder=12;
    this.bench.add(this.line);
    // Added after solid(): the falling salt throws no shadow.
    this.bench.add(this.salt);
  }

  /** A turned cream-and-terracotta salt shaker on a cork foot, with a pierced metal cap. It turns about its middle. */
  private buildShaker() {
    const pivot = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = -SHAKER.pivot;
    const glaze = this.own(dots(64, 32, (x, y) => (y > 12 && y < 17 ? '#c2643a' : y === 11 || y === 18 ? '#e9a676' : mottled(['#f3e4c8', '#f8edd8', '#fdf6e8'], 3, 91)(x, y))));
    body.add(this.turned([[0, 0.08], [0.22, 0.08], [0.27, 0.18], [0.285, 0.34], [0.26, 0.48], [0.2, 0.58], [0.17, 0.63], [0, 0.63]], this.toonMaterial({ map: glaze }), 32));
    const cork = this.toonMaterial({ map: this.own(dots(32, 8, mottled(['#9a6a3e', '#ad7a49', '#c08c58'], 2, 92))) });
    body.add(this.turned([[0, 0], [0.24, 0], [0.26, 0.025], [0.26, 0.075], [0.23, 0.095], [0, 0.095]], cork, 32));
    const metal = this.toonMaterial({ color: '#c3c8d0' });
    body.add(this.turned([[0, 0.6], [0.195, 0.6], [0.205, 0.66], [0.185, 0.73], [0.12, 0.79], [0.05, 0.815], [0, 0.82]], metal, 32));
    const band = here(this.ringShape(0.2, 0.018, this.toonMaterial({ color: '#8d939e' })), 0, 0.615, 0);
    band.rotation.x = Math.PI / 2;
    body.add(band);
    // The holes the salt comes out of: a ring of dark dots and one in the middle of the cap.
    const hole = this.own(new THREE.SphereGeometry(0.019, 6, 4));
    const dark = this.own(new THREE.MeshBasicMaterial({ color: '#3b3a42' }));
    body.add(here(new THREE.Mesh(hole, dark), 0, 0.818, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      body.add(here(new THREE.Mesh(hole, dark), Math.cos(a) * 0.085, 0.8, Math.sin(a) * 0.085));
    }
    pivot.add(body);
    pivot.visible = false;
    return here(pivot, shakerStand.x, SHAKER.pivot, shakerStand.z);
  }

  /** A pool of small cubic grains, a few clumps' worth, drawn in one call. */
  private saltGrains() {
    const material = this.toonMaterial({ color: '#ffffff', glow: '#3c4048' });
    const grains = new THREE.InstancedMesh(this.own(new THREE.BoxGeometry(0.052, 0.052, 0.052)), material, SALT_CLUMPS * SALT_GRAINS);
    const tint = new THREE.Color();
    for (let i = 0; i < grains.count; i++) grains.setColorAt(i, tint.set(i % 5 === 0 ? '#ffe9ef' : i % 3 === 0 ? '#eef5ff' : '#ffffff'));
    grains.frustumCulled = false;
    grains.castShadow = grains.receiveShadow = false;
    grains.visible = false;
    return grains;
  }

  /** Each clump falls straight down from the holes in a loose handful and is gone the moment it reaches the broth. */
  private showSalt(s: Cooking) {
    const grains = this.salt, g = this.grain;
    const clumps = s.phase === 'season' ? s.saltBursts.slice(-SALT_CLUMPS) : [];
    if (!clumps.length && !grains.visible) return;
    let seen = 0;
    for (let c = 0; c < SALT_CLUMPS; c++) {
      const b = clumps[c];
      for (let i = 0; i < SALT_GRAINS; i++) {
        const k = c * SALT_GRAINS + i;
        g.scale.setScalar(0);
        if (b) {
          const t = b.age, h = (n: number) => hash2(b.id, i, n) - 0.5;
          const y = b.y - (0.55 + 0.4 * (h(3) + 0.5)) * t - 0.5 * SALT_FALL * t * t;
          if (y > BROTH_TOP) {
            g.position.set(b.x + h(1) * 0.1 + h(4) * 0.32 * t, y + h(2) * 0.08, h(5) * 0.1 + h(6) * 0.28 * t);
            g.rotation.set(h(7) * 3 + t * 6 * h(8), h(9) * 3, h(10) * 3 + t * 5);
            g.scale.setScalar(0.75 + 0.5 * (h(11) + 0.5));
            seen++;
          }
        }
        g.updateMatrix();
        grains.setMatrixAt(k, g.matrix);
      }
    }
    grains.instanceMatrix.needsUpdate = true;
    grains.visible = seen > 0;
  }

  /** The point under the pointer on the upright plane the shaker is moved in. */
  toShaker(clientX: number, clientY: number): { x: number; y: number } | null {
    this.aim(clientX, clientY);
    const p = this.ray.ray.intersectPlane(new THREE.Plane(new V(0, 0, 1), 0), new V());
    return p && { x: p.x, y: p.y };
  }

  private flourWell() {
    const flour = this.own(dots(96,48,mottled(['#f1debe','#fff6e0','#fffaee'],2,12)));
    const heap = this.turned([[0,0],[1.3,0],[1.08,0.095],[0.75,0.39],[0.62,0.43],[0.54,0.41],[0.32,0.11],[0,0.08]],
      this.toonMaterial({ map:flour, glow:'#433933' }));
    // Flour dust and a few loose flecks on the board.
    const pos = heap.geometry.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const a = Math.atan2(pos.getX(i), pos.getZ(i));
      const r = 1 + Math.sin(5*a)*0.053 + Math.cos(9*a)*0.034;
      pos.setXYZ(i,pos.getX(i)*r,pos.getY(i)*r,pos.getZ(i)*r);
    }
    heap.geometry.computeVertexNormals();
    const scatter = new THREE.BufferGeometry();
    const points = Array.from({length:100},(_,i)=>{
      const r = 1.13 + 0.54*Math.sin(i*12.33)**2;
      return new V(Math.cos(i*41)*r,0.014,Math.sin(i*41)*r);
    });
    scatter.setFromPoints(points);
    heap.add(new THREE.Points(this.own(scatter),this.own(new THREE.PointsMaterial({size:0.037,color:'#fff3d1'}))));
    return here(heap,0,0.2,0);
  }

  /** A domed loaf with freehand scores that follow the crust instead of floating above it. */
  private bread() {
    const geo = new THREE.SphereGeometry(1, 56, 28);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      crustUV(geo, i, pos.getX(i), y, pos.getZ(i));
      pos.setXYZ(i, 1.42 * pos.getX(i), 0.26 + y * (y < 0 ? 0.26 : 0.83), 0.9 * pos.getZ(i));
    }
    geo.computeVertexNormals();
    const loaf = this.smooth(geo, p => p.y, '#b57745', '#fff7d7');
    // Colour burn in approximate display space, using the existing crust sample.
    const burn = loaf.material.userData.burn = {value:0};
    loaf.material.onBeforeCompile = shader => {
      shader.uniforms.uBurn = burn;
      shader.fragmentShader = 'uniform float uBurn;\n' + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uBurn > 0.0) {
          vec3 crust = sqrt(totalEmissiveRadiance);
          float heat = smoothstep(0.0, 1.0, uBurn);
          vec3 blend = mix(vec3(1.0), vec3(0.17, 0.05, 0.08), heat);
          vec3 toasted = max(vec3(0.0), 1.0 - (1.0 - crust) / blend);
          // Keep the shadows chestnut instead of clipping to saturated red.
          toasted = mix(toasted, toasted.r * vec3(0.64, 0.31, 0.14), smoothstep(0.0, 0.58, heat)*0.82);
          vec3 coal = vec3(0.043, 0.031, 0.037) + crust * vec3(0.105, 0.074, 0.062);
          vec3 baked = mix(toasted, coal, smoothstep(0.26, 1.0, uBurn));
          totalEmissiveRadiance = baked * baked;
        }`
      );
    };
    loaf.material.emissiveMap = this.crust;
    loaf.material.map=this.dough;
    return loaf;
  }

  private brickOven() {
    const body = new THREE.Group();
    const clay = mottled(['#944527','#b05633','#c56c41'],4,45);
    const brick = this.toonMaterial({ map: this.own(dots(64,64,(x,y) =>
      y%16 === 0 || (x + (y>>4)%2 * 16)%32 === 0 ? '#683322' : clay(x,y),true)) });
    const stone = this.toonMaterial({color:'#e6b27c'});
    const iron = this.toonMaterial({ color:'#40353b' });
    const wall = this.pierced(-2.28,0,2.28,2.64,[this.arch(0,0.17,1.74,0.34)],0.54,brick);
    body.add(here(wall,0,0,0.69), this.archStones(0,0.17,1.24,1.74,0.34,stone));
    body.add(here(this.block(4.8,0.18,2.85,stone),0,2.72,-0.06));
    body.add(here(this.block(4.2,2.6,0.22,iron),0,1.34,-1.28));
    for (const sign of [-1,1]) body.add(here(this.block(0.48,2.54,2,brick),sign*2,1.28,-0.26));
    body.add(here(this.block(3.52,0.12,2.55,iron),0,0.22,0.12));
    const coal = this.own(new THREE.IcosahedronGeometry(0.14,0));
    const ember = this.own(new THREE.MeshBasicMaterial({color:'#ff8626'}));
    for (let i=0;i<15;i++) body.add(here(new THREE.Mesh(coal, i%3 ? ember : brick), (i-7)*0.21,0.39+0.07*Math.sin(i*9),-0.87));
    return body;
  }

  private bowl(side:number) {
    const tray = new THREE.Group();
    const glaze = this.own(dots(96,32,mottled(['#9e4823','#bf642e','#da8340'],3,32)));
    tray.add(this.turned([[0,0],[0.44,0],[0.69,0.29],[0.69,0.36],[0.61,0.36],[0.54,0.16],[0,0.12]],this.toonMaterial({map:glaze})));
    const rim = this.ringShape(0.66,0.038,this.toonMaterial({color:'#ffcf86'}));
    rim.rotation.x = Math.PI/2;
    tray.add(here(rim,0,0.36,0));
    this.bench.add(tray);
    return here(tray,side*2.4,0,0.25);
  }

  private broth() {
    const group = new THREE.Group();
    const broth = this.own(dots(80,80,(x,y)=>{
      const r = Math.hypot(x-40,y-40)/40;
      const a = Math.atan2(y-40,x-40);
      const curl = Math.sin(r*24+a*3+Math.sin(a*5+r*9));
      const oil = hash2(x>>1,y>>1,19);
      if (hash2(x,y,88)>0.981 || (curl>0.95 && oil>0.54)) return '#ffe39a';
      if (r>0.93) return '#a83810';
      return ['#cc4913','#e86513','#f7881e','#ffab35','#ffcb56'][Math.round(1.8+curl+oil-r*0.65)];
    }));
    const surface = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.991,0.94,0.16,44)),this.own(new THREE.MeshBasicMaterial({map:broth})));
    group.add(here(surface,0,-0.08,0));
    surface.userData.broth=broth;
    const leafGeo = this.own(new THREE.SphereGeometry(1,12,8));
    for (let i=0;i<6;i++) {
      const leaf = new THREE.Mesh(leafGeo,this.toonMaterial({color:i%2?'#52942a':'#96bf38'}));
      leaf.scale.set(0.09,0.056,0.17);
      leaf.rotation.set(0.28,i*2.4,0.38);
      group.add(here(leaf,Math.sin(i*2.4)*0.14,0.18,Math.cos(i*2.4)*0.14));
    }
    return group;
  }

  private carrotSkin = this.toonMaterial({map:this.own(dots(52,44,(x,y)=>{
    const seed=hash2(x>>1,y>>2,8);
    return seed<0.08 ? '#bf390f' : seed>0.85 ? '#ff9a22' : y%7===0 ? '#ee5911' : '#ff7114';
  }))});
  private flesh = this.own(new THREE.MeshBasicMaterial({map:this.own(dots(32,32,(x,y)=>{
    const r=Math.hypot(x-15.5,y-15.5)+hash2(x,y,32)*1.6;
    return r>14?'#ce390e':r>12?'#ff7414':r>8?'#ffac26':r>6?'#f9700c':'#ffcd4a';
  }))}));
  private butterMat = this.smoothMaterial();
  private pieces: {mesh:THREE.Mesh; part:number; center:THREE.Vector3; width:number; index:number}[]=[];
  private readonly seams = [0,1,2].map(part=>{
    const material=this.own(new THREE.LineBasicMaterial({color:part===2?'#ad792d':'#972e0c'}));
    const lines=new THREE.LineSegments(this.own(new THREE.BufferGeometry()),material);
    this.bench.add(lines);
    return lines;
  });
  private stamp = '';
  private solids=[ [ingredient(false)], [ingredient(false)], [ingredient(true)] ];
  private processed=[0,0,0];
  private demo=false;
  private clearCuts() {
    for (const {mesh} of this.pieces) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.pieces=[];
  }
  override dispose() {
    this.clearCuts();
    super.dispose();
  }
  private arrange(s:Cooking, preview:boolean, work:boolean, t:number) {
    const stamp=preview?'menu':s.cuts.map(list=>list.length).join('/');
    if (stamp!==this.stamp) {
      this.clearCuts();
      this.stamp=stamp;
      const lists=preview?[[-0.69,0,0.62].map(vertical),[-0.4,0.24,0.82].map(vertical),[]]:s.cuts;
      lists.forEach((list,part)=>{
        if (preview!==this.demo || !list.length || this.processed[part]>list.length) {
          this.solids[part]=[ingredient(part===2)];
          this.processed[part]=0;
        }
        while(this.processed[part]<list.length) {
          const stroke=list[this.processed[part]++];
          this.solids[part]=this.solids[part].flatMap(piece=>split(piece,stroke));
        }
        // Outline the cut faces on the board without changing the solids' dimensions.
        const edges:number[]=[];
        if(list.length) for(const piece of this.solids[part]) {
          for(const {wall,inside} of piece) {
            if(!inside || wall.every(v=>v.x===wall[0].x && Math.abs(v.x)===1.42)) continue;
            wall.forEach((p,i)=>{
              const q=wall[(i+1)%wall.length];
              edges.push(p.x,p.y+0.206,p.z,q.x,q.y+0.206,q.z);
            });
          }
        }
        const geo=this.seams[part].geometry;
        geo.dispose();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
        geo.computeBoundingSphere();
        this.solids[part].forEach((piece,index)=>{
          const {geo,center,width}=pieceGeometry(piece);
          if(part===2) this.butterTint(geo,2.84,0.51,new V(center.x,center.y-0.255,0));
          const mesh=new THREE.Mesh(geo,part===2?[this.butterMat,this.butterMat]:[this.carrotSkin,this.flesh]);
          mesh.castShadow=true;
          this.pieces.push({mesh,part,center,width,index});
        });
      });
      this.demo=preview;
    }
    const n=this.solids[0].length+this.solids[1].length;
    const outer = Math.min(n,Math.max(8,Math.ceil(n*0.65)));
    const size = Math.min(0.53,4.8/n+0.14);
    this.pieces.forEach(({mesh,part,center,width,index},i)=>{
      const mid=center.x;
      const butter=part===2, side=butter?1:0;
      mesh.visible=false;
      if (work && s.slicing) {
        if (part!==s.part) return;
        if(mesh.parent!==this.bench) this.bench.add(mesh);
        mesh.visible=true;
        mesh.rotation.set(0,0,0);
        mesh.scale.setScalar(1);
        here(mesh,mid,0.2+center.y,center.z);
        return;
      }
      const adding = work && s.phase==='add';
      const slide = s.pouring===side ? clamp01((s.progress-0.32-(i%5)*0.036)*3.25) : 0;
      if (adding && !s.poured[side] && slide<1) {
        const bowl=this.bowls[side];
        if(mesh.parent!==bowl) bowl.add(mesh);
        mesh.visible=true;
        mesh.rotation.set(butter?0:0.35*Math.sin(i),0.22*Math.cos(i*3),butter?0.06*Math.cos(i):0.53+0.32*Math.sin(i*6.7));
        mesh.scale.setScalar(butter?0.32:0.29);
        const row=butter?0:part===0?-0.19:0.19;
        here(mesh,mid*0.36+(side?-1:1)*slide*1.16,0.32+0.055*(index%2)+Math.sin(slide*Math.PI)*0.18,row+0.09*Math.cos(i*4));
        return;
      }
      if (butter && (!work || s.phase==='simmer')) return;
      const parent=work?this.soup:this.served;
      if(mesh.parent!==parent) parent.add(mesh);
      mesh.visible=true;
      const a = butter ? index*2.4 : i<outer ? TAU*i/outer : TAU*(i-outer)/(n-outer)+0.34;
      const r = butter ? 0.28 : i<outer ? 0.72 : 0.37;
      mesh.scale.setScalar(butter?0.29:size);
      mesh.scale.x*=Math.min(1,0.95/width);
      mesh.rotation.set(0.25+0.33*Math.cos(i*7),a,(butter?0:-1.21)+Math.sin(i)*0.34);
      here(mesh,Math.sin(a)*r,0.04+Math.sin(t*3+i)*0.022,Math.cos(a)*r);
    });
  }

  cutAt(s:Cooking,x:number,y:number) {
    this.aim(x,y);
    const pt=this.ray.ray.intersectPlane(new THREE.Plane(new V(0,1,0),s.slicing?-0.63:-1.08),this.tip);
    if (pt) return {x:pt.x,z:pt.z};
  }

  validStroke(s:Cooking,line:Stroke) {
    if (s.slicing) return this.solids[s.part].some(piece=>split(piece,line).length>1);
    const scale=(p:{x:number;z:number})=>({x:p.x/1.42,z:p.z/0.9});
    return groove(0,0,{a:scale(line.a),b:scale(line.b)})<0.94;
  }

  hit(s:Cooking,x:number,y:number) {
    this.aim(x,y);
    if (s.phase==='bake') return this.ray.intersectObject(this.loaf,true).length || this.ray.intersectObject(this.peel).length ? 0 : -1;
    if (s.phase==='add') return this.bowls.findIndex((b,i)=>!s.poured[i] && this.ray.intersectObject(b,true).length>0);
    if (s.slicing || s.phase==='score') return 0;
    if (s.phase==='season') {
      // The shaker is small, so a touch near its middle also takes it.
      const r=this.aim(x,y), c=this.shaker.getWorldPosition(this.tip).project(this.camera);
      const near=Math.hypot(((c.x+1)/2)*r.width+r.left-x,((1-c.y)/2)*r.height+r.top-y);
      return near<44 || this.ray.intersectObject(this.shaker,true).length ? 0 : -1;
    }
    const target=s.phase==='pour'?this.jug:s.phase==='stir'?this.pot:this.loaf;
    return this.ray.intersectObject(target,true).length ? 0 : -1;
  }
  private blade?: THREE.Mesh;
  private makeBlade(source:THREE.Mesh) {
    // Extrude the silhouette in the original 22 x 118 sprite's pixel space.
    const shape = new THREE.Shape();
    const outline=[[5,1],[7,1],[17,21],[17,77],[20,78],[20,82],[16,83],[16,113],[13,116],[8,116],[6,113],[6,83],[3,82],[3,78],[5,77]];
    outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
    const geo=this.own(new THREE.ExtrudeGeometry(shape,{depth:4,bevelEnabled:false}));
    const uv=geo.attributes.uv, pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/22,pos.getY(i)/118);
    geo.translate(-11,0,-2);
    geo.scale(0.024,0.021,0.024);
    const steel=this.own(new THREE.MeshLambertMaterial({color:'#8993a2'}));
    const blade=new THREE.Mesh(geo,[source.material as THREE.Material,steel]);
    blade.castShadow=true;
    this.bench.add(blade);
    return blade;
  }

  private drawn?:Stroke[];
  private strokes=0;
  private shapeBread(marks:Stroke[]) {
    if(this.drawn===marks && this.strokes===marks.length) return;
    const reset=this.drawn!==marks;
    if (reset) {
      this.drawn=marks;
      this.strokes=0;
      this.drawScore();
    }
    const added=marks.slice(this.strokes);
    for(const line of added) this.drawScore(line);
    this.strokes=marks.length;
    for(const loaf of [this.loaf,this.platedLoaf]) {
      const geo=loaf.geometry,pos=geo.attributes.position;
      const original=geo.userData.original ??= pos.clone();
      for(let i=0;i<pos.count;i++) {
        const x=original.getX(i),y=original.getY(i),z=original.getZ(i);
        let rise=reset?0:pos.getY(i)-y;
        for(const line of added) {
          const d=groove(x,z,line);
          if (d<0) rise=Math.min(0,rise,0.68*d);
          else if (rise>=0) rise=Math.max(rise,0.06*Math.max(0,1-Math.abs(d-0.088)/0.12)*clamp01((y-0.35)*3));
        }
        pos.setY(i,y+rise);
      }
      pos.needsUpdate=true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
  }

  point(clientX: number, clientY: number) {
    this.aim(clientX,clientY);
    return this.ray.ray.intersectPlane(new THREE.Plane(new V(0,1,0), -1.18), new V());
  }

  private landBowl(dt:number) {
    const bowl=this.soupPlate.getObjectByName('food')!;
    const before=this.shown;
    const t=this.shown+=dt;
    const contact=0.56, lap=0.88, last=0.42;
    const first=clamp01((t-contact)/lap);
    const second=clamp01((t-contact-lap)/last);
    const fall=clamp01((t-0.12)/(contact-0.12));
    // Rotate the direction of lean around the foot, without spinning the dish.
    const phase=TAU*(first*(0.72+0.28*first)+second*(0.61+0.39*second));
    const tilt=this.calm?0:(0.07+0.145*fall)*(1-0.86*first**2)*(1-second)**2;
    const sin=Math.sin(tilt/2);
    this.soupPlate.rotation.y=0;
    bowl.visible=this.calm || t>=0.12;
    bowl.quaternion.set(sin*Math.sin(phase),0,-sin*Math.cos(phase),Math.cos(tilt/2));
    // The low point of the circular foot stays on the board throughout both laps.
    const drop=this.calm?0:2.5*(1-fall**2);
    bowl.position.y=boardSurface+drop+footRadius*Math.sin(tilt);
    // The stars go off the moment the foot first touches the board, not when it has settled.
    if (before<contact && t>=contact) {
      this.onLand?.(1);
      this.burst(0.35,1.25);
    }
    const rest=contact+lap+last;
    if (before<rest && t>=rest) this.onLand?.(2);
  }

  render(s: Cooking, mode: 'menu'|'cook'|'done', time: number, dt: number) {
    const preview = mode === 'menu', work = mode === 'cook', bread = s.dish === 'food_milk_bread';
    const shot = preview ? menuView : !work ? served : s.phase === 'bake' ? ovenView :
      s.slicing ? SHOTS.top : s.phase === 'simmer' ? SHOTS.near : s.phase === 'stir' || s.phase === 'score' ? SHOTS.top : prep;
    this.moveCamera(shot,dt);
    this.seams.forEach((lines,i)=>{lines.visible=work && s.part===i && s.count>0;});
    if (!bread) {
      this.drawn=undefined;
      this.arrange(s,preview,work,time);
    }
    else {
      if (this.pieces.length) { this.clearCuts(); this.stamp=''; }
      this.shapeBread(preview?sample:s.marks);
      if (!work) brown(this.platedLoaf.material,preview?1:clamp01(s.heat/GOLD[0]),preview?0:s.burn);
    }
    const cloud = bread && s.ready && work ? Math.max(0,1-s.elapsed/1.4):0;
    const hot = work && (s.phase==='stir'||s.phase==='simmer');
    const smoke = bread && work && s.heating ? s.burn : 0;
    const steam = preview?0:s.ready?0.52+cloud*0.95:hot?0.4+s.cooked*0.6:0;
    const z = !work ? servedForward : bread ? (s.ready ? 1.84*(1-s.ovenDepth) : 0.72) : 0;
    const plate = bread ? this.breadPlate : this.soupPlate;
    this.bench.visible = work;
    this.breadPlate.visible = !work && bread;
    this.soupPlate.visible = !work && !bread;
    if (this.hand) this.hand.visible = false;
    if (this.scoop) this.scoop.visible = false;
    plate.getObjectByName('food')!.position.z = preview ? 0 : servedForward;
    if (work) {
      this.shown = 0;
      this.animate(s,time,dt);
    } else {
      this.fireLight.intensity = 0;
      plate.position.x = preview && !this.stacked.matches ? -1.32 : 0;
      if (preview) {
        const dish = plate.getObjectByName('food')!;
        dish.visible = true;
        dish.position.y = dish.userData.y;
        dish.scale.setScalar(1);
        dish.rotation.set(0,0,0);
        plate.position.y = 0;
        plate.rotation.y = this.calm ? 0 : Math.sin(time*0.6)*0.21;
      } else if (bread) this.showResult(plate,dt);
      else this.landBowl(dt);
    }
    const bowlLift = !bread && mode==='done' ? plate.getObjectByName('food')!.position.y-boardSurface : 0;
    this.steam(time,smoke>0?smoke*2.6:steam,1,bread?1.04:1.46+bowlLift,z,cloud+smoke*0.7,this.scene,smoke);
    this.showStars(dt);
    this.renderer.render(this.scene,this.camera);
  }

  private animate(s: Cooking, t: number, dt: number) {
    const p = s.phase, press = Math.sin(Math.PI*s.pulse);
    const bread = s.dish === 'food_milk_bread', bake = p === 'bake';
    const adding = p==='add';
    const stove = adding || p==='season' || p==='stir' || p==='simmer';
    const browning = bake ? clamp01(s.heat/GOLD[0]) : s.ready ? 1 : clamp01(s.cooked*1.55);
    this.heat += ((bake || stove ? 0.32 + browning*0.65 : 0) - this.heat)*Math.min(1,dt*9);
    this.showFire(t);
    const flame=this.flames[1];
    if (flame) {
      if (bake) {
        flame.visible=true;
        flame.position.set(0,0.34,-0.71);
        flame.scale.set(1.84,1.58+browning*0.94,1);
      } else {
        flame.position.set(0,0.02,1.02);
        flame.scale.x=1;
      }
    }
    this.fireLight.position.set(0,bake?1.25:-0.35,bake?-0.57:2.3);
    this.boardTop.visible=!stove && !bake;
    this.oven.visible=bake;
    this.pot.visible=this.soup.visible=stove;
    this.pot.position.y=s.ready && stove ? 0.23*clamp01(s.elapsed*2):0;
    this.soup.position.y=1.16+this.pot.position.y;
    this.soup.rotation.y=s.angle*0.85+t*0.15;
    this.soup.children.slice(1,7).forEach(m=>m.visible=!adding);
    const surface=this.soup.children[0] as THREE.Mesh<THREE.CylinderGeometry,THREE.MeshBasicMaterial>;
    surface.material.map=adding && !s.poured[0] && !(s.pouring===0 && s.progress>0.6) ? this.stock : surface.userData.broth;
    this.shaker.visible=p==='season';
    if (this.shaker.visible) {
      const lift=clamp01(s.shaker.y/1.55);
      const kick=this.calm?0:s.shakerKick;
      here(this.shaker,s.shaker.x,s.shaker.y+SHAKER.pivot+kick*0.05,shakerStand.z*(1-lift));
      // Leans towards the pot as it tips, with a small jolt each time salt comes out.
      this.shaker.rotation.set(0,0,s.shakerTilt*SHAKER.turn+kick*0.22+lift*0.08*(1-s.shakerTilt));
    }
    this.showSalt(s);
    this.spoon.visible=p==='stir';
    if (this.spoon.visible) this.lay(this.spoon,this.tip.set(0.62*Math.cos(s.angle),0.91,0.62*Math.sin(s.angle)),this.axis.set(0.6,1,-0.39));
    this.bowls.forEach((b,i)=>{
      b.visible=adding;
      const sign=i?1:-1;
      const pouring=s.pouring===i;
      const lift=pouring ? clamp01((1-s.progress)*5) : s.drag?.side===i?s.drag.lift:0;
      const x=pouring ? sign*(2.4-1.52*lift) : s.drag?.side===i?s.drag.x+sign*0.52*lift:sign*2.4;
      here(b,x,0.03+lift*2.08,0.25*(1-lift));
      b.rotation.z=sign*(pouring?clamp01(s.progress*3)*lift*1.08:0.13*lift);
    });
    this.jug.visible=p==='pour';
    this.loaf.visible=bread && p!=='pour';
    this.flour.visible=p==='pour';
    const lift=p==='pour' ? s.drag?.lift??0:0;
    const angle=s.tilt*1.29;
    here(this.jug,p==='pour' && s.drag?s.drag.x-0.73*s.tilt:-2.4,0.65+lift*1.23,0);
    this.jug.rotation.z=-angle;
    this.jug.position.x-=0.65*Math.sin(angle);
    this.jug.position.y-=0.65*Math.cos(angle);
    const pool=s.milk;
    this.puddle.visible=p==='pour' && pool>0;
    this.puddle.position.y=0.32+0.24*pool;
    this.puddle.scale.setScalar(0.67+0.34*pool);
    this.stream.visible=p==='pour' && !!s.drag && s.tilt>0.55;
    const lip=this.jug.position.y+1.3*Math.cos(angle)-0.54*Math.sin(angle);
    this.stream.scale.y=lip-this.puddle.position.y;
    here(this.stream,this.jug.position.x+0.54*Math.cos(angle)+1.3*Math.sin(angle),(lip+this.puddle.position.y)/2,0);
    const knead=p==='knead'?s.count/5:1;
    const squeeze=p==='knead'?press*0.29:0;
    const shift=bake?1.84*(1-s.ovenDepth):0;
    here(this.loaf,0,bake?0.29:0.2,shift);
    this.peel.visible=bake;
    here(this.peel,0,0.235,shift);
    this.loaf.scale.set(0.8+0.2*knead+squeeze,(0.54+0.46*knead-squeeze)*(bake?0.82+browning*0.25:1),1+squeeze*0.5);
    brown(this.loaf.material,bake?browning:0,bake?s.burn:0);
    this.line.visible=!!s.guide;
    if(s.guide) {
      const {a,b}=s.guide;
      this.line.geometry.attributes.position.setXYZ(0,a.x,s.slicing?0.63:1.08,a.z);
      this.line.geometry.attributes.position.setXYZ(1,b.x,s.slicing?0.63:1.08,b.z);
      this.line.geometry.attributes.position.needsUpdate=true;
    }
    if (this.knife) {
      this.knife.visible=false;
      if (!this.blade) this.blade=this.makeBlade(this.knife);
    }
    if (this.blade) {
      this.blade.visible=s.slicing || p==='score';
      const y=p==='score'?1.32:0.99;
      const {x,z}=s.cursor;
      const yaw=s.guide?Math.atan2(s.guide.a.x-x,s.guide.a.z-z):0;
      const angle=yaw>Math.PI/2?yaw-Math.PI:yaw< -Math.PI/2?yaw+Math.PI:yaw;
      here(this.blade,x,y-press*(y-(s.slicing?0.29:0.92)),z);
      this.blade.rotation.set(Math.PI/2-0.12,angle,0,'YXZ');
      this.blade.rotateY(-0.89);
      this.blade.scale.setScalar(Math.max(0.42,Math.min(0.71,(2.08-z)/2.45)));
    }
    if (this.hand && !s.locked && !s.drag && !s.count && !s.slicing && !cookingHeat(p) && p!=='score') {
      this.hand.visible=true;
      this.hand.quaternion.copy(this.camera.quaternion);
      const wave=this.calm?0:Math.sin(t*5)*0.08;
      if (p==='pour' || adding) here(this.hand,-2.4+Math.max(0,Math.sin(t*3))*0.41,(adding?0.63:1.25)+wave,0.45);
      else if (p==='stir') here(this.hand,Math.cos(t*2.6)*0.61,1.38,Math.sin(t*2.6)*0.61);
      else if (p==='season') {
        this.hand.visible=!s.shakerHeld && !s.sprinkles;
        here(this.hand,shakerStand.x-Math.max(0,Math.sin(t*3))*0.41,1.05+wave,shakerStand.z+0.2);
      }
      else here(this.hand,0,0.92+wave,0.4);
    }
  }
}
