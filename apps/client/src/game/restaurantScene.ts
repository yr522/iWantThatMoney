import * as THREE from 'three';
import { floating, ingredient, split, pieceGeometry, softPiece, type Piece } from './kitchenCuts';
import { carrotSkin, herbs, paintSoup, soupSwell, sunkenGlow } from './kitchenSoup';
import {
  KitchenScene, SHOTS, clamp01, mixInto, rampInto, rgb, smoothDataTexture, smoothFbm2D, smoothNoise2D, smoothTexture, smoothstep,
} from './kitchenScene';
import { FeastTable } from './feastTable';
import { hash2 } from './fieldTiles';
import { KitchenFish } from './kitchenFish';
import { FireBasket, GRATE, WOODS, fishPlatter, fishSlice, type KitchenKit } from './kitchenGrill';
import { Cooking, PLACED, GOLD, GRATER, SCALES, SHAKER, TAU, cookingHeat, vertical, type Step, type Stroke } from './restaurantGame';
import { KitchenBread, groove, sample } from './kitchenBread';

const V = THREE.Vector3;
/** Steps of the feast dishes that are done over the fire. */
const STOVE_STEPS: Partial<Record<Cooking['dish'], readonly Step[]>> = {
  food_pasta: ['boil','milk','grate','mix'],
  food_omelet: ['melt','pan','fry','fold'],
};
const footRadius = 0.56, boardSurface = 0.19;
/** Cutting noodles: from above, with room below the dough for the knife that waits there. */
const noodleView = { pos: new V(0, 8.9, 3.9), look: new V(0, 0.4, 0.66) };
/** Size of a dish in the oven against the one on the board. */
const IN_OVEN = 0.62;
const prep = { pos: new V(0, 5.5, 6), look: new V(0, 0.6, 0) };
const ovenView = { pos: new V(0, 2.6, 7.8), look: new V(0, 0.83, 0) };
// A little steeper than the dairy's result view, so the scores on the loaf and the stew itself can be seen.
const served = { pos: new V(0, 5, 4.5), look: new V(0, 0.45, 0) };
// Low enough to see the wood burning under the grate, high enough to see the whole fish on it.
const grillView = { pos: new V(0, 4.5, 6.3), look: new V(0, 0.92, 0) };
const menuView = { pos: new V(0, 3.9, 5.9), look: new V(0, 0.7, 0) };
// Seen from above, a tall dish looks set back on its board, so the finished one stands a little towards the player.
const servedForward = 0.6;
/** Size of the carrot in the soup against the one on the board. */
const CHUNK = 0.6;
/** Salt clumps: how many can fall at once, grains in each, and the broth they melt into. */
const FLAKES = 40;
const SALT_CLUMPS = 6, SALT_GRAINS = 12, BROTH_TOP = 1.18, SALT_FALL = 9;
const shakerStand = new V(SHAKER.home.x, 0, 0.35);
const BOWL_TONES = ['#9e4823','#b0552a','#bf642e','#da8340'].map(rgb);
const THIN_MILK = new THREE.Color('#eef0ee'), RICH_MILK = new THREE.Color('#fff6e2');
const here = (object: THREE.Object3D, x: number, y: number, z: number) => {
  object.position.set(x, y, z);
  return object;
};

