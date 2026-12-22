import React from 'react';

/** Guilloche sun: the same wavy ring drawn at several phases, like the line work on a passport page. */
const RINGS = [
  { base: 60, wave: 34, petals: 12, copies: 6 },
  { base: 26, wave: 14, petals: 8, copies: 5 },
];

const ring = (base: number, wave: number, petals: number, phase: number) => {
  const steps = petals * 16;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = base + wave * Math.sin(petals * t + phase);
    d += `${i ? 'L' : 'M'}${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`;
  }
  return `${d}Z`;
};

const PATH = RINGS.flatMap((r) => Array.from({ length: r.copies }, (_, i) => ring(r.base, r.wave, r.petals, (i / r.copies) * Math.PI * 2))).join('');

/** Half a laurel wreath: pairs of leaves along a stem that runs up the left side of a circle. */
const stemPoint = (t: number) => ({ x: 36 - 25 * Math.sin(t), y: 30 + 25 * Math.cos(t) });
const LEAVES = Array.from({ length: 7 }, (_, i) => {
  const t = 0.45 + i * 0.33;
  const along = (t * 180) / Math.PI + 180;
  return [along - 38, along + 38].map((turn) => ({ ...stemPoint(t), turn }));
}).flat();
const STEM = Array.from({ length: 12 }, (_, i) => stemPoint(0.2 + i * 0.22)).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
export const Laurel: React.FC<{ flip?: boolean }> = ({ flip }) => (
  <svg viewBox="0 0 40 60" className="mi-laurel" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
    <path d={STEM} fill="none" stroke="currentColor" strokeWidth={1.4} />
    {LEAVES.map((l, i) => (
      <path key={i} d="M0 0Q4.5 -4 11 0Q4.5 4 0 0Z" fill="currentColor" transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.turn.toFixed(0)})`} />
    ))}
  </svg>
);

export const Rosette: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
    <path d={PATH} fill="none" stroke="currentColor" strokeWidth={0.35} />
  </svg>
);
