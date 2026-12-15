/**
 * Mouse cursors of the ledger theme (docs/22-theme-2027.md). Drawn by Codex as one sheet
 * (docs/assets/theme-2027/cursors/cursor-sheet.png) and cut into 32px + 64px (sharp screens) PNGs.
 * Touch screens never show them.
 *
 * One source for both worlds: CSS reads --cursor-<kind> (styles/theme.css), and the Pixi canvas,
 * which writes its own inline cursor, gets the same values through PIXI_CURSORS.
 */
import default32 from './assets/cursors/ledger/default-32.png';
import default64 from './assets/cursors/ledger/default-64.png';
import pointer32 from './assets/cursors/ledger/pointer-32.png';
import pointer64 from './assets/cursors/ledger/pointer-64.png';
import wait32 from './assets/cursors/ledger/wait-32.png';
import wait64 from './assets/cursors/ledger/wait-64.png';
import notAllowed32 from './assets/cursors/ledger/not-allowed-32.png';
import notAllowed64 from './assets/cursors/ledger/not-allowed-64.png';
import text32 from './assets/cursors/ledger/text-32.png';
import text64 from './assets/cursors/ledger/text-64.png';
import grab32 from './assets/cursors/ledger/grab-32.png';
import grab64 from './assets/cursors/ledger/grab-64.png';
import grabbing32 from './assets/cursors/ledger/grabbing-32.png';
import grabbing64 from './assets/cursors/ledger/grabbing-64.png';
import move32 from './assets/cursors/ledger/move-32.png';
import move64 from './assets/cursors/ledger/move-64.png';

type CursorKind = 'default' | 'pointer' | 'wait' | 'not-allowed' | 'text' | 'grab' | 'grabbing' | 'move';

/** Picture pair and hotspot (in the 32px picture) per kind; the keyword is the system fallback. */
const SPECS: Record<CursorKind, { x1: string; x2: string; hot: [number, number] }> = {
  default: { x1: default32, x2: default64, hot: [2, 2] },
  pointer: { x1: pointer32, x2: pointer64, hot: [2, 2] },
  wait: { x1: wait32, x2: wait64, hot: [2, 2] },
  'not-allowed': { x1: notAllowed32, x2: notAllowed64, hot: [2, 2] },
  text: { x1: text32, x2: text64, hot: [16, 16] },
  grab: { x1: grab32, x2: grab64, hot: [16, 16] },
  grabbing: { x1: grabbing32, x2: grabbing64, hot: [16, 16] },
  move: { x1: move32, x2: move64, hot: [16, 16] },
};

const KINDS = Object.keys(SPECS) as CursorKind[];

/** Sharp 2x picture where the browser takes image-set() for cursors, plain 32px otherwise. */
function cursorValue(kind: CursorKind): string {
  const { x1, x2, hot } = SPECS[kind];
  const at = `${hot[0]} ${hot[1]}`;
  const sharp = `image-set(url("${x1}") 1x, url("${x2}") 2x) ${at}, ${kind}`;
  const plain = `url("${x1}") ${at}, ${kind}`;
  return typeof CSS !== 'undefined' && CSS.supports('cursor', sharp) ? sharp : plain;
}

export const CURSORS = Object.fromEntries(KINDS.map((k) => [k, cursorValue(k)])) as Record<CursorKind, string>;

/** For app.renderer.events.cursorStyles. */
export const PIXI_CURSORS = CURSORS;

export function installCursors() {
  const root = document.documentElement.style;
  for (const k of KINDS) root.setProperty(`--cursor-${k}`, CURSORS[k]);
}
