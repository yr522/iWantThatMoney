import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { QuestDef, QuestPeriod, QuestState } from '@moratorium/shared';
import { POTION_DEFS, isQuestClaimable, questsOfPeriod } from '@moratorium/shared';

/**
 * 퀘스트 장부 (Quest Ledger V8).
 * 이미지는 public/assets/ui/quest-ledger/ 에서 읽는다 (docs/23-quest-ledger.md).
 * 스타일은 styles/quest-ledger.css, 연출 타이밍은 V8 미리보기 값을 그대로 옮겼다.
 */
interface Props {
  worldLight: number;
  questState: QuestState;
  nickname: string;
  onClose: () => void;
  /** 수령 성공 여부를 돌려준다. 성공했을 때만 서명·인장 연출을 한다. */
  onClaim: (questId: string) => boolean;
}

// CSS 변수 안의 url()은 CSS 파일 위치 기준으로 풀려서, 문서 기준 절대 주소로 만든다.
const ASSET_DIR = new URL('./assets/ui/quest-ledger/', document.baseURI).href;
const PERIODS: Array<{ id: QuestPeriod; label: string }> = [
  { id: 'daily', label: '일일' },
  { id: 'weekly', label: '주간' },
];

let penFontRequested = false;
function ensurePenFont() {
  if (penFontRequested || typeof FontFace === 'undefined') return;
  penFontRequested = true;
  const face = new FontFace('QuestPen', `url(${ASSET_DIR}pen.ttf)`);
  face
    .load()
    .then((f) => document.fonts.add(f))
    .catch(() => {
      /* 폰트가 없으면 cursive 폴백 */
    });
}

function rewardChips(q: QuestDef): string[] {
  const r = q.rewards;
  const chips = [`${r.gold.toLocaleString()} G`];
  if (r.shards > 0) chips.push(`별조각 ×${r.shards}`);
  if (r.stones > 0) chips.push(`강화석 ×${r.stones}`);
  for (const p of r.potions ?? []) chips.push(`${POTION_DEFS[p.id].name} ×${p.qty}`);
  if (r.light > 0) chips.push(`빛 +${r.light.toLocaleString()}`);
  return chips;
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reducedMotion() ? 0 : ms));
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

