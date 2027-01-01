import React, { useEffect, useState } from 'react';
import { Pencil, X, Swords, Shield, Heart, Droplet, Sparkle, Sparkles } from 'lucide-react';
import type { CharacterProfile, EquipSlot, LifeSkillId, StatBreakdown, StatKey, StatSource } from '@moratorium/shared';
import {
  EQUIP_SLOTS, LIFE_MAX_LEVEL, LIFE_SKILLS, LIFE_SKILL_IDS, RARITY_META, SET_PIECE_COUNT, SLOT_DEFS, STARTER_CLASSES,
  bestGatherNodeChance, computeCombatPower, computeEquippedBonus, computeStatBreakdown, farmingBonusHarvestChance, farmingSeedDiscountRate,
  gatherPowerForLifeLevel, getEffectiveItemStats,
  getLifeLicenses, lifeLicenseGrade, maxLifeExpForLevel, rareCatchChance,
} from '@moratorium/shared';
import { useCustomArt } from '../game/customArt';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { GearIcon } from './GameIcon';
import { Laurel, Rosette } from './Rosette';
import { useDialogFocus } from './useDialogFocus';
import { useDraggableWindow } from './useDraggableWindow';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onEdit: () => void;
  /** Opens the 생활 면허첩 on one licence. Without it the stubs are not buttons. */
  onOpenLicense?: (skill: LifeSkillId) => void;
}

const STAT_META: Record<StatKey, { label: string; icon: React.ReactNode; percent?: boolean }> = {
  atk: { label: '공격력', icon: <Swords /> },
  hp: { label: '최대 HP', icon: <Heart /> },
  def: { label: '방어력', icon: <Shield /> },
  mp: { label: '최대 MP', icon: <Droplet /> },
  critRate: { label: '치명타 확률', icon: <Sparkle />, percent: true },
  critDamage: { label: '치명타 피해', icon: <Sparkles />, percent: true },
};

/** Register columns: where a stat comes from. Everything that is not class, level or gear is "그 외". */
const STAT_COLUMNS: { label: string; sources: StatSource[] }[] = [
  { label: '기본', sources: ['base', 'level'] },
  { label: '장비', sources: ['gear'] },
  { label: '세트', sources: ['set'] },
  { label: '그 외', sources: ['advancement', 'look', 'food'] },
];
const SOURCE_LABEL: Record<StatSource, string> = {
  base: '직업', level: '레벨', advancement: '전직', look: '기본 무기·의상', gear: '장비', set: '세트', food: '음식',
};

const percent = (chance: number) => `${(chance * 100).toFixed(1)}%`;

/** What the level of a licence does right now. */
const LICENSE_EFFECT: Record<LifeSkillId, (level: number) => string> = {
  mining: (lv) => `채굴력 ${gatherPowerForLifeLevel(lv)} · 석영맥 ${percent(bestGatherNodeChance('mining', lv))}`,
  logging: (lv) => `벌목력 ${gatherPowerForLifeLevel(lv)} · 고목 ${percent(bestGatherNodeChance('logging', lv))}`,
  farming: (lv) => `풍작 ${percent(farmingBonusHarvestChance(lv))} · 씨앗 -${Math.round(farmingSeedDiscountRate(lv) * 100)}%`,
  fishing: (lv) => `희귀 이상 ${percent(rareCatchChance(lv))}`,
  ranching: () => '레벨 효과 준비 중',
  cooking: () => '레벨 효과 준비 중',
};

const statText = (key: StatKey, value: number) => `${value.toLocaleString()}${STAT_META[key].percent ? '%' : ''}`;

