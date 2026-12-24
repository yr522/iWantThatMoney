import React, { useLayoutEffect, useRef, useState } from 'react';
import type { CharacterProfile, LifeLicenseMilestoneDef, LifeSkillId } from '@moratorium/shared';
import {
  LIFE_LICENSE_MASTER_NOTES, LIFE_LICENSE_MILESTONES, LIFE_MAX_LEVEL, LIFE_SKILLS, LIFE_SKILL_IDS,
  getLifeLicenses, lifeLicenseEffectText, lifeLicenseGrade, maxLifeExpForLevel,
} from '@moratorium/shared';
import { LEDGER_ASSET_DIR, ledgerRootStyle, useLedgerBook, wait } from './useLedgerBook';

/**
 * 생활 면허첩 (docs/31-life-density-and-license.md §3).
 * The quest ledger's leather book (useLedgerBook + the ql-* skeleton of quest-ledger.css) holding the guild licence:
 * the left page lists the four licences, the right page the selected licence's Lv.1~30 record.
 * Own styles are the ll-* classes of styles/life-license.css.
 */
interface Props {
  profile: CharacterProfile;
  initialSkill: LifeSkillId;
  onClose: () => void;
}

const GUILD_MOTTO = '솔라리스의 낮 아래, 성실한 땀과 결실은 장부에 남으리라.';
/** The signature line is this wide (px); longer names are scaled down to fit. */
const SIGN_WIDTH = 210;

const GRADE_STYLE: Record<string, string> = { 견습: 'apprentice', 정식: 'licensed', 전문: 'expert', 명장: 'master' };

