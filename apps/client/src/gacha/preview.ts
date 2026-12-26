/** Stand-alone page for trying the draw scene (gacha-preview.html). Not part of the game's build. */
import type { ItemRarity } from '@moratorium/shared';
import { CENTER_RATES, RING_RATES, RING_SOCKETS, rarityColor, rarityLabel, rollGacha, type GachaResult } from './gachaRules';
import { drawBead } from './gachaLights';
import { GachaStage, type GachaPhase, type MachineArt } from './gachaStage';
import shapes from './art/machines.json';
import world from './art/backdrop.webp';
import sunFrame from './art/sun-frame.webp';
import sunRing from './art/sun-ring.webp';
import moonFrame from './art/moon-frame.webp';
import moonRing from './art/moon-ring.webp';
import moonFront from './art/moon-front.webp';
import windowFrame from './art/window-frame.webp';
import windowRing from './art/window-ring.webp';
import gardenFrame from './art/garden-frame.webp';
import gardenRing from './art/garden-ring.webp';
import sealFrame from './art/seal-frame.webp';
import sealRing from './art/seal-ring.webp';

type Theme = keyof typeof shapes;
const THEMES: Record<Theme, { name: string; frame: string; ring: string; front?: string; light: string }> = {
  sun: { name: '태양의 천구의', frame: sunFrame, ring: sunRing, light: '#ffd77a' },
  moon: { name: '달밤의 성좌반', frame: moonFrame, ring: moonRing, front: moonFront, light: '#b9ccff' },
  window: { name: '대성당 장미창', frame: windowFrame, ring: windowRing, light: '#ffc98a' },
  garden: { name: '요정의 꽃시계', frame: gardenFrame, ring: gardenRing, light: '#ffc4d4' },
  seal: { name: '제국의 봉인고', frame: sealFrame, ring: sealRing, light: '#ffc56b' },
};

const all = (rarity: ItemRarity): ItemRarity[] => Array.from({ length: RING_SOCKETS }, () => rarity);
const LUCK: { name: string; roll: () => GachaResult }[] = [
  { name: '랜덤', roll: () => rollGacha() },
  { name: '평범하게', roll: () => ({ ring: all('common').map((r, i) => (i % 3 === 2 ? 'uncommon' : r)), center: 'rare' }) },
  { name: '마지막에 영웅', roll: () => ({ ring: all('common').map((r, i) => (i === 4 ? 'rare' : i % 2 ? 'uncommon' : r)), center: 'epic' }) },
  { name: '대박', roll: () => ({ ring: ['common', 'rare', 'uncommon', 'epic', 'common', 'rare', 'uncommon', 'rare', 'common', 'epic'], center: 'epic' }) },
];

const HINTS: Partial<Record<GachaPhase, string>> = {
  insert: '빛의 구슬을 홈에 넣어 주세요',
  turn: '판을 살짝 돌려 주세요',
  center: '마지막 한 칸! 희귀 이상 확정',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const sheet = $('sheet'), results = $('results'), hint = $('hint'), skip = $<HTMLButtonElement>('skip'), canvas = $<HTMLCanvasElement>('stage');
let theme: Theme = 'seal';
let luck = 0;
let stage: GachaStage | null = null;
let starting = false;

$('world').style.backgroundImage = `url(${world})`;

const loaded = new Map<string, Promise<HTMLImageElement>>();
const load = (src: string) => {
  let wait = loaded.get(src);
  if (!wait) {
    const img = new Image();
    img.src = src;
    wait = img.decode().then(() => img);
    wait.catch(() => loaded.delete(src));
    loaded.set(src, wait);
  }
  return wait;
};

async function artOf(name: Theme): Promise<MachineArt> {
  const { frame, ring, front, light } = THEMES[name];
  const [f, r, o] = await Promise.all([load(frame), load(ring), front ? load(front) : undefined]);
  return { shape: shapes[name], frame: f, ring: r, front: o, light };
}

function choices(host: HTMLElement, items: { key: string; name: string; image?: string }[], chosen: () => string, pick: (key: string) => void) {
  const buttons = items.map(({ key, name, image }) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (image) b.append(Object.assign(new Image(), { src: image, alt: '' }));
    b.append(name);
    b.onclick = () => {
      pick(key);
      mark();
    };
    b.dataset.key = key;
    return b;
  });
  const mark = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === chosen())));
  host.append(...buttons);
  mark();
}

choices($('themes'), Object.entries(THEMES).map(([key, t]) => ({ key, name: t.name, image: t.frame })), () => theme, (k) => (theme = k as Theme));
choices($('luck'), LUCK.map((l, i) => ({ key: String(i), name: l.name })), () => String(luck), (k) => (luck = Number(k)));

const list = (rates: Record<ItemRarity, number>) =>
  (Object.keys(rates) as ItemRarity[]).filter((r) => rates[r] > 0).map((r) => `${rarityLabel(r)} ${rates[r]}%`).join(', ');
$('rates').textContent = `확률은 시험용 임시 숫자예요. 10칸: ${list(RING_RATES)}. 가운데: ${list(CENTER_RATES)}.`;

function close() {
  stage?.dispose();
  stage = null;
  canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
  hint.classList.add('off');
  skip.hidden = true;
  results.hidden = true;
}

function show(result: GachaResult) {
  const card = (rarity: ItemRarity, i: number, last = false) => {
    const el = document.createElement('div');
    el.className = last ? 'prize last' : 'prize';
    el.dataset.rarity = rarity;
    el.style.setProperty('--c', rarityColor(rarity));
    el.style.setProperty('--i', String(i));
    const bead = document.createElement('canvas');
    drawBead(bead, rarity);
    el.append(bead, rarityLabel(rarity));
    return el;
  };
  $('prizes').replaceChildren(card(result.center, RING_SOCKETS, true), ...result.ring.map((r, i) => card(r, i)));
  results.hidden = false;
  $('again').focus({ preventScroll: true });
}

async function start() {
  if (starting) return;
  starting = true;
  try {
    const art = await artOf(theme);
    close();
    sheet.hidden = true;
    skip.hidden = false;
    const result = LUCK[luck].roll();
    stage = new GachaStage({
      canvas,
      art,
      result,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onPhase(phase) {
        const text = HINTS[phase];
        if (text) hint.textContent = text;
        hint.classList.toggle('off', !text);
        if (phase !== 'done') return;
        skip.hidden = true;
        show(result);
      },
    });
    canvas.focus({ preventScroll: true });
    if (import.meta.env?.DEV) Object.assign(window, { __gacha: stage });
  } finally {
    starting = false;
  }
}

$('start').onclick = start;
$('again').onclick = start;
$('back').onclick = () => {
  close();
  sheet.hidden = false;
  $('start').focus({ preventScroll: true });
};
skip.onclick = () => stage?.skip();
canvas.onkeydown = (e) => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  e.preventDefault();
  stage?.act();
};
