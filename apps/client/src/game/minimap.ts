/**
 * What the minimap (components/MiniMap.tsx) draws. Scenes describe where they are with a `MinimapView`; the ground
 * comes from the same map data the server walks on, so a new field gets its minimap for free (docs/32-minimap.md).
 */
import { CELL_SOLID, CELL_WATER, type CompiledFloor, type FieldMapDef } from '@moratorium/shared';
import { PLAZA_GATES, paintStreets } from './plazaPaths';
import { PLAZA_BACK_LINE_Y, PLAZA_WORLD_WIDTH, TOWN_PROPS } from './plazaTownLayout';

/** Colour names; the colours themselves are the `--map-*` tokens of styles/theme.css. */
export type MinimapInk = 'wall' | 'ground' | 'path' | 'soil' | 'water' | 'building';
export type MinimapMark = 'player' | 'npc' | 'resource' | 'passage' | 'plot';

export interface MinimapSpot {
  x: number;
  z: number;
  mark: MinimapMark;
  label?: string;
}

/** The unmoving part of one place, in the scene's own units. The same object is returned until the place changes. */
export interface MinimapBase {
  name: string;
  minX: number;
  minZ: number;
  width: number;
  depth: number;
  /** World width shown in the close view. */
  closeWidth: number;
  /** Finest detail, in world units; the ground is drawn once at this grain. */
  grain: number;
  paint: (fill: (ink: MinimapInk, x: number, z: number, w: number, d: number) => void) => void;
  /** Doors and passages. */
  spots: readonly MinimapSpot[];
}

export interface MinimapView {
  base: MinimapBase;
  self: { x: number; z: number; facing: 1 | -1 };
  spots: MinimapSpot[];
}

export interface MinimapWindow {
  /** World coordinate at the left/top edge of the picture. */
  left: number;
  top: number;
  /** Pixels per world unit. */
  scale: number;
}

/** The part of the place that fits the picture: around the player, never past the edge unless the place is smaller. */
export function minimapWindow(base: MinimapBase, self: { x: number; z: number }, w: number, h: number, whole: boolean): MinimapWindow {
  const fit = Math.min(w / base.width, h / base.depth);
  const scale = whole ? fit : Math.max(fit, w / base.closeWidth);
  const along = (at: number, min: number, size: number, shown: number) =>
    size <= shown ? min + (size - shown) / 2 : Math.max(min, Math.min(min + size - shown, at - shown / 2));
  return {
    scale,
    left: along(self.x, base.minX, base.width, w / scale),
    top: along(self.z, base.minZ, base.depth, h / scale),
  };
}

const PATH_TILES = new Set(['dirt_road', 'cobble', 'plank', 'rail', 'gravel']);

function floorBase(map: FieldMapDef, floor: CompiledFloor): MinimapBase {
  const spots: MinimapSpot[] = [];
  for (const warp of map.layout!.warps) {
    for (const end of [warp.a, warp.b]) {
      if (inside(floor, end.x, end.z)) spots.push({ x: end.x, z: end.z, mark: 'passage' });
    }
  }
  for (const prop of map.props) {
    if (prop.action === 'leave_mine' && inside(floor, prop.x, prop.z)) spots.push({ x: prop.x, z: prop.z, mark: 'passage' });
  }
  return {
    name: map.layout!.floors.length > 1 ? floor.def.name : map.name,
    minX: floor.minX, minZ: floor.minZ, width: floor.cols, depth: floor.rows,
    closeWidth: 48, grain: 1,
    spots,
    paint: (fill) => {
      const inkAt = (i: number): MinimapInk => {
        if (floor.kind[i] === CELL_SOLID) return 'wall';
        if (floor.kind[i] === CELL_WATER) return 'water';
        const tile = floor.tiles[floor.tile[i]];
        return tile === 'field_soil' ? 'soil' : PATH_TILES.has(tile) || floor.bridge[i] ? 'path' : 'ground';
      };
      for (let r = 0; r < floor.rows; r++) {
        for (let c = 0; c < floor.cols; ) {
          const ink = inkAt(r * floor.cols + c);
          let run = 1;
          while (c + run < floor.cols && inkAt(r * floor.cols + c + run) === ink) run++;
          fill(ink, floor.minX + c, floor.minZ + r, run, 1);
          c += run;
        }
      }
    },
  };
}

function inside(f: CompiledFloor, x: number, z: number): boolean {
  return x >= f.minX && x < f.minX + f.cols && z >= f.minZ && z < f.minZ + f.rows;
}

/** One open rectangle with buildings on it (the 2.5D plaza). */
function openBase(map: FieldMapDef): MinimapBase {
  const u = map.units;
  const { minX, maxX, minZ, maxZ } = map.bounds;
  return {
    name: map.name,
    minX: minX / u, minZ: minZ / u, width: (maxX - minX) / u, depth: (maxZ - minZ) / u,
    closeWidth: 36, grain: 0.25,
    spots: [...map.props.filter((p) => p.action === 'dungeon'), ...PLAZA_GATES].map((p) => ({ x: p.x, z: p.z, mark: 'passage' as const, label:p.action==='dungeon'?'던전':p.label?.split(' ').pop() })),
    paint: (fill) => {
      fill('ground', minX / u, minZ / u, (maxX - minX) / u, (maxZ - minZ) / u);
      paintStreets((x,z,w,h)=>fill('path',x,z,w,h));
      for (const c of map.colliders) {
        fill(c.id === 'fountain' ? 'water' : 'building', (c.x - c.halfX) / u, (c.z - c.halfZ) / u, (2 * c.halfX) / u, (2 * c.halfZ) / u);
      }
    },
  };
}

/** `floorIndex` counts the floors of a layout field; places without floors ignore it. */
export function fieldMinimapBase(map: FieldMapDef, floorIndex: number): MinimapBase {
  const floor = map.layout?.floors[Math.max(0, floorIndex)];
  return floor ? floorBase(map, floor) : openBase(map);
}

/** The older side-view plaza: a long street with the buildings along its back. */
export function streetMinimapBase(name: string): MinimapBase {
  const back = PLAZA_BACK_LINE_Y - 70;
  return {
    name,
    minX: 0, minZ: back, width: PLAZA_WORLD_WIDTH, depth: 580 - back,
    closeWidth: 1100, grain: 5,
    spots: TOWN_PROPS.filter((p) => p.action === 'dungeon').map((p) => ({ x: p.x, z: p.y, mark: 'passage' as const })),
    paint: (fill) => {
      fill('wall', 0, back, PLAZA_WORLD_WIDTH, PLAZA_BACK_LINE_Y - back);
      fill('ground', 0, PLAZA_BACK_LINE_Y, PLAZA_WORLD_WIDTH, 580 - PLAZA_BACK_LINE_Y);
      for (const p of TOWN_PROPS) {
        if (p.layer === 'back' && p.action && p.action !== 'dungeon') fill('building', p.x - p.h * 0.4, back + 12, p.h * 0.8, PLAZA_BACK_LINE_Y - back - 12);
        if (p.tex === 'fountain') fill('water', p.x - 50, p.y - 32, 100, 40);
        if (p.tex === 'marketStall') fill('building', p.x - 45, p.y - 26, 90, 26);
      }
    },
  };
}
