/**
 * Player-chosen portrait / ultimate cut-in illustrations.
 *
 * Temporary client-only persistence: cropped images are stored as data URLs in localStorage,
 * so only this browser sees them. Moving to server uploads later should only touch this module.
 */
import { useSyncExternalStore } from 'react';

export type CustomArtKind = 'portrait' | 'cutIn';

export interface CustomArtSpec {
  label: string;
  hint: string;
  /** Fixed crop aspect ratio (width / height). */
  ratio: number;
  outputWidth: number;
  outputHeight: number;
  /** Fills transparent pixels, since the output is JPEG. */
  background: string;
  /** Temporary asset shown while the player has not chosen a picture. */
  fallbackUrl: string;
}

export const CUSTOM_ART_SPECS: Record<CustomArtKind, CustomArtSpec> = {
  portrait: {
    label: '프사',
    hint: '자동전투·레이드의 파티 초상화에 보입니다.',
    // Party portrait card: 150×204.
    ratio: 25 / 34,
    outputWidth: 450,
    outputHeight: 612,
    background: '#12192E',
    fallbackUrl: './assets/temp-cutin/robin-portrait.jpg',
  },
  cutIn: {
    label: '스킬 컷인',
    hint: '궁극기를 쓸 때 가로 띠로 보입니다. 양 끝은 흐려집니다.',
    ratio: 4,
    outputWidth: 1560,
    outputHeight: 390,
    background: '#000000',
    fallbackUrl: './assets/temp-cutin/robin-cutin.jpg',
  },
};

export type CustomArt = Partial<Record<CustomArtKind, string>>;

const STORAGE_KEY = 'moratorium_custom_art_v1';
const listeners = new Set<() => void>();

const isImageDataUrl = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('data:image/');

function load(): CustomArt {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown> | null;
    const art: CustomArt = {};
    if (isImageDataUrl(parsed?.portrait)) art.portrait = parsed.portrait;
    if (isImageDataUrl(parsed?.cutIn)) art.cutIn = parsed.cutIn;
    return art;
  } catch {
    return {};
  }
}

let current: CustomArt = load();

/** Sets or (with `null`) removes one picture. Returns false when the browser storage rejects it. */
export function setCustomArt(kind: CustomArtKind, dataUrl: string | null): boolean {
  // Merge onto what is stored now, so another tab's picture is not overwritten.
  const next: CustomArt = load();
  if (dataUrl) next[kind] = dataUrl;
  else delete next[kind];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  publish(next);
  return true;
}

function publish(next: CustomArt) {
  current = next;
  listeners.forEach((notify) => notify());
}

window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY || e.key === null) publish(load());
});

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useCustomArt(): CustomArt {
  return useSyncExternalStore(subscribe, () => current);
}
