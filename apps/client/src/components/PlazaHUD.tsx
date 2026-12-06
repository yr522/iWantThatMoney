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
  const [chatOpen, setChatOpen] = useState(true);

  const cls = STARTER_CLASSES[profile.classId];
  const expPct = Math.min(100, Math.round((profile.exp / profile.maxExp) * 100));

  const extraMinutes = Math.floor(worldLight / 250);
  const totalMins = 161 + extraMinutes;
  const hrs = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mins = String(totalMins % 60).padStart(2, '0');

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 md:p-4">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: Crisp Pixel Portrait + Level + EXP + Currency */}
        <div className="pointer-events-auto rpg-frame-dark p-1.5 flex items-center gap-2.5">
          <div className="w-12 h-12 bg-gradient-to-b from-[#3B4C7A] to-[#232D49] border-2 border-[#C9963B] rounded-[3px] overflow-hidden relative shrink-0">
            <div className="absolute -top-2 -left-4">
              <AvatarPreviewCanvas appearance={profile.appearance} scale={1.25} state="idle" />
            </div>
          </div>

          <div className="min-w-[148px] pr-1.5">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 bg-[#4B8B3B] border border-[#14121C] text-[10px] font-black text-white rounded-[2px] leading-none">
                {profile.level}
              </span>
              <span className="text-xs font-extrabold text-white rpg-text-outline">{profile.nickname}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#2A3B63] border border-[#C9963B]/60 text-[#FFE07A] rounded-[2px]">
                {profile.advancedClass ?? cls.name}
              </span>
            </div>

            {/* EXP Bar */}
            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="flex-1 h-2 bg-[#14121C] border border-[#0B0910] overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]" style={{ width: `${expPct}%` }} />
              </div>
              <span className="text-[10px] font-extrabold text-[#CBD8F5]">EXP {expPct}%</span>
            </div>

            <div className="mt-1 flex items-center gap-3 text-[11px] font-black">
              <span className="flex items-center gap-1 text-[#FFE07A]">
                <Coins className="w-3 h-3 text-[#FACC15]" /> {profile.gold.toLocaleString()}G
              </span>
              <span className="flex items-center gap-1 text-[#93C5FD]">
                <Sparkles className="w-3 h-3 text-[#60A5FA]" /> {profile.starShards}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center: Borrowed Noon Timer + Giant Hand Sunset Trigger */}
        <div className="pointer-events-auto fantasy-navy-glass px-3.5 py-2 text-[#FFFDF8] flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Sun className={`w-5 h-5 ${sunsetActive ? 'text-[#FF8A5B] animate-pulse' : 'text-[#FFE07A]'}`} />
            <div>
              <div className="text-[10px] font-extrabold text-[#FFE07A] leading-tight">
                {sunsetActive ? '⚠️ 탐욕의 손이 낮을 앗아갑니다!' : '빌린 낮 남은 시간'}
              </div>
              <div className="text-sm font-black tracking-wide rpg-text-outline">
                {hrs}:{mins}:00 <span className="text-[11px] font-bold text-[#CBD8F5]">· 잔광 {worldLight.toLocaleString()}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onTriggerSunset}
            disabled={sunsetActive}
            className="fantasy-btn-gold px-2.5 py-1.5 text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
            title="하늘에서 거대한 손이 해를 앗아가는 일몰 연출을 즉시 감상합니다"
          >
            <Sunset className="w-3.5 h-3.5" />
            일몰 연출
          </button>
        </div>

        {/* Top-Right: Channel, Photo Mode, BGM */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            onClick={onOpenSocialHub}
            className="rpg-frame-dark px-2.5 py-2 text-xs font-extrabold flex items-center gap-1.5 text-white hover:brightness-125 cursor-pointer"
            title="채널 이동 · 소셜 · 출석 · 2차 전직"
          >
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <Users className="w-3.5 h-3.5 text-[#FFE07A]" />
            <span>{wsConnected ? `CH.${currentChannel} (${onlineCount}/40)` : `광장 CH.${currentChannel}`}</span>
          </button>
          <button
            onClick={onOpenPhotoMode}
            className="rpg-frame-dark p-2 text-white hover:brightness-125 cursor-pointer"
            title="포토 스튜디오 모드 (HUD 숨기기 & 스냅샷)"
          >
            <Camera className="w-4 h-4 text-[#FFE07A]" />
          </button>
          <button
            onClick={onToggleBgm}
            className="rpg-frame-dark p-2 text-white hover:brightness-125 cursor-pointer"
            title={bgmOn ? '배경음악 끄기' : '중세 마을 배경음악 켜기'}
          >
            {bgmOn ? <Volume2 className="w-4 h-4 text-[#4ADE80]" /> : <VolumeX className="w-4 h-4 text-[#9A92A8]" />}
          </button>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="flex flex-col md:flex-row items-stretch md:items-end justify-between gap-2.5">
        {/* Bottom-Left: Chatbox + Emotes */}
        <div className="pointer-events-auto w-full md:w-[345px] flex flex-col gap-1.5">
          <div className="flex items-center gap-1">
            {[
              { id: 'wave' as EmoteId, label: '👋 인사' },
              { id: 'heart' as EmoteId, label: '💛 하트' },
              { id: 'cheer' as EmoteId, label: '✨ 환호' },
              { id: 'sit' as EmoteId, label: '🪑 휴식' },
            ].map((em) => (
              <button
                key={em.id}
                onClick={() => onEmote(em.id)}
                className="rpg-frame-dark px-2.5 py-1 text-[11px] font-extrabold text-[#FFFDF8] hover:brightness-125 cursor-pointer"
              >
                {em.label}
              </button>
            ))}
            <button
              onClick={() => setChatOpen((v) => !v)}
              className="ml-auto rpg-frame-dark p-1.5 text-[#FFE07A] cursor-pointer"
              title="채팅창 접기/펼치기"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </button>
          </div>

          {chatOpen && (
            <div className="fantasy-hud-pill p-2.5 flex flex-col gap-2">
              <div className="h-24 overflow-y-auto space-y-1 text-xs pr-1">
                {chats.map((m) => (
                  <div key={m.id} className={m.system ? 'text-[#8B6420] font-bold' : 'text-[#241D17]'}>
                    {!m.system && <span className="font-black text-[#1E2944] mr-1">[{m.senderName}]</span>}
                    <span>{m.text}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={submitChat} className="flex gap-1.5">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  maxLength={100}
                  placeholder="광장에 말 걸기... (WASD / 클릭 이동)"
                  className="flex-1 px-2.5 py-1.5 rounded-[4px] bg-white border-2 border-[#C7B08A] text-xs font-semibold focus:outline-none focus:border-[#8B6420]"
                />
                <button type="submit" className="fantasy-btn-navy px-2.5 py-1.5 cursor-pointer">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom-Right: Pixel-RPG Action Dock */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={onOpenWardrobe}
            className="fantasy-hud-pill px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-black text-[#261E16] hover:brightness-105 cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#B87E22]" />
            옷장 · 염색
          </button>

          <button
            onClick={onOpenInventory}
            className="relative fantasy-hud-pill px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-black text-[#261E16] hover:brightness-105 cursor-pointer"
          >
            <Backpack className="w-4 h-4 text-[#B87E22]" />
            가방 · 강화
            {(profile.inventory?.length ?? 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#1E2944] text-[#FFE07A] text-[10px] font-black">
                {profile.inventory?.length}
              </span>
            )}
          </button>

          <button
            onClick={onOpenShop}
            className="fantasy-hud-pill px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-black text-[#261E16] hover:brightness-105 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#B87E22]" />
            상점 · 제작
          </button>

          <button
            onClick={onOpenMarket}
            className="fantasy-hud-pill px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-black text-[#261E16] hover:brightness-105 cursor-pointer"
          >
            <Store className="w-4 h-4 text-[#B87E22]" />
            생활 · 거래소
          </button>

          <button
            onClick={onOpenSocialHub}
            className="relative fantasy-hud-pill px-3 py-2.5 flex items-center gap-1.5 text-xs font-black text-[#261E16] hover:brightness-105 cursor-pointer"
          >
            <Crown className="w-4 h-4 text-[#B87E22]" />
            수첩 · 보상
            {hubNotification && (
              <span className="absolute -top-1.5 -right-1 w-3 h-3 rounded-full bg-[#DC2626] border border-[#181622]" />
            )}
          </button>

          <button
            onClick={onOpenQuests}
            className="relative fantasy-hud-pill px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-black text-[#261E16] hover:brightness-105 cursor-pointer"
          >
            <ScrollText className="w-4 h-4 text-[#B87E22]" />
            일일 퀘스트
            {claimableQuests > 0 && (
              <span className="absolute -top-2 -right-1.5 w-5 h-5 rounded-[3px] border border-[#181622] bg-[#DC2626] text-white text-[10px] font-black flex items-center justify-center">
                {claimableQuests}
              </span>
            )}
          </button>

          <button
            onClick={onEnterDungeon}
            className="fantasy-btn-gold px-4 py-2.5 flex items-center gap-1.5 text-xs md:text-sm cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            일던 자동사냥
          </button>

          <button
            onClick={onOpenBossRaid}
            className="fantasy-btn-navy px-4 py-2.5 flex items-center gap-1.5 text-xs md:text-sm cursor-pointer border-[#F97316]"
          >
            <Flame className="w-4 h-4 text-[#FB923C]" />
            보스 레이드
          </button>
        </div>
      </div>
    </div>
  );
};
