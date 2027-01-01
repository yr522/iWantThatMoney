import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock, Flame, Image as ImageIcon, ImageOff, Keyboard, Mouse, Users } from 'lucide-react';
import { DUNGEON_ZONES, POTION_COOLDOWN_SEC, RAID_BOSS_STAGE, RAID_STAGES, type CharacterProfile, type ChatMessage, type Seat } from '@moratorium/shared';
import { raidPeople, type RaidOutcome, type RaidRun } from '../app/useRaid';
import { HpTrailBar } from '../game/hpTrail';
import { setCutInOn, useCutInOn } from '../game/combatPrefs';
import { COMBAT_KEYS } from '../game/combatKeys';
import { SEAT_ART, type CustomArt } from '../game/customArt';
import type { RaidView } from '../game/forestRaid/raidField';
import type { PracticeHudSnapshot } from '../game/PracticeScene';
import type { Practice3DScene } from '../game/Practice3DScene';
import { PartyPortraitCard, PotionButton } from './CombatHudShared';
import { formatHuntTime } from './HuntStatus';
import { RaidChat } from './RaidChat';
import { PracticeHUD } from './PracticeHUD';
import { RaidResultWindow } from './RaidResultWindow';

interface Props {
  profile: CharacterProfile;
  run: RaidRun;
  snap: PracticeHudSnapshot;
  view: RaidView;
  outcome: RaidOutcome | null;
  says: Record<number, { text: string }>;
  art: Record<string, CustomArt>;
  connected: boolean;
  /** Where leaving leads, e.g. '광장'. */
  outside: string;
  scene: () => Practice3DScene | null;
  chats: ChatMessage[];
  /** `party`: for those who are here, not for the plaza. */
  onChat: (text: string, party: boolean) => void;
  onLeave: () => void;
}

const BOSS_NAME = DUNGEON_ZONES.zone1_forest.bossTitle;
const notice = 'glass glass-pill px-4 py-1.5 text-xs md:text-sm font-bold text-[#FFE07A] whitespace-nowrap tabular-nums';
const round = 'glass h-9 md:h-10 px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap';

/**
 * The boss's bar: red for what is left, and a pale bar behind it that drains a moment after a loss (see `HpTrail`).
 * A rise (a correction from the server) moves both at once, so a heal never shows a false gap.
 */
const BossHpBar: React.FC<{ left: number }> = ({ left }) => {
  const trailEl = useRef<HTMLDivElement>(null);
  const trail = useRef<HpTrailBar | null>(null);
  const before = useRef(left);
  const rising = left > before.current;
  useEffect(() => {
    before.current = left;
  }, [left]);
  useEffect(() => {
    const bar = new HpTrailBar((share) => {
      if (trailEl.current) trailEl.current.style.width = `${share * 100}%`;
    }, before.current);
    trail.current = bar;
    return () => {
      bar.dispose();
      trail.current = null;
    };
  }, []);
  useEffect(() => {
    trail.current?.set(left);
  }, [left]);
  return (
    <>
      <div ref={trailEl} className="capsule-fill boss-trail absolute inset-y-0 left-0" />
      <div className="relative capsule-fill fill-boss" style={{ width: `${left * 100}%`, ...(rising && { transition: 'none' }) }} />
    </>
  );
};

