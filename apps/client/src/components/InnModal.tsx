import React, { useState } from 'react';
import { INN_HOURS, INN_ROOM_COUNT, type InnHours, type InnListing, type InnRefusal } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';
import { formatLeft, useNow } from './time';

/** What the server last said about the inn, with durations turned into local clock times. */
export interface InnState {
  rooms: Array<InnListing & { endsAt: number }>;
  /** When this player may rent again; in the past when they may now. */
  rentAt: number;
}

export const INN_REFUSALS: Record<InnRefusal, string> = {
  taken: '방금 다른 사람이 빌린 방이에요. 다른 방을 골라 주세요.',
  used: '방은 하루에 한 번만 빌릴 수 있어요.',
  ended: '대여가 끝난 방이에요.',
  failed: '지금은 처리하지 못했어요. 잠시 후 다시 눌러 주세요.',
};

interface InnModalProps {
  selfId: string;
  /** The demo has no server, so there is nothing to rent. */
  online: boolean;
  connected: boolean;
  /** null until the server answers. */
  inn: InnState | null;
  refusal: InnRefusal | null;
  onRent: (room: number, hours: InnHours) => void;
  onEnter: (room: number) => void;
  onClose: () => void;
}

export const InnModal: React.FC<InnModalProps> = ({ selfId, online, connected, inn, refusal, onRent, onEnter, onClose }) => {
  const [hours, setHours] = useState<InnHours>(1);
  const now = useNow(1000);
  const ready = online && connected && inn !== null;
  const waitMs = inn ? inn.rentAt - now : 0;
  const mayRent = ready && waitMs <= 0;

  const note = !online
    ? '여관은 서버에 접속했을 때만 쓸 수 있어요.'
    : !ready
      ? '여관에 연결하는 중이에요.'
      : refusal
        ? INN_REFUSALS[refusal]
        : mayRent
          ? '방은 하루에 한 번 빌릴 수 있고, 밤 12시에 초기화돼요.'
          : `오늘은 방을 빌렸어요. ${formatLeft(waitMs)} 뒤에 다시 빌릴 수 있어요.`;

  return (
    <DraggableModalShell title="낮잠 여관" variant="compact" tone="theme" onClose={onClose}>
      <div className="inn">
        <div className="inn-hours" role="group" aria-label="이용 시간">
          <span>이용 시간</span>
          {INN_HOURS.map((h) => (
            <button key={h} type="button" aria-pressed={hours === h} disabled={!mayRent} onClick={() => setHours(h)}>
              {h}시간
            </button>
          ))}
        </div>

        <ul className="inn-rooms">
          {Array.from({ length: INN_ROOM_COUNT }, (_, i) => i + 1).map((no) => {
            const rental = inn?.rooms.find((r) => r.room === no && r.endsAt > now);
            return (
              <li key={no} className={rental ? 'is-rented' : undefined}>
                <b>{no}호실</b>
                <div>
                  <strong>{rental ? (rental.ownerId === selfId ? '내가 빌린 방' : `${rental.owner}의 방`) : '빈방'}</strong>
                  {rental && <span>{formatLeft(rental.endsAt - now)} 남음 · {rental.guests}명</span>}
                </div>
                {rental ? (
                  <button type="button" className="ui-btn-point" disabled={!ready} onClick={() => onEnter(no)}>들어가기</button>
                ) : (
                  <button type="button" className="ui-btn-sub" disabled={!mayRent} onClick={() => onRent(no, hours)}>{hours}시간 빌리기</button>
                )}
              </li>
            );
          })}
        </ul>
        <p className={`inn-note${refusal ? ' is-danger' : ''}`} role="status">{note}</p>
      </div>
    </DraggableModalShell>
  );
};
