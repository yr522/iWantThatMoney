import React, { useEffect, useState } from 'react';
import { Mail, Cherry, Coffee, Croissant, FlaskConical, Gem, Leaf, Shirt, Soup, Sparkles, Star, Sword, Wheat } from 'lucide-react';
import {
  PAPERS, applyCosmetic, COOKING_RECIPES, COSMETIC_DEFS, isCosmeticUnlocked, MAX_MEAL_MS, MEAL_MS,
  POTION_DEFS, POTION_IDS, resolveAvatarLayers, SLOT_DEFS,
  type AvatarAppearance, type CharacterProfile, type CosmeticDef, type EquipSlot, type ShopPotionId,
} from '@moratorium/shared';
import { SHOP_POTION_ICONS } from '../config/iconRegistry';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';

export interface BagActions {
  onEat: (id: string, qty: number, replace: boolean) => boolean;
  onWear: (appearance: AvatarAppearance) => void;
  onLook: (slot: EquipSlot, appearance: AvatarAppearance) => void;
}

export function FoodIcon({ id }: { id: string }) {
  if (id === 'food_croissant') return <Croissant size={29} color="#b76b20" fill="#ffdfa3" />;
  if (id === 'food_herbtea') return <Coffee size={29} color="#42775e" fill="#cde9dc" />;
  return <Soup size={29} color="#a74b39" fill="#ffd3ae" />;
}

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
    const meals = COOKING_RECIPES.map(r => ({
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
      <button className="ui-btn-point h-10 flex-1" onClick={() => {
        onEat(entry.key, amount, true); setConfirm(false); setQty(1);
      }}>교체하기</button>
    </div>
  </div>;
  return <div className="space-y-3">
    <div className="flex gap-2 items-center text-sm">
      <button aria-label="수량 감소" disabled={amount <= 1} className="ui-btn-sub w-9 h-9" onClick={() => setQty(amount - 1)}>−</button>
      <strong className="w-6 text-center">{amount}</strong>
      <button aria-label="수량 증가" disabled={amount >= max} className="ui-btn-sub w-9 h-9" onClick={() => setQty(amount + 1)}>+</button>
      <button className="ui-btn-sub h-9 px-2" onClick={() => setQty(max)}>최대</button>
    </div>
    <button className="ui-btn-point w-full h-10 text-sm" onClick={() => {
      if (active && !same) return setConfirm(true);
      if (onEat(entry.key, amount, false)) setQty(1);
    }}>{amount * MEAL_MS / 60000}분 {same ? '연장하기' : '먹기'}</button>
  </div>;
}

export function BagContents({ section, profile, onEat, onWear, onLook }: BagActions & { section: Section; profile: CharacterProfile }) {
  const [filter, setFilter] = useState('전체');
  const [key, setKey] = useState('');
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
  const entries = all.filter(e => filter === '전체' || e.kind === filter);
  const item = entries.find(e => e.key === key) ?? entries[0];
  const c = item?.cosmetic;
  const layers = resolveAvatarLayers(profile.appearance);
  const wearing = c && layers.slots[c.slot] === c.id && !layers.hidden[c.slot];
  const look = c ? { ...applyCosmetic(profile.appearance, c.slot, c.id),
    hiddenCosmetics: { ...profile.appearance.hiddenCosmetics, [c.slot]: false } } : profile.appearance;
  const groups = section === '소비' ? ['물약', '요리', '편지지'] : [...new Set(all.map(e => e.kind))];
  return <div className="text-ui-text">
    <Filters values={['전체', ...groups]} current={filter} select={v => { setFilter(v); setKey(''); }} />
    {section === '소비' && active && <div className="flex justify-between gap-2 rounded-xl bg-[#222d47] text-[#ffdfa3] text-xs font-bold p-3 mb-3">
      <span>{active.name} 적용 중</span><span className="tabular-nums">{Math.floor(remaining / 60000)}분 {Math.floor(remaining / 1000) % 60}초 남음</span>
    </div>}
    {!item ? <div className="p-8 text-center text-sm text-ui-text-2 bg-ui-sunken rounded-xl">
      {filter === '요리' ? '상점에서 요리를 사거나 제작에서 직접 만들어 보세요.' : '보유한 아이템이 없습니다.'}
    </div> : <div className="grid gap-3 sm:grid-cols-[1fr_260px]">
      <div className="grid grid-cols-3 md:grid-cols-4 gap-2 content-start max-h-[30dvh] sm:max-h-[330px] overflow-y-auto ui-scroll pr-1">
        {entries.map(e => <button type="button" key={e.key} aria-pressed={item.key === e.key}
          className={'flex flex-col items-center justify-center gap-1 min-h-24 px-1 py-2 border rounded-xl cursor-pointer ' +
            (item.key === e.key ? 'border-ui-point bg-ui-point-soft' : 'border-ui-line bg-ui-raised hover:border-ui-line-strong')}
          onClick={() => setKey(e.key)}>
          {e.icon}<span className="text-[11px] font-bold break-keep">{e.name}</span>
          {e.count != null && <span className="text-xs text-ui-text-2 tabular-nums">× {e.count.toLocaleString()}</span>}
        </button>)}
      </div>
      <section className="p-4 rounded-xl border border-ui-line bg-ui-raised space-y-3 self-start">
        <div className="flex items-center gap-3">{item.icon}<div>
          <div className="text-xs font-bold text-ui-text-3">{item.kind} {item.count != null && ' · 보유 ' + item.count + '개'}{wearing && ' · 착용 중'}</div>
          <h3 className="font-extrabold">{item.name}</h3>
        </div></div>
        <p className="text-sm break-keep text-ui-text-2">{item.desc}</p>
        {item.kind === '물약' && <p className="text-xs text-ui-text-3">던전과 레이드에서 사용합니다.</p>}
        {item.kind === '요리' && <MealControls key={item.key} entry={item} active={active} remaining={remaining} onEat={onEat} />}
        {c && <>
          <AvatarPreviewCanvas appearance={look} scale={2} className="mx-auto max-h-28 w-auto" />
          <div className="flex gap-2">
            <button disabled={wearing && !SLOT_DEFS[c.slot].hideable} className="ui-btn-point h-10 flex-1 text-sm"
              onClick={() => onWear(wearing ? { ...look, hiddenCosmetics: { ...look.hiddenCosmetics, [c.slot]: true } } : look)}>
              {wearing ? SLOT_DEFS[c.slot].hideable ? '숨기기' : '착용 중' : '착용'}
            </button>
            <button className="ui-btn-sub h-10 flex-1 text-sm" onClick={() => onLook(c.slot, look)}>옷장에서 보기</button>
          </div>
        </>}
      </section>
    </div>}
  </div>;
}