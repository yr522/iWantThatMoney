import React, { useState } from 'react';
import type { CharacterProfile } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';
import { AttendanceGrid } from './AttendanceGrid';
import { attendanceState, type PlazaEventId, PLAZA_EVENTS } from './plazaEvents';

interface Props {
  profile: CharacterProfile;
  initialEventId?: PlazaEventId;
  onClose: () => void;
  onClaimAttendance: () => void;
}

/** Time-limited / recurring rewards. New events are added to PLAZA_EVENTS and get a tab here. */
export const EventModal: React.FC<Props> = ({
  profile,
  initialEventId,
  onClose,
  onClaimAttendance,
}) => {
  const [eventId, setEventId] = useState<PlazaEventId>(initialEventId ?? PLAZA_EVENTS[0].id);
  const attendance = attendanceState(profile);

  return (
    <DraggableModalShell
      eyebrow="Events"
      title="이벤트"
      variant="reward"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={() => {
            if (attendance.claimable) onClaimAttendance();
          }}
          disabled={!attendance.claimable}
          className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer disabled:opacity-50 disabled:cursor-default"
        >
          모두 받기
        </button>
      }
    >
      {/* Event list: segment tabs now, becomes a side list once there are many */}
      <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5 mb-3.5">
        {PLAZA_EVENTS.map((ev) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => setEventId(ev.id)}
            className={`relative px-3.5 py-1.5 rounded-lg text-[13px] cursor-pointer ${
              eventId === ev.id
                ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                : 'text-[#4A5170] font-semibold'
            }`}
          >
            {ev.title}
            {ev.hasAlert(profile) && <span className="ui-dot absolute top-1 right-1" />}
          </button>
        ))}
      </div>

      {eventId === 'attendance' && (
        <div className="space-y-3">
          <AttendanceGrid daysDone={attendance.daysDone} claimedToday={attendance.claimedToday} onClaim={onClaimAttendance} />
          <div className="bg-white border border-[#EADFC8] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-[13px] font-bold tabular-nums">이번 주 출석 {attendance.daysDone} / 7</span>
            <div className="flex-1 max-w-[220px] h-2 rounded-full bg-[#EADFC8] overflow-hidden">
              <div
                className="h-full bg-[#E5A032] rounded-full"
                style={{ width: `${Math.round((attendance.daysDone / 7) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </DraggableModalShell>
  );
};
