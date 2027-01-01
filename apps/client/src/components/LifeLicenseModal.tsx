import React, { useLayoutEffect, useRef, useState } from 'react';
import type { CharacterProfile, LifeLicenseMilestoneDef, LifeSkillId } from '@moratorium/shared';
import {
  LIFE_LICENSE_MILESTONES, LIFE_MAX_LEVEL, LIFE_SKILLS, LIFE_SKILL_IDS,
  bestCatchChance, bestGatherNodeChance, gatherPowerForLifeLevel, getFarmingLevelEffects,
  getLifeLicenses, lifeLicenseGrade, maxLifeExpForLevel, rareCatchChance,
} from '@moratorium/shared';
import { LEDGER_ASSET_DIR, ledgerRootStyle, useLedgerBook, wait } from './useLedgerBook';

/**
 * 생활 면허첩 UI.
 * Left page: Concept 3 (Cartographer's Almanac) 3x2 engraved medallion grid.
 * Right page: Concept 5 (Sun-Guild Diploma) top perk boxes + 7-step vertical seal ladder.
 * Reuses the quest ledger 3D book shell (useLedgerBook + ql-* classes).
 * Own styles are scoped under .ll-root in styles/life-license.css.
 */
interface Props {
  profile: CharacterProfile;
  initialSkill: LifeSkillId;
  onClose: () => void;
}

const SIGN_WIDTH = 175;
const GRADE_STYLE: Record<string, string> = { 견습: 'apprentice', 정식: 'licensed', 전문: 'expert', 명장: 'master' };
const BONUS_DROP_PER_LEVEL = 0.002;
const BONUS_DROP_CAP = 0.06;

const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const pctTrim = (v: number) => `${Number((v * 100).toFixed(1))}%`;

interface PerkItem {
  label: string;
  value: string;
}

function getSkillPerks(skill: LifeSkillId, level: number): PerkItem[] {
  const bonusDrop = Math.min(BONUS_DROP_CAP, Math.max(0, level - 1) * BONUS_DROP_PER_LEVEL);
  switch (skill) {
    case 'farming': {
      const e = getFarmingLevelEffects(level);
      return [
        { label: '풍작 확률', value: pct1(e.bonusHarvestChance) },
        { label: '씨앗 할인', value: pctTrim(e.seedDiscountRate) },
        { label: '쟁기질', value: `${e.tillUpgradeMult.toFixed(2)}×` },
      ];
    }
    case 'mining':
      return [
        { label: '채굴력', value: String(gatherPowerForLifeLevel(level)) },
        { label: '석영맥', value: pct1(bestGatherNodeChance('mining', level)) },
        { label: '추가 드랍', value: `+${pct1(bonusDrop)}` },
      ];
    case 'logging':
      return [
        { label: '벌목력', value: String(gatherPowerForLifeLevel(level)) },
        { label: '고목', value: pct1(bestGatherNodeChance('logging', level)) },
        { label: '추가 드랍', value: `+${pct1(bonusDrop)}` },
      ];
    case 'fishing':
      return [
        { label: '희귀 이상', value: pct1(rareCatchChance(level)) },
        { label: '비단잉어', value: pct1(bestCatchChance(level)) },
      ];
    case 'ranching':
    case 'cooking':
      return [{ label: '레벨 효과', value: '준비 중' }];
  }
}

type RowState = 'done' | 'next' | 'locked';

const LadderSeal: React.FC<{ state: RowState }> = ({ state }) => (
  <span className={`ll-node ll-node-${state}`} aria-label={state === 'done' ? '달성' : state === 'next' ? '다음 목표' : '미달성'}>
    {state === 'done' && (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )}
    {state === 'next' && (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const r0 = 10.5;
            const r1 = i % 2 ? 13 : 14.5;
            return <path key={i} d={`M${16 + Math.cos(a) * r0} ${16 + Math.sin(a) * r0}L${16 + Math.cos(a) * r1} ${16 + Math.sin(a) * r1}`} />;
          })}
          <circle cx="16" cy="16" r="8" strokeWidth="1.6" />
          <circle cx="16" cy="16" r="3" fill="currentColor" />
        </g>
      </svg>
    )}
  </span>
);

const LadderRow: React.FC<{ m: LifeLicenseMilestoneDef; state: RowState }> = ({ m, state }) => {
  const rankLabel = m.kind === 'promotion' ? `${m.grade} 승급` : m.level <= 1 ? '견습' : '숙련';
  return (
    <li className={`ll-rung ll-rung-${state}`}>
      <span className="ll-rung-lv">Lv.{m.level}</span>
      <LadderSeal state={state} />
      <div className="ll-rung-body">
        <span className={`ll-rung-label${m.kind === 'promotion' ? ' is-promotion' : ''}`}>{rankLabel}</span>
        <small>{m.effect}</small>
      </div>
    </li>
  );
};

