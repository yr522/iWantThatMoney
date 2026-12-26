/**
 * The day that goes round once an hour, the same for everyone: a real hour is a day of 24 game hours.
 * Only numbers here, so the HUD can use it without loading three.js. Colours: dayLook.ts.
 */
import { useEffect, useState } from 'react';

export const DAY_MS = 60 * 60 * 1000;
/** Game hours at which each part of the day begins. */
export const DAWN = 4;
export const DAY = 6;
export const DUSK = 20;
export const NIGHT = 22;

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';
export const PHASE_NAME: Record<DayPhase, string> = { dawn: '새벽', day: '낮', dusk: '노을', night: '밤' };

/** What the hour does to the light, as two layers over the day: the warm low sun, and the night over that. */
export interface Daylight {
  /** 0..1 */
  warm: number;
  /** 0..1 */
  night: number;
  morning: boolean;
}

let serverAhead = 0;
/** The server's clock, so a wrong clock on a device does not give it another time of day. */
export function setServerTime(serverNow: number) {
  serverAhead = serverNow - Date.now();
}

/** `?hour=21` holds the day at one hour, to look at it. */
let held: number | null | undefined;
function heldHour(): number | null {
  if (held !== undefined) return held;
  const param = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('hour');
  const hour = param === null || param.trim() === '' ? NaN : Number(param);
  return (held = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : null);
}

/** 0 <= hour < 24 */
export function hourAt(ms: number): number {
  return ((((ms % DAY_MS) + DAY_MS) % DAY_MS) / DAY_MS) * 24;
}

export function gameHour(): number {
  return heldHour() ?? hourAt(Date.now() + serverAhead);
}

export function phaseAt(hour: number): DayPhase {
  if (hour < DAWN || hour >= NIGHT) return 'night';
  if (hour < DAY) return 'dawn';
  return hour < DUSK ? 'day' : 'dusk';
}

const smooth = (from: number, to: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function daylightAt(hour: number): Daylight {
  const morning = hour < 12;
  return morning
    ? { warm: 1 - smooth(DAWN + 1, DAY, hour), night: 1 - smooth(DAWN, DAY - 0.6, hour), morning }
    : { warm: smooth(DUSK, DUSK + 0.8, hour), night: smooth(DUSK + 0.7, NIGHT, hour), morning };
}

/** The hour the sunset scene stands for: 0 = still day, 1 = night. */
export const sunsetHour = (progress: number) => DUSK + progress * (NIGHT - DUSK);

/** How far the sun and the moon are on their way across the sky, 0..1 from rise to set; null while down. */
export function sunWay(hour: number): number | null {
  return hour > DAWN && hour < NIGHT ? (hour - DAWN) / (NIGHT - DAWN) : null;
}
export function moonWay(hour: number): number | null {
  const since = (hour - NIGHT + 24) % 24;
  const length = 24 - NIGHT + DAWN;
  return since < length ? since / length : null;
}

/** "낮 14:20". The clock moves in steps of ten minutes, 25 real seconds each. */
export function clockText(hour: number): string {
  const tens = Math.floor(hour * 6 + 1e-6);
  return `${PHASE_NAME[phaseAt(hour)]} ${String(Math.floor(tens / 6)).padStart(2, '0')}:${tens % 6}0`;
}

/** The hour, in the same steps as `clockText`. */
export function useGameHour(): number {
  const step = () => Math.floor(gameHour() * 6 + 1e-6) / 6;
  const [hour, setHour] = useState(step);
  useEffect(() => {
    const timer = window.setInterval(() => setHour(step()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return hour;
}
