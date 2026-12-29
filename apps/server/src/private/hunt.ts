import {
  DUNGEON_ZONES, DungeonWorld, getSkillDef, MP_REGEN_PER_SEC, PARTY_SEND_MS, REVIVE_SEC, addAutoKill, computeEnemyHitDamage, decodeAct, encodeOwedKills, encodeWorld, trimKillSummaries,
  type AutoKillSummary, type DungeonZoneId, type OwedKill, type PartyEvent, type PartySize, type Seat, type SeatState, type StarterClassId, type WorldEvent,
} from '@moratorium/shared';

/** Nobody has to wait longer than this for the others' game to load. */
const START_WAIT_MS = 6_000;
/** Someone connected but silent for this long (sleeping computer, busy tab) neither fights nor earns. */
const AWAY_MS = 2_000;
/** Unconfirmed kills are told again after this long; normally the next message confirms them. */
const REPEAT_KILLS_MS = 1_000;
/** A player who never confirms has the older ones moved into their summary, which only a reconnect hands over. */
const OWED_MAX = 200;
const REVIVE_MS = REVIVE_SEC * 1000;

// Server AUTO (docs/27-background-hunt.md §3-7): basic attacks only, as in the game's AUTO without skills.
const AUTO_WALK = 250;
const AUTO_ATTACK_SEC = 0.28;
const AUTO_REACH_MELEE = 90;
const AUTO_REACH_RANGED = 260;
const AUTO_REACH_Y = 36;
const AUTO_HIT_INVULN_MS = 550;
const AUTO_REVIVE_INVULN_MS = 2_000;
/** Where each seat waits while the road moves; near the game's formation. */
const AUTO_HOME: Record<Seat, { x: number; y: number }> = { 0: { x: 440, y: 430 }, 1: { x: 400, y: 385 }, 2: { x: 400, y: 475 }, 3: { x: 360, y: 430 } };

/** What the server needs of a character to fight for it. */
export interface FighterStats {
  atk: number;
  def: number;
  maxHp: number;
  level: number;
  maxMp: number;
  skillIds: string[];
}

export interface HuntMember {
  previous?: { paidKillN: number; unpaidSummaries: AutoKillSummary[] };
  id: string;
  seat: Seat;
  classId: StarterClassId;
  stats: FighterStats;
  /** The character's run this hunt belongs to; kill numbers count within it. */
  huntId: string;
}

interface Fighter {
  mp: number;
  cooldowns: Map<string, number>;
  seat: Seat;
  classId: StarterClassId;
  huntId: string;
  stats: FighterStats;
  /** When they last told something; 0 before the first time. */
  heardAt: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  /** 0 to 1. */
  hp: number;
  down: boolean;
  /** While down, how long their game said was left until getting up. */
  reviveLeftMs: number | undefined;
  seq: number;
  /** Kills they were told of whose reward is not in a saved character yet. */
  owed: OwedKill[];
  /** Their game paid every kill up to here; those are not told again, but kept until a save includes them. */
  acked: number;
  /** Number of the last kill. */
  kills: number;
  /** Every kill up to here is in a saved character. */
  paidKillN: number;
  /** Unpaid kills apart from `owed`: made while they had no connection, or told too long ago. Oldest first. */
  summaries: AutoKillSummary[];
  /** When `owed` was last told; 0 when something new is in it. */
  toldAt: number;
  /** Their connection is lost: the server fights for them. */
  autoPilot: boolean;
  /** HP while the server fights for them. */
  life: number;
  downUntil: number;
  invulnUntil: number;
  attackCd: number;
}

export type Hunt = ReturnType<typeof createHunt>;

const isRanged = (classId: StarterClassId) => classId === 'mage' || classId === 'healer' || classId === 'archer';
const inStrike = (f: { x: number; y: number }, s: { x: number; y: number; radius: number }) =>
  Math.hypot((f.x - s.x) / s.radius, (f.y - s.y) / (s.radius * 0.52)) <= 1;

/**
 * One party's shared dungeon (docs/18-party-combat.md): runs the enemies, takes in what the players do and tells
 * everyone the result. Only actions are accepted from the client. For one whose connection is lost the
 * server fights on with basic attacks, and their kills wait in a summary until they come back.
 */
