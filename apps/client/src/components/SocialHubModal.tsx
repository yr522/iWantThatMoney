import React, { useState } from 'react';
import { X, CalendarCheck, Sparkles, Users, Heart, Star, Ban, Radio, Gift, Crown } from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { ADVANCEMENT_META, ATTENDANCE_REWARDS, STARTER_CLASSES } from '@moratorium/shared';

interface Props {
  profile: CharacterProfile;
  currentChannel: number;
  offlineRewardAvailable: boolean;
  onClose: () => void;
  onClaimAttendance: () => void;
  onClaimOfflineReward: () => void;
  onAdvanceClass: () => void;
  onChangeChannel: (ch: number) => void;
  onUnblock: (id: string) => void;
}

export const SocialHubModal: React.FC<Props> = ({
  profile,
  currentChannel,
  offlineRewardAvailable,
  onClose,
  onClaimAttendance,
  onClaimOfflineReward,
  onAdvanceClass,
  onChangeChannel,
  onUnblock,
}) => {
  const [tab, setTab] = useState<'attendance' | 'advance' | 'social'>('attendance');

  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = profile.lastAttendanceDate === today;
  const daysDone = profile.attendanceDays ?? 0;

  const advInfo = ADVANCEMENT_META[profile.classId];
  const canAdvance = !profile.advancedClass && profile.level >= 5;

  return (
    <div className="fixed inset-0 z-50 bg-[#121420]/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-5">
      <div className="fantasy-panel w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#C9963B]/50 bg-[#F3E6CC]">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#B45309]" />
            <h2 className="font-serif-kr text-lg font-bold text-[#241C15]">모험가 수첩 · 보상 · 전직 · 소셜</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-black/10 cursor-pointer">
            <X className="w-5 h-5 text-[#4A3D2F]" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 flex gap-2 border-b border-[#E5D4B3]">
          {[
            { id: 'attendance', label: '출석 · 방치 보상', icon: <CalendarCheck className="w-3.5 h-3.5" /> },
            { id: 'advance', label: '2차 전직 (Lv.5)', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'social', label: '소셜 · 채널', icon: <Users className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-1.5 rounded-[4px] text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                tab === t.id ? 'bg-[#1E2944] text-[#FFE07A]' : 'bg-[#EFE2C6] text-[#4A3D2F]'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* TAB 1: Attendance + Offline Idle Reward */}
          {tab === 'attendance' && (
            <>
              <div className="rpg-frame-dark p-4 text-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-black text-[#FFE07A] flex items-center gap-1.5">
                    <Gift className="w-4 h-4" /> 오프라인 방치 수확 보상
                  </div>
                  <p className="text-xs text-[#DCE6FA] mt-1">
                    접속하지 않은 동안 모험가가 자동으로 모아둔 전리품(<strong>+180G · +85 EXP · 강화석 3개</strong>)을 수령합니다.
                  </p>
                </div>
                <button
                  disabled={!offlineRewardAvailable}
                  onClick={onClaimOfflineReward}
                  className={`px-4 py-2 text-xs cursor-pointer ${
                    offlineRewardAvailable ? 'fantasy-btn-gold' : 'bg-white/10 text-white/40 rounded cursor-not-allowed'
                  }`}
                >
                  {offlineRewardAvailable ? '방치 보상 받기' : '오늘 수령 완료'}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-[#8B6420]">7일 출석 체크 ({daysDone}/7일)</span>
                  <button
                    disabled={claimedToday}
                    onClick={onClaimAttendance}
                    className={`px-3.5 py-1.5 text-xs cursor-pointer ${
                      claimedToday ? 'bg-[#E5D7BC] text-[#8A7D6A] rounded font-bold cursor-not-allowed' : 'fantasy-btn-gold'
                    }`}
                  >
                    {claimedToday ? '오늘 출석 완료 ✓' : `${(daysDone % 7) + 1}일차 출석 도장 찍기`}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ATTENDANCE_REWARDS.map((r) => {
                    const done = daysDone >= r.day;
                    return (
                      <div
                        key={r.day}
                        className={`p-2.5 rounded-[4px] border-2 text-xs ${
                          done
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                            : r.day === 7
                              ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                              : 'bg-[#FFFDF7] border-[#D4BA8B] text-[#241C15]'
                        }`}
                      >
                        <div className="font-black">{r.day}일차 {done && '✓'}</div>
                        <div className="text-[11px] font-semibold mt-0.5">{r.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: 2nd Class Advancement */}
          {tab === 'advance' && (
            <div className="space-y-3">
              <div className="rpg-frame-dark p-5 text-white space-y-2.5">
                <div className="text-xs font-black text-[#FFE07A]">
                  {STARTER_CLASSES[profile.classId].name} → 2차 특수 전직
                </div>
                <h3 className="font-serif-kr text-2xl font-bold text-white">
                  {advInfo.name} <span className="text-sm text-[#93C5FD]">({advInfo.title})</span>
                </h3>
                <p className="text-xs text-[#DCE6FA]">{advInfo.description}</p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs font-black text-[#4ADE80]">
                  <span>공격력 +{advInfo.bonusAtk}</span>
                  <span>최대 체력 +{advInfo.bonusHp}</span>
                  <span>방어력 +{advInfo.bonusDef}</span>
                </div>
              </div>

              {profile.advancedClass ? (
                <div className="p-3 rounded bg-emerald-50 border-2 border-emerald-400 text-emerald-900 text-xs font-black text-center">
                  ✨ 이미 「{profile.advancedClass}」 2차 전직을 완료했습니다!
                </div>
              ) : (
                <button
                  disabled={!canAdvance}
                  onClick={onAdvanceClass}
                  className={`w-full py-3 text-sm cursor-pointer ${
                    canAdvance ? 'fantasy-btn-gold' : 'bg-[#E5D7BC] text-[#8A7D6A] rounded font-bold cursor-not-allowed'
                  }`}
                >
                  {canAdvance
                    ? `✨ ${advInfo.name}(으)로 2차 전직하기!`
                    : `전직 조건: 레벨 5 달성 필요 (현재 Lv.${profile.level} — 일던 자동사냥으로 빠르게 레벨업!)`}
                </button>
              )}
            </div>
          )}

          {/* TAB 3: Social, Oath, Bookmarks, Blocklist, Channels */}
          {tab === 'social' && (
            <div className="space-y-4">
              {/* Channel Switcher */}
              <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-black text-[#1E2944] flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-[#C9963B]" /> 광장 채널 이동 (현재 CH.{currentChannel})
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3].map((ch) => (
                    <button
                      key={ch}
                      onClick={() => onChangeChannel(ch)}
                      className={`px-3 py-1 rounded text-xs font-black cursor-pointer ${
                        currentChannel === ch ? 'bg-[#1E2944] text-[#FFE07A]' : 'bg-[#EFE2C6] text-[#4A3D2F]'
                      }`}
                    >
                      CH.{ch}
                    </button>
                  ))}
                </div>
              </div>

              {/* Oath Partner */}
              <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-3">
                <div className="text-xs font-black text-rose-700 flex items-center gap-1.5 mb-1">
                  <Heart className="w-4 h-4 fill-rose-500 text-rose-500" /> 인연 서약 파트너
                </div>
                {profile.oathPartner ? (
                  <div className="text-xs font-bold text-[#241C15]">
                    💍 <strong>{profile.oathPartner.nickname}</strong>님과 인연 서약 중 ({profile.oathPartner.date})
                  </div>
                ) : (
                  <div className="text-xs text-[#6E6254]">
                    광장에서 다른 캐릭터나 NPC를 클릭해 인연 서약을 맺어보세요!
                  </div>
                )}
              </div>

              {/* Bookmarked OCs */}
              <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-3">
                <div className="text-xs font-black text-[#8B6420] flex items-center gap-1.5 mb-1.5">
                  <Star className="w-4 h-4 text-[#D97706]" /> 관심 자캐 목록 ({profile.bookmarkedOcs?.length ?? 0})
                </div>
                {(profile.bookmarkedOcs?.length ?? 0) === 0 ? (
                  <div className="text-xs text-[#6E6254]">아직 등록한 관심 자캐가 없습니다. 광장에서 캐릭터를 클릭해 등록해보세요!</div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {profile.bookmarkedOcs!.map((oc) => (
                      <div key={oc.id} className="p-2 rounded bg-[#FAF4E8] border border-[#DFC79A] text-xs">
                        <div className="font-black text-[#241C15]">Lv.{oc.level} {oc.nickname}</div>
                        <div className="text-[10px] text-[#6E6254]">{STARTER_CLASSES[oc.classId].name} · {oc.title}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Blocked List */}
              {(profile.blockedIds?.length ?? 0) > 0 && (
                <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-3">
                  <div className="text-xs font-black text-[#6E6254] flex items-center gap-1.5 mb-1.5">
                    <Ban className="w-4 h-4" /> 차단 목록 ({profile.blockedIds!.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.blockedIds!.map((id) => (
                      <button
                        key={id}
                        onClick={() => onUnblock(id)}
                        className="px-2.5 py-1 rounded bg-rose-50 border border-rose-300 text-[11px] font-bold text-rose-800 cursor-pointer"
                      >
                        {id} (해제)
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