/** Scenes are mounted once per restaurant visit. Only the sliced ingredients are rebuilt when a cut is made. */
export class RestaurantScene extends KitchenScene {
  private readonly tip = new V();
  private readonly axis = new V();
  // Shared textures, declared before the fields that fill them (class fields are defined in order).
  private soupMap: THREE.CanvasTexture | null = null;
  private readonly swell = this.own(soupSwell());
  private bowlGlaze: THREE.CanvasTexture | null = null;
  private readonly boardTop = this.board();
  private readonly stacked = window.matchMedia('(max-width:640px) and (orientation:portrait)');
  private readonly flour = this.flourWell();
  // Glossy milk whose edge feathers into the flour wall instead of ending in a hard disc.
  private readonly puddle = new THREE.Mesh(this.own(new THREE.CircleGeometry(0.53, 48)), this.pbrMaterial({
    color: '#fffdf8', roughness: 0.14, metalness: 0.02, transparent: true, reflect: 0.45,
    alphaMap: this.own(smoothDataTexture(128, 128, (x, y) => 1 - smoothstep(0.74, 1, Math.hypot(x + 0.5 - 64, y + 0.5 - 64) / 64))),
  }));
  private readonly jug = this.buildJug();
  private readonly stream = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.082, 0.068, 1, 10)), this.own(new THREE.MeshBasicMaterial({ color: '#fffdf2' })));
  private readonly line=new THREE.Line(this.own(new THREE.BufferGeometry().setFromPoints([new V(),new V()])),this.own(new THREE.LineBasicMaterial({color:'#fff9a6',depthTest:false,transparent:true})));
  private readonly bread = this.own(new KitchenBread());
  private readonly loaf = this.bread.loaf(this.pbrMaterial({ reflect: 0.5 }));
  private readonly oven = this.brickOven();
  private readonly pot = this.buildPot();
  private readonly spoon = this.buildSpoon();
  private readonly soup = this.milkySoup();
  private readonly bowls=[this.bowl(-1),this.bowl(1)];
  private readonly served=this.milkySoup();
  private readonly platedLoaf=this.bread.loaf(this.pbrMaterial({ reflect: 0.5 }));
  private readonly peel=this.block(3.06,0.1,2.06,this.pbrMaterial({map:this.woodTile(['#a95c27','#bd7134','#d28641'],14),roughness:0.66}));
  private readonly breadPlate = this.board();
  private readonly soupPlate = this.board();
  private readonly shaker = this.buildShaker();
  // Grilled fish. One fish goes from the board over the fire to its platter.
  private readonly kit: KitchenKit = {
    own: (o) => this.own(o), pbr: (o) => this.pbrMaterial(o),
    turned: (outline, material, parts) => this.turned(outline, material, parts), ring: (...o) => this.ringShape(...o),
  };
  private readonly fish = this.own(new KitchenFish(this.pbrMaterial({ reflect: 0.32 }), this.pbrMaterial({ color: '#17151a', roughness: 0.16, reflect: 0.7 }), GRATE.bar,
    this.pbrMaterial({ color: '#ffffff', roughness: 0.28, reflect: 0.6 })));
  private readonly basket = new FireBasket(this.kit);
  private readonly slice = fishSlice(this.kit, this.basket.grip(0.95));
  private readonly platter = fishPlatter(this.kit);
  private readonly fishPlate = this.board();
  private readonly flakes = this.scaleFlakes();
  private flaked: { from: Cooking | null; scrapes: number; next: number } = { from: null, scrapes: 0, next: 0 };
  private readonly flying = Array.from({ length: FLAKES }, () => ({ age: 9, x: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 }));
  private readonly salt = this.saltGrains();
  private readonly grain = new THREE.Object3D();

  constructor(host: HTMLElement) {
    super(host);
    this.puddle.rotation.x = -Math.PI/2;
    this.bench.add(this.flour, this.puddle, this.boardTop, this.jug, this.stream, this.loaf, this.oven, this.soup, this.peel, this.shaker);
    this.breadPlate.add(this.food(0.2, this.platedLoaf));
    const bowl = this.turned([[0,0],[footRadius,0],[0.6,0.09],[0.86,0.22],[1.08,0.48],[1.22,0.9],[1.18,0.95],[1.1,0.93],[1,0.5],[0,0.3]], this.pbrMaterial({color:'#e4dfd3',roughness:0.24,reflect:0.45}),64);
    const stripe = this.ringShape(1.17, 0.035, this.pbrMaterial({color:'#3876a8',roughness:0.28,reflect:0.45}));
    stripe.rotation.x = Math.PI / 2;
    const rim = stripe.clone();
    rim.scale.setScalar(0.96);
    const served = this.served;
    served.scale.setScalar(1.105);
    this.soupPlate.add(this.food(boardSurface, bowl, here(stripe,0,0.75,0), here(rim,0,0.62,0), here(served,0,0.86,0)));
    this.fishPlate.add(this.food(boardSurface, this.platter));
    this.bench.add(this.basket.group, this.slice);
    this.platter.add(this.fish.group);
    this.scene.add(this.breadPlate, this.soupPlate, this.fishPlate);
    this.solid(this.scene);
    this.stream.castShadow = false;
    this.line.frustumCulled=false;
    this.line.renderOrder=12;
    this.bench.add(this.line);
    // Added after solid(): the falling salt throws no shadow.
    this.bench.add(this.salt, this.flakes);
    this.basket.group.traverse((o) => { if (o.userData.airy) o.castShadow = o.receiveShadow = false; });
  }

  /** A turned cream-and-terracotta salt shaker on a cork foot, with a pierced metal cap. It turns about its middle. */
  private buildShaker() {
    const pivot = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = -SHAKER.pivot;
    const cream = ['#f3e4c8', '#f8edd8', '#fdf6e8'].map(rgb), terracotta = rgb('#c2643a'), peach = rgb('#e9a676');
    const glaze = this.own(smoothTexture(256, 128, (x, y, o) => {
      const v = (y + 0.5) / 128;
      rampInto(o, cream, smoothFbm2D((x / 256) * 8, v * 4, 91, 3, 8) * 2);
      const lines = Math.max(1 - smoothstep(0.008, 0.018, Math.abs(v - 0.36)), 1 - smoothstep(0.008, 0.018, Math.abs(v - 0.578)));
      mixInto(o, [o.r, o.g, o.b], peach, lines);
      mixInto(o, [o.r, o.g, o.b], terracotta, smoothstep(0.38, 0.395, v) * (1 - smoothstep(0.54, 0.555, v)));
    }));
    glaze.wrapS = THREE.RepeatWrapping;
    body.add(this.turned([[0, 0.08], [0.22, 0.08], [0.27, 0.18], [0.285, 0.34], [0.26, 0.48], [0.2, 0.58], [0.17, 0.63], [0, 0.63]], this.pbrMaterial({ map: glaze, roughness: 0.3, reflect: 0.45 }), 32));
    const corkTones = ['#9a6a3e', '#ad7a49', '#c08c58'].map(rgb);
    const corkMap = this.own(smoothTexture(128, 32, (x, y, o) => rampInto(o, corkTones, smoothFbm2D((x / 128) * 12, (y / 32) * 3, 92, 3, 12) * 2.4)));
    corkMap.wrapS = THREE.RepeatWrapping;
    const cork = this.pbrMaterial({ map: corkMap, roughness: 0.85 });
    body.add(this.turned([[0, 0], [0.24, 0], [0.26, 0.025], [0.26, 0.075], [0.23, 0.095], [0, 0.095]], cork, 32));
    const metal = this.pbrMaterial({ color: '#c3c8d0', metalness: 0.6, roughness: 0.32, reflect: 0.7 });
    body.add(this.turned([[0, 0.6], [0.195, 0.6], [0.205, 0.66], [0.185, 0.73], [0.12, 0.79], [0.05, 0.815], [0, 0.82]], metal, 32));
    const band = here(this.ringShape(0.2, 0.018, this.pbrMaterial({ color: '#8d939e', metalness: 0.6, roughness: 0.38, reflect: 0.7 })), 0, 0.615, 0);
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

  /** Loose scales: a few thin, pearly petals that fly off under the knife. */
  private scaleFlakes() {
    const petal = this.own(new THREE.CircleGeometry(0.05, 10, 0, Math.PI));
    const flakes = this.own(new THREE.InstancedMesh(petal, this.pbrMaterial({ color: '#f4f6f4', roughness: 0.2, metalness: 0.1, reflect: 0.9, side: THREE.DoubleSide }), FLAKES));
    flakes.frustumCulled = false;
    flakes.castShadow = flakes.receiveShadow = false;
    return flakes;
  }
  private showFlakes(s: Cooking, dt: number) {
    const { flaked, flying, grain: g } = this;
    if (flaked.from !== s) this.flaked = { from: s, scrapes: s.scrapes.length, next: 0 };
    else for (; flaked.scrapes < s.scrapes.length; flaked.scrapes++) {
      const { a, b } = s.scrapes[flaked.scrapes], long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      if (this.calm) continue;
      for (let i = 0; i < (long > 1 ? 9 : 2); i++) {
        const n = flaked.next++, r = (k: number) => hash2(n, k, 361) - 0.5, t = r(1) + 0.5;
        flying[n % FLAKES] = { age: 0, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t + r(2) * 0.3, vx: (b.x - a.x) / long * 1.1 + r(3) * 1.3, vy: 1.5 + r(4) * 1.1, vz: (b.z - a.z) / long * 0.7 + r(5) * 1.5, spin: r(6) * 22 };
      }
    }
    let seen = 0;
    flying.forEach((f, i) => {
      f.age += dt;
      const t = f.age, y = 0.24 + this.fish.thick * 2 + f.vy * t - 4 * t * t;
      g.scale.setScalar(0);
      if (y > 0.2 && t < 1) {
        g.position.set(f.x + f.vx * t, y, f.z + f.vz * t);
        g.rotation.set(f.spin * t, i, f.spin * t * 0.6);
        g.scale.setScalar(1);
        seen++;
      }
      g.updateMatrix();
      this.flakes.setMatrixAt(i, g.matrix);
    });
    this.flakes.instanceMatrix.needsUpdate = true;
    this.flakes.visible = seen > 0;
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
    const floor = s.phase === 'salt' ? 0.2 + this.fish.thick * 1.7 : BROTH_TOP;
    const clumps = s.seasoning ? s.saltBursts.slice(-SALT_CLUMPS) : [];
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
          if (y > floor) {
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
    // Fine cream-ivory flour: continuous, very low-contrast noise and a soft powdery bump, never square blocks.
    const tones = ['#f1debe','#f8ebd0','#fff6e0','#fffaee'].map(rgb);
    const fine = (x:number,y:number) => smoothFbm2D(x/256*24, y/256*24, 12, 4, 24, 24);
    const flour = this.own(smoothTexture(256,256,(x,y,o)=>rampInto(o,tones,1.4+(fine(x,y)-0.5)*2.4+(smoothNoise2D(x/256*6,y/256*6,13,6,6)-0.5)*0.8),true));
    const powder = this.own(smoothDataTexture(256,256,(x,y)=>0.5+(fine(x,y)-0.5)*0.9+(smoothNoise2D(x/256*64,y/256*64,14,64,64)-0.5)*0.25,true));
    const heap = this.turned([[0,0],[1.3,0],[1.08,0.095],[0.75,0.39],[0.62,0.43],[0.54,0.41],[0.32,0.11],[0,0.08]],
      this.pbrMaterial({ map:flour, bumpMap:powder, bumpScale:0.018, roughness:0.94, metalness:0, reflect:0.2 }), 48);
    flour.repeat.set(3,1);
    powder.repeat.set(3,1);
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
    const dust = this.own(smoothTexture(32,32,(x,y,o)=>{
      const d = clamp01(1-Math.hypot(x+0.5-16,y+0.5-16)/16);
      o.r=o.g=o.b=255;
      o.a=255*d*d*(3-2*d);
    }));
    heap.add(new THREE.Points(this.own(scatter),this.own(new THREE.PointsMaterial({size:0.045,color:'#fff3d1',map:dust,transparent:true,depthWrite:false}))));
    // A soft contact shadow so the heap sits on the board rather than floating over it.
    const shade = this.own(smoothTexture(128,128,(x,y,o)=>{
      const r = Math.hypot(x+0.5-64,y+0.5-64)/64*1.62;
      o.r=o.g=o.b=40;
      o.a=255*0.42*smoothstep(0.9,1.22,r)*(1-smoothstep(1.26,1.62,r));
    }));
    const contact = new THREE.Mesh(this.own(new THREE.PlaneGeometry(3.24,3.24).rotateX(-Math.PI/2)),
      this.own(new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
    contact.position.y=0.003;
    contact.renderOrder=1;
    heap.add(contact);
    return here(heap,0,0.2,0);
  }

  private brickOven() {
    const body = new THREE.Group();
    // One tile per metre: four courses of two bricks, running bond, soft recessed mortar. Everything wraps.
    const size = 256, course = size/4, long = size/2;
    const clay = ['#944527','#a24d2d','#b05633','#c56c41'].map(rgb), mortar = rgb('#683322');
    const joint = (x:number,y:number) => {
      const row = Math.floor(y/course), across = (x + (row%2)*long/2) % long, up = y % course;
      return { row, col: Math.floor((x + (row%2)*long/2)/long) % 2, gap: Math.min(up, course-up, across, long-across) };
    };
    const map = this.own(smoothTexture(size,size,(x,y,o)=>{
      const { row, col, gap } = joint(x+0.5,y+0.5);
      rampInto(o,clay,hash2(row,col,46)*1.6+smoothFbm2D(x/size*8,y/size*8,45,3,8,8)*1.6);
      mixInto(o,[o.r,o.g,o.b],mortar,1-smoothstep(1.5,4.5,gap));
    },true));
    const bump = this.own(smoothDataTexture(size,size,(x,y)=>0.35+0.5*smoothstep(1.5,5,joint(x+0.5,y+0.5).gap)+(smoothFbm2D(x/size*16,y/size*16,47,2,16,16)-0.5)*0.15,true));
    const brick = this.pbrMaterial({ map, bumpMap: bump, bumpScale: 0.03, roughness: 0.86, reflect: 0.15 });
    const stone = this.pbrMaterial({color:'#e6b27c', roughness: 0.8, reflect: 0.2});
    const iron = this.pbrMaterial({ color:'#40353b', metalness: 0.5, roughness: 0.6 });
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

  /** Wood that tiles every metre on surfaces whose texture coordinates are in metres (block()). */
  private woodTile(colors: readonly string[], seed: number) {
    const tones = colors.map(rgb);
    return this.own(smoothTexture(256,256,(x,y,o)=>{
      const u=x/256, v=y/256;
      const warp=smoothFbm2D(u*4,v*2,seed+1,2,4,2)*2;
      rampInto(o,tones,(0.5+0.5*Math.sin(v*TAU*7+warp*2.5))*1.1+smoothFbm2D(u*2,v*24,seed,3,2,24)*1.1);
    },true));
  }

  private bowl(side:number) {
    const tray = new THREE.Group();
    const glaze = this.bowlGlaze ??= this.own(smoothTexture(256,96,(x,y,o)=>
      rampInto(o,BOWL_TONES,smoothFbm2D(x/256*10,y/96*4,32,4,10)*2.6),true));
    tray.add(this.turned([[0,0],[0.44,0],[0.69,0.29],[0.69,0.36],[0.61,0.36],[0.54,0.16],[0,0.12]],this.pbrMaterial({map:glaze,roughness:0.34,reflect:0.45})));
    const rim = this.ringShape(0.66,0.038,this.pbrMaterial({color:'#ffcf86',roughness:0.3,reflect:0.45}));
    rim.rotation.x = Math.PI/2;
    tray.add(here(rim,0,0.36,0));
    this.bench.add(tray);
    return here(tray,side*2.4,0,0.25);
  }

  private milkySoup() {
    const group = new THREE.Group();
    // Painted once, shared by both pots.
    const map = this.soupMap ??= this.own(paintSoup());
    const surface = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.991,0.94,0.16,64)),this.pbrMaterial({map,glowMap:map,glowStrength:0.12,bumpMap:this.swell,bumpScale:0.5,roughness:0.26,reflect:0.5}));
    group.add(here(surface,0,-0.08,0));
    const leaves = herbs(this.pbrMaterial({roughness:0.5,side:THREE.DoubleSide}));
    this.own(leaves.geometry);
    this.own(leaves);
    group.add(leaves);
    return group;
  }

  // Carrot skin: soft growth rings around the root and gentle tone drift; u wraps around it.
  private carrotSkin = this.pbrMaterial({roughness:0.55,map:this.own(smoothTexture(256,192,(x,y,o)=>{
    const u=x/256*8, v=y/192*6;
    const tone=smoothFbm2D(u,v,8,3,8);
    mixInto(o,rgb('#ff7114'),tone<0.5?rgb('#bf390f'):rgb('#ff9a22'),Math.abs(tone-0.5)*1.3);
    const ridge=1-smoothstep(0.05,0.22,Math.abs(((y+smoothFbm2D(u,0,9,2,8)*14)/192*6.3)%1-0.5)*2-0.78);
    mixInto(o,[o.r,o.g,o.b],rgb('#ee5911'),ridge*0.6);
  }))});
  // The cut face: core, cambium ring and rim blended into each other.
  private flesh = (core => this.pbrMaterial({map:core,glowMap:core,glowStrength:0.25,roughness:0.4,reflect:0.3}))(this.carrotCore());
  private butterMat = this.smoothMaterial();
  private carrotCore() {
    const stops:[number,string][] = [[0,'#ffcd4a'],[5,'#ffcd4a'],[7,'#f9700c'],[8.6,'#ffac26'],[11.4,'#ffac26'],[12.8,'#ff7414'],[14.4,'#ce390e'],[99,'#ce390e']];
    const tex = this.own(smoothTexture(128,128,(x,y,o)=>{
      const r=Math.hypot(x+0.5-64,y+0.5-64)/4+(smoothFbm2D(x/16,y/16,32,2)-0.5)*1.2;
      let i=0;
      while (i<stops.length-2 && r>stops[i+1][0]) i++;
      const [a,ca]=stops[i], [b,cb]=stops[i+1];
      mixInto(o,rgb(ca),rgb(cb),smoothstep(a,b,r));
    }));
    return tex;
  }
  /** Carrot in the soup. All its pieces cook together. */
  private readonly cooked = carrotSkin(this.pbrMaterial({roughness:0.3,reflect:0.4}));
  /** `soft` is a piece of carrot once it is in the soup, made when it first gets there. */
  private readonly glow = this.own(new THREE.MeshBasicMaterial({map:this.own(sunkenGlow()),transparent:true,depthWrite:false}));
  private readonly disc = this.own(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2));
  private pieces: {mesh:THREE.Mesh; solid:Piece; soft?:{mesh:THREE.Mesh; under:THREE.Mesh; x:number; y:number; z:number}; part:number; center:THREE.Vector3; width:number; index:number}[]=[];
  private readonly seams = [0,1].map(part=>{
    const material=this.own(new THREE.LineBasicMaterial({color:part===1?'#ad792d':'#972e0c'}));
    const lines=new THREE.LineSegments(this.own(new THREE.BufferGeometry()),material);
    this.bench.add(lines);
    return lines;
  });
  private stamp = '';
  private solids=[ [ingredient(false)], [ingredient(true)] ];
  private processed=[0,0];
  private demo=false;
  private clearCuts() {
    for (const {mesh,soft} of this.pieces) {
      for (const m of soft?[mesh,soft.mesh]:[mesh]) { m.removeFromParent(); m.geometry.dispose(); }
      soft?.under.removeFromParent();
    }
    this.pieces=[];
  }
  override dispose() {
    this.table?.dispose();
    this.clearCuts();
    super.dispose();
  }
  private arrange(s:Cooking, preview:boolean, work:boolean, t:number) {
    const stamp=preview?'menu':s.cuts.map(list=>list.length).join('/');
    if (stamp!==this.stamp) {
      this.clearCuts();
      this.stamp=stamp;
      const lists=preview?[[-0.72,-0.08,0.58].map((x,i)=>({a:{x:x-0.1+i*0.08,z:-0.69},b:{x:x+0.1-i*0.08,z:0.69}})),[]]:s.cuts;
      lists.forEach((list,part)=>{
        if (preview!==this.demo || !list.length || this.processed[part]>list.length) {
          this.solids[part]=[ingredient(part===1)];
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
          if(part===1) this.butterTint(geo,2.84,0.51,new V(center.x,center.y-0.255,0));
          const mesh=new THREE.Mesh(geo,part===1?[this.butterMat,this.butterMat]:[this.carrotSkin,this.flesh]);
          mesh.castShadow=true;
          this.pieces.push({mesh,solid:piece,part,center,width,index});
        });
      });
      this.demo=preview;
    }
    if (this.pieces.some(p=>p.part===0 && !p.soft) && (!work || !s.slicing)) this.soften();
    this.cooked.cook(work?s.tender:1);
    this.pieces.forEach(({mesh,soft,part,center,width,index},i)=>{
      const mid=center.x;
      const butter=part===1, side=butter?1:0;
      mesh.visible=false;
      if (soft) soft.mesh.visible=soft.under.visible=false;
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
        here(mesh,mid*0.36+(side?-1:1)*slide*1.16,0.32+0.055*(index%2)+Math.sin(slide*Math.PI)*0.18,(butter?0.09:0.17)*Math.cos(i*4));
        return;
      }
      const parent=work?this.soup:this.served;
      if (!soft) {
        // Butter melts away while the soup is stirred.
        const left=!work || s.phase==='simmer' ? 0 : s.phase==='stir' ? 1-s.count/2 : 1;
        if (left<0.03) return;
        if(mesh.parent!==parent) parent.add(mesh);
        const a=index*2.4+0.7;
        mesh.visible=true;
        mesh.scale.setScalar(0.29*Math.sqrt(left));
        mesh.rotation.set(0.12*Math.cos(i*7),a,0.12*Math.sin(i));
        here(mesh,Math.sin(a)*0.34,0.02*left,Math.cos(a)*0.34);
        return;
      }
      const {mesh:chunk,under,x,y,z}=soft;
      if(chunk.parent!==parent) parent.add(chunk,under);
      chunk.visible=under.visible=true;
      here(chunk,x,y+(this.calm?0:Math.sin(t*2+index*1.7)*0.01),z);
    });
  }

  /** Lays the cut carrot out for the soup. It keeps its true size however it was cut. */
  private soften() {
    const carrot=this.pieces.filter(p=>p.part===0);
    const made=carrot.map(({solid})=>softPiece(solid,carrot.length<=16));
    const seats=floating(made.map(({reach})=>Math.max(reach.x,reach.z)*CHUNK));
    carrot.forEach((piece,i)=>{
      const {geo,reach}=made[i];
      const mesh=new THREE.Mesh(geo,this.cooked.material), under=new THREE.Mesh(this.disc,this.glow);
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.scale.setScalar(CHUNK);
      // Thin slices lean over and show their face; longer pieces lie down.
      const lean=1.2*(1-smoothstep(0.22,0.6,piece.width));
      mesh.rotation.set(0.5*Math.sin(i*5.3),i*1.9+0.6,(i%2?1:-1)*(lean+0.16));
      // Big pieces sit deep; small ones float up, so each still shows as carrot.
      const half=(lean>0.6?Math.min(reach.x,reach.z)*0.6+0.12:Math.min(reach.y,reach.z))*CHUNK;
      const y=Math.max(-0.02,0.085-half);
      under.scale.set(reach.x*CHUNK+0.07,1,Math.max(reach.y,reach.z)*CHUNK+0.07);
      under.rotation.y=mesh.rotation.y;
      under.renderOrder=1;
      here(under,seats[i].x,0.003,seats[i].z);
      piece.soft={mesh,under,x:seats[i].x,y,z:seats[i].z};
    });
  }

  /** Height the knife works at: the top of what is being cut. */
  private topOf(s:Cooking) { return s.phase==='clean' ? 0.2+this.fish.thick*1.8 : s.slicing?0.63:1.08; }
  cutAt(s:Cooking,x:number,y:number) {
    this.aim(x,y);
    const pt=this.ray.ray.intersectPlane(new THREE.Plane(new V(0,1,0),-this.topOf(s)),this.tip);
    if (pt) return {x:pt.x,z:pt.z};
  }

  validStroke(s:Cooking,line:Stroke) {
    if (s.slicing) return this.solids[s.part].some(piece=>split(piece,line).length>1);
    if (s.phase==='clean') return this.fish.touches(line);
    const scale=(p:{x:number;z:number})=>({x:p.x/1.42,z:p.z/0.9});
    return groove(0,0,{a:scale(line.a),b:scale(line.b)})<0.94;
  }

  hit(s:Cooking,x:number,y:number) {
    this.aim(x,y);
    if (s.phase==='bake') return this.ray.intersectObject(this.loaf,true).length || this.ray.intersectObject(this.peel).length ? 0 : -1;
    if (s.phase==='add') return this.bowls.findIndex((b,i)=>!s.poured[i] && this.ray.intersectObject(b,true).length>0);
    if (s.slicing || s.phase==='score' || s.phase==='clean') return 0;
    if (s.phase==='grill') return this.ray.intersectObject(this.fish.group,true).length || (this.slice.visible && this.ray.intersectObject(this.slice,true).length) ? 0 : -1;
    if (s.seasoning) {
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

  /** The feast dishes, set up when the first of them is looked at. */
  private table: FeastTable | null = null;
  private readonly serving = this.board();
  private readonly hearth = new THREE.Group();
  private hearthPeel: THREE.Object3D | null = null;
  /** How high the pan is held over the stove once it is off the fire. */
  private panLift = 0;
  /** Fire on the stove in front of the pot or the pan. */
  private burner: THREE.Mesh | null = null;
  private layTable() {
    // A copy shares its shapes and materials with the original on the bench.
    const copy = (o: THREE.Object3D) => {
      const twin = o.clone();
      twin.visible = true;
      twin.position.set(0,0,0);
      twin.rotation.set(0,0,0);
      return new THREE.Group().add(twin);
    };
    const table = this.table = new FeastTable({ ...this.kit, grain: this.bread.grain, jug: () => copy(this.jug), flour: () => copy(this.flour), spoon: () => copy(this.spoon) });
    this.hearthPeel = here(copy(this.peel),0,0.235,0);
    this.hearth.add(copy(this.oven), this.hearthPeel);
    this.scene.add(table.group,this.serving,this.hearth);
    return table;
  }
  /** The point under the pointer at the height the step is worked at. */
  mealPoint(s:Cooking,x:number,y:number){
    this.aim(x,y);
    const grate=s.phase==='grate', high=grate?GRATER.y+.2+(this.table?.group.position.y??0):s.phase==='noodle'?.32:.82;
    const p=this.ray.ray.intersectPlane(new THREE.Plane(new V(0,1,0),-high),new V());
    return p;
  }
  render(s: Cooking, mode: 'menu'|'cook'|'done', time: number, dt: number) {
    const preview = mode === 'menu', work = mode === 'cook', bread = s.dish === 'food_milk_bread', grilled = s.dish === 'food_grilled_fish';
    const roast=work&&!s.ready&&s.phase==='roast';
    this.hearth.visible=roast;
    // The pot and the pan stand on the stove, not on the board.
    const stove=work&&!s.ready&&STOVE_STEPS[s.dish]?.includes(s.phase);
    this.serving.visible=s.feast&&!roast&&!stove;
    if(this.burner)this.burner.visible=!!stove;
    if(this.table)this.table.group.visible=s.feast;
    if(s.feast){
      // The last step ends with the dish coming down onto the board, and that is the result.
      const landing=!preview&&(!work||s.ready);
      const table=this.table??this.layTable(), {group}=table;
      this.bench.visible=this.breadPlate.visible=this.soupPlate.visible=this.fishPlate.visible=false;
      if(this.hand)this.hand.visible=false;
      this.moveCamera(preview?menuView:roast?ovenView:!work||s.ready?served:s.phase==='noodle'?noodleView:s.slicingMeal||['spread','layer','grate',...PLACED].includes(s.phase)?SHOTS.top:prep,dt);
      this.serving.position.x=preview&&!this.stacked.matches?-1.32:0;
      // In, and out again to the front of the oven, where it steams until the next step.
      const out=!roast?0:s.heating?1-clamp01(s.elapsed*2):s.lifted?smoothstep(0,1,clamp01(s.elapsed*1.5)):1, front=1.8*out;
      group.position.set(this.serving.position.x,landing?Math.max(0,1-this.shown*4)**2*1.7:0,front);
      this.hearthPeel!.position.z=front;
      if(landing){
        if(this.shown<.25&&this.shown+dt>=.25)this.onLand?.(1);
        this.shown+=dt;
      }else this.shown=0;
      // The food stays rigid. Only its vertical position rebounds.
      this.panLift+=((s.lifted&&s.phase==='fry'?.45:0)-this.panLift)*Math.min(1,dt*6);
      if(stove)group.position.y=-.15+this.panLift;
      // In the oven the food lies on the peel, small enough to go through the mouth with room to spare.
      group.scale.setScalar(roast?IN_OVEN:1);
      if(roast)group.position.y=.285-.19*IN_OVEN;
      if(landing&&this.shown>.25)group.position.y=.11*Math.max(0,Math.sin(Math.min(1,(this.shown-.25)/.22)*Math.PI));
      table.draw(s,preview,time);
      this.heat+=((s.heating?.75+.25*s.burn:stove||roast?.36:0)-this.heat)*Math.min(1,dt*6);
      this.showFire(time);
      this.fireLight.color.set('#ff9a3c');
      if(roast)this.fireLight.position.set(0,1.25,-.57);
      else {this.fireLight.position.set(0,.1,2.3);this.fireLight.intensity*=.35;}
      if(stove&&!this.burner&&this.flames[1]) {
        this.burner=this.flames[1].clone();
        this.scene.add(this.burner);
      }
      if(this.burner&&stove) {
        this.burner.scale.set(1.35,.35+this.heat*.75,1);
        here(this.burner,0,-.02,1.42);
      }
      const cloud=s.lifted?Math.max(0,1-s.elapsed/1.4):0;
      this.steam(time,s.heating?.5+s.burn:s.lifted?.55+cloud*.9:!preview&&s.ready&&s.dish!=='food_cake'?.36:0,1,roast&&s.lifted?.75:1.1,front,cloud,this.scene,s.heating?s.burn:0);
      this.showStars(dt);
      this.renderer.render(this.scene,this.camera);
      return;
    }
    const shot = preview ? menuView : !work ? served : s.phase === 'bake' ? ovenView : s.phase === 'grill' ? grillView :
      s.slicing || s.phase === 'clean' ? SHOTS.top : s.phase === 'simmer' ? SHOTS.near : s.phase === 'stir' || s.phase === 'score' ? SHOTS.top : prep;
    this.moveCamera(shot,dt);
    this.seams.forEach((lines,i)=>{lines.visible=work && s.part===i && s.count>0;});
    if (grilled) {
      if (this.pieces.length) { this.clearCuts(); this.stamp=''; }
      this.showFish(s,preview,work);
    }
    else if (!bread) {
      this.arrange(s,preview,work,time);
    }
    else {
      if (this.pieces.length) { this.clearCuts(); this.stamp=''; }
      this.bread.follow(preview?sample:s.marks);
      if (!work) this.bread.bake(this.platedLoaf,preview?1:clamp01(s.heat/GOLD[0]),preview?0:s.burn);
    }
    const cloud = bread && s.ready && work ? Math.max(0,1-s.elapsed/1.4):0;
    const hot = work && (s.phase==='stir'||s.phase==='simmer');
    const smoke = (bread || grilled) && work && s.heating ? s.burn : 0;
    const steam = preview?0:grilled && work?(s.laid>0.9?0.28+Math.max(...s.toast)*0.4:s.ready?0.5:0):s.ready?0.52+cloud*0.95:hot?0.4+s.cooked*0.6:0;
    const z = !work ? servedForward : bread ? (s.ready ? 1.84*(1-s.ovenDepth) : 0.72) : grilled ? GRATE.z : 0;
    const plate = bread ? this.breadPlate : grilled ? this.fishPlate : this.soupPlate;
    this.bench.visible = work;
    this.breadPlate.visible = !work && bread;
    this.soupPlate.visible = !work && !bread && !grilled;
    this.fishPlate.visible = !work && grilled;
    // The one fish moves between the bench and its platter, so every mode has to set this, not only cooking.
    this.fish.group.visible = grilled;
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
      } else if (bread || grilled) this.showResult(plate,dt);
      else this.landBowl(dt);
    }
    const bowlLift = !bread && !grilled && mode==='done' ? plate.getObjectByName('food')!.position.y-boardSurface : 0;
    this.steam(time,smoke>0?smoke*2.6:steam,1,bread?1.04:grilled?(work?1.35:0.75):1.46+bowlLift,z,cloud+smoke*0.7,this.scene,smoke);
    this.showStars(dt);
    this.cooked.level(work?this.soup:this.served);
    this.renderer.render(this.scene,this.camera);
  }

  /** Puts the fish on the board, over the fire or on its platter, looking as far along as the cook has got. */
  private showFish(s: Cooking, preview: boolean, work: boolean) {
    const { fish } = this;
    fish.become(s.picks.fish ?? 'silver_crucian');
    const home = work ? this.bench : this.platter;
    if (fish.group.parent !== home) home.add(fish.group);
    if (preview) fish.example();
    else {
      fish.follow(s);
      // The side that starts out lowest meets the fire first.
      fish.toast(s.toast[1], s.toast[0]);
    }
    if (!work) {
      fish.group.rotation.set(0, 0, 0);
      here(fish.group, -0.04, 0.05 + fish.thick, -0.08);
      return;
    }
    if (s.phase !== 'grill') {
      fish.group.rotation.set(0, 0, 0);
      here(fish.group, 0, 0.19 + fish.thick, 0);
      return;
    }
    // Over the grate: laid down, thrown over once, and lifted off turned back again.
    const part = s.turned % 1, over = Math.floor(s.turned) + smoothstep(0.14, 0.86, part);
    const laid = smoothstep(0, 1, s.laid), hop = this.calm ? 0 : Math.sin(Math.PI * clamp01((part - 0.05) / 0.9));
    const up = (1 - laid) * (s.ready ? 0.5 : 0.8) + (s.ready ? 0 : hop * 0.8);
    // Edge-on it stands taller than it is thick, so it keeps clear of the bars while turning.
    const clear = s.ready ? 0.3 * Math.sin(Math.PI * part) : 0;
    fish.group.rotation.set(-Math.PI * over, 0, 0);
    here(fish.group, 0, GRATE.top + fish.thick * 0.96 + up + clear, GRATE.z);

    const { slice } = this;
    const flipping = s.side === 1 && !s.ready && part > 0;
    const away = s.laid < 1 ? 0 : flipping ? smoothstep(0.5, 0.95, part) : 1;
    slice.visible = away < 1;
    if (!slice.visible) return;
    if (flipping) {
      // Under the fish until it tips over, then back to the cook.
      slice.rotation.set(-Math.PI * Math.min(over, 0.55), 0, 0);
      const lean = -slice.rotation.x, low = fish.thick * 1.05;
      here(slice, 0, fish.group.position.y - Math.cos(lean) * low, GRATE.z + Math.sin(lean) * low + away * 2.6);
    } else {
      slice.rotation.set(0, 0, 0);
      const slide = smoothstep(0.72, 1, s.laid);
      here(slice, 0, GRATE.top + 0.03 + up, GRATE.z + (s.ready ? 0 : slide * 2.4));
    }
  }

  private animate(s: Cooking, t: number, dt: number) {
    const p = s.phase, press = Math.sin(Math.PI*s.pulse);
    const bread = s.dish === 'food_milk_bread', bake = p === 'bake';
    const adding = p==='add';
    const grill = p === 'grill', wood = WOODS[s.picks.wood ?? 'pine_log'];
    const stove = adding || p==='season' || p==='stir' || p==='simmer';
    const browning = bake ? clamp01(s.heat/GOLD[0]) : s.ready ? 1 : clamp01(s.cooked*1.55);
    this.heat += ((bake || stove || grill ? 0.32 + browning*0.65 : 0) - this.heat)*Math.min(1,dt*9);
    this.showFire(t);
    const flame=this.flames[1];
    if (flame) {
      if (grill) {
        // The basket burns with its own flames.
        flame.visible=false;
        this.basket.kindle(flame);
      } else if (bake) {
        flame.visible=true;
        flame.position.set(0,0.34,-0.71);
        flame.scale.set(1.84,1.58+browning*0.94,1);
      } else {
        flame.position.set(0,0.02,1.02);
        flame.scale.x=1;
      }
    }
    this.fireLight.color.set(grill ? wood.fire : '#ff9a3c');
    this.basket.group.visible=grill;
    if (!grill) this.slice.visible=false;
    else this.basket.burn(s.picks.wood ?? 'pine_log',this.heat,t,this.calm);
    if (s.dish==='food_grilled_fish') this.showFlakes(s,dt);
    else this.flakes.visible=false;
    if (grill) this.fireLight.position.set(0,0.72,GRATE.z+0.75);
    else this.fireLight.position.set(0,bake?1.25:-0.35,bake?-0.57:2.3);
    this.boardTop.visible=!stove && !bake && !grill;
    this.oven.visible=bake;
    this.pot.visible=this.soup.visible=stove;
    this.pot.position.y=s.ready && stove ? 0.23*clamp01(s.elapsed*2):0;
    this.soup.position.y=1.16+this.pot.position.y;
    this.soup.rotation.y=s.angle*0.85+t*0.15;
    this.soup.getObjectByName('herbs')!.visible=!adding && p!=='season';
    const surface=this.soup.children[0] as THREE.Mesh<THREE.CylinderGeometry,THREE.MeshStandardMaterial>;
    // Thin at first; butter and carrot make it richer.
    surface.material.color.copy(THIN_MILK).lerp(RICH_MILK,s.tender);
    this.shaker.visible=s.seasoning;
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
    this.bread.bake(this.loaf,bake?browning:0,bake?s.burn:0);
    this.line.visible=!!s.guide;
    if(s.guide) {
      const {a,b}=s.guide;
      const top=this.topOf(s);
      this.line.geometry.attributes.position.setXYZ(0,a.x,top,a.z);
      this.line.geometry.attributes.position.setXYZ(1,b.x,top,b.z);
      this.line.geometry.attributes.position.needsUpdate=true;
    }
    if (this.knife) {
      this.knife.visible=false;
      if (!this.blade) this.blade=this.makeBlade(this.knife);
    }
    if (this.blade) {
      const clean=p==='clean';
      this.blade.visible=s.slicing || p==='score' || clean;
      // Scraping keeps the knife on the skin; scoring lifts it between strokes.
      const y=p==='score'?1.32:clean?this.topOf(s)+(s.scraping?0.05:0.3):0.99;
      const {x,z}=s.cursor;
      const yaw=s.guide?Math.atan2(s.guide.a.x-x,s.guide.a.z-z):0;
      const angle=yaw>Math.PI/2?yaw-Math.PI:yaw< -Math.PI/2?yaw+Math.PI:yaw;
      here(this.blade,x,y-press*(y-(s.slicing?0.29:clean?this.topOf(s)-0.02:0.92)),z);
      this.blade.rotation.set(Math.PI/2-0.12,angle,0,'YXZ');
      this.blade.rotateY(-0.89);
      this.blade.scale.setScalar(Math.max(0.42,Math.min(0.71,(2.08-z)/2.45)));
    }
    if (this.hand && !s.locked && !s.drag && !s.count && !s.slicing && !cookingHeat(p) && p!=='score' && !(p==='clean' && s.scaled)) {
      this.hand.visible=true;
      this.hand.quaternion.copy(this.camera.quaternion);
      const wave=this.calm?0:Math.sin(t*5)*0.08;
      if (s.scraping) {
        this.hand.visible=!s.scrapes.length;
        here(this.hand,SCALES.x+(this.calm?0:Math.cos(t*2.6)*0.7),1.02,0.3);
      }
      else if (p==='pour' || adding) here(this.hand,-2.4+Math.max(0,Math.sin(t*3))*0.41,(adding?0.63:1.25)+wave,0.45);
      else if (p==='stir') here(this.hand,Math.cos(t*2.6)*0.61,1.38,Math.sin(t*2.6)*0.61);
      else if (s.seasoning) {
        this.hand.visible=!s.shakerHeld && !s.sprinkles;
        here(this.hand,shakerStand.x-Math.max(0,Math.sin(t*3))*0.41,1.05+wave,shakerStand.z+0.2);
      }
      else here(this.hand,0,0.92+wave,0.4);
    }
  }
}
