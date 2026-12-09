import React, { useEffect, useRef, useState } from 'react';
import {
  Sun,
  Shirt,
  ShoppingBag,
  ScrollText,
  Camera,
  Swords,
  Shield,
  Send,
  Coins,
  Gem,
  Backpack,
  Hammer,
  ArrowLeftRight,
  Gift,
  LayoutGrid,
  ChevronUp,
  ChevronDown,
  Smile,
  MessageSquare,
  Music,
  X,
  Wrench,
  UserRound,
  Mail,
  Sparkles,
} from 'lucide-react';
import type { CharacterProfile, ChatMessage, EmoteId } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { UiIcon } from './GameIcon';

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
  /** a newly unlocked skill is waiting in the skill window */
  skillAlert: boolean;
  hubNotification: boolean;
  mailNotification: boolean;
  onSendChat: (text: string) => void;
  onEmote: (emote: EmoteId) => void;
  onOpenWardrobe: () => void;
  onOpenInventory: () => void;
  onOpenEnhance: () => void;
  onOpenShop: () => void;
  onOpenCraft: () => void;
  onOpenMarket: () => void;
  onOpenQuests: () => void;
  onOpenSkills: () => void;
  onOpenSocialHub: () => void;
  onOpenProfile: () => void;
  onOpenMail: () => void;
  onOpenServer: () => void;
  onOpenSettings: () => void;
  onOpenPhotoMode: () => void;
  onEnterDungeon: () => void;
  onOpenBossRaid: () => void;
  onTriggerSunset: () => void;
  onToggleBgm: () => void;
}

const EMOTES: { id: EmoteId; label: string }[] = [
  { id: 'wave', label: '인사' },
  { id: 'heart', label: '하트' },
  { id: 'cheer', label: '환호' },
  { id: 'sit', label: '휴식' },
];

