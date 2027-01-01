/** Look of each floor beyond its lamps: moving light, sunbeams and what floats in the air. Keyed `<field>/<floor>`. */
import type { FloorAtmosphere } from './fieldLight';

export interface FloorLook extends Partial<FloorAtmosphere> {
  /** Under the open sky: takes the light of the hour (dayCycle.ts). Caves and cellars keep their own. */
  openSky?: boolean;
  /** Slanted shafts of light over open ground. */
  beams?: number;
  beamColor?: string;
  /** Particles that come from a place instead of filling the air: metres from the floor's centre. */
  sources?: Record<string, readonly (readonly [number, number])[]>;
}

export const FLOOR_LOOKS: Record<string, FloorLook> = {
  'solaris_mine/f1': { lantern: 0.55, lanternColor: '#ffb566' },
  'solaris_mine/f2': { lantern: 0.35, lanternColor: '#9fd8ff', caustics: 0.5, causticColor: '#4fe3ff' },
  'solaris_mine/f3': { lantern: 0.4, lanternColor: '#ffe0a0', beams: 14, beamColor: '#ffd27a' },
  'solaris_lumber/f1': { openSky: true, lantern: 0, canopy: 0.85, beams: 26, beamColor: '#ffe9a8', sources: { sawdust: [[-5, -20]] } },
  'solaris_lumber/f2': { lantern: 0.35, lanternColor: '#b4ffe6', canopy: 0.5, beams: 8, beamColor: '#7ff5d0' },
  'solaris_fishing/sea': { openSky:true, clouds:0.48, caustics:0.15, causticColor:'#defaff' },
  'solaris_fishing/f1': { openSky: true, lantern: 0, clouds: 0.35, caustics: 0.16, causticColor: '#fff4c8', beams: 8, beamColor: '#fff2c4', sources: { spray: [[3.5, -13.5], [14.5, -13.5]] } },
  'solaris_fishing/f2': { lantern: 0.3, lanternColor: '#bcd8ff', caustics: 0.75, causticColor: '#5fb4ff', beams: 9, beamColor: '#cfe4ff' },
  'solaris_farm/f1': { openSky: true, lantern: 0, clouds: 0.45 },
  'solaris_farm/f2': { lantern: 0.45, lanternColor: '#ffc987', beams: 5, beamColor: '#ffdf9a' },
  // Clouds pass close over a high meadow: more of them than on the farm, and a few beams between.
  'solaris_ranch/f1': { openSky: true, lantern: 0, clouds: 0.6, beams: 7, beamColor: '#fff4cf', sources: { mist: [[-35, -20], [-34.5, 4], [-35, 22]] } },
};
