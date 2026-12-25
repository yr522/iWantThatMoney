/** How a hunting road looks: data only, so the first download can tell which pictures a zone needs without the 3D code. */
import type { DungeonZoneDef, DungeonZoneId } from '@moratorium/shared';
import { STAGES } from './stages';

/** Depth of a thing, from far to near. The road lies between `edge` and `front`. */
export type Band = 'back' | 'mid' | 'edge' | 'front' | 'close';

export interface PropLight { color: string; y: number; r: number; i?: number; flicker?: boolean }

export interface HuntProp {
  /** Height in metres, and width divided by height. */
  h: number;
  aspect: number;
  /** One of the pictures shared with the life fields. */
  common?: boolean;
  /** Tops swing in the wind by this many metres. */
  sway?: number;
  /** Never darker than this. */
  glow?: number;
  light?: PropLight;
  /** Sinks this share of its height into the ground. */
  sink?: number;
  /** Casts no shadow (flat things). */
  flat?: boolean;
  /** Lies on the water, or hangs this many metres above whatever is below. Everything else stays off deep water and chasms. */
  floats?: number;
}

export interface VignetteItem { k: string; dx: number; z: number; s?: number; flip?: boolean; y?: number }
/** A few things that belong together. Mirrored at random. */
export interface Vignette { weight: number; items: readonly VignetteItem[] }

/** One corner of the ground's cross-section; `y` in metres, `low` where the land sinks now and then. Behind the road z is negative. */
export interface ProfilePoint { z: number; y: number; low?: number; /** Random height on top. */ rough?: number }

export interface HuntStage {
  sky: { top: string; low: string; glow: string; /** Where the sun stands: -1..1 across, 0..1 up. */ sun: readonly [number, number]; sunSize: number; stars?: number; /** A crescent: across, up, size. */ moon?: readonly [number, number, number]; /** Shooting stars. */ meteors?: boolean; cloud: string; clouds: number };
  fog: string;
  fogNear: number;
  fogFar: number;
  ambient: string;
  key: string;
  keyStrength: number;
  air: { canopy?: number; clouds?: number; caustics?: number; causticColor?: string };
  /** The light sinks by this share now and then along the way. */
  dim: number;
  /** Strength of the sunlight on the edges of people and enemies; 1 if left out. */
  rim?: number;
  ground: { lane: string; edge: string; beyond: string; cliff: string; patch?: string; /** Where `edge` turns into `beyond`. */ edgeTo: number; /** Colours laid over the wild land and over the cliffs. */ landTint?: string; cliffTint?: string; /** How far the land hangs over a cliff's edge, in metres. */ overhang: number };
  profile: readonly ProfilePoint[];
  /** How far the cross-section wanders to and fro. */
  wander: number;
  /** Share of the way where the land has sunk to its `low` heights. */
  sunk: number;
  /** Land rises and sinks in this many steps instead of slopes: broken walls. */
  steps?: number;
  /** Level water, or a sea of clouds, between two depths (`from` is the far one). */
  water?: { y: number; from: number; to: number; clouds?: { light: string; dark: string } };
  /** Showers of rain that come and go along the way and leave the road wet. */
  showers?: boolean;
  props: Record<string, HuntProp>;
  /** Share of the way left open between vignettes. */
  rest: number;
  vignettes: readonly Vignette[];
  singles: readonly { k: string; band: Band; per100m: number; z?: readonly [number, number] }[];
  landmarks: readonly { k: string; z: number; every: number; y?: number }[];
  /** Hills on the horizon: pictures that taper off at both ends, laid over each other. */
  ridges: readonly { k: string; aspect: number; z: number; h: number; y: number; every: number; haze: number }[];
  particles: readonly string[];
  beams?: { per100m: number; color: string };
}

const COMMON = './assets/maps/life-common/';
export const CLOUDS = ['cloud1', 'cloud2', 'cloud3', 'cloud4'] as const;
export const cloudSrc = (k: string) => `./assets/maps/hunt/sky/${k}.webp`;
export const propSrc = (zone: DungeonZoneId, k: string, prop?: HuntProp) => (prop?.common ? `${COMMON}${k}.webp` : `./assets/maps/hunt/${zone}/${k}.webp`);

export const stageOf = (zone: DungeonZoneId): HuntStage => STAGES[zone];

/** Everything the 3D road of a zone shows. */
export function stagePictures(zone: DungeonZoneDef): string[] {
  const stage = stageOf(zone.id);
  return [
    ...Object.entries(stage.props).map(([k, p]) => propSrc(zone.id, k, p)),
    ...stage.ridges.map((r) => propSrc(zone.id, r.k)),
    ...(stage.sky.clouds ? CLOUDS.map(cloudSrc) : []),
    zone.boss.spriteUrl,
    ...zone.mobs.map((m) => m.spriteUrl),
  ].filter((src): src is string => Boolean(src));
}
