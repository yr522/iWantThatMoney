/**
 * Data-driven 2.5D walkable field engine (docs/24-plaza-25d.md).
 *
 * Coordinate convention:
 * - World space: right is +X, toward camera is +Z, up is +Y (render-only).
 * - Wire / authoritative space: integer units scaled by `map.units` (default 100).
 *   Network field `x` carries world X; network field `y` carries world Z.
 * - `0` and negative coordinates are valid. Always test with `parseFieldWireCoord`
 *   or `typeof === 'number'`, never truthy checks.
 * - Colliders use a strict open-interior policy: points ON a collider's expanded
 *   boundary face are CLEAR, so characters slide flush against walls without sticking.
 * - Adding a new walkable 2.5D region only requires adding an entry to `FIELD_MAPS`
 *   plus its static image assets.
 */

import type { CompiledFieldLayout } from './fieldLayout.js';
import { SOLARIS_FARM, SOLARIS_FISHING, SOLARIS_RANCH, SOLARIS_LUMBER, SOLARIS_MINE } from './fieldMaps/index.js';
import type { FieldFishingConfig, FieldMiningConfig } from './life.js';
import { validateWildPetZones, type FieldWildPetConfig } from './pets.js';

export type FieldMode = 'legacy2d' | 'field25d';

export interface FieldPoint {
  x: number;
  z: number;
}

export interface FieldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Fixed integer collider in wire units (independent of client image loading). */
export interface FieldCollider {
  id: string;
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
}

/** Normalized texture UV hit region (`v=0` bottom/ground, `v=1` top). */
export interface FieldUvRect {
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
}

/** Static billboard/building/prop rendered standing on its bottom-center pivot. */
export interface FieldPropDef {
  id: string;
  tex: string;
  /** Its painted windows and lanterns shine at night. */
  litWindows?: boolean;
  /** World-space anchor X/Z. */
  x: number;
  z: number;
  /** World-space display height. */
  height: number;
  /** Precomputed natural width / height ratio of the PNG asset. */
  aspect: number;
  /** Optional foot contact ellipse shadow radii (world units). */
  shadowRx?: number;
  shadowRz?: number;
  flip?: boolean;
  /** Interactive town action id (matches TownAction in client). */
  action?: string;
  /** Tight normalized UV hit region for interactive props (combined with pixel alpha mask). */
  hitRect?: FieldUvRect;
  /** Fade when positioned between the local player and camera. */
  occludePlayer?: boolean;
  /** Optional linked collider id in `map.colliders`. */
  colliderId?: string;
  /** Optional floating label above the prop. */
  label?: string;
  /** Set on tall buildings to keep the sign at the storefront when zoomed in. */
  labelHeight?: number;
  /** Optional pulsing portal glow effect inside arch. */
  portalGlow?: boolean;
}

export interface FieldNpcAnchor {
  id: string;
  /** World-space anchor X/Z. */
  x: number;
  z: number;
  facing: 1 | -1;
}

export interface FieldFloorDef {
  width: number;
  depth: number;
  texture: string;
  repeatX: number;
  repeatZ: number;
  mirrored: boolean;
}

export interface FieldPlatformDef {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  /** Optional 45-degree corner chamfer size (world units) for octagonal platforms. */
  bevel?: number;
}

export interface FieldRampDef {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  fromY: number;
  toY: number;
  axis: 'x' | 'z';
}


/**
 * Walkable wooden bridge (world units). Ground height stays the surrounding floor level; `deckY` is the
 * rendered deck top. `axis` is the walking direction. Railings and the water below are blocked by plain
 * colliders in `map.colliders` so server and client agree.
 */
export interface FieldBridgeDef {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  deckY: number;
  axis: 'x' | 'z';
}

export interface FieldTerrainDef {
  platforms: readonly FieldPlatformDef[];
  ramps: readonly FieldRampDef[];
  bridges?: readonly FieldBridgeDef[];
}

export interface FieldBackdropDef {
  texture: string;
  z: number;
  width: number;
  height: number;
}

export interface FieldCameraDef {
  fov: number;
  minDist: number;
  maxDist: number;
  defaultDist: number;
  /** Overhead pitch (degrees) when zoomed out past the transition band. */
  pitchDeg: number;
  /** Flat eye-level pitch (degrees) when zoomed in past the transition band. */
  closePitchDeg: number;
  /** Pivot distance where camera pitch rapidly shifts between flat and overhead. */
  pitchPivotDist: number;
  /** Half-width of the transition band around `pitchPivotDist` (smaller = steeper). */
  pitchBandHalfWidth: number;
  /** Look-at Y height when zoomed out (overhead). */
  lookYFar: number;
  /** Look-at Y height when zoomed in (character eye/chest level). */
  lookYClose: number;
  followRate: number;
}

/**
 * Computes the desired camera distance, pitch angle, and look-at Y height.
 * Uses a quintic smootherstep centered at `pitchPivotDist` so the camera stays
 * flat near the player, overhead when zoomed out, and shifts rapidly across the pivot band.
 */
export function evaluateFieldCameraPose(
  cam: FieldCameraDef,
  rawDist: number,
): { dist: number; pitchDeg: number; lookY: number; blend: number } {
  const dist = Math.max(cam.minDist, Math.min(cam.maxDist, rawDist));
  const lo = cam.pitchPivotDist - cam.pitchBandHalfWidth;
  const hi = cam.pitchPivotDist + cam.pitchBandHalfWidth;
  const u = Math.max(0, Math.min(1, (dist - lo) / Math.max(1e-6, hi - lo)));
  const blend = u * u * u * (u * (u * 6 - 15) + 10);
  const pitchDeg = cam.closePitchDeg + (cam.pitchDeg - cam.closePitchDeg) * blend;
  const lookY = cam.lookYClose + (cam.lookYFar - cam.lookYClose) * blend;
  return { dist, pitchDeg, lookY, blend };
}

export type FieldCameraAngleOverride = 'close' | 'far' | null;

export function getFieldCameraNaturalSide(cam: FieldCameraDef, dist: number): 'close' | 'far' {
  return dist < cam.pitchPivotDist ? 'close' : 'far';
}

/** Toggles between the natural camera angle and the opposite angle at the current zoom level. */
export function toggleFieldCameraAngleOverride(
  cam: FieldCameraDef,
  dist: number,
  current: FieldCameraAngleOverride,
): FieldCameraAngleOverride {
  if (current !== null) return null;
  return getFieldCameraNaturalSide(cam, dist) === 'close' ? 'far' : 'close';
}

