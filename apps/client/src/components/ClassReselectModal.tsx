import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Heart, Shield, Sparkles, Wand2 } from 'lucide-react';
import { STARTER_CLASSES, applyClassReselect, withKoreanRo, type CharacterProfile, type StarterClassId } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';

/** Order of the 2026-12-25 line-up as it is announced. */
const CLASS_ORDER: readonly StarterClassId[] = ['knight', 'mage', 'archer', 'healer'];

/** Same pictures as the create screen. */
const CLASS_ICONS: Record<StarterClassId, React.ReactNode> = {
  knight: <Shield className="w-4 h-4" aria-hidden />,
  mage: <Wand2 className="w-4 h-4" aria-hidden />,
  archer: <Sparkles className="w-4 h-4" aria-hidden />,
  healer: <Heart className="w-4 h-4" aria-hidden />,
};

/** What Tab may land on inside the sheet; radios other than the checked one are left out (tabIndex -1). */
const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]';
/** Arrow keys move through the classes like any radio group: right/down to the next, left/up to the one before. */
const ARROW_STEP: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

const KEPT = ['레벨 · 경험치', '장비 · 강화', '골드 · 별조각', '생활 면허 · 퀘스트 · 칭호', '우편 · 사진 · 옷장'];

interface Props {
  profile: CharacterProfile;
  busy: boolean;
  error: string;
  onConfirm: (classId: StarterClassId, applyDefaultLook: boolean) => void;
}

/**
 * The one free class choice after the 2026-12-25 class line-up change (ledger theme, docs/22-theme-2027.md).
 * Shown before the game starts; it cannot be put off, because the old class no longer exists as it was.
 */
