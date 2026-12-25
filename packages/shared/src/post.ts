import type { CharacterProfile as Profile, EquipmentItem } from './types.js';
import { appraiseMarketPrice, BAG_MAX_SLOTS, COOKING_RECIPES, dismantleItems } from './gameData.js';
import { POTION_DEFS, POTION_IDS, POTION_MAX_STACK, type PotionId } from './potions.js';
import { FOOD_STACK } from './food.js';

export const PAPERS = [
  { id:'plain', name:'기본 편지지', price:0, color:'#fffaf0' },
  { id:'rose', name:'장미 편지지', price:100, color:'#ffe3eb' },
  { id:'sky', name:'별밤 편지지', price:150, color:'#e4eaff' },
];
const resources = { herbs:'여명 허브', wheat:'황금 밀', starBerries:'별빛 열매', enhanceStones:'강화석', starShards:'별조각' };
export interface Parcel { key:string; name:string; qty:number; gear?:EquipmentItem }
export interface Letter {
  id:string; from:string; to:string; title:string; body:string; paper:string;
  items:Parcel[]; at:number; claimed?:boolean;
}
export type Draft = Pick<Letter,'to'|'title'|'body'|'paper'> & { items:Pick<Parcel,'key'|'qty'>[] };

export function parcels(p:Profile):Parcel[] {
  return [
    ...Object.entries(resources).map(([key,name]) => ({ key,name,qty:p[key as keyof typeof resources] ?? 0 })),
    ...COOKING_RECIPES.map(r => ({ key:r.id,name:r.name,qty:p.foodStock?.[r.id] ?? 0 })),
    ...POTION_IDS.map(key => ({key,name:POTION_DEFS[key].name,qty:p.potionStock?.[key] ?? 0})),
    ...(p.inventory ?? []).map(gear => ({key:'gear/'+gear.id,name:gear.name+' +'+gear.enhanceLevel,qty:1,gear})),
  ].filter(i=>i.qty>0);
}

export const MAIL_FEE_PERCENT = 5;

// Only resolve prices against the sender's actual stock. Never accept client-supplied values.
function mailUnitValue(item: Parcel): number {
  if (item.gear) return appraiseMarketPrice(item.gear);
  const recipe = COOKING_RECIPES.find(r => r.id === item.key);
  if (recipe) return recipe.price;
  const potion = POTION_IDS.find(id => id === item.key);
  if (!potion) return 1; // Temporary valuation for unpriced resources.
  const def = POTION_DEFS[potion];
  if (def.price) return def.price;
  const comparable = Object.values(POTION_DEFS).find(d =>
    d.source === 'shop' && d.kind === def.kind && d.grade === (def.grade === 'supreme' ? 'greater' : def.grade));
  return comparable?.price ?? 1;
}

export function mailQuote(stock: Parcel[], requested: Draft['items']) {
  let value = 0;
  for (const line of requested) {
    const item = stock.find(x => x.key === line.key);
    if (!item || !Number.isSafeInteger(line.qty) || line.qty < 1 || line.qty > item.qty) return null;
    value += mailUnitValue(item) * line.qty;
  }
  if (!Number.isSafeInteger(value) || value < 0) return null;
  return {value, fee: Math.ceil(value * MAIL_FEE_PERCENT / 100)};
}

export function buyPaper(p:Profile,id:string) {
  const paper=PAPERS.find(x=>x.id===id);
  const count=p.papers?.[id] ?? 0;
  if (!paper?.price || p.gold<paper.price || count>=999) return p;
  return {...p,gold:p.gold-paper.price,papers:{...p.papers,[id]:count+1}};
}

function transfer(p:Profile,items:Parcel[],send:boolean):Profile {
  const next={...p};
  for(const item of items) {
    const delta=send ? -item.qty : item.qty;
    const k=item.key;
    if(item.gear) {
      const bag=next.inventory ?? [];
      if(!send && (bag.length>=BAG_MAX_SLOTS || bag.some(g=>g.id===item.gear!.id) ||
          Object.values(p.equippedGear ?? {}).some(g=>g?.id===item.gear!.id))) throw Error('장비 가방을 확인해 주세요.');
      next.inventory=send ? bag.filter(g=>g.id!==item.gear!.id) : [...bag,item.gear];
    } else if(Object.prototype.hasOwnProperty.call(resources,k)) {
      const key=k as keyof typeof resources;
      next[key]=(next[key] ?? 0)+delta;
    } else {
      const food=COOKING_RECIPES.some(r=>r.id===k);
      const field=food?'foodStock':'potionStock';
      const stock:Record<string,number>={...next[field]};
      stock[k]=(stock[k] ?? 0)+delta;
      if(stock[k]>(food?FOOD_STACK:POTION_MAX_STACK)) throw Error(item.name+' 보관 한도를 확인해 주세요.');
      next[field]=stock;
    }
  }
  return next;
}

export const INBOX_MAX = 100;

