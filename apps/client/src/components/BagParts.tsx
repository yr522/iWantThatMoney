import React from 'react';

/** 가방 네 탭(장비·소비·재료·아바타)이 같이 쓰는 틀. 칸 모양과 상세 띠가 한 곳에서 정해진다. */
export const bagCard = 'bg-ui-raised border border-ui-line rounded-xl';

interface CellProps {
  selected?: boolean;
  disabled?: boolean;
  empty?: boolean;
  /** 마우스를 올렸을 때(그리고 스크린리더에) 보이는 설명 */
  title?: string;
  onClick?: () => void;
  /** 아래쪽 가는 색 줄(등급 색) */
  bar?: string;
  topLeft?: React.ReactNode;
  topRight?: React.ReactNode;
  bottomRight?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

/** 아이콘만 있는 정사각 칸. 이름은 hover/클릭 뒤 상세 띠에서 본다. */
export function ItemCell({
  selected, disabled, empty, title, onClick, bar, topLeft, topRight, bottomRight, className = '', children,
}: CellProps) {
  const tone = empty
    ? 'bg-ui-sunken border-dashed border-ui-line cursor-default'
    : selected
      ? 'bg-ui-point-soft border-ui-point ring-1 ring-ui-point cursor-pointer'
      : 'bg-ui-raised border-ui-line hover:border-ui-line-strong cursor-pointer';
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={selected}
      disabled={disabled || empty}
      onClick={onClick}
      className={`relative aspect-square rounded-[9px] border overflow-hidden flex items-center justify-center transition ${tone} ${className}`}
    >
      {bar && <span className="absolute inset-x-1.5 bottom-1 h-[2px] rounded-full opacity-80" style={{ backgroundColor: bar }} />}
      {children}
      {topLeft && <span className="absolute top-0 left-1 text-[11px] font-extrabold leading-tight">{topLeft}</span>}
      {topRight && <span className="absolute top-0.5 right-1 text-[10px] font-bold text-ui-text-2 tabular-nums">{topRight}</span>}
      {bottomRight && <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-ui-text-2 tabular-nums">{bottomRight}</span>}
    </button>
  );
}

/** 맨 아래 상세 띠: 왼쪽 정보, 가운데 설명, 오른쪽 조작. */
export function DetailStrip({
  icon, head, title, sub, body, actions, empty, stacked,
}: {
  icon?: React.ReactNode;
  head?: React.ReactNode;
  title?: React.ReactNode;
  sub?: React.ReactNode;
  body?: React.ReactNode;
  actions?: React.ReactNode;
  empty?: string;
  /** 좁은 칸에 쓸 때: 항상 세로로 쌓는다 */
  stacked?: boolean;
}) {
  return (
    <section aria-label="선택한 아이템" className={`${bagCard} min-h-[96px] p-3.5`}>
      {title ? (
        <div className={stacked ? 'flex flex-col gap-3' : 'flex flex-col md:flex-row gap-3 md:gap-5'}>
          <div className={`flex items-start gap-3 shrink-0 min-w-0 ${stacked ? '' : 'md:w-[240px]'}`}>
            <div className="w-12 h-12 rounded-[10px] bg-ui-sunken border border-ui-line flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              {head && <div className="flex items-center gap-1.5 text-[11px] font-bold text-ui-text-2">{head}</div>}
              <h3 className="text-[15px] font-extrabold leading-snug truncate">{title}</h3>
              {sub && <div className="text-[11px] font-semibold mt-0.5 flex flex-wrap items-center gap-1.5">{sub}</div>}
            </div>
          </div>
          <div className="flex-1 min-w-0 text-[12px] space-y-1.5">{body}</div>
          {actions && <div className={`flex gap-2 shrink-0 ${stacked ? 'items-center' : 'md:flex-col md:w-[150px] md:justify-center'}`}>{actions}</div>}
        </div>
      ) : (
        <div className="min-h-[68px] flex items-center justify-center text-[13px] text-ui-text-3 text-center">
          {empty ?? '선택한 아이템이 없습니다.'}
        </div>
      )}
    </section>
  );
}

/** 보관 격자: 가방 네 탭이 같은 상자·같은 열 수를 쓴다 (8열, 칸 56개). */
/** 선택한 게 있으면 격자는 148px 상자(아래에 상세 정보), 없으면 상세 칸이 사라진 자리까지 격자가 차지한다. */
export const gridBox = (hasSelection: boolean) =>
  hasSelection
    ? 'max-h-[148px] shrink-0 overflow-y-auto pr-1 ui-scroll [scrollbar-gutter:stable]'
    : 'flex-1 min-h-0 overflow-y-auto pr-1 ui-scroll [scrollbar-gutter:stable]';
export const gridCols = 'grid grid-cols-8 gap-1 content-start';

/** 비어 있는 보관 칸 */
export function EmptyCell() {
  return <div className="aspect-square rounded-[7px] bg-ui-sunken border border-ui-line/60" />;
}
