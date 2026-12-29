/**
 * Stroking our own following pet (docs/40-pets.md): the rubbing step of the ranch, on the pet that wears the bubble.
 * Clicking the pet or its bubble brings the camera close; RANCH_PET_STROKES rubs finish it. The page then tells the
 * server, which decides whether it counts.
 */
import { RANCH_PET_HOLD_MS, RANCH_PET_STROKES } from '@moratorium/shared';
import type { PetOverlayState } from '../components/RanchPetOverlay';
import { audioManager } from './audioManager';
import { RubCounter, rubDistance, type RanchCameraFocus } from './ranchController';

export interface PetStrokeOptions {
  self: () => { x: number; z: number };
  /** Where our pet is drawn; null when it is not in the field. */
  petAt: () => { x: number; z: number } | null;
  halt: () => void;
  face: (x: number) => void;
  focusCamera: (focus: RanchCameraFocus | null) => void;
  /** One rub landed: the pet gives a little hop and a heart. */
  onRub: () => void;
  /** All rubs done. Settles once the page knows whether it counted. */
  onDone: (petId: string) => Promise<void> | void;
  onHudChange: (petting: PetOverlayState | null) => void;
}

const PET_CAMERA_DIST = 5.2;

export class PetStrokeController {
  private session: { petId: string; name: string; strokes: number; rubs: RubCounter; endsAt: number } | null = null;
  private sending = false;
  private hudKey = '';

  constructor(private readonly o: PetStrokeOptions) {}

  isActive() {
    return this.session !== null;
  }

  /** Being rubbed or waiting for the server's answer: the bubble is hidden and another start is refused. */
  isBusy() {
    return this.session !== null || this.sending;
  }

  start(pet: { id: string; name: string }): boolean {
    const at = this.o.petAt();
    if (this.isBusy() || !at) return false;
    this.o.halt();
    this.o.face(at.x);
    const self = this.o.self();
    this.session = { petId: pet.id, name: pet.name, strokes: 0, rubs: new RubCounter(), endsAt: performance.now() + RANCH_PET_HOLD_MS };
    this.o.focusCamera({ x: (self.x + at.x) / 2, z: (self.z + at.z) / 2, dist: PET_CAMERA_DIST });
    this.pushHud();
    return true;
  }

  /** The pointer moved over the screen. `cssW` is the width of the game. */
  rub(clientX: number, cssW: number) {
    const s = this.session;
    if (!s || !s.rubs.move(clientX, rubDistance(cssW))) return;
    s.strokes++;
    this.o.onRub();
    audioManager.playPetStroke(s.strokes, RANCH_PET_STROKES);
    if (s.strokes < RANCH_PET_STROKES) return this.pushHud();
    this.cancel();
    this.sending = true;
    void Promise.resolve(this.o.onDone(s.petId)).catch(() => {}).finally(() => { this.sending = false; });
  }

  liftRub() {
    this.session?.rubs.lift();
  }

  /** Every way out ends here: finished, given up, out of time. */
  cancel() {
    if (!this.session) return;
    this.session = null;
    this.o.focusCamera(null);
    this.pushHud();
  }

  /** Every frame. `petId`: the pet that follows now; another one (or none) ends the stroking. */
  update(petId: string | null) {
    const s = this.session;
    if (!s) return;
    const away = document.visibilityState === 'hidden' || !document.hasFocus();
    if (s.petId !== petId || away || performance.now() >= s.endsAt) return this.cancel();
    this.pushHud();
  }

  private pushHud() {
    const s = this.session;
    const hud: PetOverlayState | null = s && {
      name: s.name, strokes: s.strokes, need: RANCH_PET_STROKES,
      leftSec: Math.max(0, Math.ceil((s.endsAt - performance.now()) / 1000)), hint: '펫 위에서 좌우로 문질러 주세요',
    };
    const key = JSON.stringify(hud);
    if (key === this.hudKey) return;
    this.hudKey = key;
    this.o.onHudChange(hud);
  }
}
