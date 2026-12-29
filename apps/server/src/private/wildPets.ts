/**
 * Wild pets per channel and field, kept in memory only (docs/40-pets.md). Everyone in the same channel sees the same
 * squirrels. A field's pets are made when the first player comes in, move only while someone is there, and are
 * forgotten once it is empty; nothing about them is worth keeping across a restart.
 *
 * A pet hops between random waypoints strictly inside its own zone, which validateWildPetZones proved clear and flat,
 * so it never needs a path. Holding one freezes it for the player who holds it; finishing the taming takes it away.
 */
import { performance } from 'node:perf_hooks';
import {
  FIELD_MAPS, PET_COLOR_IDS, PET_HOLD_TTL_MS, PET_SPECIES, PET_TAME_MIN_HOLD_MS, PET_TAME_REACH_WORLD, floorIndexAt, pickPointInZone,
  sampleWildPetPosition, type FieldMapDef, type FieldMapId, type FieldWildPetConfig, type WildPetState, type WildPetZoneDef,
} from '@moratorium/shared';

/** A player may stand this much farther than the client's reach, to cover walking and rounding. */
export const WILD_PET_RANGE_SLACK = 1.2;
/** Seconds a pet sits between two hops: shortest and longest. */
const REST_SEC: readonly [number, number] = [1.8, 5.5];
/** A waypoint is at least this far from where the pet sits, and at most this far (metres). */
const STEP_MIN = 0.8;
const STEP_MAX = 3.6;
/** A pet let go sits this long before it hops off. */
const RELEASE_REST_MS = 900;
const PICK_MARGIN = 0.25;

interface ServerPet extends WildPetState {
  heldUntil: number;
  heldAtMs: number;
  nextMoveAt: number;
}

interface Room {
  fieldId: FieldMapId;
  channel: number;
  pets: Map<string, ServerPet>;
  seq: number;
  nextSpawnAt: number;
}

export type WildPetEvent = { channel: number; fieldId: FieldMapId; kind: 'update' | 'move' | 'spawn'; pet: WildPetState };
export type WildPetHoldRefusal = 'no_field' | 'gone' | 'held' | 'range';
export type WildPetTameRefusal = 'no_field' | 'gone' | 'not_held' | 'range' | 'too_fast';

export const wildPetRoomKey = (channel: number, fieldId: string) => `${channel}:${fieldId}`;

export interface WildPetsOptions {
  rng?: () => number;
  maps?: Partial<Record<FieldMapId, FieldMapDef>>;
  /** Clock for calls that do not pass one (release on disconnect). Same clock as every `nowMs`. */
  now?: () => number;
}

const toWire = (p: ServerPet): WildPetState => ({
  id: p.id, species: p.species, color: p.color, zoneId: p.zoneId, fromX: p.fromX, fromZ: p.fromZ, toX: p.toX, toZ: p.toZ,
  moveStartMs: p.moveStartMs, moveDurationMs: p.moveDurationMs, facing: p.facing, heldBy: p.heldBy,
});

