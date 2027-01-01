/** What every drawing of a hunt has in common: the 3D road (hunt3d/) and the flat one for devices without 3D (DungeonScene.ts). */
import type { HuntEngine, HuntSnapshot, LootShow } from '../hunt/huntEngine';
import { COMBAT_KEYS, isAnyCodePressed, skillSlotForCode } from './combatKeys';

export interface LootNotification {
  id: string;
  name: string;
  rarity: LootShow['rarity'];
  iconColor: string;
}

export interface DungeonHudSnapshot extends HuntSnapshot {
  recentLoot: LootNotification | null;
}

export interface HuntScene {
  /** Settles when the surroundings are drawn, or cannot be. */
  backdropReady: Promise<void>;
  init(): void;
  /** Only for scenes that own their canvas. */
  resize?(width: number, height: number): void;
  setInputLocked(locked: boolean): void;
  setVirtualMove(dx: number, dy: number): void;
  /** Hides in-world UI (names, HP bars, damage numbers, loot tags) for a clean view. */
  setCombatUiHidden(hidden: boolean): void;
  /** Something was pressed: shown at once instead of with the next update. */
  refreshHud(): void;
  destroy(): void;
}

/** Keyboard and stick of a hunt. */
export class HuntControls {
  private readonly keys = new Set<string>();
  private virtualDir = { x: 0, y: 0 };
  private locked = false;

  constructor(private readonly engine: HuntEngine) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.release);
  }

  setLocked(locked: boolean) {
    this.locked = locked;
    this.engine.setInputLocked(locked);
    if (locked) this.release();
  }

  setVirtualMove(dx: number, dy: number) {
    this.virtualDir = { x: dx, y: dy };
  }

  /** Tells the hunt where keys and stick point right now. */
  steer() {
    let { x, y } = this.virtualDir;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_LEFT)) x -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_RIGHT)) x += 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_UP)) y -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_DOWN)) y += 1;
    this.engine.setSteer(x, y);
  }

  /** Also when the page loses the keyboard: it never hears of the keys being let go. */
  private readonly release = () => {
    this.keys.clear();
    this.virtualDir = { x: 0, y: 0 };
    this.engine.setSteer(0, 0);
  };

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (this.locked) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const { code } = e;
    const isOneOf = (codes: readonly string[]) => codes.includes(code);
    this.keys.add(code);
    // the page must not scroll, nor a focused button be pressed
    if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    const skillSlot = skillSlotForCode(code);
    if (skillSlot !== null) this.engine.triggerSkill(skillSlot);
    else if (isOneOf(COMBAT_KEYS.POTION_CODES)) this.engine.triggerPotion('hp');
    else if (isOneOf(COMBAT_KEYS.MP_POTION_CODES)) this.engine.triggerPotion('mp');
    else if (code === COMBAT_KEYS.BASIC_ATTACK_CODE) this.engine.triggerBasicAttack();
  };

  private readonly onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  dispose() {
    // The hunt goes on without this scene, and must not keep walking where it last pointed.
    this.release();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.release);
  }
}
