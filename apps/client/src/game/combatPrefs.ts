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

export const useCutInOn = (): boolean =>
  useSyncExternalStore((notify) => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  }, isCutInOn);
