import React, { useState } from 'react';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  currentChannel: number;
  onChangeChannel: (ch: number) => void;
  onClose: () => void;
}

const CHANNELS = [
  { id: 1, status: '쾌적' },
  { id: 2, status: '보통' },
  { id: 3, status: '쾌적' },
  { id: 4, status: '쾌적' },
];

export const ServerModal: React.FC<Props> = ({ currentChannel, onChangeChannel, onClose }) => {
  const [selectedCh, setSelectedCh] = useState(currentChannel);

  return (
    <DraggableModalShell
      eyebrow="Server"
      title="서버 전환"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-[12px] text-[#4A5170]">채널 이동 시 현재 광장 위치가 유지됩니다.</span>
          <button
            type="button"
            onClick={() => {
              if (selectedCh !== currentChannel) onChangeChannel(selectedCh);
              onClose();
            }}
            className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
          >
            채널 이동
          </button>
        </>
      }
    >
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
                active ? 'border-2 border-[#E5A032] px-[15px] py-[13px]' : 'border border-[#EADFC8] px-4 py-3.5'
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
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#EFE8DA] text-[#4A5170]">현재</span>
                  )}
                </div>
                <div className="text-[12px] text-[#4A5170] mt-0.5">{ch.status}</div>
              </div>
            </button>
          );
        })}
      </div>
    </DraggableModalShell>
  );
};
