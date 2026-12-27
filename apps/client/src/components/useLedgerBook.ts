import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useWindowEntry } from './windowStack';

/**
 * The leather ledger book shared by the quest ledger and the life licence book (docs/23-quest-ledger.md, docs/31).
 * It rises from below, the clasp opens, the cover turns, and it closes the same way in reverse. Timings are the
 * Quest Ledger V8 values. The book's markup uses the `ql-*` skeleton classes of styles/quest-ledger.css.
 */

// CSS 변수 안의 url()은 CSS 파일 위치 기준으로 풀려서, 문서 기준 절대 주소로 만든다.
export const LEDGER_ASSET_DIR = new URL('./assets/ui/quest-ledger/', document.baseURI).href;

let penFontRequested = false;
/** Loads the handwriting font `QuestPen` once. Without it the signature falls back to cursive. */
export function ensurePenFont() {
  if (penFontRequested || typeof FontFace === 'undefined') return;
  penFontRequested = true;
  const face = new FontFace('QuestPen', `url(${LEDGER_ASSET_DIR}pen.woff2)`);
  face
    .load()
    .then((f) => document.fonts.add(f))
    .catch(() => {
      /* 폰트가 없으면 cursive 폴백 */
    });
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reducedMotion() ? 0 : ms));
export const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export async function motion(
  el: Element,
  frames: Keyframe[] | PropertyIndexedKeyframes,
  duration: number,
  easing = 'ease-in-out',
) {
  const anim = el.animate(frames, { duration: reducedMotion() ? 1 : duration, easing, fill: 'forwards' });
  try {
    await anim.finished;
  } finally {
    anim.cancel();
  }
}

/** Book images as CSS variables (absolute URLs, see LEDGER_ASSET_DIR). */
export const ledgerRootStyle = (): CSSProperties =>
  ({
    '--ql-cover': `url(${LEDGER_ASSET_DIR}cover.webp)`,
    '--ql-spread': `url(${LEDGER_ASSET_DIR}spread.webp)`,
    '--ql-paper': `url(${LEDGER_ASSET_DIR}paper.webp)`,
    '--ql-ribbon': `url(${LEDGER_ASSET_DIR}ribbon.webp)`,
  }) as CSSProperties;

export interface LedgerStage {
  show: boolean;
  open: boolean;
  ready: boolean;
}