async function motion(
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

export const QuestModal: React.FC<Props> = ({ worldLight, questState, nickname, onClose, onClaim }) => {
  const [period, setPeriod] = useState<QuestPeriod>('daily');
  const [selected, setSelected] = useState<Record<QuestPeriod, number>>({ daily: 0, weekly: 0 });
  const [stage, setStage] = useState({ show: false, open: false, ready: false });
  const [stamp, setStamp] = useState<{ id: string; phase: 'sign' | 'seal' } | null>(null);
  const [zoom, setZoom] = useState(1);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const hingeRef = useRef<HTMLDivElement>(null);
  const strapRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const signRef = useRef<HTMLSpanElement>(null);
  const sealRef = useRef<HTMLImageElement>(null);
  const busyRef = useRef(true);
  const openedRef = useRef(false);
  const startedRef = useRef(false);
  const aliveRef = useRef(true);

  const list = questsOfPeriod(period);
  const q = list[Math.min(selected[period], list.length - 1)];
  const progOf = (def: QuestDef) => questState.progress[def.id] ?? { questId: def.id, current: 0, claimed: false };
  // 인장 연출이 끝나기 전에는 화면상 "수령 전"으로 둔다.
  const isDone = (def: QuestDef) => progOf(def).claimed && stamp?.id !== def.id;
  const doneCount = list.filter(isDone).length;
  const qProg = q ? progOf(q) : null;
  const qDone = q ? isDone(q) : false;
  const signVisible = !!q && (qDone || stamp?.id === q.id);
  const sealVisible = !!q && (qDone || (stamp?.id === q.id && stamp.phase === 'seal'));
  const signName = nickname.trim() || '모험가';

  /* ── 크기 맞춤 ── */
  useEffect(() => {
    const fit = () => setZoom(Math.min(window.innerWidth / 1310, window.innerHeight / 810, 1.25));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => ensurePenFont(), []);

  /* ── 서명 글자 크기 맞춤 (긴 닉네임은 줄여서 칸 안에) ── */
  useLayoutEffect(() => {
    const el = signRef.current;
    if (!el || !signVisible) return;
    el.style.transform = 'rotate(-5deg) scale(1)';
    el.style.transform = `rotate(-5deg) scale(${Math.min(1, 205 / Math.max(1, el.offsetWidth))})`;
  }, [signVisible, signName, q?.id]);

  /* ── 장부 연출 ── */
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

  const flipPages = async (count: number, reverse: boolean) => {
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
  };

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
    if (!el) return onClose();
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
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void closeBook();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeBook]);

  /* ── 탭 전환: 여기서만 페이지가 넘어간다 ── */
  const switchPeriod = async (id: QuestPeriod) => {
    if (busyRef.current || !openedRef.current || id === period) return;
    busyRef.current = true;
    const flip = flipPages(1, id === 'daily');
    await wait(175);
    setPeriod(id);
    await flip;
    busyRef.current = false;
  };

  /* ── 수령: 서버/상태 쪽이 성공했을 때만 서명 → 인장 ── */
  const claim = async () => {
    if (busyRef.current || !openedRef.current || !q || !qProg) return;
    if (qProg.claimed || !isQuestClaimable(questState, q)) return;
    busyRef.current = true;
    if (!onClaim(q.id)) {
      busyRef.current = false;
      return;
    }
    setStamp({ id: q.id, phase: 'sign' });
    await nextFrame();
    if (signRef.current) await motion(signRef.current, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, 510);
    await wait(100);
    setStamp({ id: q.id, phase: 'seal' });
    await nextFrame();
    if (sealRef.current) {
      await motion(
        sealRef.current,
        [
          { opacity: 0, transform: 'scale(2.55) rotate(6deg)' },
          { opacity: 1, transform: 'scale(.90) rotate(-12deg)' },
        ],
        175,
        'ease-in',
      );
    }
    setStamp(null);
    await nextFrame();
    await Promise.all([
      sealRef.current
        ? motion(
            sealRef.current,
            { transform: ['scale(.9) rotate(-12deg)', 'scale(1.08) rotate(-12deg)', 'scale(1) rotate(-12deg)'] },
            220,
          )
        : Promise.resolve(),
      sheetRef.current
        ? motion(sheetRef.current, { translate: ['0 4px', '0 -2px', '0 1px', '0 0'] }, 200)
        : Promise.resolve(),
    ]);
    busyRef.current = false;
  };

  const pick = (index: number) => {
    if (busyRef.current) return;
    setSelected((s) => ({ ...s, [period]: index }));
  };

  const cls = ['ql-stage', stage.open && 'ql-open', stage.show && 'ql-show', stage.ready && 'ql-ready']
    .filter(Boolean)
    .join(' ');
  const rootStyle = {
    '--ql-cover': `url(${ASSET_DIR}cover.webp)`,
    '--ql-spread': `url(${ASSET_DIR}spread.webp)`,
    '--ql-paper': `url(${ASSET_DIR}paper.webp)`,
    '--ql-ribbon': `url(${ASSET_DIR}ribbon.webp)`,
  } as React.CSSProperties;
  const pct = Math.min(100, Math.round((worldLight / 10000) * 100));

  return (
    <div className="ql-root" ref={rootRef} style={rootStyle} role="dialog" aria-modal="true" aria-label="퀘스트 장부">
      <div className={cls} ref={stageRef} style={{ '--zoom': zoom } as React.CSSProperties}>
        <div className="ql-book" ref={bookRef}>
          <nav className="ql-periods" aria-label="의뢰 기간">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={period === p.id}
                onClick={() => void switchPeriod(p.id)}
              >
                {p.label}
              </button>
            ))}
          </nav>

          <div className="ql-right ql-leaf" inert={!stage.ready}>
            <div className="ql-paper" ref={sheetRef}>
              <div className="ql-kicker ql-line">
                <span>SOLARIS</span>
              </div>
              {q && (
                <div className="ql-detail">
                  <svg className="ql-crest" aria-hidden="true">
                    <use href="#ql-balance" />
                  </svg>
                  <h2 className="ql-title">{q.title}</h2>
                  <div className="ql-rule">의뢰 내용</div>
                  <p className="ql-desc">{q.description}</p>
                  <div className="ql-rule">계약 보상</div>
                  <div className="ql-rewards">
                    {rewardChips(q).map((c) => (
                      <span className="ql-reward" key={c}>
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {q && qProg && !qProg.claimed && (
                <button
                  type="button"
                  className="ql-claim"
                  disabled={!isQuestClaimable(questState, q)}
                  onClick={() => void claim()}
                >
                  {isQuestClaimable(questState, q)
                    ? '보상 받기'
                    : `진행 중 ${Math.min(qProg.current, q.target)} / ${q.target}`}
                </button>
              )}
              <span className="ql-sign" ref={signRef} hidden={!signVisible}>
                {signName}
              </span>
              <img
                className="ql-seal"
                ref={sealRef}
                hidden={!sealVisible}
                src={`${ASSET_DIR}wax.webp`}
                alt="수령 인장"
              />
              <button type="button" className="ql-ribbon" aria-label="장부 닫기" onClick={() => void closeBook()}>
                ×
              </button>
            </div>
          </div>

          <div className="ql-hinge" ref={hingeRef}>
            <div className="ql-left ql-leaf" inert={!stage.ready}>
              <div className="ql-paper">
                <div className="ql-kicker">ADVENTURERS’ GUILD</div>
                <div className="ql-line">
                  <h1>{period === 'weekly' ? '주간' : '일일'} 의뢰 장부</h1>
                </div>
                <div className="ql-list">
                  {list.map((def, i) => {
                    const p = progOf(def);
                    const done = isDone(def);
                    const ready = isQuestClaimable(questState, def) && !done;
                    return (
                      <button
                        type="button"
                        key={def.id}
                        className={`ql-row${q?.id === def.id ? ' ql-active' : ''}${done ? ' ql-done' : ''}`}
                        onClick={() => pick(i)}
                      >
                        <span className="ql-num">{String(i + 1).padStart(2, '0')}</span>
                        <span className="ql-quest-name">{def.title}</span>
                        <small>
                          {done ? '수령 완료' : ready ? '수령 가능' : `${Math.min(p.current, def.target)}/${def.target}`}
                        </small>
                      </button>
                    );
                  })}
                </div>
                <div className="ql-line ql-progress">
                  <b>수령한 의뢰</b>
                  <span>
                    {doneCount} / {list.length}
                  </span>
                </div>
                <div className="ql-track">
                  <div style={{ width: `${(doneCount / Math.max(1, list.length)) * 100}%` }} />
                </div>
                <div className="ql-light" title="세계의 빛 상환">
                  세계의 빛 {worldLight.toLocaleString()} / 10,000 ({pct}%)
                </div>
              </div>
            </div>
            <div className="ql-cover ql-leaf" aria-hidden="true">
              <span>✧　 S O L A R I S 　✧</span>
              <strong>의뢰 장부</strong>
              <svg width="105" height="100">
                <use href="#ql-balance" />
              </svg>
              <span style={{ marginTop: 60 }}>모험가 길드</span>
              <i className="ql-stud" />
            </div>
          </div>

          <button type="button" className="ql-strap" ref={strapRef} aria-label="잠금쇠" tabIndex={-1}>
            <img src={`${ASSET_DIR}clasp.webp`} alt="" />
            <img src={`${ASSET_DIR}inside.webp`} alt="" />
          </button>
        </div>

        <div className="ql-bar">
          <button type="button" className="ql-control" onClick={() => void closeBook()}>
            장부 닫기
          </button>
        </div>
      </div>

      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <symbol id="ql-balance" viewBox="0 0 100 90">
            <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
              <path d="M50 12V72M32 76H68M40 71H60M10 27Q26 28 50 20Q74 28 90 27M19 28L5 54H33ZM81 28L67 54H95ZM5 54Q19 75 33 54M67 54Q81 75 95 54" />
              <circle cx="50" cy="9" r="4" />
              <path d="M38 18L50 29 62 18M44 47L50 37 56 47 50 57Z" />
            </g>
          </symbol>
        </defs>
      </svg>
    </div>
  );
};
