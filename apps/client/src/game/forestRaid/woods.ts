import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { groundTexture, wallTexture } from '../fieldTiles';
import { forest } from '../hunt3d/stages/forest';
import { propSrc } from '../hunt3d/stage';
import { pictureUrl } from '../pictures';
import { centre, width, elevation } from './layout';

export const plane = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
const loader = new T.TextureLoader();
export async function picture(url: string) {
  const tex = await loader.loadAsync(pictureUrl(url));
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.NearestFilter;
  return tex;
}
export function glow() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!,
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, 'white');
  g.addColorStop(0.28, '#ffffff88');
  g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(c);
}
export async function woods(scene: T.Scene) {
  const { sin, cos, PI } = Math;
  let seed = 2155;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  scene.background = new T.Color('#c3e5cd');
  scene.fog = new T.Fog('#94c3ae', 21, 58);
  const sun = new T.DirectionalLight('#fff0ca', 2.1);
  sun.position.set(-7, 11, 6);
  scene.add(sun, new T.HemisphereLight('#f9ffed', '#799bb0', 1.65));
  const mats = new Map<string, T.MeshBasicMaterial>();
  const keys = [
    'forest_cedar',
    'forest_hollow_king',
    'forest_root_arch',
    'forest_root_tangle',
    'forest_leaning_trunk',
    'forest_shrine',
    'forest_vine_tree',
    'forest_stump',
    'forest_fallen_log',
    'forest_fern',
    'forest_broadleaf',
    'forest_glowcaps',
    'forest_redcaps',
    'forest_moss_rock',
    'forest_close_fern',
    'forest_ridge1',
    'bush',
    'oak',
    'ruin_column',
  ];
  await Promise.all(
    keys.map(async (k) => {
      const src =
        k === 'ruin_column'
          ? './assets/maps/life-common/ruin_column.webp'
          : propSrc('zone1_forest', k, forest.props[k]);
      mats.set(k, new T.MeshBasicMaterial({ map: await picture(src), alphaTest: 0.42, side: T.DoubleSide }));
    }),
  );
  const soft = glow();
  const mist: T.Sprite[] = [];
  function light(x: number, y: number, z: number, r: number, color: string, strength = 0.7) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color,
        blending: T.AdditiveBlending,
        opacity: strength,
        depthWrite: false,
      }),
    );
    m.position.set(x, y, z);
    m.scale.setScalar(r);
    scene.add(m);
    return m;
  }
  const groups = new Map<string, T.Matrix4[]>();
  function plant(k: string, x: number, z: number, h: number, y = elevation(x), flip = rand() > 0.5) {
    const pic = mats.get(k)!.map!.image;
    const m = new T.Matrix4().makeScale(((h * pic.width) / pic.height) * (flip ? -1 : 1), h, 1);
    m.setPosition(x, y - 0.07, z + centre(x));
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(m);
  }
  const moss = groundTexture('moss'),
    dirt = groundTexture('dirt_road'),
    rock = wallTexture('mossy_rock', 'face');
  // Separate indexed ribbons follow the same curve as movement and shadows.
  function strip(
    a: number,
    b: number,
    tex: T.Texture,
    edge: (x: number, t: number) => [number, number],
    scale = 4,
  ) {
    const vs: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      colors: number[] = [];
    for (let i = 0; i <= (b - a) * 3; i++)
      for (let j = 0; j <= 16; j++) {
        const x = a + i / 3,
          [z, y] = edge(x, j / 16);
        vs.push(x, y, centre(x) + z);
        uv.push(x / scale, (z - y) / scale);
        const shade =
          0.78 + 0.12 * sin(x * 0.84 + z * 0.37) + 0.08 * cos(x * 1.5 - z * 0.74) + 0.06 * sin(z * 2 + x * 2);
        colors.push(shade, shade * 1.08, shade * 0.94);
        const n = i * 17 + j;
        if (i && j) idx.push(n - 18, n - 17, n, n - 18, n, n - 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(idx);
    scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, vertexColors: true })));
  }
  for (const [a, b] of [
    [-23, 28],
    [44, 130],
  ]) {
    strip(a, b, dirt, (x, t) => [(t * 2 - 1) * (width(x) + 0.6), elevation(x)]);
    for (const d of [-1, 1]) {
      strip(a, b, moss, (x, t) => [
        d * (width(x) - 0.25 + 0.24 * sin(2 * x + d) + 0.2 * cos(5 * x) + t * 15),
        elevation(x) + 0.014 + t * (d < 0 ? 2 : -0.6),
      ]);
    }
    const edge = b === 28 ? 28 : 44;
    const bank = new T.Mesh(
      new T.PlaneGeometry(40, 8, 40, 1),
      new T.MeshBasicMaterial({ map: rock, side: T.DoubleSide }),
    );
    // Meet the sloped verge at the cut, including the higher bank behind the bridge.
    const rim = bank.geometry.getAttribute('position');
    for (let i = 0; i <= 40; i++) {
      const depth = i - 20;
      const rise = Math.max(0, Math.abs(depth) - width(edge)) / 15;
      rim.setY(i, 4 + rise * (depth > 0 ? 2 : -0.6));
    }
    bank.rotation.y = PI / 2;
    bank.position.set(edge, -2.4, -2);
    rock.repeat.set(10, 2);
    scene.add(bank);
  }
  strip(-23, 130, moss, (x, t) => [-13 - 25 * t, 1 + 7 * t + sin(x / 6)]);
  for (let x = -32; x < 174; x += 60) plant('forest_ridge1', x, -36, 14, 5);
  for (let x = -18; x < 133; x += 1.8 + rand() * 2) {
    plant(rand() > 0.42 ? 'forest_cedar' : 'oak', x, -19 - rand() * 12, 12 + rand() * 10, 2);
    plant(
      rand() > 0.6 ? 'forest_vine_tree' : 'forest_leaning_trunk',
      x + 1,
      -14 - rand() * 4,
      9 + rand() * 6,
      1.4,
    );
  }
  const pick = (a: string[]) => a[Math.floor(rand() * a.length)];
  for (let x = -15; x < 126; x += 0.63 + rand() * 0.6) {
    if (x > 27.8 && x < 44.2) continue;
    const w = width(x);
    if (rand() < 0.36) plant('forest_cedar', x, -w - 5 - rand() * 4, 10 + rand() * 6);
    plant('bush', x, -w - 2 - rand() * 2, 1.6 + rand() * 1.6);
    for (const d of [-1, 1]) {
      plant(
        pick(['forest_broadleaf', 'forest_fern', 'forest_moss_rock', 'forest_root_tangle']),
        x,
        d * (w + 0.25 + rand()),
        0.49 + rand() * 0.56,
      );
      if (rand() < 0.45)
        plant(
          x < 47 ? 'forest_redcaps' : 'forest_glowcaps',
          x + 0.6,
          d * (w + rand() * 0.7),
          0.44 + rand() * 0.42,
        );
    }
    plant(pick(['forest_close_fern', 'bush', 'forest_moss_rock']), x, w + 2 + rand() * 1.4, 1.2 + rand() * 1.8);
    if (rand() < 0.24) plant(pick(['forest_stump', 'forest_fallen_log']), x, -w - 1.6, 1.5);
  }
  for (const x of [-4, 15, 26, 48, 55, 78, 107]) plant('forest_root_arch', x, -width(x) - 2.6, 5.8);
  for (const x of [4, 21, 49, 60, 69, 76, 86, 101]) {
    plant('forest_shrine', x, -width(x) - 0.9, 3.4);
    light(x, elevation(x) + 1.7, centre(x) - width(x) - 0.5, 3, '#62ffc8');
  }
  for (const x of [57, 62, 72, 77, 84, 89, 100, 105]) {
    plant('ruin_column', x, -width(x) - 1.8, 4 + rand() * 2);
    if (x < 84) plant('ruin_column', x, width(x) + 2.4, 2.3);
  }
  plant('forest_hollow_king', 95, -9.2, 17, 4.85, false);
  plant('forest_hollow_king', -1, -8, 13);
  // Close the upstream end of the gorge with terraced banks and a waterfall.
  const crag = new T.Mesh(new T.BoxGeometry(18, 6, 4), new T.MeshLambertMaterial({ map: rock }));
  crag.position.set(36, 0, -16);
  scene.add(crag);
  for (let i = 0; i < 16; i++) {
    const x = 27 + i * 1.2;
    plant('forest_moss_rock', x, -12, 1 + rand(), 2.4);
    plant('forest_fern', x, -11.6, 0.9 + rand(), 2.9);
    if (x < 33 || x > 39) plant('forest_moss_rock', x, -10.6, 3 + rand() * 2, -1.45);
  }
  for (let i = 0; i < 8; i++) {
    plant('forest_moss_rock', i % 2 ? 28.6 : 43.4, i * 3 - 10, 1.5 + rand(), -1.45);
    const plume = light(33 + i * 0.85, -1.2, -13, 3.2, '#bdfaff', 0.7);
    mist.push(plume);
  }
  const fallsTex = groundTexture('puddle');
  fallsTex.repeat.set(3, 0.35);
  const falls = new T.Mesh(
    new T.PlaneGeometry(6, 4.6),
    new T.MeshBasicMaterial({ map: fallsTex, color: '#a8f8ff' }),
  );
  falls.position.set(36, 0.81, -13.9);
  scene.add(falls);
  const ribbon = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ color: '#c1ffff', transparent: true, opacity: 0.52 }),
    94,
  );
  ribbon.frustumCulled = false;
  scene.add(ribbon);
  for (const [k, poses] of groups) {
    const mesh = new T.InstancedMesh(plane, mats.get(k)!, poses.length);
    poses.forEach((m, i) => mesh.setMatrixAt(i, m));
    scene.add(mesh);
  }

  // Planks, piling caps, and two sagging ropes on each side.
  const boards: T.BufferGeometry[] = [];
  function timber(x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    boards.push(new T.BoxGeometry(w, h, d).rotateZ(angle).translate(x, y, z));
  }
  for (let x = 28.25; x < 44; x += 0.5) {
    timber(x, elevation(x) - 0.095, -2, 0.489, 0.19, 5.4 + rand() * 0.25, elevation(x + 0.5) - elevation(x - 0.5));
  }
  for (const d of [-1, 1]) {
    for (let x = 28; x <= 44; x += 2) {
      const y = elevation(x),
        z = -2 + d * 2.4;
      timber(x, y - 0.1, z, 0.25, 2.55, 0.25);
      timber(x, y + 0.96, z, 0.31, 0.16, 0.31);
      if (x % 4 === 0) {
        light(x, y + 1.33, z, 1.65, '#ffbf53');
        const lamp = new T.Mesh(new T.OctahedronGeometry(0.19), new T.MeshBasicMaterial({ color: '#fff4ad' }));
        lamp.position.set(x, y + 1.33, z);
        scene.add(lamp);
      }
      if (x === 44) continue;
      for (const h of [0.42, 0.94]) {
        const curve = new T.CatmullRomCurve3(
          [0, 1, 2].map((i) => new T.Vector3(x + i, elevation(x + i) + h - (i === 1 ? 0.21 : 0), z)),
        );
        boards.push(new T.TubeGeometry(curve, 8, 0.046, 5, false));
      }
    }
  }
  const bridge = mergeGeometries(boards);
  boards.forEach((g) => g.dispose());
  scene.add(new T.Mesh(bridge, new T.MeshLambertMaterial({ map: groundTexture('plank'), side: T.DoubleSide })));
  const water = groundTexture('puddle');
  water.repeat.set(4, 9);
  const river = new T.Mesh(new T.PlaneGeometry(16, 40), new T.MeshBasicMaterial({ map: water, color: 0x94ffff }));
  river.rotation.x = -PI / 2;
  river.position.set(36, -1.4, -2);
  scene.add(river);
  const foam = new T.InstancedMesh(
    new T.PlaneGeometry(0.7, 0.045),
    new T.MeshBasicMaterial({ color: 0xb1f5e9, transparent: true, opacity: 0.68 }),
    180,
  );
  scene.add(foam);
  // Old paving stones lead up the final ascent.
  const cobble = groundTexture('pebble');
  const stones = new T.InstancedMesh(
    new T.CylinderGeometry(0.52, 0.56, 0.13, 7),
    new T.MeshLambertMaterial({ map: cobble, color: '#c8b489' }),
    60,
  );
  for (let i = 0; i < 60; i++) {
    const x = 54 + (i % 20) * 1.6 + rand() * 0.53,
      z = centre(x) + (Math.floor(i / 20) - 1) * 1.34 + rand() * 0.55;
    const m = new T.Matrix4().makeRotationZ(elevation(x + 0.5) - elevation(x - 0.5));
    m.multiply(new T.Matrix4().makeRotationY(rand() * 0.75));
    const size = rand() * 0.74 + 0.32;
    m.scale(new T.Vector3(1.43 * size, 0.8, 1.18 * size)).setPosition(x, elevation(x) - 0.031, z);
    stones.setMatrixAt(i, m);
  }
  scene.add(stones);
  const disk = new T.Mesh(
    new T.CircleGeometry(6.1, 80),
    new T.MeshBasicMaterial({ map: groundTexture('ruin_tile'), color: '#958b76' }),
  );
  disk.material.map!.repeat.set(3, 3);
  disk.rotation.x = -PI / 2;
  disk.position.set(94, 4.922, 0);
  scene.add(disk);
  for (const r of [3.4, 5.65, 5.87]) {
    const ring = new T.Mesh(new T.RingGeometry(r, r + 0.066, 96), new T.MeshBasicMaterial({ color: '#ffdc90' }));
    ring.rotation.x = -PI / 2;
    ring.position.set(94, 4.94, 0);
    scene.add(ring);
  }
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ color: '#ffe395', transparent: true, opacity: 0.78 }),
    96,
  );
  for (let i = 0; i < 96; i++) {
    const a = (i * PI) / 48;
    const m = new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeRotationX(-PI / 2));
    m.scale(new T.Vector3(i % 8 ? 0.033 : 0.13, i % 8 ? 0.16 : 0.72, 1)).setPosition(
      94 + 5.13 * sin(a),
      4.95,
      5.13 * cos(a),
    );
    marks.setMatrixAt(i, m);
  }
  scene.add(marks);
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6;
    const stone = new T.Mesh(new T.OctahedronGeometry(0.22), new T.MeshBasicMaterial({ color: '#ffe3a0' }));
    stone.position.set(94 + 4.32 * sin(a), 4.955, 4.32 * cos(a));
    stone.scale.set(0.55, 0.1, 1.7);
    stone.rotation.y = a;
    scene.add(stone);
  }
  const shafts = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: soft,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.24,
      color: '#fff4a3',
    }),
    40,
  );
  for (let i = 0; i < 40; i++) {
    const x = i * 3.3 - 7; // Inclined sun shafts behind the combat lane.
    shafts.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationZ(0.42)
        .scale(new T.Vector3(0.8 + rand() * 4, 24, 1))
        .setPosition(x, 7 + elevation(x), -4 - rand() * 4),
    );
  }
  scene.add(shafts);
  const dust = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      map: soft,
      size: 0.17,
      transparent: true,
      color: 0xffef99,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  // Seed the entire trail once. Camera tracking and boss close-ups must not move the motes.
  const motes = Array.from({ length: 1080 }, () => {
    const x = -15 + rand() * 138;
    return {
      x,
      y: elevation(x) + 0.55 + rand() * 7.6,
      z: centre(x) - 12 + rand() * 17,
      phase: rand() * 2 * PI,
      speed: 0.35 + rand() * 0.5,
    };
  });
  const positions = new T.BufferAttribute(new Float32Array(motes.length * 3), 3).setUsage(T.DynamicDrawUsage);
  dust.geometry.setAttribute('position', positions);
  dust.frustumCulled = false;
  scene.add(dust);
  const transform = new T.Matrix4();
  return (t: number, focus: number) => {
    water.offset.y = t * 0.16;
    fallsTex.offset.y = t * 0.8;
    for (let i = 0; i < mist.length; i++) mist[i].position.y = -1 + 0.33 * sin(t * 2 + i);
    // Cool the grove towards the altar, keeping actors readable.
    const shade = T.MathUtils.clamp((focus - 48) / 29, 0, 1);
    for (const [key, m] of mats) {
      const deep = key === 'bush' || key === 'forest_cedar' || key === 'forest_leaning_trunk';
      m.color.setRGB((deep ? 0.75 : 1) - shade * 0.4, (deep ? 0.88 : 1) - shade * 0.12, 1 + shade * 0.14);
    }
    shafts.material.opacity = 0.3 + shade * 0.15;
    if (Math.abs(focus - 36) < 24) {
      for (let i = 0; i < 94; i++) {
        const y = 3 - ((i * 0.71 + t * (5 + (i % 4)) + sin(i * 57) * 3) % 4.55);
        ribbon.setMatrixAt(
          i,
          transform
            .makeScale(0.025 + (i % 4) * 0.027, 0.24 + (i % 5) * 0.12, 1)
            .setPosition(36 + sin(i * 15.73) * 2.94, y, -13.83),
        );
      }
      ribbon.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 180; i++)
        foam.setMatrixAt(
          i,
          transform
            .makeRotationX(-PI / 2)
            .setPosition(28 + ((i * 7.417) % 16), -1.37, ((i * 1.21 + t * (1 + (i % 4))) % 36) - 20),
        );
      foam.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < positions.count; i++) {
      const m = motes[i];
      const a = t * m.speed + m.phase;
      positions.setXYZ(i, m.x + sin(a) * 0.72, m.y + sin(a * 1.43) * 0.38, m.z + cos(a) * 0.34);
    }
    positions.needsUpdate = true;
  };
}
