/** The four life fields, built from their floor layouts. To change a map, edit its layout file and raise `version`. */

import type { FieldLightingDef, FieldMapDef, FieldPropDef } from '../field25d.js';
import { compileFieldLayout, type FieldLayoutDef, type FieldShape } from '../fieldLayout.js';
import type { FishingWaterZone, GatherActivity } from '../life.js';
import { FARM_LAYOUT } from './farm.js';
import { FISHING_LAYOUT } from './fishing.js';
import { LUMBER_LAYOUT } from './lumber.js';
import { MINE_LAYOUT } from './mine.js';

const UNITS = 100;

const exitGate = (id: string, tex: string): Omit<FieldPropDef, 'x' | 'z' | 'colliderId'> => ({
  id, tex, height: 4.6, aspect: 1.07, shadowRx: 2.0, shadowRz: 0.9,
  action: 'leave_mine', hitRect: { minU: 0.18, maxU: 0.82, minV: 0.0, maxV: 0.72 },
  occludePlayer: true, label: '☀ 광장으로 돌아가기',
});

const hexNumber = (c: string) => parseInt(c.slice(1), 16);

interface LifeFieldOptions {
  id: string;
  name: string;
  version: number;
  layout: FieldLayoutDef;
  exit: { id: string; tex: string };
  /** How far the haze lets you see. */
  fog: [near: number, far: number];
  camera?: { maxDist: number; defaultDist: number; pitchDeg: number };
}

function lifeField(o: LifeFieldOptions): { map: FieldMapDef; parts: ReturnType<typeof compileFieldLayout> } {
  const parts = compileFieldLayout(o.layout, UNITS, {
    propTex: (kind) => `./assets/maps/${o.id}/${kind}.png`,
    exitProp: exitGate(o.exit.id, o.exit.tex),
  });
  const mood = o.layout.floors[0].mood;
  const base = { sky: hexNumber(mood.sky), fog: hexNumber(mood.fog) };
  const lighting: FieldLightingDef = {
    day: { ...base, tint: 0xffffff }, sunset: { ...base, tint: 0xffe0c0 }, twilight: { ...base, tint: 0xb6c6dc },
    fogNear: o.fog[0], fogFar: o.fog[1], hasSunsetHand: false,
  };
  const { minX, maxX, minZ, maxZ } = parts.bounds;
  const map: FieldMapDef = {
    id: o.id, name: o.name, version: o.version, units: UNITS,
    bounds: parts.bounds,
    walkSpeed: 4.5,
    actorRadius: { halfX: 29, halfZ: 25 },
    spawns: { default: parts.spawn, fromInn: parts.spawn, spreadX: 80, spreadZ: 40 },
    // The layout draws its own ground and walls; these only describe the area to code that knows no layouts.
    floor: { width: (maxX - minX) / UNITS, depth: (maxZ - minZ) / UNITS, texture: 'layout', repeatX: 1, repeatZ: 1, mirrored: false },
    backdrop: { texture: 'layout', z: minZ / UNITS - 1, width: 1, height: 1 },
    camera: {
      fov: 37, minDist: 7.5, maxDist: 19, defaultDist: 14, pitchDeg: 33, closePitchDeg: 14,
      pitchPivotDist: 11, pitchBandHalfWidth: 2.4, lookYFar: 1.15, lookYClose: 1.3, followRate: 9,
      ...o.camera,
    },
    lighting,
    colliders: parts.colliders,
    props: parts.props,
    npcs: [],
    terrain: { platforms: parts.platforms, ramps: parts.ramps, bridges: parts.bridges },
    layout: parts.layout,
  };
  return { map, parts };
}

