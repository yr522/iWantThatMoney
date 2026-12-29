import { randomInt } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  ADVANCEMENT_META, EQUIP_SLOTS, HUNTING_REFUSAL, POTION_DEFS, POTION_COOLDOWN_SEC, POTION_IDS, SHOP_ITEMS,
  adjustPotionStock, applyQuestEvent, buyLook, buyPaper, buyPotion, claimAttendance, claimOfflineReward,
  claimQuestEntry, claimWelcomeMail, craftPotion, dismantleItem, dismantleUpTo, enhanceItem, equipItem,
  findBestGearLoadout, foodChange, getKstDateKey, getPotionCount, getQuestDef, isCosmeticUnlocked,
  normalizeAppearance, parseQuestState, payQuest, planAutoBuy, plateDish, sellGear, unequipSlot,
  type CharacterProfile, type CraftedPotionId, type EconomyAction, type EconomyOutcome, type GameAction,
  type QuestMetric, type ShopPotionId,
} from '@moratorium/shared';
import { ApiError, type Character, type Tx } from './accounts.js';
import { conflict, withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characters, economyCommands, settlements, worldState } from './db/schema.js';
import { collectEvents } from './earnedEvents.js';

const id = z.string().min(1).max(128);
const qty = z.int().min(1).max(10000);
const potion = z.enum(POTION_IDS);
export const commandBody = z.strictObject({
  playId: z.uuid(), version: z.int().positive(), key: z.uuid(),
  action: z.discriminatedUnion('type', [
    z.strictObject({ type: z.enum(['buyPotion','craftPotion']), id: potion, qty }),
    z.strictObject({ type: z.enum(['buyLook','buyPaper','plate','quest','sell','equip','enhance','dismantle']), id }),
    z.strictObject({ type: z.literal('meal'), action: z.enum(['buy','cook','eat']), id, qty, replace: z.boolean() }),
    z.strictObject({ type: z.literal('unequip'), slot: z.enum(EQUIP_SLOTS) }),
    z.strictObject({ type: z.literal('bulk'), rarity: z.enum(['common','uncommon','rare','epic']) }),
    z.strictObject({ type: z.literal('wardrobe'), appearance: z.record(z.string(), z.unknown()) }),
    z.strictObject({ type: z.literal('potion'), id: potion, autoBuy: z.boolean() }),
    z.strictObject({ type: z.enum(['attendance','offline','welcome','advance','autoEquip','gather','collect']) }),
  ]),
});

const permissions = {
  buyPotion: 'shop', buyLook: 'shop', buyPaper: 'shop', craftPotion: 'craft', plate: 'craft',
  quest: 'claimReward', attendance: 'claimReward', offline: 'claimReward', welcome: 'claimReward',
  sell: 'sellGear', equip: 'equip', unequip: 'equip', autoEquip: 'equip', enhance: 'enhance',
  bulk: 'dismantle', dismantle: 'dismantle', advance: 'advanceClass', wardrobe: 'changeLook',
  gather: 'gather', collect: 'claimReward', potion: 'claimReward',
} satisfies Record<Exclude<EconomyAction['type'], 'meal'>, GameAction>;

export async function journal(tx: Tx, reason: string, reference: string) {
  await tx.execute(sql`select set_config('game.reason', ${reason}, true), set_config('game.reference', ${reference}, true)`);
}

/** Existing life endpoints share the command-key namespace. Keep their domain replies in farm_actions. */
export async function lifeCommand(tx: Tx, characterId: string, type: string, request: { playId: string; actionId: string }) {
  const { playId: _play, actionId: key, ...args } = request;
  const input = JSON.parse(JSON.stringify({ type, args }));
  const [previous] = await tx.select({ input: economyCommands.input }).from(economyCommands)
    .where(and(eq(economyCommands.characterId, characterId), eq(economyCommands.key, key)));
  if (previous) {
    if (!isDeepStrictEqual(previous.input, input)) throw new ApiError(409, 'action_conflict', '이미 다른 작업에 사용된 요청이에요.');
    return true;
  }
  await tx.insert(economyCommands).values({ characterId, key, input, result: {} });
  await journal(tx, type, key);
  return false;
}

