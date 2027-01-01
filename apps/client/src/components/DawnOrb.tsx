import React from 'react';
import { DAWN_GAUGE_MAX, DAWN_GAUGE_MOON, DAWN_STAGE_NAME, type DawnStage } from '../game/knight/dawnGauge';

interface Props {
  value: number;
  stage: DawnStage;
  /** diameter in px */
  size: number;
}

/** Water surface: a gentle wave with everything below it. */
const WAVE = 'M0 6 Q25 0 50 6 T100 6 T150 6 T200 6 V200 H0 Z';

const STARS = [
  [24, 66, 1.3],
  [38, 34, 1.7],
  [52, 78, 1.1],
  [63, 48, 1.4],
  [74, 27, 1.2],
  [80, 63, 1.6],
  [31, 88, 1.2],
] as const;

/**
 * 기사의 여명 게이지. The orb fills twice: first with the dark blue of 월야, then, from the bottom again, with a blue that
 * turns into morning glow for 여명.
 */
export const DawnOrb: React.FC<Props> = ({ value, stage, size }) => {
  const night = Math.min(1, value / DAWN_GAUGE_MOON);
  const dawn = Math.max(0, (value - DAWN_GAUGE_MOON) / (DAWN_GAUGE_MAX - DAWN_GAUGE_MOON));
  // +8: the crest of the wave also has to leave the orb when it is empty, and to pass the top when it is full
  const level = (part: number) => `translateY(${104 - part * 112}px)`;
  const id = React.useId();

  return (
    <div
      className={`dawn-orb dawn-orb-${stage}`}
      style={{ width: size, height: size }}
      role="meter"
      aria-label="여명 게이지"
      aria-valuemin={0}
      aria-valuemax={DAWN_GAUGE_MAX}
      aria-valuenow={Math.round(value)}
      aria-valuetext={DAWN_STAGE_NAME[stage] || '모으는 중'}
      title={`여명 게이지 ${Math.round(value)} / ${DAWN_GAUGE_MAX}`}
    >
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <defs>
          <clipPath id={`${id}c`}>
            <circle cx="50" cy="50" r="47" />
          </clipPath>
          <linearGradient id={`${id}n`} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#27509F" />
            <stop offset="0.42" stopColor="#122560" />
            <stop offset="1" stopColor="#04060F" />
          </linearGradient>
          <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#2F63C9" />
            <stop offset="0.46" stopColor="#6E95E2" />
            <stop offset="0.7" stopColor="#F0A98C" />
            <stop offset="0.88" stopColor="#FFC37A" />
            <stop offset="1" stopColor="#FFE9BE" />
          </linearGradient>
          <radialGradient id={`${id}g`} cx="0.36" cy="0.26" r="0.8">
            <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.07" />
            <stop offset="0.72" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.5" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="47" fill="rgba(13,17,32,0.72)" />
        <g clipPath={`url(#${id}c)`}>
          {/* the clip follows the water, so the sky inside keeps still while it rises */}
          {[
            { key: 'n', part: night, line: '#7FA6F2' },
            { key: 'd', part: dawn, line: '#FFF1D2' },
          ].map(({ key, part, line }) => (
            <g key={key}>
              <clipPath id={`${id}${key}w`}>
                <path className="dawn-orb-wave" d={WAVE} style={{ ['--dawn-level' as string]: level(part) }} />
              </clipPath>
              <g clipPath={`url(#${id}${key}w)`}>
                <rect width="100" height="100" fill={`url(#${id}${key})`} />
                {key === 'n' && STARS.map(([x, y, r], i) => <circle key={i} className="dawn-orb-star" cx={x} cy={y} r={r} fill="#DCE8FF" style={{ animationDelay: `${i * -0.7}s` }} />)}
              </g>
              <path className="dawn-orb-wave" d={WAVE} fill="none" stroke={line} strokeWidth="1.6" strokeOpacity={part > 0 && part < 1 ? 0.85 : 0} style={{ ['--dawn-level' as string]: level(part) }} />
            </g>
          ))}
        </g>
        <circle cx="50" cy="50" r="47" fill={`url(#${id}g)`} />
        <circle className="dawn-orb-rim" cx="50" cy="50" r="47.5" fill="none" strokeWidth="2.4" />
      </svg>
      {stage > 0 && <span className="dawn-orb-name">{DAWN_STAGE_NAME[stage]}</span>}
    </div>
  );
};
