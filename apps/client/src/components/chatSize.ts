/**
 * How far the PC chat box can be stretched. Everything is in 1280×720 design px (`--hu` in
 * plaza-hud.css), so a stretched box keeps its proportions when the browser changes size.
 */
export interface ChatGrowth {
  /** Added to the default width. */
  dw: number;
  /** Added to the default height. */
  dh: number;
}

export const NO_GROWTH: ChatGrowth = { dw: 0, dh: 0 };
/** 256 → 372 wide (just short of the quick slots) and 160 → 350 tall. */
export const MAX_GROWTH: ChatGrowth = { dw: 116, dh: 190 };
/** The text gets one px bigger each time the box passes one of these shares of its full growth. */
export const FONT_STEPS_AT: readonly number[] = [0.3, 0.6, 0.9];

const STORAGE_KEY = 'moratorium_chat_growth_v1';

const clamp = (v: number, max: number) => (Number.isFinite(v) ? Math.min(Math.max(0, v), Math.max(0, max)) : 0);

/** Keeps the growth between the default size and what is allowed (`room`: what the screen has left). */
export function clampGrowth(g: ChatGrowth, room: ChatGrowth = MAX_GROWTH): ChatGrowth {
  return {
    dw: clamp(g.dw, Math.min(MAX_GROWTH.dw, room.dw)),
    dh: clamp(g.dh, Math.min(MAX_GROWTH.dh, room.dh)),
  };
}

export function chatFontStep(g: ChatGrowth): number {
  const share = (g.dw / MAX_GROWTH.dw + g.dh / MAX_GROWTH.dh) / 2;
  return FONT_STEPS_AT.filter((at) => share >= at).length;
}

export function loadChatGrowth(): ChatGrowth {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<ChatGrowth> | null;
    return saved ? clampGrowth({ dw: Number(saved.dw), dh: Number(saved.dh) }) : NO_GROWTH;
  } catch {
    return NO_GROWTH;
  }
}

export function saveChatGrowth(g: ChatGrowth) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(g));
  } catch {
    // storage full or unavailable: the size lasts until the page is reloaded
  }
}