const refused = () => new ApiError(400, 'action_refused', '조건이나 보유 수량을 확인해 주세요.');

async function grantOnce(tx: Tx, characterId: string, source: string) {
  const rows = await tx.insert(settlements).values({ characterId, source }).onConflictDoNothing().returning();
  if (!rows.length) throw refused();
}

async function decide(tx: Tx, c: Character, a: z.infer<typeof commandBody>['action'], now: number) {
  const p: CharacterProfile = { ...c.profile, id: c.id, nickname: c.nickname };
  let quests = parseQuestState(c.profile.quests, now);
  const event = (metric: QuestMetric) => { quests = applyQuestEvent(quests, metric, 1, now); };
  let next: CharacterProfile | null = null;
  const result: EconomyOutcome = {};
  switch (a.type) {
    case 'buyPotion': next = buyPotion(p, a.id, a.qty); break;
    case 'buyPaper': next = buyPaper(p, a.id); break;
    case 'buyLook': {
      const item = SHOP_ITEMS.find(item => item.id === a.id);
      if (item) next = buyLook(p, item);
      break;
    }
    case 'craftPotion': next = craftPotion(p, a.id as CraftedPotionId, a.qty); break;
    case 'meal':
      next = foodChange(p, a.action, a.id, a.qty, now, a.replace);
      if (a.action === 'cook') event('cook');
      break;
    case 'plate': next = plateDish(p, a.id); event('cook'); break;
    case 'equip': next = equipItem(p, a.id); break;
    case 'unequip': next = unequipSlot(p, a.slot); break;
    case 'autoEquip': {
      const best = findBestGearLoadout(p);
      next = { ...p, equippedGear: best.gear, inventory: best.inventory };
      result.amount = best.changedSlots.length;
      break;
    }
    case 'sell': {
      const sale = sellGear(p, a.id);
      if (sale) { next = sale.profile; result.amount = sale.netGold; }
      break;
    }
    case 'dismantle': next = dismantleItem(p, a.id); break;
    case 'bulk': next = dismantleUpTo(p, a.rarity); break;
    case 'enhance': {
      const attempt = enhanceItem(p, a.id, randomInt(1_000_000) / 1_000_000);
      if (typeof attempt === 'string') throw refused();
      next = attempt.profile;
      result.success = attempt.success;
      event('enhance_attempt');
      break;
    }
    case 'advance': {
      if (p.level < 5 || p.advancedClass) throw refused();
      const adv = ADVANCEMENT_META[p.classId];
      next = { ...p, advancedClass: adv.name, title: adv.title };
      break;
    }
    case 'attendance':
      next = claimAttendance(p, now);
      await grantOnce(tx, c.id, 'attendance/' + getKstDateKey(now));
      event('attendance');
      break;
    case 'welcome':
      next = claimWelcomeMail(p);
      await grantOnce(tx, c.id, 'welcome');
      break;
    case 'offline':
      next = claimOfflineReward(p);
      if (next) await grantOnce(tx, c.id, 'offline/' + c.version);
      break;
    case 'quest': {
      const def = getQuestDef(a.id);
      const claimed = claimQuestEntry(quests, a.id);
      if (!def || !claimed) throw refused();
      const period = def.period === 'weekly' ? quests.weeklyKey : quests.dailyKey;
      await grantOnce(tx, c.id, 'quest/' + a.id + '/' + period);
      quests = claimed;
      next = payQuest(p, def.rewards);
      break;
    }
    case 'wardrobe': {
      const appearance = normalizeAppearance(a.appearance, p.classId);
      if (!p.unlockedOutfits.includes(appearance.outfit) || !p.unlockedWeapons.includes(appearance.weapon)) throw refused();
      for (const slot of EQUIP_SLOTS) {
        const cosmetic = appearance.cosmetics?.[slot];
        if (cosmetic && !isCosmeticUnlocked(p, slot, cosmetic)) throw refused();
      }
      if (appearance.hairColor !== p.appearance.hairColor || appearance.eyeColor !== p.appearance.eyeColor ||
          appearance.outfitPrimary !== p.appearance.outfitPrimary || appearance.outfitSecondary !== p.appearance.outfitSecondary ||
          appearance.accentColor !== p.appearance.accentColor) event('dye');
      next = { ...p, appearance };
      break;
    }
    case 'potion': {
      const def = POTION_DEFS[a.id];
      if (a.autoBuy) {
        if (!p.potionSettings?.autoBuy || def.source !== 'shop') throw refused();
        next = buyPotion(p, a.id, planAutoBuy(def.kind, a.id as ShopPotionId, p.potionStock, p.gold));
      } else if (p.level >= def.minLevel && getPotionCount(p.potionStock, a.id)) {
        const [recent] = await tx.select({ key: economyCommands.key }).from(economyCommands)
          .where(and(eq(economyCommands.characterId, c.id), sql`input->>'type' = 'potion' and input->>'autoBuy' = 'false'
            and left(input->>'id',2) = ${def.kind} and created_at > now() - ${POTION_COOLDOWN_SEC} * interval '1 second'`)).limit(1);
        if (recent) throw refused();
        next = adjustPotionStock(p, a.id, -1);
      }
      break;
    }
    case 'gather': {
      // The manual herb button has no consumable input. Rate-limit using the last committed receipt.
      const [recent] = await tx.select({ key: economyCommands.key }).from(economyCommands)
        .where(and(eq(economyCommands.characterId, c.id), sql`input->>'type' = 'gather' and created_at > now() - interval '1 second'`)).limit(1);
      if (recent) throw refused();
      next = { ...p, herbs: (p.herbs ?? 0) + randomInt(1, 3), wheat: (p.wheat ?? 0) + randomInt(1, 3),
        starBerries: (p.starBerries ?? 0) + Number(randomInt(100) < 65) };
      break;
    }
    case 'collect': return collectEvents(tx, c, now);
  }
  if (!next || next === p) throw refused();
  const { id: _id, nickname: _name, ...stored } = next;
  return { profile: { ...stored, quests }, result };
}

