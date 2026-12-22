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
import type { FieldFishingConfig, FieldMiningConfig } from './life.js';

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

export type FieldWallSide = 'north' | 'south' | 'west' | 'east';

export interface FieldWallsDef {
  height: number;
  thickness?: number;
  marginX?: number;
  marginZ?: number;
  cornerBevel?: number;
  sides: readonly FieldWallSide[];
  color?: number;
  sideColor?: number;
  trimColor?: number;
  beams?: boolean;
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
  walls?: FieldWallsDef;
  road?: { width: number; texture?: string };
  frontFadeColor?: number;
  /** Also fade the ground past the south (camera-side) bounds edge into `frontFadeColor`. */
  frontFadeSouth?: boolean;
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

export interface FieldLightingPalette {
  sky: number;
  fog: number;
  tint: number;
}

export interface FieldLightingDef {
  day: FieldLightingPalette;
  sunset: FieldLightingPalette;
  twilight: FieldLightingPalette;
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
export const FIELD_MAX_BUDGET_SEC = 0.65;
export const FIELD_INITIAL_BUDGET_SEC = 0.25;
export const FIELD_QUANTIZE_GRACE = 8;

const TOWN_ART = './assets/maps/town/';

const SOLARIS_PLAZA_COLLIDERS: readonly FieldCollider[] = [
  // Core landmarks (demo anchors preserved from docs/24-plaza-25d.md)
  { id: 'fountain', x: 0, z: 0, halfX: 160, halfZ: 115 },
  { id: 'gate', x: 0, z: -2000, halfX: 150, halfZ: 80 },
  { id: 'guild', x: -800, z: -900, halfX: 284, halfZ: 110 },
  // Town buildings (halfX derived from height * aspect * 100 * ~0.42)
  { id: 'forge', x: -1500, z: -300, halfX: 220, halfZ: 105 },
  { id: 'general_store', x: -1300, z: 650, halfX: 206, halfZ: 100 },
  { id: 'tailor', x: 800, z: -900, halfX: 250, halfZ: 105 },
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
];

const SOLARIS_PLAZA_PROPS: readonly FieldPropDef[] = [
  // Landmarks & buildings
  {
    id: 'obj-sun-fountain',
    tex: `${TOWN_ART}obj-sun-fountain.png`,
    x: 0, z: 0, height: 3.9, aspect: 1.0232,
    shadowRx: 2.0, shadowRz: 1.25,
    occludePlayer: true, colliderId: 'fountain',
  },
  {
    id: 'obj-afterglow-gate',
    tex: `${TOWN_ART}obj-afterglow-gate.png`,
    x: 0, z: -20, height: 6.0, aspect: 0.6714,
    shadowRx: 2.2, shadowRz: 1.0,
    action: 'dungeon', hitRect: { minU: 0.18, maxU: 0.82, minV: 0.0, maxV: 0.72 },
    occludePlayer: true, colliderId: 'gate',
    label: '⚔️ 잔광 던전 입장', portalGlow: true,
  },
  {
    id: 'bld-guild-hall',
    tex: `${TOWN_ART}bld-guild-hall.png`,
    x: -8, z: -9, height: 8.2, aspect: 0.825,
    shadowRx: 3.6, shadowRz: 1.35,
    action: 'quest', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'guild',
  },
  {
    id: 'bld-forge',
    tex: `${TOWN_ART}bld-forge.png`,
    x: -15, z: -3, height: 6.8, aspect: 0.7679,
    shadowRx: 2.8, shadowRz: 1.25,
    action: 'enhance', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'forge',
  },
  {
    id: 'bld-general-store',
    tex: `${TOWN_ART}bld-general-store.png`,
    x: -13, z: 6.5, height: 6.6, aspect: 0.7446,
    shadowRx: 2.6, shadowRz: 1.2,
    action: 'shop', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'general_store',
  },
  {
    id: 'bld-tailor',
    tex: `${TOWN_ART}bld-tailor.png`,
    x: 8, z: -9, height: 7.0, aspect: 0.8536,
    shadowRx: 3.1, shadowRz: 1.25,
    action: 'wardrobe', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'tailor',
  },
  {
    id: 'bld-inn',
    tex: `${TOWN_ART}bld-inn.png`,
    x: 15, z: -3, height: 7.8, aspect: 0.8071,
    shadowRx: 3.3, shadowRz: 1.3,
    action: 'inn', hitRect: { minU: 0.22, maxU: 0.78, minV: 0.0, maxV: 0.42 },
    occludePlayer: true, colliderId: 'inn',
  },
  {
    id: 'obj-notice-board',
    tex: `${TOWN_ART}obj-notice-board.png`,
    x: 4.2, z: -13.5, height: 3.0, aspect: 0.7964,
    shadowRx: 1.2, shadowRz: 0.55,
    action: 'quest', hitRect: { minU: 0.15, maxU: 0.85, minV: 0.08, maxV: 0.82 },
    occludePlayer: true, colliderId: 'notice_board',
  },
  {
    id: 'obj-market-stall',
    tex: `${TOWN_ART}obj-market-stall.png`,
    x: 12.5, z: 6.5, height: 3.8, aspect: 0.9107,
    shadowRx: 1.9, shadowRz: 1.0,
    action: 'market', hitRect: { minU: 0.15, maxU: 0.85, minV: 0.0, maxV: 0.62 },
    occludePlayer: true, colliderId: 'market_stall',
  },
  {
    id: 'obj-mailbox',
    tex: `${TOWN_ART}obj-mailbox.png`,
    x: -5.5, z: 5.5, height: 2.3, aspect: 0.4482,
    shadowRx: 0.65, shadowRz: 0.48,
    action: 'postbox', hitRect: { minU: 0.15, maxU: 0.85, minV: 0.0, maxV: 0.88 },
    occludePlayer: true, colliderId: 'mailbox',
    label: '✉ 우체통',
  },
  // Street lamps
  { id: 'lamp-nw', tex: `${TOWN_ART}rep-lamp.png`, x: -4.2, z: -5.5, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_nw' },
  { id: 'lamp-ne', tex: `${TOWN_ART}rep-lamp.png`, x: 4.2, z: -5.5, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_ne' },
  { id: 'lamp-sw', tex: `${TOWN_ART}rep-lamp.png`, x: -9.2, z: 2.2, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_sw' },
  { id: 'lamp-se', tex: `${TOWN_ART}rep-lamp.png`, x: 9.2, z: 2.2, height: 3.6, aspect: 0.1839, shadowRx: 0.35, shadowRz: 0.25, occludePlayer: true, colliderId: 'lamp_se' },
  // Planters flanking the fountain
  { id: 'planter-w', tex: `${TOWN_ART}rep-planter.png`, x: -3.6, z: 0.2, height: 1.0, aspect: 2.55, shadowRx: 1.15, shadowRz: 0.45, colliderId: 'planter_w' },
  { id: 'planter-e', tex: `${TOWN_ART}rep-planter.png`, x: 3.6, z: 0.2, height: 1.0, aspect: 2.55, shadowRx: 1.15, shadowRz: 0.45, flip: true, colliderId: 'planter_e' },
  // Trees (corner framing inside walkable zone + outer forest rim)
  { id: 'tree-nw', tex: `${TOWN_ART}rep-tree.png`, x: -18.5, z: -15.5, height: 5.8, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, occludePlayer: true, colliderId: 'tree_nw' },
  { id: 'tree-ne', tex: `${TOWN_ART}rep-tree.png`, x: 18.5, z: -15.5, height: 5.8, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, flip: true, occludePlayer: true, colliderId: 'tree_ne' },
  { id: 'tree-sw', tex: `${TOWN_ART}rep-tree.png`, x: -18.8, z: 13.5, height: 5.6, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, occludePlayer: true, colliderId: 'tree_sw' },
  { id: 'tree-se', tex: `${TOWN_ART}rep-tree.png`, x: 18.8, z: 13.5, height: 5.6, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, flip: true, occludePlayer: true, colliderId: 'tree_se' },
  { id: 'tree-back-l', tex: `${TOWN_ART}rep-tree.png`, x: -13.5, z: -22.8, height: 6.2, aspect: 0.7268, shadowRx: 1.8, shadowRz: 0.95 },
  { id: 'tree-back-r', tex: `${TOWN_ART}rep-tree.png`, x: 13.5, z: -22.8, height: 6.2, aspect: 0.7268, shadowRx: 1.8, shadowRz: 0.95, flip: true },
  { id: 'tree-back-c1', tex: `${TOWN_ART}rep-tree.png`, x: -6.2, z: -23.4, height: 5.9, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9 },
  { id: 'tree-back-c2', tex: `${TOWN_ART}rep-tree.png`, x: 6.2, z: -23.4, height: 5.9, aspect: 0.7268, shadowRx: 1.7, shadowRz: 0.9, flip: true },
  // Perimeter bushes & fences (outside ±21.99 bounds, visual framing only)
  { id: 'bush-back-1', tex: `${TOWN_ART}rep-bush.png`, x: -10.0, z: -22.5, height: 1.4, aspect: 3.73 },
  { id: 'bush-back-2', tex: `${TOWN_ART}rep-bush.png`, x: 10.0, z: -22.5, height: 1.4, aspect: 3.73, flip: true },
  { id: 'bush-front-l', tex: `${TOWN_ART}rep-bush.png`, x: -12.5, z: 22.8, height: 1.5, aspect: 3.73 },
  { id: 'bush-front-r', tex: `${TOWN_ART}rep-bush.png`, x: 12.5, z: 22.8, height: 1.5, aspect: 3.73, flip: true },
  { id: 'fence-bl', tex: `${TOWN_ART}rep-fence.png`, x: -17.5, z: -22.4, height: 1.3, aspect: 3.395 },
  { id: 'fence-br', tex: `${TOWN_ART}rep-fence.png`, x: 17.5, z: -22.4, height: 1.3, aspect: 3.395, flip: true },
  { id: 'fence-fl', tex: `${TOWN_ART}rep-fence.png`, x: -17.5, z: 22.6, height: 1.3, aspect: 3.395 },
  { id: 'fence-fr', tex: `${TOWN_ART}rep-fence.png`, x: 17.5, z: 22.6, height: 1.3, aspect: 3.395, flip: true },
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

const SOLARIS_MINE_COLLIDERS: readonly FieldCollider[] = [
  { id: 'mine_exit', x: 0, z: -700, halfX: 140, halfZ: 40 },
  { id: 'pillar_nw', x: -820, z: -580, halfX: 55, halfZ: 45 },
  { id: 'pillar_ne', x: 820, z: -580, halfX: 55, halfZ: 45 },
  { id: 'pillar_sw', x: -820, z: 580, halfX: 55, halfZ: 45 },
  { id: 'pillar_se', x: 820, z: 580, halfX: 55, halfZ: 45 },
  // 2F cliff walls & ramp side guards (force 1F <-> 2F travel through the south ramp)
  { id: 'cliff_2f_west', x: 185, z: -300, halfX: 25, halfZ: 450 },
  { id: 'cliff_2f_south', x: 710, z: 165, halfX: 240, halfZ: 25 },
  { id: 'ramp_guard_west', x: 205, z: 330, halfX: 15, halfZ: 170 },
  { id: 'ramp_guard_east', x: 475, z: 330, halfX: 15, halfZ: 170 },
];

const minePillar = (corner: 'nw' | 'ne' | 'sw' | 'se', x: number, z: number): FieldPropDef => ({
  id: `mine-pillar-${corner}`,
  tex: 'procedural:mine_pillar',
  x, z, height: 4.8, aspect: 0.48,
  shadowRx: 0.7, shadowRz: 0.45,
  occludePlayer: true, colliderId: `pillar_${corner}`,
});

const SOLARIS_MINE_PROPS: readonly FieldPropDef[] = [
  {
    id: 'mine-exit-arch',
    tex: 'procedural:mine_exit_arch',
    x: 0, z: -6.9, height: 4.6, aspect: 0.85,
    shadowRx: 2.0, shadowRz: 0.9,
    action: 'leave_mine', hitRect: { minU: 0.18, maxU: 0.82, minV: 0.0, maxV: 0.72 },
    occludePlayer: true, colliderId: 'mine_exit',
    label: '☀ 광장으로 돌아가기', portalGlow: true,
  },
  minePillar('nw', -8.2, -5.8),
  minePillar('ne', 8.2, -5.8),
  minePillar('sw', -8.2, 5.8),
  minePillar('se', 8.2, 5.8),
  // Corner-rounding cave rocks (visual framing along 45-degree beveled corners)
  { id: 'mine-rock-nw-1', tex: 'procedural:mine_rock_tall', x: -8.9, z: -6.5, height: 2.7, aspect: 1.0, shadowRx: 1.2, shadowRz: 0.65 },
  { id: 'mine-rock-nw-2', tex: 'procedural:mine_rock_cluster', x: -7.8, z: -7.1, height: 1.45, aspect: 1.5, shadowRx: 1.05, shadowRz: 0.5 },
  { id: 'mine-rock-nw-3', tex: 'procedural:mine_rock_cluster', x: -9.3, z: -5.3, height: 1.4, aspect: 1.5, flip: true, shadowRx: 0.95, shadowRz: 0.45 },
  { id: 'mine-rock-ne-1', tex: 'procedural:mine_rock_tall', x: 8.9, z: -6.5, height: 2.6, aspect: 1.0, flip: true, shadowRx: 1.2, shadowRz: 0.65 },
  { id: 'mine-rock-ne-2', tex: 'procedural:mine_rock_cluster', x: 7.8, z: -7.1, height: 1.4, aspect: 1.5, flip: true, shadowRx: 1.05, shadowRz: 0.5 },
  { id: 'mine-rock-ne-3', tex: 'procedural:mine_rock_cluster', x: 9.3, z: -5.3, height: 1.35, aspect: 1.5, shadowRx: 0.95, shadowRz: 0.45 },
  { id: 'mine-rock-sw-1', tex: 'procedural:mine_rock_tall', x: -8.9, z: 6.4, height: 2.45, aspect: 1.0, occludePlayer: true, shadowRx: 1.15, shadowRz: 0.6 },
  { id: 'mine-rock-sw-2', tex: 'procedural:mine_rock_cluster', x: -7.75, z: 6.95, height: 1.3, aspect: 1.5, occludePlayer: true, shadowRx: 0.95, shadowRz: 0.45 },
  { id: 'mine-rock-se-1', tex: 'procedural:mine_rock_tall', x: 8.9, z: 6.4, height: 2.45, aspect: 1.0, flip: true, occludePlayer: true, shadowRx: 1.15, shadowRz: 0.6 },
  { id: 'mine-rock-se-2', tex: 'procedural:mine_rock_cluster', x: 7.75, z: 6.95, height: 1.3, aspect: 1.5, flip: true, occludePlayer: true, shadowRx: 0.95, shadowRz: 0.45 },
];

const SOLARIS_LUMBER_COLLIDERS: readonly FieldCollider[] = [
  { id: 'lumber_exit', x: 0, z: -1450, halfX: 140, halfZ: 40 },
  { id: 'stump_nw', x: -820, z: -1330, halfX: 55, halfZ: 45 },
  { id: 'stump_ne', x: 820, z: -1330, halfX: 55, halfZ: 45 },
  { id: 'stump_sw', x: -820, z: 1330, halfX: 55, halfZ: 45 },
  { id: 'stump_se', x: 820, z: 1330, halfX: 55, halfZ: 45 },
];

const lumberStump = (corner: 'nw' | 'ne' | 'sw' | 'se', x: number, z: number): FieldPropDef => ({
  id: `lumber-stump-${corner}`,
  tex: 'procedural:lumber_stump',
  x, z, height: 3.4, aspect: 0.65,
  shadowRx: 0.7, shadowRz: 0.45,
  occludePlayer: true, colliderId: `stump_${corner}`,
});

const borderTree = (id: string, x: number, z: number, height: number, flip = false, occludePlayer = false): FieldPropDef => ({
  id,
  tex: 'procedural:lumber_border_tree',
  x, z, height, aspect: 96 / 144,
  shadowRx: 1.35, shadowRz: 0.7,
  flip, occludePlayer,
});

const lumberSideTrees = (side: 'w' | 'e'): FieldPropDef[] => {
  const s = side === 'w' ? -1 : 1;
  // Loose 3-layer woodland framing across the fake outer ground (-10.5 .. -17.5)
  const layer1 = Array.from({ length: 7 }, (_, i) =>
    borderTree(`lbt-${side}1-${i + 1}`, s * (10.5 + (i % 2) * 0.7), -13.2 + i * 4.4, 5.4 + (i % 3) * 0.35, (i % 2 === 1) !== (side === 'e'), i >= 6),
  );
  const layer2 = Array.from({ length: 7 }, (_, i) =>
    borderTree(`lbt-${side}2-${i + 1}`, s * (13.6 + (i % 2) * 0.9), -11.4 + i * 4.3, 6.0 + (i % 3) * 0.25, (i % 2 === 0) !== (side === 'e')),
  );
  const layer3 = Array.from({ length: 6 }, (_, i) =>
    borderTree(`lbt-${side}3-${i + 1}`, s * (17.2 + (i % 2) * 1.1), -12.8 + i * 5.1, 6.5 + (i % 2) * 0.3, (i % 2 === 1) !== (side === 'e')),
  );
  return [...layer1, ...layer2, ...layer3];
};

const SOLARIS_LUMBER_PROPS: readonly FieldPropDef[] = [
  {
    id: 'lumber-exit-gate',
    tex: 'procedural:lumber_exit_gate',
    x: 0, z: -14.4, height: 4.6, aspect: 0.85,
    shadowRx: 2.0, shadowRz: 0.9,
    action: 'leave_mine', hitRect: { minU: 0.18, maxU: 0.82, minV: 0.0, maxV: 0.72 },
    occludePlayer: true, colliderId: 'lumber_exit',
    label: '☀ 광장으로 돌아가기', portalGlow: true,
  },
  lumberStump('nw', -8.2, -13.3),
  lumberStump('ne', 8.2, -13.3),
  lumberStump('sw', -8.2, 13.3),
  lumberStump('se', 8.2, 13.3),
  // Loose natural woodland border behind north edge (leaving center exit gate clear)
  borderTree('lbt-n-1', -10.8, -16.1, 5.9, false),
  borderTree('lbt-n-2', -7.2, -16.4, 6.2, true),
  borderTree('lbt-n-3', -3.6, -15.9, 5.6, false),
  borderTree('lbt-n-4', 3.6, -15.9, 5.8, true),
  borderTree('lbt-n-5', 7.2, -16.4, 6.2, false),
  borderTree('lbt-n-6', 10.8, -16.1, 5.9, true),
  borderTree('lbt-nb-1', -14.2, -17.6, 6.4, true),
  borderTree('lbt-nb-2', -9.2, -18.2, 6.6, false),
  borderTree('lbt-nb-3', -5.4, -17.8, 6.3, true),
  borderTree('lbt-nb-4', 5.4, -17.8, 6.3, false),
  borderTree('lbt-nb-5', 9.2, -18.2, 6.6, true),
  borderTree('lbt-nb-6', 14.2, -17.6, 6.4, false),
  ...lumberSideTrees('w'),
  ...lumberSideTrees('e'),
];

const SOLARIS_FARM_COLLIDERS: readonly FieldCollider[] = [
  { id: 'farm_exit', x: 0, z: -980, halfX: 140, halfZ: 40 },
];

const SOLARIS_FARM_PROPS: readonly FieldPropDef[] = [
  {
    id: 'farm-exit-gate',
    tex: 'procedural:farm_exit_gate',
    x: 0, z: -9.8, height: 4.6, aspect: 0.85,
    shadowRx: 2.0, shadowRz: 0.9,
    action: 'leave_mine', hitRect: { minU: 0.18, maxU: 0.82, minV: 0.0, maxV: 0.72 },
    occludePlayer: true, colliderId: 'farm_exit',
    label: '☀ 광장으로 돌아가기', portalGlow: true,
  },
];

/*
 * solaris_fishing "잔광 낚시터" terraced valley (32m x 34m, world units, +Z = toward camera / south):
 * - 1F clearing (y = 0) with the exit gate at z = -15.8 and spawn at (0, -13.6), well clear of the hill/lake.
 * - Octagonal 2F hill (y = 2, bevel 1.3) in the NW: x -12.4..0.6, z -9.4..-2.0, leaving a 3.6 m 1F west path.
 *   Reached by a 2x-wider east ramp (x 0.6..4.4, z -8.1..-3.3, 4.8 m wide).
 *   An L-shaped upstream river (y = 1.65) springs from the west cliff and turns south to a waterfall at z = -2.0.
 * - Wide main octagonal lake (y = -0.42) centered (0, 2.8), radii 8.5 x 4.8 (17 m wide), directly below the waterfall.
 * - 1.2x-wider downstream channel (x 4.5..8.0, 3.5 m wide) leaves the lake's SE corner and runs off the south fade edge,
 *   crossed by a longer wooden bridge at x 3.8..8.7, z 10.6..13.0.
 */
const FISHING_HILL = { minX: -12.4, maxX: 0.6, minZ: -9.4, maxZ: -2.0, y: 2.0, bevel: 1.3 } as const;
const FISHING_LAKE = { centerX: 0, centerZ: 2.8, radiusX: 8.5, radiusZ: 4.8 } as const;
const FISHING_DOWNSTREAM = { minX: 4.5, maxX: 8.0 } as const;
const FISHING_BRIDGE = { minX: 3.8, maxX: 8.7, minZ: 10.6, maxZ: 13.0 } as const;
/** Lake + downstream basin outline. Mirrors getWaterShapeOutline (bevel 0.34) for the lake; downstream leaves SE. */
const FISHING_BASIN_OUTLINE: readonly FieldPoint[] = (() => {
  const { centerX: cx, centerZ: cz, radiusX: rx, radiusZ: rz } = FISHING_LAKE;
  const kx = rx * (1 - 0.34);
  const kz = rz * (1 - 0.34);
  const endZ = 26; // well past the south bounds edge, hidden under the front fade, inside the 74 m floor
  return [
    { x: cx + kx, z: cz - rz },
    { x: cx + rx, z: cz - kz },
    { x: cx + rx, z: cz + kz },
    { x: FISHING_DOWNSTREAM.maxX, z: cz + kz + 0.45 },
    { x: FISHING_DOWNSTREAM.maxX, z: endZ },
    { x: FISHING_DOWNSTREAM.minX, z: endZ },
    { x: FISHING_DOWNSTREAM.minX, z: cz + rz },
    { x: cx - kx, z: cz + rz },
    { x: cx - rx, z: cz + kz },
    { x: cx - rx, z: cz - kz },
    { x: cx - kx, z: cz - rz },
  ];
})();

/**
 * Centered, nested AABBs that together cover an octagon lake (bevel = LAKE_OCTAGON_BEVEL) with no gaps along the
 * four diagonal bevels: the bevel's X span is cut into `steps` slices, and slice i gets a box reaching the slice's
 * outer X with the bevel's tallest Z inside that slice. Wire values are rounded outward so the union never shrinks.
 * Boxes overshoot the bevel by at most slope * sliceWidth (~0.2 m for the fishing lake at 8 steps).
 */
function octagonLakeColliders(
  idPrefix: string,
  lake: { centerX: number; centerZ: number; radiusX: number; radiusZ: number },
  units: number,
  steps: number,
): FieldCollider[] {
  const bevel = 0.34; // must match LAKE_OCTAGON_BEVEL in life.ts (asserted by scripts/field25d-test.mjs)
  const { centerX, centerZ, radiusX: rx, radiusZ: rz } = lake;
  const kx = rx * (1 - bevel);
  const kz = rz * (1 - bevel);
  const bevelZ = (x: number) => rz - ((x - kx) * (rz - kz)) / (rx - kx);
  const out: FieldCollider[] = [];
  for (let i = 0; i < steps; i++) {
    const xIn = kx + ((rx - kx) * i) / steps;
    const xOut = kx + ((rx - kx) * (i + 1)) / steps;
    out.push({
      id: `${idPrefix}_${i + 1}`,
      x: Math.round(centerX * units),
      z: Math.round(centerZ * units),
      halfX: Math.ceil(xOut * units),
      halfZ: Math.ceil(bevelZ(xIn) * units),
    });
  }
  return out;
}

function hillCornerColliders(prefix: string, x0: number, z0: number, x1: number, z1: number, units: number): FieldCollider[] {
  return [0.25, 0.75].map((t, idx) => ({
    id: `${prefix}_${idx + 1}`,
    x: Math.round((x0 + (x1 - x0) * t) * units),
    z: Math.round((z0 + (z1 - z0) * t) * units),
    halfX: 34,
    halfZ: 34,
  }));
}

const SOLARIS_FISHING_COLLIDERS: readonly FieldCollider[] = [
  { id: 'fishing_exit', x: 0, z: -1580, halfX: 140, halfZ: 40 },
  // Main lake: stepped boxes seal the NW/NE/SW bevels.
  ...octagonLakeColliders('fishing_lake', FISHING_LAKE, 100, 10),
  // Downstream channel, split around the bridge span (z 1060..1300), plus bridge railings
  { id: 'fishing_down_n', x: 625, z: 850, halfX: 175, halfZ: 210 },
  { id: 'fishing_down_s', x: 625, z: 1500, halfX: 175, halfZ: 200 },
  { id: 'fishing_bridge_rail_n', x: 625, z: 1060, halfX: 245, halfZ: 10 },
  { id: 'fishing_bridge_rail_s', x: 625, z: 1300, halfX: 245, halfZ: 10 },
  // Octagonal 2F hill cliff edges (bevel 1.3 m) and wide east ramp opening (z -810..-330)
  { id: 'fishing_2f_cliff_n', x: -590, z: -940, halfX: 520, halfZ: 25 },
  { id: 'fishing_2f_cliff_s', x: -590, z: -200, halfX: 520, halfZ: 25 },
  { id: 'fishing_2f_cliff_w', x: -1240, z: -570, halfX: 25, halfZ: 240 },
  ...hillCornerColliders('fishing_2f_nw', -12.4, -8.1, -11.1, -9.4, 100),
  ...hillCornerColliders('fishing_2f_ne', -0.7, -9.4, 0.6, -8.1, 100),
  ...hillCornerColliders('fishing_2f_sw', -12.4, -3.3, -11.1, -2.0, 100),
  ...hillCornerColliders('fishing_2f_se', -0.7, -2.0, 0.6, -3.3, 100),
  { id: 'fishing_ramp_guard_n', x: 250, z: -810, halfX: 190, halfZ: 15 },
  { id: 'fishing_ramp_guard_s', x: 250, z: -330, halfX: 190, halfZ: 15 },
  // 2F upstream river (L-shape: west run from the cliff spring + south run to the waterfall)
  { id: 'fishing_up_river', x: -720, z: -630, halfX: 520, halfZ: 90 },
  { id: 'fishing_up_falls', x: -300, z: -370, halfX: 100, halfZ: 170 },
  // Props
  { id: 'fishing_lantern_nw', x: -340, z: -1440, halfX: 36, halfZ: 32 },
  { id: 'fishing_lantern_ne', x: 340, z: -1440, halfX: 36, halfZ: 32 },
  { id: 'fishing_crate_sw', x: -1120, z: 1220, halfX: 48, halfZ: 36 },
  { id: 'fishing_crate_se', x: 1180, z: 1060, halfX: 48, halfZ: 36 },
];

const fishingSideTrees = (side: 'w' | 'e'): FieldPropDef[] => {
  const s = side === 'w' ? -1 : 1;
  const layer1 = Array.from({ length: 7 }, (_, i) =>
    borderTree(`fbt-${side}1-${i + 1}`, s * (17.0 + (i % 2) * 0.7), -15.0 + i * 4.8, 5.4 + (i % 3) * 0.35, (i % 2 === 1) !== (side === 'e'), i >= 5),
  );
  const layer2 = Array.from({ length: 7 }, (_, i) =>
    borderTree(`fbt-${side}2-${i + 1}`, s * (20.2 + (i % 2) * 0.9), -13.6 + i * 4.7, 6.0 + (i % 3) * 0.25, (i % 2 === 0) !== (side === 'e')),
  );
  return [...layer1, ...layer2];
};

const SOLARIS_FISHING_PROPS: readonly FieldPropDef[] = [
  {
    id: 'fishing-exit-gate',
    tex: 'procedural:lumber_exit_gate',
    x: 0, z: -15.8, height: 4.6, aspect: 0.85,
    shadowRx: 2.0, shadowRz: 0.9,
    action: 'leave_mine', hitRect: { minU: 0.18, maxU: 0.82, minV: 0.0, maxV: 0.72 },
    occludePlayer: true, colliderId: 'fishing_exit',
    label: '☀ 광장으로 돌아가기', portalGlow: true,
  },
  { id: 'fishing-lantern-nw', tex: 'procedural:mine_lantern', x: -3.4, z: -14.4, height: 3.1, aspect: 0.56, shadowRx: 0.7, shadowRz: 0.4, occludePlayer: true, colliderId: 'fishing_lantern_nw' },
  { id: 'fishing-lantern-ne', tex: 'procedural:mine_lantern', x: 3.4, z: -14.4, height: 3.1, aspect: 0.56, shadowRx: 0.7, shadowRz: 0.4, occludePlayer: true, colliderId: 'fishing_lantern_ne' },
  { id: 'fishing-crate-sw', tex: 'procedural:mine_crate', x: -11.2, z: 12.2, height: 1.45, aspect: 1.25, shadowRx: 0.8, shadowRz: 0.45, occludePlayer: true, colliderId: 'fishing_crate_sw' },
  { id: 'fishing-crate-se', tex: 'procedural:mine_crate', x: 11.8, z: 10.6, height: 1.45, aspect: 1.25, flip: true, shadowRx: 0.8, shadowRz: 0.45, occludePlayer: true, colliderId: 'fishing_crate_se' },
  // Rocks: river spring on the 2F west cliff, waterfall foot, and corner framing
  { id: 'fishing-rock-spring', tex: 'procedural:mine_rock_tall', x: -12.0, z: -6.3, height: 1.6, aspect: 1.0, shadowRx: 0.8, shadowRz: 0.4 },
  { id: 'fishing-rock-hill', tex: 'procedural:mine_rock_cluster', x: -10.8, z: -8.6, height: 1.3, aspect: 1.5, shadowRx: 0.9, shadowRz: 0.4 },
  { id: 'fishing-rock-falls', tex: 'procedural:mine_rock_tall', x: -7.6, z: -1.4, height: 2.1, aspect: 1.0, occludePlayer: true, shadowRx: 1.0, shadowRz: 0.5 },
  { id: 'fishing-rock-ne', tex: 'procedural:mine_rock_cluster', x: 13.8, z: -14.5, height: 1.4, aspect: 1.5, flip: true, shadowRx: 0.95, shadowRz: 0.45 },
  { id: 'fishing-rock-sw', tex: 'procedural:mine_rock_tall', x: -14.2, z: 14.5, height: 2.3, aspect: 1.0, occludePlayer: true, shadowRx: 1.1, shadowRz: 0.55 },
  { id: 'fishing-rock-se', tex: 'procedural:mine_rock_tall', x: 14.4, z: 14.8, height: 2.3, aspect: 1.0, flip: true, occludePlayer: true, shadowRx: 1.1, shadowRz: 0.55 },
  // Trees standing on the 2F hill (cut-off SW pocket and the north bank)
  borderTree('fht-1', -11.2, -3.6, 5.4, false, true),
  borderTree('fht-2', -8.8, -3.7, 5.2, true, true),
  borderTree('fht-3', -9.8, -8.8, 5.6, false, true),
  borderTree('fbt-n-1', -14.4, -18.0, 5.9, false),
  borderTree('fbt-n-2', -9.6, -18.4, 6.2, true),
  borderTree('fbt-n-3', -4.8, -17.9, 5.7, false),
  borderTree('fbt-n-4', 4.8, -17.9, 5.8, true),
  borderTree('fbt-n-5', 9.6, -18.4, 6.2, false),
  borderTree('fbt-n-6', 14.4, -18.0, 5.9, true),
  borderTree('fbt-nb-1', -17.6, -19.6, 6.4, true),
  borderTree('fbt-nb-2', -12.0, -20.0, 6.6, false),
  borderTree('fbt-nb-3', -6.6, -19.6, 6.3, true),
  borderTree('fbt-nb-4', 6.6, -19.6, 6.3, false),
  borderTree('fbt-nb-5', 12.0, -20.0, 6.6, true),
  borderTree('fbt-nb-6', 17.6, -19.6, 6.4, false),
  ...fishingSideTrees('w'),
  ...fishingSideTrees('e'),
];

export const FIELD_MAPS = {
  solaris_plaza: {
    id: 'solaris_plaza',
    name: '빌린 낮의 광장',
    version: 1,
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
      texture: `${TOWN_ART}floor-plaza.png`,
      repeatX: 5,
      repeatZ: 12,
      mirrored: true,
    },
    backdrop: {
      texture: `${TOWN_ART}bg-town.png`,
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
      closePitchDeg: 4,
      pitchPivotDist: 12.0,
      pitchBandHalfWidth: 2.0,
      lookYFar: 1.15,
      lookYClose: 1.35,
      followRate: 9,
    },
    lighting: {
      day: { sky: 0x74b3ee, fog: 0xd8ebff, tint: 0xffffff },
      sunset: { sky: 0xc96b5c, fog: 0xffb982, tint: 0xffdcb8 },
      twilight: { sky: 0x1b2244, fog: 0x28305a, tint: 0x9ea8cc },
      fogNear: 34,
      fogFar: 92,
      hasSunsetHand: true,
      sunPos: { x: 1.5, y: 22, z: -46 },
    },
    colliders: SOLARIS_PLAZA_COLLIDERS,
    props: SOLARIS_PLAZA_PROPS,
    npcs: SOLARIS_PLAZA_NPCS,
  },
  solaris_mine: {
    id: 'solaris_mine',
    name: '잔광 채굴 광산',
    version: 1,
    units: 100,
    bounds: { minX: -950, maxX: 950, minZ: -750, maxZ: 750 },
    walkSpeed: 4.5,
    actorRadius: { halfX: 29, halfZ: 25 },
    spawns: {
      default: { x: 0, z: -460 },
      fromInn: { x: 0, z: -460 },
      spreadX: 80,
      spreadZ: 40,
    },
    floor: { width: 20.7, depth: 15.7, texture: 'procedural:mine_floor', repeatX: 4, repeatZ: 3, mirrored: true },
    backdrop: { texture: 'procedural:mine_wall', z: -16.5, width: 76, height: 22 },
    camera: {
      fov: 37,
      minDist: 7.0,
      maxDist: 16.5,
      defaultDist: 12.5,
      pitchDeg: 26,
      closePitchDeg: 4,
      pitchPivotDist: 10.8,
      pitchBandHalfWidth: 1.8,
      lookYFar: 1.15,
      lookYClose: 1.35,
      followRate: 9,
    },
    lighting: {
      day: { sky: 0x11131c, fog: 0x161926, tint: 0xf4ead8 },
      sunset: { sky: 0x11131c, fog: 0x181724, tint: 0xf0d6be },
      twilight: { sky: 0x11131c, fog: 0x141622, tint: 0xd8dff0 },
      fogNear: 18,
      fogFar: 52,
      hasSunsetHand: false,
    },
    colliders: SOLARIS_MINE_COLLIDERS,
    props: SOLARIS_MINE_PROPS,
    npcs: [],
    mining: {
      maxNodes: 6,
      minNodeDistanceWorld: 3.0,
      paddingWorld: 1.35,
      spawnExclusionRadiusWorld: 2.2,
      playerAvoidRadiusWorld: 1.7,
      interactRangeWorld: 2.35,
      firstSwingDelaySec: 0.25,
      respawnSec: 4.5,
      respawnRetrySec: 1.0,
    },
    terrain: {
      platforms: [
        { id: 'mine_2f_east', minX: 2.0, maxX: 9.5, minZ: -7.5, maxZ: 1.5, y: 2.0 },
      ],
      ramps: [
        { id: 'mine_ramp_south', minX: 2.2, maxX: 4.6, minZ: 1.5, maxZ: 5.1, fromY: 2.0, toY: 0.0, axis: 'z' },
      ],
      walls: {
        height: 5.8,
        marginX: 0.85,
        marginZ: 0.35,
        cornerBevel: 2.2,
        sides: ['north', 'west', 'east'],
        color: 0x31374d,
        sideColor: 0x3a4159,
        trimColor: 0x11131c,
        beams: true,
      },
    },
  },
  solaris_lumber: {
    id: 'solaris_lumber',
    name: '잔광 벌목장',
    version: 1,
    units: 100,
    bounds: { minX: -950, maxX: 950, minZ: -1500, maxZ: 1500 },
    walkSpeed: 4.5,
    actorRadius: { halfX: 29, halfZ: 25 },
    spawns: {
      default: { x: 0, z: -1210 },
      fromInn: { x: 0, z: -1210 },
      spreadX: 80,
      spreadZ: 40,
    },
    floor: { width: 48, depth: 48, texture: 'procedural:lumber_floor', repeatX: 11, repeatZ: 11, mirrored: true },
    backdrop: { texture: 'procedural:lumber_wall', z: -18.0, width: 64, height: 26 },
    camera: {
      fov: 37,
      minDist: 7.0,
      maxDist: 16.5,
      defaultDist: 12.5,
      pitchDeg: 27,
      closePitchDeg: 4,
      pitchPivotDist: 10.8,
      pitchBandHalfWidth: 1.8,
      lookYFar: 1.15,
      lookYClose: 1.35,
      followRate: 9,
    },
    lighting: {
      day: { sky: 0x080c0a, fog: 0x0c1310, tint: 0xffffff },
      sunset: { sky: 0x080c0a, fog: 0x101310, tint: 0xffe4c4 },
      twilight: { sky: 0x080c0a, fog: 0x0a0f12, tint: 0xb6c6dc },
      fogNear: 18,
      fogFar: 46,
      hasSunsetHand: false,
    },
    colliders: SOLARIS_LUMBER_COLLIDERS,
    props: SOLARIS_LUMBER_PROPS,
    npcs: [],
    mining: {
      activity: 'logging',
      maxNodes: 6,
      minNodeDistanceWorld: 3.0,
      paddingWorld: 1.35,
      spawnExclusionRadiusWorld: 2.2,
      playerAvoidRadiusWorld: 1.7,
      interactRangeWorld: 2.35,
      firstSwingDelaySec: 0.25,
      respawnSec: 4.5,
      respawnRetrySec: 1.0,
      roadHalfWidthWorld: 2.2,
    },
    terrain: {
      platforms: [],
      ramps: [],
      road: { width: 3.2, texture: 'procedural:lumber_road' },
      frontFadeColor: 0x080c0a,
    },
  },
  solaris_farm: {
    id: 'solaris_farm',
    name: '잔광 소셜 농장',
    version: 1,
    units: 100,
    bounds: { minX: -1400, maxX: 1400, minZ: -1100, maxZ: 1100 },
    walkSpeed: 4.5,
    actorRadius: { halfX: 29, halfZ: 25 },
    spawns: {
      default: { x: 0, z: -720 },
      fromInn: { x: 0, z: -720 },
      spreadX: 120,
      spreadZ: 40,
    },
    floor: { width: 90, depth: 66, texture: 'procedural:farm_floor', repeatX: 14, repeatZ: 10, mirrored: true },
    backdrop: { texture: 'procedural:farm_wall', z: -20, width: 100, height: 26 },
    camera: {
      fov: 37,
      minDist: 7.5,
      maxDist: 24,
      defaultDist: 15,
      pitchDeg: 36,
      closePitchDeg: 4,
      pitchPivotDist: 12.0,
      pitchBandHalfWidth: 2.0,
      lookYFar: 1.15,
      lookYClose: 1.35,
      followRate: 9,
    },
    lighting: {
      day: { sky: 0x86c4f0, fog: 0xe2f1d8, tint: 0xffffff },
      sunset: { sky: 0xd9855c, fog: 0xf6c898, tint: 0xffe6c8 },
      twilight: { sky: 0x20304a, fog: 0x2d3d58, tint: 0xb8c8de },
      fogNear: 30,
      fogFar: 80,
      hasSunsetHand: false,
    },
    colliders: SOLARIS_FARM_COLLIDERS,
    props: SOLARIS_FARM_PROPS,
    npcs: [],
  },
  solaris_fishing: {
    id: 'solaris_fishing',
    name: '잔광 낚시터',
    version: 2,
    units: 100,
    bounds: { minX: -1600, maxX: 1600, minZ: -1700, maxZ: 1700 },
    walkSpeed: 4.5,
    actorRadius: { halfX: 29, halfZ: 25 },
    spawns: {
      default: { x: 0, z: -1360 },
      fromInn: { x: 0, z: -1360 },
      spreadX: 80,
      spreadZ: 40,
    },
    floor: { width: 74, depth: 74, texture: 'procedural:lumber_floor', repeatX: 16, repeatZ: 16, mirrored: true },
    backdrop: { texture: 'procedural:lumber_wall', z: -25.5, width: 96, height: 34 },
    camera: {
      fov: 37,
      minDist: 7.0,
      maxDist: 17.5,
      defaultDist: 13.0,
      pitchDeg: 28,
      closePitchDeg: 4,
      pitchPivotDist: 11.0,
      pitchBandHalfWidth: 1.8,
      lookYFar: 1.15,
      lookYClose: 1.35,
      followRate: 9,
    },
    lighting: {
      day: { sky: 0x080c0a, fog: 0x0c1310, tint: 0xffffff },
      sunset: { sky: 0x080c0a, fog: 0x101310, tint: 0xffe4c4 },
      twilight: { sky: 0x080c0a, fog: 0x0a0f12, tint: 0xb6c6dc },
      fogNear: 18,
      fogFar: 48,
      hasSunsetHand: false,
    },
    colliders: SOLARIS_FISHING_COLLIDERS,
    props: SOLARIS_FISHING_PROPS,
    npcs: [],
    fishing: {
      waterZones: [
        {
          id: 'main_lake', name: '잔광 호수',
          shape: { kind: 'octagon', ...FISHING_LAKE },
          waterY: -0.42, shoreY: 0, bottomY: -0.78,
        },
        {
          id: 'downstream_upper', name: '하류 물길',
          shape: { kind: 'rect', ...FISHING_DOWNSTREAM, minZ: 6.2, maxZ: FISHING_BRIDGE.minZ },
          waterY: -0.42, shoreY: 0, bottomY: -0.78,
        },
        {
          id: 'downstream_lower', name: '하류 물길',
          shape: { kind: 'rect', ...FISHING_DOWNSTREAM, minZ: FISHING_BRIDGE.maxZ, maxZ: 18.0 },
          waterY: -0.42, shoreY: 0, bottomY: -0.78,
        },
        {
          id: 'upstream_river', name: '상류 냇물',
          shape: { kind: 'rect', minX: FISHING_HILL.minX, maxX: -2.0, minZ: -7.2, maxZ: -5.4 },
          waterY: 1.65, shoreY: 2.0, bottomY: 1.3, platformId: 'fishing_2f_hill',
        },
        {
          id: 'upstream_falls_run', name: '상류 냇물',
          shape: { kind: 'rect', minX: -4.0, maxX: -2.0, minZ: -5.4, maxZ: FISHING_HILL.maxZ },
          waterY: 1.65, shoreY: 2.0, bottomY: 1.3, platformId: 'fishing_2f_hill',
        },
      ],
      basins: [
        { id: 'lake_basin', outline: FISHING_BASIN_OUTLINE, waterY: -0.42, bottomY: -0.78 },
      ],
      waterfalls: [
        { id: 'upstream_falls', minX: -4.0, maxX: -2.0, z: FISHING_HILL.maxZ, topY: 1.65, bottomY: -0.42 },
      ],
      castRangeWorld: 2.8,
      minWaitSec: 2.0,
      maxWaitSec: 5.0,
      biteWindowSec: 1.6,
      enhanceStoneChance: 0.05,
    },
    terrain: {
      platforms: [
        { id: 'fishing_2f_hill', ...FISHING_HILL },
      ],
      ramps: [
        { id: 'fishing_ramp_east', minX: 0.6, maxX: 4.4, minZ: -8.1, maxZ: -3.3, fromY: 2.0, toY: 0.0, axis: 'x' },
      ],
      bridges: [
        { id: 'downstream_bridge', ...FISHING_BRIDGE, deckY: 0.03, axis: 'x' },
      ],
      frontFadeColor: 0x080c0a,
      frontFadeSouth: true,
    },
  },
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
  if (!Array.isArray(f.waterZones) || f.waterZones.length === 0) fail('waterZones (empty)');
  const zoneIds = new Set<string>();
  for (const zone of f.waterZones) {
    const at = `waterZones["${zone?.id}"]`;
    if (typeof zone?.id !== 'string' || !zone.id || zoneIds.has(zone.id)) fail(`${at}.id`);
    zoneIds.add(zone.id);
    if (typeof zone.name !== 'string' || !zone.name) fail(`${at}.name`);
    if (!fin(zone.waterY, zone.shoreY)) fail(`${at}.waterY/shoreY`);
    if (zone.bottomY !== undefined && !(fin(zone.bottomY) && zone.bottomY < zone.waterY)) fail(`${at}.bottomY`);
    const s = zone.shape;
    if (s?.kind === 'octagon') {
      if (!fin(s.centerX, s.centerZ, s.radiusX, s.radiusZ) || !(s.radiusX > 0) || !(s.radiusZ > 0)) fail(`${at}.shape`);
      if (s.bevel !== undefined && !(fin(s.bevel) && s.bevel >= 0 && s.bevel < 0.9)) fail(`${at}.shape.bevel`);
    } else if (s?.kind === 'rect') {
      if (!fin(s.minX, s.maxX, s.minZ, s.maxZ) || !(s.minX < s.maxX) || !(s.minZ < s.maxZ)) fail(`${at}.shape`);
    } else {
      fail(`${at}.shape.kind`);
    }
    if (zone.platformId !== undefined) {
      // Recessed 2F channels must be rects that sit inside their platform, below its top.
      const p = map.terrain?.platforms.find((pl) => pl.id === zone.platformId);
      const eps = 1e-6;
      if (!p || s.kind !== 'rect') fail(`${at}.platformId`);
      else if (
        s.minX < p.minX - eps || s.maxX > p.maxX + eps || s.minZ < p.minZ - eps || s.maxZ > p.maxZ + eps ||
        !(zone.waterY < p.y)
      ) fail(`${at} (outside platform "${p.id}")`);
    }
  }
  const hw = map.floor.width / 2;
  const hd = map.floor.depth / 2;
  const basinIds = new Set<string>();
  for (const b of f.basins ?? []) {
    const at = `basins["${b?.id}"]`;
    if (typeof b?.id !== 'string' || !b.id || basinIds.has(b.id)) fail(`${at}.id`);
    basinIds.add(b.id);
    if (!fin(b.waterY, b.bottomY) || !(b.bottomY < b.waterY) || !(b.waterY < 0)) fail(`${at}.waterY/bottomY`);
    if (!Array.isArray(b.outline) || b.outline.length < 3) fail(`${at}.outline`);
    let area2 = 0;
    for (let i = 0; i < b.outline.length; i++) {
      const p = b.outline[i];
      const q = b.outline[(i + 1) % b.outline.length];
      if (!fin(p?.x, p?.z)) fail(`${at}.outline[${i}]`);
      // The floor hole must stay strictly inside the floor rectangle or ShapeGeometry triangulation breaks.
      if (Math.abs(p.x) >= hw - 0.01 || Math.abs(p.z) >= hd - 0.01) fail(`${at}.outline[${i}] (outside floor)`);
      area2 += p.x * q.z - q.x * p.z;
    }
    if (!(Math.abs(area2) > 1e-6)) fail(`${at}.outline (zero area)`);
  }
  for (const w of f.waterfalls ?? []) {
    if (typeof w?.id !== 'string' || !w.id || !fin(w.minX, w.maxX, w.z, w.topY, w.bottomY) || !(w.minX < w.maxX) || !(w.bottomY < w.topY)) {
      fail(`waterfalls["${w?.id}"]`);
    }
  }
  if (!(f.castRangeWorld > 0)) fail('castRangeWorld');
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
  if (t.walls) {
    if (!Number.isFinite(t.walls.height) || t.walls.height <= 0 || t.walls.sides.length === 0) {
      throw new Error(`[field25d] invalid terrain walls in map "${map.id}"`);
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
    const a0 = Math.round((along ? b.minX : b.minZ) * u);
    const a1 = Math.round((along ? b.maxX : b.maxZ) * u);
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
  const maxRate = map.walkSpeed * map.units * FIELD_SPEED_SLACK;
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
  const maxRate = map.walkSpeed * map.units * FIELD_SPEED_SLACK;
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
