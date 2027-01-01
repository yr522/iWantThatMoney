import React from 'react';
import { clockText, daylightAt, moonWay, phaseAt, sunWay, useGameHour } from '../game/dayCycle';
import { ArrowLeftRight, Bell, Coins, Gem, Mail, Settings } from 'lucide-react';
import { getMenuHotkeyLabel, withHotkey } from './windowHotkeys';

interface Props {
  gold: number;
  starShards: number;
  sunsetActive: boolean;
  /** Missing where no sunset can be played: the life fields and the inn rooms. */
  onTriggerSunset?: () => void;
  /** Missing in the public demo, which has no other players. */
  currentChannel?: number;
  onOpenServer: () => void;
  noticeUnread: boolean;
  onOpenNotice: () => void;
  mailNotification: boolean;
  onOpenMail: () => void;
  onOpenSettings: () => void;
}

/** Where something `way` (0..1) along its path over the sky stands: up from the left, down on the right. */
const onArc = (way: number | null) => ({
  transform: way === null ? 'translate(50px, 118px)' : `translate(${(50 - 34 * Math.cos(Math.PI * way)).toFixed(1)}px, ${(92 - 64 * Math.sin(Math.PI * way)).toFixed(1)}px)`,
  // Under the horizon it goes back to the start unseen.
  opacity: way === null ? 0 : 1,
});

/** The sky of the hour in the round window. The sunset scene plays over it (plaza-dial.css). */
const DialSky: React.FC<{ hour: number }> = ({ hour }) => {
  const { warm, night } = daylightAt(hour);
  return (
    <svg className="pd-sky" viewBox="0 0 100 100" aria-hidden="true">
      <rect className="pd-day-1" width="100" height="100" />
      <path className="pd-day-2" d="M0 34q25-9 50-2t50-3v71H0z" />
      <path className="pd-day-3" d="M0 56q28-7 54 0t46-3v47H0z" />
      <g className="pd-warm" style={{ opacity: warm }}>
        <rect className="pd-dusk-1" width="100" height="100" />
        <path className="pd-dusk-2" d="M0 34q25-9 50-2t50-3v71H0z" />
        <path className="pd-dusk-3" d="M0 56q28-7 54 0t46-3v47H0z" />
      </g>
      <g className="pd-night" style={{ opacity: night }}>
        <rect className="pd-night-1" width="100" height="100" />
        <path className="pd-night-2" d="M0 34q25-9 50-2t50-3v71H0z" />
        <path className="pd-night-3" d="M0 56q28-7 54 0t46-3v47H0z" />
        <path className="pd-star" d="M24 20l1.2 2.8L28 24l-2.8 1.2L24 28l-1.2-2.8L20 24l2.8-1.2zM74 25l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1zM51 11l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9zM38 38l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" />
      </g>
      <g className="pd-sun">
        <g className="pd-orb" style={onArc(sunWay(hour))}>
          <circle className="pd-sun-halo" r="18" />
          <circle className="pd-sun-disc" r="12" />
        </g>
      </g>
      <g className="pd-orb" style={onArc(moonWay(hour))}>
        <path className="pd-moon" d="M4-11.500A12 12 0 1 0 11.500 5.500 10 10 0 0 1 4-11.500z" />
      </g>
      <path className="pd-cloud-far" d="M-4 76c1-9 11-12 17-7 3-11 19-12 23-2 6-6 17-3 18 5 5-10 20-10 24 0 7-6 20-4 26 6v26H-4z" />
      <path className="pd-cloud-near" d="M-4 90c2-9 13-11 19-5 5-9 19-8 23 1 6-5 15-3 18 3 5-10 21-10 25-1 8-5 18-2 23 6v12H-4z" />
      <path className="pd-cloud-night" style={{ opacity: night * 0.72 }} d="M-4 76c1-9 11-12 17-7 3-11 19-12 23-2 6-6 17-3 18 5 5-10 20-10 24 0 7-6 20-4 26 6v26H-4z" />
    </svg>
  );
};

const GLINT = 'M5 0l1.200 3.800L10 5 6.200 6.200 5 10 3.800 6.200 0 5l3.800-1.200z';