export function executeCommand(db: Database, token: string | undefined, body: z.infer<typeof commandBody>, blocked: (action: GameAction) => boolean) {
  const { playId, key, action, version } = body;
  return withActivePlay(db, token, playId, async (tx, current) => {
    const [prior] = await tx.select().from(economyCommands)
      .where(and(eq(economyCommands.characterId, current.id), eq(economyCommands.key, key)));
    if (prior) {
      if (!isDeepStrictEqual(prior.input, action)) throw new ApiError(400, 'key_reused', '이미 처리한 요청과 내용이 다릅니다.');
      return { character: current, result: prior.result };
    }
    if (current.version !== version) throw conflict();
    const permission = action.type === 'meal' ? ({ buy: 'shop', eat: 'useFood', cook: 'craft' } as const)[action.action] : permissions[action.type];
    if (blocked(permission)) throw new ApiError(400, 'hunting', HUNTING_REFUSAL);
    const { profile, result } = await decide(tx, current, action, Date.now());
    if (profile === current.profile) {
      await tx.insert(economyCommands).values({ characterId: current.id, key, input: action, result });
      return { character: current, result };
    }
    let worldLight: number | undefined;
    if (result.gain?.light) {
      const amount = result.gain.light;
      const [row] = await tx.insert(worldState).values({ key: 'residual_light', value: 6240 + amount })
        .onConflictDoUpdate({ target: worldState.key, set: { value: sql`${worldState.value} + ${amount}` } })
        .returning({ value: worldState.value });
      worldLight = row.value;
    }
    await journal(tx, action.type === 'meal' ? 'meal/' + action.action : action.type, key);
    const [character] = await tx.update(characters).set({
      profile, version: version + 1, lastSaveId: null, updatedAt: sql`now()`, lastSeenAt: sql`now()`,
    }).where(eq(characters.id, current.id)).returning();
    await tx.insert(economyCommands).values({ characterId: current.id, key, input: action, result });
    return { character, result, committed: true, worldLight };
  });
}
