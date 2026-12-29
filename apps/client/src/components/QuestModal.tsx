import { audioManager } from '../game/audioManager';
import React, { useLayoutEffect, useRef, useState } from 'react';
import type { QuestDef, QuestPeriod, QuestState } from '@moratorium/shared';
import { POTION_DEFS, isQuestClaimable, questsOfPeriod } from '@moratorium/shared';
import { LEDGER_ASSET_DIR as ASSET_DIR, ledgerRootStyle, motion, nextFrame, useLedgerBook, wait } from './useLedgerBook';

/**
 * 퀘스트 장부 (Quest Ledger V8).
 * 이미지는 public/assets/ui/quest-ledger/ 에서 읽는다 (docs/23-quest-ledger.md).
 * 스타일은 styles/quest-ledger.css, 장부 열고 닫는 연출은 useLedgerBook (V8 미리보기 값 그대로).
 */
interface Props {
  worldLight: number;
  questState: QuestState;
  nickname: string;
  onClose: () => void;
  /** 수령 성공 여부를 돌려준다. 성공했을 때만 서명·인장 연출을 한다. */
  onClaim: (questId: string) => boolean | Promise<boolean>;
}

const PERIODS: Array<{ id: QuestPeriod; label: string }> = [
  { id: 'daily', label: '일일' },
  { id: 'weekly', label: '주간' },
];

function rewardChips(q: QuestDef): string[] {
  const r = q.rewards;
  const chips = [`${r.gold.toLocaleString()} G`];
  if (r.shards > 0) chips.push(`별조각 ×${r.shards}`);
  if (r.stones > 0) chips.push(`강화석 ×${r.stones}`);
  for (const p of r.potions ?? []) chips.push(`${POTION_DEFS[p.id].name} ×${p.qty}`);
  if (r.light > 0) chips.push(`빛 +${r.light.toLocaleString()}`);
  return chips;
}

export const QuestModal: React.FC<Props> = ({ worldLight, questState, nickname, onClose, onClaim }) => {
  const [period, setPeriod] = useState<QuestPeriod>('daily');
  const [selected, setSelected] = useState<Record<QuestPeriod, number>>({ daily: 0, weekly: 0 });
  const [stamp, setStamp] = useState<{ id: string; phase: 'sign' | 'seal' } | null>(null);
  const { stage, stageClass, zoom, rootRef, stageRef, bookRef, hingeRef, strapRef, busyRef, openedRef, flipPages, closeBook, zIndex, focus } =
    useLedgerBook(onClose);
  const sheetRef = useRef<HTMLDivElement>(null);
  const signRef = useRef<HTMLSpanElement>(null);
  const sealRef = useRef<HTMLImageElement>(null);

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

  /* ── 서명 글자 크기 맞춤 (긴 닉네임은 줄여서 칸 안에) ── */
  useLayoutEffect(() => {
    const el = signRef.current;
    if (!el || !signVisible) return;
    el.style.transform = 'rotate(-5deg) scale(1)';
    el.style.transform = `rotate(-5deg) scale(${Math.min(1, 205 / Math.max(1, el.offsetWidth))})`;
  }, [signVisible, signName, q?.id]);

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
    if (!await onClaim(q.id)) {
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
    if (sealRef.current) audioManager.play('stamp');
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

  const cls = stageClass;
  const rootStyle = ledgerRootStyle();
  const pct = Math.min(100, Math.round((worldLight / 10000) * 100));

  return (
    <div className="ql-root" ref={rootRef} style={{ ...rootStyle, zIndex }} role="dialog" aria-modal="true" aria-label="퀘스트 장부">
      <div className={cls} ref={stageRef} style={{ '--zoom': zoom } as React.CSSProperties} onPointerDownCapture={focus}>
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
