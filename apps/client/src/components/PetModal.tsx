import React, { useEffect, useRef, useState } from 'react';
import { Check, Heart, HeartHandshake, PawPrint, Pencil, X } from 'lucide-react';
import { messageOf } from '../network/api';
import { MAX_OWNED_PETS, PET_COLOR_IDS, PET_NAME_MAX_LEN, PET_SPECIES, sanitizePetName, type OwnedPet } from '@moratorium/shared';
import { pictureUrl } from '../game/pictures';
import { PET_COLS, PET_SHEETS } from '../game/petSprites';
import { useDialogFocus } from './useDialogFocus';
import { useDraggableWindow } from './useDraggableWindow';

interface Props {
  pets: readonly OwnedPet[];
  onRename: (petId: string, name: string) => Promise<void>;
  onRelease: (petId: string) => Promise<void>;
  onClose: () => void;
}

/** A click keeps the smile this long, whatever the pointer does. */
const PET_SMILE_MS = 1200;

/**
 * The pet in dots, straight from its sheet: the ribboned frame. It smiles while pointed at; a click (or a tap) is a
 * pat: a little hop and a heart, and the smile stays for a moment even if the pointer leaves. Clicking again pats
 * again, it never turns the smile off.
 */
const PetPicture: React.FC<{ pet: OwnedPet }> = ({ pet }) => {
  const [hover, setHover] = useState(false);
  const [pats, setPats] = useState(0);
  const [patted, setPatted] = useState(false);
  useEffect(() => {
    if (!pats) return;
    setPatted(true);
    const t = window.setTimeout(() => setPatted(false), PET_SMILE_MS);
    return () => window.clearTimeout(t);
  }, [pats]);
  const smile = hover || patted;
  const sheet = PET_SHEETS[pet.species];
  const col = smile ? PET_COLS.ribbonHappy : PET_COLS.ribbonIdle;
  const row = Math.max(0, PET_COLOR_IDS.indexOf(pet.color));
  const rows = PET_COLOR_IDS.length;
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
        key={pats}
        className={`pm-sprite${pats ? ' is-patted' : ''}`}
        style={{
          aspectRatio: `${sheet.w} / ${sheet.h}`,
          backgroundImage: `url("${pictureUrl(sheet.src)}")`,
          backgroundSize: `${sheet.cols * 100}% ${rows * 100}%`,
          backgroundPosition: `${(col / (sheet.cols - 1)) * 100}% ${(row / Math.max(1, rows - 1)) * 100}%`,
        }}
      />
      {patted && <Heart key={`h${pats}`} className="pm-heart" aria-hidden />}
    </button>
  );
};

/** 펫 (F): the pet that follows the player (docs/40-pets.md). Rename it, or let it go. */
export const PetModal: React.FC<Props> = ({ pets, onRename, onRelease, onClose }) => {
  const win = useDraggableWindow(onClose);
  useDialogFocus(win.panelRef);
  const pet = pets[0] ?? null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Another pet (or none): start over.
  useEffect(() => {
    setEditing(false);
    setConfirming(false);
    setMessage('');
  }, [pet?.id]);
  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const run = async (work: () => Promise<void>, done: string) => {
    if (busy) return;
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

  const species = pet ? PET_SPECIES[pet.species] : null;
  const color = pet && species ? species.colors[pet.color] : null;
  return (
    <div className="pm-scrim" style={{ zIndex: win.zIndex }}>
      <div className="pm-window ui-panel" ref={win.panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="펫" style={win.style} onPointerDownCapture={win.focus}>
        <header className={`pm-head${win.dragging ? ' is-dragging' : ''}`} onPointerDown={win.onHeaderPointerDown}>
          <PawPrint aria-hidden />
          <h2>펫</h2>
          <span className="pm-slots" aria-label={`펫 칸 ${pets.length}/${MAX_OWNED_PETS}`}>{pets.length}/{MAX_OWNED_PETS}</span>
          <button type="button" className="pm-close" onClick={onClose} aria-label="닫기"><X /></button>
        </header>

        {!pet || !species || !color ? (
          <div className="pm-empty">
            <div className="pm-empty-mark" aria-hidden><PawPrint /></div>
            <p className="pm-empty-title">아직 함께하는 펫이 없어요</p>
            <p className="pm-empty-hint"><b>벌목장</b>에서 깡충대는 <b>야생 다람쥐</b>를 찾아 클릭하거나 <kbd>Z</kbd>로 길들여 보세요.</p>
          </div>
        ) : (
          <div className="pm-body">
            <PetPicture pet={pet} />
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
                    disabled={busy}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') return;
                      // Closes the name field, not the window.
                      e.preventDefault();
                      setEditing(false);
                    }}
                  />
                  <button type="submit" className="ui-btn-main pm-btn" disabled={busy}><Check aria-hidden />저장</button>
                </form>
              ) : (
                <div className="pm-name">
                  <h3>{pet.name}</h3>
                  <button
                    type="button"
                    className="pm-icon-btn"
                    aria-label="이름 바꾸기"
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
              </p>
              <p className="pm-since">{new Date(pet.tamedAt).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}부터 함께해요</p>
              <p className="pm-note">곁에서 따라다녀요. 광산·벌목장에서 채집할 때 곁에서 몸통 박치기로 조금씩 도와줘요.</p>
              <div className="pm-actions">
                {confirming ? (
                  <>
                    <span className="pm-ask">정말 {pet.name}{'을(를)'} 보내줄까요? 다시 데려올 수 없어요.</span>
                    <button type="button" className="ui-btn-sub pm-btn" disabled={busy} onClick={() => setConfirming(false)}>취소</button>
                    <button type="button" className="ui-btn-main pm-btn pm-danger" disabled={busy} onClick={() => void run(() => onRelease(pet.id), '')}>보내주기</button>
                  </>
                ) : (
                  <button type="button" className="ui-btn-sub pm-btn" disabled={busy || editing} onClick={() => setConfirming(true)}>
                    <HeartHandshake aria-hidden />보내주기
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
        {message && <p className="pm-message" role="status">{message}</p>}
      </div>
    </div>
  );
};