export function createHunt(
  zoneId: DungeonZoneId, members: HuntMember[], send: (characterId: string, data: string) => void,
  /** How long someone the server fights for stays down; shorter in tests. */
  { reviveMs = REVIVE_MS }: { reviveMs?: number } = {},
) {
  const fighters = new Map<string, Fighter>(
    members.map(({ id, seat, classId, stats, huntId, previous }) => [id, {
      seat, classId, huntId, stats, heardAt: 0, ...AUTO_HOME[seat], facing: 1, moving: false, hp: 1, down: false, reviveLeftMs: undefined, seq: 0,
      mp: stats.maxMp, cooldowns: new Map(), owed: [], acked: previous?.paidKillN ?? 0,
      kills: previous?.unpaidSummaries.at(-1)?.toN ?? previous?.paidKillN ?? 0,
      paidKillN: previous?.paidKillN ?? 0, summaries: structuredClone(previous?.unpaidSummaries ?? []), toldAt: 0, autoPilot: false, life: stats.maxHp, downUntil: 0, invulnUntil: 0, attackCd: 0,
    }]),
  );
  const world = new DungeonWorld(DUNGEON_ZONES[zoneId], 1);
  const openedAt = Date.now();
  let started = false;
  let last = openedAt;
  let events: PartyEvent[] = [];
  /** Everyone had fallen; done once until someone fights again. */
  let wiped = false;

  const stateOf = (f: Fighter): SeatState => {
    if (f.autoPilot) return f.down ? 'down' : 'fighting';
    return Date.now() - f.heardAt > AWAY_MS ? 'away' : f.down ? 'down' : 'fighting';
  };
  const fighting = () => [...fighters.values()].filter((f) => stateOf(f) === 'fighting');

  /** Moves told kills into the summaries, which then hold everything unpaid up to `kills`. */
  function fold(f: Fighter, count = f.owed.length) {
    for (const k of f.owed.splice(0, count)) addAutoKill(f.summaries, f.huntId, zoneId, k.n, k);
  }

  /** Their game saw the animation. The server still owes these kills until the transaction commits. */
  function ack(f: Fighter, n: number) {
    if (n > f.acked && n <= f.kills) f.acked = n;
  }

  /** A saved character includes every kill up to `n`: only now are they forgotten. */
  function saved(f: Fighter, n: number) {
    const upTo = Math.min(n, f.kills);
    if (upTo <= f.paidKillN) return;
    f.paidKillN = upTo;
    f.acked = Math.max(f.acked, upTo);
    f.owed = f.owed.filter((k) => k.n > upTo);
    f.summaries = trimKillSummaries(f.summaries, f.huntId, upTo);
  }

  const unacked = (f: Fighter) => f.owed.filter((k) => k.n > f.acked);

  /** Whoever is fighting at the moment of a kill is rewarded for it. */
  function record(happened: WorldEvent[]) {
    const earning = fighting();
    const now = Date.now();
    for (const e of happened) {
      if (e.type === 'strike') strike(e, now);
      if (e.type !== 'kill') {
        events.push(e);
        continue;
      }
      events.push({ ...e, seats: earning.map((f) => f.seat) });
      const { x, y, isBoss, size, rewardScale } = e;
      for (const f of earning) {
        const n = ++f.kills;
        if (f.autoPilot) {
          addAutoKill(f.summaries, f.huntId, zoneId, n, { isBoss, size, rewardScale });
          continue;
        }
        f.owed.push({ n, t: now, x, y, isBoss, size, rewardScale });
        if (f.owed.length > OWED_MAX) fold(f, 1);
        f.toldAt = 0;
      }
    }
  }

  /** The server decides damage and revival for every participant. */
  function strike(e: Extract<WorldEvent, { type: 'strike' }>, now: number) {
    for (const f of fighters.values()) {
      if (stateOf(f) !== 'fighting' || now < f.invulnUntil || !inStrike(f, e)) continue;
      f.life = Math.max(0, f.life - computeEnemyHitDamage(e.atk, f.stats.def));
      f.invulnUntil = now + AUTO_HIT_INVULN_MS;
      f.hp = f.life / f.stats.maxHp;
      if (f.life > 0) continue;
      f.down = true;
      f.moving = false;
      f.downUntil = now + reviveMs;
    }
  }

  /** The server's AUTO for one fighter: walks to the front enemy and hits it whenever it can. */
  function autoFight(f: Fighter, dt: number, now: number) {
    if (f.down) {
      if (now < f.downUntil) return;
      Object.assign(f, { down: false, life: f.stats.maxHp, hp: 1, invulnUntil: now + AUTO_REVIVE_INVULN_MS });
    }
    f.attackCd = Math.max(0, f.attackCd - dt);
    const front = world.advancing ? undefined : world.enemies.reduce<(typeof world.enemies)[number] | undefined>((a, e) => (!a || e.x < a.x ? e : a), undefined);
    const goal = front ?? AUTO_HOME[f.seat];
    const reach = front ? (isRanged(f.classId) ? AUTO_REACH_RANGED : AUTO_REACH_MELEE) : 20;
    const dx = goal.x - f.x;
    const dy = goal.y - f.y;
    const far = Math.abs(dx) > reach || Math.abs(dy) > (front ? AUTO_REACH_Y : 14);
    f.moving = far;
    if (far) {
      const len = Math.hypot(dx, dy) || 1;
      f.x += (dx / len) * AUTO_WALK * dt;
      f.y += (dy / len) * AUTO_WALK * 0.78 * dt;
    }
    f.facing = front ? (dx >= 0 ? 1 : -1) : 1;
    if (!front || far || f.attackCd > 0) return;
    f.attackCd = AUTO_ATTACK_SEC;
    const damage = Math.max(1, Math.round(f.stats.atk * (isRanged(f.classId) ? 1.05 : 1.15) * (0.92 + Math.random() * 0.16)));
    events.push({ type: 'attack', seat: f.seat }, { type: 'hit', seat: f.seat, id: front.id, damage, crit: false });
    world.hit(front.id, damage, false, false, f.x);
  }

  /** Moves the world up to now and tells everyone who is looking. */
  function tick() {
    const now = Date.now();
    // A busy host must not make enemies jump.
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (started) for (const f of fighters.values()) {
      if (stateOf(f) === 'away') continue;
      if (f.autoPilot) autoFight(f, dt * world.speed, now);
      else {
        f.mp = Math.min(f.stats.maxMp, f.mp + MP_REGEN_PER_SEC * dt * world.speed);
        if (f.down && now >= f.downUntil) Object.assign(f, { down: false, life: f.stats.maxHp, hp: 1, invulnUntil: now + AUTO_REVIVE_INVULN_MS });
      }
    }
    const active = fighting();
    started ||= active.length > 0 && ([...fighters.values()].every((f) => f.heardAt || f.autoPilot) || now - openedAt > START_WAIT_MS);
    if (started && active.length) {
      world.size = active.length as PartySize;
      record(world.step(dt * world.speed, active));
      wiped = false;
    } else if (started && !wiped && [...fighters.values()].some((f) => stateOf(f) === 'down')) {
      wiped = true;
      world.retreat();
      record(world.takeEvents());
    }
    const watching = [...fighters].filter(([, f]) => !f.autoPilot && stateOf(f) !== 'away');
    if (watching.length) {
      const data = worldNow(now);
      for (const [id, f] of watching) {
        send(id, data);
        if (now - f.toldAt < REPEAT_KILLS_MS) continue;
        const told = unacked(f);
        if (!told.length) continue;
        f.toldAt = now;
        send(id, encodeOwedKills(told));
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
      const act = f && !f.autoPilot ? decodeAct(raw, f.classId) : null;
      if (!f || !act) return;
      const { seat } = f;
      // Stop resending the animation only. The durable cursor advances through saved(), never this packet.
      if (act.paid) ack(f, act.paid);
      const { x, y, facing, moving, seq } = act;
      const now = Date.now();
      const reach = Math.min(0.5, (now - (f.heardAt || openedAt)) / 1000) * 640 * world.speed + 6;
      const distance = Math.hypot(x - f.x, y - f.y);
      const step = Math.min(1, reach / (distance || 1));
      Object.assign(f, { x: f.x + (x - f.x) * step, y: f.y + (y - f.y) * step, facing, moving, seq, heardAt: now });
      if (f.down || !started) return;
      // A packet describes intent. Targets, damage, range, cost and cooldown are decided here.
      const strikeTargets = (range: number, power: number, area: boolean) => {
        const targets = world.enemies.filter(e => Math.hypot(e.x - f.x, (e.y - f.y) * 1.35) <= range + 40)
          .sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x));
        for (const enemy of area ? targets : targets.slice(0, 1)) {
          const damage = Math.max(1, Math.round(f.stats.atk * power * (0.92 + Math.random() * 0.16)));
          world.hit(enemy.id, damage, area, false, f.x);
          events.push({ type: 'hit', seat, id: enemy.id, damage, crit: false });
        }
      };
      if (act.attacks && now >= (f.cooldowns.get('basic') ?? 0)) {
        f.cooldowns.set('basic', now + AUTO_ATTACK_SEC * 1000 / world.speed);
        events.push({ type: 'attack', seat });
        strikeTargets(isRanged(f.classId) ? AUTO_REACH_RANGED : AUTO_REACH_MELEE, isRanged(f.classId) ? 1.05 : 1.15, false);
      }
      for (const cast of act.casts) {
        const skill = getSkillDef(f.classId, cast.skillId);
        if (!skill || !f.stats.skillIds.includes(skill.id) || skill.unlockLevel > f.stats.level ||
            skill.mpCost > f.mp || now < (f.cooldowns.get(skill.id) ?? 0)) continue;
        f.cooldowns.set(skill.id, now + skill.cooldownSec * 1000 / world.speed);
        f.mp -= skill.mpCost;
        events.push({ type: 'cast', seat, skillId: skill.id, x: f.x, y: f.y, facing });
        if (skill.powerMultiplier > 0) strikeTargets(skill.range, skill.powerMultiplier, true);
      }
      record(world.takeEvents());
    },
    restore(id: string, kind: 'hp' | 'mp', amount: number) {
      const f = fighters.get(id);
      if (!f || f.down) return;
      if (kind === 'mp') f.mp = Math.min(f.stats.maxMp, f.mp + amount);
      else {
        f.life = Math.min(f.stats.maxHp, f.life + amount);
        f.hp = f.life / f.stats.maxHp;
      }
    },
    setSpeed(speed: 1 | 2) {
      world.setSpeed(speed);
    },
    setStats(id: string, stats: FighterStats) {
      const f = fighters.get(id);
      if (!f) return;
      f.life = Math.min(stats.maxHp, f.hp * stats.maxHp);
      f.stats = stats;
    },
    /**
     * The connection was lost (`on`) or is back. While on, the server fights for them; a fall keeps the time to get up
     * that their game had left. Returns, for their game to take over: everything still unpaid (a save marks what of it
     * was paid already), and how they stand.
     */
    autoPilot(id: string, on: boolean): { unpaidSummaries: AutoKillSummary[]; hp: number; reviveInMs: number } | undefined {
      const f = fighters.get(id);
      if (!f) return undefined;
      const now = Date.now();
      if (on && !f.autoPilot) {
        fold(f);
        f.life = Math.max(0, f.hp) * f.stats.maxHp;
        if (f.down || f.life <= 0) Object.assign(f, { down: true, life: 0, hp: 0, downUntil: now + (f.reviveLeftMs ?? reviveMs) });
        f.attackCd = 0;
      } else if (!on && f.autoPilot) {
        // Their own game takes over from where the server left them, once it speaks.
        f.heardAt = 0;
        f.toldAt = 0;
      }
      f.autoPilot = on;
      return { unpaidSummaries: structuredClone(f.summaries), hp: f.hp, reviveInMs: f.down ? Math.max(0, f.downUntil - now) : 0 };
    },
    isAuto: (id: string) => fighters.get(id)?.autoPilot ?? false,
    /** A saved character includes every kill up to `n`. */
    paid(id: string, n: number) {
      const f = fighters.get(id);
      if (f) saved(f, n);
    },
    /** What to keep of them: everything not in a saved character, the told kills included. */
    stored(id: string): { paidKillN: number; unpaidSummaries: AutoKillSummary[] } | undefined {
      const f = fighters.get(id);
      if (!f) return undefined;
      const unpaidSummaries = structuredClone(f.summaries);
      for (const k of f.owed) addAutoKill(unpaidSummaries, f.huntId, zoneId, k.n, k);
      return { paidKillN: f.paidKillN, unpaidSummaries };
    },
    /** They leave; whatever they still have to get comes along. */
    remove(id: string) {
      const f = fighters.get(id);
      const told = f && unacked(f);
      if (told?.length) send(id, encodeOwedKills(told));
      fighters.delete(id);
    },
    /** For someone who may have missed the end: how it stood, and what they still have to get. */
    lastWords(id: string): string[] {
      const f = fighters.get(id);
      const told = f && unacked(f);
      return [worldNow(Date.now()), ...(told?.length ? [encodeOwedKills(told)] : [])];
    },
    /** Ends it. The last player continues alone from this final state. */
    stop() {
      clearInterval(timer);
      tick();
    },
    close: () => clearInterval(timer),
  };
}
