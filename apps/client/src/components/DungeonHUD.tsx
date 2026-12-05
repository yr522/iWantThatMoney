import React from 'react';
import { ArrowLeft, Shield, Sparkles, Flame, Wind, FlaskConical, Trophy, RotateCcw } from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';
import type { DungeonHudSnapshot } from '../game/DungeonScene';

interface Props {
  profile: CharacterProfile;
  hud: DungeonHudSnapshot;
  onBasicAttack: () => void;
  onSkill: (idx: 0 | 1 | 2) => void;
  onDash: () => void;
  onPotion: () => void;
  onExitPlaza: (claimReward: boolean) => void;
  onRetry: () => void;
}

export const DungeonHUD: React.FC<Props> = ({
  profile,
  hud,
  onBasicAttack,
  onSkill,
  onDash,
  onPotion,
  onExitPlaza,
  onRetry,
}) => {
  const cls = STARTER_CLASSES[profile.classId];
  const hpPct = Math.max(0, Math.round((hud.hp / hud.maxHp) * 100));
  const mpPct = Math.max(0, Math.round((hud.mp / hud.maxMp) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 md:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => onExitPlaza(false)}
            className="fantasy-hud-pill px-3 py-2 rounded-xl text-xs font-extrabold text-[#2A231D] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> 광장으로
          </button>
          <div className="fantasy-navy-glass px-3.5 py-2 rounded-xl text-xs font-bold text-[#FFFDF8]">
            잔광 던전 · <span className="text-[#F3D17A]">WAVE {hud.wave} / {hud.totalWaves}</span>
          </div>
        </div>

        {/* Boss HP Bar */}
        {hud.bossName && (
          <div className="flex-1 max-w-md mx-auto fantasy-navy-glass rounded-2xl px-4 py-2.5 text-[#FFFDF8]">
            <div className="flex items-center justify-between text-xs font-extrabold mb-1">
              <span className="text-[#FFE082] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-400" />
                {hud.bossName}
              </span>
              <span className="text-[11px] text-rose-300">
                {hud.bossPhase === 2 ? '2페이즈 광폭화!' : `${hud.bossHp} / ${hud.bossMaxHp}`}
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-black/50 overflow-hidden border border-[#F3D17A]/40">
              <div
                className="h-full bg-gradient-to-r from-[#DC2626] via-[#F97316] to-[#FACC15] transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
              />
            </div>
          </div>
        )}

        <div className="hidden md:block fantasy-navy-glass px-3 py-2 rounded-xl text-[11px] text-[#DCE6FA]">
          이동: <strong>WASD</strong> · 공격: <strong>Z</strong> · 스킬: <strong>1/2/3</strong> · 회피: <strong>Space</strong>
        </div>
      </div>

      {/* Bottom Combat Action Bar */}
      <div className="pointer-events-auto mx-auto w-full max-w-2xl fantasy-hud-pill rounded-2xl p-3 flex flex-col gap-2.5">
        {/* HP & MP */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between text-[11px] font-extrabold text-[#2A231D] mb-0.5">
              <span className="flex items-center gap-1">
                HP {hud.shieldActive && <Shield className="w-3.5 h-3.5 text-sky-600" />}
              </span>
              <span>{hud.hp} / {hud.maxHp}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#E5D7BC] overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#DC2626] to-[#F87171] transition-all" style={{ width: `${hpPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] font-extrabold text-[#2A231D] mb-0.5">
              <span>MP</span>
              <span>{hud.mp} / {hud.maxMp}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#E5D7BC] overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA] transition-all" style={{ width: `${mpPct}%` }} />
            </div>
          </div>
        </div>

        {/* Skill Buttons */}
        <div className="grid grid-cols-6 gap-2">
          <button
            onClick={onBasicAttack}
            className="bg-[#1E2944] hover:brightness-110 text-[#FFFDF8] border border-[#C9963B] rounded-xl py-2 px-1 flex flex-col items-center justify-center cursor-pointer"
          >
            <span className="text-[10px] font-bold text-[#F3D17A]">Z</span>
            <span className="text-xs font-extrabold">기본 공격</span>
          </button>

          {cls.skills.map((sk, idx) => {
            const cd = hud.cooldowns[idx];
            const noMp = hud.mp < sk.mpCost;
            const disabled = cd > 0 || noMp;
            return (
              <button
                key={sk.id}
                onClick={() => onSkill(idx as 0 | 1 | 2)}
                disabled={disabled}
                className={`relative rounded-xl py-2 px-1 border flex flex-col items-center justify-center transition cursor-pointer ${
                  disabled
                    ? 'bg-[#E6DCC8] border-[#C7B799] text-[#8B7D6B]'
                    : 'bg-[#FFFDF8] hover:bg-[#FFF5DD] border-[#C9963B] text-[#2A231D] shadow-sm'
                }`}
                title={`${sk.name} (MP ${sk.mpCost}) - ${sk.description}`}
              >
                <span className="text-[10px] font-extrabold text-[#8B6420]">{sk.key} · MP {sk.mpCost}</span>
                <span className="text-[11px] font-extrabold truncate max-w-full">{sk.name}</span>
                {cd > 0 && (
                  <span className="absolute inset-0 bg-[#1E2944]/75 text-[#F3D17A] rounded-xl flex items-center justify-center text-sm font-extrabold">
                    {cd.toFixed(1)}s
                  </span>
                )}
              </button>
            );
          })}

          <button
            onClick={onDash}
            disabled={hud.dashCooldown > 0}
            className="relative bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#60A5FA] text-[#1E3A8A] rounded-xl py-2 px-1 flex flex-col items-center justify-center cursor-pointer disabled:opacity-60"
          >
            <span className="text-[10px] font-bold flex items-center gap-0.5"><Wind className="w-3 h-3" /> Space</span>
            <span className="text-xs font-extrabold">회피</span>
            {hud.dashCooldown > 0 && (
              <span className="absolute inset-0 bg-[#1E2944]/70 text-white rounded-xl flex items-center justify-center text-xs font-bold">
                {hud.dashCooldown.toFixed(1)}s
              </span>
            )}
          </button>

          <button
            onClick={onPotion}
            disabled={hud.potions <= 0}
            className="bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#34D399] text-[#065F46] rounded-xl py-2 px-1 flex flex-col items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <span className="text-[10px] font-bold flex items-center gap-0.5"><FlaskConical className="w-3 h-3" /> R</span>
            <span className="text-xs font-extrabold">물약 ({hud.potions})</span>
          </button>
        </div>
      </div>

      {/* Victory / Defeat Overlay */}
      {hud.status !== 'fighting' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#141A2E]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            {hud.status === 'victory' && hud.reward ? (
              <>
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1E2944] border-2 border-[#F3D17A] flex items-center justify-center">
                  <Trophy className="w-8 h-8 text-[#F3D17A]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#8B6420]">잔광 회수 완료 · 세계의 낮 연장!</div>
                  <h3 className="font-serif-kr text-2xl font-bold text-[#2A231D] mt-0.5">
                    독촉관 루브릭 격파!
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-left">
                  <div className="bg-[#FFFDF8] border border-[#DFC79A] rounded-xl p-3">
                    <div className="text-[11px] font-bold text-[#8B6420]">획득 골드</div>
                    <div className="text-lg font-extrabold text-[#2A231D]">+{hud.reward.gold} G</div>
                  </div>
                  <div className="bg-[#FFFDF8] border border-[#DFC79A] rounded-xl p-3">
                    <div className="text-[11px] font-bold text-[#8B6420]">경험치</div>
                    <div className="text-lg font-extrabold text-[#2A4B9B]">+{hud.reward.exp} EXP</div>
                  </div>
                  <div className="bg-[#FFFDF8] border border-[#DFC79A] rounded-xl p-3">
                    <div className="text-[11px] font-bold text-[#8B6420]">잔광 에너지 (빚 상환)</div>
                    <div className="text-lg font-extrabold text-amber-600">+{hud.reward.residualLight}</div>
                  </div>
                  <div className="bg-[#FFFDF8] border border-[#DFC79A] rounded-xl p-3">
                    <div className="text-[11px] font-bold text-[#8B6420]">의상 제작 재료</div>
                    <div className="text-lg font-extrabold text-indigo-700">별빛 조각 +{hud.reward.starShards}</div>
                  </div>
                </div>
                <button
                  onClick={() => onExitPlaza(true)}
                  className="fantasy-btn-gold w-full py-3 rounded-xl text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> 보상 수령 후 광장으로 귀환
                </button>
              </>
            ) : (
              <>
                <h3 className="font-serif-kr text-2xl font-bold text-[#C94A5A]">전투 불능</h3>
                <p className="text-xs text-[#6E6254]">
                  주황색 위험 장판이 뜨면 <strong>Space(회피)</strong>로 빠져나오세요! 상점에서 장비나 물약을 챙겨 다시 도전할 수 있습니다.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => onExitPlaza(false)}
                    className="flex-1 py-2.5 rounded-xl bg-[#EFE5D1] text-xs font-bold text-[#5C4E3E] cursor-pointer"
                  >
                    광장으로
                  </button>
                  <button
                    onClick={onRetry}
                    className="flex-1 fantasy-btn-gold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> 다시 도전
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
