import React from 'react';
import { CalendarCheck } from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { PLAZA_EVENTS, type PlazaEventId } from './plazaEvents';

interface Props {
  profile: CharacterProfile;
  onOpen: (eventId: PlazaEventId) => void;
  /** Phone: pill under the channel button */
  compact?: boolean;
  className?: string;
}

/** Plaza entry to the event window; opens on the first event that has something to claim */
export const EventBanner: React.FC<Props> = ({ profile, onOpen, compact, className = '' }) => {
  const alerted = PLAZA_EVENTS.find((ev) => ev.hasAlert(profile));
  const target = alerted ?? PLAZA_EVENTS[0];
  if (!target) return null;

  return (
    <button
      type="button"
      onClick={() => onOpen(target.id)}
      className={`${compact ? 'ui-panel' : 'ph-cta-sub ui-btn-sub'} ${className}`}
    >
      <CalendarCheck />
      이벤트
      {alerted && <span className="ui-dot" />}
    </button>
  );
};
