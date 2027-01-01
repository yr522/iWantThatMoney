/**
 * Player-chosen portrait / ultimate cut-in illustrations.
 *
 * Online the server keeps them: they follow the character to any device and the party sees them.
 * The public demo, and pictures chosen before the server kept them, live in this browser only.
 */
import { useSyncExternalStore } from 'react';
import { CUSTOM_ART_KINDS, CUSTOM_ART_SIZES, type CustomArtKind } from '@moratorium/shared';

export type { CustomArtKind };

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
    hint: '자동전투·수동 던전의 파티 초상화에 보입니다.',
    // Party portrait card: 150×204.
    ratio: 25 / 34,
    outputWidth: CUSTOM_ART_SIZES.portrait.width,
    outputHeight: CUSTOM_ART_SIZES.portrait.height,
    background: '#12192E',
    fallbackUrl: './assets/temp-cutin/robin-portrait.jpg',
  },
  cutIn: {
    label: '스킬 컷인',
    hint: '궁극기를 쓸 때 가로 띠로 보입니다. 양 끝은 흐려집니다.',
    ratio: 4,
    outputWidth: CUSTOM_ART_SIZES.cutIn.width,
    outputHeight: CUSTOM_ART_SIZES.cutIn.height,
    background: '#000000',
    fallbackUrl: './assets/temp-cutin/robin-cutin.jpg',
  },
};

/** Temporary pictures of whoever chose none, by place in the party (1P to 4P). */
export const SEAT_ART: ReadonlyArray<Record<CustomArtKind, string>> = [
  { portrait: CUSTOM_ART_SPECS.portrait.fallbackUrl, cutIn: CUSTOM_ART_SPECS.cutIn.fallbackUrl },
  { portrait: './assets/temp-cutin/p2-portrait.jpg', cutIn: './assets/temp-cutin/p2-cutin.jpg' },
  { portrait: './assets/temp-cutin/p3-portrait.jpg', cutIn: './assets/temp-cutin/p3-cutin.jpg' },
  { portrait: './assets/temp-cutin/p4-portrait.webp', cutIn: './assets/temp-cutin/p4-cutin.webp' },
];

/** Data URLs. */
export type CustomArt = Partial<Record<CustomArtKind, string>>;

/** Where the signed-in character's pictures are kept. */
export interface ArtServer {
  ownArt: () => Promise<CustomArt>;
  saveArt: (kind: CustomArtKind, dataUrl: string | null) => Promise<void>;
}

interface ArtState {
  /** What this player sees. */
  art: CustomArt;
  /** Pictures only in this browser although there is a server: the party does not see them. */
  onlyHere: Partial<Record<CustomArtKind, boolean>>;
}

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

/** Returns false when the browser storage rejects it. */
function store(kind: CustomArtKind, dataUrl: string | null): boolean {
  // Merge onto what is stored now, so another tab's picture is not overwritten.
  const next: CustomArt = load();
  if (dataUrl) next[kind] = dataUrl;
  else delete next[kind];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  local = next;
  return true;
}

let local: CustomArt = load();
let server: ArtServer | null = null;
let shared: CustomArt = {};
/** Changed since connecting, so a slow first answer must not bring the old picture back. */
const changed = new Set<CustomArtKind>();
let state: ArtState = { art: local, onlyHere: {} };

function publish() {
  const onlyHere = Object.fromEntries(CUSTOM_ART_KINDS.map((k) => [k, !!server && !shared[k] && !!local[k]]));
  const art = Object.fromEntries(CUSTOM_ART_KINDS.map((k) => [k, shared[k] ?? local[k]]));
  state = { art, onlyHere };
  listeners.forEach((notify) => notify());
}

/** Uses the server's pictures from now on. Returns the cleanup. */
export function connectArt(next: ArtServer): () => void {
  let active = true;
  let retry: number | undefined;
  server = next;
  shared = {};
  changed.clear();
  publish();
  const read = (attempt: number) => {
    next.ownArt().then(
      (art) => {
        if (!active) return;
        for (const kind of CUSTOM_ART_KINDS) if (!changed.has(kind) && art[kind]) shared = { ...shared, [kind]: art[kind] };
        publish();
      },
      () => {
        if (active && attempt < 5) retry = window.setTimeout(() => read(attempt + 1), 3000 * 2 ** attempt);
      },
    );
  };
  read(0);
  return () => {
    active = false;
    window.clearTimeout(retry);
    if (server !== next) return;
    server = null;
    shared = {};
    publish();
  };
}

/** Sets or (with `null`) removes one picture. Rejects when it could not be kept. */
export async function setCustomArt(kind: CustomArtKind, dataUrl: string | null): Promise<void> {
  const target = server;
  if (target) {
    await target.saveArt(kind, dataUrl);
    if (server !== target) return;
    changed.add(kind);
    shared = { ...shared, [kind]: dataUrl ?? undefined };
    // The server's copy replaces the one that was only in this browser.
    store(kind, null);
  } else if (!store(kind, dataUrl)) {
    throw new Error('브라우저 저장 공간이 부족해 저장하지 못했습니다.');
  }
  publish();
}

window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY && e.key !== null) return;
  local = load();
  publish();
});

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export const useArtState = (): ArtState => useSyncExternalStore(subscribe, () => state);
export const useCustomArt = (): CustomArt => useArtState().art;
