/** Room the mark takes over the head; a speech bubble moves up by this much. */
export const FIGHTING_MARK_PX = 30;

/** 「전투 중」 over the head of someone whose hunt goes on in the background. The scene places it. */
export function createFightingMark(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'fighting-mark';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', '전투 중');
  el.title = '전투 중';
  el.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/></svg>';
  return el;
}

/** Adds or removes the mark so that it matches `fighting`. */
export function updateFightingMark(actor: { markEl?: HTMLDivElement }, fighting: boolean, parent: HTMLElement | null | undefined) {
  if (fighting === Boolean(actor.markEl)) return;
  actor.markEl?.remove();
  actor.markEl = fighting ? createFightingMark() : undefined;
  if (actor.markEl) parent?.append(actor.markEl);
}

/** (x, y) is the point right over the head; null when it is out of sight. */
export function placeFightingMark(el: HTMLDivElement, at: { x: number; y: number } | null, z: number) {
  el.style.visibility = at ? 'visible' : 'hidden';
  if (!at) return;
  el.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
  el.style.zIndex = String(z);
}