const StatRegister: React.FC<{ stats: StatBreakdown[] }> = ({ stats }) => {
  const [open, setOpen] = useState<StatKey | null>(null);
  const shown = stats.find((s) => s.key === open);
  return (
  <section aria-label="능력치">
  <table className="mi-stats">
    <thead>
      <tr>
        <th scope="col">능력</th>
        {STAT_COLUMNS.map((c) => <th scope="col" key={c.label}>{c.label}</th>)}
        <th scope="col">합계</th>
      </tr>
    </thead>
    <tbody>
      {stats.map((s) => (
        <tr key={s.key} className={open === s.key ? 'is-open' : undefined} onClick={() => setOpen(open === s.key ? null : s.key)}>
          <th scope="row"><button type="button" aria-expanded={open === s.key}>{STAT_META[s.key].icon}{STAT_META[s.key].label}</button></th>
          {STAT_COLUMNS.map((c, i) => {
            const parts = s.parts.filter((p) => c.sources.includes(p.source));
            const sum = Math.round(parts.reduce((n, p) => n + p.value, 0) * 10) / 10;
            return (
              <td key={c.label}>
                {sum === 0 ? <i>–</i> : `${i > 0 ? '+' : ''}${statText(s.key, sum)}`}
              </td>
            );
          })}
          <td>
            <b>{statText(s.key, s.total)}</b>
            {s.capped && <em>최대</em>}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
  <p className="mi-stats-note" aria-live="polite">
    {shown
      ? <><b>{STAT_META[shown.key].label}</b> {shown.parts.map((p) => `${SOURCE_LABEL[p.source]} ${statText(shown.key, p.value)}`).join(' + ')}{shown.capped && ' (장비로 올릴 수 있는 최대치)'}</>
      : '능력을 누르면 어디서 얻은 수치인지 자세히 나와요.'}
  </p>
  </section>
  );
};

const itemStatText = (s: { atk?: number; def?: number; hp?: number; critRate?: number; critDamage?: number }) =>
  [
    s.atk && `공격력 +${s.atk}`,
    s.def && `방어력 +${s.def}`,
    s.hp && `HP +${s.hp}`,
    s.critRate && `치명타 확률 +${s.critRate}%`,
    s.critDamage && `치명타 피해 +${s.critDamage}%`,
  ].filter(Boolean).join(' · ');

const GearRegister: React.FC<{ profile: CharacterProfile }> = ({ profile }) => {
  const [slot, setSlot] = useState<EquipSlot | null>(null);
  const item = slot ? profile.equippedGear?.[slot] : null;
  const { activeSets } = computeEquippedBonus(profile.equippedGear, profile.level);
  const sets = activeSets.filter((s) => s.has2);
  return (
    <section className="mi-gear mi-notch" aria-label="장착 장비">
      <div className="mi-gear-row">
        {EQUIP_SLOTS.map((s) => {
          const it = profile.equippedGear?.[s];
          const label = it ? `${SLOT_DEFS[s].label} · ${it.name} +${it.enhanceLevel}` : `${SLOT_DEFS[s].label} · 비어 있음`;
          return (
            <button
              key={s}
              type="button"
              disabled={!it}
              aria-pressed={slot === s}
              aria-label={label}
              title={label}
              onClick={() => setSlot(slot === s ? null : s)}
            >
              <GearIcon slot={s} itemName={it?.name} className="mi-gear-icon" />
              {it && it.enhanceLevel > 0 && <span>+{it.enhanceLevel}</span>}
              {it && <i style={{ background: RARITY_META[it.rarity].color }} />}
            </button>
          );
        })}
      </div>
      <div className="mi-gear-detail" aria-live="polite">
        {item ? (
          <>
            <p><b>{item.name} +{item.enhanceLevel}</b> {RARITY_META[item.rarity].label} · 합계 {itemStatText(getEffectiveItemStats(item))}</p>
            <p>
              {item.affixes?.length
                ? <>합계에 든 추가 능력: {item.affixes.map((a, i) => <React.Fragment key={i}>{i > 0 && ' / '}<b>{a.label}</b> {itemStatText(a)}</React.Fragment>)}</>
                : '추가 능력이 없는 장비예요.'}
            </p>
          </>
        ) : sets.length ? (
          sets.slice(0, 2).map((s) => (
            <p key={s.set.id}>
              <b>{s.set.name} {s.count}/{SET_PIECE_COUNT}</b> {s.set.bonus2.summary}{s.has4 && ` · ${s.set.bonus4.summary}`}
            </p>
          ))
        ) : (
          <p>장비를 누르면 추가 능력까지 볼 수 있어요. 같은 세트를 2개 입으면 세트 효과가 붙어요.</p>
        )}
      </div>
    </section>
  );
};

const LicenseStub: React.FC<{ skill: LifeSkillId; level: number; exp: number; onOpen?: (skill: LifeSkillId) => void }> = ({ skill, level, exp, onOpen }) => {
  const maxed = level >= LIFE_MAX_LEVEL;
  const max = maxLifeExpForLevel(level);
  const pct = maxed ? 100 : Math.min(100, (exp / max) * 100);
  // A button holds only phrasing content, so the stub is a button-role div that also answers Enter and Space.
  const open = onOpen
    ? {
        role: 'button',
        tabIndex: 0,
        title: `${LIFE_SKILLS[skill].license} 면허첩 열기`,
        onClick: () => onOpen(skill),
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          onOpen(skill);
        },
      }
    : {};
  return (
    <li className="mi-stub">
      <div className={`mi-stub-paper${onOpen ? ' is-link' : ''}`} {...open}>
        <img src={`./assets/ui/my-info/${skill}.webp`} alt="" draggable={false} />
        <div className="mi-stub-body">
          <span className="mi-stub-no">생활 면허 {String(LIFE_SKILL_IDS.indexOf(skill) + 1).padStart(2, '0')}</span>
          <h4>{LIFE_SKILLS[skill].license}</h4>
          <span className="mi-stub-lv">Lv.{level}</span>
          <span className="mi-stub-effect">{LICENSE_EFFECT[skill](level)}</span>
          <div className="mi-stub-gauge">
            <div className="mi-ruler" role="progressbar" aria-label={`${LIFE_SKILLS[skill].name} 경험치`} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${pct}%` }} />
            </div>
            <span className="mi-stub-exp">{maxed ? '최고 레벨' : `${exp.toLocaleString()} / ${max.toLocaleString()}`}</span>
          </div>
        </div>
        <span className="mi-stamp">{lifeLicenseGrade(level)}</span>
      </div>
    </li>
  );
};

/** 내 정보: the character's licence card (docs/28-my-info.md). */
export const MyInfoModal: React.FC<Props> = ({ profile, onClose, onEdit, onOpenLicense }) => {
  const win = useDraggableWindow(onClose);
  useDialogFocus(win.panelRef);
  const art = useCustomArt();
  const [face, setFace] = useState<'photo' | 'character'>('photo');
  // Redraw once when the food buff runs out.
  const [, redraw] = useState(0);
  const buffEndsAt = profile.activeBuff?.expiresAt ?? 0;
  useEffect(() => {
    const left = buffEndsAt - Date.now();
    if (left <= 0) return;
    const timer = window.setTimeout(() => redraw((n) => n + 1), left + 50);
    return () => window.clearTimeout(timer);
  }, [buffEndsAt]);

  const cls = STARTER_CLASSES[profile.classId];
  const className = profile.advancedClass ?? cls.name;
  const power = computeCombatPower(profile);
  const stats = computeStatBreakdown(profile, { includeBuff: true });
  const licenses = getLifeLicenses(profile);
  const showPhoto = Boolean(art.portrait) && face === 'photo';
  const strip = `P<MORATORIUM<<${profile.nickname}<<${profile.classId.toUpperCase()}<LV${profile.level}<<POWER<${power}`.padEnd(88, '<');

  return (
    <div className="mi-scrim" style={{ zIndex: win.zIndex }}>
      <div className="mi-window" ref={win.panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="내 정보" style={win.style} onPointerDownCapture={win.focus}>
        <header className={`mi-ribbon ${win.dragging ? 'cursor-grabbing' : 'cursor-grab'}`} onPointerDown={win.onHeaderPointerDown}>
          <h2>내 정보</h2>
        </header>
        <button type="button" className="mi-close" onClick={onClose} aria-label="닫기"><X /></button>
        <div className="mi-card mi-notch">
          <div className="mi-page">
            <section className="mi-portrait" aria-label="캐릭터">
              <div className="mi-portrait-frame mi-notch">
                <Rosette className="mi-rosette" />
                {showPhoto ? <img src={art.portrait} alt={`${profile.nickname}의 프사`} draggable={false} /> : <AvatarPreviewCanvas appearance={profile.appearance} scale={5} />}
              </div>
              {art.portrait && (
                <div className="mi-face" role="group" aria-label="보여 줄 그림">
                  <button type="button" aria-pressed={showPhoto} onClick={() => setFace('photo')}>프사</button>
                  <button type="button" aria-pressed={!showPhoto} onClick={() => setFace('character')}>캐릭터</button>
                </div>
              )}
            </section>

            <section className="mi-bearer">
              <div className="mi-name">
                <div>
                  <h3>{profile.nickname}</h3>
                  <p className="mi-class"><span className="mi-notch">{className} <b>Lv.{profile.level}</b></span><i>{profile.title}</i></p>
                  <p className="mi-bio">{profile.bio || '아직 소개를 쓰지 않았어요.'}</p>
                </div>
                <img src="./assets/ui/my-info/seal.webp" alt="" draggable={false} />
              </div>
              <div className="mi-power mi-notch"><Laurel /><span>전투력</span><b>{power.toLocaleString()}</b><Laurel flip /></div>
              <StatRegister stats={stats} />
              <GearRegister profile={profile} />
            </section>

            <ul className="mi-licenses" aria-label="생활 면허">
              {LIFE_SKILL_IDS.map((id) => <LicenseStub key={id} skill={id} level={licenses[id].level} exp={licenses[id].exp} onOpen={onOpenLicense} />)}
            </ul>
          </div>
          <footer className="mi-strip">
            <span aria-hidden="true">{strip}</span>
            <button type="button" onClick={onEdit}><Pencil /> 프로필 편집</button>
          </footer>
        </div>
      </div>
    </div>
  );
};
