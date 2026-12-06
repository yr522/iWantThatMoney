import React, { useState } from 'react';
import {
  Sun,
  Sunset,
  Palette,
  ShoppingBag,
  ScrollText,
  Camera,
  Swords,
  Volume2,
  VolumeX,
  Send,
  Users,
  Coins,
  Sparkles,
  MessageSquare,
  Backpack,
  Flame,
  Crown,
  Store,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { CharacterProfile, ChatMessage, EmoteId } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';

interface Props {
  profile: CharacterProfile;
  worldLight: number;
  onlineCount: number;
  currentChannel: number;
  wsConnected: boolean;
  sunsetActive: boolean;
  bgmOn: boolean;
  chats: ChatMessage[];
  claimableQuests: number;
  hubNotification: boolean;
  onSendChat: (text: string) => void;
  onEmote: (emote: EmoteId) => void;
  onOpenWardrobe: () => void;
  onOpenInventory: () => void;
  onOpenShop: () => void;
  onOpenMarket: () => void;
  onOpenQuests: () => void;
  onOpenSocialHub: () => void;
  onOpenPhotoMode: () => void;
  onEnterDungeon: () => void;
  onOpenBossRaid: () => void;
  onTriggerSunset: () => void;
  onToggleBgm: () => void;
}

const EMOTES: { id: EmoteId; label: string }[] = [
  { id: 'wave', label: '👋 인사' },
  { id: 'heart', label: '💛 하트' },
  { id: 'cheer', label: '✨ 환호' },
  { id: 'sit', label: '🪑 휴식' },
];

export const PlazaHUD: React.FC<Props> = ({
  profile,
  worldLight,
  onlineCount,
  currentChannel,
  wsConnected,
  sunsetActive,
  bgmOn,
  chats,
  claimableQuests,
  hubNotification,
  onSendChat,
  onEmote,
  onOpenWardrobe,
  onOpenInventory,
  onOpenShop,
  onOpenMarket,
  onOpenQuests,
  onOpenSocialHub,
  onOpenPhotoMode,
  onEnterDungeon,
  onOpenBossRaid,
  onTriggerSunset,
  onToggleBgm,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [chatOpen, setChatOpen] = useState(true); // desktop chat panel
  const [mobileChatOpen, setMobileChatOpen] = useState(false); // mobile: collapsed 1-line preview by default
  const [menuOpen, setMenuOpen] = useState(false); // mobile slide-up drawer

  const cls = STARTER_CLASSES[profile.classId];
  const expPct = Math.min(100, Math.round((profile.exp / profile.maxExp) * 100));
  const bagCount = profile.inventory?.length ?? 0;
  const menuHasAlert = claimableQuests > 0 || hubNotification;

  const extraMinutes = Math.floor(worldLight / 250);
  const totalMins = 161 + extraMinutes;
  const hrs = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mins = String(totalMins % 60).padStart(2, '0');

  const lastChat = chats.length > 0 ? chats[chats.length - 1] : null;

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
  };

  const runAndClose = (fn: () => void) => () => {
    setMenuOpen(false);
    fn();
  };

  /* ---------- shared fragments ---------- */

  const chatLog = (heightCls: string) => (
    <div className={`${heightCls} overflow-y-auto space-y-1 text-xs pr-1 leading-relaxed`}>
      {chats.map((m) => (
        <div key={m.id} className={m.system ? 'text-[#F2D694] font-semibold' : 'text-[#E9E4D6]'}>
          {!m.system && <span className="font-bold text-[#9CC3FF] mr-1">[{m.senderName}]</span>}
          <span>{m.text}</span>
        </div>
      ))}
    </div>
  );

  const chatForm = (
    <form onSubmit={submitChat} className="flex gap-1.5">
      <input
        value={chatInput}
        onChange={(e) => setChatInput(e.target.value)}
        maxLength={100}
        placeholder="광장에 말 걸기... (WASD / 클릭 이동)"
        className="flex-1 min-w-0 h-10 px-3.5 rounded-full bg-white/8 border border-white/12 text-[#F5F1E6] placeholder:text-white/40 text-xs font-medium focus:outline-none focus:border-[#F2D694]/70 focus:bg-white/12"
      />
      <button
        type="submit"
        aria-label="채팅 전송"
        className="fantasy-btn-gold w-10 h-10 shrink-0 flex items-center justify-center cursor-pointer"
      >
        <Send className="w-4 h-4" />
      </button>
    </form>
  );

  const emoteRow = (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
      {EMOTES.map((em) => (
        <button
          key={em.id}
          onClick={() => onEmote(em.id)}
          className="glass glass-pill shrink-0 h-9 px-3 text-[11px] font-bold text-[#F5F1E6] cursor-pointer"
        >
          {em.label}
        </button>
      ))}
    </div>
  );

  // Secondary menu entries (desktop dock + mobile drawer share the same list)
  const menuItems: {
    key: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    badge?: React.ReactNode;
  }[] = [
    {
      key: 'inventory',
      label: '가방 · 강화',
      icon: <Backpack className="w-5 h-5" />,
      onClick: onOpenInventory,
      badge:
        bagCount > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1A2238] border border-[#F2D694]/70 text-[#F2D694] text-[10px] font-bold tabular-nums flex items-center justify-center">
            {bagCount}
          </span>
        ) : null,
    },
    { key: 'shop', label: '상점 · 제작', icon: <ShoppingBag className="w-5 h-5" />, onClick: onOpenShop },
    { key: 'market', label: '생활 · 거래소', icon: <Store className="w-5 h-5" />, onClick: onOpenMarket },
    {
      key: 'hub',
      label: '수첩 · 보상',
      icon: <Crown className="w-5 h-5" />,
      onClick: onOpenSocialHub,
      badge: hubNotification ? <span className="badge-dot absolute -top-0.5 -right-0.5 w-2.5 h-2.5" /> : null,
    },
    {
      key: 'quests',
      label: '일일 퀘스트',
      icon: <ScrollText className="w-5 h-5" />,
      onClick: onOpenQuests,
      badge:
        claimableQuests > 0 ? (
          <span className="badge-dot absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
            {claimableQuests}
          </span>
        ) : null,
    },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] md:p-4">
      {/* ================= TOP BAR ================= */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: gold-ring portrait + name + EXP + currency */}
        <div className="pointer-events-auto glass glass-sparkle relative pl-2 pr-3.5 py-2 flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="gold-ring w-12 h-12 md:w-14 md:h-14 relative">
              <div className="absolute -top-2 -left-4 md:-top-1 md:-left-3">
                <AvatarPreviewCanvas appearance={profile.appearance} scale={1.25} state="idle" />
              </div>
            </div>
            <span className="level-chip absolute -bottom-1.5 left-1/2 -translate-x-1/2">Lv.{profile.level}</span>
          </div>

          <div className="min-w-[132px] md:min-w-[168px]">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-bold text-white truncate max-w-[96px] md:max-w-none">{profile.nickname}</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F2D694]/12 border border-[#F2D694]/35 text-[#F2D694] whitespace-nowrap">
                {profile.advancedClass ?? cls.name}
              </span>
            </div>

            {/* EXP capsule */}
            <div className="mt-1.5 flex items-center gap-2">
              <div className="capsule-track flex-1 h-1.5">
                <div className="capsule-fill fill-exp" style={{ width: `${expPct}%` }} />
              </div>
              <span className="text-[10px] font-semibold text-[#C9CFE3] tabular-nums">EXP {expPct}%</span>
            </div>

            <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold tabular-nums">
              <span className="flex items-center gap-1 text-[#F2D694]">
                <Coins className="w-3.5 h-3.5" /> {profile.gold.toLocaleString()}G
              </span>
              <span className="flex items-center gap-1 text-[#9CC3FF]">
                <Sparkles className="w-3.5 h-3.5" /> {profile.starShards}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right: channel, photo, BGM */}
        <div className="pointer-events-auto flex items-center gap-1.5 md:order-3">
          <button
            onClick={onOpenSocialHub}
            className="glass glass-pill h-10 px-3.5 text-xs font-semibold flex items-center gap-1.5 text-[#F5F1E6] tabular-nums cursor-pointer"
            title="채널 이동 · 소셜 · 출석 · 2차 전직"
          >
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-amber-400'}`} />
            <Users className="w-3.5 h-3.5 text-[#F2D694]" />
            <span className="hidden sm:inline">
              {wsConnected ? `CH.${currentChannel} (${onlineCount}/40)` : `광장 CH.${currentChannel}`}
            </span>
            <span className="sm:hidden">CH.{currentChannel}</span>
          </button>
          <button
            onClick={onOpenPhotoMode}
            className="hidden md:flex glass glass-pill w-10 h-10 items-center justify-center cursor-pointer"
            title="포토 스튜디오 모드 (HUD 숨기기 & 스냅샷)"
            aria-label="포토 스튜디오"
          >
            <Camera className="w-4 h-4 text-[#F2D694]" />
          </button>
          <button
            onClick={onToggleBgm}
            className="glass glass-pill w-10 h-10 flex items-center justify-center cursor-pointer"
            title={bgmOn ? '배경음악 끄기' : '중세 마을 배경음악 켜기'}
            aria-label={bgmOn ? '배경음악 끄기' : '배경음악 켜기'}
          >
            {bgmOn ? <Volume2 className="w-4 h-4 text-[#86EFAC]" /> : <VolumeX className="w-4 h-4 text-white/45" />}
          </button>
        </div>

        {/* Top-Center: borrowed-noon timer + sunset trigger */}
        <div className="pointer-events-auto glass glass-pill w-full md:w-auto md:order-2 pl-3.5 pr-1.5 py-1.5 text-[#F5F1E6] flex items-center gap-3">
          <Sun className={`w-5 h-5 shrink-0 ${sunsetActive ? 'text-[#FF9B7A] animate-pulse' : 'text-[#F2D694]'}`} />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold text-[#F2D694] leading-tight truncate">
              {sunsetActive ? '⚠️ 탐욕의 손이 낮을 앗아갑니다!' : '빌린 낮 남은 시간'}
            </div>
            <div className="text-sm font-bold tracking-wide tabular-nums leading-tight truncate">
              {hrs}:{mins}:00{' '}
              <span className="text-[11px] font-medium text-[#C9CFE3]">· 잔광 {worldLight.toLocaleString()}</span>
            </div>
          </div>
          <button
            onClick={onTriggerSunset}
            disabled={sunsetActive}
            className="fantasy-btn-gold h-9 px-3.5 text-[11px] flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
            title="하늘에서 거대한 손이 해를 앗아가는 일몰 연출을 즉시 감상합니다"
          >
            <Sunset className="w-3.5 h-3.5" />
            일몰 연출
          </button>
        </div>
      </div>

      {/* ================= BOTTOM — DESKTOP (md+) ================= */}
      <div className="hidden md:flex flex-wrap items-end justify-between gap-3 lg:gap-4">
        {/* Chat + emotes */}
        <div className="pointer-events-auto w-[300px] lg:w-[360px] flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            {emoteRow}
            <button
              onClick={() => setChatOpen((v) => !v)}
              className="ml-auto glass glass-pill w-9 h-9 shrink-0 flex items-center justify-center text-[#F2D694] cursor-pointer"
              title="채팅창 접기/펼치기"
              aria-label="채팅창 접기/펼치기"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          </div>

          {chatOpen && (
            <div className="glass p-3 flex flex-col gap-2.5">
              {chatLog('h-28')}
              {chatForm}
            </div>
          )}
        </div>

        {/* Floating glass action dock */}
        <div className="pointer-events-auto flex items-end gap-2.5">
          <div className="glass glass-dock glass-sparkle relative flex items-center gap-0.5">
            <button
              onClick={onOpenWardrobe}
              title="옷장 · 염색"
              className="dock-btn relative px-2.5 lg:px-3 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <Palette className="w-5 h-5" />
              <span className="hidden lg:block text-[11px] font-semibold whitespace-nowrap">옷장 · 염색</span>
            </button>
            {menuItems.map((it) => (
              <button
                key={it.key}
                onClick={it.onClick}
                title={it.label}
                className="dock-btn relative px-2.5 lg:px-3 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <span className="relative">
                  {it.icon}
                  {it.badge}
                </span>
                <span className="hidden lg:block text-[11px] font-semibold whitespace-nowrap">{it.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={onOpenBossRaid}
              className="fantasy-btn-navy h-11 px-5 flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              <Flame className="w-4 h-4 text-[#FF9B7A]" />
              보스 레이드
            </button>
            <button
              onClick={onEnterDungeon}
              className="fantasy-btn-gold h-11 px-5 flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              일던 자동사냥
            </button>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM — MOBILE (< md) ================= */}
      <div className="md:hidden flex flex-col gap-2">
        {/* Chat: compact 1-line preview → tap to expand */}
        <div className="pointer-events-auto">
          {mobileChatOpen ? (
            <div className="glass p-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                {emoteRow}
                <button
                  onClick={() => setMobileChatOpen(false)}
                  className="ml-1.5 w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-[#F2D694] cursor-pointer"
                  aria-label="채팅 접기"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>
              {chatLog('h-24')}
              {chatForm}
            </div>
          ) : (
            <button
              onClick={() => setMobileChatOpen(true)}
              className="glass glass-pill w-full h-10 px-3.5 flex items-center gap-2 text-left cursor-pointer"
              aria-label="채팅 펼치기"
            >
              <span className="text-[#F2D694] text-[11px]">✦</span>
              <span className="flex-1 min-w-0 truncate text-xs text-[#E9E4D6]">
                {lastChat ? (
                  <>
                    {!lastChat.system && <span className="font-bold text-[#9CC3FF] mr-1">[{lastChat.senderName}]</span>}
                    <span className={lastChat.system ? 'text-[#F2D694]' : ''}>{lastChat.text}</span>
                  </>
                ) : (
                  <span className="text-white/45">광장에 말 걸기...</span>
                )}
              </span>
              <ChevronUp className="w-4 h-4 text-[#F2D694] shrink-0" />
            </button>
          )}
        </div>

        {/* Dock + slide-up drawer */}
        <div className="relative pointer-events-auto">
          {menuOpen && (
            <>
              {/* tap-outside scrim */}
              <button
                aria-label="메뉴 닫기"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 -z-10 bg-[#0B1020]/35 cursor-default"
              />
              <div className="glass glass-strong glass-drawer absolute bottom-full left-0 right-0 mb-2 px-3 pt-2 pb-3">
                <div className="sheet-handle mx-auto mb-2 bg-white/25" />
                <div className="flex items-center justify-between px-1 mb-2">
                  <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#F2D694]">✦ Menu</span>
                  <button
                    onClick={() => setMenuOpen(false)}
                    className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center text-white/70 cursor-pointer"
                    aria-label="메뉴 닫기"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ...menuItems,
                    {
                      key: 'photo',
                      label: '포토 스튜디오',
                      icon: <Camera className="w-5 h-5" />,
                      onClick: onOpenPhotoMode,
                      badge: null as React.ReactNode,
                    },
                  ].map((it) => (
                    <button
                      key={it.key}
                      onClick={runAndClose(it.onClick)}
                      className="min-h-[76px] rounded-2xl bg-white/6 border border-white/10 active:scale-95 transition flex flex-col items-center justify-center gap-1.5 text-[#F5F1E6] cursor-pointer"
                    >
                      <span className="relative text-[#F2D694]">
                        {it.icon}
                        {it.badge}
                      </span>
                      <span className="text-[11px] font-semibold">{it.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* EXACTLY 4 thumb-friendly tabs */}
          <nav className="glass glass-dock glass-sparkle relative grid grid-cols-4 gap-1" aria-label="주요 메뉴">
            <button
              onClick={runAndClose(onEnterDungeon)}
              className="dock-btn h-14 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <Swords className="w-5 h-5" />
              <span className="text-[11px] font-semibold">일던</span>
            </button>
            <button
              onClick={runAndClose(onOpenBossRaid)}
              className="dock-btn h-14 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <Flame className="w-5 h-5" />
              <span className="text-[11px] font-semibold">보스</span>
            </button>
            <button
              onClick={runAndClose(onOpenWardrobe)}
              className="dock-btn h-14 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <Palette className="w-5 h-5" />
              <span className="text-[11px] font-semibold">옷장</span>
            </button>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              aria-pressed={menuOpen}
              aria-expanded={menuOpen}
              className="dock-btn relative h-14 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <span className="relative">
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                {menuHasAlert && !menuOpen && <span className="badge-dot absolute -top-0.5 -right-1 w-2.5 h-2.5" />}
              </span>
              <span className="text-[11px] font-semibold">메뉴</span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
};