/** 수동 던전 while it is played. */
export const RaidHUD: React.FC<Props> = ({ profile, run, snap, view, outcome, says, art, chats, connected, outside, scene, onChat, onLeave }) => {
  const cutInOn = useCutInOn();
  const [asking, setAsking] = useState(false);
  const [typing, setTyping] = useState(false);
  const { index, phase, boss, seats } = view;
  const film = phase === 'arrival' || phase === 'departure';
  const showResult = outcome !== null && (phase === 'exit' || view.gone || outcome.late);
  const people = raidPeople(run, profile);
  const here = people.filter((p) => p.isSelf || seats.some((s) => s.seat === p.seat));

  const paused = asking || showResult || typing;

  useEffect(() => {
    scene()?.setInputPaused(paused);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);
  useEffect(() => {
    if (showResult) setAsking(false);
  }, [showResult]);

  // The pictures of whoever used the ultimate, on their own seat.
  const { activeCutIn: cut } = snap;
  const hud = cut && {
    ...snap,
    activeCutIn: cut.isSelf
      ? { ...cut, slot: run.link.seat as Seat, cutInUrl: SEAT_ART[run.link.seat].cutIn }
      : { ...cut, cutInUrl: art[people.find((p) => p.seat === cut.slot)?.id ?? '']?.cutIn ?? cut.cutInUrl },
  };
  const mine = seats.find((s) => s.seat === run.link.seat);
  const stage = RAID_STAGES[index];

  /** Pressed with the mouse, or Space would press it again. */
  const press = (act: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    act();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className={`absolute inset-0 transition-opacity duration-300 ${film || showResult ? 'opacity-0' : ''}`} inert={film || asking || showResult ? true : undefined}>
        <PracticeHUD
          bare
          profile={profile}
          hud={hud ?? snap}
          onMoveDir={(x, y) => scene()?.setVirtualMove(x, y)}
          onSkill={(i, held) => scene()?.triggerSkill(i, held)}
          onSkillRelease={(i) => scene()?.releaseHeldSkill(i)}
          onBasicAttack={() => scene()?.triggerBasicAttack()}
          onToggleNoCooldown={() => {}}
          onToggleShowHitboxes={() => {}}
          onToggleEnemyAttack={() => {}}
          onToggleControls={() => {}}
          onReset={() => {}}
          onExit={() => {}}
          beside={snap.potion && (
            <PotionButton
              kind="hp"
              keyLabel={COMBAT_KEYS.POTION_LABEL}
              count={snap.potion.count}
              cooldown={snap.potion.left}
              cooldownMax={POTION_COOLDOWN_SEC}
              onClick={() => scene()?.drinkPotion()}
              sizeClass="w-11 h-11 md:w-[50px] md:h-[50px]"
            />
          )}
        />

        {/* ---- Left: the party ---- */}
        <div className="absolute left-2 md:left-4 top-[40%] max-md:top-[22%] -translate-y-1/2 short:top-[32%]! short:scale-[0.6] origin-left flex flex-col items-start gap-2.5 md:gap-3.5">
          {here.map((p) => {
            const seat = seats.find((s) => s.seat === p.seat);
            const hp = p.isSelf ? (view.down ? 0 : (snap.health?.hp ?? 0) / (snap.health?.maxHp ?? 1)) : (seat?.hp ?? 0);
            return (
              <PartyPortraitCard
                key={p.seat}
                layout="b"
                shieldActive={false}
                hp={hp}
                hpText={p.isSelf && snap.health ? `${view.down ? 0 : snap.health.hp} / ${snap.health.maxHp}` : undefined}
                status={seat?.state === 'down' ? '쓰러짐' : seat?.state === 'away' ? '자리 비움' : undefined}
                member={{
                  slot: p.seat as Seat, nickname: p.nickname, classId: p.classId, isSelf: p.isSelf,
                  portraitUrl: art[p.id]?.portrait ?? SEAT_ART[p.seat].portrait, bubbleText: says[p.seat]?.text ?? null,
                }}
              />
            );
          })}
        </div>

        {/* ---- Top: where, or the boss ---- */}
        <div className="absolute left-1/2 -translate-x-1/2 max-md:top-[calc(max(0.5rem,env(safe-area-inset-top))+2.75rem)] short:top-2! md:top-4 w-[min(92vw,420px)] short:w-[min(40vw,420px)]! flex flex-col items-center gap-2">
          {boss ? (
            <div className="w-full glass glass-sparkle relative px-4 py-2">
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="text-[#EADFC6] flex items-center gap-1.5 truncate">
                  <Flame className="w-4 h-4 text-[#FF9B7A] shrink-0" />
                  <span className="truncate">{BOSS_NAME}</span>
                </span>
                <span className={`tabular-nums shrink-0 ml-2 ${boss.enraged ? 'text-[#FF8FA3]' : 'text-[#DCE3F5]'}`}>{boss.enraged ? '분노' : `${Math.ceil(boss.left * 100)}%`}</span>
              </div>
              <div className="relative capsule-track w-full h-3.5 md:h-4">
                <BossHpBar left={boss.left} />
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white tabular-nums rpg-text-outline">
                  {Math.ceil(boss.hp).toLocaleString()} / {boss.maxHp.toLocaleString()}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass glass-pill flex items-center gap-2.5 px-4 md:px-5 h-9 md:h-11">
              <span className="text-xs md:text-sm font-bold text-[#DCE3F5] whitespace-nowrap">{stage.name}</span>
              <span className="w-px h-4 bg-[#EADFC6]/40" />
              <span className="font-editorial text-sm md:text-lg text-[#EADFC6] whitespace-nowrap">{index === RAID_BOSS_STAGE ? 'BOSS' : `${index + 1} / ${RAID_BOSS_STAGE + 1}`}</span>
            </div>
          )}
          {!connected && <div role="status" className={notice}>다시 연결하는 중</div>}
          {view.wipeIn > 0 ? <div role="status" className={notice}>모두 쓰러짐 · {Math.ceil(view.wipeIn)}초 뒤 다시 시작</div>
            : view.down ? <div role="status" className={notice}>쓰러짐 · {Math.ceil(mine?.wait ?? 0)}초</div>
            : phase === 'clear' && index === RAID_BOSS_STAGE - 1 && view.gathered > 0 && here.length > 1 ? <div role="status" className={notice}><Users className="inline w-4 h-4 mr-1.5" />{view.gathered} / {here.length}</div>
            : phase === 'clear' ? <div role="status" className={notice}>길이 열렸어요 →</div>
            : null}
        </div>

        {/* ---- Top right ---- */}
        <div className="pointer-events-auto absolute right-2 top-[max(0.5rem,env(safe-area-inset-top))] md:right-4 md:top-4 flex items-center gap-1.5 md:gap-2">
          <div className="glass rounded-xl px-3 h-9 md:h-10 flex items-center gap-1.5 text-xs font-bold text-white tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#EADFC6]" />
            {formatHuntTime(Math.floor(view.sec))}
          </div>
          <button type="button" aria-label="스킬 컷인 연출" aria-pressed={cutInOn} onClick={press(() => setCutInOn(!cutInOn))} className={`${round} ${cutInOn ? 'text-[#EADFC6]' : 'text-white/55'}`}>
            {cutInOn ? <ImageIcon className="w-3.5 h-3.5" /> : <ImageOff className="w-3.5 h-3.5" />}
          </button>
          <button type="button" onClick={press(() => scene()?.toggleControls())} className={`${round} text-white/85 hidden md:flex`}>
            {snap.keyboard ? <Keyboard className="w-3.5 h-3.5" /> : <Mouse className="w-3.5 h-3.5" />}
            {snap.keyboard ? '키보드' : '마우스'}
          </button>
          <button type="button" onClick={press(() => setAsking(true))} className="glass glass-pill h-9 md:h-10 px-3 text-xs font-bold text-[#EADFC6] flex items-center gap-1 cursor-pointer whitespace-nowrap">
            <ArrowLeft className="w-3.5 h-3.5" /> 나가기
          </button>
        </div>
        <RaidChat messages={chats} selfId={profile.id} party={here.length > 1} onSend={(text) => onChat(text, here.length > 1)} onTyping={setTyping} />
      </div>

      {/* ---- The boss comes, and goes ---- */}
      <div aria-hidden className={`absolute inset-x-0 top-0 bg-black transition-[height] duration-500 ${film ? 'h-[9%]' : 'h-0'}`} />
      <div aria-hidden className={`absolute inset-x-0 bottom-0 bg-black transition-[height] duration-500 ${film ? 'h-[9%]' : 'h-0'}`} />
      <div className={`absolute inset-x-0 bottom-[16%] text-center transition-opacity duration-500 ${film ? '' : 'opacity-0'}`}>
        <div className="eyebrow !text-[#EADFC6] !text-sm tracking-[0.3em]">{phase === 'departure' ? DUNGEON_ZONES.zone1_forest.name : stage.name}</div>
        <div className="font-editorial text-3xl md:text-5xl text-white rpg-text-outline mt-1">{phase === 'departure' ? '숲에 돌아온 고요' : BOSS_NAME}</div>
      </div>

      {asking && !showResult && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#121212]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div role="alertdialog" aria-label="던전 나가기" className="fantasy-panel w-full max-w-sm p-6 text-center space-y-4">
            <h3 className="font-editorial text-2xl text-[#1E1E1E]">던전에서 나갈까요?</h3>
            <p className="text-xs text-[#4A453D]">클리어 보상 없음</p>
            <div className="flex gap-2">
              <button type="button" autoFocus onClick={() => setAsking(false)} className="flex-1 fantasy-btn-navy h-11 text-sm cursor-pointer">계속 싸우기</button>
              <button type="button" onClick={onLeave} className="flex-1 fantasy-btn-gold h-11 text-sm cursor-pointer">나가기</button>
            </div>
          </div>
        </div>
      )}

      {showResult && outcome && <RaidResultWindow outcome={outcome} people={people} art={art} outside={outside} onLeave={onLeave} />}
    </div>
  );
};
