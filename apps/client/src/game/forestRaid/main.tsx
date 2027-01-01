import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Vector2 } from 'three';
import { DUNGEON_ZONES, raidEnemyStats, type StarterClassId } from '@moratorium/shared';
import { testProfile } from '../../app/testProfile';
import { PracticeHUD } from '../../components/PracticeHUD';
import { HpTrailBar } from '../hpTrail';
import { Practice3DScene } from '../Practice3DScene';
import type { PracticeHudSnapshot } from '../PracticeScene';
import { stages } from './layout';
import { LocalRaid } from './raidLink';
import { RaidField } from './raidField';
import '../../index.css';
import './raid.css';

const $ = (id: string) => document.getElementById(id)!;
const data = DUNGEON_ZONES.zone1_forest;
const CLASSES: [StarterClassId, string][] = [['knight', '기사'], ['mage', '마법사'], ['archer', '궁수'], ['healer', '성직자']];
const asked = new URLSearchParams(location.search).get('class');
const classId = CLASSES.find(([id]) => id === asked)?.[0] ?? 'knight';

const button = (text: string, title: string, press: () => void) => {
  const b = document.createElement('button');
  const mark = document.createElement('span');
  mark.textContent = text;
  b.append(mark);
  b.title = title;
  b.setAttribute('aria-label', title);
  b.onclick = () => {
    b.blur(); // or Space would press it again
    press();
  };
  return b;
};

async function start() {
  const run = new LocalRaid();
  const field = await RaidField.load({ link: run, mates: [], trial: true, onChange: () => hud() });
  const jump = (index: number) => run.jump(index);
  let snap: PracticeHudSnapshot | null = null;
  const heard = new Set<() => void>();
  const profile = { ...testProfile(classId), level: data.refLevel };
  const world = $('world');
  const bossFill = $('boss').querySelector<HTMLElement>('.fill')!;
  const bossTrailEl = $('boss').querySelector<HTMLElement>('.trail')!;
  // the pale bar drains a moment after a loss, and jumps up at once on a rise
  const bossTrail = new HpTrailBar((share) => {
    bossTrailEl.style.width = `${share * 100}%`;
  });
  let bossShown = -1;
  const scene = new Practice3DScene(
    world,
    profile,
    (next) => {
      snap = next;
      for (const tell of heard) tell();
      const left = field.view.boss?.left ?? 0;
      if (left !== bossShown) {
        bossFill.style.width = `${left * 100}%`;
        bossTrail.set(left);
        bossShown = left;
      }
      $('controls').textContent = next.keyboard ? '키보드' : '마우스';
    },
    field,
  );

  const nav = document.querySelector('nav')!;
  ['I', 'II', 'III', '♛'].forEach((name, n) => nav.append(button(name, stages[n].name, () => jump(n))));
  for (const [id, name] of CLASSES) {
    const b = button(name, name, () => location.assign(`?class=${id}`));
    b.classList.toggle('on', id === classId);
    $('classes').append(b);
  }
  const film = $('film');
  function hud() {
    const { index, phase, size: party, gone } = field.view;
    const stage = stages[index];
    const s = raidEnemyStats(stage.spawns.at(-1)![0], party);
    $('location').textContent = `${index === 3 ? 'BOSS' : '0' + (index + 1)}　${stage.name}　 ·　${stage.spawns.length}마리`;
    $('party').textContent = `${party}인 기준  ▾`;
    $('boss').hidden = phase !== 'fight';
    nav.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === index));
    document.body.classList.toggle('cinema', phase === 'arrival' || phase === 'departure');
    film.querySelector('small')!.textContent = phase === 'arrival' ? '거목의 수호자' : '솔라리스 외곽 숲길';
    film.querySelector('h2')!.textContent = phase === 'arrival' ? data.bossTitle : '숲에 돌아온 고요';
    $('action').hidden = !gone;
    $('guide').textContent = gone ? '탐사 완료' : phase === 'clear' || phase === 'exit' ? '길이 열렸습니다　→' : '';
    $('stats').textContent =
      phase === 'walk' || phase === 'fight'
        ? `${index === 3 ? '보스' : index === 2 ? '고블린 대장' : '고블린'}　 HP ${s.hp.toLocaleString()}　공격 ${s.atk}　방어 ${s.def}`
        : '';
    $('inspect').hidden = true;
  }
  const press = (id: string, go: () => void) => {
    $(id).onclick = () => {
      $(id).blur();
      go();
    };
  };
  press('party', () => {
    run.session.world.resize((run.session.world.size % 4) + 1);
    hud();
  });
  press('restart', () => jump(0));
  press('action', () => jump(0));
  press('controls', () => scene.toggleControls());
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') field.skipFilm();
  });
  window.addEventListener('pointermove', (e) => {
    const inspect = $('inspect');
    const over = e.target instanceof HTMLCanvasElement && !field.locked ? field.enemyAt(new Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)) : null;
    inspect.hidden = !over;
    if (!over) return;
    inspect.textContent = `${over.label}　·　${field.view.size}인\nHP ${over.left.toLocaleString()} / ${over.hp.toLocaleString()}　 공격 ${over.atk}　 방어 ${over.def}`;
    inspect.style.left = `${Math.min(innerWidth - 240, e.clientX + 14)}px`;
    inspect.style.top = `${Math.min(innerHeight - 85, e.clientY + 12)}px`;
  });

  const Skills = () => {
    const now = useSyncExternalStore((tell) => (heard.add(tell), () => heard.delete(tell)), () => snap);
    return now && (
      <PracticeHUD
        bare
        profile={profile}
        hud={now}
        onMoveDir={(x, y) => scene.setVirtualMove(x, y)}
        onSkill={(i, held) => scene.triggerSkill(i, held)}
        onSkillRelease={(i) => scene.releaseHeldSkill(i)}
        onBasicAttack={() => scene.triggerBasicAttack()}
        onToggleNoCooldown={() => scene.toggleNoCooldown()}
        onToggleShowHitboxes={() => scene.toggleShowHitboxes()}
        onToggleEnemyAttack={() => scene.toggleEnemyAttack()}
        onToggleControls={() => scene.toggleControls()}
        onReset={() => jump(field.view.index)}
        onExit={() => jump(0)}
      />
    );
  };
  scene.init();
  await scene.prepare([classId]);
  scene.start();
  window.addEventListener('resize', () => scene.resize(innerWidth, innerHeight));
  createRoot($('skills')).render(<Skills />);
  $('load').remove();
  if (import.meta.env.DEV) Object.assign(window, { raid: { scene, field, run } });
}
start().catch((e) => {
  $('load').textContent = '숲길을 불러오지 못했어요.';
  console.error(e);
});
