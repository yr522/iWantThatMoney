/**
 * Single-player ranch for the public demo (no private server): the shared rules, state kept in localStorage. A
 * neighbour's animals graze there too, so helping can be tried alone. Speaks the same messages as the server.
 */
import {
  LIFE_MATERIALS, LIFE_MATERIAL_MAX_STACK, RANCH_AREA, RANCH_CARE_EXP, RANCH_CRAFT_RECIPES, RANCH_CRAFT_SLACK, RANCH_FEED_EXP, RANCH_NEWS_MAX, RANCH_REACH, RANCH_RECORDS_MAX,
  RANCH_SACK_PORTIONS, RANCH_SPECIES, RANCH_YIELD, advanceRanch, careFor, emptyRanch, gatherAnimal, gatherSpots, harvestAnimal, holdAnimal, inRanchPen, isRanchCraftId,
  isRanchSpeciesId, newRanchAnimal, normalizeRanchName, pourFeed, ranchBubble, ranchBuyRefusal, ranchGood, ranchHoldMs, ranchReady, ranchYield, releaseAnimal, withAnimal,
  withoutAnimal,
  type CharacterProfile, type RanchAnimal, type RanchGone, type RanchHold, type RanchKeeperView, type RanchMessage, type RanchPoint, type RanchSack,
  type RanchWorld,
} from '@moratorium/shared';
import type { RanchActionBody, RanchActionName, RanchAsk, RanchBackend, RanchReply } from './ranchTypes';

const STORAGE_KEY = 'moratorium_ranch_demo_v1';
const NEIGHBOUR = { id: 'npc_neighbour', name: '이웃 목동 보리' };
const NEIGHBOUR_ANIMALS = [['sheep', '몽실이'], ['cow', '얼룩이'], ['rabbit', '깡총이'], ['chicken', '꼬꼬'], ['sheep', '뭉치']] as const;

interface Stored {
  world: RanchWorld;
  keeper: RanchKeeperView;
  /** Portions poured that have not made up a whole reward yet. */
  poured?: number;
}

export interface RanchDemoHost {
  selfId: string;
  getProfile: () => CharacterProfile;
  /** Where the player stands, in metres. */
  where: () => RanchPoint | null;
  emit: (m: RanchMessage) => void;
}

const isStored = (v: unknown): v is Stored => {
  const s = v as Stored | null;
  return Array.isArray(s?.world?.animals) && s.world.animals.every((a) => isRanchSpeciesId(a.species)) && typeof s.world.at === 'number' && typeof s.world.food?.hay === 'number' && Array.isArray(s.keeper?.news);
};

function load(): Stored {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (isStored(raw)) return raw;
  } catch {
    // Corrupt or blocked storage: start over below.
  }
  const world = { ...emptyRanch(Date.now()), food: { veggies: 6, hay: 5 } };
  return { world, keeper: { retired: 0, records: [], news: [] } };
}

export interface RanchDemo extends RanchBackend {
  /** Tells everything, like the server does when somebody arrives. */
  enter(): void;
}

