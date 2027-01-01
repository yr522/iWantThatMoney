import type { PotionId } from './potions.js';

/**
 * Daily / weekly quest definitions and pure state logic.
 * Resets are KST-based so they are deterministic across timezones:
 *  - daily  : every day 00:00 KST
 *  - weekly : every Monday 00:00 KST
 */

export type QuestPeriod = 'daily' | 'weekly';

/** Gameplay events that can advance quests. Add a metric here + emit it from the client to create new quest kinds. */
export type QuestMetric =
  | 'kills' | 'ore' | 'vein' | 'logs' | 'trees' | 'caps' | 'plant' | 'water' | 'harvest' | 'milk' | 'egg'
  | 'feed' | 'dairy' | 'lake' | 'sea' | 'fish' | 'eggDish' | 'bread' | 'craft' | 'petMeal' | 'stroke'
  | 'chat'
  | 'dye'
  | 'dungeon_clear'
  | 'boss_raid_clear'
  | 'enhance_attempt'
  | 'cook'
  | 'attendance';

export interface QuestRewards {
  gold: number;
  light: number;
  shards: number;
  stones: number;
  potions?: Array<{ id: PotionId; qty: number }>;
}

export interface QuestDef {
  id: string;
  period: QuestPeriod;
  metric: QuestMetric;
  title: string;
  description: string;
  target: number;
  rewards: QuestRewards;
}

export interface QuestEntry {
  questId: string;
  current: number;
  claimed: boolean;
}

export interface QuestState {
  version: 2;
  owner?: string;
  hasPet?: boolean;
  dailyIds?: string[];
  dailyKey: string;
  weeklyKey: string;
  progress: Record<string, QuestEntry>;
}

export const QUEST_STATE_VERSION = 2;

/**
 * Weekly quests pay little gold on purpose: potion cost is a periodic gold sink
 * (see docs/12 §3) and quest gold must not cancel it out.
 */
export const QUESTS: QuestDef[] = [
  // ---- Daily ----
  {
    id: 'dq_chat',
    period: 'daily',
    metric: 'chat',
    title: '광장에 첫 인사 남기기',
    description: '중앙 광장 채팅창에 한 마디 인사를 남겨보세요.',
    target: 1,
    rewards: { gold: 170, light: 68, shards: 2, stones: 1 },
  },
  {
    id: 'dq_dye',
    period: 'daily',
    metric: 'dye',
    title: '나만의 색으로 염색하기',
    description: '옷장에서 헤어·눈·의상 중 하나 이상의 색상을 변경하고 저장하세요.',
    target: 1,
    rewards: { gold: 170, light: 68, shards: 2, stones: 1 },
  },
  {
    id: 'dq_dungeon',
    period: 'daily',
    metric: 'dungeon_clear',
    title: '일반 던전 보스 1회 처치',
    description: '일반 던전에서 보스를 처치하세요.',
    target: 1,
    rewards: { gold: 170, light: 68, shards: 2, stones: 1 },
  },
  {
    id: 'dq_enhance',
    period: 'daily',
    metric: 'enhance_attempt',
    title: '장비 강화 3회 시도',
    description: '강화소에서 장비 강화를 3회 시도하세요. (성공 여부 무관)',
    target: 3,
    rewards: { gold: 170, light: 68, shards: 2, stones: 1 },
  },
  {
    id: 'dq_cook',
    period: 'daily',
    metric: 'cook',
    title: '든든한 한 끼',
    description: '제작 메뉴나 광장 레스토랑에서 요리를 1회 만드세요.',
    target: 1,
    rewards: { gold: 170, light: 68, shards: 2, stones: 1 },
  },
  ...lifeDailies(),
  // ---- Weekly ----
  {
    id: 'wq_dungeon',
    period: 'weekly',
    metric: 'dungeon_clear',
    title: '이번 주 일반 던전 보스 15회 처치',
    description: '한 번의 사냥에서 처치한 보스도 모두 합산합니다. 레이드 보스는 제외됩니다.',
    target: 15,
    rewards: { gold: 300, light: 250, shards: 6, stones: 10, potions: [{ id: 'hp_standard', qty: 10 }] },
  },
  {
    id: 'wq_boss',
    period: 'weekly',
    metric: 'boss_raid_clear',
    title: '주간 보스 3회 격파',
    description: '보스 레이드에서 보스를 3회 쓰러뜨리세요. 어느 보스든 됩니다.',
    target: 3,
    rewards: { gold: 400, light: 400, shards: 10, stones: 12, potions: [{ id: 'mp_standard', qty: 10 }] },
  },
  {
    id: 'wq_enhance',
    period: 'weekly',
    metric: 'enhance_attempt',
    title: '대장장이의 한 주',
    description: '이번 주에 장비 강화를 15회 시도하세요.',
    target: 15,
    rewards: { gold: 200, light: 150, shards: 4, stones: 8 },
  },
  {
    id: 'wq_cook',
    period: 'weekly',
    metric: 'cook',
    title: '식탁이 풍성한 주',
    description: '이번 주에 요리를 7회 만드세요.',
    target: 7,
    rewards: { gold: 200, light: 150, shards: 4, stones: 4, potions: [{ id: 'hp_standard', qty: 5 }, { id: 'mp_standard', qty: 5 }] },
  },
  {
    id: 'wq_attend',
    period: 'weekly',
    metric: 'attendance',
    title: '성실한 모험가',
    description: '이번 주에 출석 보상을 5일 받으세요.',
    target: 5,
    rewards: { gold: 250, light: 200, shards: 6, stones: 6 },
  },
];

