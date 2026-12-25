/**
 * Shared gather nodes (mining / logging) per channel and field, kept in memory only (no database).
 * Everyone in the same channel sees the same nodes. Damage is derived here from the player's licence level and the
 * reported timing grade; whoever dealt the most damage to a node earns its loot.
 */
import {
  FIELD_MAPS, GATHER_NODES, GATHER_TIMING_MULT, applyOreNodeHit, decodeFieldCoord, gatherPowerForLifeLevel,
  isGatherTimingGrade, rollGatherNodeDrops, spawnRandomGatherNodesWorld,
  type FieldMapDef, type GatherActivity, type GatherNodeState, type GatherNodeTier, type GatherTimingGrade, type MineDropItem,
} from '@moratorium/shared';

export type GatherFieldId = 'solaris_mine' | 'solaris_lumber';
export const GATHER_FIELD_IDS: readonly GatherFieldId[] = ['solaris_mine', 'solaris_lumber'];
export const isGatherFieldId = (v: unknown): v is GatherFieldId => v === 'solaris_mine' || v === 'solaris_lumber';

/** A player may be this much farther than the client's reach, to cover walking and rounding. */
const RANGE_SLACK_WORLD = 1.2;
/** Share of the node's swing interval a player must wait between two hits. */
const COOLDOWN_SHARE = 0.65;
/** Stops a long-gone contributor's record from piling up on a node forever. */
const MAX_CONTRIBUTORS = 64;

export interface Contribution { damage: number; firstHitAt: number; lifeLevel: number; name: string }
interface ServerNode extends GatherNodeState { contributions: Map<string, Contribution> }
interface Room {
  nodes: Map<string, ServerNode>;
  respawns: number[];
  lastHitAt: Map<string, number>;
  seq: number;
}

/**
 * Most damage wins; equal damage goes to whoever hit first. Someone who left cannot be paid.
 * Damage is compared in whole thousandths so float noise (17.549999999999997 vs 17.55) cannot decide a tie.
 */
export function pickGatherWinner(
  contributions: Iterable<[string, Contribution]>, isPresent: (id: string) => boolean = () => true,
): [string, Contribution] | null {
  const milli = (c: Contribution) => Math.round(c.damage * 1000);
  let winner: [string, Contribution] | null = null;
  for (const entry of contributions) {
    if (!isPresent(entry[0])) continue;
    if (!winner || milli(entry[1]) > milli(winner[1]) || (milli(entry[1]) === milli(winner[1]) && entry[1].firstHitAt < winner[1].firstHitAt)) winner = entry;
  }
  return winner;
}

export interface GatherHit {
  nodeId: string; playerId: string; playerName: string; grade: GatherTimingGrade; damage: number; hp: number; maxHp: number;
}
export interface GatherBreak {
  nodeId: string; tier: GatherNodeTier; xWorld: number; zWorld: number;
  winnerId: string | null; winnerName: string | null; activity: GatherActivity;
  drops: MineDropItem[]; lifeExp: number;
}
export type GatherHitResult =
  | { ok: false; reason: 'no_field' | 'no_node' | 'range' | 'cooldown' }
  | { ok: true; hit: GatherHit; broken: GatherBreak | null };

export interface GatherFieldsOptions { rng?: () => number; maps?: Partial<Record<GatherFieldId, FieldMapDef>> }

