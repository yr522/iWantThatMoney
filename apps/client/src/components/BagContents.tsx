import { DishIcon } from './DishIcon';
import React, { useEffect, useState } from 'react';
import { Droplets, Fish, Trees, Mail, Cherry, Coffee, Croissant, FlaskConical, Gem, Leaf, Pickaxe, Shirt, Soup, Sparkles, Sprout, Star, Sword, Wheat, Rabbit, Cloud, Milk, Egg, CookingPot } from 'lucide-react';
import {
  PAPERS, applyCosmetic, FOOD_DEFS, COSMETIC_DEFS, isCosmeticUnlocked, MAX_MEAL_MS, MEAL_MS,
  BAG_MAX_SLOTS, LIFE_MATERIAL_IDS, LIFE_MATERIALS, POTION_DEFS, POTION_IDS, resolveAvatarLayers, SLOT_DEFS,
  type AvatarAppearance, type CharacterProfile, type LifeMaterialId, type CosmeticDef, type EquipSlot, type ShopPotionId,
} from '@moratorium/shared';
import { SHOP_POTION_ICONS } from '../config/iconRegistry';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { DetailStrip, EmptyCell, ItemCell, gridBox, gridCols } from './BagParts';

export interface BagActions {
  onEat: (id: string, qty: number, replace: boolean) => boolean;
  onWear: (appearance: AvatarAppearance) => void;
  onLook: (slot: EquipSlot, appearance: AvatarAppearance) => void;
}

export function FoodIcon({ id }: { id: string }) {
  if (id === 'food_milk_bread' || id === 'food_carrot_stew') return <DishIcon id={id} size={32} />;
  if (id === 'food_croissant') return <Croissant size={29} color="#b76b20" fill="#ffdfa3" />;
  if (id === 'food_herbtea') return <Coffee size={29} color="#42775e" fill="#cde9dc" />;
  return <Soup size={29} color="#a74b39" fill="#ffd3ae" />;
}

const LIFE_MATERIAL_ICONS: Record<LifeMaterialId, (p: { color: string }) => React.ReactNode> = {
  copper_ore: (p) => <Pickaxe color={p.color} />,
  iron_ore: (p) => <Pickaxe color={p.color} />,
  amber_quartz: (p) => <Gem color={p.color} />,
  sun_crystal: (p) => <Sparkles color={p.color} />,
  pine_log: (p) => <Trees color={p.color} />,
  oak_log: (p) => <Trees color={p.color} />,
  amber_sap: (p) => <Droplets color={p.color} />,
  sun_heartwood: (p) => <Sparkles color={p.color} />,
  wheat_grain: (p) => <Wheat color={p.color} />,
  amber_carrot: (p) => <Sprout color={p.color} />,
  moon_berry: (p) => <Cherry color={p.color} />,
  rabbit_fur: (p) => <Rabbit color={p.color} />,
  sheep_wool: (p) => <Cloud color={p.color} />,
  fresh_milk: (p) => <Milk color={p.color} />,
  fresh_egg: (p) => <Egg color={p.color} />,
  artisan_cheese: (p) => <CookingPot color={p.color} />,
  golden_butter: (p) => <Sparkles color={p.color} />,
  silver_crucian: (p) => <Fish color={p.color} />,
  golden_carp: (p) => <Fish color={p.color} />,
  amber_trout: (p) => <Fish color={p.color} />,
  sun_koi: (p) => <Sparkles color={p.color} />,
};

type Section = '소비' | '재료' | '아바타';
interface Entry {
  key: string;
  name: string;
  kind: string;
  icon: React.ReactNode;
  desc: string;
  count?: number;
  cosmetic?: CosmeticDef;
}