export const LifeLicenseModal: React.FC<Props> = ({ profile, initialSkill, onClose }) => {
  const [skill, setSkill] = useState<LifeSkillId>(initialSkill);
  const { stage, stageClass, zoom, rootRef, stageRef, bookRef, hingeRef, strapRef, busyRef, openedRef, flipPages, closeBook, zIndex, focus } =
    useLedgerBook(onClose);
  const signRef = useRef<HTMLSpanElement>(null);

  const licenses = getLifeLicenses(profile);
  const { level } = licenses[skill];
  const milestones = LIFE_LICENSE_MILESTONES[skill];
  const next = milestones.find((m) => m.level > level) ?? null;
  const nextPromotion = milestones.find((m) => m.kind === 'promotion' && m.level > level) ?? null;
  const grade = lifeLicenseGrade(level);
  const perks = getSkillPerks(skill, level);
  const mastered = level >= LIFE_MAX_LEVEL;
  const signName = profile.nickname.trim() || '모험가';

  useLayoutEffect(() => {
    const el = signRef.current;
    if (!el) return;
    el.style.transform = 'rotate(-3deg) scale(1)';
    el.style.transform = `rotate(-3deg) scale(${Math.min(1, SIGN_WIDTH / Math.max(1, el.offsetWidth))})`;
  }, [signName, stage.open]);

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
    <div className="ql-root ll-root" ref={rootRef} style={{ ...ledgerRootStyle(), zIndex }} role="dialog" aria-modal="true" aria-label="생활 면허첩">
      <div className={stageClass} ref={stageRef} style={{ '--zoom': zoom } as React.CSSProperties} onPointerDownCapture={focus}>
        <div className="ql-book" ref={bookRef}>
          {/* ── Right page: Concept 5 — perks + 7-step vertical seal ladder ── */}
          <div className="ql-right ql-leaf" inert={!stage.ready}>
            <div className="ql-paper ll-detail">
              <header className="ll-detail-head">
                <div>
                  <span className="ll-kicker">SOLARIS</span>
                  <h2>{LIFE_SKILLS[skill].license}</h2>
                </div>
                <span className={`ll-rank-pill ll-rank-${GRADE_STYLE[grade] ?? 'apprentice'}`}>
                  Lv.{level} · {grade}
                </span>
              </header>

              <section className={`ll-perks ll-perks-${perks.length}`} aria-label="현재 효과">
                {perks.map((p) => (
                  <div className="ll-perk" key={p.label}>
                    <span>{p.label}</span>
                    <b>{p.value}</b>
                  </div>
                ))}
              </section>

              <ol className="ll-ladder" aria-label="레벨별 효과 및 승급">
                {milestones.map((m) => (
                  <LadderRow key={m.level} m={m} state={m.level <= level ? 'done' : m === next ? 'next' : 'locked'} />
                ))}
              </ol>

              <footer className="ll-footer">
                <div className="ll-footer-sign">
                  <span className="ll-footer-label">서명</span>
                  <span className="ll-sign" ref={signRef}>
                    {signName}
                  </span>
                </div>
                {mastered ? (
                  <div className="ll-footer-status is-master">
                    <span>명장 달성</span>
                    <img src={`${LEDGER_ASSET_DIR}wax.webp`} alt="명장 인장" />
                  </div>
                ) : (
                  <div className="ll-footer-status">
                    <span>다음 승급</span>
                    <b>{nextPromotion ? `Lv.${nextPromotion.level} ${nextPromotion.grade}` : '—'}</b>
                  </div>
                )}
              </footer>

              <button type="button" className="ql-ribbon" aria-label="장부 닫기" onClick={() => void closeBook()}>
                ×
              </button>
            </div>
          </div>

          <div className="ql-hinge" ref={hingeRef}>
            {/* ── Left page: Concept 3 — 3x2 engraved medallion grid ── */}
            <div className="ql-left ql-leaf" inert={!stage.ready}>
              <div className="ql-paper ll-overview">
                <header className="ll-overview-head">
                  <svg className="ll-sunburst" viewBox="0 0 220 70" aria-hidden="true">
                    <g stroke="currentColor" strokeWidth="1" opacity="0.22">
                      {Array.from({ length: 15 }, (_, i) => {
                        const a = Math.PI + (i / 14) * Math.PI;
                        return (
                          <line
                            key={i}
                            x1={110 + Math.cos(a) * 18}
                            y1={64 + Math.sin(a) * 18}
                            x2={110 + Math.cos(a) * (i % 2 ? 78 : 104)}
                            y2={64 + Math.sin(a) * (i % 2 ? 48 : 62)}
                          />
                        );
                      })}
                    </g>
                  </svg>
                  <span className="ll-kicker">SOLARIS</span>
                  <h1>생활 면허</h1>
                </header>

                <div className="ll-grid" role="group" aria-label="생활 면허 선택">
                  {LIFE_SKILL_IDS.map((id) => {
                    const lic = licenses[id];
                    const g = lifeLicenseGrade(lic.level);
                    const maxed = lic.level >= LIFE_MAX_LEVEL;
                    const max = maxLifeExpForLevel(lic.level);
                    const pct = maxed ? 100 : Math.min(100, (lic.exp / Math.max(1, max)) * 100);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`ll-medallion${id === skill ? ' is-active' : ''}`}
                        aria-pressed={id === skill}
                        onClick={() => void pick(id)}
                      >
                        <span className="ll-med-title">{LIFE_SKILLS[id].name}</span>
                        <span className={`ll-med-ring ll-med-${GRADE_STYLE[g] ?? 'apprentice'}`}>
                          <img src={`./assets/ui/my-info/${id}.webp`} alt="" draggable={false} />
                          <b className="ll-med-lv">Lv.{lic.level}</b>
                        </span>
                        <span className="ll-med-ribbon">{g}</span>
                        <span className="ll-med-exp">
                          <span className="ll-med-track" aria-hidden="true">
                            <span style={{ width: `${pct}%` }} />
                          </span>
                          <small>{maxed ? 'MAX' : `${lic.exp.toLocaleString()} / ${max.toLocaleString()}`}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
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
