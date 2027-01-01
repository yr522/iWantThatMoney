import React from 'react';
import { PRIEST_SCALE_MAX, PRIEST_SIDE_NAME, type PriestScaleView, type PriestSide } from '../game/priest/priestScale';

interface Props extends PriestScaleView {
  /** width in px */
  size: number;
}

/** How far the beam leans at either end (degrees), where it turns, its half length and how far down the pans hang. */
const LEAN = 17;
const PIVOT = { x: 80, y: 26 };
const ARM = 50;
const HANG = 62;

// Everything is a flat silhouette: no outline and no shading, as the user asked.

/** Stand, from the finial to the foot, around the pivot. One half; the other is its mirror image. */
const STAND =
  'M0-25C1.3-20.5 5.4-15.5 5.4-11.5C5.4-8 2.3-5.5 2-2.5L2 0C4.6 2 5 7 3.6 11.5C4.8 12 5 14 3.4 14.8C2.7 15.5 2.6 16.5 2.7 18L2.8 34C4.2 35 4.2 37.5 3 38.5C5 40 5 43.5 3 45C4 46 3.8 47.5 2.9 48L2.9 56C4.2 57 4.2 59 3 60C4.3 61 4.3 63 3.2 64C3.3 68 4 71 5.8 73.5C6.2 75 5.8 76 5 76.5C10 78.5 19 80 19.6 83.5C19.6 86.5 10 88 0 88Z';
/** Right arm of the beam: it rises to a shoulder and sinks into the ball at its end. */
const BEAM = 'M0-2.6C6-3.2 10-7.2 20-6C31-4.8 38 1.8 50-1L50 1.2C38 5.8 31 1.4 20-1.2C12-2.8 7 0 4.5 5.5L0 6Z';
const METAL = '#EBD5A4';
const DISH = 'M-24.5 0C-16-1.8 16-1.8 24.5 0C24.2 1.6 22.8 2.2 21.8 3.2C17 8 8 9 0 9C-8 9-17 8-21.8 3.2C-22.8 2.2-24.2 1.6-24.5 0Z';

/** A heart in pieces, the dark of the gaps being its drawing (a stroke of the same colour fattens them to set how wide the gaps are): great vessels above, chambers below. Drawn in a box of 100 x 148. */
const HEART = [
  'M31 8C34 3 41 1 44 3L50 18C52 19 53 18 52 12C54 7 59 6 61 8L62 18C63 19 64 18 64 12C66 7 72 6 74 9L74 19C79 22 83 27 83 31C79 33 76 33 72 32C62 29 50 37 44 48C40 52 35 57 31 55C27 51 28 47 29 42C31 35 36 32 36 26Z',
  'M12 21C16 16 22 14 25 17L31 25C31 30 26 34 23 40C21 41 20 40 19 37C18 31 15 26 12 21Z',
  'M61 42C68 35 77 34 95 33C100 36 101 43 99 47L83 45C77 47 69 45 61 42Z',
  'M22 47C26 52 28 59 25 66C20 74 12 79 5 81C1 77 2 67 6 60C10 53 16 49 22 47Z',
  'M12 88C18 86 22 90 23 97C23 106 23 114 22 122C14 114 6 104 6 95C6 91 8 89 12 88Z',
  'M47 52C58 48 68 50 69 58C70 68 65 82 62 99C66 93 67 87 72 86C78 86 76 96 73 104C70 110 66 116 64 122C71 117 75 110 78 108C82 113 82 124 81 133C76 145 66 148 58 145C44 141 28 128 26 118C25 112 26 107 28 103C33 104 34 109 36 114C38 105 33 99 27 92C20 84 24 70 47 52Z',
  'M79 50C87 50 95 59 96 68C97 75 97 78 96 81C88 82 82 81 75 77C73 72 78 61 79 50Z',
  'M85 90C91 88 97 90 98 95C98 105 93 117 90 129C91 114 88 103 84 97Z',
].join('');
const HEART_AT = 'scale(0.315) translate(-51 -82)';
/** A round soul trailing a crooked flame. */
const SOUL = 'M3.3-12.4A12.9 12.9 0 1 1-6.6-11.1Q-7.8-12.5-7.3-13.9Q-4.8-14-2-16.7Q-6.2-18.4-5.8-20.7Q-3-24.7 6.8-25.2Q1.5-23.5-.6-20.9Q7.2-18.2 9.4-15.4Q5.5-15.2 3.3-12.4Z';
const SOUL_AT = 'translate(0 8.2) scale(1.14)';