/** Grade seal: one ring (견습), two rings (정식), a laurel (전문), a sunburst (명장). Ink only. */
const GradeSeal: React.FC<{ grade: string; size?: number }> = ({ grade, size = 46 }) => {
  const kind = GRADE_STYLE[grade] ?? 'apprentice';
  return (
    <span className={`ll-seal ll-seal-${kind}`} style={{ width: size, height: size }} role="img" aria-label={`${grade} 등급`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          {kind === 'master' &&
            Array.from({ length: 16 }, (_, i) => {
              const a = (i / 16) * Math.PI * 2;
              const r0 = 19.5;
              const r1 = i % 2 ? 22 : 23.5;
              return <path key={i} d={`M${24 + Math.cos(a) * r0} ${24 + Math.sin(a) * r0}L${24 + Math.cos(a) * r1} ${24 + Math.sin(a) * r1}`} strokeWidth="1.6" />;
            })}
          {kind === 'expert' &&
            [-1, 1].map((side) =>
              Array.from({ length: 5 }, (_, i) => {
                const a = Math.PI / 2 + side * (0.45 + i * 0.42);
                const x = 24 + Math.cos(a) * 20.5;
                const y = 24 + Math.sin(a) * 20.5;
                const deg = (a * 180) / Math.PI + (side > 0 ? 60 : -60);
                return <ellipse key={`${side}${i}`} cx={x} cy={y} rx="3.1" ry="1.3" transform={`rotate(${deg} ${x} ${y})`} strokeWidth="1.2" />;
              }),
            )}
          <circle cx="24" cy="24" r={kind === 'apprentice' ? 19 : 18} strokeWidth={kind === 'master' ? 2.2 : 1.8} />
          {(kind === 'licensed' || kind === 'master') && <circle cx="24" cy="24" r="15" strokeWidth="1" />}
          {kind === 'expert' && <circle cx="24" cy="24" r="16" strokeWidth="0.9" strokeDasharray="1.6 2" />}
        </g>
      </svg>
      <b>{grade}</b>
    </span>
  );
};

type RowState = 'done' | 'next' | 'locked';

const MilestoneRow: React.FC<{ m: LifeLicenseMilestoneDef; state: RowState }> = ({ m, state }) => (
  <li className={`ll-step ll-step-${state}`}>
    <span className="ll-step-lv">Lv.{m.level}</span>
    <span className={`ll-step-tag ${m.kind === 'promotion' ? 'is-promotion' : ''}`}>{m.kind === 'promotion' ? `승급 · ${m.grade}` : '숙련'}</span>
    <span className="ll-step-body">
      <b>{m.title}</b>
      <small>{m.effect}</small>
    </span>
    <span className="ll-step-mark" aria-label={state === 'done' ? '인가됨' : state === 'next' ? '다음 목표' : '미달성'}>
      {state === 'done' ? '인가' : state === 'next' ? '다음' : ''}
    </span>
  </li>
);

export const LifeLicenseModal: React.FC<Props> = ({ profile, initialSkill, onClose }) => {
  const [skill, setSkill] = useState<LifeSkillId>(initialSkill);
  const { stage, stageClass, zoom, rootRef, stageRef, bookRef, hingeRef, strapRef, busyRef, openedRef, flipPages, closeBook } =
    useLedgerBook(onClose);
  const signRef = useRef<HTMLSpanElement>(null);

  const licenses = getLifeLicenses(profile);
  const { level } = licenses[skill];
  const notes = LIFE_LICENSE_MASTER_NOTES[skill];
  const milestones = LIFE_LICENSE_MILESTONES[skill];
  const next = milestones.find((m) => m.level > level) ?? null;
  const held = [...milestones].reverse().find((m) => m.level <= level) ?? milestones[0];
  const grade = lifeLicenseGrade(level);
  const mastered = level >= LIFE_MAX_LEVEL;
  const signName = profile.nickname.trim() || '모험가';

  /* ── 서명 글자 크기 맞춤 (긴 닉네임은 줄여서 칸 안에) ── */
  useLayoutEffect(() => {
    const el = signRef.current;
    if (!el) return;
    el.style.transform = 'rotate(-4deg) scale(1)';
    el.style.transform = `rotate(-4deg) scale(${Math.min(1, SIGN_WIDTH / Math.max(1, el.offsetWidth))})`;
  }, [signName, stage.open]);

  /* ── 면허 고르기: 오른쪽 장이 넘어가며 바뀐다 ── */
  const pick = async (id: LifeSkillId) => {
    if (busyRef.current || !openedRef.current || id === skill) return;
    busyRef.current = true;
    const flip = flipPages(1, LIFE_SKILL_IDS.indexOf(id) < LIFE_SKILL_IDS.indexOf(skill));
    await wait(175);
    setSkill(id);
    await flip;
    busyRef.current = false;
  };

  return (
    <div className="ql-root ll-root" ref={rootRef} style={ledgerRootStyle()} role="dialog" aria-modal="true" aria-label="생활 면허첩">
      <div className={stageClass} ref={stageRef} style={{ '--zoom': zoom } as React.CSSProperties}>
        <div className="ql-book" ref={bookRef}>
          {/* ── 오른쪽: 세부 인가 기록 ── */}
          <div className="ql-right ql-leaf" inert={!stage.ready}>
            <div className="ql-paper ll-record">
              <div className="ql-kicker ql-line ll-kicker">
                <span>SOLARIS · {LIFE_SKILLS[skill].license}</span>
                <GradeSeal grade={grade} size={40} />
              </div>
              <h2 className="ll-title">{notes.ledgerTitle}</h2>
              <p className="ll-held">
                <b>{held.title}</b> · Lv.{level}
                <i>{notes.motto}</i>
              </p>

              <section className="ll-effect" aria-label="현재 적용 효과">
                <span>현재 적용 효과</span>
                <b>{lifeLicenseEffectText(skill, level)}</b>
              </section>

              <ol className="ll-steps" aria-label="성장 기록">
                {milestones.map((m) => (
                  <MilestoneRow key={m.level} m={m} state={m.level <= level ? 'done' : m === next ? 'next' : 'locked'} />
                ))}
              </ol>

              <footer className={`ll-scribe${mastered ? ' is-sealed' : ''}`}>
                {mastered ? (
                  <>
                    <p>
                      <span>길드 서기의 기록</span>“{notes.masterNote}”
                    </p>
                    <img src={`${LEDGER_ASSET_DIR}wax.webp`} alt="명장 인장" />
                  </>
                ) : (
                  <>
                    <p className="ll-scribe-wait">명장(Lv.30) 달성 시 길드 서기의 기록이 봉인됩니다</p>
                    <span className="ll-scribe-slot" aria-hidden="true" />
                  </>
                )}
              </footer>

              <button type="button" className="ql-ribbon" aria-label="장부 닫기" onClick={() => void closeBook()}>
                ×
              </button>
            </div>
          </div>

          <div className="ql-hinge" ref={hingeRef}>
            {/* ── 왼쪽: 길드 공인 면허증 ── */}
            <div className="ql-left ql-leaf" inert={!stage.ready}>
              <div className="ql-paper ll-license">
                <div className="ql-kicker">SOLARIS LIFE GUILD</div>
                <header className="ll-guild">
                  <svg className="ll-crest" aria-hidden="true">
                    <use href="#ll-crest" />
                  </svg>
                  <div>
                    <h1>생활 면허첩</h1>
                    <p>{GUILD_MOTTO}</p>
                  </div>
                </header>
                <div className="ll-bearer">
                  <span>면허 소지자</span>
                  <span className="ll-sign" ref={signRef}>
                    {signName}
                  </span>
                </div>
                <div className="ll-plaques" role="group" aria-label="생활 면허">
                  {LIFE_SKILL_IDS.map((id) => {
                    const lic = licenses[id];
                    const maxed = lic.level >= LIFE_MAX_LEVEL;
                    const max = maxLifeExpForLevel(lic.level);
                    const pct = maxed ? 100 : Math.min(100, (lic.exp / Math.max(1, max)) * 100);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`ll-plaque${id === skill ? ' is-active' : ''}`}
                        aria-pressed={id === skill}
                        onClick={() => void pick(id)}
                      >
                        <img src={`./assets/ui/my-info/${id}.webp`} alt="" draggable={false} />
                        <span className="ll-plaque-body">
                          <span className="ll-plaque-head">
                            <b>{LIFE_SKILLS[id].license}</b>
                            <span>Lv.{lic.level}</span>
                          </span>
                          <span className="ll-plaque-track" aria-hidden="true">
                            <span style={{ width: `${pct}%` }} />
                          </span>
                          <small>{maxed ? '최고 레벨' : `${lic.exp.toLocaleString()} / ${max.toLocaleString()} EXP`}</small>
                        </span>
                        <GradeSeal grade={lifeLicenseGrade(lic.level)} />
                      </button>
                    );
                  })}
                </div>
                <p className="ll-warrant">솔라리스 생활 길드가 위 소지자의 면허를 보증함</p>
              </div>
            </div>
            <div className="ql-cover ql-leaf" aria-hidden="true">
              <span>✧　 S O L A R I S 　✧</span>
              <strong>생활 면허첩</strong>
              <svg width="105" height="100">
                <use href="#ll-crest" />
              </svg>
              <span style={{ marginTop: 60 }}>생활 길드</span>
              <i className="ql-stud" />
            </div>
          </div>

          <button type="button" className="ql-strap" ref={strapRef} aria-label="잠금쇠" tabIndex={-1}>
            <img src={`${LEDGER_ASSET_DIR}clasp.webp`} alt="" />
            <img src={`${LEDGER_ASSET_DIR}inside.webp`} alt="" />
          </button>
        </div>

        <div className="ql-bar">
          <button type="button" className="ql-control ll-control" onClick={() => void closeBook()}>
            장부 닫기
          </button>
        </div>
      </div>

      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          {/* Solaris sun over an open ledger. */}
          <symbol id="ll-crest" viewBox="0 0 100 90">
            <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
              <circle cx="50" cy="24" r="10" />
              <path d="M50 5V9M50 39V43M31 24H35M65 24H69M37 11L40 14M63 11L60 14M37 37L40 34M63 37L60 34" />
              <path d="M12 56Q31 48 50 56Q69 48 88 56V82Q69 74 50 82Q31 74 12 82Z" />
              <path d="M50 56V82M21 63Q32 59 43 63M21 70Q32 66 43 70M57 63Q68 59 79 63M57 70Q68 66 79 70" />
            </g>
          </symbol>
        </defs>
      </svg>
    </div>
  );
};
