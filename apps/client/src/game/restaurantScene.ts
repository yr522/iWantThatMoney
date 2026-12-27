import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { KitchenScene, SHOTS, clamp01, dots, mottled } from './kitchenScene';
import { Cooking, TAU, cookingHeat } from './restaurantGame';
import { crustUV, paintCrust, scores, scoreLength, scoreSlant } from './breadTexture';

const V = THREE.Vector3;
const prep = { pos: new V(0, 5.5, 6), look: new V(0, 0.6, 0) };
const ovenView = { pos: new V(0, 2.6, 7.8), look: new V(0, 0.83, 0) };
const menuView = { pos: new V(0, 3.9, 5.9), look: new V(0, 0.7, 0) };
const milk = new THREE.Color('#fff0c6');
function brown(material: THREE.MeshLambertMaterial, amount: number) {
  // Fade the lit dough into the painted glaze as the heat rises.
  material.color.copy(milk).multiplyScalar(1 - amount);
  material.emissive.setScalar(amount);
}
const here = (object: THREE.Object3D, x: number, y: number, z: number) => {
  object.position.set(x, y, z);
  return object;
};

/** Scenes are mounted once per restaurant visit. All geometry, including both dishes, is reused. */
export class RestaurantScene extends KitchenScene {
  private readonly tip = new V();
  private readonly axis = new V();
  private readonly boardTop = this.board();
  private readonly stacked = window.matchMedia('(max-width:640px) and (orientation:portrait)');
  private readonly flour = this.flourWell();
  private readonly puddle = new THREE.Mesh(this.own(new THREE.CircleGeometry(0.53, 32)), this.own(new THREE.MeshBasicMaterial({ color: '#fff' })));
  private readonly jug = this.buildJug();
  private readonly stream = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.082, 0.068, 1, 10)), this.own(new THREE.MeshBasicMaterial({ color: '#fffdf2' })));
  private readonly crust = this.own(paintCrust());
  private readonly loaf = this.bread();
  private readonly oven = this.brickOven();
  private readonly pot = this.buildPot();
  private readonly spoon = this.buildSpoon();
  private readonly soup = this.broth();
  private readonly carrots = [this.carrot(), this.carrot()];
  private readonly dish = this.turned([[0,0],[0.38,0.02],[0.57,0.13],[0.55,0.2],[0.33,0.12],[0,0.12]], this.toonMaterial({color:'#ede2cf'}));
  private readonly pat = this.smooth(new RoundedBoxGeometry(0.6, 0.28, 0.45, 3, 0.04), p => p.y * 3 + 0.5, '#ffc22d', '#fff2a1');
  private readonly breadPlate = this.board();
  private readonly soupPlate = this.board();

  constructor(host: HTMLElement) {
    super(host);
    this.puddle.rotation.x = -Math.PI/2;
    this.bench.add(this.flour, this.puddle, this.boardTop, this.jug, this.stream, this.loaf, this.oven, this.soup, ...this.carrots, this.dish, this.pat);
    here(this.dish, 2.42, 0.01, 0.4);
    const baked = this.bread();
    brown(baked.material, 1);
    this.breadPlate.add(this.food(0.2, baked));
    const bowl = this.turned([[0,0],[0.56,0],[0.6,0.09],[0.86,0.22],[1.08,0.48],[1.22,0.9],[1.18,0.95],[1.1,0.93],[1,0.5],[0,0.3]], this.toonMaterial({color:'#fff0d2'}),48);
    const stripe = this.ringShape(1.17, 0.035, this.toonMaterial({color:'#3876a8'}));
    stripe.rotation.x = Math.PI / 2;
    const rim = stripe.clone();
    rim.scale.setScalar(0.96);
    const served = this.broth();
    served.scale.setScalar(1.105);
    this.soupPlate.add(this.food(0.2, bowl, here(stripe,0,0.75,0), here(rim,0,0.62,0), here(served,0,0.86,0)));
    this.scene.add(this.breadPlate, this.soupPlate);
    this.solid(this.scene);
    this.stream.castShadow = false;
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

  /** A domed loaf with three diagonal scores that follow the crust instead of floating above it. */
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
    loaf.material.emissiveMap = this.crust;
    const crumb = new THREE.Color('#fff4cf');
    const fold = new THREE.Color('#b55a23');
    const tone = new THREE.Color();
    for (const x of scores) {
      const strip = new THREE.PlaneGeometry(1,1,8,28);
      const a = strip.attributes.position;
      const colors = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) {
        const t = -a.getY(i) * 2, u = a.getX(i) * 2;
        const px = x + t * scoreSlant + u * 0.136 * (1 - t*t);
        const z = t * scoreLength;
        const height = Math.sqrt(1 - (px/1.42)**2 - (z/0.9)**2);
        crustUV(strip, i, px/1.42, height, z/0.9);
        tone.lerpColors(crumb, fold, (u + 1) / 2).toArray(colors, i * 3);
        const y = 0.26 + height * 0.83;
        a.setXYZ(i, px, y + 0.009 + Math.abs(u) * 0.046 * (1 - t*t), z);
      }
      strip.computeVertexNormals();
      strip.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      loaf.add(new THREE.Mesh(this.own(strip), loaf.material));
    }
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

  private carrot() {
    const group = new THREE.Group();
    const skin = this.toonMaterial({color:'#ee6016'});
    const flesh = this.toonMaterial({color:'#ffae36'});
    for (let i=0;i<4;i++) {
      const piece = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.145+i*0.056,0.089+i*0.056,0.54,14)),[skin,flesh,flesh]);
      piece.rotation.z = -Math.PI/2;
      group.add(piece);
    }
    const greens = this.own(new THREE.SphereGeometry(1,10,7));
    for (let i=-1;i<=1;i++) {
      const leaf = new THREE.Mesh(greens,this.toonMaterial({color:i ? '#5c9b35' : '#93bc40'}));
      leaf.scale.set(0.44,0.072,0.126);
      leaf.rotation.y = i*0.52;
      group.add(here(leaf,1.34,0.33,i*0.18));
    }
    return group;
  }

  private broth() {
    const soup = new THREE.Group();
    const surface = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.991,0.94,0.16,44)),this.toonMaterial({color:'#f69029', glow:'#581e04'}));
    soup.add(here(surface,0,-0.08,0));
    const round = this.own(new THREE.CylinderGeometry(0.186,0.18,0.17,14));
    const center = this.own(new THREE.CylinderGeometry(0.089,0.087,0.025,10));
    const orange = this.toonMaterial({color:'#fc5811'}), gold = this.toonMaterial({color:'#ffae3a'});
    const cube = this.own(new RoundedBoxGeometry(0.26,0.2,0.24,2,0.035));
    const cream = this.toonMaterial({color:'#ffe5a4'});
    for (let i=0;i<10;i++) {
      const a = TAU*i/10, r = i%3 ? 0.72 : 0.45;
      const chunk = i%3 === 1 ? new THREE.Mesh(cube,cream) : new THREE.Mesh(round,orange);
      if (i%3 !== 1) chunk.add(here(new THREE.Mesh(center,gold),0,0.081,0));
      chunk.rotation.set(Math.sin(i)*0.38,a,0.21);
      soup.add(here(chunk,Math.sin(a)*r,0,Math.cos(a)*r));
    }
    const leafGeo = this.own(new THREE.SphereGeometry(1,12,8));
    const green = this.toonMaterial({ color:'#60a333' });
    for (let i=0;i<5;i++) {
      const leaf = new THREE.Mesh(leafGeo,green);
      leaf.scale.set(0.1,0.052,0.18);
      leaf.rotation.set(0.26,i*2.4,0.38);
      soup.add(here(leaf,Math.sin(i*2.4)*0.16,0.11,Math.cos(i*2.4)*0.16));
    }
    return soup;
  }

  point(clientX: number, clientY: number) {
    this.aim(clientX,clientY);
    return this.ray.ray.intersectPlane(new THREE.Plane(new V(0,1,0), -1.18), new V());
  }

  hits(s: Cooking, x: number, y: number) {
    if (cookingHeat(s.phase)) return true;
    const r = this.aim(x,y);
    const target = s.phase === 'pour' ? this.jug : s.phase === 'butter' ? this.pat : s.phase === 'stir' ? this.pot : this.boardTop;
    const p = target.localToWorld(new V(0, s.phase === 'pour' ? 0.72 : 0.38,0)).project(this.camera);
    return Math.hypot((p.x+1)*r.width/2+r.left-x,(1-p.y)*r.height/2+r.top-y) < Math.min(76,r.width*0.14)
      || this.ray.intersectObject(target,true).length > 0;
  }

  render(s: Cooking, mode: 'menu'|'cook'|'done', time: number, dt: number) {
    const preview = mode === 'menu', work = mode === 'cook', bread = s.dish === 'food_milk_bread';
    const shot = preview ? menuView : !work ? SHOTS.result : s.phase === 'bake' ? ovenView :
      s.phase === 'simmer' ? SHOTS.near : s.phase === 'stir' || s.phase === 'score' ? SHOTS.top : prep;
    this.moveCamera(shot,dt);
    const plate = bread ? this.breadPlate : this.soupPlate;
    this.bench.visible = work;
    this.breadPlate.visible = !work && bread;
    this.soupPlate.visible = !work && !bread;
    if (this.hand) this.hand.visible = false;
    if (this.scoop) this.scoop.visible = false;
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
        plate.position.y = 0;
        plate.rotation.y = this.calm ? 0 : Math.sin(time*0.6)*0.21;
      } else this.showResult(plate,dt);
    }
    this.showStars(dt);
    this.renderer.render(this.scene,this.camera);
  }

  private animate(s: Cooking, t: number, dt: number) {
    const p = s.phase, press = Math.sin(Math.PI*s.pulse);
    const bread = s.dish === 'food_milk_bread', bake = p === 'bake';
    const stove = p === 'stir' || p === 'simmer';
    const drop = p === 'butter' && s.count ? clamp01(s.elapsed/1.1) : 0;
    const browning = s.ready ? 1 : clamp01(s.heat*1.55);
    this.heat += ((bake || stove ? 0.32 + browning*0.65 : 0) - this.heat)*Math.min(1,dt*9);
    this.showFire(t);
    const flame = this.flames[1];
    if (flame) {
      if (bake) {
        flame.visible = true;
        flame.position.set(0,0.34,-0.71);
        flame.scale.set(1.84,1.58 + browning*0.94,1);
      } else {
        flame.position.set(0,0.02,1.02);
        flame.scale.x = 1;
      }
    }
    this.fireLight.position.set(0,bake ? 1.25 : -0.35,bake ? -0.57 : 2.3);
    this.steam(t, stove ? 0.25 + browning*0.68 : 0);
    this.boardTop.visible = !(bake || stove || drop > 0.36);
    this.oven.visible = bake;
    this.pot.visible = stove || drop > 0.36;
    this.pot.scale.setScalar(stove ? 1 : clamp01((drop-0.36)*3.5));
    this.soup.visible = stove || drop > 0.8;
    this.soup.position.y = 1.16;
    this.soup.rotation.y = s.angle*0.85 + t*0.15;
    this.soup.children.forEach((m,i) => { if (i) m.position.y = (i>10 ? 0.11 : 0) + Math.sin(i*5+t*4)*0.034; });
    this.spoon.visible = stove;
    if (stove) this.lay(this.spoon, this.tip.set(0.62*Math.cos(s.angle),0.91,0.62*Math.sin(s.angle)), this.axis.set(0.6,1,-0.39));
    this.dish.visible = !bread;
    this.pat.visible = !bread && !stove && drop<1;
    this.pat.rotation.z = -drop*4;
    here(this.pat,2.42*(1-drop),0.28+drop*0.78+Math.sin(Math.PI*drop)*2.4,0.4*(1-drop));
    this.carrots.forEach((root,i) => {
      // Each root breaks into four independently tumbling sections.
      root.visible = !bread && !stove && drop < 0.97;
      if (!root.visible) return;
      const cuts = p === 'cut' ? Math.max(0,s.count-i*3) : 3;
      root.position.set(-0.26*(1-drop),0.19+0.77*drop+Math.sin(Math.PI*drop)*2.08,(i-0.5)*0.95*(1-drop));
      root.scale.setScalar(1-drop*0.7);
      root.children.slice(0,4).forEach((m,k) => {
        const split = k<cuts;
        const hop = k===cuts-1 && p==='cut' ? press : 0;
        m.rotation.set(0.17*drop,k*drop,-Math.PI/2+(split ? 1.35+hop*0.35 : 0));
        here(m,(k-1.5)*0.54 - (split ? (cuts-k)*0.14 : 0), (split ? 0.294 : 0.148+k*0.056)+0.33*hop, split ? Math.sin(k*6.9+i)*0.14 : 0);
      });
    });

    this.jug.visible = bread && !bake;
    this.loaf.visible = bread && p !== 'pour';
    this.flour.visible = p === 'pour';
    const pour = p==='pour' && s.count ? clamp01(s.elapsed/1.28) : 0;
    const lift = Math.min(1,pour*3,(1-pour)*3);
    here(this.jug,-2.44+lift*1.31,lift*1.99,0.2);
    this.jug.rotation.z = -1.16*lift;
    this.stream.visible = lift>0.91;
    const pool = clamp01((pour-0.29)*2.6);
    this.puddle.visible = pool>0;
    this.puddle.position.y = 0.3+0.27*pool;
    this.puddle.scale.setScalar(0.68+0.32*pool);
    here(this.stream,0.12,1.36,0.2);
    this.stream.scale.y = 1.44;
    const knead = p==='knead' ? s.count/5 : p==='pour' ? 0 : 1;
    const squeeze = p==='knead' ? press*0.29 : 0;
    this.loaf.position.y = bake ? 0.29 : 0.2;
    this.loaf.scale.set(0.8+0.2*knead+squeeze, (0.54+0.46*knead-squeeze)*(bake ? 0.82+browning*0.25 : 1),1+squeeze*0.5);
    brown(this.loaf.material, bake ? browning : 0);
    this.loaf.children.forEach((m,i) => { m.visible = bake || (p==='score' && i<s.count); });
    if (this.knife) this.knife.visible = p==='score' || p==='cut';
    const stroke = Math.max(0,s.count-(s.pulse>0 ? 1 : 0));
    const x = p==='score' ? (Math.min(stroke,2)-1)*0.6 : -0.8+(stroke%3)*0.54;
    if (p==='score' || p==='cut') this.lay(this.knife,this.tip.set(x, (p==='score'?1.34:0.82)-press*0.44,p==='score'?0.52-s.pulse*1.04:(stroke<3?-0.47:0.47)),this.axis.set(0.48,1,-0.33));
    if (this.hand && !s.locked && !s.holding && !s.count && !s.ready) {
      this.hand.visible = true;
      this.hand.quaternion.copy(this.camera.quaternion);
      const wave = this.calm ? 0 : Math.sin(t*5)*0.08;
      const a = t*2.6;
      if (p==='pour') here(this.hand,-2.44,1.25+wave,0.45);
      else if (p==='butter') here(this.hand,2.42,0.53+wave,0.45);
      else if (p==='stir') here(this.hand,Math.cos(a)*0.61,1.38,Math.sin(a)*0.61);
      else if (p==='score') here(this.hand,-0.6,1.34,wave*6);
      else here(this.hand,0,(cookingHeat(p)?0.62:bread?0.92:0.75)+wave,cookingHeat(p)?1.51:0.4);
    }
  }
}
