/**
 * Wild pets per channel and field, kept in memory only (docs/40-pets.md). Everyone in the same channel sees the same
 * animals. Every field has its pets from the first tick on, whether or not anyone is there: they appear, stay a while
 * (FieldWildPetConfig.staySec) and wander off, and others take their place. Only the hopping waits for someone to see
 * it. Nothing about them is worth keeping across a restart.
 *
 * A pet hops between random waypoints strictly inside its own zone, which validateWildPetZones proved clear and flat,
 * so it never needs a path. Holding one freezes it for the player who holds it; finishing the taming reserves it
 * while the tamed pet is stored, and only then takes it away. The roaming rules are shared with the offline demo.
 */
import { performance } from 'node:perf_hooks';
import {
  FIELD_MAPS, PLAZA_CHANNELS, WILD_PET_LEAVE_GRACE_MS, pickPetColor, PET_HOLD_TTL_MS, PET_SPECIES, PET_TAME_MIN_HOLD_MS, PET_TAME_REACH_WORLD, WILD_PET_PICK_MARGIN,
  pickInitialWildPetZones, pickPointInZone, pickRespawnZone, pickWildPetWaypoint, sampleWildPetPosition, wildPetHomeZoneTest, wildPetRestMs, wildPetStayMs,
  type FieldMapDef, type FieldMapId, type FieldWildPetConfig, type WildPetState, type WildPetZoneDef,
} from '@moratorium/shared';

/** A player may stand this much farther than the client's reach, to cover walking and rounding. */
export const WILD_PET_RANGE_SLACK = 1.2;
/** A pet let go sits this long before it hops off. */
const RELEASE_REST_MS = 900;

interface ServerPet extends WildPetState {
  heldUntil: number;
  heldAtMs: number;
  nextMoveAt: number;
  /** When it wanders off by itself, unless someone holds it then. */
  leaveAt: number;
  /** Its taming is being stored: it stays held and in the field (so nothing respawns in its place) until settled. */
  committing: boolean;
}

interface Room {
  fieldId: FieldMapId;
  channel: number;
  pets: Map<string, ServerPet>;
  nextSpawnAt: number;
}

export type WildPetEvent = { channel: number; fieldId: FieldMapId; kind: 'update' | 'move' | 'spawn' | 'leave'; pet: WildPetState };
export type WildPetHoldRefusal = 'no_field' | 'gone' | 'held' | 'range';
export type WildPetTameRefusal = 'no_field' | 'gone' | 'not_held' | 'expired' | 'range' | 'too_fast';

/** Every channel meets on the ranch (plaza.ts, spotOf), so its pets are one and the same for all of them. */
const roomChannel = (channel: number, fieldId: string) => (fieldId === 'solaris_ranch' ? 1 : channel);
export const wildPetRoomKey = (channel: number, fieldId: string) => `${roomChannel(channel, fieldId)}:${fieldId}`;

export interface WildPetsOptions {
  rng?: () => number;
  maps?: Partial<Record<FieldMapId, FieldMapDef>>;
  /** The fields kept alive. All of them, in every channel, unless a test wants fewer. */
  fields?: readonly { channel: number; fieldId: FieldMapId }[];
  /** Clock for calls that do not pass one (release on disconnect). Same clock as every `nowMs`. */
  now?: () => number;
}

const toWire = (p: ServerPet): WildPetState => ({
  id: p.id, species: p.species, color: p.color, zoneId: p.zoneId, fromX: p.fromX, fromZ: p.fromZ, toX: p.toX, toZ: p.toZ,
  moveStartMs: p.moveStartMs, moveDurationMs: p.moveDurationMs, facing: p.facing, heldBy: p.heldBy,
});

const everyField = () =>
  (Object.keys(FIELD_MAPS) as FieldMapId[])
    .filter((id) => (FIELD_MAPS[id] as FieldMapDef).wildPets)
    .flatMap((fieldId) => Array.from({ length: PLAZA_CHANNELS }, (_, i) => ({ channel: i + 1, fieldId })));