/** Clears the angle override only at the outer plateau edge of the transition band (`blend` 0 or 1) for a seamless handoff. */
export function resolveFieldCameraAngleOverride(
  cam: FieldCameraDef,
  dist: number,
  current: FieldCameraAngleOverride,
): FieldCameraAngleOverride {
  if (current === null) return null;
  const lo = cam.pitchPivotDist - cam.pitchBandHalfWidth;
  const hi = cam.pitchPivotDist + cam.pitchBandHalfWidth;
  if (current === 'far') return dist >= hi ? null : 'far';
  return dist <= lo ? null : 'close';
}

export interface FieldLightingPalette {
  sky: number;
  fog: number;
}

export interface FieldLightingDef {
  /** Colours at noon. The other hours are laid over them (client: game/dayLook.ts). */
  day: FieldLightingPalette;
  fogNear: number;
  fogFar: number;
  hasSunsetHand: boolean;
  sunPos?: { x: number; y: number; z: number };
}

export interface FieldMapDef {
  id: string;
  name: string;
  version: number;
  units: number;
  bounds: FieldBounds;
  /** Maximum normal walk speed in world units per second. */
  walkSpeed: number;
  /** Optional max run speed (world units/s). Defaults to walkSpeed * FIELD_RUN_SPEED_MULT. */
  runSpeed?: number;
  /** Character collision half-extents in wire units (applied once during expansion). */
  actorRadius: { halfX: number; halfZ: number };
  spawns: {
    default: FieldPoint;
    fromInn: FieldPoint;
    spreadX: number;
    spreadZ: number;
  };
  floor: FieldFloorDef;
  backdrop: FieldBackdropDef;
  camera: FieldCameraDef;
  lighting: FieldLightingDef;
  colliders: readonly FieldCollider[];
  props: readonly FieldPropDef[];
  npcs: readonly FieldNpcAnchor[];
  /** Present only on fields where ore veins can spawn (see life.ts). */
  mining?: FieldMiningConfig;
  /** Present only on fields with a fishable lake (see life.ts). */
  fishing?: FieldFishingConfig;
  /** Optional multi-level platforms and 3D ramps (experimental 2F support). */
  terrain?: FieldTerrainDef;
  /** Multi-floor grid layout (docs/29-field-quality.md). Fields without one are a single open rectangle. */
  layout?: CompiledFieldLayout;
  /** Wild pets that roam this field and can be tamed (docs/40-pets.md). */
  wildPets?: FieldWildPetConfig;
}

export function getFieldGroundSample(
  map: FieldMapDef,
  x: number,
  z: number,
): { y: number; slopeX: number; slopeZ: number; onRamp: boolean } {
  const terrain = map.terrain;
  if (!terrain) return { y: 0, slopeX: 0, slopeZ: 0, onRamp: false };
  for (const r of terrain.ramps) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      if (r.axis === 'z') {
        const span = Math.max(1e-6, r.maxZ - r.minZ);
        const t = Math.max(0, Math.min(1, (z - r.minZ) / span));
        return {
          y: r.fromY + (r.toY - r.fromY) * t,
          slopeX: 0,
          slopeZ: (r.toY - r.fromY) / span,
          onRamp: true,
        };
      }
      const span = Math.max(1e-6, r.maxX - r.minX);
      const t = Math.max(0, Math.min(1, (x - r.minX) / span));
      return {
        y: r.fromY + (r.toY - r.fromY) * t,
        slopeX: (r.toY - r.fromY) / span,
        slopeZ: 0,
        onRamp: true,
      };
    }
  }
  for (const p of terrain.platforms) {
    if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
      if (p.bevel && p.bevel > 0) {
        const dx = Math.min(x - p.minX, p.maxX - x);
        const dz = Math.min(z - p.minZ, p.maxZ - z);
        if (dx + dz < p.bevel) continue;
      }
      return { y: p.y, slopeX: 0, slopeZ: 0, onRamp: false };
    }
  }
  return { y: 0, slopeX: 0, slopeZ: 0, onRamp: false };
}

export function getFieldGroundY(map: FieldMapDef, x: number, z: number): number {
  return getFieldGroundSample(map, x, z).y;
}

export type FieldMoveRejectReason = 'bounds' | 'collision' | 'speed' | 'coord' | 'seq' | 'rate';

export interface FieldMoveBudgetState {
  x: number;
  z: number;
  /** Remaining allowed movement distance in wire units. */
  budget: number;
  /** Monotonic timestamp (ms) of the last accepted refill/commit. */
  lastAtMs: number;
}

export const FIELD_SPEED_SLACK = 1.2;
/** Default run speed multiplier over walkSpeed (double-tap run). */
export const FIELD_RUN_SPEED_MULT = 1.65;

/** Highest legitimate move speed on a map (run speed), used by server validation. */
export function getFieldMaxMoveSpeed(map: FieldMapDef): number {
  return map.runSpeed ?? map.walkSpeed * FIELD_RUN_SPEED_MULT;
}
export const FIELD_MAX_BUDGET_SEC = 0.65;
export const FIELD_INITIAL_BUDGET_SEC = 0.25;
export const FIELD_QUANTIZE_GRACE = 8;

const TOWN_ART = './assets/maps/town/';

// Solid footprints for the promenade. Client and server share the same centres, in world metres.
type PlazaFixture = { kind: 'bench' | 'birch' | 'oak' | 'pine' | 'rail'; x:number; z:number; width:number; height:number };
export const PLAZA_FIXTURES: readonly PlazaFixture[] = [-1,1].flatMap(side=>{
  const list:PlazaFixture[]=[];
  const place=(kind:PlazaFixture['kind'],x:number,z:number,width:number,height:number)=>
    list.push({kind,x:x*side,z,width,height});
  place('birch',11.65,-9.22,3.92,5.75);
  place('oak',6.25,-16.45,5.27,5.64);
  place('pine',10.6,-19.65,3.96,6.28);
  place('rail',6.55,-16.1,5.88,1.31);
  if(side<0)place('bench',7.14,3.28,2.12,1.2);
  place('oak',17.87,7.34,4.62,5.12);
  place('pine',19.4,-5.11,3.3,5.35);
  for(let j=0;j<3;j++){
    const x=5.1+j*5.1;
    place(j===0?'birch':'oak',x,17.85+j*.74,4.25,5.28+j*.47);
    place('rail',x,18.3+j*.74,4.98,1.16);
    place('bench',x,11.2,2.45,1.37);
  }
  place('birch',3.62,11.05,3.25,4.42);
  return list;
});