/** Validates a draft and charges the sender. Storing the letter is up to the caller (browser demo or server). */
export function composeLetter(p:Profile,recipient:Pick<Profile,'nickname'|'blockedIds'>,d:Draft,id:string,at:number):{sender:Profile;letter:Letter} {
  if(!d || ![d.title,d.body,d.to].every(t=>typeof t==='string' && t.trim()) ||
      d.title.length>40 || d.body.length>1000 || recipient.nickname!==d.to.trim()) throw Error('받는 분, 제목과 내용을 확인해 주세요.');
  if(recipient.blockedIds?.includes(p.id)) throw Error('편지를 전달할 수 없습니다.');
  if(!Array.isArray(d.items) || d.items.length>5 || new Set(d.items.map(x=>x.key)).size!==d.items.length) throw Error('첨부는 최대 5종입니다.');
  const available=parcels(p);
  const items=d.items.map(({key,qty})=>{
    const found=available.find(i=>i.key===key);
    if(!found || !Number.isSafeInteger(qty) || qty<1 || qty>found.qty) throw Error('첨부 수량을 확인해 주세요.');
    return {...found,qty};
  });
  const paper=PAPERS.find(x=>x.id===d.paper);
  if(!paper || (paper.price && (p.papers?.[paper.id] ?? 0)<1)) throw Error('편지지가 부족합니다.');
  const letter:Letter={id,from:p.nickname,to:recipient.nickname,title:d.title.trim(),body:d.body.trim(),paper:paper.id,items,at};
  const quote = mailQuote(available, items);
  if (!quote || !Number.isFinite(p.gold) || p.gold < quote.fee) throw Error('발송 수수료가 부족합니다.');
  const sender=transfer(p,items,true);
  sender.gold -= quote.fee;
  if(paper.price) sender.papers={...p.papers,[paper.id]:(p.papers?.[paper.id] ?? 0)-1};
  return {sender,letter};
}

/** Adds every attachment or throws without changing anything. */
export const receiveItems=(p:Profile,items:Parcel[]):Profile=>transfer(p,items,false);

export function postLetter(p:Profile,recipient:Profile,d:Draft,id:string,at:number) {
  const {sender,letter}=composeLetter(p,recipient,d,id,at);
  const inbox=recipient.letters ?? [];
  if(inbox.length>=INBOX_MAX) throw Error('받는 분의 편지함이 가득 찼습니다.');
  const receiver={...(recipient===p?sender:recipient),letters:[letter,...inbox]};
  return {sender:recipient===p?receiver:sender,receiver};
}

export function collectLetter(p:Profile,id:string,remove=false):Profile {
  const letter=p.letters?.find(x=>x.id===id);
  if(!letter) throw Error('편지를 찾지 못했습니다.');
  if(remove && (letter.claimed || !letter.items.length)) return {...p,letters:p.letters!.filter(x=>x.id!==id)};
  if(remove || letter.claimed || !letter.items.length) throw Error('첨부 상태를 확인해 주세요.');
  return {...transfer(p,letter.items,false),letters:p.letters!.map(x=>x.id===id?{...x,claimed:true}:x)};
}

/**
 * Merges a server-side mail claim onto `live` so concurrent background hunt progress
 * (gold, exp, level, huntPaid, potions, mid-request drops) is preserved.
 */
export function mergeClaimedMail(
  live: Profile,
  serverProfile: Profile,
  letters: Letter[],
  claimedItems: Parcel[],
  applied: boolean,
): Profile {
  if (!applied) return { ...live, letters };
  let next: Profile = { ...live, letters };
  let bag = [...(next.inventory ?? [])];
  const mailGear: EquipmentItem[] = [];

  for (const item of claimedItems) {
    const k = item.key;
    if (item.gear) {
      const gear = item.gear;
      const alreadyHas =
        bag.some((g) => g.id === gear.id) ||
        mailGear.some((g) => g.id === gear.id) ||
        Object.values(next.equippedGear ?? {}).some((g) => g?.id === gear.id);
      if (!alreadyHas) mailGear.push(gear);
    } else if (Object.prototype.hasOwnProperty.call(resources, k)) {
      const key = k as keyof typeof resources;
      next = { ...next, [key]: (next[key] ?? 0) + item.qty };
    } else {
      const isFood = COOKING_RECIPES.some((r) => r.id === k);
      const field = isFood ? 'foodStock' : 'potionStock';
      const maxCap = isFood ? FOOD_STACK : POTION_MAX_STACK;
      const stock: Record<string, number> = { ...next[field] };
      const sum = (stock[k] ?? 0) + item.qty;
      if (sum > maxCap && !isFood) {
        const def = POTION_DEFS[k as PotionId];
        if (def?.price) next = { ...next, gold: next.gold + (sum - maxCap) * def.price };
      }
      stock[k] = Math.min(maxCap, sum);
      next = { ...next, [field]: stock };
    }
  }

  if (mailGear.length) {
    const overflow = bag.length + mailGear.length - BAG_MAX_SLOTS;
    if (overflow > 0) {
      const serverIds = new Set((serverProfile.inventory ?? []).map((g) => g.id));
      const dropIds = new Set<string>();
      for (let i = bag.length - 1; i >= 0 && dropIds.size < overflow; i--) {
        if (!serverIds.has(bag[i].id)) dropIds.add(bag[i].id);
      }
      for (let i = bag.length - 1; i >= 0 && dropIds.size < overflow; i--) {
        dropIds.add(bag[i].id);
      }
      const dropped = bag.filter((g) => dropIds.has(g.id));
      bag = bag.filter((g) => !dropIds.has(g.id));
      const dismantled = dismantleItems(dropped);
      next = {
        ...next,
        gold: next.gold + dismantled.gold,
        enhanceStones: (next.enhanceStones ?? 0) + dismantled.stones,
      };
    }
    next = { ...next, inventory: [...bag, ...mailGear] };
  }

  return next;
}
