import React, { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { PLAZA_EVENTS, type PlazaEventId } from './plazaEvents';

const ROTATE_MS = 5000;

interface Props {
  profile: CharacterProfile;
  onOpen: (eventId: PlazaEventId) => void;
  /** Phone: icon + title only */
  compact?: boolean;
  className?: string;
}

/** Plaza entry to the event window; rotates when several events run at once */
export const EventBanner: React.FC<Props> = ({ profile, onOpen, compact, className = '' }) => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (PLAZA_EVENTS.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % PLAZA_EVENTS.length), ROTATE_MS);
    return () => window.clearInterval(id);
  }, []);

  const ev = PLAZA_EVENTS[index % PLAZA_EVENTS.length];
  if (!ev) return null;
  const alert = ev.hasAlert(profile);

  return (
    <button type="button" onClick={() => onOpen(ev.id)} className={`ui-panel ${className}`} aria-label={`이벤트: ${ev.title}`}>
      <CalendarCheck className="ph-event-icon" />
      <span className="ph-event-text">
        <b>{ev.title}</b>
        {!compact && <span>{ev.banner(profile)}</span>}
      </span>
      {alert && <span className="ui-dot" />}
    </button>
  );
};
