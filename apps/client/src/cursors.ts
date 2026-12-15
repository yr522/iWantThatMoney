/**
 * Mouse cursors of the ledger theme (docs/22-theme-2027.md): an ink pen everywhere, the same pen
 * dipped in red wax over anything that can be clicked. Touch screens never show them.
 *
 * One source for both worlds: CSS reads --cursor-default / --cursor-pointer, and the Pixi
 * canvas (which writes its own inline cursor) gets the same values through PIXI_CURSORS.
 */
import penUrl from './assets/cursors/pen.svg';
import penRedUrl from './assets/cursors/pen-red.svg';

/** The pen's tip, in the 32x32 picture. */
const HOTSPOT = '3 3';

export const CURSOR_DEFAULT = `url("${penUrl}") ${HOTSPOT}, auto`;
export const CURSOR_POINTER = `url("${penRedUrl}") ${HOTSPOT}, pointer`;

/** For app.renderer.events.cursorStyles. */
export const PIXI_CURSORS = { default: CURSOR_DEFAULT, pointer: CURSOR_POINTER } as const;

export function installCursors() {
  const root = document.documentElement.style;
  root.setProperty('--cursor-default', CURSOR_DEFAULT);
  root.setProperty('--cursor-pointer', CURSOR_POINTER);
}
