import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Cookie, Heart, HeartHandshake, PawPrint, Pencil, X } from 'lucide-react';
import { messageOf } from '../network/api';
import {
  MAX_OWNED_PETS, PET_BOND_MAX_LEVEL, PET_COLOR_IDS, PET_FAVORITE_BOND_MULTIPLIER, PET_FULLNESS_MAX, PET_NAME_MAX_LEN, PET_SPECIES,
  PET_TEMPERAMENTS, evaluatePetFullness, isPetFavoriteFood, petStrokeWaitMs, maxPetBondExp, sanitizePetName,
  type OwnedPet, type PetFoodDef,
} from '@moratorium/shared';
import { pictureUrl } from '../game/pictures';
import { petRow, PET_COLS, PET_SHEETS } from '../game/petSprites';
import { ItemIcon } from './ItemIcon';
import { useDialogFocus } from './useDialogFocus';
import { useScopeIsTop } from './windowStack';
import { useDraggableWindow } from './useDraggableWindow';

/** What one feeding did, for the little cheer in the window. */
export interface PetFeedShown {
  gained: number;
  bondGained: number;
  leveledUp: boolean;
  bondLevel: number;
}

interface Props {
  pets: readonly OwnedPet[];
  /** Foods the character has (shared ownedPetFoods), in the order to show. */
  foods: ReadonlyArray<{ food: PetFoodDef; qty: number }>;
  onFollow: (petId: string) => Promise<void>;
  onFeed: (petId: string, foodId: string) => Promise<PetFeedShown>;
  onRename: (petId: string, name: string) => Promise<void>;
  onRelease: (petId: string) => Promise<void>;
  /** The food list of the following pet opened or closed: a foodie in the field comes running. */
  onFoodShown: (shown: boolean) => void;
  onClose: () => void;
}

/** A click keeps the smile this long, whatever the pointer does. */
const PET_SMILE_MS = 1200;
/** Fullness is shown again this often; only the display, the pet is never changed by it. */
const PET_VIEW_TICK_MS = 5000;
/** The joy after feeding (three hops and hearts), and how long its line stays. */
const PET_FED_MS = 1500;
const PET_FED_NOTE_MS = 2600;

/** Local calendar days together (1 on the day the pet was tamed). */
function daysTogether(tamedAt: number, nowMs: number): number {
  if (!(tamedAt > 0)) return 1;
  const s = new Date(tamedAt);
  const c = new Date(nowMs);
  const startMidnight = new Date(s.getFullYear(), s.getMonth(), s.getDate()).getTime();
  const curMidnight = new Date(c.getFullYear(), c.getMonth(), c.getDate()).getTime();
  return Math.max(1, Math.round((curMidnight - startMidnight) / 86_400_000) + 1);
}

/**
 * The pet in dots, straight from its sheet: the ribboned frame. It smiles while pointed at; a click (or a tap) is a
 * pat: a little hop and a heart, and the smile stays for a moment even if the pointer leaves. Clicking again pats
 * again, it never turns the smile off.
 */
