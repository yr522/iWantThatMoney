import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, FlaskConical, Leaf, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import type { AccessoryId, CharacterProfile, CraftedPotionId, OutfitId, PotionId, ShopItemDef, WeaponId, ShopPotionId } from '@moratorium/shared';
import {
  COOKING_RECIPES,
  FOOD_STACK, PAPERS,
  POTION_DEFS,
  POTION_MAX_STACK,
  POTION_RECIPES,
  SHOP_ITEMS,
  getPotionCount,
  getPotionCraftBlock,
  shopPotionsOfKind,
} from '@moratorium/shared';
import { CraftBench } from './CraftBench';
import { SHOP_POTION_ICONS } from '../config/iconRegistry';
import { DraggableModalShell } from './DraggableModalShell';
import { FoodIcon } from './BagContents';
import { ItemIcon } from './ItemIcon';
import { ShopItemCard } from './ShopItemCard';
import { ShopParchment, type ShelfData } from './ShopParchment';

/** Bundle sizes offered by the potion buy picker */
const POTION_SHOP_BUNDLES = [5, 10] as const;
/** Quantities offered by the potion crafting footer */
const POTION_CRAFT_QUANTITIES = [1, 5] as const;
/** Always 4 rows tall on two-column widths, so switching tabs or pages never resizes the shop */
const SHOP_GRID = 'grid grid-cols-1 sm:grid-cols-2 gap-2 content-start auto-rows-[minmax(108px,auto)] sm:min-h-[456px]';

/** 2-column grid fills row by row: interleave so HP stays in the left column and MP in the right */
const POTION_SHOP_ORDER: PotionId[] = (() => {
  const hp = shopPotionsOfKind('hp').map((d) => d.id);
  const mp = shopPotionsOfKind('mp').map((d) => d.id);
  return hp.flatMap((id, i) => (mp[i] ? [id, mp[i]] : [id]));
})();

interface Props {
  initialTab?: 'shop' | 'craft';
  profile: CharacterProfile;
  onClose: () => void;
  onBuyItem: (item: ShopItemDef) => void;
  onBuyPotion: (id: PotionId, qty: number) => void;
  onCraftPotion: (id: CraftedPotionId, qty: number) => { ok: boolean; msg: string } | Promise<{ ok: boolean; msg: string }>;
  onGather: () => { msg: string } | Promise<{ msg: string }>;
  onBuyPaper: (id: string) => void;
  onBuyFood: (id: string, qty: number) => boolean | Promise<boolean>;
  onCookFood: (recipeId: string) => { ok: boolean; msg: string } | Promise<{ ok: boolean; msg: string }>;
}

const PAGE_SIZE = 8;

const SHOP_TABS = [
  { id: 'consumable', label: '물약' },
  { id: 'food', label: '요리' },
  { id: 'paper', label: '편지지' },
  { id: 'weapon', label: '장비' },
  { id: 'costume', label: '코스튬' },
];

