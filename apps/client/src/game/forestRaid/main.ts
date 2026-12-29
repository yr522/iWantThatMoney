import * as T from 'three';
import { DUNGEON_ZONES, normalizeAppearance } from '@moratorium/shared';
import { bakeAvatarCanvas } from '../avatarRenderer';
import { FieldShadows } from '../fieldShadows';
import { stages, centre, width, elevation, smooth, statScale, type Kind } from './layout';
import { woods, plane, picture, glow } from './woods';
import './raid.css';

const $ = (id: string) => document.getElementById(id)!;
const world = $('world') as HTMLCanvasElement;
const data = DUNGEON_ZONES.zone1_forest;
const clamp = T.MathUtils.clamp;
const { sin, cos, PI } = Math;

async function start() {
  const renderer = new T.WebGLRenderer({ canvas: world, antialias: true, stencil: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.1, 95);
  const shadows = new FieldShadows(scene, plane);
  shadows.setStrength(0.73);
  function resize() {
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  const [air, slime, goblin, boar] = await Promise.all([
    woods(scene),
    picture(data.mobs[0].spriteUrl!),
    picture(data.mobs[1].spriteUrl!),
    picture(data.boss.spriteUrl!),
  ]);
  const textures = { slime, goblin, chief: goblin, boar };
  const stats = (kind: Kind, count: number) => {
    const s = statScale(count),
      boss = kind === 'boar',
      w = kind === 'chief' ? 1.8 : kind === 'slime' ? 0.9 : 1.1;
    return {
      hp: Math.round((boss ? data.bossBaseHp : data.mobBaseHp * w) * s.hp),
      atk: Math.round((boss ? data.bossBaseAtk : data.mobBaseAtk * w) * s.atk),
      def: Math.round((boss ? 80 : 25 * w) * s.def),
    };
  };
  const ground = (x: number) => ({
    y: elevation(x) + (x > 87 ? 0.06 : 0.03),
    slopeX: (elevation(x + 0.1) - elevation(x - 0.1)) * 5,
    slopeZ: 0,
  });
  function actor(tex: T.Texture, h: number) {
    const mesh = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        side: T.DoubleSide,
        forceSinglePass: true,
        alphaTest: 0.15,
      }),
    );
    mesh.renderOrder = 2;
    scene.add(mesh);
    const shadow = shadows.cast(tex, 1, 1, 0, 0, ground(0));
    const w = (h * tex.image.width) / tex.image.height;
    return {
      mesh,
      shadow,
      show(on: boolean) {
        mesh.visible = shadow.visible = on;
      },
      place(x: number, z: number, lift: number, scale = 1, face = 1) {
        mesh.scale.set(w * scale * face, h * scale, 1);
        mesh.position.set(x, ground(x).y + lift - 0.035 * h, z);
        shadow.material = shadows.material(mesh.material.map!);
        shadows.place(shadow, w * scale * face, h * scale, x, z, ground(x));
      },
    };
  }
  const heroTex = (['idle', 'walk'] as const).map((pose, i) =>
    Array.from({ length: i ? 4 : 2 }, (_, frame) => {
      const tex = new T.CanvasTexture(
        bakeAvatarCanvas(normalizeAppearance({ hairColor: '#f5d7a6' }, 'knight'), pose, frame),
      );
      tex.colorSpace = T.SRGBColorSpace;
      tex.magFilter = T.NearestFilter;
      return tex;
    }),
  );
  const hero = actor(heroTex[0][0], 2.55);
  const creatures = stages.map((stage) =>
    stage.spawns.map(([kind, x, z]) => ({
      ...actor(textures[kind], { slime: 1.36, goblin: 2.04, chief: 2.84, boar: 4.4 }[kind]),
      kind,
      x,
      z,
      stats: stats(kind, 1),
    })),
  );
  const boss = creatures[3][0];
  const soft = glow();
  const flash = new T.Sprite(
    new T.SpriteMaterial({ map: soft, color: '#fff2ae', depthWrite: false, blending: T.AdditiveBlending }),
  );
  flash.position.set(97, 6, 1);
  scene.add(flash);
  const ring = new T.Mesh(
    new T.RingGeometry(0.94, 1, 72),
    new T.MeshBasicMaterial({ color: 0xffdf9b, transparent: true, side: T.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -PI / 2;
  ring.position.set(97, 4.98, 0);
  scene.add(ring);
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.065),
    new T.MeshBasicMaterial({ color: '#ffef9a' }),
    128,
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const matrix = new T.Matrix4();
  const gate = new T.Group();
  for (const r of [1.6, 1.75]) {
    const hoop = new T.Mesh(new T.TorusGeometry(r, 0.026, 6, 80), new T.MeshBasicMaterial({ color: '#fffab8' }));
    gate.add(hoop);
  }
  const aura = new T.Sprite(
    new T.SpriteMaterial({ map: soft, color: '#94ffe5', depthWrite: false, blending: T.AdditiveBlending }),
  );
  aura.scale.set(4.8, 5.8, 1);
  gate.add(aura);
  gate.position.set(104, 6.8, 0);
  scene.add(gate);

  type Phase = 'walk' | 'clear' | 'arrival' | 'fight' | 'departure' | 'exit' | 'done';
  let index = 0,
    party = 1,
    x = 0,
    z = 0,
    face = 1,
    time = 0,
    elapsed = 0,
    focus = 0,
    auto = false,
    phase: Phase = 'walk';
  let target: { x: number; z: number } | null = null;
  const keys = new Set<string>();
  const nav = document.querySelector('nav')!;
  const film = $('film');
  const names = ['I', 'II', 'III', '♛'];
  const label = () => (index === 3 ? 'BOSS' : '0' + (index + 1));
  const isFilm = () => phase === 'arrival' || phase === 'departure';
  // Let the camera uncover both formations before offering to skip combat.
  const canClear = () => x >= stages[index].spawns.at(-1)![1] - 10.8;
  function hud() {
    const stage = stages[index],
      s = creatures[index].at(-1)!.stats;
    $('party').title = '눌러서 1~4인 능력치 비교';
    $('party').setAttribute('aria-label', party + '인 기준, 인원 변경');
    $('location').textContent = label() + '　' + stage.name + '　 ·　' + stage.spawns.length + '마리';
    $('party').textContent = party + '인 기준  ▾';
    $('boss').hidden = phase !== 'fight';
    nav.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === index));
    document.body.classList.toggle('cinema', isFilm());
    film.querySelector('small')!.textContent = phase === 'arrival' ? '거목의 수호자' : '솔라리스 외곽 숲길';
    film.querySelector('h2')!.textContent = phase === 'arrival' ? data.bossTitle : '숲에 돌아온 고요';
    $('action').textContent =
      phase === 'done'
        ? '다시 탐사하기'
        : phase === 'exit'
          ? '숲길 나가기　→'
          : phase === 'fight'
            ? '보스 퇴장 보기　↵'
            : phase === 'clear'
              ? '다음 구역으로　→'
              : canClear()
                ? '전투 생략　↵'
                : '무리 앞으로 이동　→';
    $('guide').textContent =
      phase === 'done'
        ? '탐사 완료　 ·　일반 18마리 / 보스 1마리'
        : phase === 'clear'
          ? '길이 열렸습니다'
          : phase === 'exit'
            ? '빛나는 출구로 이동하세요'
            : 'WASD · 방향키 · 바닥 클릭으로 이동　 /　Enter 진행';
    $('stats').textContent =
      phase === 'done' || phase === 'exit'
        ? ''
        : '배치 미리보기　 ·　' +
          (index === 3 ? '보스' : index === 2 ? '고블린 대장' : '고블린') +
          '　 HP ' +
          s.hp.toLocaleString() +
          '　공격 ' +
          s.atk +
          '　방어 ' +
          s.def;
  }
  function set(next: Phase) {
    $('inspect').hidden = true;
    phase = next;
    elapsed = 0;
    auto = false;
    target = null;
    keys.clear();
    hud();
  }
  function jump(n: number) {
    // The stage selector resets only the preview, never the saved game.
    index = n;
    x = stages[n].start;
    focus = x + 4;
    z = centre(x);
    face = 1;
    set(n === 3 ? 'arrival' : 'walk');
  }
  names.forEach((name, n) => {
    const b = document.createElement('button');
    b.title = stages[n].name;
    b.setAttribute('aria-label', b.title);
    const mark = document.createElement('span');
    mark.textContent = name;
    b.append(mark);
    b.onclick = () => jump(n);
    nav.append(b);
  });
  $('party').onclick = () => {
    party = (party % 4) + 1;
    for (const c of creatures.flat()) c.stats = stats(c.kind, party);
    hud();
  };
  $('restart').onclick = () => jump(0);
  function advance() {
    if (isFilm()) return;
    if (phase === 'done') jump(0);
    else if (phase === 'fight') set('departure');
    else if (phase === 'walk' && canClear()) set('clear');
    else {
      target = null;
      auto = true;
    }
  }
  $('action').onclick = advance;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      advance();
      return;
    }
    if (e.code === 'Escape' && isFilm()) {
      set(phase === 'arrival' ? 'fight' : 'exit');
      return;
    }
    if (!isFilm() && /^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code)) {
      auto = false;
      target = null;
      keys.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => {
    keys.clear();
    auto = false;
    target = null;
  });
  const ray = new T.Raycaster(),
    hit = new T.Vector3();
  const inspect = $('inspect');
  world.onpointermove = (e) => {
    inspect.hidden = true;
    if (isFilm()) return;
    ray.setFromCamera(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
    const group = creatures[index].filter((c) => c.mesh.visible);
    const pick = ray.intersectObjects(group.map((c) => c.mesh))[0];
    const c = group.find((c) => c.mesh === pick?.object);
    if (!c) return;
    inspect.hidden = false;
    const name = {
      slime: '초원 슬라임',
      goblin: '도토리 고블린',
      chief: '도토리 고블린 대장',
      boar: data.bossTitle,
    }[c.kind];
    inspect.textContent =
      name +
      '　·　' +
      party +
      '인\nHP ' +
      c.stats.hp.toLocaleString() +
      '　 공격 ' +
      c.stats.atk +
      '　 방어 ' +
      c.stats.def;
    inspect.style.left = Math.min(innerWidth - 240, e.clientX + 14) + 'px';
    inspect.style.top = Math.min(innerHeight - 85, e.clientY + 12) + 'px';
  };
  world.onpointerleave = () => {
    inspect.hidden = true;
  };
  world.onpointerdown = (e) => {
    if (isFilm()) return;
    ray.setFromCamera(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
    if (ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -elevation(x)), hit)) {
      target = { x: hit.x, z: hit.z };
      auto = false;
    }
  };
  function move(dt: number) {
    if (isFilm() || phase === 'done') return false; // Camera owns these shots.
    const st = stages[index],
      before = canClear();
    let dx =
      Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    let dz = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
    if (auto) {
      dx = 1;
      dz = clamp((centre(x + 1) - z) * 0.7, -1, 1);
    } else if (target) {
      dx = target.x - x;
      dz = target.z - z;
    }
    const length = Math.hypot(dx, dz);
    if (length < 0.06) {
      target = null;
      return false;
    }
    const step = Math.min(dt * 7.8, length) / length;
    const oldX = x,
      oldZ = z;
    const end = phase === 'clear' ? stages[index + 1].start : st.end;
    x = clamp(x + dx * step, st.start - 1, end);
    z = clamp(z + dz * step, centre(x) - width(x), centre(x) + width(x));
    if (Math.abs(dx) > 0.01) face = Math.sign(dx);
    if (phase === 'clear' && x >= end) {
      index++;
      set(index === 3 ? 'arrival' : 'walk');
    } else if (phase === 'exit' && x >= 103 && Math.abs(z) < 2) set('done');
    else if (before !== canClear()) {
      if (phase === 'walk' && auto) auto = false;
      hud();
    }
    if (x === oldX && z === oldZ) target = null;
    return x !== oldX || z !== oldZ;
  }

  jump(0);
  $('load').remove();
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    time += dt;
    elapsed += dt;
    if (phase === 'arrival' && elapsed >= 3.8) set('fight');
    if (phase === 'departure' && elapsed >= 3.6) set('exit');
    const moving = move(dt);
    if (moving) inspect.hidden = true;
    const frames = heroTex[moving ? 1 : 0];
    hero.mesh.material.map = frames[Math.floor(time * (moving ? 9 : 2)) % frames.length];
    const returning = phase === 'done' ? smooth(elapsed / 1.1) : 0;
    hero.place(x + (104 - x) * returning, z * (1 - returning), returning * 1.15, 1 - returning * .8, face);
    hero.mesh.material.opacity = 1 - returning;
    hero.show(returning < 1);
    aura.scale.set(4.8 + 5 * sin(PI * returning), 5.8 + 4 * sin(PI * returning), 1);
    for (let n = 0; n < 3; n++)
      for (const c of creatures[n]) {
        const fade =
          n === index + 1
            ? smooth((x - stages[index].end + 5) / 4)
            : phase === 'clear'
              ? 1 - smooth(elapsed / 0.45)
              : 1;
        c.show((index === n || n === index + 1) && fade > 0);
        if (!c.mesh.visible) continue;
        c.mesh.material.opacity = fade;
        const beat = time * 2 + c.x;
        c.place(c.x, centre(c.x) + c.z + 0.12 * sin(beat * 0.62), 0, 1 + sin(beat) * 0.023);
      }
    const entering = phase === 'arrival',
      leaving = phase === 'departure';
    const slam = entering ? elapsed - 1.58 : leaving ? elapsed - 1 : 10;
    const jumpT = smooth((elapsed - 0.32) / 1.26);
    const vanish = leaving ? smooth((elapsed - 0.65) / 1.3) : 0;
    boss.show((entering || leaving || phase === 'fight') && vanish < 1);
    boss.mesh.material.opacity = 1 - vanish;
    boss.mesh.material.color.setScalar(1 + vanish * 4);
    boss.place(
      97 + (entering ? 12 * (1 - jumpT) : 0),
      0,
      entering ? sin(PI * jumpT) * 2.25 : vanish * 0.9,
      1 + 0.018 * sin(time * 2) - 0.12 * Math.exp(-Math.abs(slam) * 9),
    );
    gate.visible = phase === 'exit' || phase === 'done' || leaving;
    const gateScale = leaving ? smooth((elapsed - 1.9) / 1.2) : phase === 'done' ? 1 - smooth((elapsed - .9) / .7) : 1;
    gate.scale.setScalar(gateScale * (1 + 0.03 * sin(time * 3)));
    if (gateScale === 0) gate.visible = false;
    ring.visible = flash.visible = sparks.visible = slam >= 0 && slam < 2.5;
    if (sparks.visible) {
      ring.scale.setScalar(6 * smooth(slam / 0.9));
      ring.material.opacity = 1 - smooth(slam / 0.9);
      flash.scale.setScalar(leaving ? 9 : 6);
      flash.material.opacity = 1 - smooth(slam / (leaving ? 1.2 : 0.46));
      for (let i = 0; i < sparks.count; i++) {
        const a = i * 2.4,
          p = clamp((slam - (i % 8) * 0.035) / (leaving ? 2.1 : 1.1), 0, 1);
        const r = leaving ? 2 + p * 2 : 1 + 5 * p;
        const y = leaving ? 8 * p : sin(PI * p) * (0.38 + (i % 4) * 0.28);
        const size = sin(PI * p) * (0.35 + (i % 3) * 0.18);
        sparks.setMatrixAt(
          i,
          matrix.makeScale(size, size * 1.6, size).setPosition(97 + r * cos(a), 5 + y, r * sin(a)),
        );
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
    const zoom = entering
      ? smooth(elapsed / 0.98) * (1 - smooth((elapsed - 2.9) / 0.9))
      : leaving
        ? smooth(elapsed / 0.7) * (1 - smooth((elapsed - 2.15) / 1.45))
        : 0;
    const arena = index === 3;
    const look = arena ? clamp(93, x - 6, x + 7.8) : x + 4.7; // Keep the hero in frame at either edge.
    focus += (look - focus) * (1 - Math.exp(-dt * 5));
    const cx = focus + (97 - focus) * zoom,
      cy = elevation(cx) + 1.15 + zoom * 0.62,
      cz = centre(cx);
    const distance = ((arena ? 21 : 17) - zoom * 10) * Math.max(1, 1.36 / camera.aspect);
    const shake = slam > 0 && slam < 0.55 ? 0.28 * sin(slam * 44) * Math.exp(-6 * slam) : 0;
    camera.position.set(cx - zoom * 2, cy + distance * (0.48 - zoom * 0.32) + shake, cz + distance * 0.88);
    camera.lookAt(cx, cy + shake * 0.5, cz);
    air(time, cx);
    renderer.render(scene, camera);
  });
}
start().catch((e) => {
  $('load').textContent = '숲길을 불러오지 못했어요. 새로고침해 주세요.';
  console.error(e);
});