function lifeDailies():QuestDef[]{
  const jobs:[QuestMetric,string,string,number][]=[
    ['kills','광장의 수호자','몬스터 처치하기',100],
    ['ore','광부의 하루','광산에서 광물 모으기',10], ['vein','광산 탐방','광맥 채굴하기',5],
    ['logs','장작 마련','원목 모으기',15], ['trees','숲의 일꾼','나무 베기',5], ['caps','숲속의 보물','버섯 채집하기',5],
    ['plant','작은 농부','씨앗 심기',5], ['water','목마른 밭','밭에 물 주기',5], ['harvest','풍요로운 수확','작물 수확하기',8],
    ['milk','신선한 아침','신선한 우유 얻기',3], ['egg','따끈한 달걀','달걀 모으기',5],
    ['feed','목장지기의 부탁','여물통에 먹이 채우기',1], ['dairy','고소한 향기','유제품 만들기',1],
    ['lake','잔광의 낚시꾼','민물에서 낚기',5], ['sea','바닷바람을 따라서','바다에서 낚기',3], ['fish','오늘의 월척','낚시 성공하기',8],
    ['eggDish','따뜻한 한 끼','달걀 요리 완성하기',1], ['bread','제빵사의 아침','우유빵 만들기',1],
    ['craft','손재주 자랑','물약 제작하기',3], ['petMeal','배고픈 친구','펫에게 먹이 주기',1], ['stroke','교감의 시간','펫 쓰다듬기',1],
  ];
  return jobs.map(([metric,title,description,target])=>({id:'dq_'+metric,period:'daily',metric,title,description,target,
    rewards:{gold:170,light:68,shards:2,stones:1}}));
}

// Pick a field first so a field with several tasks does not crowd out the rest.
const pools = [['ore','vein'],['trees','logs','caps'],['plant','water','harvest'],['milk','egg','feed','dairy'],
  ['lake','sea','fish'],['eggDish','bread','cook'],['craft','enhance_attempt'],['chat','dye'],['dungeon_clear','kills'],['petMeal','stroke']];
export function drawDailies(owner:string,date:string,hasPet:boolean){
  // Shuffle once per player/month, advance three categories each day. The previous
  // day's categories are disjoint until the monthly shuffle or a pet change.
  let seed=2166136261;
  for(const ch of owner+'|'+date.slice(0,7))seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  const pick=(n:number)=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n};
  const groups=pools.slice(0,hasPet?pools.length:pools.length-1);
  for(let i=groups.length-1;i>0;i--){
    const j=pick(i+1);
    [groups[i],groups[j]]=[groups[j],groups[i]];
  }
  const day=Number(date.slice(-2))||1;
  seed^=Math.imul(day,0x9e3779b1);
  return Array.from({length:3},(_,i)=>{
    const pool=groups[(day*3+i)%groups.length];
    const metric=pool[pick(pool.length)];
    return QUESTS.find(q=>q.period==='daily'&&q.metric===metric)!.id;
  });
}
/**
 * The five dailies everybody had until 2027-01-01, with what they paid. A day that was begun with them is finished with
 * them: such a state has no owner yet, and the first drawn jobs come with the next day.
 */