export function useLedgerBook(onClose: () => void) {
  const [stage, setStage] = useState<LedgerStage>({ show: false, open: false, ready: false });
  const [zoom, setZoom] = useState(1);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const hingeRef = useRef<HTMLDivElement>(null);
  const strapRef = useRef<HTMLButtonElement>(null);
  /** True while opening, closing or turning: every action checks it first. */
  const busyRef = useRef(true);
  const openedRef = useRef(false);
  const startedRef = useRef(false);
  const aliveRef = useRef(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  /* ── 크기 맞춤 ── */
  useEffect(() => {
    const fit = () => setZoom(Math.min(window.innerWidth / 1310, window.innerHeight / 810, 1.25));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => ensurePenFont(), []);

  const noteSparks = () => {
    if (reducedMotion() || !bookRef.current) return;
    for (let i = 0; i < 15; i++) {
      const dot = document.createElement('span');
      const angle = i * 2.4;
      const r = 32 + Math.random() * 57;
      dot.className = 'ql-spark';
      dot.textContent = i % 3 ? '·' : '✦';
      dot.style.cssText = `left:874px;top:319px;font-size:${15 + Math.random() * 14}px`;
      bookRef.current.append(dot);
      motion(
        dot,
        [
          { opacity: 0, transform: 'scale(.2)' },
          { opacity: 1, offset: 0.18 },
          { opacity: 0, transform: `translate(${Math.cos(angle) * r}px,${Math.sin(angle) * r - 24}px) scale(.2)` },
        ],
        385,
        'ease-out',
      )
        .catch(() => undefined)
        .finally(() => dot.remove());
    }
  };

  const clasp = async (unlock: boolean) => {
    const strap = strapRef.current;
    if (!strap) return;
    const angles = unlock ? [0, -7, 119, 194, 171, 180] : [180, 155, 126, 104, 82, 6, -3, 0];
    const frames: Keyframe[] = angles.map((a) => ({ transform: `rotateY(${a}deg)` }));
    strap.style.transform = frames[frames.length - 1].transform as string;
    if (!unlock) {
      const offsets = [0, 0.2, 0.45, 0.63, 0.72, 0.89, 0.95, 1];
      frames.forEach((f, i) => (f.offset = offsets[i]));
    }
    await motion(strap, frames, unlock ? 355 : 485, unlock ? 'ease-in-out' : 'linear');
  };

  /** Turns `count` loose pages over the right page (forward, or backward with `reverse`). */
  const flipPages = useCallback(async (count: number, reverse: boolean) => {
    const book = bookRef.current;
    if (!book) return;
    await Promise.all(
      Array.from({ length: count }, async (_, i) => {
        await wait(i * 74);
        const page = document.createElement('div');
        page.className = 'ql-flutter';
        page.style.zIndex = String(7 + i);
        page.innerHTML = '<div class="ql-paper"></div>';
        book.append(page);
        const frames: Keyframe[] = [
          { transform: 'rotateY(-1deg)' },
          { transform: 'rotateY(-92deg)', filter: 'brightness(.78)' },
          { transform: 'rotateY(-179deg)' },
        ];
        try {
          await motion(page, reverse ? frames.reverse() : frames, 380);
        } finally {
          page.remove();
        }
      }),
    );
  }, []);

  const turnCover = async (opening: boolean) => {
    const poses = ['rotateY(0deg)', 'rotateY(-180deg)'];
    const spots = ['translateX(-25%)', 'translateX(0%)'];
    if (opening) setStage((s) => ({ ...s, show: true, open: true }));
    else {
      poses.reverse();
      spots.reverse();
      setStage((s) => ({ ...s, open: false }));
    }
    await nextFrame();
    const duration = opening ? 465 : 440;
    if (!bookRef.current || !hingeRef.current) return;
    await Promise.all([
      motion(bookRef.current, { transform: spots }, duration),
      motion(hingeRef.current, { transform: poses }, duration),
    ]);
    if (!opening) setStage((s) => ({ ...s, show: false }));
  };

  const openBook = async () => {
    const el = stageRef.current;
    const root = rootRef.current;
    if (!el || !root) return;
    root.classList.add('ql-visible');
    el.inert = true;
    await motion(
      el,
      [{ translate: '0 105vh' }, { translate: '0 -6px', offset: 0.82 }, { translate: '0 0' }],
      355,
      'cubic-bezier(.2,.74,.35,1)',
    );
    el.style.translate = '0 0';
    noteSparks();
    await clasp(true);
    await turnCover(true);
    if (!aliveRef.current) return;
    setStage((s) => ({ ...s, ready: true }));
    openedRef.current = true;
    el.inert = false;
    busyRef.current = false;
  };

  useEffect(() => {
    aliveRef.current = true;
    if (!startedRef.current) {
      startedRef.current = true;
      // 열기 전에는 장부가 화면 아래에 숨어 있다
      void openBook().catch(() => undefined);
    }
    return () => {
      aliveRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeBook = useCallback(async () => {
    if (busyRef.current || !openedRef.current) return;
    busyRef.current = true;
    const el = stageRef.current;
    if (!el) return onCloseRef.current();
    el.inert = true;
    setStage((s) => ({ ...s, ready: false }));
    await Promise.all([turnCover(false), wait(60).then(() => clasp(false))]);
    await wait(50);
    rootRef.current?.classList.remove('ql-visible');
    await motion(
      el,
      [
        { translate: '0 0' },
        { translate: '0 -22px', offset: 0.29, easing: 'cubic-bezier(.56,0,.89,.45)' },
        { translate: '0 105vh' },
      ],
      405,
    );
    el.style.translate = '0 105vh';
    openedRef.current = false;
    onCloseRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One of the open windows: Escape (when it is the topmost) and its hotkey close the book with its animation.
  const win = useWindowEntry(undefined, () => void closeBook());

  const stageClass = ['ql-stage', stage.open && 'ql-open', stage.show && 'ql-show', stage.ready && 'ql-ready']
    .filter(Boolean)
    .join(' ');

  return {
    stage, stageClass, zoom, rootRef, stageRef, bookRef, hingeRef, strapRef, busyRef, openedRef, flipPages, closeBook,
    /** For the full-screen root (it lets presses through) and the book (a press brings it to the front). */
    zIndex: win.zIndex,
    focus: win.focus,
  };
}