function gathering(activity: GatherActivity, parts: ReturnType<typeof compileFieldLayout>): NonNullable<FieldMapDef['mining']> {
  return {
    activity,
    maxNodes: parts.gatherZones.reduce((sum, g) => sum + g.max, 0),
    zones: parts.gatherZones,
    minNodeDistanceWorld: 2.6, paddingWorld: 1.35, spawnExclusionRadiusWorld: 2.2, playerAvoidRadiusWorld: 1.7,
    interactRangeWorld: 2.35, firstSwingDelaySec: 0.25, respawnSec: 4.5, respawnRetrySec: 1.0,
  };
}

/** Fishable water in the layout. Straight and round pools only: winding streams are scenery. */
function waterZones(layout: FieldLayoutDef): FishingWaterZone[] {
  return layout.floors.flatMap((f) => (f.water ?? []).flatMap((w, n): FishingWaterZone[] => {
    const waterY = w.waterY ?? -0.4;
    const s: FieldShape = w;
    if (w.fish === false || s.t === 'path') return [];
    const inside = (p: { x0: number; z0: number; x1: number; z1: number }) => {
      const [x, z] = s.t === 'rect' ? [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2] : [s.x, s.z];
      return x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1;
    };
    return [{
      id: `${f.id}_water_${n + 1}`, name: w.name ?? f.name, waterY, bottomY: waterY - 0.45,
      shoreY: f.platforms?.find(inside)?.y ?? 0,
      shape: s.t === 'rect'
        ? { kind: 'rect', minX: s.x0 + f.originX, maxX: s.x1 + f.originX, minZ: s.z0 + f.originZ, maxZ: s.z1 + f.originZ }
        : { kind: 'octagon', centerX: s.x + f.originX, centerZ: s.z + f.originZ, radiusX: s.rx, radiusZ: s.rz },
    }];
  }));
}

const mine = lifeField({ id: 'solaris_mine', name: '잔광 채굴 광산', version: 2, layout: MINE_LAYOUT, exit: { id: 'mine-exit-arch', tex: './assets/maps/life-common/gate_mine.png' }, fog: [20, 50] });
const lumber = lifeField({ id: 'solaris_lumber', name: '잔광 벌목장', version: 2, layout: LUMBER_LAYOUT, exit: { id: 'lumber-exit-gate', tex: './assets/maps/life-common/gate_lumber.png' }, fog: [22, 58] });
const farm = lifeField({
  id: 'solaris_farm', name: '잔광 소셜 농장', version: 2, layout: FARM_LAYOUT, exit: { id: 'farm-exit-gate', tex: './assets/maps/life-common/gate_farm.png' }, fog: [28, 74],
  camera: { maxDist: 24, defaultDist: 15.5, pitchDeg: 36 },
});
const fishing = lifeField({ id: 'solaris_fishing', name: '잔광 낚시터', version: 3, layout: FISHING_LAYOUT, exit: { id: 'fishing-exit-gate', tex: './assets/maps/life-common/gate_fishing.png' }, fog: [24, 62] });

export const SOLARIS_MINE: FieldMapDef = { ...mine.map, mining: gathering('mining', mine.parts) };
export const SOLARIS_LUMBER: FieldMapDef = { ...lumber.map, mining: gathering('logging', lumber.parts) };
export const SOLARIS_FARM: FieldMapDef = farm.map;
export const FARM_PLOT_SPOTS = farm.parts.plots;
export const SOLARIS_FISHING: FieldMapDef = {
  ...fishing.map,
  fishing: {
    waterZones: waterZones(FISHING_LAYOUT),
    waterfalls: FISHING_LAYOUT.floors.flatMap((f) => (f.waterfalls ?? []).map((w, n) => ({
      id: `${f.id}_falls_${n + 1}`, minX: w.x0 + f.originX, maxX: w.x1 + f.originX, z: w.z + f.originZ, topY: w.topY, bottomY: w.bottomY,
    }))),
    castRangeWorld: 2.8, minWaitSec: 2.0, maxWaitSec: 5.0, biteWindowSec: 1.6, enhanceStoneChance: 0.05,
  },
};
