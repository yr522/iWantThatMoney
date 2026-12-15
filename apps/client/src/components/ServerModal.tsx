import React, { useState } from 'react';
import { PLAZA_CHANNELS } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  currentChannel: number;
  /** People in each channel; empty until the server has answered. */
  counts: number[];
  onChangeChannel: (ch: number) => void;
  onClose: () => void;
}

const CHANNELS = Array.from({ length: PLAZA_CHANNELS }, (_, i) => i + 1);

export const ServerModal: React.FC<Props> = ({ currentChannel, counts, onChangeChannel, onClose }) => {
  const [selectedCh, setSelectedCh] = useState(currentChannel);

  return (
    <DraggableModalShell
      eyebrow="Channel"
      title="채널 이동"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-[12px] text-[#4A453D]">광장에서는 같은 채널 사람만 보여요. 여관 방과 던전은 함께 써요.</span>
          <button
            type="button"
            onClick={() => {
              if (selectedCh !== currentChannel) onChangeChannel(selectedCh);
              onClose();
            }}
            className="shrink-0 whitespace-nowrap px-4 py-2 rounded-[10px] bg-[#B3262E] text-[13px] font-bold text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer"
          >
            채널 이동
          </button>
        </>
      }
    >
      <div className="space-y-2">
        {CHANNELS.map((ch) => {
          const active = selectedCh === ch;
          const isCurrent = currentChannel === ch;
          return (
            <button
              key={ch}
              type="button"
              onClick={() => setSelectedCh(ch)}
              className={`w-full text-left flex items-center gap-3.5 rounded-xl bg-white cursor-pointer ${
                active ? 'border-2 border-[#B3262E] px-[15px] py-[13px]' : 'border border-[#E3DCCD] px-4 py-3.5'
              }`}
            >
              <span
                className={`w-[18px] h-[18px] rounded-full shrink-0 bg-white ${
                  active ? 'border-[5px] border-[#B3262E]' : 'border-2 border-[#C9BFAC]'
                }`}
              />
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-extrabold text-[#1E1E1E] flex items-center gap-2">
                  <span>CH.{ch}</span>
                  {isCurrent && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#ECE6DA] text-[#4A453D]">현재</span>
                  )}
                </div>
                <div className="text-[12px] text-[#4A453D] mt-0.5">{counts.length ? `${counts[ch - 1]}명` : '확인 중'}</div>
              </div>
            </button>
          );
        })}
      </div>
    </DraggableModalShell>
  );
};
