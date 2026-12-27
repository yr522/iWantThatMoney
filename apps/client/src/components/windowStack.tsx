import React, { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  WINDOW_BASE_Z,
  cascadeOffset,
  stackFocus,
  stackHas,
  stackRegister,
  stackSlot,
  stackTop,
  stackUnregister,
  stackZIndex,
  type WindowStackState,
} from './windowStackModel';

export {
  WINDOW_BASE_Z,
  cascadeOffset,
  stackFocus,
  stackHas,
  stackNextSlot,
  stackRegister,
  stackSlot,
  stackTop,
  stackUnregister,
  stackZIndex,
} from './windowStackModel';
export type { StackEntry, WindowStackState } from './windowStackModel';

/**
 * The open windows of the plaza, back to front (docs: multi-window UX).
 *
 * - Each window registers itself with `useWindowEntry` while it is mounted and draws itself at the z-index it gets.
 * - Pressing on a window brings it to the front (`focus`).
 * - Escape closes only the topmost window. Anything smaller that should close first (a popover, a confirm step)
 *   handles Escape before the window listener and calls `e.preventDefault()`: this provider then leaves the key alone.
 *   It listens on `window` in the bubble phase, the last stop of a key event.
 */
export interface WindowStackApi {
  /** Back to front. */
  readonly stack: WindowStackState;
  readonly topId: string | null;
  readonly hasOpenWindows: boolean;
  isOpen(id: string): boolean;
  isTop(id: string): boolean;
  /** Brings an open window to the front. */
  focus(id: string): void;
  /** Closes a window the way the window itself does (its own close animation included). */
  close(id: string): void;
  closeTop(): void;
}

interface StackInternals extends WindowStackApi {
  register(id: string, close: () => void): () => void;
}

const StackContext = createContext<StackInternals | null>(null);
/** The id a window below is registered under, given by whoever opens it (App). */
const ScopeContext = createContext<string | null>(null);

export function WindowStackProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<WindowStackState>([]);
  /** Always the newest order, for listeners and callbacks between renders. */
  const stackRef = useRef<WindowStackState>(stack);
  const closersRef = useRef(new Map<string, () => void>());

  const commit = useCallback((change: (s: WindowStackState) => WindowStackState) => {
    const next = change(stackRef.current);
    if (next === stackRef.current) return;
    stackRef.current = next;
    setStack(next);
  }, []);

  const register = useCallback(
    (id: string, close: () => void) => {
      closersRef.current.set(id, close);
      commit((s) => stackRegister(s, id));
      return () => {
        // A second window under the same id may have taken the slot over: leave that one alone.
        if (closersRef.current.get(id) !== close) return;
        closersRef.current.delete(id);
        commit((s) => stackUnregister(s, id));
      };
    },
    [commit],
  );
  const focus = useCallback((id: string) => commit((s) => stackFocus(s, id)), [commit]);
  const close = useCallback((id: string) => closersRef.current.get(id)?.(), []);
  const closeTop = useCallback(() => {
    const top = stackTop(stackRef.current);
    if (top) closersRef.current.get(top)?.();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.repeat) return;
      const top = stackTop(stackRef.current);
      if (!top) return;
      e.preventDefault();
      closersRef.current.get(top)?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const api = useMemo<StackInternals>(() => {
    const topId = stackTop(stack);
    return {
      stack,
      topId,
      hasOpenWindows: stack.length > 0,
      isOpen: (id) => stackHas(stackRef.current, id),
      isTop: (id) => stackTop(stackRef.current) === id,
      focus,
      close,
      closeTop,
      register,
    };
  }, [stack, focus, close, closeTop, register]);

  return <StackContext.Provider value={api}>{children}</StackContext.Provider>;
}

/** Gives the window rendered inside it its stack id (so hotkeys and the stack talk about the same window). */
export function WindowScope({ id, children }: { id: string; children: React.ReactNode }) {
  return <ScopeContext.Provider value={id}>{children}</ScopeContext.Provider>;
}

const NO_STACK: WindowStackApi = {
  stack: [],
  topId: null,
  hasOpenWindows: false,
  isOpen: () => false,
  isTop: () => false,
  focus: () => undefined,
  close: () => undefined,
  closeTop: () => undefined,
};

/** The window stack, or an empty one that does nothing outside a provider. */
export function useWindowStack(): WindowStackApi {
  return useContext(StackContext) ?? NO_STACK;
}

export interface WindowEntry {
  id: string;
  zIndex: number;
  isTop: boolean;
  /** Brings this window to the front; meant for `onPointerDownCapture` on the window panel. */
  focus: () => void;
  /** Cascade offset from the middle for a desktop window that has not been moved yet. */
  initialOffset: { x: number; y: number };
}

/**
 * Registers the calling window while it is mounted. `id` falls back to the surrounding `WindowScope`, then to a
 * generated one. `onClose` is kept in a ref, so a new callback every render never reorders the stack.
 */
export function useWindowEntry(id: string | undefined, onClose: () => void): WindowEntry {
  const ctx = useContext(StackContext);
  const scopeId = useContext(ScopeContext);
  const autoId = useId();
  const windowId = id ?? scopeId ?? `window${autoId}`;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const register = ctx?.register;
  const focusWindow = ctx?.focus;

  // Layout effect: the window knows its z-index and cascade slot before it is first painted.
  useLayoutEffect(() => register?.(windowId, () => closeRef.current()), [register, windowId]);
  const focus = useCallback(() => focusWindow?.(windowId), [focusWindow, windowId]);

  const stack = ctx?.stack ?? [];
  const slot = stackSlot(stack, windowId);
  const initialOffset = useMemo(() => cascadeOffset(slot), [slot]);
  return {
    id: windowId,
    zIndex: ctx ? stackZIndex(stack, windowId) : WINDOW_BASE_Z,
    isTop: ctx ? stackTop(stack) === windowId : true,
    focus,
    initialOffset,
  };
}

/** Whether the window of the surrounding `WindowScope` is the topmost one (true outside any stack). */
export function useScopeIsTop(): boolean {
  const ctx = useContext(StackContext);
  const scopeId = useContext(ScopeContext);
  if (!ctx || !scopeId) return true;
  return ctx.topId === scopeId;
}

/** `useScopeIsTop` for key listeners registered once: always the current answer. */
export function useScopeTopRef(): React.RefObject<boolean> {
  const isTop = useScopeIsTop();
  const ref = useRef(isTop);
  ref.current = isTop;
  return ref;
}