export function createWildPets({ rng = Math.random, maps, fields = everyField(), now: clock = () => performance.now() }: WildPetsOptions = {}) {
  const rooms = new Map<string, Room>();
  /** One counter for every room of this server, never reset, so a late answer about a pet long gone touches no other. */
  let seq = 0;
  const mapOf = (fieldId: FieldMapId): FieldMapDef => maps?.[fieldId] ?? FIELD_MAPS[fieldId];
  const configOf = (fieldId: FieldMapId): FieldWildPetConfig | undefined => mapOf(fieldId).wildPets;
  const pickOf = <T>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

  function spawn(room: Room, cfg: FieldWildPetConfig, zone: WildPetZoneDef, nowMs: number): ServerPet {
    const at = pickPointInZone(zone, rng, WILD_PET_PICK_MARGIN);
    const species = pickOf(zone.species);
    const pet: ServerPet = {
      id: `wp${++seq}`,
      species,
      color: pickPetColor(species, rng),
      zoneId: zone.id,
      fromX: at.x, fromZ: at.z, toX: at.x, toZ: at.z,
      moveStartMs: nowMs, moveDurationMs: 0,
      facing: rng() < 0.5 ? 1 : -1,
      heldBy: null, heldUntil: 0, heldAtMs: 0,
      nextMoveAt: nowMs + wildPetRestMs(rng),
      leaveAt: nowMs + wildPetStayMs(cfg, rng),
      committing: false,
    };
    room.pets.set(pet.id, pet);
    return pet;
  }

  const countIn = (room: Room, zoneId: string) => {
    let n = 0;
    for (const p of room.pets.values()) if (p.zoneId === zoneId) n++;
    return n;
  };

  function roomOf(channel: number, fieldId: FieldMapId, nowMs: number): Room | null {
    const cfg = configOf(fieldId);
    if (!cfg) return null;
    const key = wildPetRoomKey(channel, fieldId);
    let room = rooms.get(key);
    if (!room) {
      room = { fieldId, channel: roomChannel(channel, fieldId), pets: new Map(), nextSpawnAt: nowMs + cfg.respawnCheckSec * 1000 };
      rooms.set(key, room);
      for (const zone of pickInitialWildPetZones(cfg, wildPetHomeZoneTest(mapOf(fieldId)), rng)) spawn(room, cfg, zone, nowMs);
    }
    return room;
  }

  /** The next waypoint, or another rest where it sits when the zone has none in range. */
  function nextMove(pet: ServerPet, zone: WildPetZoneDef, nowMs: number): boolean {
    const fromX = pet.toX;
    const fromZ = pet.toZ;
    const to = pickWildPetWaypoint(zone, { x: fromX, z: fromZ }, rng);
    if (!to) {
      pet.nextMoveAt = nowMs + wildPetRestMs(rng);
      return false;
    }
    const dist = Math.hypot(to.x - fromX, to.z - fromZ);
    const duration = Math.round((dist / PET_SPECIES[pet.species].roamSpeed) * 1000);
    Object.assign(pet, {
      fromX, fromZ, toX: to.x, toZ: to.z, moveStartMs: nowMs, moveDurationMs: duration,
      facing: to.x > fromX + 0.05 ? 1 : to.x < fromX - 0.05 ? -1 : pet.facing,
      nextMoveAt: nowMs + duration + wildPetRestMs(rng),
    });
    return true;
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

  /** Held, and the hold has not run out. A pet being stored stays held whatever the clock says. */
  const heldNow = (pet: ServerPet, nowMs: number) => pet.heldBy !== null && (pet.committing || nowMs < pet.heldUntil);

  function release(pet: ServerPet, nowMs: number) {
    settle(pet, nowMs);
    pet.heldBy = null;
    pet.heldUntil = 0;
    pet.heldAtMs = 0;
    pet.committing = false;
    pet.nextMoveAt = nowMs + RELEASE_REST_MS;
    pet.leaveAt = Math.max(pet.leaveAt, nowMs + WILD_PET_LEAVE_GRACE_MS);
  }

  const eventOf = (room: Room, kind: WildPetEvent['kind'], pet: ServerPet): WildPetEvent =>
    ({ channel: room.channel, fieldId: room.fieldId, kind, pet: toWire(pet) });

  /** Lets go of whatever this player holds, wherever it is. `exceptId` stays held, and so does a pet being stored. */
  function releaseHold(playerId: string, nowMs = clock(), exceptId?: string): WildPetEvent[] {
    const out: WildPetEvent[] = [];
    for (const room of rooms.values()) {
      for (const pet of room.pets.values()) {
        if (pet.heldBy !== playerId || pet.id === exceptId || pet.committing) continue;
        release(pet, nowMs);
        out.push(eventOf(room, 'update', pet));
      }
    }
    return out;
  }

  /** The pet of a reservation, only while it is still the very one being stored. */
  function reserved(channel: number, fieldId: FieldMapId, petId: string, playerId: string) {
    const room = rooms.get(wildPetRoomKey(channel, fieldId));
    const pet = room?.pets.get(petId);
    return room && pet?.committing && pet.heldBy === playerId ? { room, pet } : null;
  }

  return {
    /** The wild pets of a channel's field; the first call makes them. */
    getSnapshot(channel: number, fieldId: FieldMapId, nowMs: number): WildPetState[] {
      const room = roomOf(channel, fieldId, nowMs);
      return room ? [...room.pets.values()].map(toWire) : [];
    },

    /**
     * One step of every field: pets whose time is up leave, new ones come, and where someone stands (`watched` holds
     * `wildPetRoomKey`s) they hop about. Returns what everyone in the watched fields should be told.
     */
    tick(nowMs: number, watched: ReadonlySet<string>): WildPetEvent[] {
      const events: WildPetEvent[] = [];
      for (const { channel, fieldId } of fields) roomOf(channel, fieldId, nowMs);
      for (const [key, room] of rooms) {
        const cfg = configOf(room.fieldId);
        if (!cfg) continue;
        const seen = watched.has(key);
        const say = (kind: WildPetEvent['kind'], pet: ServerPet) => {
          if (seen) events.push(eventOf(room, kind, pet));
        };
        for (const pet of room.pets.values()) {
          if (pet.committing) continue;
          if (pet.heldBy !== null) {
            if (!heldNow(pet, nowMs)) {
              release(pet, nowMs);
              say('update', pet);
            }
            continue;
          }
          if (nowMs >= pet.leaveAt) {
            room.pets.delete(pet.id);
            say('leave', pet);
            continue;
          }
          if (nowMs < pet.nextMoveAt) continue;
          // Nobody looks: it only rests again, so they do not all set off at once when someone comes in.
          if (!seen) {
            pet.nextMoveAt = nowMs + wildPetRestMs(rng);
            continue;
          }
          const zone = cfg.zones.find((z) => z.id === pet.zoneId);
          if (zone && nextMove(pet, zone, nowMs)) say('move', pet);
        }
        if (nowMs >= room.nextSpawnAt) {
          room.nextSpawnAt = nowMs + cfg.respawnCheckSec * 1000;
          const zone = pickRespawnZone(cfg, (id) => countIn(room, id), room.pets.size, rng);
          if (zone) say('spawn', spawn(room, cfg, zone, nowMs));
        }
      }
      return events;
    },

    /**
     * Holds a pet for this player, who must stand near it. Lets go of any other pet they held. Asking again for the
     * pet they already hold changes nothing: the hold keeps its start and its end, so it cannot be stretched.
     * A hold that ran out counts as none, whoever had it.
     */
    hold(
      channel: number, fieldId: FieldMapId, playerId: string, playerPosWorld: { x: number; z: number }, petId: unknown, nowMs: number,
    ): { ok: true; pet: WildPetState; released: WildPetEvent[] } | { ok: false; reason: WildPetHoldRefusal; released: WildPetEvent[] } {
      const { room, pet } = find(channel, fieldId, petId, nowMs);
      if (!room) return { ok: false, reason: 'no_field', released: [] };
      if (!pet) return { ok: false, reason: 'gone', released: [] };
      const released: WildPetEvent[] = [];
      if (pet.heldBy !== null && !heldNow(pet, nowMs)) {
        release(pet, nowMs);
        released.push(eventOf(room, 'update', pet));
      }
      if (pet.heldBy !== null && (pet.heldBy !== playerId || pet.committing)) return { ok: false, reason: 'held', released };
      // Its time is up and the next tick takes it away: too late to hold it.
      if (pet.heldBy === null && nowMs >= pet.leaveAt) return { ok: false, reason: 'gone', released };
      if (!inReach(pet, playerPosWorld, nowMs)) return { ok: false, reason: 'range', released };
      released.push(...releaseHold(playerId, nowMs, pet.id));
      if (pet.heldBy !== playerId) {
        settle(pet, nowMs);
        pet.heldBy = playerId;
        pet.heldAtMs = nowMs;
        pet.heldUntil = nowMs + PET_HOLD_TTL_MS;
        pet.facing = playerPosWorld.x >= pet.toX ? 1 : -1;
      }
      return { ok: true, pet: toWire(pet), released };
    },

    releaseHold,

    /**
     * The taming is done: the pet must be held by this player, the hold not run out and old enough, and they still
     * stand by it. It is then reserved for them, still in the field: `finishTame` takes it away once it is stored,
     * `cancelTame` frees it when storing fails. `released` tells of a hold that ran out.
     */
    completeTame(
      channel: number, fieldId: FieldMapId, playerId: string, playerPosWorld: { x: number; z: number }, petId: unknown, nowMs: number,
    ): { ok: true; pet: WildPetState } | { ok: false; reason: WildPetTameRefusal; released: WildPetEvent[] } {
      const { room, pet } = find(channel, fieldId, petId, nowMs);
      if (!room) return { ok: false, reason: 'no_field', released: [] };
      if (!pet) return { ok: false, reason: 'gone', released: [] };
      if (pet.heldBy !== playerId || pet.committing) return { ok: false, reason: 'not_held', released: [] };
      if (!heldNow(pet, nowMs)) {
        release(pet, nowMs);
        return { ok: false, reason: 'expired', released: [eventOf(room, 'update', pet)] };
      }
      if (!inReach(pet, playerPosWorld, nowMs)) return { ok: false, reason: 'range', released: [] };
      if (nowMs - pet.heldAtMs < PET_TAME_MIN_HOLD_MS) return { ok: false, reason: 'too_fast', released: [] };
      pet.committing = true;
      return { ok: true, pet: toWire(pet) };
    },

    /** The tamed pet is stored: the reserved one leaves the field. False when it is not reserved for this player. */
    finishTame(channel: number, fieldId: FieldMapId, petId: string, playerId: string): boolean {
      const hit = reserved(channel, fieldId, petId, playerId);
      if (!hit) return false;
      hit.room.pets.delete(petId);
      return true;
    },

    /** Storing failed: the reserved pet is free again where it sits. null when it is not reserved for this player. */
    cancelTame(channel: number, fieldId: FieldMapId, petId: string, playerId: string, nowMs: number): WildPetEvent | null {
      const hit = reserved(channel, fieldId, petId, playerId);
      if (!hit) return null;
      release(hit.pet, nowMs);
      return eventOf(hit.room, 'update', hit.pet);
    },

    /** For tests and the operator: how many fields have pets in memory. */
    roomCount: () => rooms.size,
  };
}

export type WildPets = ReturnType<typeof createWildPets>;