function contents(profile: CharacterProfile, section: Section): Entry[] {
  if (section === '소비') {
    const meals = FOOD_DEFS.map(r => ({
      key: r.id, name: r.name, desc: r.description, kind: '요리', icon: <FoodIcon id={r.id} />,
      count: profile.foodStock?.[r.id] ?? 0,
    }));
    const potions = POTION_IDS.map(id => {
      const def = POTION_DEFS[id];
      const src = SHOP_POTION_ICONS[id as ShopPotionId];
      return {
        key: id, name: def.name, desc: def.description, kind: '물약', count: profile.potionStock?.[id] ?? 0,
        icon: src ? <img alt="" src={src} width={30} /> : <FlaskConical color={def.kind === 'hp' ? '#b54a56' : '#4177ae'} />,
      };
    });
    const papers = PAPERS.filter(x => x.price > 0).map(x => ({
      key: x.id, name: x.name, icon: <Mail color="#8c6d58" fill={x.color} />, kind: '편지지',
      desc: '마을 왼쪽 포코 옆 우체통에서 편지를 보낼 때 1장씩 사용합니다.', count: profile.papers?.[x.id] ?? 0,
    }));
    return [...meals, ...potions, ...papers].filter(e => e.count > 0);
  }
  if (section === '재료') return [
    { key: 'herbs', name: '여명 허브', icon: <Leaf color="#42775e" />, count: profile.herbs ?? 0, kind: '채집', desc: '요리와 물약 제작에 쓰는 약초입니다.' },
    { key: 'wheat', name: '황금 밀', icon: <Wheat color="#b76b20" />, count: profile.wheat ?? 0, kind: '채집', desc: '크루아상과 스튜를 만드는 재료입니다.' },
    { key: 'berries', name: '별빛 열매', icon: <Cherry color="#9c4673" />, count: profile.starBerries ?? 0, kind: '채집', desc: '허브티와 스튜에 사용합니다.' },
    { key: 'stones', name: '강화석', icon: <Gem color="#5069a0" />, count: profile.enhanceStones ?? 0, kind: '강화', desc: '대장간에서 장비를 강화할 때 사용합니다.' },
    { key: 'shards', name: '별조각', icon: <Star color="#997124" />, count: profile.starShards, kind: '제작', desc: '상점과 제작에서 사용할 수 있습니다.' },
    ...LIFE_MATERIAL_IDS.map(id => {
      const m = LIFE_MATERIALS[id];
      const icon = LIFE_MATERIAL_ICONS[id]({ color: m.color });
      return { key: id, name: m.name, icon, count: profile.lifeMaterials?.[id] ?? 0, kind: m.kind, desc: m.desc };
    }),
  ];
  return COSMETIC_DEFS.filter(c => isCosmeticUnlocked(profile, c.slot, c.id)).map(c => ({
    key: c.slot + '/' + c.id, name: c.name, desc: SLOT_DEFS[c.slot].label + ' 외형', cosmetic: c,
    kind: c.slot === 'weapon' ? '무기' : ['head','neck','face'].includes(c.slot) ? '액세서리' : '의상',
    icon: c.slot === 'weapon' ? <Sword /> : ['head','neck','face'].includes(c.slot) ? <Sparkles /> : <Shirt />,
  }));
}

export function Filters({ values, current, select }: { values: string[]; current: string; select: (s: string) => void }) {
  return <div className="flex flex-wrap gap-1.5 mb-3">
    {values.map(v => <button key={v} type="button" aria-pressed={current === v} onClick={() => select(v)}
      className={'rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer ' +
        (current === v ? 'bg-ui-point-soft border-ui-point text-ui-point' : 'border-ui-line bg-ui-raised text-ui-text-2')}>{v}</button>)}
  </div>;
}

function MealControls({ entry, active, remaining, onEat }: {
  entry: Entry; active: CharacterProfile['activeBuff']; remaining: number; onEat: BagActions['onEat'];
}) {
  const [qty, setQty] = useState(1);
  const [confirm, setConfirm] = useState(false);
  const same = active?.id === entry.key;
  const max = Math.min(entry.count ?? 0, Math.floor((MAX_MEAL_MS - (same ? remaining : 0)) / MEAL_MS));
  const amount = Math.min(qty, max);
  if (!max) return <p className="text-xs">최대 12시간까지 연장할 수 있어요.</p>;
  if (confirm && active && !same) return <div className="space-y-2">
    <p className="text-sm break-keep">{active.name}의 남은 시간이 사라집니다. {entry.name} {amount}개로 바꿀까요?</p>
    <div className="flex gap-2">
      <button className="ui-btn-sub h-10 flex-1" onClick={() => setConfirm(false)}>취소</button>
      <button className="ui-btn-point ui-btn-square h-10 flex-1" onClick={() => {
        onEat(entry.key, amount, true); setConfirm(false); setQty(1);
      }}>교체하기</button>
    </div>
  </div>;
  return <div className="space-y-3">
    <div className="flex gap-2 items-center justify-end text-sm">
      <button aria-label="수량 감소" disabled={amount <= 1} className="ui-btn-sub w-9 h-9" onClick={() => setQty(amount - 1)}>−</button>
      <strong className="w-6 text-center">{amount}</strong>
      <button aria-label="수량 증가" disabled={amount >= max} className="ui-btn-sub w-9 h-9" onClick={() => setQty(amount + 1)}>+</button>
      <button className="ui-btn-sub h-9 px-2" onClick={() => setQty(max)}>최대</button>
    </div>
    <button className="ui-btn-point ui-btn-square w-full h-10 text-sm" onClick={() => {
      if (active && !same) return setConfirm(true);
      if (onEat(entry.key, amount, false)) setQty(1);
    }}>{amount * MEAL_MS / 60000}분 {same ? '연장하기' : '먹기'}</button>
  </div>;
}

