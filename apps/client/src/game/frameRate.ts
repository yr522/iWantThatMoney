/** Counts the pictures the game really draws, for the number the player can turn on in the settings. */

const STORAGE_KEY = 'moratorium_show_fps_v1';
const WINDOW_MS = 500;

let drawn = false;

/** Every scene calls this when it draws. Costs nothing while the number is off. */
export function markFrame() {
  drawn = true;
}

/** Since the last call. Two layers drawn for the same screen refresh are one picture. */
export function takeFrame(): boolean {
  const was = drawn;
  drawn = false;
  return was;
}

/** Turns screen refreshes into pictures per second, twice a second. */
export class FrameCounter {
  private since = -1;
  private frames = 0;

  /** Pictures per second when a window has just closed, else null. */
  tick(now: number, pictureDrawn: boolean): number | null {
    if (this.since < 0) {
      this.since = now;
      return null;
    }
    if (pictureDrawn) this.frames++;
    const elapsed = now - this.since;
    if (elapsed < WINDOW_MS) return null;
    const fps = Math.round((this.frames * 1000) / elapsed);
    this.since = now;
    this.frames = 0;
    return fps;
  }

  /** Time in which nothing could be drawn, such as another browser tab, must not count. */
  reset() {
    this.since = -1;
    this.frames = 0;
  }
}

export function storedShowFps(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function storeShowFps(on: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
  } catch {
    // storage unavailable: holds until the page closes
  }
}
