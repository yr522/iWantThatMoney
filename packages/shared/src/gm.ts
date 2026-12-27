/** What a GM may write and how it travels (docs/36-gm-account-plan.md). */

/** One line across the screen, so it stays short. */
export const MEGAPHONE_MAX = 50;
/** How long each call stays on screen. */
export const MEGAPHONE_SHOW_MS = 15_000;
export const NOTICE_TITLE_MAX = 40;
export const NOTICE_BODY_MAX = 2000;
/** Newest notices anyone is sent; pinned ones come first. */
export const NOTICE_LIST_MAX = 20;

export interface Notice {
  no: number;
  title: string;
  body: string;
  pinned: boolean;
  /** Raised by every change; a change made against an older one is refused. */
  version: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface MegaphoneCall {
  id: string;
  name: string;
  text: string;
}

// Control characters, and those that turn the writing direction around or show as nothing.
const UNSEEN = '\\u200b\\u200e\\u200f\\u061c\\u2028\\u2029\\u202a-\\u202e\\u2060\\u2066-\\u2069\\ufeff';
const NOT_IN_LINE = new RegExp(`[\\p{Cc}${UNSEEN}]`, 'u');
const NOT_IN_TEXT = new RegExp(`[${UNSEEN}]|(?!\\n)\\p{Cc}`, 'u');

const clean = (raw: string, max: number, refused: RegExp): string | null => {
  const text = raw.replaceAll('\r\n', '\n').trim();
  return text && text.length <= max && !refused.test(text) ? text : null;
};

/** The text to use, or null when it may not be sent. */
export const cleanMegaphone = (raw: string) => clean(raw, MEGAPHONE_MAX, NOT_IN_LINE);
export const cleanNoticeTitle = (raw: string) => clean(raw, NOTICE_TITLE_MAX, NOT_IN_LINE);
export const cleanNoticeBody = (raw: string) => clean(raw, NOTICE_BODY_MAX, NOT_IN_TEXT);