export const ClassReselectModal: React.FC<Props> = ({ profile, busy, error, onConfirm }) => {
  const titleId = useId();
  const [picked, setPicked] = useState<StarterClassId>(profile.classId);
  const [applyLook, setApplyLook] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const preview = useMemo(() => applyClassReselect(profile, picked, { applyDefaultLook: applyLook }).appearance, [profile, picked, applyLook]);
  const pickedName = STARTER_CLASSES[picked].name;
  const pickedRo = withKoreanRo(pickedName);
  const sheetRef = useRef<HTMLElement>(null);
  const radioRefs = useRef<Partial<Record<StarterClassId, HTMLButtonElement | null>>>({});
  const decideRef = useRef<HTMLButtonElement>(null);
  /** Leaving the confirm step by its own button: focus goes back to the button that opened it. */
  const refocusDecide = useRef(false);

  const pick = (id: StarterClassId) => {
    if (busy) return;
    setPicked(id);
    setConfirming(false);
  };
  const back = () => {
    if (busy) return;
    refocusDecide.current = true;
    setConfirming(false);
  };

  // The checked class is where the keyboard starts when the sheet opens.
  useEffect(() => {
    radioRefs.current[picked]?.focus();
  }, []);

  useEffect(() => {
    if (confirming || !refocusDecide.current) return;
    refocusDecide.current = false;
    decideRef.current?.focus();
  }, [confirming]);

  // The sheet cannot be put off, so Tab stays inside it, also when focus was lost to the page (a button went away).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      if (e.key === 'Escape' && confirming) {
        e.preventDefault();
        back();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.tabIndex >= 0);
      const active = document.activeElement;
      if (!items.length) {
        e.preventDefault();
        sheet.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!(active instanceof Node) || !sheet.contains(active) || active === sheet) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const onRadioKey = (e: React.KeyboardEvent) => {
    const step = ARROW_STEP[e.key];
    if (!step || busy) return;
    e.preventDefault();
    const n = CLASS_ORDER.length;
    const next = CLASS_ORDER[(CLASS_ORDER.indexOf(picked) + step + n) % n];
    pick(next);
    radioRefs.current[next]?.focus();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[var(--ui-scrim)] p-3" style={{ fontFamily: 'var(--font-ui)' }}>
      <section
        ref={sheetRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="ledger-sheet flex w-[760px] outline-none max-w-full max-h-[94dvh] flex-col overflow-hidden border border-ui-line-strong bg-ui-panel-solid text-ui-text"
      >
        <header className="ledger-head shrink-0 border-b border-ui-line px-5 pb-3 pt-4 sm:px-6">
          <div className="text-[12px] font-bold tracking-[0.14em] text-ui-text-3">직업 개편 안내</div>
          <h2 id={titleId} className="font-editorial mt-1 text-[21px] leading-tight sm:text-[24px]">직업을 한 번 무료로 다시 고를 수 있어요</h2>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          <p className="text-[13px] leading-relaxed text-ui-text-2 sm:text-[14px]">
            직업이 <b className="text-ui-text">기사 · 마녀 · 큐피드 · 봉인 사제</b>로 새로 바뀌었어요. {profile.nickname} 님은 지금 한 번,
            네 직업 가운데 하나를 골라 이어서 할 수 있어요. 고른 뒤에는 다시 바꿀 수 없어요.
          </p>

          <div className="border border-ui-line bg-ui-raised px-3 py-2.5">
            <div className="font-accent text-[13px] text-ui-text">모두 그대로 남아요</div>
            <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ui-text-2 sm:text-[13px]">
              {KEPT.map((k) => (
                <li key={k} className="flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 shrink-0 text-ui-success" aria-hidden />
                  {k}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row">
            <div role="radiogroup" aria-label="직업" onKeyDown={onRadioKey} className="grid flex-1 grid-cols-2 gap-2">
              {CLASS_ORDER.map((id) => {
                const def = STARTER_CLASSES[id];
                const on = picked === id;
                return (
                  <button
                    key={id}
                    ref={(el) => { radioRefs.current[id] = el; }}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on ? 0 : -1}
                    disabled={busy}
                    onClick={() => pick(id)}
                    className={`relative flex min-h-[112px] flex-col items-start gap-1 border p-3 text-left transition-colors ${
                      on ? 'border-ui-text bg-ui-raised-2 shadow-[var(--ui-inner-rule)]' : 'border-ui-line bg-ui-panel-solid hover:bg-ui-hover'
                    }`}
                  >
                    <span className="flex w-full items-center gap-1.5">
                      <span className="text-ui-text">{CLASS_ICONS[id]}</span>
                      <span className="font-editorial text-[16px]">{def.name}</span>
                      {profile.classId === id && (
                        <span className="ml-auto border border-ui-line-strong px-1.5 py-px text-[12px] font-bold text-ui-text-2">지금</span>
                      )}
                    </span>
                    <span className="text-[12px] font-bold text-ui-text-2">{def.role}</span>
                    <span className="text-[12px] leading-snug text-ui-text-3">{def.tagline}</span>
                    {on && <Check className="absolute bottom-2 right-2 h-4 w-4 text-ui-text" aria-hidden />}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 flex-col items-center justify-center gap-1 border border-ui-line bg-ui-sunken px-3 py-2 sm:w-[184px]">
              <AvatarPreviewCanvas appearance={preview} scale={2} state="idle" />
              <div className="font-accent text-[13px]">{pickedName}</div>
              <div className="text-[12px] text-ui-text-3">Lv.{profile.level} · 미리보기</div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 border border-ui-line bg-ui-panel-solid px-3 py-2.5">
            <input
              type="checkbox"
              checked={applyLook}
              disabled={busy}
              onChange={(e) => { setApplyLook(e.target.checked); setConfirming(false); }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--theme-sub)]"
            />
            <span>
              <span className="block text-[13px] font-bold sm:text-[14px]">고른 직업의 기본 무기 · 의상 외형으로 바꾸기</span>
              <span className="block text-[12px] text-ui-text-3">머리 모양 · 피부 · 눈 · 장신구 · 꾸미기 아이템은 그대로예요. 기본 의상과 무기는 옷장에도 추가돼요.</span>
            </span>
          </label>

          {error && <p role="alert" className="text-[13px] font-bold text-ui-danger">{error}</p>}
        </div>

        <footer className="shrink-0 border-t border-ui-line px-5 py-3 sm:px-6">
          {confirming ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <p className="flex-1 text-[13px] font-bold">
                <span className="font-accent">{pickedRo}</span> 정할까요? 다시 바꿀 수 없어요.
              </p>
              <div className="flex gap-2">
                <button type="button" disabled={busy} onClick={back} className="ui-btn-sub flex-1 px-4 py-2.5 text-[14px] sm:flex-none">
                  다시 고르기
                </button>
                <button type="button" autoFocus disabled={busy} onClick={() => onConfirm(picked, applyLook)} className="ui-btn-point flex-1 px-5 py-2.5 text-[14px] sm:flex-none">
                  {busy ? '정하는 중…' : `${pickedRo} 확정`}
                </button>
              </div>
            </div>
          ) : (
            <button ref={decideRef} type="button" disabled={busy} onClick={() => setConfirming(true)} className="ui-btn-sub w-full py-3 text-[14px]">
              {pickedRo} 정하기
            </button>
          )}
        </footer>
      </section>
    </div>
  );
};