const SOLARIS_PLAZA_COLLIDERS: readonly FieldCollider[] = [
  // Core landmarks (demo anchors preserved from docs/24-plaza-25d.md)
  { id: 'fountain', x: 0, z: 0, halfX: 160, halfZ: 115 },
  { id: 'gate', x: 0, z: -2000, halfX: 150, halfZ: 80 },
  { id: 'guild', x: -800, z: -900, halfX: 284, halfZ: 110 },
  // Town buildings (halfX derived from height * aspect * 100 * ~0.42)
  { id: 'forge', x: -1500, z: -300, halfX: 220, halfZ: 105 },
  { id: 'general_store', x: -1300, z: 650, halfX: 206, halfZ: 100 },
  { id: 'tailor', x: 800, z: -900, halfX: 250, halfZ: 105 },
  { id: 'restaurant', x: 595, z: 595, halfX: 192, halfZ: 96 },
  { id: 'inn', x: 1500, z: -300, halfX: 264, halfZ: 110 },
  // Interactive props
  { id: 'notice_board', x: 420, z: -1350, halfX: 95, halfZ: 45 },
  { id: 'market_stall', x: 1250, z: 650, halfX: 145, halfZ: 85 },
  { id: 'mailbox', x: -550, z: 550, halfX: 45, halfZ: 40 },
  // Small decorative foot colliders inside walkable plaza
  { id: 'lamp_nw', x: -420, z: -550, halfX: 22, halfZ: 22 },
  { id: 'lamp_ne', x: 420, z: -550, halfX: 22, halfZ: 22 },
  { id: 'lamp_sw', x: -920, z: 220, halfX: 22, halfZ: 22 },
  { id: 'lamp_se', x: 920, z: 220, halfX: 22, halfZ: 22 },
  { id: 'planter_w', x: -360, z: 20, halfX: 70, halfZ: 34 },
  { id: 'planter_e', x: 360, z: 20, halfX: 70, halfZ: 34 },
  { id: 'tree_nw', x: -1850, z: -1550, halfX: 55, halfZ: 45 },
  { id: 'tree_ne', x: 1850, z: -1550, halfX: 55, halfZ: 45 },
  { id: 'tree_sw', x: -1880, z: 1350, halfX: 55, halfZ: 45 },
  { id: 'tree_se', x: 1880, z: 1350, halfX: 55, halfZ: 45 },
  ...PLAZA_FIXTURES.map(({kind,x,z,width},i)=>({
    id: 'garden_'+kind+'_'+i, x:Math.round(x*100), z:Math.round(z*100),
    halfX:kind==='rail'||kind==='bench'?Math.round(width*46):30, halfZ:kind==='rail'?12:24,
  })),
];