const EVERYBODYS: Record<string, QuestRewards> = {
  dq_chat: { gold: 80, light: 30, shards: 1, stones: 0 },
  dq_dye: { gold: 100, light: 25, shards: 1, stones: 0 },
  dq_dungeon: { gold: 150, light: 80, shards: 2, stones: 2 },
  dq_enhance: { gold: 100, light: 40, shards: 1, stones: 2 },
  dq_cook: { gold: 80, light: 30, shards: 1, stones: 0, potions: [{ id: 'mp_minor', qty: 5 }] },
};
const begun = (state: QuestState) => Object.keys(EVERYBODYS).some(id => state.progress[id]?.claimed || state.progress[id]?.current > 0);
export function assignDailies(state:QuestState,owner:string,hasPet:boolean,now=Date.now()):QuestState{
  const base=rolloverQuestState(state,now,hasPet);
  if(base.owner===owner&&base.dailyIds)return base;
  if(!base.owner&&begun(base))return base;
  return {...base,owner,hasPet,dailyIds:drawDailies(owner,base.dailyKey,hasPet)};
}
function active(state:QuestState,def:QuestDef){
  return def.period==='weekly'||(state.dailyIds?state.dailyIds.includes(def.id):def.id in EVERYBODYS);
}
/**
 * A page from before the drawn dailies saves without an owner and without the jobs it does not know. What is stored
 * of the day stays, so nothing that was paid can be claimed again; only the weekly progress is taken over.
 */
export function keepDailies(stored: unknown, saved: QuestState, nowMs: number = Date.now()): QuestState {
  const known = parseQuestState(stored, nowMs);
  if (saved.owner || !known.owner) return saved;
  const progress = { ...known.progress };
  for (const q of QUESTS) if (q.period === 'weekly') progress[q.id] = saved.progress[q.id];
  return { ...known, weeklyKey: saved.weeklyKey, progress };
}
// Keep the original daily totals regardless of which three jobs were drawn.
function assignedReward(q: QuestDef, state?: QuestState): QuestDef {
  if (q.period !== 'daily' || !state) return q;
  if (!state.dailyIds) return q.id in EVERYBODYS ? { ...q, rewards: EVERYBODYS[q.id] } : q;
  switch (state.dailyIds.indexOf(q.id)) {
    case 0: return { ...q, rewards: { ...q.rewards, light: 69, stones: 2 } };
    case 1: return { ...q, rewards: { ...q.rewards, potions: [{ id: 'mp_minor', qty: 5 }] } };
    default: return q;
  }
}

export function questsOfPeriod(period: QuestPeriod, state?: QuestState): QuestDef[] {
  return QUESTS.filter(q => q.period === period && (!state || active(state, q)))
    .map(q => assignedReward(q, state));
}

