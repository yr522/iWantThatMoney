/**
 * Shared gather nodes (mining / logging) per channel and field, kept in memory only (no database).
 * Everyone in the same channel sees the same nodes. Damage is derived here from the player's licence level and the
 * timing grade computed by the server; whoever dealt the most damage to a node earns its loot. A player's pet adds small
 * headbutts to the node its owner is gathering (docs/40-pets.md), credited to the owner.
 */
import {
  FIELD_MAPS, GATHER_NODES, GATHER_TIMING_MULT, PET_GATHER_COOLDOWN_SHARE, PET_GATHER_DAMAGE, PET_GATHER_INTERVAL_SEC,
  PET_GATHER_OWNER_ACTIVE_SEC, applyOreNodeHit, decodeFieldCoord, gatherPowerForLifeLevel, isGatherTimingGrade,
  rollGatherNodeDrops, spawnRandomGatherNodesWorld,
  type FieldMapDef, type FieldMiningConfig, type GatherActivity, type GatherNodeState, type GatherNodeTier, type GatherTimingGrade,
  type MineDropItem,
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
  /** The node each player's last accepted own hit landed on: their pet helps only there. */
  lastHitNode: Map<string, string>;
  /** Last accepted pet headbutt per owner. */
  lastPetHitAt: Map<string, number>;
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
  /** A pet's headbutt, credited to its owner. */
  petAssist?: boolean;
}
export interface GatherBreak {
  nodeId: string; tier: GatherNodeTier; xWorld: number; zWorld: number;
  winnerId: string | null; winnerName: string | null; activity: GatherActivity;
  drops: MineDropItem[]; lifeExp: number;
}
export type GatherHitResult =
  | { ok: false; reason: 'no_field' | 'no_node' | 'range' | 'cooldown' | 'not_gathering' }
  | { ok: true; hit: GatherHit; broken: GatherBreak | null };

export interface GatherFieldsOptions { rng?: () => number; maps?: Partial<Record<GatherFieldId, FieldMapDef>> }

/** Drops hit records older than 10 s once a room holds many. */
const STALE_HIT_MS = 10_000;
const MAX_HIT_RECORDS = 256;

