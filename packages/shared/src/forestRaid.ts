import { ARENA_W, ROAD_BOTTOM_Y, ROAD_TOP_Y } from './dungeonWorld.js';
import { DUNGEON_ZONES } from './gameData.js';
import { GROUND_DEPTH_RATIO } from './hitbox25d.js';

/**
 * 수동 던전 (docs/41-forest-raid.md): the forest trail, who stands on it and how strong they are. The server and the
 * game read the same ground, so nobody walks where the other sees a cliff. `x` runs along the trail in metres, `z`
 * across it; the fight itself counts in combat px like every other one.
 */

export type RaidKind = 'slime' | 'goblin' | 'chief' | 'boar';
type Spawn = readonly [kind: RaidKind, x: number, z: number];

export const RAID_ZONE_ID = 'zone1_forest' as const;
const zone = DUNGEON_ZONES[RAID_ZONE_ID];

export const RAID_STAGES: ReadonlyArray<{ name: string; start: number; end: number; spawns: readonly Spawn[] }> = [
  {
    name: '햇살이 드는 오솔길',
    start: 0,
    end: 23,
    spawns: [['slime', 7, -1.7], ['slime', 9, 1.4], ['goblin', 12, -0.4], ['slime', 17, 1.7], ['goblin', 19, -1.4]],
  },
  {
    name: '물안개 구름다리',
    start: 26,
    end: 50,
    spawns: [['goblin', 31, -1], ['goblin', 33, 1], ['slime', 37, 0], ['goblin', 41, -1], ['slime', 44, 1], ['goblin', 46, -1.5]],
  },
  {
    name: '잊힌 숲의 사당',
    start: 53,
    end: 79,
    spawns: [['slime', 59, -2.4], ['slime', 60, 2.3], ['goblin', 63, -1.4], ['goblin', 64, 1.5], ['goblin', 70, -2.4], ['goblin', 71, 2.3], ['chief', 74, 0]],
  },
  { name: '거목의 심장', start: 84, end: 105, spawns: [['boar', 97, 0]] },
];
export const RAID_BOSS_STAGE = RAID_STAGES.length - 1;

export const raidSmooth = (t: number) => {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
};
const span = (x: number, a: number, b: number) => raidSmooth((x - a) / (b - a));
/** The middle of the trail, half its width, and its height. */
export const raidCentre = (x: number) => -2 * span(x, 9, 26) + 4 * span(x, 46, 61) - 2 * span(x, 70, 84);
export const raidWidth = (x: number) => 3.7 - 1.6 * span(x, 22, 28) + 2.4 * span(x, 44, 53) + 1.8 * span(x, 78, 86);
export const raidElevation = (x: number) =>
  1.6 * span(x, 14, 28) - 0.8 * Math.sin(Math.PI * span(x, 28, 44)) + 2.1 * span(x, 49, 59) + 1.2 * span(x, 75, 86);

// ---------- combat px ----------

/** Combat px in a metre, along the trail and across it. */
export const RAID_PX = 45;
const DEPTH_PX = RAID_PX / GROUND_DEPTH_RATIO;
const ORIGIN_X = ARENA_W / 2;
const ORIGIN_Y = (ROAD_TOP_Y + ROAD_BOTTOM_Y) / 2;

export interface RaidPoint {
  x: number;
  y: number;
}
export const raidPx = (x: number, z: number): RaidPoint => ({ x: ORIGIN_X + x * RAID_PX, y: ORIGIN_Y + z * DEPTH_PX });
export const raidMetres = (x: number) => (x - ORIGIN_X) / RAID_PX;
export const raidDepth = (y: number) => (y - ORIGIN_Y) / DEPTH_PX;
/** Where the fight ends to the right; nothing ever stands beyond it. */
export const RAID_ARENA_W = ORIGIN_X + 112 * RAID_PX;
/** Distance as it looks on the floor. */
export const floorDistance = (a: RaidPoint, b: RaidPoint) => Math.hypot(a.x - b.x, (a.y - b.y) * GROUND_DEPTH_RATIO);

/** The nearest place on the trail between `from` and `to` (metres). */
export function onTrail({ x, y }: RaidPoint, from: number, to: number): RaidPoint {
  const at = Math.max(from, Math.min(to, raidMetres(x)));
  const { x: px, y: middle } = raidPx(at, raidCentre(at));
  const half = raidWidth(at) * DEPTH_PX;
  return { x: px, y: Math.max(middle - half, Math.min(middle + half, y)) };
}

// ---------- strength ----------

/** How much stronger everything is for a party of this size. */
export function raidScale(count: number) {
  const extra = count - 1;
  return { hp: 1 + 0.75 * extra, atk: 1 + 0.1 * extra, def: 1 + 0.05 * extra };
}

/** Asked for by the user on 2027-01-02: everything in here hits twice as hard as in the automatic forest. */
export const RAID_ATTACK_MULT = 2;
const WEIGHT: Record<RaidKind, number> = { slime: 0.9, goblin: 1.1, chief: 1.8, boar: 1 };

export function raidEnemyStats(kind: RaidKind, party: number) {
  const s = raidScale(party);
  const boss = kind === 'boar';
  const w = WEIGHT[kind];
  return {
    hp: Math.round((boss ? zone.bossBaseHp : zone.mobBaseHp * w) * s.hp),
    atk: Math.round((boss ? zone.bossBaseAtk : zone.mobBaseAtk * w) * s.atk * RAID_ATTACK_MULT),
    def: Math.round((boss ? 80 : 25 * w) * s.def),
  };
}

/** Body on the floor, combat px. */
export const RAID_BODY: Record<RaidKind, number> = { slime: 16, goblin: 18, chief: 28, boar: 50 };

// ---------- where a blow lands ----------

/** `ax`, `ay`: the way it points, a unit vector on the floor. */
export type RaidShape =
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'ring'; x: number; y: number; r: number; inner: number }
  | { kind: 'lane'; x: number; y: number; ax: number; ay: number; length: number; half: number }
  | { kind: 'fan'; x: number; y: number; ax: number; ay: number; r: number; half: number };

/** `pad`: how far the one standing there reaches to every side. */
export function inRaidShape(s: RaidShape, p: RaidPoint, pad = 0): boolean {
  const dx = p.x - s.x;
  const dy = (p.y - s.y) * GROUND_DEPTH_RATIO;
  const far = Math.hypot(dx, dy);
  if (s.kind === 'circle') return far <= s.r + pad;
  if (s.kind === 'ring') return far <= s.r + pad && far >= s.inner - pad;
  const along = dx * s.ax + dy * s.ay;
  const side = Math.abs(dy * s.ax - dx * s.ay);
  if (s.kind === 'lane') return along >= -pad && along <= s.length + pad && side <= s.half + pad;
  if (far > s.r + pad) return false;
  return far <= pad || Math.atan2(side, along) <= s.half + Math.asin(Math.min(1, pad / far));
}