const SOLARIS_PLAZA_PROPS: readonly FieldPropDef[] = [
  // Landmarks & buildings
  {
    id: 'obj-sun-fountain',
    tex: `${TOWN_ART}obj-sun-fountain.webp`,
    x: 0, z: 0, height: 3.9, aspect: 1.0232,
    shadowRx: 2.0, shadowRz: 1.25,
    occludePlayer: true, colliderId: 'fountain',
  },
  {
    id: 'obj-afterglow-gate',
    tex: `${TOWN_ART}obj-afterglow-gate.webp`,
    x: 0, z: -20, height: 6.0, aspect: 0.6714,
    shadowRx: 2.2, shadowRz: 1.0,
    action: 'dungeon', hitRect: { minU: 0.18, maxU: 0.82, minV: 0.0, maxV: 0.72 },
    occludePlayer: true, colliderId: 'gate',
    label: '⚔️ 잔광 던전 입장', portalGlow: true,
  },
  {
    id: 'bld-guild-hall',
    tex: `${TOWN_ART}bld-guild-hall.webp`, litWindows: true,
    x: -8, z: -9, height: 8.2, aspect: 0.825,
    shadowRx: 3.6, shadowRz: 1.35,
    action: 'quest', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'guild',
  },
  {
    id: 'bld-forge',
    tex: `${TOWN_ART}bld-forge.webp`, litWindows: true,
    x: -15, z: -3, height: 6.8, aspect: 0.7679,
    shadowRx: 2.8, shadowRz: 1.25,
    action: 'enhance', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'forge',
  },
  {
    id: 'bld-general-store',
    tex: `${TOWN_ART}bld-general-store.webp`, litWindows: true,
    x: -13, z: 6.5, height: 6.6, aspect: 0.7446,
    shadowRx: 2.6, shadowRz: 1.2,
    action: 'shop', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'general_store',
  },
  {
    id: 'bld-tailor',
    tex: `${TOWN_ART}bld-tailor.webp`, litWindows: true,
    x: 8, z: -9, height: 7.0, aspect: 0.8536,
    shadowRx: 3.1, shadowRz: 1.25,
    action: 'wardrobe', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'tailor',
  },
  {
    id: 'bld-restaurant',
    tex: `${TOWN_ART}bld-restaurant.webp`, litWindows: true,
    x: 5.95, z: 5.95, height: 5.9, aspect: 0.8161,
    shadowRx: 2.55, shadowRz: 1.14,
    action: 'restaurant', hitRect: { minU: 0.06, maxU: 0.94, minV: 0, maxV: 0.76 },
    occludePlayer: true, colliderId: 'restaurant', label: '레스토랑', labelHeight: 2.04,
  },
  {
    id: 'bld-inn',
    tex: `${TOWN_ART}bld-inn.webp`, litWindows: true,
    x: 15, z: -3, height: 7.8, aspect: 0.8071,
    shadowRx: 3.3, shadowRz: 1.3,
    action: 'inn', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'inn',
  },
  {
    id: 'obj-notice-board',
    tex: `${TOWN_ART}obj-notice-board.webp`,
    x: 4.2, z: -13.5, height: 3.0, aspect: 0.7964,
    shadowRx: 1.2, shadowRz: 0.55,
    action: 'quest', hitRect: { minU: 0.15, maxU: 0.85, minV: 0.08, maxV: 0.82 },
    occludePlayer: true, colliderId: 'notice_board',
  },
  {
    id: 'obj-market-stall',
    tex: `${TOWN_ART}obj-market-stall.webp`,
    x: 12.5, z: 6.5, height: 3.8, aspect: 0.9107,
    shadowRx: 1.9, shadowRz: 1.0,
    action: 'market', hitRect: { minU: 0.15, maxU: 0.85, minV: 0.0, maxV: 0.62 },
    occludePlayer: true, colliderId: 'market_stall',
  },
  {
    id: 'obj-mailbox',
    tex: `${TOWN_ART}obj-mailbox.webp`,
    x: -5.5, z: 5.5, height: 2.3, aspect: 0.4482,
    shadowRx: 0.65, shadowRz: 0.48,
    action: 'postbox', hitRect: { minU: 0.15, maxU: 0.85, minV: 0.0, maxV: 0.88 },
    occludePlayer: true, colliderId: 'mailbox',
    label: '✉ 우체통',
  },
  // Street lamps
  { id: 'lamp-nw', tex: `${TOWN_ART}rep-lamp.webp`, litWindows: true, x: -4.2, z: -5.5, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_nw' },
  { id: 'lamp-ne', tex: `${TOWN_ART}rep-lamp.webp`, litWindows: true, x: 4.2, z: -5.5, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_ne' },
  { id: 'lamp-sw', tex: `${TOWN_ART}rep-lamp.webp`, litWindows: true, x: -9.2, z: 2.2, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_sw' },
  { id: 'lamp-se', tex: `${TOWN_ART}rep-lamp.webp`, litWindows: true, x: 9.2, z: 2.2, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_se' },
  // Planters flanking the fountain
  { id: 'planter-w', tex: `${TOWN_ART}rep-planter.webp`, x: -3.6, z: 0.2, height: 1.0, aspect: 2.55, shadowRx: 1.15, shadowRz: 0.45, colliderId: 'planter_w' },
  { id: 'planter-e', tex: `${TOWN_ART}rep-planter.webp`, x: 3.6, z: 0.2, height: 1.0, aspect: 2.55, shadowRx: 1.15, shadowRz: 0.45, flip: true, colliderId: 'planter_e' },
  // Trees (corner framing inside walkable zone + outer forest rim)
  { id: 'tree-nw', tex: `${TOWN_ART}rep-tree.webp`, x: -18.5, z: -15.5, height: 5.8, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, occludePlayer: true, colliderId: 'tree_nw' },
  { id: 'tree-ne', tex: `${TOWN_ART}rep-tree.webp`, x: 18.5, z: -15.5, height: 5.8, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, flip: true, occludePlayer: true, colliderId: 'tree_ne' },
  { id: 'tree-sw', tex: `${TOWN_ART}rep-tree.webp`, x: -18.8, z: 13.5, height: 5.6, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, occludePlayer: true, colliderId: 'tree_sw' },
  { id: 'tree-se', tex: `${TOWN_ART}rep-tree.webp`, x: 18.8, z: 13.5, height: 5.6, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, flip: true, occludePlayer: true, colliderId: 'tree_se' },
  { id: 'tree-back-l', tex: `${TOWN_ART}rep-tree.webp`, x: -13.5, z: -22.8, height: 6.2, aspect: 0.7268, shadowRx: 1.8, shadowRz: 0.95 },
  { id: 'tree-back-r', tex: `${TOWN_ART}rep-tree.webp`, x: 13.5, z: -22.8, height: 6.2, aspect: 0.7268, shadowRx: 1.8, shadowRz: 0.95, flip: true },
  { id: 'tree-back-c1', tex: `${TOWN_ART}rep-tree.webp`, x: -6.2, z: -23.4, height: 5.9, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9 },
  { id: 'tree-back-c2', tex: `${TOWN_ART}rep-tree.webp`, x: 6.2, z: -23.4, height: 5.9, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, flip: true },
  // Perimeter bushes & fences (outside ±21.99 bounds, visual framing only)
  { id: 'bush-back-1', tex: `${TOWN_ART}rep-bush.webp`, x: -10.0, z: -22.5, height: 1.4, aspect: 3.73 },
  { id: 'bush-back-2', tex: `${TOWN_ART}rep-bush.webp`, x: 10.0, z: -22.5, height: 1.4, aspect: 3.73, flip: true },
  { id: 'bush-front-l', tex: `${TOWN_ART}rep-bush.webp`, x: -12.5, z: 22.8, height: 1.5, aspect: 3.73 },
  { id: 'bush-front-r', tex: `${TOWN_ART}rep-bush.webp`, x: 12.5, z: 22.8, height: 1.5, aspect: 3.73, flip: true },
  { id: 'fence-bl', tex: `${TOWN_ART}rep-fence.webp`, x: -17.5, z: -22.4, height: 1.3, aspect: 3.395 },
  { id: 'fence-br', tex: `${TOWN_ART}rep-fence.webp`, x: 17.5, z: -22.4, height: 1.3, aspect: 3.395, flip: true },
  { id: 'fence-fl', tex: `${TOWN_ART}rep-fence.webp`, x: -17.5, z: 22.6, height: 1.3, aspect: 3.395 },
  { id: 'fence-fr', tex: `${TOWN_ART}rep-fence.webp`, x: 17.5, z: 22.6, height: 1.3, aspect: 3.395, flip: true },
];

const SOLARIS_PLAZA_NPCS: readonly FieldNpcAnchor[] = [
  { id: 'npc_sera', x: -8.0, z: -6.4, facing: 1 },
  { id: 'npc_bron', x: -15.0, z: -0.5, facing: 1 },
  { id: 'npc_marta', x: -13.0, z: 8.8, facing: 1 },
  { id: 'npc_rumi', x: 8.0, z: -6.4, facing: -1 },
  { id: 'npc_mona', x: 15.0, z: -0.4, facing: -1 },
  { id: 'npc_timo', x: 12.5, z: 8.7, facing: -1 },
  { id: 'npc_poko', x: -4.2, z: 5.9, facing: 1 },
  { id: 'npc_valen', x: 2.8, z: -17.4, facing: -1 },
];

export const FIELD_MAPS = {
  solaris_plaza: {
    id: 'solaris_plaza',
    wildPets: {
      maxTotal: 3, initialCount: 2, respawnCheckSec: 24, staySec: [240, 480],
      zones: [
        { id: 'plaza_f1_1', x0: -16, z0: 0, x1: -12, z1: 4, species: ['cat'], maxCount: 1, spawnChance: 0.5 },
        { id: 'plaza_f1_2', x0: 8, z0: -4, x1: 12, z1: 0, species: ['cat'], maxCount: 1, spawnChance: 0.5 },
        { id: 'plaza_f1_3', x0: 0, z0: -12, x1: 4, z1: -8, species: ['cat'], maxCount: 1, spawnChance: 0.5 },
        { id: 'plaza_f1_4', x0: -8, z0: 12, x1: -4, z1: 16, species: ['cat'], maxCount: 1, spawnChance: 0.5 },
      ],
    },
    name: '빌린 낮의 광장',
    version: 3,
    units: 100,
    bounds: { minX: -2199, maxX: 2199, minZ: -2199, maxZ: 2199 },
    walkSpeed: 4.5,
    actorRadius: { halfX: 29, halfZ: 25 },
    spawns: {
      default: { x: 0, z: 400 },
      fromInn: { x: 1180, z: 120 },
      spreadX: 120,
      spreadZ: 60,
    },
    floor: {
      width: 112,
      depth: 104,
      texture: `${TOWN_ART}floor-plaza.webp`,
      repeatX: 5,
      repeatZ: 12,
      mirrored: true,
    },
    backdrop: {
      texture: `${TOWN_ART}bg-town.webp`,
      z: -34,
      width: 108,
      height: 45,
    },
    camera: {
      fov: 37,
      minDist: 7.5,
      maxDist: 24,
      defaultDist: 15,
      pitchDeg: 32,
      closePitchDeg: 1,
      pitchPivotDist: 12.0,
      pitchBandHalfWidth: 2.0,
      lookYFar: 1.15,
      lookYClose: 1.72,
      followRate: 9,
    },
    lighting: {
      day: { sky: 0x74b3ee, fog: 0xd8ebff },
      fogNear: 34,
      fogFar: 92,
      hasSunsetHand: true,
      sunPos: { x: 1.5, y: 22, z: -46 },
    },
    colliders: SOLARIS_PLAZA_COLLIDERS,
    props: SOLARIS_PLAZA_PROPS,
    npcs: SOLARIS_PLAZA_NPCS,
  },
  solaris_mine: SOLARIS_MINE,
  solaris_lumber: SOLARIS_LUMBER,
  solaris_farm: SOLARIS_FARM,
  solaris_fishing: SOLARIS_FISHING,
  solaris_ranch: SOLARIS_RANCH,
} as const satisfies Record<string, FieldMapDef>;

export type FieldMapId = keyof typeof FIELD_MAPS;

/** Runtime structural & clearance validation for field definitions (called at server boot and tests). */
export function validateFieldMap(map: FieldMapDef): void {
  if (!(map.units > 0) || !Number.isFinite(map.units)) {
    throw new Error(`[field25d] invalid units in map "${map.id}"`);
  }
  if (!(map.walkSpeed > 0) || !Number.isFinite(map.walkSpeed)) {
    throw new Error(`[field25d] invalid walkSpeed in map "${map.id}"`);
  }
  if (map.runSpeed !== undefined && !(Number.isFinite(map.runSpeed) && map.runSpeed >= map.walkSpeed)) {
    throw new Error(`[field25d] invalid runSpeed in map "${map.id}"`);
  }
  if (map.bounds.minX >= map.bounds.maxX || map.bounds.minZ >= map.bounds.maxZ) {
    throw new Error(`[field25d] invalid bounds in map "${map.id}"`);
  }
  const colliderIds = new Set<string>();
  for (const c of map.colliders) {
    if (colliderIds.has(c.id)) throw new Error(`[field25d] duplicate collider id "${c.id}" in map "${map.id}"`);
    colliderIds.add(c.id);
  }
  const propIds = new Set<string>();
  for (const p of map.props) {
    if (propIds.has(p.id)) throw new Error(`[field25d] duplicate prop id "${p.id}" in map "${map.id}"`);
    propIds.add(p.id);
    if (!(p.aspect > 0) || !Number.isFinite(p.aspect)) {
      throw new Error(`[field25d] invalid aspect on prop "${p.id}" in map "${map.id}"`);
    }
    if (p.colliderId && !colliderIds.has(p.colliderId)) {
      throw new Error(`[field25d] prop "${p.id}" references missing collider "${p.colliderId}" in map "${map.id}"`);
    }
    if (p.hitRect) {
      const { minU, maxU, minV, maxV } = p.hitRect;
      const validNums = [minU, maxU, minV, maxV].every((v) => typeof v === 'number' && Number.isFinite(v));
      if (!validNums || minU < 0 || maxU > 1 || minU >= maxU || minV < 0 || maxV > 1 || minV >= maxV) {
        throw new Error(`[field25d] invalid hitRect on prop "${p.id}" in map "${map.id}"`);
      }
    }
  }
  if (map.mining) validateMiningConfig(map);
  if (map.fishing) validateFishingConfig(map);
  if (map.terrain) validateTerrainConfig(map);
  validateCameraConfig(map);
  validateWildPetZones(map, (ix, iz) => isFieldPointClear(map, ix, iz), (x, z) => getFieldGroundSample(map, x, z));
  if (!isFieldPointClear(map, map.spawns.default.x, map.spawns.default.z)) {
    throw new Error(`[field25d] default spawn is blocked in map "${map.id}"`);
  }
  if (!isFieldPointClear(map, map.spawns.fromInn.x, map.spawns.fromInn.z)) {
    throw new Error(`[field25d] fromInn spawn is blocked in map "${map.id}"`);
  }
  for (const npc of map.npcs) {
    const pt = encodeFieldCoord(npc.x, npc.z, map.units);
    if (!isFieldPointClear(map, pt.x, pt.z)) {
      throw new Error(`[field25d] NPC "${npc.id}" anchor (${pt.x},${pt.z}) is blocked in map "${map.id}"`);
    }
  }
}

function validateMiningConfig(map: FieldMapDef): void {
  const m = map.mining;
  if (!m) return;
  const fail = (what: string): never => {
    throw new Error(`[field25d] invalid mining.${what} in map "${map.id}"`);
  };
  if (m.activity !== undefined && m.activity !== 'mining' && m.activity !== 'logging') fail('activity');
  if (!Number.isSafeInteger(m.maxNodes) || m.maxNodes < 1) fail('maxNodes');
  const positive = [
    'minNodeDistanceWorld', 'spawnExclusionRadiusWorld', 'playerAvoidRadiusWorld', 'interactRangeWorld',
    'firstSwingDelaySec', 'respawnSec', 'respawnRetrySec',
  ] as const;
  for (const key of positive) {
    if (typeof m[key] !== 'number' || !Number.isFinite(m[key]) || !(m[key] > 0)) fail(key);
  }
  if (typeof m.paddingWorld !== 'number' || !Number.isFinite(m.paddingWorld) || m.paddingWorld < 0) fail('paddingWorld');
  const paddedW = (map.bounds.maxX - map.bounds.minX) / map.units - 2 * m.paddingWorld;
  const paddedD = (map.bounds.maxZ - map.bounds.minZ) / map.units - 2 * m.paddingWorld;
  if (!(paddedW > m.minNodeDistanceWorld) || !(paddedD > m.minNodeDistanceWorld)) fail('paddingWorld (padded area too small)');
}

function validateFishingConfig(map: FieldMapDef): void {
  const f = map.fishing;
  if (!f) return;
  const fail = (what: string): never => {
    throw new Error(`[field25d] invalid fishing.${what} in map "${map.id}"`);
  };
  const fin = (...vs: unknown[]) => vs.every((v) => typeof v === 'number' && Number.isFinite(v));
  for (const w of f.waterfalls ?? []) {
    if (typeof w?.id !== 'string' || !w.id || !fin(w.minX, w.maxX, w.z, w.topY, w.bottomY) || !(w.minX < w.maxX) || !(w.bottomY < w.topY)) {
      fail(`waterfalls["${w?.id}"]`);
    }
  }
  if (!(f.minWaitSec > 0) || f.maxWaitSec < f.minWaitSec) fail('waitSec');
  if (!(f.biteWindowSec > 0)) fail('biteWindowSec');
}

function validateTerrainConfig(map: FieldMapDef): void {
  const t = map.terrain;
  if (!t) return;
  for (const p of t.platforms) {
    if (
      !Number.isFinite(p.minX) || !Number.isFinite(p.maxX) ||
      !Number.isFinite(p.minZ) || !Number.isFinite(p.maxZ) ||
      !Number.isFinite(p.y) || p.minX >= p.maxX || p.minZ >= p.maxZ
    ) {
      throw new Error(`[field25d] invalid terrain platform "${p.id}" in map "${map.id}"`);
    }
  }
  for (const r of t.ramps) {
    if (
      !Number.isFinite(r.minX) || !Number.isFinite(r.maxX) ||
      !Number.isFinite(r.minZ) || !Number.isFinite(r.maxZ) ||
      !Number.isFinite(r.fromY) || !Number.isFinite(r.toY) ||
      r.minX >= r.maxX || r.minZ >= r.maxZ
    ) {
      throw new Error(`[field25d] invalid terrain ramp "${r.id}" in map "${map.id}"`);
    }
  }
  for (const b of t.bridges ?? []) {
    const fail = (what: string): never => {
      throw new Error(`[field25d] invalid terrain bridge "${b.id}" (${what}) in map "${map.id}"`);
    };
    if (
      ![b.minX, b.maxX, b.minZ, b.maxZ, b.deckY].every(Number.isFinite) ||
      b.minX >= b.maxX || b.minZ >= b.maxZ || (b.axis !== 'x' && b.axis !== 'z')
    ) fail('bounds');
    // The deck must be crossable end to end through a corridor at least ~0.8 m wide between its railings.
    const u = map.units;
    const along = b.axis === 'x';
    const c = Math.round(((along ? b.minZ + b.maxZ : b.minX + b.maxX) / 2) * u);
    // Decks of layout fields may be piers that end over the water.
    const inset = map.layout ? map.actorRadius.halfX + map.actorRadius.halfZ : 0;
    const a0 = Math.round((along ? b.minX : b.minZ) * u) + inset;
    const a1 = Math.round((along ? b.maxX : b.maxZ) * u) - inset;
    for (const off of [-40, 0, 40]) {
      const ok = along
        ? isFieldSegmentClear(map, a0, c + off, a1, c + off)
        : isFieldSegmentClear(map, c + off, a0, c + off, a1);
      if (!ok) fail(`deck not walkable at offset ${off}`);
    }
  }
}

function validateCameraConfig(map: FieldMapDef): void {
  const c = map.camera;
  const fail = (what: string): never => {
    throw new Error(`[field25d] invalid camera.${what} in map "${map.id}"`);
  };
  const keys = [
    'fov', 'minDist', 'maxDist', 'defaultDist', 'pitchDeg', 'closePitchDeg',
    'pitchPivotDist', 'pitchBandHalfWidth', 'lookYFar', 'lookYClose', 'followRate',
  ] as const;
  for (const key of keys) {
    if (typeof c[key] !== 'number' || !Number.isFinite(c[key])) fail(key);
  }
  if (!(c.fov > 0 && c.fov < 180)) fail('fov');
  if (!(c.minDist > 0 && c.minDist < c.maxDist)) fail('minDist/maxDist');
  if (c.defaultDist < c.minDist || c.defaultDist > c.maxDist) fail('defaultDist');
  if (c.closePitchDeg < 0 || c.closePitchDeg > c.pitchDeg || c.pitchDeg >= 89) fail('pitchDeg/closePitchDeg');
  if (c.pitchPivotDist < c.minDist || c.pitchPivotDist > c.maxDist) fail('pitchPivotDist');
  if (!(c.pitchBandHalfWidth > 0)) fail('pitchBandHalfWidth');
  if (c.pitchPivotDist - c.pitchBandHalfWidth < c.minDist || c.pitchPivotDist + c.pitchBandHalfWidth > c.maxDist) {
    fail('pitchBandHalfWidth (band outside zoom range)');
  }
  if (c.lookYClose < 0 || c.lookYFar < 0) fail('lookYClose/lookYFar');
  if (!(c.followRate > 0)) fail('followRate');
}

export function isFieldMapId(v: unknown): v is FieldMapId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(FIELD_MAPS, v);
}

/** Strict wire integer parser: accepts 0 and negative safe integers only. */
export function parseFieldWireCoord(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isSafeInteger(v) ? v : undefined;
}

export function encodeFieldCoord(x: number, z: number, units = 100): FieldPoint {
  return { x: Math.round(x * units), z: Math.round(z * units) };
}

export function decodeFieldCoord(ix: number, iz: number, units = 100): FieldPoint {
  return { x: ix / units, z: iz / units };
}

function isInBounds(map: FieldMapDef, ix: number, iz: number): boolean {
  const { minX, maxX, minZ, maxZ } = map.bounds;
  return ix >= minX && ix <= maxX && iz >= minZ && iz <= maxZ;
}

function expandedBox(map: FieldMapDef, c: FieldCollider) {
  const rx = c.halfX + map.actorRadius.halfX;
  const rz = c.halfZ + map.actorRadius.halfZ;
  return {
    minX: c.x - rx,
    maxX: c.x + rx,
    minZ: c.z - rz,
    maxZ: c.z + rz,
  };
}

/** Strict open-interior check: points ON a collider boundary face are clear. */
export function isFieldPointClear(map: FieldMapDef, ix: number, iz: number): boolean {
  if (!Number.isFinite(ix) || !Number.isFinite(iz)) return false;
  if (!isInBounds(map, ix, iz)) return false;
  if (map.layout) {
    // Colliders only line the edges of rock and water, so the inside is checked here.
    const x = ix / map.units;
    const z = iz / map.units;
    const f = map.layout.floors.find((o) => x >= o.minX && x <= o.minX + o.cols && z >= o.minZ && z <= o.minZ + o.rows);
    if (!f) return false;
    const i = Math.min(f.rows - 1, Math.floor(z - f.minZ)) * f.cols + Math.min(f.cols - 1, Math.floor(x - f.minX));
    if (f.kind[i] === 0 || (f.kind[i] === 2 && !f.bridge[i])) return false;
  }
  for (const c of map.colliders) {
    const b = expandedBox(map, c);
    if (ix > b.minX && ix < b.maxX && iz > b.minZ && iz < b.maxZ) return false;
  }
  return true;
}

/**
 * Exact 2D analytical slab test against an OPEN rectangle (minX, maxX) x (minZ, maxZ).
 * Handles zero-delta axes, zero-length segments, negative direction, boundary-parallel
 * sliding, corner grazing, and moving away from a wall without sticking.
 */
function segmentHitsOpenAABB(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  const dx = x1 - x0;
  const dz = z1 - z0;
  let tEnter = 0;
  let tExit = 1;

  if (dx === 0) {
    if (x0 <= minX || x0 >= maxX) return false;
  } else {
    const inv = 1 / dx;
    const t1 = (minX - x0) * inv;
    const t2 = (maxX - x0) * inv;
    tEnter = Math.max(tEnter, Math.min(t1, t2));
    tExit = Math.min(tExit, Math.max(t1, t2));
  }

  if (dz === 0) {
    if (z0 <= minZ || z0 >= maxZ) return false;
  } else {
    const inv = 1 / dz;
    const t1 = (minZ - z0) * inv;
    const t2 = (maxZ - z0) * inv;
    tEnter = Math.max(tEnter, Math.min(t1, t2));
    tExit = Math.min(tExit, Math.max(t1, t2));
  }

  if (!(tEnter < tExit)) return false;
  const tm = (tEnter + tExit) * 0.5;
  const mx = x0 + dx * tm;
  const mz = z0 + dz * tm;
  return mx > minX && mx < maxX && mz > minZ && mz < maxZ;
}

export function isFieldSegmentClear(map: FieldMapDef, x0: number, z0: number, x1: number, z1: number): boolean {
  if (!Number.isFinite(x0) || !Number.isFinite(z0) || !Number.isFinite(x1) || !Number.isFinite(z1)) return false;
  if (!isInBounds(map, x0, z0) || !isInBounds(map, x1, z1)) return false;
  for (const c of map.colliders) {
    const b = expandedBox(map, c);
    if (segmentHitsOpenAABB(x0, z0, x1, z1, b.minX, b.maxX, b.minZ, b.maxZ)) return false;
  }
  return true;
}

/**
 * Validates a movement delta between 10Hz ticks.
 * - Direct segment clear -> Euclidean distance.
 * - X-then-Z or Z-then-X L-path clear (matching swept wall-sliding) -> Manhattan distance.
 */
export function validateFieldPath(
  map: FieldMapDef,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
): { ok: true; distance: number; kind: 'direct' | 'xz' | 'zx' } | { ok: false } {
  if (!isInBounds(map, x0, z0) || !isFieldPointClear(map, x1, z1)) return { ok: false };
  if (isFieldSegmentClear(map, x0, z0, x1, z1)) {
    return { ok: true, distance: Math.hypot(x1 - x0, z1 - z0), kind: 'direct' };
  }
  if (x0 !== x1 && z0 !== z1) {
    const manhattan = Math.abs(x1 - x0) + Math.abs(z1 - z0);
    if (
      isFieldPointClear(map, x1, z0) &&
      isFieldSegmentClear(map, x0, z0, x1, z0) &&
      isFieldSegmentClear(map, x1, z0, x1, z1)
    ) {
      return { ok: true, distance: manhattan, kind: 'xz' };
    }
    if (
      isFieldPointClear(map, x0, z1) &&
      isFieldSegmentClear(map, x0, z0, x0, z1) &&
      isFieldSegmentClear(map, x0, z1, x1, z1)
    ) {
      return { ok: true, distance: manhattan, kind: 'zx' };
    }
  }
  return { ok: false };
}

/**
 * Swept axis-separated X-then-Z movement in world units with exact boundary clamping.
 * Prevents tunneling even during low-FPS frames and slides smoothly along walls.
 */
export function stepFieldMove(
  map: FieldMapDef,
  xWorld: number,
  zWorld: number,
  dxWorld: number,
  dzWorld: number,
): { x: number; z: number; blockedX: boolean; blockedZ: boolean } {
  const u = map.units;
  const eps = 1e-7;
  const snapInt = (v: number) => (Math.abs(v - Math.round(v)) <= eps ? Math.round(v) : v);
  const x0 = snapInt(xWorld * u);
  const z0 = snapInt(zWorld * u);
  const dx = dxWorld * u;
  const dz = dzWorld * u;
  const { bounds } = map;

  // Sweep X at z0 (use eps so float round-trips like -1749/100*100 stay flush on the face)
  let nextX = snapInt(x0 + dx);
  let blockedX = false;
  if (nextX < bounds.minX) {
    nextX = bounds.minX;
    blockedX = true;
  } else if (nextX > bounds.maxX) {
    nextX = bounds.maxX;
    blockedX = true;
  }
  if (dx !== 0) {
    for (const c of map.colliders) {
      const b = expandedBox(map, c);
      if (z0 > b.minZ + eps && z0 < b.maxZ - eps) {
        if (dx > 0 && x0 <= b.minX + eps && nextX > b.minX) {
          nextX = b.minX;
          blockedX = true;
        } else if (dx < 0 && x0 >= b.maxX - eps && nextX < b.maxX) {
          nextX = b.maxX;
          blockedX = true;
        }
      }
    }
  }

  // Sweep Z at updated nextX
  let nextZ = snapInt(z0 + dz);
  let blockedZ = false;
  if (nextZ < bounds.minZ) {
    nextZ = bounds.minZ;
    blockedZ = true;
  } else if (nextZ > bounds.maxZ) {
    nextZ = bounds.maxZ;
    blockedZ = true;
  }
  if (dz !== 0) {
    for (const c of map.colliders) {
      const b = expandedBox(map, c);
      if (nextX > b.minX + eps && nextX < b.maxX - eps) {
        if (dz > 0 && z0 <= b.minZ + eps && nextZ > b.minZ) {
          nextZ = b.minZ;
          blockedZ = true;
        } else if (dz < 0 && z0 >= b.maxZ - eps && nextZ < b.maxZ) {
          nextZ = b.maxZ;
          blockedZ = true;
        }
      }
    }
  }

  return { x: snapInt(nextX) / u, z: snapInt(nextZ) / u, blockedX, blockedZ };
}

/**
 * Encodes world coordinates to integer wire units, adjusting by ±1 if rounding
 * would place the point inside an open collider face.
 */
export function snapClearWireCoord(map: FieldMapDef, xWorld: number, zWorld: number): FieldPoint {
  const sx = xWorld * map.units;
  const sz = zWorld * map.units;
  const clampX = (v: number) => Math.max(map.bounds.minX, Math.min(map.bounds.maxX, v));
  const clampZ = (v: number) => Math.max(map.bounds.minZ, Math.min(map.bounds.maxZ, v));
  const rx = clampX(Math.round(sx));
  const rz = clampZ(Math.round(sz));
  if (isFieldPointClear(map, rx, rz)) return { x: rx, z: rz };

  const xCands = Array.from(new Set([clampX(Math.floor(sx)), clampX(Math.ceil(sx))]));
  const zCands = Array.from(new Set([clampZ(Math.floor(sz)), clampZ(Math.ceil(sz))]));
  let best: FieldPoint | null = null;
  let bestDist = Infinity;
  for (const cx of xCands) {
    for (const cz of zCands) {
      if (!isFieldPointClear(map, cx, cz)) continue;
      const d = (cx - sx) ** 2 + (cz - sz) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = { x: cx, z: cz };
      }
    }
  }
  if (best) return best;
  return findSafeSpawn(map, { x: rx, z: rz });
}

const SPAWN_RING_DIRS: readonly [number, number][] = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [-1, 1], [1, -1], [-1, -1],
];

/** Bounded deterministic search for a valid wire-unit spawn point. */
export function findSafeSpawn(map: FieldMapDef, preferred?: FieldPoint): FieldPoint {
  const candidates: FieldPoint[] = [];
  if (preferred) candidates.push({ x: Math.round(preferred.x), z: Math.round(preferred.z) });
  candidates.push({ x: map.spawns.default.x, z: map.spawns.default.z });

  for (const base of candidates) {
    if (isFieldPointClear(map, base.x, base.z)) return base;
  }

  const origin = candidates[0];
  for (let ring = 1; ring <= 4; ring++) {
    const step = ring * 120;
    for (const [dx, dz] of SPAWN_RING_DIRS) {
      const p = { x: origin.x + dx * step, z: origin.z + dz * step };
      if (isFieldPointClear(map, p.x, p.z)) return p;
    }
  }
  throw new Error(`No safe spawn found in field map "${map.id}"`);
}

export function createFieldMoveState(map: FieldMapDef, x: number, z: number, nowMs: number): FieldMoveBudgetState {
  const maxRate = getFieldMaxMoveSpeed(map) * map.units * FIELD_SPEED_SLACK;
  return { x, z, budget: Math.round(maxRate * FIELD_INITIAL_BUDGET_SEC), lastAtMs: nowMs };
}

/**
 * Authoritative leaky-bucket move validator (pure: never mutates `state`).
 * Rejected packets leave position and budget untouched so spamming invalid
 * moves or stop packets can never accumulate extra speed allowance.
 */
export function validateFieldMoveStep(
  map: FieldMapDef,
  state: FieldMoveBudgetState,
  targetX: number,
  targetZ: number,
  nowMs: number,
):
  | { ok: true; distance: number; kind: 'still' | 'direct' | 'xz' | 'zx'; next: FieldMoveBudgetState }
  | { ok: false; reason: 'bounds' | 'collision' | 'speed' } {
  if (!isInBounds(map, targetX, targetZ)) {
    return { ok: false, reason: 'bounds' };
  }
  const dtSec = Math.max(0, Math.min(1.0, (nowMs - state.lastAtMs) / 1000));
  const maxRate = getFieldMaxMoveSpeed(map) * map.units * FIELD_SPEED_SLACK;
  const maxBudget = maxRate * FIELD_MAX_BUDGET_SEC;
  const candidateBudget = Math.min(maxBudget, state.budget + dtSec * maxRate);

  if (targetX === state.x && targetZ === state.z) {
    return {
      ok: true,
      distance: 0,
      kind: 'still',
      next: { x: state.x, z: state.z, budget: candidateBudget, lastAtMs: nowMs },
    };
  }

  const path = validateFieldPath(map, state.x, state.z, targetX, targetZ);
  if (!path.ok) return { ok: false, reason: 'collision' };
  const afterBudget = candidateBudget - path.distance;
  if (afterBudget < -FIELD_QUANTIZE_GRACE) {
    return { ok: false, reason: 'speed' };
  }

  return {
    ok: true,
    distance: path.distance,
    kind: path.kind,
    next: {
      x: targetX,
      z: targetZ,
      budget: afterBudget,
      lastAtMs: nowMs,
    },
  };
}