export function createGatherFields({ rng = Math.random, maps }: GatherFieldsOptions = {}) {
  const rooms = new Map<string, Room>();
  const mapOf = (fieldId: GatherFieldId): FieldMapDef => maps?.[fieldId] ?? FIELD_MAPS[fieldId];
  const keyOf = (channel: number, fieldId: GatherFieldId) => `${channel}:${fieldId}`;
  const toWire = (n: ServerNode): GatherNodeState => ({ id: n.id, tier: n.tier, xWorld: n.xWorld, zWorld: n.zWorld, hp: n.hp, maxHp: n.maxHp });

  function spawnInto(room: Room, fieldId: GatherFieldId, count: number, lifeLevel = 1): ServerNode[] {
    const map = mapOf(fieldId);
    const cfg = map.mining;
    if (!cfg) return [];
    const placed = spawnRandomGatherNodesWorld(map, cfg, [...room.nodes.values()], count, { rng, lifeLevel, nextId: () => `g${++room.seq}` });
    return placed.map((n) => {
      const node: ServerNode = { ...n, contributions: new Map() };
      room.nodes.set(node.id, node);
      return node;
    });
  }

  function roomOf(channel: number, fieldId: GatherFieldId, nowMs: number): Room | null {
    const cfg = mapOf(fieldId).mining;
    if (!cfg) return null;
    const key = keyOf(channel, fieldId);
    let room = rooms.get(key);
    if (!room) {
      room = { nodes: new Map(), respawns: [], lastHitAt: new Map(), seq: 0 };
      rooms.set(key, room);
      const placed = spawnInto(room, fieldId, cfg.maxNodes);
      for (let i = placed.length; i < cfg.maxNodes; i++) room.respawns.push(nowMs + cfg.respawnRetrySec * 1000);
    }
    return room;
  }

  return {
    /** The living nodes of a channel's field; the first call grows them. */
    getSnapshot(channel: number, fieldId: GatherFieldId, nowMs = 0): GatherNodeState[] {
      const room = roomOf(channel, fieldId, nowMs);
      return room ? [...room.nodes.values()].map(toWire) : [];
    },

    hitNode(
      channel: number, fieldId: GatherFieldId, playerId: string, playerName: string, lifeLevel: number,
      playerPosWorld: { x: number; z: number }, nodeId: string, grade: unknown, nowMs: number,
      isPresent: (id: string) => boolean = () => true,
    ): GatherHitResult {
      const map = mapOf(fieldId);
      const cfg = map.mining;
      const room = roomOf(channel, fieldId, nowMs);
      if (!cfg || !room) return { ok: false, reason: 'no_field' };
      const node = room.nodes.get(nodeId);
      if (!node) return { ok: false, reason: 'no_node' };
      if (!Number.isFinite(playerPosWorld.x) || !Number.isFinite(playerPosWorld.z)
        || Math.hypot(playerPosWorld.x - node.xWorld, playerPosWorld.z - node.zWorld) > cfg.interactRangeWorld + RANGE_SLACK_WORLD) {
        return { ok: false, reason: 'range' };
      }
      const def = GATHER_NODES[node.tier];
      const last = room.lastHitAt.get(playerId);
      if (last !== undefined && nowMs - last < def.swingIntervalSec * COOLDOWN_SHARE * 1000) return { ok: false, reason: 'cooldown' };
      room.lastHitAt.set(playerId, nowMs);
      if (room.lastHitAt.size > 256) {
        for (const [id, at] of room.lastHitAt) if (nowMs - at > 10_000) room.lastHitAt.delete(id);
      }

      const safeGrade: GatherTimingGrade = isGatherTimingGrade(grade) ? grade : 'ok';
      const power = gatherPowerForLifeLevel(lifeLevel) * GATHER_TIMING_MULT[safeGrade];
      const { next, dealt, broken } = applyOreNodeHit(node, power);
      node.hp = next.hp;
      const prior = node.contributions.get(playerId);
      if (prior) {
        prior.damage += dealt;
        prior.lifeLevel = lifeLevel;
        prior.name = playerName;
      } else if (node.contributions.size < MAX_CONTRIBUTORS) {
        node.contributions.set(playerId, { damage: dealt, firstHitAt: nowMs, lifeLevel, name: playerName });
      }
      const hit: GatherHit = { nodeId, playerId, playerName, grade: safeGrade, damage: dealt, hp: node.hp, maxHp: node.maxHp };
      if (!broken) return { ok: true, hit, broken: null };

      const winner = pickGatherWinner(node.contributions, isPresent);
      const loot = rollGatherNodeDrops(node.tier, winner?.[1].lifeLevel ?? lifeLevel, rng);
      room.nodes.delete(nodeId);
      room.respawns.push(nowMs + cfg.respawnSec * 1000);
      return {
        ok: true,
        hit,
        broken: {
          nodeId, tier: node.tier, xWorld: node.xWorld, zWorld: node.zWorld, activity: cfg.activity ?? 'mining',
          winnerId: winner?.[0] ?? null, winnerName: winner?.[1].name ?? null, drops: loot.drops, lifeExp: loot.lifeExp,
        },
      };
    },

    /** Grows the nodes whose time has come. A crowded field retries after `respawnRetrySec`. */
    tickRespawns(nowMs: number): Array<{ channel: number; fieldId: GatherFieldId; node: GatherNodeState }> {
      const born: Array<{ channel: number; fieldId: GatherFieldId; node: GatherNodeState }> = [];
      for (const [key, room] of rooms) {
        if (!room.respawns.length) continue;
        const [channelText, fieldId] = key.split(':') as [string, GatherFieldId];
        const cfg = mapOf(fieldId).mining;
        if (!cfg) continue;
        for (let i = 0; i < room.respawns.length; i++) {
          if (nowMs < room.respawns[i]) continue;
          const [node] = spawnInto(room, fieldId, 1);
          if (node) {
            room.respawns.splice(i--, 1);
            born.push({ channel: Number(channelText), fieldId, node: toWire(node) });
          } else {
            room.respawns[i] = nowMs + cfg.respawnRetrySec * 1000;
          }
        }
      }
      return born;
    },
  };
}

export type GatherFields = ReturnType<typeof createGatherFields>;