const Shape: React.FC<{ side: PriestSide; fill: string }> = ({ side, fill }) =>
  side === 'spirit' ? <path d={HEART} transform={HEART_AT} fill={fill} stroke={fill} strokeWidth="4" strokeLinejoin="round" /> : <path d={SOUL} transform={SOUL_AT} fill={fill} />;

const Side: React.FC<{ side: PriestSide; id: string; lit: boolean; weight: number; glow: PriestScaleView['glow'][PriestSide] }> = ({ side, id, lit, weight, glow }) => (
  <g className={`priest-side priest-side-${side}${lit ? ' is-lit' : ''}`}>
    <Shape side={side} fill={side === 'spirit' ? '#1F8257' : '#B98A30'} />
    {/* the light: faint with the weight, and in full while a skill of this side flares or its state lasts */}
    <g className="priest-side-light" style={{ opacity: lit ? 1 : weight * 0.6 }}>
      <Light side={side} id={id} core={lit} />
    </g>
    {glow.count > 0 && (
      <g key={glow.count} className={`priest-side-flare${glow.soft ? ' is-soft' : ''}`}>
        <Light side={side} id={id} core={!glow.soft} />
      </g>
    )}
  </g>
);

/** `core`: the soul burns white in the middle; only at full strength, as half-clear white looks grey. */
const Light: React.FC<{ side: PriestSide; id: string; core: boolean }> = ({ side, id, core }) => (
  <>
    <circle r="36" cy={side === 'holy' ? 8 : 0} fill={`url(#${id}halo-${side})`} />
    <Shape side={side} fill={side === 'spirit' ? '#5CF0A4' : core ? `url(#${id}light-holy)` : '#FFD873'} />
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
      <svg viewBox="0 0 160 126" width={size} aria-hidden="true">
        <defs>
          {/* the soul alone burns white in the middle */}
          <radialGradient id={`${id}light-holy`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="13">
            <stop offset="0.5" stopColor="#FFFEF6" />
            <stop offset="0.85" stopColor="#FFD873" />
          </radialGradient>
          <radialGradient id={`${id}halo-spirit`}>
            <stop offset="0.35" stopColor="#3BE08F" stopOpacity="0.6" />
            <stop offset="1" stopColor="#3BE08F" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}halo-holy`}>
            <stop offset="0.35" stopColor="#FFD25E" stopOpacity="0.62" />
            <stop offset="1" stopColor="#FFD25E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill={METAL}>
          <g transform={`translate(${PIVOT.x} ${PIVOT.y})`}>
            {/* covers the seam between the halves */}
            <path d="M-1-20H1V87H-1Z" />
            <path d={STAND} />
            <path d={STAND} transform="scale(-1 1)" />
          </g>
          <g className="priest-scale-beam" style={{ transform: `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${angle}deg)` }}>
            <path d={BEAM} />
            <path d={BEAM} transform="scale(-1 1)" />
            <circle cx={-ARM} r="4" />
            <circle cx={ARM} r="4" />
          </g>
        </g>
        {sides.map(({ side, way }) => (
          <g key={side} className="priest-scale-pan" style={pan(way)}>
            <path d={`M0 0L-20 ${HANG}M0 0V${HANG - 41}M0 0L20 ${HANG}`} stroke={METAL} strokeWidth="0.9" />
            <g transform={`translate(0 ${HANG - 22})`}>
              <Side side={side} id={id} lit={state === side} weight={Math.max(0, way * share)} glow={glow[side]} />
            </g>
            <path d={DISH} transform={`translate(0 ${HANG})`} fill={METAL} />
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
