/** Double-tap-to-run input shared by every controllable scene. */

export type MoveDir = 'left' | 'right' | 'up' | 'down';

/** Max gap between the first press and the second press of a double tap. */
export const DOUBLE_TAP_RUN_WINDOW_MS = 280;

const CODE_DIRS: Readonly<Record<string, MoveDir>> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
};

const KEY_DIRS: Readonly<Record<string, MoveDir>> = {
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
  w: 'up',
  arrowup: 'up',
  s: 'down',
  arrowdown: 'down',
};

export function moveDirFromCode(code: string): MoveDir | null {
  return CODE_DIRS[code] ?? null;
}

/** For scenes keyed by lower-cased `e.key`. */
export function moveDirFromKey(key: string): MoveDir | null {
  return KEY_DIRS[key] ?? null;
}

export class DoubleTapRunController {
  private readonly heldCodes = new Map<string, MoveDir>();
  private running = false;
  private lastTapDir: MoveDir | null = null;
  private lastTapAtMs = 0;
  private tapReleased = true;

  constructor(private readonly windowMs = DOUBLE_TAP_RUN_WINDOW_MS) {}

  onKeyDown(code: string, dir: MoveDir, repeat: boolean, nowMs = performance.now()): boolean {
    if (repeat || this.heldCodes.has(code)) return this.running;
    this.heldCodes.set(code, dir);
    if (!this.running) {
      if (this.tapReleased && this.lastTapDir === dir && nowMs - this.lastTapAtMs <= this.windowMs) {
        this.running = true;
        this.lastTapDir = null;
      } else {
        this.lastTapDir = dir;
        this.lastTapAtMs = nowMs;
      }
    }
    this.tapReleased = false;
    return this.running;
  }

  onKeyUp(code: string): void {
    this.heldCodes.delete(code);
    if (this.heldCodes.size === 0) {
      this.running = false;
      this.tapReleased = true;
      return;
    }
    if (this.lastTapDir) {
      let still = false;
      for (const d of this.heldCodes.values()) {
        if (d === this.lastTapDir) {
          still = true;
          break;
        }
      }
      if (!still) this.tapReleased = true;
    }
  }

  /** Call each frame with the resolved movement vector; stops running when input cancels out. */
  syncVelocity(dx: number, dy: number): boolean {
    if (dx === 0 && dy === 0) this.running = false;
    return this.running;
  }

  isRunning(): boolean {
    return this.running;
  }

  stopRunning(): void {
    this.running = false;
  }

  reset(): void {
    this.heldCodes.clear();
    this.running = false;
    this.lastTapDir = null;
    this.lastTapAtMs = 0;
    this.tapReleased = true;
  }
}