export function getQuestDef(id: string, state?: QuestState): QuestDef | undefined {
  const def = QUESTS.find(q => q.id === id);
  return def && assignedReward(def, state);
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** KST calendar date (YYYY-MM-DD) of the Monday that starts the week containing `nowMs`. */
export function getKstWeekKey(nowMs: number = Date.now()): string {
  const kst = new Date(nowMs + KST_OFFSET_MS);
  const sinceMonday = (kst.getUTCDay() + 6) % 7;
  return new Date(kst.getTime() - sinceMonday * DAY_MS).toISOString().slice(0, 10);
}

/** Weekly boss rewards: once per boss per KST week. The key only moves forward, so a rewound clock cannot re-open it. */
export function canClaimWeeklyReward(claimedWeekKey: string | undefined, nowMs: number = Date.now()): boolean {
  return !claimedWeekKey || getKstWeekKey(nowMs) > claimedWeekKey;
}

function kstDateKey(nowMs: number): string {
  return new Date(nowMs + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** Milliseconds until the next reset of the period (next KST 00:00 / next Monday 00:00 KST). */
export function msUntilQuestReset(period: QuestPeriod, nowMs: number = Date.now()): number {
  const kstMs = nowMs + KST_OFFSET_MS;
  const startOfDay = Math.floor(kstMs / DAY_MS) * DAY_MS;
  if (period === 'daily') return startOfDay + DAY_MS - kstMs;
  const sinceMonday = (new Date(kstMs).getUTCDay() + 6) % 7;
  return startOfDay + (7 - sinceMonday) * DAY_MS - kstMs;
}

function emptyEntries(period: QuestPeriod): Record<string, QuestEntry> {
  const out: Record<string, QuestEntry> = {};
  for (const q of questsOfPeriod(period)) out[q.id] = { questId: q.id, current: 0, claimed: false };
  return out;
}

export function createQuestState(nowMs: number = Date.now()): QuestState {
  return {
    version: QUEST_STATE_VERSION,
    dailyKey: kstDateKey(nowMs),
    weeklyKey: getKstWeekKey(nowMs),
    progress: { ...emptyEntries('daily'), ...emptyEntries('weekly') },
  };
}

/**
 * Pure + idempotent. Returns the same object when nothing expired so React state does not churn.
 * Also repairs missing entries (new quests added later) and drops unknown ones.
 */
export function rolloverQuestState(state: QuestState, nowMs: number = Date.now(), hasPet = !!state.hasPet): QuestState {
  // Keys only move forward: a clock set backwards must not wipe claimed flags (reward-farming guard).
  const nowDaily = kstDateKey(nowMs);
  const nowWeekly = getKstWeekKey(nowMs);
  const dailyKey = nowDaily > state.dailyKey ? nowDaily : state.dailyKey;
  const weeklyKey = nowWeekly > state.weeklyKey ? nowWeekly : state.weeklyKey;
  let changed = false;
  const progress: Record<string, QuestEntry> = {};
  for (const q of QUESTS) {
    const expired = q.period === 'daily' ? dailyKey !== state.dailyKey : weeklyKey !== state.weeklyKey;
    const existing = state.progress[q.id];
    if (expired || !existing) {
      progress[q.id] = { questId: q.id, current: 0, claimed: false };
      changed = true;
    } else {
      progress[q.id] = existing;
    }
  }
  if (Object.keys(state.progress).length !== Object.keys(progress).length) changed = true;
  if (!changed && dailyKey === state.dailyKey && weeklyKey === state.weeklyKey) return state;
  return { ...state, version: QUEST_STATE_VERSION, dailyKey, weeklyKey, progress,
    ...(state.owner && state.dailyKey!==dailyKey ? { hasPet, dailyIds: drawDailies(state.owner, dailyKey, hasPet) } : {}) };
}

/** Validates a persisted blob; anything malformed (or the legacy v1 shape) yields a fresh state. */
export function parseQuestState(raw: unknown, nowMs: number = Date.now(), currentPet?: boolean): QuestState {
  const s = raw as Partial<QuestState> | null;
  if (!s || s.version !== QUEST_STATE_VERSION || typeof s.dailyKey !== 'string' || typeof s.weeklyKey !== 'string' || !s.progress) {
    return createQuestState(nowMs);
  }
  // Rebuild every entry from validated primitives so malformed saves cannot crash the UI.
  const clean: Record<string, QuestEntry> = {};
  for (const q of QUESTS) {
    const e = (s.progress as Record<string, Partial<QuestEntry> | undefined>)[q.id];
    const cur = typeof e?.current === 'number' && Number.isFinite(e.current) ? Math.max(0, Math.min(q.target, Math.floor(e.current))) : 0;
    clean[q.id] = { questId: q.id, current: cur, claimed: e?.claimed === true };
  }
  const owner=typeof s.owner==='string'?s.owner:undefined;
  const hasPet=s.hasPet===true;
  const dailyIds=owner?drawDailies(owner,s.dailyKey,hasPet):undefined;
  return rolloverQuestState({ ...(owner?{owner,hasPet,dailyIds}:{}),version: QUEST_STATE_VERSION, dailyKey: s.dailyKey, weeklyKey: s.weeklyKey, progress: clean }, nowMs, currentPet);
}

export function applyQuestEvent(
  state: QuestState,
  metric: QuestMetric,
  amount: number = 1,
  nowMs: number = Date.now(),
): QuestState {
  const base = rolloverQuestState(state, nowMs);
  const add = Math.max(0, Math.floor(amount));
  if (add === 0) return base;
  let next = base;
  for (const q of QUESTS) {
    if (!active(base,q) || q.metric !== metric) continue;
    const cur = next.progress[q.id];
    if (cur.claimed || cur.current >= q.target) continue;
    if (next === base) next = { ...base, progress: { ...base.progress } };
    next.progress[q.id] = { ...cur, current: Math.min(q.target, cur.current + add) };
  }
  return next;
}

export function isQuestClaimable(state: QuestState, def: QuestDef): boolean {
  const p = state.progress[def.id];
  return active(state,def) && Boolean(p) && !p.claimed && p.current >= def.target;
}

export function countClaimableQuests(state: QuestState, period?: QuestPeriod): number {
  return QUESTS.filter((q) => (!period || q.period === period) && isQuestClaimable(state, q)).length;
}

/** Marks a claimable quest as claimed. Returns null when it cannot be claimed (double-claim guard). */
export function claimQuestEntry(state: QuestState, questId: string): QuestState | null {
  const def = getQuestDef(questId);
  if (!def || !isQuestClaimable(state, def)) return null;
  return {
    ...state,
    progress: { ...state.progress, [questId]: { questId, current: def.target, claimed: true } },
  };
}