export function createWildPets({ rng = Math.random, maps, now: clock = () => performance.now() }: WildPetsOptions = {}) {
  const rooms = new Map<string, Room>();
  const mapOf = (fieldId: FieldMapId): FieldMapDef => maps?.[fieldId] ?? FIELD_MAPS[fieldId];
  const configOf = (fieldId: FieldMapId): FieldWildPetConfig | undefined => mapOf(fieldId).wildPets;
  const rest = () => (REST_SEC[0] + rng() * (REST_SEC[1] - REST_SEC[0])) * 1000;
  const pickOf = <T>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

  function spawn(room: Room, zone: WildPetZoneDef, nowMs: number): ServerPet {
    const at = pickPointInZone(zone, rng, PICK_MARGIN);
    const pet: ServerPet = {
      id: `wp${++room.seq}`,
      species: pickOf(zone.species),
      color: pickOf(PET_COLOR_IDS),
      zoneId: zone.id,
      fromX: at.x, fromZ: at.z, toX: at.x, toZ: at.z,
      moveStartMs: nowMs, moveDurationMs: 0,
      facing: rng() < 0.5 ? 1 : -1,
      heldBy: null, heldUntil: 0, heldAtMs: 0,
      nextMoveAt: nowMs + rest(),
    };
    room.pets.set(pet.id, pet);
    return pet;
  }

  const countIn = (room: Room, zoneId: string) => {
    let n = 0;
    for (const p of room.pets.values()) if (p.zoneId === zoneId) n++;
    return n;
  };

  /** The first ones go to different zones, at least one of them on the floor people arrive on. */
  function spawnInitial(room: Room, cfg: FieldWildPetConfig, nowMs: number) {
    const map = mapOf(room.fieldId);
    const homeFloor = map.layout ? floorIndexAt(map.layout, map.spawns.default.x / map.units, map.spawns.default.z / map.units) : -1;
    const onHome = (z: WildPetZoneDef) => !map.layout || floorIndexAt(map.layout, (z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2) === homeFloor;
    const free = [...cfg.zones];
    for (let n = 0; n < cfg.initialCount && free.length; n++) {
      const home = free.filter(onHome);
      const zone = pickOf(n === 0 && home.length ? home : free);
      free.splice(free.indexOf(zone), 1);
      spawn(room, zone, nowMs);
    }
  }

  function roomOf(channel: number, fieldId: FieldMapId, nowMs: number): Room | null {
    const cfg = configOf(fieldId);
    if (!cfg) return null;
    const key = wildPetRoomKey(channel, fieldId);
    let room = rooms.get(key);
    if (!room) {
      room = { fieldId, channel, pets: new Map(), seq: 0, nextSpawnAt: nowMs + cfg.respawnCheckSec * 1000 };
      rooms.set(key, room);
      spawnInitial(room, cfg, nowMs);
    }
    return room;
  }

  /** The next waypoint: a random point of the zone, not too near and not too far from where the pet sits. */
  function nextMove(pet: ServerPet, zone: WildPetZoneDef, nowMs: number) {
    const fromX = pet.toX;
    const fromZ = pet.toZ;
    let to = pickPointInZone(zone, rng, PICK_MARGIN);
    for (let i = 0; i < 8; i++) {
      const d = Math.hypot(to.x - fromX, to.z - fromZ);
      if (d >= STEP_MIN && d <= STEP_MAX) break;
      to = pickPointInZone(zone, rng, PICK_MARGIN);
    }
    const dist = Math.hypot(to.x - fromX, to.z - fromZ);
    const duration = Math.round((dist / PET_SPECIES[pet.species].roamSpeed) * 1000);
    Object.assign(pet, {
      fromX, fromZ, toX: to.x, toZ: to.z, moveStartMs: nowMs, moveDurationMs: duration,
      facing: to.x > fromX + 0.05 ? 1 : to.x < fromX - 0.05 ? -1 : pet.facing,
      nextMoveAt: nowMs + duration + rest(),
    });
  }

  /** Where the pet is now becomes where it sits, so a hold or a release never makes it jump. */
  function settle(pet: ServerPet, nowMs: number) {
    const at = sampleWildPetPosition(pet, nowMs);
    Object.assign(pet, { fromX: at.x, fromZ: at.z, toX: at.x, toZ: at.z, moveStartMs: nowMs, moveDurationMs: 0 });
  }

  function find(channel: number, fieldId: FieldMapId, petId: unknown, nowMs: number) {
    const room = roomOf(channel, fieldId, nowMs);
    const pet = room && typeof petId === 'string' ? room.pets.get(petId) : undefined;
    return { room, pet };
  }

  const inReach = (pet: ServerPet, pos: { x: number; z: number }, nowMs: number) => {
    if (!Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return false;
    const at = sampleWildPetPosition(pet, nowMs);
    return Math.hypot(pos.x - at.x, pos.z - at.z) <= PET_TAME_REACH_WORLD + WILD_PET_RANGE_SLACK;
  };

  function release(pet: ServerPet, nowMs: number) {
    settle(pet, nowMs);
    pet.heldBy = null;
    pet.heldUntil = 0;
    pet.heldAtMs = 0;
    pet.nextMoveAt = nowMs + RELEASE_REST_MS;
  }

  /** Lets go of whatever this player holds, wherever it is. `exceptId` stays held. */
  function releaseHold(playerId: string, nowMs = clock(), exceptId?: string): WildPetEvent[] {
    const out: WildPetEvent[] = [];
    for (const room of rooms.values()) {
      for (const pet of room.pets.values()) {
        if (pet.heldBy !== playerId || pet.id === exceptId) continue;
        release(pet, nowMs);
        out.push({ channel: room.channel, fieldId: room.fieldId, kind: 'update', pet: toWire(pet) });
      }
    }
    return out;
  }

  return {
    /** The wild pets of a channel's field; the first call makes them. */
    getSnapshot(channel: number, fieldId: FieldMapId, nowMs: number): WildPetState[] {
      const room = roomOf(channel, fieldId, nowMs);
      return room ? [...room.pets.values()].map(toWire) : [];
    },

    /**
     * Moves the pets of the fields someone stands in and forgets the others. `active` holds `wildPetRoomKey`s.
     * Returns what everyone in those fields should be told.
     */
    tick(nowMs: number, active: ReadonlySet<string>): WildPetEvent[] {
      const events: WildPetEvent[] = [];
      for (const [key, room] of rooms) {
        if (!active.has(key)) {
          rooms.delete(key);
          continue;
        }
        const cfg = configOf(room.fieldId);
        if (!cfg) continue;
        const zones = new Map(cfg.zones.map((z) => [z.id, z]));
        const tell = (kind: WildPetEvent['kind'], pet: ServerPet) => events.push({ channel: room.channel, fieldId: room.fieldId, kind, pet: toWire(pet) });
        for (const pet of room.pets.values()) {
          if (pet.heldBy !== null) {
            if (pet.heldUntil <= nowMs) {
              release(pet, nowMs);
              tell('update', pet);
            }
            continue;
          }
          const zone = zones.get(pet.zoneId);
          if (zone && nowMs >= pet.nextMoveAt) {
            nextMove(pet, zone, nowMs);
            tell('move', pet);
          }
        }
        if (nowMs >= room.nextSpawnAt) {
          room.nextSpawnAt = nowMs + cfg.respawnCheckSec * 1000;
          if (room.pets.size < cfg.maxTotal) {
            const open = cfg.zones.filter((z) => countIn(room, z.id) < z.maxCount);
            // One at a time, so a field fills up slowly again after people tamed its pets.
            for (let i = open.length - 1; i > 0; i--) {
              const j = Math.floor(rng() * (i + 1));
              [open[i], open[j]] = [open[j], open[i]];
            }
            const zone = open.find((z) => rng() < z.spawnChance);
            if (zone) tell('spawn', spawn(room, zone, nowMs));
          }
        }
      }
      return events;
    },

    /** Holds a pet for this player, who must stand near it. Lets go of any other pet they held. */
    hold(
      channel: number, fieldId: FieldMapId, playerId: string, playerPosWorld: { x: number; z: number }, petId: unknown, nowMs: number,
    ): { ok: true; pet: WildPetState; released: WildPetEvent[] } | { ok: false; reason: WildPetHoldRefusal } {
      const { room, pet } = find(channel, fieldId, petId, nowMs);
      if (!room) return { ok: false, reason: 'no_field' };
      if (!pet) return { ok: false, reason: 'gone' };
      if (pet.heldBy !== null && pet.heldBy !== playerId) return { ok: false, reason: 'held' };
      if (!inReach(pet, playerPosWorld, nowMs)) return { ok: false, reason: 'range' };
      const released = releaseHold(playerId, nowMs, pet.id);
      if (pet.heldBy !== playerId) {
        settle(pet, nowMs);
        pet.heldBy = playerId;
        pet.heldAtMs = nowMs;
        pet.facing = playerPosWorld.x >= pet.toX ? 1 : -1;
      }
      pet.heldUntil = nowMs + PET_HOLD_TTL_MS;
      return { ok: true, pet: toWire(pet), released };
    },

    releaseHold,

    /**
     * The taming is done: the pet must be held by this player for long enough, who still stands by it. It is taken
     * out of the field; `putBack` returns it if storing the tamed pet fails.
     */
    completeTame(
      channel: number, fieldId: FieldMapId, playerId: string, playerPosWorld: { x: number; z: number }, petId: unknown, nowMs: number,
    ): { ok: true; pet: WildPetState } | { ok: false; reason: WildPetTameRefusal } {
      const { room, pet } = find(channel, fieldId, petId, nowMs);
      if (!room) return { ok: false, reason: 'no_field' };
      if (!pet) return { ok: false, reason: 'gone' };
      if (pet.heldBy !== playerId) return { ok: false, reason: 'not_held' };
      if (!inReach(pet, playerPosWorld, nowMs)) return { ok: false, reason: 'range' };
      if (nowMs - pet.heldAtMs < PET_TAME_MIN_HOLD_MS) return { ok: false, reason: 'too_fast' };
      room.pets.delete(pet.id);
      return { ok: true, pet: toWire(pet) };
    },

    /** Returns a pet whose taming could not be stored, free and where it sat. null when its field is empty by now. */
    putBack(channel: number, fieldId: FieldMapId, pet: WildPetState, nowMs: number): WildPetState | null {
      const room = rooms.get(wildPetRoomKey(channel, fieldId));
      if (!room || room.pets.has(pet.id)) return null;
      const back: ServerPet = { ...pet, heldBy: null, heldUntil: 0, heldAtMs: 0, nextMoveAt: 0 };
      release(back, nowMs);
      room.pets.set(back.id, back);
      return toWire(back);
    },

    /** For tests and the operator: how many fields have pets in memory. */
    roomCount: () => rooms.size,
  };
}

export type WildPets = ReturnType<typeof createWildPets>;
