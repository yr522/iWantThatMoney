import React from 'react';
import { PRIEST_SCALE_MAX, PRIEST_SIDE_NAME, type PriestScaleView, type PriestSide } from '../game/priest/priestScale';

interface Props extends PriestScaleView {
  /** width in px */
  size: number;
}

/** How far the beam leans at either end (degrees), and where its ends are. */
const LEAN = 18;
const PIVOT = { x: 80, y: 22 };
const ARM = 43;
const HANG = 41;

const HEART = 'M0 21C-7 14.5-21 6-21-6.5C-21-14.5-15.2-20-8.6-20C-4.6-20-1.6-18 0-15C1.6-18 4.6-20 8.6-20C15.2-20 21-14.5 21-6.5C21 6 7 14.5 0 21Z';
const VEINS = 'M-1-13C-2-6-6-3-11 1M-3-4C-2 2-3 7-1 14M0-9C4-6 9-6 13-1M2-6C4 0 5 4 5 9';
/** The soul inside the orb: a small flame that curls at the top. */
const SOUL = 'M1 13C-7 12-10 5.500-7-1C-5-5.500 0-7 0-14C6-9 5.500-5 8-1C11 5.500 8 12 1 13ZM1 9C4 7 4 3 1-1C-2 3-3 7 1 9Z';

const Side: React.FC<{ side: PriestSide; id: string; lit: boolean; weight: number; glow: PriestScaleView['glow'][PriestSide] }> = ({ side, id, lit, weight, glow }) => {
  const body = side === 'spirit' ? <path d={HEART} /> : <circle r="20.5" />;
  return (
    <g className={`priest-side priest-side-${side}${lit ? ' is-lit' : ''}`}>
      <g fill={`url(#${id}dark-${side})`}>{body}</g>
      {/* the light inside: faint with the weight, and in full while a skill of this side flares or its state lasts */}
      <g className="priest-side-light" style={{ opacity: lit ? 1 : weight * 0.34 }}>
        <Light side={side} id={id} />
      </g>
      {glow.count > 0 && (
        <g key={glow.count} className={`priest-side-flare${glow.soft ? ' is-soft' : ''}`}>
          <Light side={side} id={id} />
        </g>
      )}
      <g className="priest-side-rim" fill="none" strokeWidth="1.8">
        {body}
      </g>
      <ellipse cx="-8" cy="-11" rx="5.5" ry="3" fill="#fff" opacity="0.34" transform="rotate(-32 -8 -11)" />
    </g>
  );
};

const Light: React.FC<{ side: PriestSide; id: string }> = ({ side, id }) => (
  <>
    <circle r="36" fill={`url(#${id}halo-${side})`} />
    {side === 'spirit' ? <path d={HEART} fill={`url(#${id}light-spirit)`} /> : <circle r="20.5" fill={`url(#${id}light-holy)`} />}
    {side === 'spirit' ? (
      <path d={VEINS} fill="none" stroke="#D6FFE6" strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
    ) : (
      <path d={SOUL} fill="#FFFDF2" fillRule="evenodd" opacity="0.92" />
    )}
  </>
);

/** 성직자의 저울: a green heart on the left, a golden soul on the right. The side whose skills were used more hangs lower. */
export const PriestScaleGauge: React.FC<Props> = ({ value, state, left, glow, size }) => {
  const id = React.useId();
  const share = value / PRIEST_SCALE_MAX;
  const angle = share * LEAN;
  const rad = (angle * Math.PI) / 180;
  // the pans hang straight down from the ends of the beam
  const pan = (way: 1 | -1) => ({ transform: `translate(${PIVOT.x + way * ARM * Math.cos(rad)}px, ${PIVOT.y + way * ARM * Math.sin(rad)}px)` });
  const sides = [
    { side: 'spirit', way: -1 },
    { side: 'holy', way: 1 },
  ] as const;
  const status = state ? `${PRIEST_SIDE_NAME[state]} 상태` : value === 0 ? '균형' : `${PRIEST_SIDE_NAME[value < 0 ? 'spirit' : 'holy']} 쪽 ${Math.abs(value)} / ${PRIEST_SCALE_MAX}`;

  return (
    <div
      className={`priest-scale${state ? ` priest-scale-${state}` : ''}`}
      style={{ width: size }}
      role="meter"
      aria-label="성직자 저울"
      aria-valuemin={-PRIEST_SCALE_MAX}
      aria-valuemax={PRIEST_SCALE_MAX}
      aria-valuenow={value}
      aria-valuetext={status}
      title={`저울 · ${status}`}
    >
      <svg viewBox="0 0 160 122" width={size} aria-hidden="true">
        <defs>
          <radialGradient id={`${id}dark-spirit`} cx="0.4" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#1C4A3A" />
            <stop offset="1" stopColor="#06110F" />
          </radialGradient>
          <radialGradient id={`${id}dark-holy`} cx="0.4" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#5D4A22" />
            <stop offset="1" stopColor="#15100A" />
          </radialGradient>
          <radialGradient id={`${id}light-spirit`} cx="0.5" cy="0.45" r="0.62">
            <stop offset="0" stopColor="#E9FFF2" />
            <stop offset="0.42" stopColor="#5CF0A4" />
            <stop offset="1" stopColor="#0C9A5B" />
          </radialGradient>
          <radialGradient id={`${id}light-holy`} cx="0.5" cy="0.5" r="0.55">
            <stop offset="0" stopColor="#FFF9E2" />
            <stop offset="0.5" stopColor="#FFD873" />
            <stop offset="1" stopColor="#D8932A" />
          </radialGradient>
          <radialGradient id={`${id}halo-spirit`}>
            <stop offset="0.35" stopColor="#3BE08F" stopOpacity="0.6" />
            <stop offset="1" stopColor="#3BE08F" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}halo-holy`}>
            <stop offset="0.35" stopColor="#FFD25E" stopOpacity="0.62" />
            <stop offset="1" stopColor="#FFD25E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}metal`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF3D4" />
            <stop offset="1" stopColor="#A98B55" />
          </linearGradient>
        </defs>
        {/* a cross for a post */}
        <path d={`M${PIVOT.x - 1.8} 8h3.600v90h-3.600z`} fill={`url(#${id}metal)`} />
        <path d="M66 101q14-7 28 0v3h-28z" fill={`url(#${id}metal)`} />
        <g className="priest-scale-beam" style={{ transform: `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${angle}deg)` }}>
          <path d={`M${-ARM} -1.200Q0 -4.500 ${ARM} -1.200V1.200Q0 3 ${-ARM} 1.200Z`} fill={`url(#${id}metal)`} />
          <circle r="4" fill={`url(#${id}metal)`} />
        </g>
        {sides.map(({ side, way }) => (
          <g key={side} className="priest-scale-pan" style={pan(way)}>
            <path d={`M0 0L-15 ${HANG - 16}M0 0L15 ${HANG - 16}`} stroke="#D9C294" strokeWidth="1" opacity="0.75" />
            <g transform={`translate(0 ${HANG})`}>
              <Side side={side} id={id} lit={state === side} weight={Math.max(0, way * share)} glow={glow[side]} />
            </g>
          </g>
        ))}
      </svg>
      <div className="priest-scale-name" aria-hidden="true">
        {state && (
          <>
            <span>{PRIEST_SIDE_NAME[state]}</span>
            <i style={{ transform: `scaleX(${left})` }} />
          </>
        )}
      </div>
    </div>
  );
};
