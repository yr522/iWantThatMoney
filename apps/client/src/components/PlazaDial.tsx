import React from 'react';
import { ArrowLeftRight, Coins, Gem, Mail, Settings } from 'lucide-react';

interface Props {
  gold: number;
  starShards: number;
  /** Light the town has gathered; it decides how much of the borrowed day is left. */
  worldLight: number;
  sunsetActive: boolean;
  /** Missing where no sunset can be played: the life fields and the inn rooms. */
  onTriggerSunset?: () => void;
  /** Missing in the public demo, which has no other players. */
  currentChannel?: number;
  onOpenServer: () => void;
  mailNotification: boolean;
  onOpenMail: () => void;
  onOpenSettings: () => void;
}

const BASE_MINUTES = 161;
const LIGHT_PER_MINUTE = 250;

function dayLeft(worldLight: number): string {
  const total = BASE_MINUTES + Math.floor(worldLight / LIGHT_PER_MINUTE);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** The sky in the round window. It is always day; the sunset scene lowers the sun and brings the dusk (plaza-dial.css). */
const DialSky: React.FC = () => (
  <svg className="pd-sky" viewBox="0 0 100 100" aria-hidden="true">
    <rect className="pd-day-1" width="100" height="100" />
    <path className="pd-day-2" d="M0 34q25-9 50-2t50-3v71H0z" />
    <path className="pd-day-3" d="M0 56q28-7 54 0t46-3v47H0z" />
    <g className="pd-dusk">
      <rect className="pd-dusk-1" width="100" height="100" />
      <path className="pd-dusk-2" d="M0 34q25-9 50-2t50-3v71H0z" />
      <path className="pd-dusk-3" d="M0 56q28-7 54 0t46-3v47H0z" />
      <path className="pd-star" d="M24 20l1.2 2.8L28 24l-2.8 1.2L24 28l-1.2-2.8L20 24l2.8-1.2zM74 25l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1zM51 11l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9zM38 38l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" />
    </g>
    <g className="pd-sun">
      <circle className="pd-sun-halo" cx="54" cy="35" r="18" />
      <circle className="pd-sun-disc" cx="54" cy="35" r="12" />
    </g>
    <path className="pd-cloud-far" d="M-4 76c1-9 11-12 17-7 3-11 19-12 23-2 6-6 17-3 18 5 5-10 20-10 24 0 7-6 20-4 26 6v26H-4z" />
    <path className="pd-cloud-near" d="M-4 90c2-9 13-11 19-5 5-9 19-8 23 1 6-5 15-3 18 3 5-10 21-10 25-1 8-5 18-2 23 6v12H-4z" />
  </svg>
);

/**
 * Top right of the plaza: the sky as a round window, with the time, gold and star shards tucked behind
 * its left side, and the channel, mail and settings floating over its right side.
 */
export const PlazaDial: React.FC<Props> = ({
  gold,
  starShards,
  worldLight,
  sunsetActive,
  onTriggerSunset,
  currentChannel,
  onOpenServer,
  mailNotification,
  onOpenMail,
  onOpenSettings,
}) => {
  const time = sunsetActive ? '일몰 임박' : `낮 ${dayLeft(worldLight)}`;
  return (
    <section aria-label="시간, 재화, 시스템" className={`pd-root ${sunsetActive ? 'is-sunset' : ''} ${currentChannel ? 'has-channel' : ''}`}>
      <div className="pd-plates">
        <span className="pd-plate is-time ui-panel" title="남은 낮">{time}</span>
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
          onClick={onTriggerSunset}
          disabled={sunsetActive || !onTriggerSunset}
          aria-label={onTriggerSunset ? `${time}, 일몰 연출 보기` : time}
          title={onTriggerSunset ? '눌러서 일몰 연출 보기' : undefined}
        >
          <DialSky />
        </button>
        {currentChannel && (
          <button type="button" className="pd-float is-channel ui-panel" onClick={onOpenServer} aria-label={`채널 CH.${currentChannel}, 채널 이동`} title="채널 이동">
            CH.{currentChannel}
            <ArrowLeftRight />
          </button>
        )}
        <button type="button" className="pd-float is-mail ui-panel" onClick={onOpenMail} aria-label={mailNotification ? '우편, 받을 우편 있음' : '우편'} title="우편">
          <Mail />
          {mailNotification && <span className="ui-dot" />}
        </button>
        <button type="button" className="pd-float is-settings ui-panel" onClick={onOpenSettings} aria-label="설정" title="설정">
          <Settings />
        </button>
      </div>
    </section>
  );
};