export function BagContents({ section, profile, clearTick = 0, onEat, onWear, onLook }: BagActions & { section: Section; profile: CharacterProfile; clearTick?: number }) {
  const [key, setKey] = useState('');
  useEffect(() => setKey(''), [clearTick]); // 창의 빈 곳을 누르면 선택 취소
  const [now, setNow] = useState(Date.now);
  const end = profile.activeBuff?.expiresAt ?? 0;
  useEffect(() => {
    setNow(Date.now());
    if (end <= Date.now()) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= end) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [end]);
  const remaining = Math.max(0, end - now);
  const active = remaining > 0 ? profile.activeBuff : null;
  const all = contents(profile, section);
  const entries = all;
  const item = entries.find(e => e.key === key); // 기본 선택 없음
  const c = item?.cosmetic;
  const layers = resolveAvatarLayers(profile.appearance);
  const wearing = c && layers.slots[c.slot] === c.id && !layers.hidden[c.slot];
  const look = c ? { ...applyCosmetic(profile.appearance, c.slot, c.id),
    hiddenCosmetics: { ...profile.appearance.hiddenCosmetics, [c.slot]: false } } : profile.appearance;
  return <div className="text-ui-text flex flex-col flex-1 min-h-0">
    {section === '소비' && active && <div className="flex justify-between gap-2 rounded-xl bg-ui-point-soft border border-ui-point text-ui-point text-xs font-bold p-3 mb-3">
      <span>{active.name} 적용 중</span><span className="tabular-nums">{Math.floor(remaining / 60000)}분 {Math.floor(remaining / 1000) % 60}초 남음</span>
    </div>}
    <div className="flex flex-col gap-3 flex-1">
      {/* 장비 탭의 "장비 보관 (n/56)" 줄과 같은 높이를 유지한다 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-h-7">
        <span className="text-[12px] font-bold text-ui-text-2 tabular-nums">{section} 보관 ({entries.length}/{BAG_MAX_SLOTS})</span>
      </div>
      <div className={gridBox(Boolean(item))}>
        <div className={gridCols}>
          {Array.from({ length: Math.max(BAG_MAX_SLOTS, entries.length) }, (_, i) => {
            const e = entries[i];
            if (!e) return <EmptyCell key={`empty_${i}`} />;
            return <ItemCell key={e.key} selected={item?.key === e.key} onClick={() => setKey(k => k === e.key ? '' : e.key)}
              title={e.count != null ? `${e.name} × ${e.count.toLocaleString()}` : e.name}
              bottomRight={e.count != null ? `×${e.count.toLocaleString()}` : undefined}>
              {e.icon}
            </ItemCell>;
          })}
        </div>
      </div>
      {item && <div className="flex-1 flex flex-col [&>section]:flex-1"><DetailStrip
        stacked
        empty={section === '소비' ? '보유한 소비 아이템이 없습니다. 상점에서 사거나 제작에서 만들어 보세요.' : '보유한 아이템이 없습니다.'}
        icon={item?.icon}
        head={item && <>{item.kind}{item.count != null && ` · 보유 ${item.count}개`}{wearing && ' · 착용 중'}</>}
        title={item?.name}
        body={item && <>
          <div className="flex items-center gap-3">
            {c && <AvatarPreviewCanvas appearance={look} scale={2} className="max-h-16 w-auto shrink-0" />}
            <p className="text-[12px] break-keep text-ui-text-2">{item.desc}</p>
          </div>
          {item.kind === '물약' && <p className="text-[11px] text-ui-text-3">던전과 레이드에서 사용합니다.</p>}
          {item.kind === '요리' && <MealControls key={item.key} entry={item} active={active} remaining={remaining} onEat={onEat} />}
        </>}
        actions={c ? <>
          <button disabled={wearing && !SLOT_DEFS[c.slot].hideable} className="ui-btn-point ui-btn-square h-9 flex-1 text-[13px]"
            onClick={() => onWear(wearing ? { ...look, hiddenCosmetics: { ...look.hiddenCosmetics, [c.slot]: true } } : look)}>
            {wearing ? SLOT_DEFS[c.slot].hideable ? '숨기기' : '착용 중' : '착용'}
          </button>
          <button className="ui-btn-sub h-9 flex-1 text-[13px]" onClick={() => onLook(c.slot, look)}>옷장에서 보기</button>
        </> : undefined}
      /></div>}
    </div>
  </div>;
}