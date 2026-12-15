import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export interface ShelfEntry {
  key: string;
  name: string;
  art: React.ReactNode;
}

export interface ShelfData {
  /** Changes when the shelf contents change (tab or page): triggers the slide */
  key: string;
  entries: ShelfEntry[];
}

interface Props {
  currencies: { gold: number; starShards: number };
  tabs: { id: string; label: string }[];
  activeTab: string;
  onTab: (id: string) => void;
  shelf: ShelfData;
  /** Old pager markup, rendered in the scroll footer */
  pager?: React.ReactNode;
  onClose: () => void;
  /** The old goods list. Its container carries data-shop-list; its children are the cards. */
  children: React.ReactNode;
}

/** Longest close transition (door .46s + cabinet .28s) */
const CLOSE_MS = 760;
/** Door unlatch (.32s + .84s) and scroll unfold (.64s + .48s) both end by here */
const SETTLE_MS = 1200;
const SLIDE_MS = 200;
const BASE = import.meta.env.BASE_URL;

const useReducedMotion = () => {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
};

const Goods: React.FC<{
  shelf: ShelfData;
  lit: number;
  className?: string;
  interactive?: boolean;
  onHover?: (i: number) => void;
  onPick?: (i: number) => void;
}> = ({ shelf, lit, className = '', interactive, onHover, onPick }) => (
  <div
    className={`shop-goods ${className}`}
    data-cols={shelf.entries.length > 6 ? 3 : 2}
    aria-hidden={interactive ? undefined : true}
    {...(interactive ? {} : { inert: true })}
  >
    {shelf.entries.map((e, i) => (
      <button
        key={e.key}
        type="button"
        tabIndex={-1}
        aria-label={e.name}
        className={`shop-good ${lit === i ? 'is-lit' : ''}`}
        onPointerEnter={() => onHover?.(i)}
        onPointerLeave={() => onHover?.(-1)}
        onClick={() => onPick?.(i)}
      >
        <span className="shop-good-art">{e.art}</span>
      </button>
    ))}
  </div>
);

/**
 * Shop frame: 3-tier shelf with a sliding door, and an independent parchment scroll that
 * unrolls from the centre. Owns only presentation; the goods cards are passed in untouched.
 */
export const ShopParchment: React.FC<Props> = ({ currencies, tabs, activeTab, onTab, shelf, pager, onClose, children }) => {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>(reduced ? 'open' : 'closed');
  const [unlatching, setUnlatching] = useState(true);
  const [settled, setSettled] = useState(reduced);
  const [hover, setHover] = useState(-1);
  const [selected, setSelected] = useState(-1);
  const [leaving, setLeaving] = useState<{ id: number; shelf: ShelfData } | null>(null);
  const [slideKey, setSlideKey] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastShelf = useRef(shelf);
  const slideId = useRef(0);
  const closeTimer = useRef<number | undefined>(undefined);
  const closing = phase === 'closing';

  // Open on the next frames so the closed state is painted first and the transitions run.
  useEffect(() => {
    if (reduced) return;
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setPhase('open'));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [reduced]);

  useEffect(() => {
    if (phase !== 'open') return;
    const t = window.setTimeout(() => {
      setSettled(true);
      setUnlatching(false);
    }, reduced ? 0 : SETTLE_MS);
    return () => clearTimeout(t);
  }, [phase, reduced]);

  const requestClose = useCallback(() => {
    if (closeTimer.current) return;
    setSettled(false);
    setPhase('closing');
    closeTimer.current = window.setTimeout(onClose, reduced ? 0 : CLOSE_MS);
  }, [onClose, reduced]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  // Tab/page change: old goods leave left while the new ones enter from the right.
  useLayoutEffect(() => {
    if (lastShelf.current.key === shelf.key) return;
    if (!reduced) {
      setLeaving({ id: ++slideId.current, shelf: lastShelf.current });
      setSlideKey(shelf.key);
    }
    lastShelf.current = shelf;
    setHover(-1);
    setSelected(-1);
  }, [shelf, reduced]);
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => setLeaving(null), SLIDE_MS + 40);
    return () => clearTimeout(t);
  }, [leaving]);

  // The scroll is not reachable while the doors move
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.inert = phase !== 'open';
  }, [phase]);

  const lit = hover >= 0 ? hover : selected;

  const cardList = () => bodyRef.current?.querySelector<HTMLElement>('[data-shop-list]') ?? null;
  const indexOfTarget = (target: EventTarget | null) => {
    const list = cardList();
    if (!list || !(target instanceof Node)) return -1;
    return Array.from(list.children).findIndex((c) => c.contains(target));
  };

  // Mark the matching card; runs every render because the cards are rendered by the parent.
  useEffect(() => {
    const list = cardList();
    if (!list) return;
    Array.from(list.children).forEach((c, i) => {
      if (i === lit) c.setAttribute('data-lit', '');
      else c.removeAttribute('data-lit');
    });
  });

  const pickGood = (i: number) => {
    setSelected(i);
    cardList()?.children[i]?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  };

  const cls = ['shop-stage', phase === 'open' ? 'is-open' : '', phase === 'open' && unlatching ? 'is-unlatching' : '', settled ? 'is-settled' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cls}
      style={
        {
          '--shop-img-shelf': `url(${BASE}assets/ui/shop/shelf.png)`,
          '--shop-img-door': `url(${BASE}assets/ui/shop/door.png)`,
          '--shop-img-paper': `url(${BASE}assets/ui/shop/paper.png)`,
          '--shop-img-roll': `url(${BASE}assets/ui/shop/roll.png)`,
        } as React.CSSProperties
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <section className="shop-cabinet" aria-hidden={closing ? true : undefined}>
        <div className="shop-window">
          <Goods
            key={shelf.key}
            shelf={shelf}
            lit={lit}
            interactive={phase === 'open'}
            className={slideKey === shelf.key ? 'shop-goods--in' : ''}
            onHover={setHover}
            onPick={pickGood}
          />
          {leaving && <Goods key={leaving.id} shelf={leaving.shelf} lit={-1} className="shop-goods--leaving" />}
          <div className="shop-door" onAnimationEnd={() => setUnlatching(false)} />
        </div>
      </section>

      <section className="shop-bill">
        <div className="shop-scroll" ref={scrollRef} role="dialog" aria-modal="true" aria-label="상점">
          <article className="shop-paper">
            <header className="shop-head">
              <h2 className="shop-title">상점</h2>
              <span className="shop-money">
                <span>골드</span>
                {currencies.gold.toLocaleString()}
              </span>
              <span className="shop-money">
                <span>별조각</span>
                {currencies.starShards.toLocaleString()}
              </span>
              <button type="button" className="shop-close" onClick={requestClose} aria-label="닫기">
                <X className="w-5 h-5" />
              </button>
            </header>
            <div
              className="shop-body"
              ref={bodyRef}
              onPointerOver={(e) => setHover(indexOfTarget(e.target))}
              onPointerLeave={() => setHover(-1)}
              onClick={(e) => {
                const i = indexOfTarget(e.target);
                if (i >= 0) setSelected(i);
              }}
            >
              <nav className="shop-tabs" aria-label="상품 종류">
                {tabs.map((t) => (
                  <button key={t.id} type="button" aria-pressed={t.id === activeTab} onClick={() => onTab(t.id)}>
                    {t.label}
                  </button>
                ))}
              </nav>
              {children}
            </div>
            <footer className="shop-foot">{pager}</footer>
          </article>
        </div>
      </section>
    </div>
  );
};
