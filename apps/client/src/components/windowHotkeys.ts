import { useEffect, useRef } from 'react';
import { useWindowStack } from './windowStack';

/**
 * One keyboard shortcut per plaza menu window. The window ids are the ids the windows are registered under in
 * the window stack (App's `WindowScope`), so a key and its window always mean the same thing.
 */
export type PlazaMenuId =
  | 'bag'
  | 'myInfo'
  | 'skill'
  | 'quest'
  | 'lifeLicense'
  | 'wardrobe'
  | 'enhance'
  | 'shop'
  | 'craft'
  | 'dismantle'
  | 'mail'
  | 'event'
  | 'notice'
  | 'settings'
  | 'pet';

export interface MenuHotkey {
  readonly id: PlazaMenuId;
  /** `KeyboardEvent.code`: the physical key, so a Korean IME layout opens the same window. */
  readonly code: string;
  /** What the player sees on the hint. */
  readonly key: string;
  readonly label: string;
}

export const PLAZA_MENU_HOTKEYS: readonly MenuHotkey[] = [
  { id: 'bag', code: 'KeyI', key: 'I', label: '가방' },
  { id: 'myInfo', code: 'KeyP', key: 'P', label: '내 정보' },
  { id: 'skill', code: 'KeyK', key: 'K', label: '스킬' },
  { id: 'quest', code: 'KeyQ', key: 'Q', label: '퀘스트' },
  { id: 'lifeLicense', code: 'KeyL', key: 'L', label: '생활 면허' },
  { id: 'wardrobe', code: 'KeyU', key: 'U', label: '옷장' },
  { id: 'enhance', code: 'KeyG', key: 'G', label: '강화' },
  { id: 'shop', code: 'KeyB', key: 'B', label: '상점' },
  { id: 'craft', code: 'KeyN', key: 'N', label: '제작' },
  { id: 'dismantle', code: 'KeyH', key: 'H', label: '장비 판매' },
  { id: 'mail', code: 'KeyM', key: 'M', label: '우편' },
  { id: 'event', code: 'KeyY', key: 'Y', label: '이벤트' },
  { id: 'notice', code: 'KeyT', key: 'T', label: '공지사항' },
  { id: 'settings', code: 'KeyO', key: 'O', label: '설정' },
  { id: 'pet', code: 'KeyF', key: 'F', label: '펫' },
];

/** Keys the plaza and the fields already use (moving, gathering, emotes, chat, closing); menus must not take them. */
export const PLAZA_RESERVED_KEYS: readonly string[] = [
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyZ', 'KeyX', 'KeyV',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
  'Enter', 'Space', 'Escape',
];

const BY_ID = new Map(PLAZA_MENU_HOTKEYS.map((h) => [h.id, h]));
const BY_CODE = new Map(PLAZA_MENU_HOTKEYS.map((h) => [h.code, h]));
/** Fallback for events without a `code` (some virtual keyboards): the letter itself. */
const BY_LETTER = new Map(PLAZA_MENU_HOTKEYS.map((h) => [h.key.toLowerCase(), h]));

export function getMenuHotkey(id: PlazaMenuId): MenuHotkey | undefined {
  return BY_ID.get(id);
}

/** The key shown for a menu, e.g. "I". */
export function getMenuHotkeyLabel(id: PlazaMenuId): string {
  return BY_ID.get(id)?.key ?? '';
}

/** A button title with its shortcut, e.g. "가방 (I)". */
export function withHotkey(label: string, id: PlazaMenuId): string {
  const key = getMenuHotkeyLabel(id);
  return key ? `${label} (${key})` : label;
}

export function menuHotkeyOf(e: Pick<KeyboardEvent, 'code' | 'key'>): MenuHotkey | undefined {
  return BY_CODE.get(e.code) ?? (e.code ? undefined : BY_LETTER.get(e.key?.toLowerCase() ?? ''));
}

export type HotkeyAction = 'open' | 'focus' | 'close';

/** Closed → open; open behind another window → bring it to the front; open on top → close. */
export function resolveHotkeyAction({ isOpen, isTop }: { isOpen: boolean; isTop: boolean }): HotkeyAction {
  if (!isOpen) return 'open';
  return isTop ? 'close' : 'focus';
}

export function isTypingTarget(el: EventTarget | Element | null): boolean {
  if (!el || typeof (el as Element).tagName !== 'string') return false;
  const tag = (el as Element).tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean((el as HTMLElement).isContentEditable);
}

/** Whether a key press may be a menu shortcut at all. */
export function isPlainMenuPress(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return false;
  return !isTypingTarget(e.target) && !isTypingTarget(document.activeElement);
}

/**
 * How App opens each menu window. Closing goes through the window itself (its close animation included),
 * unless `close` says otherwise.
 */
export type MenuOpeners = Record<PlazaMenuId, { isOpen: boolean; open: () => void; close?: () => void }>;

/** The menu shortcuts of the plaza, active only while `enabled`. */
export function usePlazaMenuHotkeys(enabled: boolean, openers: MenuOpeners) {
  const stack = useWindowStack();
  const latest = useRef({ openers, stack });
  latest.current = { openers, stack };

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isPlainMenuPress(e)) return;
      const hotkey = menuHotkeyOf(e);
      if (!hotkey) return;
      const { openers: now, stack: windows } = latest.current;
      const entry = now[hotkey.id];
      const registered = windows.isOpen(hotkey.id);
      // Open in App but not registered yet: it was opened a moment ago and will be on top.
      const action = resolveHotkeyAction({ isOpen: entry.isOpen || registered, isTop: !registered || windows.isTop(hotkey.id) });
      e.preventDefault();
      if (action === 'open') entry.open();
      else if (action === 'focus') windows.focus(hotkey.id);
      else if (entry.close) entry.close();
      else windows.close(hotkey.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
