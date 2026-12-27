import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Settings } from 'lucide-react';
import { RARITY_META, type EquipmentItem, type ItemRarity } from '@moratorium/shared';

/** 등급 낮은 순서. 일괄 분해는 고른 등급 "이하"를 모두 대상으로 한다. */
const ORDER: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic'];

/** 바깥을 누르거나 Esc를 누르면 닫히는 작은 팝업 상태. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); // 창 스택(window)이 맨 위 창을 닫지 않게 한다
      e.stopPropagation(); // 팝업만 닫고 가방 창은 닫지 않는다
      setOpen(false);
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key, true);
    };
  }, [open]);
  return { open, setOpen, ref };
}

const popup = 'absolute right-0 top-full mt-1 z-30 bg-ui-panel-solid border border-ui-line-strong rounded-lg shadow-lg';

const Dot: React.FC<{ rarity: ItemRarity }> = ({ rarity }) => (
  <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: RARITY_META[rarity].color }} />
);

/** 장비 탭 오른쪽 위: [등급 ▾] 이하 [일괄 분해] [⚙ 자동 분해 설정] */
export function DismantleBar({ items, autoOn, onToggleAuto, onBulk }: {
  items: readonly EquipmentItem[];
  autoOn: boolean;
  onToggleAuto: (enabled: boolean) => void;
  onBulk: (maxRarity: ItemRarity) => void;
}) {
  const [grade, setGrade] = useState<ItemRarity>('uncommon');
  const [confirm, setConfirm] = useState(false);
  const menu = usePopover();
  const cfg = usePopover();
  const count = items.filter((i) => ORDER.indexOf(i.rarity) <= ORDER.indexOf(grade)).length;

  // 한 번 더 눌러야 분해된다(희귀·영웅까지 고를 수 있어서). 3초 안에 안 누르면 취소.
  useEffect(() => {
    if (!confirm) return;
    const t = window.setTimeout(() => setConfirm(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirm]);
  useEffect(() => setConfirm(false), [grade]);

  return (
    <div className="ml-auto flex items-center gap-1.5">
      <div ref={menu.ref} className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={menu.open}
          title="분해할 등급 고르기"
          onClick={() => { menu.setOpen((o) => !o); cfg.setOpen(false); }}
          className="ui-btn-sub h-7 pl-2 pr-1.5 text-[11px] inline-flex items-center gap-1"
        >
          <Dot rarity={grade} />
          {RARITY_META[grade].label}
          <ChevronDown className="w-3 h-3" />
        </button>
        {menu.open && (
          <ul role="listbox" className={`${popup} min-w-[88px] p-1`}>
            {ORDER.map((r) => (
              <li key={r} role="option" aria-selected={r === grade}>
                <button
                  type="button"
                  onClick={() => { setGrade(r); menu.setOpen(false); }}
                  className={`w-full flex items-center gap-1.5 px-2 h-7 rounded-md text-[12px] font-semibold cursor-pointer ${
                    r === grade ? 'bg-ui-point-soft text-ui-point' : 'hover:bg-ui-sunken'
                  }`}
                >
                  <Dot rarity={r} />
                  {RARITY_META[r].label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <span className="text-[11px] font-semibold text-ui-text-2">이하</span>
      <button
        type="button"
        disabled={count === 0}
        title={count === 0 ? '분해할 장비가 없습니다' : `${RARITY_META[grade].label} 이하 ${count}개`}
        onClick={() => {
          if (!confirm) return setConfirm(true);
          setConfirm(false);
          onBulk(grade);
        }}
        className={`${confirm ? 'ui-btn-point ui-btn-square' : 'ui-btn-sub'} h-7 min-w-[68px] px-2.5 text-[11px]`}
      >
        {confirm ? `${count}개 분해?` : '일괄 분해'}
      </button>
      <div ref={cfg.ref} className="relative">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={cfg.open}
          aria-label="자동 분해 설정"
          title="자동 분해 설정"
          onClick={() => { cfg.setOpen((o) => !o); menu.setOpen(false); }}
          className="ui-btn-sub w-7 h-7 flex items-center justify-center"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
        {cfg.open && (
          <div role="dialog" aria-label="자동 분해 설정" className={`${popup} w-[220px] p-3`}>
            <div className="text-[12px] font-extrabold mb-2">자동 분해</div>
            <label className="flex items-start gap-2 text-[12px] font-semibold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoOn}
                onChange={(e) => onToggleAuto(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[var(--ui-point)]"
              />
              <span>
                고급 이하 자동 분해
                <span className="block text-[11px] font-normal text-ui-text-3 mt-0.5 leading-snug">
                  던전에서 얻은 고급 이하 장비를 바로 재화로 바꿉니다.
                </span>
              </span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
