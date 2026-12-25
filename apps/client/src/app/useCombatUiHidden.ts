import { useEffect, useRef, useState, type RefObject } from 'react';
import type { DungeonHudSnapshot, HuntScene } from '../game/huntScene';
import type { ScreenMode } from './core';

/** Tab hides the buttons and numbers while the character hunts by itself. */
export function useCombatUiHidden(screen: ScreenMode, dungeonHud: DungeonHudSnapshot | null, dungeonSceneRef: RefObject<HuntScene | null>): boolean {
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

  // The scene may be replaced during a hunt (3D gave up), and the new one has to hear it as well.
  const told = useRef<{ scene: HuntScene | null; hidden: boolean }>({ scene: null, hidden: false });
  useEffect(() => {
    const scene = dungeonSceneRef.current;
    if (told.current.scene === scene && told.current.hidden === combatUiHidden) return;
    told.current = { scene, hidden: combatUiHidden };
    scene?.setCombatUiHidden(combatUiHidden);
  });

  return combatUiHidden;
}