export function createGatherFields({ rng = Math.random, maps }: GatherFieldsOptions = {}) {
  const rooms = new Map<string, Room>();
  /** The room each player's pet may help in (where their last own hit landed); one per player at most. */
  const gatheringIn = new Map<string, Room>();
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
      room = { nodes: new Map(), respawns: [], lastHitAt: new Map(), lastHitNode: new Map(), lastPetHitAt: new Map(), seq: 0 };
      rooms.set(key, room);
      const placed = spawnInto(room, fieldId, cfg.maxNodes);
      for (let i = placed.length; i < cfg.maxNodes; i++) room.respawns.push(nowMs + cfg.respawnRetrySec * 1000);
    }
    return room;
  }

  type Reached = { ok: true; cfg: FieldMiningConfig; room: Room; node: ServerNode };
  /** The node, when it is there and the player stands within reach of it. */
  function reachableNode(
    channel: number, fieldId: GatherFieldId, playerPosWorld: { x: number; z: number }, nodeId: string, nowMs: number,
  ): Reached | { ok: false; reason: 'no_field' | 'no_node' | 'range' } {
    const cfg = mapOf(fieldId).mining;
    const room = roomOf(channel, fieldId, nowMs);
    if (!cfg || !room) return { ok: false, reason: 'no_field' };
    const node = room.nodes.get(nodeId);
    if (!node) return { ok: false, reason: 'no_node' };
    if (!Number.isFinite(playerPosWorld.x) || !Number.isFinite(playerPosWorld.z)
      || Math.hypot(playerPosWorld.x - node.xWorld, playerPosWorld.z - node.zWorld) > cfg.interactRangeWorld + RANGE_SLACK_WORLD) {
      return { ok: false, reason: 'range' };
    }
    return { ok: true, cfg, room, node };
  }

  /** Stale records go once there are many; `also` loses the same players. */
  function prune(times: Map<string, number>, nowMs: number, also?: Map<string, unknown>) {
    if (times.size <= MAX_HIT_RECORDS) return;
    for (const [id, at] of times) {
      if (nowMs - at <= STALE_HIT_MS) continue;
      times.delete(id);
      also?.delete(id);
    }
  }

  /** Deals the damage, credits it to the player and, when the node breaks, picks the winner and rolls the loot. */
  function land(
    { cfg, room, node }: Reached, playerId: string, playerName: string, lifeLevel: number, power: number,
    grade: GatherTimingGrade, petAssist: boolean, nowMs: number, isPresent: (id: string) => boolean,
  ): GatherHitResult {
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
    const hit: GatherHit = { nodeId: node.id, playerId, playerName, grade, damage: dealt, hp: node.hp, maxHp: node.maxHp };
    if (petAssist) hit.petAssist = true;
    if (!broken) return { ok: true, hit, broken: null };

    const winner = pickGatherWinner(node.contributions, isPresent);
    const loot = rollGatherNodeDrops(node.tier, winner?.[1].lifeLevel ?? lifeLevel, rng);
    room.nodes.delete(node.id);
    room.respawns.push(nowMs + cfg.respawnSec * 1000);
    return {
      ok: true,
      hit,
      broken: {
        nodeId: node.id, tier: node.tier, xWorld: node.xWorld, zWorld: node.zWorld, activity: cfg.activity ?? 'mining',
        winnerId: winner?.[0] ?? null, winnerName: winner?.[1].name ?? null, drops: loot.drops, lifeExp: loot.lifeExp,
      },
    };
  }

  return {
    /** The living nodes of a channel's field; the first call grows them. */
    getSnapshot(channel: number, fieldId: GatherFieldId, nowMs = 0): GatherNodeState[] {
      const room = roomOf(channel, fieldId, nowMs);
      return room ? [...room.nodes.values()].map(toWire) : [];
    },

    swingWindow(channel: number, fieldId: GatherFieldId, pos: { x: number; z: number }, nodeId: string, nowMs: number) {
      const found = reachableNode(channel, fieldId, pos, nodeId, nowMs);
      return found.ok ? Math.min(1150, GATHER_NODES[found.node.tier].swingIntervalSec * 780) : 0;
    },
    hitNode(
      channel: number, fieldId: GatherFieldId, playerId: string, playerName: string, lifeLevel: number,
      playerPosWorld: { x: number; z: number }, nodeId: string, grade: unknown, nowMs: number,
      isPresent: (id: string) => boolean = () => true,
    ): GatherHitResult {
      const found = reachableNode(channel, fieldId, playerPosWorld, nodeId, nowMs);
      if (!found.ok) return found;
      const { room, node } = found;
      const last = room.lastHitAt.get(playerId);
      if (last !== undefined && nowMs - last < GATHER_NODES[node.tier].swingIntervalSec * COOLDOWN_SHARE * 1000) return { ok: false, reason: 'cooldown' };
      room.lastHitAt.set(playerId, nowMs);
      const before = gatheringIn.get(playerId);
      if (before && before !== room) before.lastHitNode.delete(playerId);
      room.lastHitNode.set(playerId, nodeId);
      gatheringIn.set(playerId, room);
      prune(room.lastHitAt, nowMs, room.lastHitNode);

      const safeGrade: GatherTimingGrade = isGatherTimingGrade(grade) ? grade : 'ok';
      const power = gatherPowerForLifeLevel(lifeLevel) * GATHER_TIMING_MULT[safeGrade];
      return land(found, playerId, playerName, lifeLevel, power, safeGrade, false, nowMs, isPresent);
    },

    /**
     * The owner's pet headbutts the node its owner is gathering: `damage`, credited to the owner. Only within
     * the owner's reach, only on the node their own last hit landed on less than PET_GATHER_OWNER_ACTIVE_SEC ago, and
     * at most once per PET_GATHER_INTERVAL_SEC × PET_GATHER_COOLDOWN_SHARE. The caller checks that they keep a pet.
     */
    hitNodeByPet(
      channel: number, fieldId: GatherFieldId, playerId: string, playerName: string, lifeLevel: number,
      playerPosWorld: { x: number; z: number }, nodeId: string, nowMs: number,
      isPresent: (id: string) => boolean = () => true, damage = PET_GATHER_DAMAGE,
    ): GatherHitResult {
      const found = reachableNode(channel, fieldId, playerPosWorld, nodeId, nowMs);
      if (!found.ok) return found;
      const { room } = found;
      const own = room.lastHitAt.get(playerId);
      if (own === undefined || room.lastHitNode.get(playerId) !== nodeId || nowMs - own > PET_GATHER_OWNER_ACTIVE_SEC * 1000) {
        return { ok: false, reason: 'not_gathering' };
      }
      const last = room.lastPetHitAt.get(playerId);
      if (last !== undefined && nowMs - last < PET_GATHER_INTERVAL_SEC * PET_GATHER_COOLDOWN_SHARE * 1000) return { ok: false, reason: 'cooldown' };
      room.lastPetHitAt.set(playerId, nowMs);
      prune(room.lastPetHitAt, nowMs);
      return land(found, playerId, playerName, lifeLevel, damage, 'ok', true, nowMs, isPresent);
    },

    /**
     * The player stopped gathering (moved, changed field, channel or floor, or left): their pet gets no more help
     * at once, instead of up to PET_GATHER_OWNER_ACTIVE_SEC later. Their swing cooldown stays.
     */
    clearActiveGather(playerId: string) {
      const room = gatheringIn.get(playerId);
      if (!room) return;
      room.lastHitNode.delete(playerId);
      gatheringIn.delete(playerId);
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