const PetPicture: React.FC<{ pet: OwnedPet; hungry: boolean; fed: number }> = ({ pet, hungry, fed }) => {
  const [hover, setHover] = useState(false);
  const [joy, setJoy] = useState(false);
  useEffect(() => {
    if (!fed) return;
    setJoy(true);
    const t = window.setTimeout(() => setJoy(false), PET_FED_MS);
    return () => window.clearTimeout(t);
  }, [fed]);
  const [pats, setPats] = useState(0);
  const [patted, setPatted] = useState(false);
  useEffect(() => {
    if (!pats) return;
    setPatted(true);
    const t = window.setTimeout(() => setPatted(false), PET_SMILE_MS);
    return () => window.clearTimeout(t);
  }, [pats]);
  const smile = hover || patted || joy;
  const sheet = PET_SHEETS[pet.species];
  const col = smile ? PET_COLS.ribbonHappy : PET_COLS.ribbonIdle;
  const row = petRow(pet.species, pet.color);
  const rows = PET_COLOR_IDS.length;
  const image = `url("${pictureUrl(sheet.src)}")`;
  const size = `${sheet.cols * 100}% ${rows * 100}%`;
  const position = `${(col / (sheet.cols - 1)) * 100}% ${(row / Math.max(1, rows - 1)) * 100}%`;
  return (
    <button
      type="button"
      className="pm-picture"
      aria-label={`${pet.name} 쓰다듬기`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(false)}
      onClick={() => setPats((n) => n + 1)}
    >
      <span
        key={`${pats}/${fed}`}
        className={`pm-sprite${joy ? ' is-fed' : pats ? ' is-patted' : ''}${hungry ? ' is-hungry' : ''}`}
        style={{
          aspectRatio: `${sheet.w} / ${sheet.h}`,
          backgroundImage: image,
          backgroundSize: size,
          backgroundPosition: position,
          // The hungry shade (::after) is cut to the pet's own outline with the same frame as a mask.
          ['--pm-sheet' as string]: image,
          ['--pm-sheet-size' as string]: size,
          ['--pm-sheet-pos' as string]: position,
        }}
      />
      {patted && !joy && <Heart key={`h${pats}`} className="pm-heart" aria-hidden />}
      {joy && [0, 1, 2, 3].map((i) => <Heart key={`f${fed}/${i}`} className={`pm-heart pm-fed-heart is-${i}`} aria-hidden />)}
    </button>
  );
};

/** When the pet may be stroked again, in words. */
function strokeText(waitMs: number, following: boolean): string {
  if (waitMs <= 0) return following ? '지금 가능 · 필드에서 펫을 눌러 주세요' : '동행하면 가능';
  const min = Math.ceil(waitMs / 60_000);
  return `${min >= 60 ? `${Math.floor(min / 60)}시간 ` : ''}${min % 60 ? `${min % 60}분 ` : ''}뒤`;
}

/** 펫 (F): the pet that follows the player (docs/40-pets.md). Rename it, or let it go. */
/** A bar with its label and value. `ratio` 0..1. */
const PetBar: React.FC<{ kind: 'bond' | 'full'; label: React.ReactNode; value: React.ReactNode; ratio: number; low?: boolean }> = ({ kind, label, value, ratio, low }) => (
  <div className={`pm-stat pm-stat-${kind}${low ? ' is-low' : ''}`}>
    <div className="pm-stat-row">
      <span className="pm-stat-label">{label}</span>
      <span className="pm-stat-value">{value}</span>
    </div>
    <div className="pm-bar" role="presentation"><i style={{ width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }} /></div>
  </div>
);

