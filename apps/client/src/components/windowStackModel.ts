/**
 * The order of the open windows, back to front, as plain data (see windowStack.tsx for the React side).
 * Every function returns the same array when nothing changes, so React state built on it does not redraw
 * for nothing.
 */

export interface StackEntry {
  readonly id: string;
  /** Cascade position taken when the window opened; kept until it closes. */
  readonly slot: number;
}

/** Back to front: the last entry is the topmost window. */
export type WindowStackState = readonly StackEntry[];

/** The lowest z-index of a window. Below it: the click shield (10) and the plaza HUD (20). */
export const WINDOW_BASE_Z = 50;
/** How many cascade positions there are before they start over. */
export const CASCADE_SLOTS = 5;
/** Distance between two cascade positions, in CSS pixels. */
export const CASCADE_STEP_PX = 28;

/** The lowest cascade slot no open window uses, so a new window never lands exactly on an open one. */
export function stackNextSlot(stack: WindowStackState): number {
  const used = new Set(stack.map((e) => e.slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  return slot;
}

/** Opens `id` on top. An id that is already open only comes to the front. */
export function stackRegister(stack: WindowStackState, id: string): WindowStackState {
  if (stack.some((e) => e.id === id)) return stackFocus(stack, id);
  return [...stack, { id, slot: stackNextSlot(stack) }];
}

export function stackUnregister(stack: WindowStackState, id: string): WindowStackState {
  return stack.some((e) => e.id === id) ? stack.filter((e) => e.id !== id) : stack;
}

/** Moves an open `id` to the front; unknown ids and the window already on top change nothing. */
export function stackFocus(stack: WindowStackState, id: string): WindowStackState {
  const at = stack.findIndex((e) => e.id === id);
  if (at < 0 || at === stack.length - 1) return stack;
  return [...stack.slice(0, at), ...stack.slice(at + 1), stack[at]];
}

export function stackTop(stack: WindowStackState): string | null {
  return stack.length ? stack[stack.length - 1].id : null;
}

export function stackHas(stack: WindowStackState, id: string): boolean {
  return stack.some((e) => e.id === id);
}

/** z-index of `id`: the base plus its place from the back. A window not in the stack (yet) goes on top. */
export function stackZIndex(stack: WindowStackState, id: string): number {
  const at = stack.findIndex((e) => e.id === id);
  return WINDOW_BASE_Z + (at < 0 ? stack.length : at);
}

export function stackSlot(stack: WindowStackState, id: string): number {
  return stack.find((e) => e.id === id)?.slot ?? 0;
}

/** Where a window of `slot` opens, moved right and down from the middle so two windows never hide each other. */
export function cascadeOffset(slot: number): { x: number; y: number } {
  const step = (((slot % CASCADE_SLOTS) + CASCADE_SLOTS) % CASCADE_SLOTS) * CASCADE_STEP_PX;
  return { x: step, y: step };
}
