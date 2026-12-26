/** The colours of the hours, for scenes built on FieldLight. Everything is a factor or a mix over the look of the place by day. */
import * as THREE from 'three';
import { daylightAt } from './dayCycle';

const c = (hex: string) => new THREE.Color(hex);
/** `ambient` and `key` multiply the light of the place; `sky` and `fog` cover its own by `cover`. */
const EVENING = { ambient: c('#dfb8b4'), key: c('#ffae74'), sky: c('#d9805a'), fog: c('#f0a878'), cover: 0.8 };
const MORNING = { ambient: c('#c9bfda'), key: c('#ffc3a6'), sky: c('#e0a3a8'), fog: c('#edc4bd'), cover: 0.75 };
const NIGHT = { ambient: c('#6879b2'), key: c('#4a5e96'), sky: c('#121a38'), fog: c('#1d2748'), cover: 1 };

export class DayLook {
  readonly ambient = new THREE.Color(1, 1, 1);
  readonly key = new THREE.Color(1, 1, 1);
  private readonly skyOver = new THREE.Color();
  /** The air of the hour, and how much of the place's own sky it covers, 0..1. */
  readonly haze = { color: new THREE.Color(), cover: 0 };
  warm = 0;
  night = 0;
  /** How strong the shadows on the ground are, 0..1. */
  shadow = 1;

  set(hour: number) {
    const { warm, night, morning } = daylightAt(hour);
    const low = morning ? MORNING : EVENING;
    this.warm = warm;
    this.night = night;
    this.ambient.setRGB(1, 1, 1).lerp(low.ambient, warm).lerp(NIGHT.ambient, night);
    this.key.setRGB(1, 1, 1).lerp(low.key, warm).lerp(NIGHT.key, night);
    this.skyOver.copy(low.sky).lerp(NIGHT.sky, night);
    this.haze.color.copy(low.fog).lerp(NIGHT.fog, night);
    this.haze.cover = warm * low.cover + (NIGHT.cover - warm * low.cover) * night;
    this.shadow = 1 - 0.2 * warm - 0.35 * night;
  }

  /** From the colours of the place by day to those of the hour. */
  paint(sky: THREE.Color, fog: THREE.Color) {
    sky.lerp(this.skyOver, this.haze.cover);
    fog.lerp(this.haze.color, this.haze.cover);
  }
}

/** For places the sun never reaches. */
export const NO_SKY = new DayLook();
