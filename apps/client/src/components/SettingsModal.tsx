import React, { useState } from 'react';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  initialTab?: 'settings' | 'server';
  bgmOn: boolean;
  currentChannel: number;
  onToggleBgm: () => void;
  onChangeChannel: (ch: number) => void;
  onClose: () => void;
}

const CHANNELS = [
  { id: 1, status: '쾌적' },
  { id: 2, status: '보통' },
  { id: 3, status: '쾌적' },
  { id: 4, status: '쾌적' },
];

export const SettingsModal: React.FC<Props> = ({
  initialTab = 'settings',
  bgmOn,
  currentChannel,
  onToggleBgm,
  onChangeChannel,
  onClose,
}) => {
  const [tab, setTab] = useState<'settings' | 'server'>(initialTab);
  const [sfxOn, setSfxOn] = useState(true);
  const [quality, setQuality] = useState<'low' | 'mid' | 'high'>('mid');
  const [selectedCh, setSelectedCh] = useState(currentChannel);

  return (
    <DraggableModalShell
      eyebrow="Settings"
      title="설정 / 서버 전환"
      onClose={onClose}
      footer={
        tab === 'settings' ? (
          <>
            <button
              type="button"
              onClick={() => {
                setSfxOn(true);
                setQuality('mid');
              }}
              className="px-4 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] cursor-pointer"
            >
              기본값
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
            >
              확인
            </button>
          </>
        ) : (
          <>
            <span className="mr-auto text-[12px] text-[#4A5170]">
              채널 이동 시 현재 광장 위치가 유지됩니다.
            </span>
            <button
              type="button"
              onClick={() => {
                if (selectedCh !== currentChannel) {
                  onChangeChannel(selectedCh);
                }
                onClose();
              }}
              className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
            >
              채널 이동
            </button>
          </>
        )
      }
    >
      {/* Tabs */}
      <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5 mb-4">
        {[
          { id: 'settings', label: '설정' },
          { id: 'server', label: '서버 전환' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'settings' | 'server')}
            className={`px-4 py-1.5 rounded-lg text-[13px] cursor-pointer ${
              tab === t.id
                ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                : 'text-[#4A5170] font-semibold'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'settings' ? (
        <div className="bg-white border border-[#EADFC8] rounded-xl px-4">
          <div className="flex items-center justify-between py-3.5 border-b border-[#EADFC8] text-[14px] font-bold">
            <span>배경음악 (BGM)</span>
            <button
              type="button"
              onClick={onToggleBgm}
              aria-pressed={bgmOn}
              className={`w-11 h-[26px] rounded-full relative transition cursor-pointer ${
                bgmOn ? 'bg-[#E5A032]' : 'bg-[#D9C5A0]'
              }`}
            >
              <span
                className={`absolute top-[3px] w-5 h-5 rounded-full bg-white transition-all ${
                  bgmOn ? 'left-[21px]' : 'left-[3px]'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-3.5 border-b border-[#EADFC8] text-[14px] font-bold">
            <span>효과음</span>
            <button
              type="button"
              onClick={() => setSfxOn((v) => !v)}
              aria-pressed={sfxOn}
              className={`w-11 h-[26px] rounded-full relative transition cursor-pointer ${
                sfxOn ? 'bg-[#E5A032]' : 'bg-[#D9C5A0]'
              }`}
            >
              <span
                className={`absolute top-[3px] w-5 h-5 rounded-full bg-white transition-all ${
                  sfxOn ? 'left-[21px]' : 'left-[3px]'
                }`}
              />
            </button>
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
      ) : (
        <div className="space-y-2">
          {CHANNELS.map((ch) => {
            const active = selectedCh === ch.id;
            const isCurrent = currentChannel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedCh(ch.id)}
                className={`w-full text-left flex items-center gap-3.5 rounded-xl bg-white cursor-pointer ${
                  active
                    ? 'border-2 border-[#E5A032] px-[15px] py-[13px]'
                    : 'border border-[#EADFC8] px-4 py-3.5'
                }`}
              >
                <span
                  className={`w-[18px] h-[18px] rounded-full shrink-0 bg-white ${
                    active ? 'border-[5px] border-[#E5A032]' : 'border-2 border-[#D9C5A0]'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-extrabold text-[#1A2238] flex items-center gap-2">
                    <span>CH.{ch.id}</span>
                    {isCurrent && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#EFE8DA] text-[#4A5170]">
                        현재
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-[#4A5170] mt-0.5">{ch.status}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </DraggableModalShell>
  );
};
