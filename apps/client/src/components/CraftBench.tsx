import React from 'react';

/** One selectable entry of the left-hand recipe list */
export interface CraftBenchEntry {
  key: string;
  name: string;
  subtitle: string;
  icon: React.ReactNode;
}

/** One cost line of the selected recipe */
export interface CraftBenchCost {
  label: string;
  have: number;
  need: number;
  unit?: string;
  /** Picture of the material, before its label. */
  icon?: React.ReactNode;
}

interface Props {
  entries: CraftBenchEntry[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  name: string;
  description: string;
  costTitle: string;
  costs: CraftBenchCost[];
}

/** Recipe list + result card + cost card, shared by every crafting tab */
export const CraftBench: React.FC<Props> = ({ entries, selectedIndex, onSelect, name, description, costTitle, costs }) => (
  <div className="flex flex-col sm:flex-row gap-4 items-start">
    <div className="w-full sm:w-[206px] shrink-0 space-y-2 max-h-[340px] overflow-y-auto no-scrollbar">
      {entries.map((entry, idx) => {
        const active = idx === selectedIndex;
        return (
          <button
            key={entry.key}
            type="button"
            onClick={() => onSelect(idx)}
            aria-pressed={active}
            className={`w-full text-left bg-white rounded-xl flex items-center gap-2.5 cursor-pointer ${
              active ? 'border-2 border-[#B3262E] px-3 py-2.5' : 'border border-[#E3DCCD] px-[13px] py-[11px]'
            }`}
          >
            <div className="w-9 h-9 rounded-lg bg-[#EFE9DD] border border-[#E3DCCD] flex items-center justify-center text-[#4A453D] shrink-0">
              {entry.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-bold truncate">{entry.name}</div>
              <div className="text-[11px] text-[#6E685E] truncate">{entry.subtitle}</div>
            </div>
          </button>
        );
      })}
    </div>

    <div className="flex-1 min-w-0 w-full space-y-3">
      <div className="bg-[#1E1E1E] text-white rounded-xl p-4">
        <div className="text-[12px] font-bold text-[#EADFC6]">완성품</div>
        <h3 className="text-[17px] font-extrabold mt-1 mb-2">{name}</h3>
        <p className="text-[13px] text-[#DDE1EE] mb-3">{description}</p>
        <div className="flex justify-between py-1.5 border-t border-[#3A3A3A] text-[13px]">
          <span className="text-[#DDE1EE]">제작 시간</span>
          <b className="text-[#EADFC6]">즉시</b>
        </div>
      </div>
      <div className="bg-white border border-[#E3DCCD] rounded-xl px-4 py-3 text-[13px] tabular-nums">
        <div className="text-[12px] font-bold text-[#4A453D] mb-1.5">{costTitle}</div>
        {costs.map((c) => (
          <div key={c.label} className="flex items-center justify-between py-1.5 border-t border-[#E3DCCD]">
            <span className="text-[#4A453D] font-semibold flex items-center gap-1.5">{c.icon}{c.label}</span>
            <span className={c.have >= c.need ? 'font-extrabold' : 'font-extrabold text-[#B5483F]'}>
              {c.have.toLocaleString()} / {c.need.toLocaleString()}
              {c.unit ? ` ${c.unit}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