/** The exclamation mark over the corner of the bell, with a glow and two glints that twinkle in turn. */
const UnreadMark: React.FC = () => (
  <>
    <span className="pd-glow" aria-hidden="true" />
    <svg className="pd-alert" viewBox="0 0 24 34" aria-hidden="true">
      <path d="M9.500 3.500Q15 1.500 20.500 3.500 21.500 11 16 21.500 13.500 24 11 21.500 8 11 9.500 3.500z" />
      <circle cx="11.500" cy="28.500" r="3.400" />
    </svg>
    <svg className="pd-glint" viewBox="0 0 10 10" aria-hidden="true"><path d={GLINT} /></svg>
    <svg className="pd-glint is-late" viewBox="0 0 10 10" aria-hidden="true"><path d={GLINT} /></svg>
  </>
);

/**
 * Top right of the plaza: the sky as a round window, with the time, gold and star shards tucked behind
 * its left side, and the channel, notices, mail and settings floating over its right side.
 */
export const PlazaDial: React.FC<Props> = ({
  gold,
  starShards,
  sunsetActive,
  onTriggerSunset,
  currentChannel,
  onOpenServer,
  noticeUnread,
  onOpenNotice,
  mailNotification,
  onOpenMail,
  onOpenSettings,
}) => {
  const hour = useGameHour();
  const time = sunsetActive ? '일몰 임박' : clockText(hour);
  // Only a sun that is up can be pulled down.
  const playSunset = phaseAt(hour) === 'day' ? onTriggerSunset : undefined;
  return (
    <section aria-label="시간, 재화, 시스템" className={`pd-root ${sunsetActive ? 'is-sunset' : ''} ${currentChannel ? 'has-channel' : ''}`}>
      <div className="pd-plates">
        <span className="pd-plate is-time ui-panel" title="지금 시각">{time}</span>
        <span className="pd-plate is-gold ui-panel" title="골드">
          <Coins aria-hidden />
          <span><span className="sr-only">골드 </span>{gold.toLocaleString()}</span>
        </span>
        <span className="pd-plate is-shard ui-panel" title="별조각">
          <Gem aria-hidden />
          <span><span className="sr-only">별조각 </span>{starShards.toLocaleString()}</span>
        </span>
      </div>
      <div className="pd-window">
        <button
          type="button"
          className="pd-dial"
          onClick={playSunset}
          disabled={sunsetActive || !playSunset}
          aria-label={playSunset ? `${time}, 일몰 연출 보기` : time}
          title={playSunset ? '눌러서 일몰 연출 보기' : undefined}
        >
          <DialSky hour={hour} />
        </button>
        {currentChannel && (
          <button type="button" className="pd-float is-channel ui-panel" onClick={onOpenServer} aria-label={`채널 CH.${currentChannel}, 채널 이동`} title="채널 이동">
            CH.{currentChannel}
            <ArrowLeftRight />
          </button>
        )}
        <button type="button" className="pd-float is-notice ui-panel" onClick={onOpenNotice} aria-label={noticeUnread ? '공지사항과 업데이트 노트, 확인할 공지 있음' : '공지사항과 업데이트 노트'} title={withHotkey('공지사항 · 업데이트 노트', 'notice')} aria-keyshortcuts={getMenuHotkeyLabel('notice')}>
          <Bell />
          {noticeUnread && <UnreadMark />}
        </button>
        <button type="button" className="pd-float is-mail ui-panel" onClick={onOpenMail} aria-label={mailNotification ? '우편, 받을 우편 있음' : '우편'} title={withHotkey('우편', 'mail')} aria-keyshortcuts={getMenuHotkeyLabel('mail')}>
          <Mail />
          {mailNotification && <span className="ui-dot" />}
        </button>
        <button type="button" className="pd-float is-settings ui-panel" onClick={onOpenSettings} aria-label="설정" title={withHotkey('설정', 'settings')} aria-keyshortcuts={getMenuHotkeyLabel('settings')}>
          <Settings />
        </button>
      </div>
    </section>
  );
};