export const PlazaHUD: React.FC<Props> = ({
  profile,
  worldLight,
  currentChannel,
  sunsetActive,
  chats,
  claimableQuests,
  skillAlert,
  hubNotification,
  mailNotification,
  onSendChat,
  onEmote,
  onOpenWardrobe,
  onOpenInventory,
  onOpenEnhance,
  onOpenShop,
  onOpenCraft,
  onOpenMarket,
  onOpenQuests,
  onOpenSkills,
  onOpenSocialHub,
  onOpenProfile,
  onOpenMail,
  onOpenServer,
  onOpenSettings,
  onOpenPhotoMode,
  onEnterDungeon,
  onOpenBossRaid,
  onTriggerSunset,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [utilDrawerOpen, setUtilDrawerOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const hudRootRef = useRef<HTMLDivElement | null>(null);
  const cls = STARTER_CLASSES[profile.classId];
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, profile.maxExp)) * 100));

  const extraMinutes = Math.floor(worldLight / 250);
  const totalMins = 161 + extraMinutes;
  const hrs = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mins = String(totalMins % 60).padStart(2, '0');

  const lastChat = chats.length > 0 ? chats[chats.length - 1] : null;
  const menuHasAlert = claimableQuests > 0 || skillAlert || hubNotification || mailNotification;

  useEffect(() => {
    if (!mobileMenuOpen && !utilDrawerOpen && !emoteOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (mobileMenuOpen && !target.closest('[data-mobile-menu]') && !target.closest('[data-mobile-menu-toggle]')) {
        setMobileMenuOpen(false);
      }
      if (utilDrawerOpen && !target.closest('[data-util-drawer]') && !target.closest('[data-util-drawer-toggle]')) {
        setUtilDrawerOpen(false);
      }
      if (emoteOpen && !target.closest('[data-emote-box]') && !target.closest('[data-emote-toggle]')) {
        setEmoteOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [mobileMenuOpen, utilDrawerOpen, emoteOpen]);

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
  };

  const dockItems = [
    { key: 'wardrobe', label: '옷장', icon: <UiIcon id="wardrobe" fallback={<Shirt className="w-[18px] h-[18px]" />} />, onClick: onOpenWardrobe, alert: false },
    { key: 'skill', label: '스킬', icon: <Sparkles className="w-[18px] h-[18px]" />, onClick: onOpenSkills, alert: skillAlert },
    { key: 'profile', label: '프로필', icon: <UserRound className="w-[18px] h-[18px]" />, onClick: onOpenProfile, alert: false },
    { key: 'bag', label: '가방', icon: <UiIcon id="bag" fallback={<Backpack className="w-[18px] h-[18px]" />} />, onClick: onOpenInventory, alert: false },
    { key: 'enhance', label: '강화', icon: <UiIcon id="enhance" fallback={<Hammer className="w-[18px] h-[18px]" />} />, onClick: onOpenEnhance, alert: false },
    { key: 'shop', label: '상점', icon: <UiIcon id="shop" fallback={<ShoppingBag className="w-[18px] h-[18px]" />} />, onClick: onOpenShop, alert: false },
    { key: 'craft', label: '제작', icon: <UiIcon id="craft" fallback={<Wrench className="w-[18px] h-[18px]" />} />, onClick: onOpenCraft, alert: false },
    { key: 'market', label: '거래소', icon: <UiIcon id="market" fallback={<ArrowLeftRight className="w-[18px] h-[18px]" />} />, onClick: onOpenMarket, alert: false },
    { key: 'quest', label: '퀘스트', icon: <UiIcon id="quest" fallback={<ScrollText className="w-[18px] h-[18px]" />} />, onClick: onOpenQuests, alert: claimableQuests > 0 },
    { key: 'mail', label: '우편', icon: <Mail className="w-[18px] h-[18px]" />, onClick: onOpenMail, alert: mailNotification },
  ];

  const mobileSquareItems = [
    ...dockItems,
    { key: 'reward', label: '보상', icon: <UiIcon id="reward" className="w-4 h-4" fallback={<Gift className="w-4 h-4" />} />, onClick: onOpenSocialHub, alert: hubNotification },
    { key: 'photo', label: '사진', icon: <UiIcon id="photo" className="w-4 h-4" fallback={<Camera className="w-4 h-4" />} />, onClick: onOpenPhotoMode, alert: false },
    { key: 'server', label: '서버 전환', icon: <UiIcon id="server" className="w-4 h-4" fallback={<ArrowLeftRight className="w-4 h-4" />} />, onClick: onOpenServer, alert: false },
    { key: 'settings', label: '설정', icon: <UiIcon id="settings" className="w-4 h-4" fallback={<Music className="w-4 h-4" />} />, onClick: onOpenSettings, alert: false },
  ];

  return (
    <div
      ref={hudRootRef}
      className="pointer-events-none absolute inset-0 z-20 select-none text-white"
    >
      {/* ================= TOP BAR ================= */}
      <div className="absolute inset-x-3 top-3 md:inset-x-5 md:top-5 grid grid-cols-[1fr_92px] md:grid-cols-[1fr_auto_1fr] items-start gap-1.5 md:gap-0">
        {/* Top-Left: Profile Card (292px PC, expanded portrait) */}
        <section
          aria-label="캐릭터 정보"
          className="pointer-events-auto row-span-2 md:row-span-1 md:w-[292px] bg-[#1E2944]/72 border border-white/16 backdrop-blur-[10px] rounded-xl p-2.5 md:p-3"
        >
          <div className="flex items-center gap-2.5 md:gap-3">
            <div className="w-12 h-12 md:w-16 md:h-16 shrink-0 rounded-[10px] bg-[#29364E] border border-white/16 overflow-hidden relative flex items-center justify-center">
              <div className="scale-[0.95] md:scale-[1.15] translate-y-1">
                <AvatarPreviewCanvas appearance={profile.appearance} scale={1.2} state="idle" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] md:text-[14px] font-bold text-white truncate leading-tight">
                <span className="font-accent text-[#F2D694] mr-1">Lv.{profile.level}</span>
                <span style={{ fontFamily: 'var(--font-editorial)' }}>{profile.nickname}</span>
              </div>
              <div className="text-[12px] text-white/64 truncate leading-tight mt-0.5">
                {profile.advancedClass ?? cls.name}
              </div>
              <div
                className="h-1 my-1.5 rounded-full bg-white/16 overflow-hidden"
                role="progressbar"
                aria-label="경험치"
                aria-valuenow={expPct}
              >
                <div className="h-full bg-[#E2B865] rounded-full" style={{ width: `${expPct}%` }} />
              </div>
              <div className="flex items-center gap-3 text-[12px] font-bold tabular-nums">
                <span className="flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-[#F2D694]" />
                  {profile.gold.toLocaleString()}G
                </span>
                <span className="flex items-center gap-1">
                  <Gem className="w-3.5 h-3.5 text-[#F2D694]" />
                  {profile.starShards}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Top-Center: Time Pill */}
        <button
          type="button"
          onClick={onTriggerSunset}
          disabled={sunsetActive}
          title="클릭하여 일몰 연출 보기"
          className={`pointer-events-auto justify-self-stretch md:justify-self-center h-[38px] md:h-9 px-3 rounded-full bg-[#1E2944]/72 backdrop-blur-[10px] border text-[12px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums cursor-pointer transition ${
            sunsetActive
              ? 'border-[#E5A032] text-[#F2D694]'
              : 'border-white/16 text-white hover:bg-[#1E2944]/88'
          }`}
        >
          <Sun className="w-3.5 h-3.5 text-[#F2D694] shrink-0" />
          <span>{sunsetActive ? '일몰 임박' : `낮 ${hrs}:${mins}`}</span>
        </button>

        {/* Top-Right: CH.N Pill Only */}
        <div className="pointer-events-auto justify-self-stretch md:justify-self-end flex">
          <button
            type="button"
            onClick={onOpenServer}
            className="w-full md:w-auto h-[38px] md:h-9 px-3 rounded-full bg-[#1E2944]/72 backdrop-blur-[10px] border border-white/16 hover:bg-[#1E2944]/88 text-[12px] font-bold text-white flex items-center justify-center whitespace-nowrap tabular-nums cursor-pointer"
          >
            CH.{currentChannel}
          </button>
        </div>
      </div>

      {/* ================= RIGHT SIDE ACTIONS (PC) ================= */}
      <div
        aria-label="주 행동"
        className="hidden md:flex pointer-events-auto absolute right-5 top-[184px] flex-col gap-2 w-[184px]"
      >
        <button
          type="button"
          onClick={onEnterDungeon}
          className="w-full min-h-[66px] rounded-xl bg-[#E5A032] hover:bg-[#F2D694] text-[#191610] font-accent text-[18px] tracking-wide flex items-center justify-center gap-2 cursor-pointer transition"
        >
          <UiIcon id="dungeon" className="w-5 h-5" fallback={<Swords className="w-5 h-5" />} />
          일던 자동사냥
        </button>
        <button
          type="button"
          onClick={onOpenBossRaid}
          className="w-full min-h-[50px] rounded-[10px] bg-[#1E2944]/72 hover:bg-[#1E2944]/88 border border-white/16 backdrop-blur-[10px] text-white font-accent text-[16px] tracking-wide flex items-center justify-center gap-2 cursor-pointer transition"
        >
          <span className="text-[#F2D694] flex items-center">
            <UiIcon id="boss" className="w-4 h-4" fallback={<Shield className="w-4 h-4 text-[#F2D694]" />} />
          </span>
          보스 레이드
        </button>
        <button
          type="button"
          onClick={onOpenSocialHub}
          className="relative w-full min-h-[40px] rounded-[10px] bg-[#1E2944]/72 hover:bg-[#1E2944]/88 border border-white/16 backdrop-blur-[10px] text-white text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer transition"
        >
          <span className="text-[#F2D694] flex items-center">
            <UiIcon id="reward" className="w-4 h-4" fallback={<Gift className="w-4 h-4 text-[#F2D694]" />} />
          </span>
          보상
          {hubNotification && (
            <span className="w-2 h-2 rounded-full bg-[#E5A032] absolute top-2 right-2.5" />
          )}
        </button>
      </div>

      {/* ================= BOTTOM LEFT: CHAT (PC 292px aligned with Profile) ================= */}
      <div className="hidden md:block pointer-events-auto absolute left-5 bottom-5 w-[292px]">
        <section
          aria-label="광장 채팅"
          style={{ fontFamily: 'var(--font-editorial)' }}
          className="relative bg-[#1E2944]/72 border border-white/16 backdrop-blur-[10px] rounded-xl p-2.5"
        >
          <div className="flex items-center justify-between mb-1.5 pl-0.5">
            <strong className="text-[12px] text-[#F2D694]">광장 채팅</strong>
            <button
              type="button"
              data-emote-toggle
              onClick={() => setEmoteOpen((v) => !v)}
              aria-label="이모트"
              aria-expanded={emoteOpen}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/64 hover:bg-white/8 hover:text-[#F2D694] cursor-pointer"
            >
              <Smile className="w-4 h-4" />
            </button>
          </div>

          <ul className="h-[64px] overflow-y-auto no-scrollbar space-y-0.5 text-[12px] leading-[20px] mb-2 px-0.5">
            {chats.slice(-20).map((m) => (
              <li key={m.id} className={m.system ? 'text-[#F2D694] font-semibold' : 'text-white'}>
                {!m.system && <b className="text-white/64 mr-1.5 font-semibold">{m.senderName}</b>}
                <span>{m.text}</span>
              </li>
            ))}
          </ul>

          <form
            onSubmit={submitChat}
            className="flex items-center gap-1 p-0.5 bg-[#222B42] border border-white/16 rounded-lg"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              maxLength={100}
              placeholder="메시지 입력"
              className="flex-1 min-w-0 bg-transparent border-0 px-2 py-1 text-[12px] text-white placeholder:text-white/50 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="보내기"
              className="w-7 h-7 rounded-md flex items-center justify-center text-white/64 hover:bg-white/8 hover:text-[#F2D694] cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          {emoteOpen && (
            <div
              data-emote-box
              className="absolute bottom-[calc(100%+6px)] right-0 flex gap-1 p-1 rounded-[10px] bg-[#1E2944]/88 border border-white/16 backdrop-blur-[10px]"
            >
              {EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => {
                    onEmote(em.id);
                    setEmoteOpen(false);
                  }}
                  className="min-w-[44px] min-h-[38px] px-2 rounded-lg text-[12px] font-bold text-white hover:bg-white/10 cursor-pointer"
                >
                  {em.label}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* ================= BOTTOM RIGHT: 10-BUTTON SINGLE-ROW DOCK (PC) ================= */}
      <div className="hidden md:flex pointer-events-auto absolute right-5 bottom-5 items-end">
        <section
          aria-label="광장 메뉴"
          style={{ fontFamily: 'var(--font-editorial)' }}
          className="relative grid grid-cols-10 gap-0.5 p-1 rounded-xl bg-[#1E2944]/72 border border-white/16 backdrop-blur-[10px]"
        >
          {dockItems.map((it) => (
            <button
              key={it.key}
              type="button"
              onClick={it.onClick}
              className="relative w-[62px] min-h-[48px] rounded-lg flex flex-col items-center justify-center gap-1 text-[12px] font-bold text-white hover:bg-white/8 cursor-pointer transition"
            >
              <span className="text-[#F2D694]">{it.icon}</span>
              <span>{it.label}</span>
              {it.alert && <span className="w-2 h-2 rounded-full bg-[#E5A032] absolute top-1.5 right-2" />}
            </button>
          ))}

          {/* 10th Button: 메뉴 (Drawer Trigger) */}
          <button
            type="button"
            data-util-drawer-toggle
            onClick={() => setUtilDrawerOpen((v) => !v)}
            aria-expanded={utilDrawerOpen}
            className={`w-[62px] min-h-[48px] border-l border-white/16 rounded-r-lg flex flex-col items-center justify-center gap-1 text-[12px] font-bold cursor-pointer transition ${
              utilDrawerOpen ? 'bg-white/8 text-[#F2D694]' : 'text-white hover:bg-white/8'
            }`}
          >
            <span className="text-[#F2D694]">
              {utilDrawerOpen ? <ChevronDown className="w-[18px] h-[18px]" /> : <ChevronUp className="w-[18px] h-[18px]" />}
            </span>
            <span>메뉴</span>
          </button>

          {/* Vertical 3-Item Drawer Popover matching 62px width */}
          {utilDrawerOpen && (
            <div
              data-util-drawer
              className="absolute right-1 bottom-[calc(100%+4px)] w-[62px] rounded-[10px] overflow-hidden bg-[#1E2944]/88 border border-white/16 backdrop-blur-[10px] flex flex-col"
            >
              <button
                type="button"
                onClick={() => {
                  setUtilDrawerOpen(false);
                  onOpenPhotoMode();
                }}
                className="min-h-[44px] px-0.5 text-[12px] font-bold text-white hover:bg-white/10 whitespace-nowrap cursor-pointer"
              >
                사진
              </button>
              <button
                type="button"
                onClick={() => {
                  setUtilDrawerOpen(false);
                  onOpenServer();
                }}
                className="min-h-[44px] px-0.5 text-[12px] font-bold text-white hover:bg-white/10 border-t border-white/16 whitespace-nowrap cursor-pointer"
              >
                서버 전환
              </button>
              <button
                type="button"
                onClick={() => {
                  setUtilDrawerOpen(false);
                  onOpenSettings();
                }}
                className="min-h-[44px] px-0.5 text-[12px] font-bold text-white hover:bg-white/10 border-t border-white/16 whitespace-nowrap cursor-pointer"
              >
                설정
              </button>
            </div>
          )}
        </section>
      </div>

      {/* ================= MOBILE BOTTOM (< md) ================= */}
      <div className="md:hidden">
        {/* Chat preview or expanded chat */}
        <div
          style={{ fontFamily: 'var(--font-editorial)' }}
          className="pointer-events-auto absolute inset-x-3 bottom-[84px]"
        >
          {mobileChatOpen ? (
            <section className="bg-[#1E2944]/88 border border-white/16 backdrop-blur-[10px] rounded-xl p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <strong className="text-[12px] text-[#F2D694]">광장 채팅</strong>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-emote-toggle
                    onClick={() => setEmoteOpen((v) => !v)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white/64 cursor-pointer"
                    aria-label="이모트"
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileChatOpen(false)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white/64 cursor-pointer"
                    aria-label="채팅 접기"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {emoteOpen && (
                <div data-emote-box className="flex gap-1 mb-2">
                  {EMOTES.map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => {
                        onEmote(em.id);
                        setEmoteOpen(false);
                      }}
                      className="flex-1 h-9 rounded-lg bg-white/8 text-[12px] font-bold text-white cursor-pointer"
                    >
                      {em.label}
                    </button>
                  ))}
                </div>
              )}
              <ul className="h-[72px] overflow-y-auto no-scrollbar space-y-0.5 text-[12px] leading-[20px] mb-2">
                {chats.slice(-20).map((m) => (
                  <li key={m.id} className={m.system ? 'text-[#F2D694] font-semibold' : 'text-white'}>
                    {!m.system && <b className="text-white/64 mr-1.5 font-semibold">{m.senderName}</b>}
                    <span>{m.text}</span>
                  </li>
                ))}
              </ul>
              <form
                onSubmit={submitChat}
                className="flex items-center gap-1 p-0.5 bg-[#222B42] border border-white/16 rounded-lg"
              >
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  maxLength={100}
                  placeholder="메시지 입력"
                  className="flex-1 min-w-0 bg-transparent border-0 px-2 py-1 text-[12px] text-white placeholder:text-white/50 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="보내기"
                  className="w-8 h-8 rounded-md flex items-center justify-center text-white/64 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </section>
          ) : (
            <button
              type="button"
              onClick={() => setMobileChatOpen(true)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#1E2944]/72 border border-white/16 backdrop-blur-[10px] flex items-center gap-2 text-left text-[12px] cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#F2D694] shrink-0" />
              <span className="flex-1 min-w-0 truncate text-white">
                {lastChat ? (
                  <>
                    {!lastChat.system && <b className="text-white/64 mr-1">{lastChat.senderName}:</b>}
                    <span className={lastChat.system ? 'text-[#F2D694]' : ''}>{lastChat.text}</span>
                  </>
                ) : (
                  <span className="text-white/50">광장에 말 걸기...</span>
                )}
              </span>
              <ChevronUp className="w-4 h-4 text-[#F2D694] shrink-0" />
            </button>
          )}
        </div>

        {/* Mobile Bottom Bar: [보스 / 일던 / 메뉴] <-> In-place horizontal scroll square menu bar */}
        <div
          style={{ fontFamily: 'var(--font-editorial)' }}
          className="pointer-events-auto absolute inset-x-3 bottom-3"
        >
          {mobileMenuOpen ? (
            <div
              data-mobile-menu
              className="flex flex-nowrap overflow-x-auto no-scrollbar gap-1 p-1 rounded-xl bg-[#1E2944]/88 border border-white/16 backdrop-blur-[10px]"
            >
              {mobileSquareItems.map((it) => (
                <button
                  key={it.key}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    it.onClick();
                  }}
                  className="relative flex-none w-[54px] h-[54px] rounded-lg border border-white/16 flex flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-bold text-white whitespace-nowrap cursor-pointer active:bg-white/10"
                >
                  <span className="text-[#F2D694]">{it.icon}</span>
                  <span>{it.label}</span>
                  {it.alert && <span className="w-1.5 h-1.5 rounded-full bg-[#E5A032] absolute top-1 right-1" />}
                </button>
              ))}
            </div>
          ) : (
            <nav
              aria-label="주 행동"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#1E2944]/88 border border-white/16 backdrop-blur-[10px]"
            >
              <button
                type="button"
                onClick={onOpenBossRaid}
                className="min-h-[54px] rounded-lg border border-white/16 flex flex-col items-center justify-center gap-1 font-accent text-[14px] text-white cursor-pointer"
              >
                <span className="text-[#F2D694] flex items-center">
                  <UiIcon id="boss" className="w-[18px] h-[18px]" fallback={<Shield className="w-[18px] h-[18px] text-[#F2D694]" />} />
                </span>
                <span>보스</span>
              </button>
              <button
                type="button"
                onClick={onEnterDungeon}
                className="min-h-[54px] rounded-lg bg-[#E5A032] text-[#191610] flex flex-col items-center justify-center gap-1 font-accent text-[14px] cursor-pointer"
              >
                <UiIcon id="dungeon" className="w-[18px] h-[18px]" fallback={<Swords className="w-[18px] h-[18px]" />} />
                <span>일던</span>
              </button>
              <button
                type="button"
                data-mobile-menu-toggle
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                className="relative min-h-[54px] rounded-lg flex flex-col items-center justify-center gap-1 text-[12px] font-bold text-white cursor-pointer"
              >
                <LayoutGrid className="w-[18px] h-[18px] text-[#F2D694]" />
                <span>메뉴</span>
                {menuHasAlert && <span className="w-2 h-2 rounded-full bg-[#E5A032] absolute top-2 right-5" />}
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
};
