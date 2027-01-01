import { useSyncExternalStore } from 'react';

/** Whether ultimates show their cut-in band. Kept in this browser. */
const STORAGE_KEY = 'moratorium_skill_cutin';
const listeners = new Set<() => void>();

function load(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}
let on = load();

export const isCutInOn = (): boolean => on;

export function setCutInOn(next: boolean) {
  on = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
  } catch {
    // Not kept, but it still applies until the page is closed.
  }
  listeners.forEach((notify) => notify());
}

/** Practice room: fight with the keyboard alone, or aim with the mouse. Kept in this browser. */
const CONTROLS_KEY = 'moratorium_practice_controls';

export function prefersKeyboard(): boolean {
  let kept: string | null = null;
  try {
    kept = window.localStorage.getItem(CONTROLS_KEY);
  } catch {
    // as if nothing was chosen yet
  }
  // a phone has neither: it goes on aiming by itself
  return kept !== 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function keepControls(keyboard: boolean) {
  try {
    window.localStorage.setItem(CONTROLS_KEY, keyboard ? 'keyboard' : 'mouse');
  } catch {
    // Not kept, but it still applies until the page is closed.
  }
}

export const useCutInOn = (): boolean =>
  useSyncExternalStore((notify) => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  }, isCutInOn);