export const PetModal: React.FC<Props> = ({ pets, foods, onFollow, onFeed, onRename, onRelease, onFoodShown, onClose }) => {
  const win = useDraggableWindow(onClose);
  useDialogFocus(win.panelRef);
  const [selected, select] = useState<string | null>(null);
  const pet = pets.find((p) => p.id === selected) ?? null;
  const following = !!pet && pets[0]?.id === pet.id;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const feedBtnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLElement | null>(null);
  const [popPos, setPopPos] = useState<{ left: number; top: number } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [foodsOpen, setFoodsOpen] = useState(false);
  const [feeding, setFeeding] = useState(false);
  /** Counts feedings, so the joy starts over with each. */
  const [fedSeq, setFedSeq] = useState(0);
  const [fedNote, setFedNote] = useState<string | null>(null);
  /** One change at a time: feeding, renaming and letting go never overlap. */
  const mutating = busy || feeding;
  const isTop = useScopeIsTop();

  // Display only: fullness falls on its own, so it is worked out again now and then. The pet itself never changes here.
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), PET_VIEW_TICK_MS);
    return () => window.clearInterval(t);
  }, []);
  // Another pet (or none): start over.
  useEffect(() => {
    setFedNote(null);
    setFedSeq(0);
    setEditing(false);
    setConfirming(false);
    setFoodsOpen(false);
    setMessage('');
  }, [pet?.id]);
  // An open food list closes first on Escape, before the window does (windowStack.tsx leaves a handled key alone).
  // Only while this window is on top: an Escape meant for a window above is not ours.
  useEffect(() => {
    if (!foodsOpen || !isTop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      setFoodsOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [foodsOpen, isTop]);
  // Close only the floating food popover when pressing outside it or the feed button (never closes the modal).
  useEffect(() => {
    if (!foodsOpen) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popRef.current?.contains(target) || feedBtnRef.current?.contains(target)) return;
      setFoodsOpen(false);
    };
    window.addEventListener('pointerdown', onDown, true);
    return () => window.removeEventListener('pointerdown', onDown, true);
  }, [foodsOpen]);
  useEffect(() => {
    if (!fedNote) return;
    const t = window.setTimeout(() => setFedNote(null), PET_FED_NOTE_MS);
    return () => window.clearTimeout(t);
  }, [fedNote, fedSeq]);
  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const run = async (work: () => Promise<void>, done: string) => {
    if (busy || feeding) return;
    setBusy(true);
    setMessage('');
    try {
      await work();
      setMessage(done);
    } catch (err) {
      setMessage(messageOf(err));
    }
    setBusy(false);
  };

  const save = () => {
    if (!pet) return;
    const name = sanitizePetName(draft);
    if (!name) return setMessage(`이름은 1~${PET_NAME_MAX_LEN}자로 지어 주세요.`);
    if (name === pet.name) return setEditing(false);
    void run(async () => {
      await onRename(pet.id, name);
      setEditing(false);
    }, '이름을 바꿨어요.');
  };

  const feed = async (food: PetFoodDef) => {
    if (!pet || mutating) return;
    setFeeding(true);
    setMessage('');
    try {
      const out = await onFeed(pet.id, food.id);
      setNowMs(Date.now());
      setFedSeq((n) => n + 1);
      const wasMaxBond = pet.bondLevel >= PET_BOND_MAX_LEVEL;
      const bits = [`포만도 +${out.gained}`];
      if (!wasMaxBond && out.bondGained > 0) bits.push(`친밀도 +${out.bondGained}`);
      if (out.leveledUp) bits.push(`레벨 업! Lv.${out.bondLevel}`);
      const loved = !wasMaxBond && isPetFavoriteFood(pet.species, food.id) ? ` (좋아하는 먹이 ×${PET_FAVORITE_BOND_MULTIPLIER})` : '';
      setFedNote(`${food.name} 냠냠!${loved} ${bits.join(' · ')}`);
      // Full now: nothing more to choose.
      if (out.gained > 0 && evaluatePetFullness(pet, Date.now()).fullness + out.gained >= PET_FULLNESS_MAX) setFoodsOpen(false);
    } catch (err) {
      setMessage(err instanceof Error && err.message === 'busy' ? '저장하는 중이에요. 잠시 후 다시 먹여 주세요.' : messageOf(err));
    }
    setFeeding(false);
  };

  const species = pet ? PET_SPECIES[pet.species] : null;
  const color = pet && species ? species.colors[pet.color] : null;
  const full = pet ? evaluatePetFullness(pet, nowMs) : null;
  const isFull = !!full && full.fullness >= PET_FULLNESS_MAX;
  const bondMax = pet ? maxPetBondExp(pet.bondLevel) : 0;
  const atTopBond = !!pet && pet.bondLevel >= PET_BOND_MAX_LEVEL;
  const popOpen = Boolean(pet && foodsOpen && !isFull && !confirming);

  const foodShown = popOpen && following;
  useEffect(() => {
    if (!foodShown) return;
    onFoodShown(true);
    return () => onFoodShown(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the callback is new on every render; only opening counts
  }, [foodShown]);

  useLayoutEffect(() => {
    if (!popOpen) {
      setPopPos(null);
      return;
    }
    const update = () => {
      const btn = feedBtnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const popW = popRef.current?.offsetWidth ?? 248;
      const popH = popRef.current?.offsetHeight ?? 120;
      const left = Math.max(8, Math.min(rect.right + 8, window.innerWidth - popW - 8));
      const top = Math.max(8, Math.min(rect.top, window.innerHeight - popH - 8));
      setPopPos((prev) => (prev && prev.left === left && prev.top === top ? prev : { left, top }));
    };
    update();
    const panelEl = win.panelRef.current;
    window.addEventListener('resize', update);
    panelEl?.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('resize', update);
      panelEl?.removeEventListener('scroll', update);
    };
  }, [popOpen, foods.length, win.style.transform, win.panelRef]);
  return (
    <div className="pm-scrim" style={{ zIndex: win.zIndex }}>
      <div className="pm-window ui-panel" ref={win.panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="펫" style={win.style} onPointerDownCapture={win.focus}>
        <header className={`pm-head${win.dragging ? ' is-dragging' : ''}`} onPointerDown={win.onHeaderPointerDown}>
          {pet ? <button type="button" className="pm-close pm-back" aria-label="펫 목록" disabled={mutating}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => select(null)}><ChevronRight /></button> : <PawPrint aria-hidden />}
          <h2>펫</h2>
          {pet && <button className="ui-btn-sub pm-btn" type="button" disabled={following || mutating}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => void run(() => onFollow(pet.id), '')}>
            {following ? '동행 중' : '동행하기'}
          </button>}
          <span className="pm-slots" aria-label={`펫 칸 ${pets.length}/${MAX_OWNED_PETS}`}>{pets.length}/{MAX_OWNED_PETS}</span>
          <button type="button" className="pm-close" onClick={onClose} aria-label="닫기"><X /></button>
        </header>

        {!pet || !species || !color || !full ? (
          <div className="pm-roster">
            {Array.from({ length: MAX_OWNED_PETS }, (_, i) => {
              const entry = pets[i];
              if (!entry) return <div key={i} className="pm-card pm-vacant"><PawPrint aria-hidden />빈 칸</div>;
              const sheet = PET_SHEETS[entry.species];
              return (
                <button type="button" key={entry.id} className="pm-card" onClick={() => select(entry.id)}>
                  <span className={i === 0 ? 'pm-following' : ''}>{i === 0 ? '동행 중' : PET_SPECIES[entry.species].name}</span>
                  <i aria-hidden style={{
                    backgroundImage: `url("${pictureUrl(sheet.src)}")`,
                    backgroundSize: `${sheet.cols * 100}% ${PET_COLOR_IDS.length * 100}%`,
                    backgroundPositionY: `${100 * petRow(entry.species, entry.color) / (PET_COLOR_IDS.length - 1)}%`,
                  }} />
                  <strong>{entry.name}</strong>
                  <small>친밀도 Lv.{entry.bondLevel}</small>
                </button>
              );
            })}
            {!pets.length && <p>필드에서 야생 동물을 클릭하거나 가까이 다가가 <kbd>Z</kbd>를 눌러 보세요.</p>}
          </div>
        ) : (
          <div className="pm-body">
            <PetPicture pet={pet} hungry={full.hungry} fed={fedSeq} />
            <section className="pm-info">
              {editing ? (
                <form
                  className="pm-rename"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save();
                  }}
                >
                  <input
                    ref={inputRef}
                    value={draft}
                    maxLength={PET_NAME_MAX_LEN * 2}
                    aria-label="펫 이름"
                    disabled={mutating}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') return;
                      // Closes the name field, not the window.
                      e.preventDefault();
                      setEditing(false);
                    }}
                  />
                  <button type="submit" className="ui-btn-main pm-btn" disabled={mutating}><Check aria-hidden />저장</button>
                </form>
              ) : (
                <div className="pm-name">
                  <h3>{pet.name}</h3>
                  <button
                    type="button"
                    className="pm-icon-btn"
                    aria-label="이름 바꾸기"
                    disabled={mutating}
                    onClick={() => {
                      setDraft(pet.name);
                      setConfirming(false);
                      setMessage('');
                      setEditing(true);
                    }}
                  >
                    <Pencil />
                  </button>
                </div>
              )}
              <p className="pm-badges">
                <span className="pm-badge">{species.name}</span>
                <span className="pm-badge"><i style={{ background: color.hex }} aria-hidden />{color.name}</span>
                <span className="pm-badge pm-temper">{PET_TEMPERAMENTS[pet.temperament].name}</span>
              </p>
              <p className="pm-temper-note">{PET_TEMPERAMENTS[pet.temperament].effect}<br />{PET_TEMPERAMENTS[pet.temperament].habit}</p>
              <div className="pm-stats">
                <PetBar
                  kind="bond"
                  label={<>친밀도 <b>Lv.{pet.bondLevel}</b></>}
                  value={atTopBond ? 'MAX' : `${pet.bondExp} / ${bondMax}`}
                  ratio={atTopBond ? 1 : pet.bondExp / Math.max(1, bondMax)}
                />
                <PetBar
                  kind="full"
                  label={<>포만도{full.hungry && <span className="pm-hungry-badge">배고픔</span>}</>}
                  value={`${full.fullness} / ${PET_FULLNESS_MAX}`}
                  ratio={full.fullness / PET_FULLNESS_MAX}
                  low={full.hungry}
                />
              </div>
              <p className="pm-since">쓰다듬기 {strokeText(petStrokeWaitMs(pet, nowMs), following)}</p>
              <p className="pm-since">함께한지 {daysTogether(pet.tamedAt, nowMs)}일 째</p>
              <div className="pm-actions">
                {!confirming && (
                  <button
                    ref={feedBtnRef}
                    type="button"
                    className="ui-btn-main pm-btn pm-feed-btn"
                    aria-expanded={foodsOpen}
                    aria-controls="pm-foods"
                    disabled={isFull || mutating}
                    title={isFull ? '배가 불러서 더 먹지 않아요.' : undefined}
                    onClick={() => setFoodsOpen((o) => !o)}
                  >
                    <Cookie aria-hidden />{isFull ? '배불러요' : '먹이주기'}
                    {!isFull && <ChevronRight aria-hidden className={`pm-chevron${foodsOpen ? ' is-open' : ''}`} />}
                  </button>
                )}
                {confirming ? (
                  <>
                    <span className="pm-ask">정말 {pet.name}{'을(를)'} 보내줄까요? 다시 데려올 수 없어요.</span>
                    <button type="button" className="ui-btn-sub pm-btn" disabled={mutating} onClick={() => setConfirming(false)}>취소</button>
                    <button type="button" className="ui-btn-main pm-btn pm-danger" disabled={mutating} onClick={() => void run(() => onRelease(pet.id), '')}>보내주기</button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ui-btn-sub pm-btn"
                    disabled={mutating || editing}
                    onClick={() => {
                      // The food list goes away with the question: nothing to feed a pet about to leave.
                      setFoodsOpen(false);
                      setConfirming(true);
                    }}
                  >
                    <HeartHandshake aria-hidden />보내주기
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
        {fedNote && <p key={fedSeq} className="pm-fed-note" role="status">{fedNote}</p>}
        {message && <p className="pm-message" role="status">{message}</p>}
      </div>
      {popOpen && (
        <section
          id="pm-foods"
          ref={popRef}
          className="pm-foods-pop ui-panel"
          aria-label="먹이 고르기"
          style={popPos ? { left: `${popPos.left}px`, top: `${popPos.top}px` } : { visibility: 'hidden' }}
          onPointerDownCapture={win.focus}
        >
          {foods.length === 0 ? (
            <p className="pm-foods-empty">먹일 음식이 없어요.</p>
          ) : (
            <ul className="pm-foods-grid">
              {foods.map(({ food, qty }) => {
                const loved = pet && isPetFavoriteFood(pet.species, food.id) ? ` · 좋아하는 먹이 (친밀도 ×${PET_FAVORITE_BOND_MULTIPLIER})` : '';
                return (
                  <li key={food.id}>
                    <button
                      type="button"
                      className="pm-food-tile"
                      disabled={mutating}
                      title={`${food.name} (${qty}개 · 포만도 +${food.fullness})${loved}`}
                      aria-label={`${food.name} ${qty}개, 포만도 +${food.fullness}${loved}`}
                      onClick={() => void feed(food)}
                    >
                      <ItemIcon id={food.iconId} size={30} className="pm-food-icon" fallback={<Cookie aria-hidden />} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
