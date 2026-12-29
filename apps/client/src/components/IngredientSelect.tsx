import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { INGREDIENT_GROUPS, LIFE_MATERIALS, RARITY_META, type IngredientGroup, type LifeMaterialId } from '@moratorium/shared';
import { ItemIcon } from './ItemIcon';
import { usePopover } from './usePopover';

/** A row of the recipe whose material the cook chooses: "any fish", "any wood". */
export function IngredientSelect({ group, value, need, have, source, onPick }: {
  group: IngredientGroup;
  value: LifeMaterialId;
  need: number;
  have: (id: LifeMaterialId) => number;
  source: string;
  onPick: (id: LifeMaterialId) => void;
}) {
  const { open, setOpen, ref } = usePopover();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { name, ids } = INGREDIENT_GROUPS[group];
  const count = have(value);

  useEffect(() => {
    if (!open) return;
    const chosen = list.current?.querySelector<HTMLElement>('[aria-selected=true]:not(:disabled)') ?? list.current?.querySelector<HTMLElement>('button:not(:disabled)');
    chosen?.focus({ preventScroll: true });
    list.current?.scrollIntoView({ block: 'nearest' });
    // The options are gone by now; hand the keyboard back unless it already went elsewhere.
    return () => { if (document.activeElement === document.body) button.current?.focus({ preventScroll: true }); };
  }, [open]);

  function pick(id: LifeMaterialId) {
    onPick(id);
    setOpen(false);
  }
  function keys(e: KeyboardEvent) {
    if (e.key === 'Tab') return setOpen(false);
    const options = [...list.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')];
    const at = options.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to === undefined || !options.length) return;
    e.preventDefault();
    options[(to + options.length) % options.length].focus();
  }

  return <div className="rt-item rt-choice" ref={ref}>
    <button type="button" className="rt-pick" ref={button} aria-haspopup="listbox" aria-expanded={open}
      aria-label={`${name} 고르기, 지금 ${LIFE_MATERIALS[value].name}`} onClick={() => setOpen(!open)}>
      <ItemIcon id={value} size={22} /><span>{LIFE_MATERIALS[value].name}<small>{source}</small></span><ChevronDown size={16} />
    </button>
    <b data-short={count < need}>{count >= need && <Check size={14} />}{count} / {need}</b>
    {open && <div className="rt-options" role="listbox" aria-label={name} ref={list} onKeyDown={keys}>
      {ids.map((id) => {
        const n = have(id), { rarity } = LIFE_MATERIALS[id];
        return <button type="button" role="option" key={id} aria-selected={id === value} disabled={n < need} onClick={() => pick(id)}>
          <ItemIcon id={id} size={22} /><span>{LIFE_MATERIALS[id].name}</span>
          <small style={{ color: `color-mix(in srgb, ${RARITY_META[rarity].color} 45%, #3e271d)` }}>{RARITY_META[rarity].label}</small><i>{n}개</i>
        </button>;
      })}
    </div>}
  </div>;
}