export const ShopCraftModal: React.FC<Props> = ({ initialTab = 'shop', profile, onClose, onBuyItem, onBuyPotion, onCraftPotion, onGather, onCookFood, onBuyFood, onBuyPaper }) => {
  const [mode] = useState<'shop' | 'craft'>(initialTab);
  const [shopCat, setShopCat] = useState<'consumable' | 'food' | 'paper' | 'weapon' | 'costume'>('consumable');
  const [page, setPage] = useState(1);
  const [openPotionId, setOpenPotionId] = useState<PotionId | null>(null);
  const [selectedCraftIdx, setSelectedCraftIdx] = useState(0);
  const [craftTab, setCraftTab] = useState<'gear' | 'potion' | 'life'>('gear');
  const [selectedPotionIdx, setSelectedPotionIdx] = useState(0);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  const isOwned = (item: ShopItemDef) => {
    if (item.category === 'outfit') return profile.unlockedOutfits.includes(item.targetId as OutfitId);
    if (item.category === 'weapon') return profile.unlockedWeapons.includes(item.targetId as WeaponId);
    if (item.category === 'accessory') return profile.unlockedAccessories.includes(item.targetId as AccessoryId);
    return false;
  };

  const shopFiltered = useMemo(() => {
    if (shopCat === 'consumable' || shopCat === 'food' || shopCat === 'paper') return [];
    if (shopCat === 'weapon') return SHOP_ITEMS.filter((i) => i.category === 'weapon');
    return SHOP_ITEMS.filter((i) => i.category === 'outfit' || i.category === 'accessory');
  }, [shopCat]);

  const craftItems = useMemo(
    () => SHOP_ITEMS.filter((i) => i.category !== 'consumable'),
    []
  );

  const maxPage = Math.max(1, Math.ceil(shopFiltered.length / PAGE_SIZE));
  const curPage = Math.min(page, maxPage);
  const pageItems = shopFiltered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE);

  const selectedCraft = craftItems[selectedCraftIdx] ?? craftItems[0] ?? null;

  const formatPrice = (item: ShopItemDef) => {
    if (item.goldCost > 0 && item.shardCost > 0) return `${item.goldCost.toLocaleString()}G`;
    if (item.shardCost > 0) return `별 ${item.shardCost}`;
    return `${item.goldCost.toLocaleString()} G`;
  };

  if (mode === 'craft') {
    const owned = selectedCraft ? isOwned(selectedCraft) : false;
    const canAfford = selectedCraft
      ? profile.gold >= selectedCraft.goldCost && profile.starShards >= selectedCraft.shardCost
      : false;

    const potionRecipe = POTION_RECIPES[selectedPotionIdx] ?? POTION_RECIPES[0];
    const potionDef = POTION_DEFS[potionRecipe.potionId];
    const potionBlock = getPotionCraftBlock(profile, potionRecipe, 1);
    const potionOwned = getPotionCount(profile.potionStock, potionRecipe.potionId);
    const potionCosts = [
      { label: '허브', have: profile.herbs ?? 0, need: potionRecipe.herbCost, icon: <ItemIcon id="herbs" size={20} /> },
      { label: '밀', have: profile.wheat ?? 0, need: potionRecipe.wheatCost, icon: <ItemIcon id="wheat" size={20} /> },
      { label: '별열매', have: profile.starBerries ?? 0, need: potionRecipe.berryCost, icon: <ItemIcon id="berries" size={20} /> },
    ].filter((c) => c.need > 0);
    const potionStatus =
      potionBlock === 'level'
        ? `Lv.${potionDef.minLevel} 이상 제작할 수 있습니다.`
        : potionBlock === 'full'
          ? '더 이상 보유할 수 없습니다.'
          : potionBlock === 'materials'
            ? '재료가 부족합니다. 채집 · 요리 탭에서 채집할 수 있습니다.'
            : '제작 가능합니다.';

    return (
      <DraggableModalShell
        eyebrow="Craft"
        title="제작"
        onClose={onClose}
        currencies={{ gold: profile.gold, starShards: profile.starShards }}
        footer={
          craftTab === 'gear' && selectedCraft ? (
            <>
              <span className="mr-auto text-[12px] text-[#4A453D]">
                {owned ? '이미 보유 중인 아이템입니다.' : canAfford ? '제작 가능합니다.' : '재화가 부족합니다.'}
              </span>
              <button
                type="button"
                disabled={owned || !canAfford}
                onClick={() => onBuyItem(selectedCraft)}
                className="px-4 py-2 rounded-[10px] bg-[#B3262E] text-[#FBF5EE] disabled:bg-[#ECE6DA] disabled:text-[#6E685E] text-[13px] font-bold text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer disabled:cursor-not-allowed"
              >
                {owned ? '보유 중' : '제작하기'}
              </button>
            </>
          ) : craftTab === 'potion' ? (
            <>
              <span className="mr-auto text-[12px] text-[#4A453D]">{potionStatus}</span>
              {POTION_CRAFT_QUANTITIES.map((qty) => (
                <button
                  key={qty}
                  type="button"
                  disabled={getPotionCraftBlock(profile, potionRecipe, qty) !== null}
                  onClick={async () => {
                    const res = await onCraftPotion(potionRecipe.potionId, qty);
                    setToast({ text: res.msg, ok: res.ok });
                  }}
                  className="px-4 py-2 rounded-[10px] bg-[#B3262E] text-[#FBF5EE] disabled:bg-[#ECE6DA] disabled:text-[#6E685E] text-[13px] font-bold text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer disabled:cursor-not-allowed"
                >
                  {qty}개 제작
                </button>
              ))}
            </>
          ) : undefined
        }
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="inline-flex bg-[#ECE6DA] rounded-[10px] p-[3px] gap-0.5">
            {(
              [
                { id: 'gear', label: '장비 제작' },
                { id: 'potion', label: '물약 제조' },
                { id: 'life', label: '채집 · 요리' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setCraftTab(t.id);
                  setToast(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] cursor-pointer ${
                  craftTab === t.id
                    ? 'bg-white text-[#1E1E1E] font-extrabold border border-[#E3DCCD]'
                    : 'text-[#4A453D] font-semibold'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {toast && (
            <span className={`text-[12px] font-bold flex items-center gap-1 ${toast.ok ? 'text-[#2F7D5B]' : 'text-[#B5483F]'}`}>
              <Check className="w-3.5 h-3.5" /> {toast.text}
            </span>
          )}
        </div>

        {craftTab === 'life' && (
          <div className="space-y-3">
            <div className="bg-[#1E1E1E] text-white rounded-xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[12px] font-bold text-[#EADFC6] flex items-center gap-1.5">
                  <Leaf className="w-4 h-4" /> 보유 채집 재료
                </div>
                <div className="text-[13px] font-bold mt-1 tabular-nums">
                  허브 {profile.herbs ?? 0} · 밀 {profile.wheat ?? 0} · 별열매 {profile.starBerries ?? 0}
                </div>
                {profile.activeBuff && profile.activeBuff.expiresAt > Date.now() && (
                  <div className="text-[11px] text-[#EADFC6] mt-1">적용 중인 버프: {profile.activeBuff.name}</div>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await onGather();
                  setToast({ text: res.msg, ok: true });
                }}
                className="px-4 py-2 rounded-[10px] bg-[#B3262E] text-[#FBF5EE] text-[13px] font-bold hover:bg-[#9A2129] cursor-pointer shrink-0"
              >
                채집하기
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {COOKING_RECIPES.map((rec) => (
                <div key={rec.id} className="bg-white border border-[#E3DCCD] rounded-xl p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold flex items-center gap-1.5 truncate">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-[#B3262E] shrink-0" />
                      {rec.name}
                    </div>
                    <div className="text-[11px] text-[#4A453D] mt-0.5 truncate">
                      허브 {rec.herbCost} · 밀 {rec.wheatCost} · 별열매 {rec.berryCost} · 보유 {profile.foodStock?.[rec.id] ?? 0}개
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onCookFood(rec.id);
                      setToast({ text: res.msg, ok: res.ok });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#B3262E] text-[#FBF5EE] text-[12px] font-bold hover:bg-[#9A2129] cursor-pointer shrink-0"
                  >
                    요리
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {craftTab === 'gear' && selectedCraft && (
          <CraftBench
            entries={craftItems.map((item) => ({
              key: item.id,
              name: item.name,
              subtitle: isOwned(item) ? '보유 중' : formatPrice(item),
              icon: <ShoppingBag className="w-4 h-4" />,
            }))}
            selectedIndex={selectedCraftIdx}
            onSelect={setSelectedCraftIdx}
            name={selectedCraft.name}
            description={selectedCraft.description}
            costTitle="필요 재화"
            costs={[
              { label: '골드', have: profile.gold, need: selectedCraft.goldCost, unit: 'G' },
              { label: '별조각', have: profile.starShards, need: selectedCraft.shardCost, icon: <ItemIcon id="shards" size={20} /> },
            ].filter((c) => c.need > 0)}
          />
        )}

        {craftTab === 'potion' && (
          <CraftBench
            entries={POTION_RECIPES.map((r) => {
              const def = POTION_DEFS[r.potionId];
              return {
                key: def.id,
                name: def.name,
                subtitle:
                  profile.level < def.minLevel
                    ? `Lv.${def.minLevel} 이상`
                    : `보유 ${getPotionCount(profile.potionStock, def.id)}`,
                icon: <FlaskConical className={`w-4 h-4 ${def.kind === 'hp' ? 'text-[#2F7D5B]' : 'text-[#2F5FA8]'}`} />,
              };
            })}
            selectedIndex={selectedPotionIdx}
            onSelect={(idx) => {
              setSelectedPotionIdx(idx);
              setToast(null);
            }}
            name={potionDef.name}
            description={`${potionDef.description} (보유 ${potionOwned}개)`}
            costTitle="필요 재료 (1개당)"
            costs={potionCosts}
          />
        )}
      </DraggableModalShell>
    );
  }

  // Shelf mirrors the goods of the current tab/page, in the same order as the cards.
  const shelf: ShelfData = (() => {
    const key = `${shopCat}:${curPage}`;
    if (shopCat === 'consumable') {
      return {
        key,
        entries: POTION_SHOP_ORDER.map((id) => ({
          key: id,
          name: POTION_DEFS[id].name,
          art: <img src={SHOP_POTION_ICONS[id as ShopPotionId]} alt="" />,
        })),
      };
    }
    if (shopCat === 'food') {
      return { key, entries: COOKING_RECIPES.map((r) => ({ key: r.id, name: r.name, art: <FoodIcon id={r.id} /> })) };
    }
    if (shopCat === 'paper') {
      return {
        key,
        entries: PAPERS.filter((x) => x.price).map((x) => ({
          key: x.id,
          name: x.name,
          art: <ItemIcon id={x.id} />,
        })),
      };
    }
    return { key, entries: pageItems.map((i) => ({ key: i.id, name: i.name, art: <ShoppingBag /> })) };
  })();

  return (
    <ShopParchment
      currencies={{ gold: profile.gold, starShards: profile.starShards }}
      tabs={SHOP_TABS}
      activeTab={shopCat}
      onTab={(id) => {
        setShopCat(id as typeof shopCat);
        setPage(1);
      }}
      shelf={shelf}
      onClose={onClose}
      pager={
        maxPage > 1 ? <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#4A453D] tabular-nums">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={curPage <= 1}
            aria-label="이전 페이지"
            className="w-7 h-7 rounded-lg border border-[#C9BFAC] bg-white hover:bg-[#ECE6DA] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span>{curPage}페이지</span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
            disabled={curPage >= maxPage}
            aria-label="다음 페이지"
            className="w-7 h-7 rounded-lg border border-[#C9BFAC] bg-white hover:bg-[#ECE6DA] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-default"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div> : null
      }
    >
      {shopCat === 'paper' && <div className="space-y-3 text-[#29243b]">
        <p className="text-xs">마을 왼쪽 우체통에서 사용합니다. 기본 편지지는 무료입니다.</p>
        <div data-shop-list="" className="space-y-3">{PAPERS.filter(x=>x.price).map(x=><div key={x.id} style={{background:x.color}} className="flex gap-2 items-center p-4 rounded border border-black/10">
          <div className="flex-1 text-sm font-bold"><span className="shop-item-name inline-flex items-center gap-1.5"><ItemIcon id={x.id} size={22} />{x.name}</span><div className="text-xs mt-1">보유 {profile.papers?.[x.id] ?? 0}장</div></div>
          <button className="bg-[#2A2622] disabled:opacity-40 text-white rounded p-2 text-xs" disabled={profile.gold<x.price || (profile.papers?.[x.id] ?? 0)>=999} onClick={()=>onBuyPaper(x.id)}>1장 구매 · {x.price}G</button>
        </div>)}</div>
      </div>}
      {shopCat === 'food' && (
        <>
          <p className="mb-3 text-xs text-[#4A453D]">구매한 요리는 가방의 소비 탭에서 먹을 수 있어요. 한 번에 한 가지 효과만 적용됩니다.</p>
          <div className="space-y-2" data-shop-list="">
            {COOKING_RECIPES.map(rec => {
              const owned = profile.foodStock?.[rec.id] ?? 0;
              return (
                <article key={rec.id} className="rounded border border-[#E3DCCD] bg-white p-3">
                  <div className="flex gap-3 items-center mb-2">
                    <div className="p-2 rounded shop-item-thumbnail"><FoodIcon id={rec.id} /></div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-[13px] font-bold text-[#1E1E1E]">
                        <span className="shop-item-name">{rec.name}</span><span className="text-xs text-[#716657]">보유 {owned}</span>
                      </div>
                      <div className="text-[11px] text-[#4A453D] break-keep">{rec.description}</div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {[1, 5, 10].map(qty => (
                      <button type="button" key={qty} disabled={owned + qty > FOOD_STACK || profile.gold < rec.price * qty}
                        aria-label={rec.name + ' ' + qty + '개 구매'}
                        className="flex-1 py-1.5 text-[12px] leading-4 font-bold bg-[#B3262E] text-[#FBF5EE] disabled:bg-[#ECE6DA] disabled:text-[#6E685E] rounded cursor-pointer disabled:cursor-default"
                        onClick={() => onBuyFood(rec.id, qty)}>
                        {qty}개<br />{rec.price * qty}G
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
      {shopCat === 'consumable' && (
        <div className={SHOP_GRID} data-testid="potion-shop" data-shop-list="">
          {POTION_SHOP_ORDER.map((id) => {
            const def = POTION_DEFS[id];
            const locked = profile.level < def.minLevel;
            const owned = getPotionCount(profile.potionStock, id);
            const pickerOpen = !locked && openPotionId === id;
            const canBuyOne = !locked && profile.gold >= def.price && owned + 1 <= POTION_MAX_STACK;
            return (
              <ShopItemCard
                key={id}
                name={def.name}
                description={def.description}
                level={{ min: def.minLevel, met: !locked }}
                ownedCount={owned}
                thumbnail={
                  <img src={SHOP_POTION_ICONS[id as ShopPotionId]} alt="" className="size-full object-contain" style={{ imageRendering: 'pixelated' }} />
                }
                action={
                // ×1 buy button. Hover (or click/tap) pops the ×5 / ×10 buttons up directly above it.
                <div
                  className="group relative w-full h-[30px]"
                  onMouseLeave={() => setOpenPotionId((cur) => (cur === id ? null : cur))}
                >
                  {!locked && (
                    // pb-1 keeps a hover bridge between the popover and the button so it doesn't flicker closed
                    <div
                      className={`absolute bottom-full left-0 right-0 pb-1 z-20 transition-opacity duration-100 ${
                        pickerOpen
                          ? 'opacity-100 pointer-events-auto'
                          : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
                      }`}
                    >
                      <div className="flex gap-1 h-[30px]">
                        {POTION_SHOP_BUNDLES.map((qty) => {
                          const cost = def.price * qty;
                          const canBuy = profile.gold >= cost && owned + qty <= POTION_MAX_STACK;
                          return (
                            <button
                              key={qty}
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onBuyPotion(id, qty)}
                              title={`×${qty} · ${cost.toLocaleString()}G`}
                              aria-label={`${def.name} ${qty}개 구매 (${cost.toLocaleString()}G)`}
                              className={`flex-1 min-w-0 rounded text-[12px] font-bold tabular-nums shadow-[0_2px_6px_rgba(26,34,56,0.18)] ${
                                canBuy
                                  ? 'bg-[#B3262E] text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer'
                                  : 'bg-[#ECE6DA] text-[#6E685E] cursor-not-allowed'
                              }`}
                            >
                              ×{qty}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={!canBuyOne}
                    onClick={() => {
                      onBuyPotion(id, 1);
                      setOpenPotionId(id);
                    }}
                    aria-label={`${def.name} 1개 구매 (${def.price}G)`}
                    className={`w-full h-full px-2.5 rounded text-[12px] font-bold tabular-nums ${
                      canBuyOne
                        ? 'bg-[#B3262E] text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer'
                        : 'bg-[#ECE6DA] text-[#6E685E] cursor-not-allowed'
                    }`}
                  >
                    {def.price.toLocaleString()}G
                  </button>
                </div>
                }
              />
            );
          })}
        </div>
      )}

      {/* Compact 2-column x 4-row grid with price directly on buy button */}
      <div
        className={shopCat === 'consumable' || shopCat === 'food' || shopCat === 'paper' ? 'hidden' : SHOP_GRID}
        {...(shopCat === 'weapon' || shopCat === 'costume' ? { 'data-shop-list': '' } : {})}
      >
        {pageItems.map((item) => {
          const owned = isOwned(item);
          const canAfford = profile.gold >= item.goldCost && profile.starShards >= item.shardCost;
          return (
            <ShopItemCard
              key={item.id}
              name={item.name}
              description={item.description}
              thumbnail={<ShoppingBag className="w-7 h-7 text-[#4A453D]" />}
              action={
              <button
                type="button"
                disabled={owned || !canAfford}
                onClick={() => onBuyItem(item)}
                className={`w-full h-[30px] px-2.5 rounded text-[12px] font-bold tabular-nums cursor-pointer ${
                  owned
                    ? 'bg-[#E3F1E9] text-[#2F7D5B] cursor-default'
                    : canAfford
                      ? 'bg-[#B3262E] text-[#FBF5EE] hover:bg-[#9A2129]'
                      : 'bg-[#ECE6DA] text-[#6E685E] cursor-not-allowed'
                }`}
              >
                {owned ? '보유 중' : formatPrice(item)}
              </button>
              }
            />
          );
        })}
      </div>
    </ShopParchment>
  );
};
