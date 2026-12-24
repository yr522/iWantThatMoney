import { useEffect, useState, type RefObject } from 'react';
import { DungeonScene, type DungeonHudSnapshot } from '../game/DungeonScene';
import type { ScreenMode } from './core';

/** Tab hides the buttons and numbers while the character hunts by itself. */
export function useCombatUiHidden(screen: ScreenMode, dungeonHud: DungeonHudSnapshot | null, dungeonSceneRef: RefObject<DungeonScene | null>): boolean {
  const [tabHideCombatUi, setTabHideCombatUi] = useState(false);
  // Only while auto hunting: manual play, waiting to get up and menus always show the UI.
  const canHideCombatUi = screen === 'dungeon' && Boolean(dungeonHud?.autoHunt) && dungeonHud?.reviveIn === null;
  const combatUiHidden = tabHideCombatUi && canHideCombatUi;

  useEffect(() => {
    if (screen !== 'dungeon') setTabHideCombatUi(false);
  }, [screen]);

  useEffect(() => {
    if (!canHideCombatUi) return;
    const onTab = (e: KeyboardEvent) => {
      if (e.code !== 'Tab' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      setTabHideCombatUi((v) => !v);
    };
    window.addEventListener('keydown', onTab);
    return () => window.removeEventListener('keydown', onTab);
  }, [canHideCombatUi]);

  useEffect(() => {
    dungeonSceneRef.current?.setCombatUiHidden(combatUiHidden);
  }, [combatUiHidden]);

  return combatUiHidden;
}
