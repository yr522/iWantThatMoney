import {
  DUNGEON_ZONES, DungeonWorld, PARTY_SEND_MS, decodeAct, encodeOwedKills, encodeWorld,
  type DungeonZoneId, type OwedKill, type PartyEvent, type PartySize, type Seat, type SeatState, type StarterClassId, type WorldEvent,
} from '@moratorium/shared';

/** Nobody has to wait longer than this for the others' game to load. */
const START_WAIT_MS = 6_000;
/** Someone silent for this long (lost connection, sleeping computer) neither fights nor earns. */
const AWAY_MS = 2_000;
/** Unconfirmed kills are told again after this long; normally the next message confirms them. */
const REPEAT_KILLS_MS = 1_000;
/** Far more than a lost connection keeps its place for. */
const OWED_MAX = 200;

interface Fighter {
  seat: Seat;
  classId: StarterClassId;
  /** When they last told something; 0 before the first time. */
  heardAt: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  hp: number;
  down: boolean;
  seq: number;
  /** Kills whose reward they have not confirmed. */
  owed: OwedKill[];
  kills: number;
  /** When `owed` was last told; 0 when something new is in it. */
  toldAt: number;
}

export type Hunt = ReturnType<typeof createHunt>;

/**
 * One party's shared dungeon (docs/18-party-combat.md): runs the enemies, takes in what the players do and tells
 * everyone the result. Players compute their own character, damage and loot.
 */
export function createHunt(zoneId: DungeonZoneId, members: Array<{ id: string; seat: Seat; classId: StarterClassId }>, send: (characterId: string, data: string) => void) {
  const fighters = new Map<string, Fighter>(
    members.map(({ id, seat, classId }) => [id, { seat, classId, heardAt: 0, x: 440, y: 430, facing: 1, moving: false, hp: 1, down: false, seq: 0, owed: [], kills: 0, toldAt: 0 }]),
  );
  const world = new DungeonWorld(DUNGEON_ZONES[zoneId], 1);
  const openedAt = Date.now();
  let started = false;
  let last = openedAt;
  let events: PartyEvent[] = [];
  /** Everyone had fallen; done once until someone fights again. */
  let wiped = false;

  const stateOf = (f: Fighter): SeatState => (Date.now() - f.heardAt > AWAY_MS ? 'away' : f.down ? 'down' : 'fighting');
  const fighting = () => [...fighters.values()].filter((f) => stateOf(f) === 'fighting');

  /** Whoever is fighting at the moment of a kill is rewarded for it. */
  function record(happened: WorldEvent[]) {
    const earning = fighting();
    for (const e of happened) {
      if (e.type !== 'kill') {
        events.push(e);
        continue;
      }
      events.push({ ...e, seats: earning.map((f) => f.seat) });
      const { x, y, isBoss, size, rewardScale } = e;
      for (const f of earning) {
        f.owed.push({ n: ++f.kills, t: Date.now(), x, y, isBoss, size, rewardScale });
        if (f.owed.length > OWED_MAX) f.owed.shift();
        f.toldAt = 0;
      }
    }
  }

  /** Moves the world up to now and tells everyone who is looking. */
  function tick() {
    const now = Date.now();
    // A busy host must not make enemies jump.
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    const active = fighting();
    started ||= active.length > 0 && ([...fighters.values()].every((f) => f.heardAt) || now - openedAt > START_WAIT_MS);
    if (started && active.length) {
      world.size = active.length as PartySize;
      record(world.step(dt * world.speed, active));
      wiped = false;
    } else if (started && !wiped && [...fighters.values()].some((f) => stateOf(f) === 'down')) {
      wiped = true;
      world.retreat();
      record(world.takeEvents());
    }
    const watching = [...fighters].filter(([, f]) => stateOf(f) !== 'away');
    if (watching.length) {
      const data = worldNow(now);
      for (const [id, f] of watching) {
        send(id, data);
        if (!f.owed.length || now - f.toldAt < REPEAT_KILLS_MS) continue;
        f.toldAt = now;
        send(id, encodeOwedKills(f.owed));
      }
    }
    events = [];
  }

  /** The dungeon as everyone is told of it. */
  const worldNow = (now: number) =>
    encodeWorld({
      t: now,
      scrollX: world.scrollX,
      stage: world.stage,
      bossCountdown: world.bossCountdown,
      advancing: started && world.advancing,
      size: world.size,
      speed: world.speed,
      enemies: [...world.enemies],
      seats: [...fighters.values()].map((f) => ({ seat: f.seat, x: f.x, y: f.y, facing: f.facing, moving: f.moving, hp: f.hp, state: stateOf(f), seq: f.seq })),
      events,
    });
  const timer = setInterval(tick, PARTY_SEND_MS);

  return {
    seatOf: (id: string) => fighters.get(id)?.seat,
    act(id: string, raw: Record<string, unknown>) {
      const f = fighters.get(id);
      const act = f && decodeAct(raw, f.classId);
      if (!act) return;
      const { seat } = f;
      if (act.paid) f.owed = f.owed.filter((k) => k.n > act.paid);
      const { x, y, facing, moving, hp, down, seq } = act;
      const wasDown = f.down;
      Object.assign(f, { x, y, facing, moving, hp, down: false, seq, heardAt: Date.now() });
      // What they still did before falling counts.
      if (down && wasDown) {
        f.down = true;
        return;
      }
      for (const h of act.hits) {
        world.hit(h.id, h.damage, h.heavy, h.crit, h.fromX);
        events.push({ type: 'hit', seat, id: h.id, damage: h.damage, crit: h.crit });
      }
      for (const { id: enemy, cc } of act.ccs) world.applyCc(enemy, cc);
      for (const m of act.moves) world.moveEnemy(m.id, m.x, m.y);
      for (const c of act.casts) events.push({ type: 'cast', seat, ...c });
      for (let i = 0; i < act.attacks; i++) events.push({ type: 'attack', seat });
      if (act.heal) events.push({ type: 'heal', seat, share: act.heal });
      record(world.takeEvents());
      f.down = down;
    },
    setSpeed(speed: 1 | 2) {
      world.setSpeed(speed);
    },
    /** They leave; whatever they still have to get comes along. */
    remove(id: string) {
      const owed = fighters.get(id)?.owed;
      if (owed?.length) send(id, encodeOwedKills(owed));
      fighters.delete(id);
    },
    /** For someone who may have missed the end: how it stood, and what they still have to get. */
    lastWords(id: string): string[] {
      const owed = fighters.get(id)?.owed;
      return [worldNow(Date.now()), ...(owed?.length ? [encodeOwedKills(owed)] : [])];
    },
    /** Ends it. The last player continues alone from this final state. */
    stop() {
      clearInterval(timer);
      tick();
    },
    close: () => clearInterval(timer),
  };
}