export function createDemoRanch(host: RanchDemoHost): RanchDemo {
  let { world, keeper, poured = 0 } = load();
  let sack: RanchSack | null = null;
  /** The animal this player holds still right now. */
  let held: RanchHold | null = null;
  /** When milk went into the pot; cheese or butter is chosen when it is handed in. */
  let crafting: { startedAt: number } | null = null;
  const refuse = (message: string) => new Error(message);

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ world: { ...world, animals: world.animals.map(({ anchor: _anchor, ...a }) => a) }, keeper, poured }));
    } catch {
      // Storage full or disabled: the session still plays, it just will not survive a refresh.
    }
  };

  /** Works the ranch out up to now; what starved meanwhile goes into the owner's news. */
  const settle = () => {
    const { world: next, deaths } = advanceRanch(world, Date.now());
    world = next;
    const mine = deaths.filter((d) => d.animal.ownerId === host.selfId);
    if (mine.length) keeper = { ...keeper, news: [...keeper.news, ...mine.map(({ animal: a, at }) => ({ kind: 'death' as const, at, name: a.name, species: a.species, harvests: a.harvests }))].slice(-RANCH_NEWS_MAX) };
    return deaths;
  };

  const change = (next: RanchWorld, gone: { id: string; why: RanchGone }[] = []) => {
    const old = new Map(world.animals.map((a) => [a.id, a]));
    world = next;
    save();
    host.emit({ type: 'ranch_change', now: Date.now(), at: world.at, pausedAt: null, food: world.food, animals: world.animals.filter((a) => old.get(a.id) !== a), gone });
  };

  /** The neighbour buys a new one for each that is gone. */
  const stockNeighbour = () => {
    for (const [species, name] of NEIGHBOUR_ANIMALS) {
      if (world.animals.some((a) => a.ownerId === NEIGHBOUR.id && a.name === name)) continue;
      const a = newRanchAnimal(world, { id: crypto.randomUUID(), ownerId: NEIGHBOUR.id, ownerName: NEIGHBOUR.name, species, name }, RANCH_AREA.gate);
      delete a.anchor;
      world = { ...world, animals: [...world.animals, a] };
    }
  };

  const mine = (id: string | undefined): RanchAnimal => {
    const a = world.animals.find((o) => o.id === id);
    if (!a) throw refuse('그 동물은 이제 목장에 없어요.');
    if (a.ownerId !== host.selfId) throw refuse('내 동물이 아니에요.');
    return a;
  };

  function act(action: RanchActionName, body: RanchActionBody): RanchReply {
    settle();
    const profile = host.getProfile();
    const have = (id: string) => profile.lifeMaterials?.[id] ?? 0;
    switch (action) {
      case 'buy': {
        const name = normalizeRanchName(body.name);
        if (!name || !body.species) throw refuse('이름은 한글·영문·숫자 1~8자로 정해 주세요.');
        const why = ranchBuyRefusal(world, host.selfId);
        if (why) throw refuse(why);
        const { price } = RANCH_SPECIES[body.species];
        if (profile.gold < price) throw refuse('골드가 부족해요.');
        const animal = newRanchAnimal(world, { id: crypto.randomUUID(), ownerId: host.selfId, ownerName: profile.nickname, species: body.species, name }, RANCH_AREA.gate);
        change({ ...world, animals: [...world.animals, animal] });
        return { gain: { gold: -price }, animalId: animal.id };
      }
      case 'feed': {
        if (!sack || sack.feed !== body.feed) throw refuse('창고에서 자루를 먼저 들어 주세요.');
        const holding = held && held.until > Date.now() ? new Set([held.animalId]) : undefined;
        const { world: fed, added } = pourFeed(world, sack.feed, sack.left, RANCH_AREA, holding);
        if (!added) throw refuse('먹이통이 가득 찼어요.');
        poured += added;
        const exp = Math.floor(poured / RANCH_SACK_PORTIONS) * RANCH_FEED_EXP;
        poured %= RANCH_SACK_PORTIONS;
        const left = sack.left - added;
        change(fed);
        setSack(left > 0 ? { ...sack, left } : null);
        return { gain: { exp }, added, left };
      }
      case 'care': {
        const a = world.animals.find((o) => o.id === body.animalId);
        const wish = a && ranchBubble(a, world.at);
        if (!a || !wish) throw refuse('지금은 바라는 게 없어요.');
        change(withAnimal(world, careFor(a, wish.n, { id: host.selfId, name: profile.nickname })));
        letGo();
        return { gain: { exp: RANCH_CARE_EXP } };
      }
      case 'harvest': {
        const a = mine(body.animalId);
        if (!ranchReady(a, world.at)) throw refuse('아직 수확할 수 없어요.');
        const kind = RANCH_SPECIES[a.species];
        const amount = ranchYield(a);
        if (have(kind.product) + amount > LIFE_MATERIAL_MAX_STACK) throw refuse('가방에 자리가 없어요. 목장지기에게 팔고 다시 와 주세요.');
        const next = harvestAnimal(a, world.at);
        if (!next) keeper = { ...keeper, retired: keeper.retired + 1, records: [...keeper.records, { name: a.name, species: a.species, at: Date.now() }].slice(-RANCH_RECORDS_MAX) };
        change(next ? withAnimal(world, next) : withoutAnimal(world, a.id), next ? [] : [{ id: a.id, why: 'retired' }]);
        letGo();
        return {
          gain: { exp: kind.harvestExp, material: kind.product, amount },
          harvest: { amount, fromCare: amount - RANCH_YIELD[0], helpers: [...new Set(a.helpers.map((h) => h.name))], retired: !next },
        };
      }
      case 'sell': {
        const good = ranchGood(body.material);
        const amount = body.amount ?? 0;
        if (!good || amount < 1 || have(good.material) < amount) throw refuse('가진 것보다 많이 팔 수는 없어요.');
        return { gain: { gold: good.price * amount, material: good.material, amount: -amount } };
      }
      case 'craft': {
        if (!isRanchCraftId(body.output)) throw refuse('만들 것을 골라 주세요.');
        const recipe = RANCH_CRAFT_RECIPES[body.output];
        if (!atDairy()) throw refuse('유제품 작업대 앞에서 해 주세요.');
        if (!crafting) throw refuse('작업대에서 처음부터 다시 해 주세요.');
        const wait = recipe.minCraftMs * RANCH_CRAFT_SLACK - (Date.now() - crafting.startedAt);
        if (wait > 0) throw refuse(`조금만 더 저어 주세요. ${Math.ceil(wait / 1000)}초 남았어요.`);
        if (body.stirs !== undefined && body.stirs < recipe.minStirs) throw refuse(`${recipe.minStirs}번은 저어야 해요.`);
        if (have(recipe.input) < recipe.inputAmount) throw refuse(`재료(${LIFE_MATERIALS[recipe.input].name})가 부족해요.`);
        if (have(recipe.output) + 1 > LIFE_MATERIAL_MAX_STACK) throw refuse('가방에 자리가 없어요. 목장지기에게 팔고 다시 와 주세요.');
        crafting = null;
        return { gain: { exp: recipe.exp, materials: { [recipe.input]: -recipe.inputAmount, [recipe.output]: 1 } } };
      }
      case 'release': {
        const a = mine(body.animalId);
        change(withoutAnimal(world, a.id), [{ id: a.id, why: 'released' }]);
        return { gain: {} };
      }
    }
  }

  const setSack = (next: RanchSack | null) => {
    sack = next;
    host.emit({ type: 'ranch_sack', now: Date.now(), by: host.selfId, sack });
  };
  const place = (moved: RanchAnimal[], gathered = false) => {
    for (const a of moved) world = withAnimal(world, a);
    host.emit({ type: 'ranch_anchor', now: Date.now(), anchors: Object.fromEntries(moved.map((a) => [a.id, a.anchor!])), ...(gathered && { gathered }) });
  };
  const atDairy = () => {
    const at = host.where();
    return at !== null && Math.hypot(at.x - RANCH_AREA.dairy.x, at.z - RANCH_AREA.dairy.z) <= RANCH_REACH.dairy + RANCH_REACH.serverSlack;
  };
  /** The hold is over early: the animal walks on from where it stands, like on the server. */
  function letGo() {
    const h = held;
    held = null;
    const now = Date.now();
    const a = h && world.animals.find((o) => o.id === h.animalId);
    if (!h || !a) return;
    if (h.until > now) host.emit({ type: 'ranch_hold', now, hold: { ...h, until: now } });
    if (a.anchor && a.anchor.until > now) place([releaseAnimal(RANCH_AREA, a, now)]);
  }

  function ask(m: RanchAsk) {
    const now = Date.now();
    if (m.type === 'ranch_sack') return setSack(m.feed && { by: host.selfId, feed: m.feed, left: RANCH_SACK_PORTIONS, at: now });
    settle();
    if (m.type === 'ranch_hold') {
      letGo();
      if (m.animalId === null) return;
      const a = world.animals.find((o) => o.id === m.animalId);
      if (!a) return;
      const care = m.act === 'care' ? ranchBubble(a, now)?.kind : undefined;
      const ms = ranchHoldMs({ act: m.act, care });
      place([holdAnimal(RANCH_AREA, a, now, ms + 1000)]);
      held = { animalId: a.id, by: host.selfId, act: m.act, ...(care && { care }), until: now + ms };
      host.emit({ type: 'ranch_hold', now, hold: held });
    } else if (m.type === 'ranch_craft_start') {
      if (!atDairy()) return host.emit({ type: 'ranch_refused', what: 'craft', message: '유제품 작업대 앞에서 할 수 있어요.' });
      crafting = { startedAt: now };
    } else if (m.type === 'ranch_gather') {
      const at = host.where();
      if (!at || !inRanchPen(RANCH_AREA, at)) return;
      const own = world.animals.filter((a) => a.ownerId === host.selfId);
      const spots = gatherSpots(RANCH_AREA, at, own.length);
      place(own.map((a, i) => gatherAnimal(a, spots[i] ?? at, now)), true);
    }
  }

  return {
    enter() {
      settle();
      stockNeighbour();
      save();
      sack = null;
      held = null;
      crafting = null;
      host.emit({ type: 'ranch_state', now: Date.now(), world, holds: [], sacks: [] });
    },
    ask,
    act: async (action, body) => act(action, body),
    keeper: async () => {
      if (settle().length) save();
      return keeper;
    },
  };
}
