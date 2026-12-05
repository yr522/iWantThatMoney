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
} from 'lucide-react';
import type { CharacterProfile, ChatMessage, EmoteId } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';

interface Props {
  profile: CharacterProfile;
  worldLight: number;
  onlineCount: number;
  wsConnected: boolean;
  sunsetActive: boolean;
  bgmOn: boolean;
  chats: ChatMessage[];
  claimableQuests: number;
  onSendChat: (text: string) => void;
  onEmote: (emote: EmoteId) => void;
  onOpenWardrobe: () => void;
  onOpenShop: () => void;
  onOpenQuests: () => void;
  onOpenPhotoMode: () => void;
  onEnterDungeon: () => void;
  onTriggerSunset: () => void;
  onToggleBgm: () => void;
}

export const PlazaHUD: React.FC<Props> = ({
  profile,
  worldLight,
  onlineCount,
  wsConnected,
  sunsetActive,
  bgmOn,
  chats,
  claimableQuests,
  onSendChat,
  onEmote,
  onOpenWardrobe,
  onOpenShop,
  onOpenQuests,
  onOpenPhotoMode,
  onEnterDungeon,
  onTriggerSunset,
  onToggleBgm,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [chatOpen, setChatOpen] = useState(true);

  const cls = STARTER_CLASSES[profile.classId];
  const expPct = Math.min(100, Math.round((profile.exp / profile.maxExp) * 100));

  // Borrowed Noon timer increases slightly with collected worldLight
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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 md:p-4">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: Character Status Pill */}
        <div className="pointer-events-auto fantasy-hud-pill rounded-2xl px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1E2944] border border-[#C9963B] flex flex-col items-center justify-center text-[#F3D17A] leading-none">
            <span className="text-[9px] font-bold opacity-80">LV</span>
            <span className="text-base font-extrabold">{profile.level}</span>
          </div>
          <div className="min-w-[130px]">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-[#2A231D]">{profile.nickname}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1E2944] text-[#F3D17A]">
                {cls.name}
              </span>
            </div>
            {/* EXP Bar */}
            <div className="mt-1 flex items-center gap-1.5">
              <div className="w-24 h-1.5 rounded-full bg-[#DFC79A] overflow-hidden">
                <div className="h-full bg-[#4A7BD1]" style={{ width: `${expPct}%` }} />
              </div>
              <span className="text-[10px] font-bold text-[#6E6254]">EXP {expPct}%</span>
            </div>
            <div className="mt-1 flex items-center gap-2.5 text-[11px] font-extrabold">
              <span className="flex items-center gap-0.5 text-[#8B6420]">
                <Coins className="w-3 h-3 text-[#D49A35]" /> {profile.gold.toLocaleString()}G
              </span>
              <span className="flex items-center gap-0.5 text-[#2A4B9B]">
                <Sparkles className="w-3 h-3 text-[#4A7BD1]" /> {profile.starShards}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center: Borrowed Noon Daylight Timer + Giant Hand Sunset Trigger */}
        <div className="pointer-events-auto fantasy-navy-glass rounded-2xl px-4 py-2 text-[#FFFDF8] flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Sun className={`w-5 h-5 ${sunsetActive ? 'text-[#FF8A5B] animate-pulse' : 'text-[#F7D782]'}`} />
            <div>
              <div className="text-[10px] font-semibold text-[#F3D17A] leading-tight">
                {sunsetActive ? '⚠️ 탐욕의 손이 낮을 앗아갑니다!' : '빌린 낮 남은 시간'}
              </div>
              <div className="text-sm font-extrabold tracking-wide">
                {hrs}:{mins}:00 <span className="text-[11px] font-medium text-[#CBD8F5]">· 잔광 {worldLight.toLocaleString()}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onTriggerSunset}
            disabled={sunsetActive}
            className="px-2.5 py-1.5 rounded-lg bg-[#F3C969]/20 hover:bg-[#F3C969]/35 border border-[#F3D17A]/60 text-[11px] font-bold text-[#FFF3C4] flex items-center gap-1 cursor-pointer disabled:opacity-50"
            title="하늘에서 거대한 손이 해를 앗아가는 일몰 연출을 즉시 감상합니다"
          >
            <Sunset className="w-3.5 h-3.5" />
            일몰 연출
          </button>
        </div>

        {/* Top-Right: Channel, BGM, Photo Mode */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="fantasy-hud-pill rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1.5 text-[#2A231D]">
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <Users className="w-3.5 h-3.5 text-[#8B6420]" />
            <span>{wsConnected ? `CH.1 (${onlineCount}/40)` : '광장 CH.1'}</span>
          </div>
          <button
            onClick={onOpenPhotoMode}
            className="fantasy-hud-pill p-2 rounded-xl hover:brightness-105 cursor-pointer"
            title="포토 스튜디오 모드 (HUD 숨기기 & 스냅샷)"
          >
            <Camera className="w-4 h-4 text-[#2A231D]" />
          </button>
          <button
            onClick={onToggleBgm}
            className="fantasy-hud-pill p-2 rounded-xl hover:brightness-105 cursor-pointer"
            title={bgmOn ? '배경음악 끄기' : '중세 마을 배경음악 켜기'}
          >
            {bgmOn ? <Volume2 className="w-4 h-4 text-[#8B6420]" /> : <VolumeX className="w-4 h-4 text-[#6E6254]" />}
          </button>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="flex flex-col md:flex-row items-stretch md:items-end justify-between gap-3">
        {/* Bottom-Left: Chatbox + Emotes */}
        <div className="pointer-events-auto w-full md:w-[340px] flex flex-col gap-1.5">
          {/* Quick Emote Pills */}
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
                className="fantasy-hud-pill px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#2A231D] hover:bg-white cursor-pointer"
              >
                {em.label}
              </button>
            ))}
            <button
              onClick={() => setChatOpen((v) => !v)}
              className="ml-auto fantasy-hud-pill p-1.5 rounded-lg text-[#5C4E3E] cursor-pointer"
              title="채팅창 접기/펼치기"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </button>
          </div>

          {chatOpen && (
            <div className="fantasy-hud-pill rounded-2xl p-2.5 flex flex-col gap-2">
              <div className="h-28 overflow-y-auto space-y-1 text-xs pr-1">
                {chats.map((m) => (
                  <div key={m.id} className={m.system ? 'text-[#8B6420] font-semibold' : 'text-[#2A231D]'}>
                    {!m.system && <span className="font-extrabold text-[#1E2944] mr-1">[{m.senderName}]</span>}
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
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white/90 border border-[#DFC79A] text-xs focus:outline-none focus:border-[#C9963B]"
                />
                <button type="submit" className="fantasy-btn-navy px-2.5 py-1.5 rounded-lg cursor-pointer">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom-Right: RPG Action Dock */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={onOpenWardrobe}
            className="fantasy-hud-pill px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 text-xs font-extrabold text-[#2A231D] hover:-translate-y-0.5 transition cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#C9963B]" />
            옷장 · 염색
          </button>

          <button
            onClick={onOpenShop}
            className="fantasy-hud-pill px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 text-xs font-extrabold text-[#2A231D] hover:-translate-y-0.5 transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#C9963B]" />
            상점 · 제작
          </button>

          <button
            onClick={onOpenQuests}
            className="relative fantasy-hud-pill px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 text-xs font-extrabold text-[#2A231D] hover:-translate-y-0.5 transition cursor-pointer"
          >
            <ScrollText className="w-4 h-4 text-[#C9963B]" />
            일일 퀘스트
            {claimableQuests > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#C94A5A] text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                {claimableQuests}
              </span>
            )}
          </button>

          <button
            onClick={onEnterDungeon}
            className="fantasy-btn-gold px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            잔광 던전 입장
          </button>
        </div>
      </div>
    </div>
  );
};
