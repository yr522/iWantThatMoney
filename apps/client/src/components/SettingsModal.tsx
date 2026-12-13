import React, { useState } from 'react';
import type { PotionSettings } from '@moratorium/shared';
import { HP_THRESHOLD_OPTIONS, MP_THRESHOLD_OPTIONS } from '@moratorium/shared';
import { messageOf } from '../network/api';
import { signOut, type OnlineSession } from '../network/online';
import { DraggableModalShell } from './DraggableModalShell';
import { RecoveryCode } from './RecoveryCode';
import { SignOut } from './SignOut';

interface Props {
  bgmOn: boolean;
  sfxOn: boolean;
  potionSettings: PotionSettings;
  onChangePotionSettings: (patch: Partial<PotionSettings>) => void;
  /** Set on the private server. */
  session?: OnlineSession;
  onToggleBgm: () => void;
  onToggleSfx: () => void;
  onClose: () => void;
}

const Toggle: React.FC<{ on: boolean; onClick: () => void }> = ({ on, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    className={`w-11 h-[26px] rounded-full relative transition cursor-pointer ${on ? 'bg-[#E5A032]' : 'bg-[#D9C5A0]'}`}
  >
    <span className={`absolute top-[3px] w-5 h-5 rounded-full bg-white transition-all ${on ? 'left-[21px]' : 'left-[3px]'}`} />
  </button>
);

export const SettingsModal: React.FC<Props> = ({ bgmOn, sfxOn, potionSettings, onChangePotionSettings, session, onToggleBgm, onToggleSfx, onClose }) => {
  // A code being issued replaces the old one, so the window stays until it has been shown.
  const [busy, setBusy] = useState(false);
  const close = () => {
    if (!busy) onClose();
  };
  const [quality, setQuality] = useState<'low' | 'mid' | 'high'>('mid');
  return (
    <DraggableModalShell
      eyebrow="Settings"
      title="설정"
      onClose={close}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              if (!sfxOn) onToggleSfx();
              setQuality('mid');
            }}
            className="px-4 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] cursor-pointer"
          >
            기본값
          </button>
          <button
            type="button"
            onClick={close}
            className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
          >
            확인
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="bg-white border border-[#EADFC8] rounded-xl px-4">
          <div className="flex items-center justify-between py-3.5 border-b border-[#EADFC8] text-[14px] font-bold">
            <span>배경음악 (BGM)</span>
            <Toggle on={bgmOn} onClick={onToggleBgm} />
          </div>
          <div className="flex items-center justify-between py-3.5 border-b border-[#EADFC8] text-[14px] font-bold">
            <span>효과음</span>
            <Toggle on={sfxOn} onClick={onToggleSfx} />
          </div>
          <div className="flex items-center justify-between py-3.5 text-[14px] font-bold">
            <span>그래픽 품질</span>
            <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5">
              {(
                [
                  { id: 'low', label: '낮음' },
                  { id: 'mid', label: '보통' },
                  { id: 'high', label: '높음' },
                ] as const
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQuality(q.id)}
                  className={`px-3 py-1 rounded-lg text-[12px] cursor-pointer ${
                    quality === q.id
                      ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                      : 'text-[#4A5170] font-semibold'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Auto potion (applies from the next dungeon entry) */}
        <div className="bg-white border border-[#EADFC8] rounded-xl px-4">
          <div className="py-3 border-b border-[#EADFC8]">
            <div className="text-[14px] font-bold">자동 물약</div>
            <div className="text-[12px] text-[#8A8DA0] mt-0.5">AUTO 사냥 중 기준 이하로 떨어지면 자동으로 마십니다. 다음 던전 입장부터 적용됩니다.</div>
          </div>
          {(
            [
              { key: 'hpThreshold', label: '체력 물약 사용 기준', options: HP_THRESHOLD_OPTIONS },
              { key: 'mpThreshold', label: '마나 물약 사용 기준', options: MP_THRESHOLD_OPTIONS },
            ] as const
          ).map((row) => (
            <div key={row.key} className="flex items-center justify-between py-3 border-b border-[#EADFC8] text-[14px] font-bold">
              <span>{row.label}</span>
              <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5">
                {row.options.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onChangePotionSettings({ [row.key]: v })}
                    className={`px-2.5 py-1 rounded-lg text-[12px] cursor-pointer tabular-nums ${
                      Math.abs(potionSettings[row.key] - v) < 0.001
                        ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                        : 'text-[#4A5170] font-semibold'
                    }`}
                  >
                    {Math.round(v * 100)}%
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between py-3.5 text-[14px] font-bold">
            <div>
              <div>물약 자동 구매</div>
              <div className="text-[12px] font-medium text-[#8A8DA0] mt-0.5">재고가 3개 미만이면 골드로 보충합니다. 골드가 없으면 회복 없이 계속 사냥합니다.</div>
            </div>
            <Toggle on={potionSettings.autoBuy} onClick={() => onChangePotionSettings({ autoBuy: !potionSettings.autoBuy })} />
          </div>
        </div>

        {session && <AccountSection session={session} busy={busy} setBusy={setBusy} />}
      </div>
    </DraggableModalShell>
  );
};

const AccountSection: React.FC<{ session: OnlineSession; busy: boolean; setBusy: (busy: boolean) => void }> = ({ session, busy, setBusy }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="bg-white border border-[#EADFC8] rounded-xl p-4 space-y-3">
      <div>
        <h3 className="text-[14px] font-bold">복구 코드</h3>
        <p className="text-[12px] text-[#4A5170] mt-0.5">
          {code ? '새 코드예요. 이전 코드는 이제 쓸 수 없어요.' : '다른 기기에서 이어 할 때 필요해요. 잃어버렸다면 새로 받아 주세요.'}
        </p>
      </div>
      {code ? (
        <RecoveryCode code={code} />
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(async () => setCode(await session.renewRecoveryCode()))}
          className="px-3.5 py-2 rounded-[10px] border border-[#D9C5A0] bg-[#FAF6EE] text-[13px] font-bold cursor-pointer disabled:opacity-50"
        >
          새 복구 코드 받기
        </button>
      )}
      {error && <p role="alert" className="text-[12px] font-bold text-[#B5483F]">{error}</p>}
      <div className="border-t border-[#EADFC8] pt-3">
        <SignOut
          disabled={busy}
          onConfirm={() => void run(async () => {
            await session.flush();
            await signOut();
            location.reload();
          })}
        />
      </div>
    </section>
  );
};
