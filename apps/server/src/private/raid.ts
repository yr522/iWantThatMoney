import { randomUUID } from 'node:crypto';
import {
  BOSS_ROSTER, FIELD_RUN_SPEED_MULT, MP_REGEN_PER_SEC, RAID_REWARD, computeCharacterStats, resolveLoadoutDefs,
  rollEquipmentDropForLevel, canClaimWeeklyReward, BAG_MAX_SLOTS, type RaidWire, type CharacterProfile,
} from '@moratorium/shared';
import { settlements, earnedEvents } from './db/schema.js';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { RAID_RANK_SIZE, getKstWeekKey, type BossId, type RaidRanking } from '@moratorium/shared';
import type { Database } from './db/client.js';
import { characters, raidRecords } from './db/schema.js';

/** This week's fastest clears of one boss. */
export async function raidRanking(db: Database, bossId: BossId, selfId: string | undefined): Promise<RaidRanking> {
  const rows = await db
    .select({ id: characters.id, nickname: characters.nickname, classId: sql<string>`${characters.profile}->>'classId'`, ms: raidRecords.clearMs })
    .from(raidRecords)
    .innerJoin(characters, eq(characters.id, raidRecords.characterId))
    .where(and(eq(raidRecords.bossId, bossId), eq(raidRecords.week, getKstWeekKey()), isNull(characters.deletedAt)))
    .orderBy(asc(raidRecords.clearMs), asc(raidRecords.achievedAt))
    .limit(RAID_RANK_SIZE);
  return { bossId, entries: rows.map(({ id, nickname, classId, ms }) => ({ nickname, classId, clearTimeSec: ms / 1000, isSelf: id === selfId })) };
}


const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** One live encounter per socket. Only the server clock advances combat; input contains no hit or outcome. */
export function createRaid(p: CharacterProfile, bossId: BossId, companion: boolean, started: number) {
  const stats = computeCharacterStats(p, { includeBuff: true });
  const skills = resolveLoadoutDefs(p);
  const max = BOSS_ROSTER[bossId].baseHp + (companion ? 250 : 0);
  const s: RaidWire = { run: randomUUID(), x: 250, y: 435, hp: stats.maxHp, mp: stats.maxMp,
    bossX: 820, bossY: 430, bossHp: max, seals: [], zones: [], elapsed: 0 };
  let destX = s.x, destY = s.y, face = 1, nextHit = 0, dash = 0, safe = 0, shield = 0, heal = 0;
  let pattern = 0, nextPattern = 2;
  const ready = skills.map(() => 0);
  const spots = [[260, 365], [860, 495]];
  function strike(range: number, power: number, crit: number) {
    const hits = (x: number, y: number) => (x - s.x) * face >= -60 && Math.hypot(x - s.x, (y - s.y) * 1.35) <= range + 36;
    const base = stats.atk * power;
    for (const [i, hp] of s.seals.entries()) if (hp && hits(spots[i][0], spots[i][1])) {
      s.seals[i] = Math.max(0, hp - Math.round(base * 1.15));
    }
    if (!hits(s.bossX, s.bossY)) return;
    const mult = Math.random() < crit + stats.critBonus ? stats.critDamageMult : 0.94 + Math.random() * 0.14;
    const damage = Math.round(base * mult * (s.seals.some(Boolean) ? 0.55 : 1));
    s.bossHp = Math.max(0, s.bossHp - Math.max(1, damage));
    if (!s.seals.length && s.bossHp <= max / 2) s.seals = [220, 220];
  }
  function input(m: Record<string, unknown>) {
    if (!s.hp || !s.bossHp || m.run !== s.run) return;
    if (m.facing === 1 || m.facing === -1) face = m.facing;
    if ((m.op === 'move' || m.op === 'dash') && typeof m.x === 'number' && typeof m.y === 'number' && Number.isFinite(m.x) && Number.isFinite(m.y)) {
      destX = clamp(m.x, 55, 1065);
      destY = clamp(m.y, 315, 535);
      if (m.op === 'dash' && s.elapsed >= dash) {
        dash = s.elapsed + 1.4;
        safe = s.elapsed + 0.48;
        move(155);
      }
    } else if (m.op === 'attack' && s.elapsed >= nextHit) {
      nextHit = s.elapsed + 0.28;
      const ranged = ['mage','healer','archer'].includes(p.classId);
      strike(ranged ? 650 : 182, ranged ? 1.1 : 1.15, 0.22);
    } else if (m.op === 'skill' && typeof m.slot === 'number' && Number.isInteger(m.slot)) {
      const skill = skills[m.slot];
      if (!skill || p.level < skill.unlockLevel || ready[m.slot] > s.elapsed || s.mp < skill.mpCost) return;
      s.mp -= skill.mpCost;
      ready[m.slot] = s.elapsed + skill.cooldownSec;
      if (skill.kind === 'heal') s.hp = Math.min(stats.maxHp, s.hp + Math.round(stats.atk * skill.powerMultiplier));
      else if (skill.kind === 'shield') shield = s.elapsed + 3;
      else if (skill.powerMultiplier > 0) strike(skill.range, skill.powerMultiplier, 0.35);
    }
  }
  function move(distance: number) {
    const dx = destX - s.x, dy = destY - s.y;
    const fraction = Math.min(1, distance / (Math.hypot(dx, dy / 0.8) || 1));
    s.x += dx * fraction;
    s.y += dy * fraction;
  }
  function tick(now: number) {
    if (!s.hp || !s.bossHp) return s;
    const elapsed = (now - started) / 1000;
    const dt = clamp(elapsed - s.elapsed, 0, 0.25);
    s.elapsed = elapsed;
    move(dt * 265 * FIELD_RUN_SPEED_MULT);
    s.mp = Math.min(stats.maxMp, s.mp + MP_REGEN_PER_SEC * dt);
    if (companion && elapsed >= heal && s.hp < stats.maxHp * 0.8) {
      heal = elapsed + 7;
      s.hp = Math.min(stats.maxHp, s.hp + Math.round(stats.maxHp * 0.24));
    }
    const dx = s.x - s.bossX, dy = s.y - s.bossY, d = Math.hypot(dx, dy);
    if (!s.zones.length && d > 135) {
      const step = dt * (s.seals.length ? 105 : 78) / d;
      s.bossX += dx * step;
      s.bossY = clamp(s.bossY + dy * step * 0.7, 330, 520);
    }
    if (elapsed >= nextPattern) {
      nextPattern = elapsed + (s.seals.length ? 2.6 : 3.4);
      const kind = (['cone', 'circle', 'cross'] as const)[pattern++ % 3];
      for (let i = 0; i < (kind === 'circle' ? 3 : 1); i++) {
        const timer = kind === 'cone' ? 1.15 : kind === 'circle' ? 1.05 + i * 0.25 : 1.3;
        s.zones.push({ kind, timer, maxTimer: timer, id: pattern + '/' + i, facing: dx > 0 ? 1 : -1,
          x: kind === 'circle' ? clamp(s.x + (i ? Math.random() * 180 - 90 : 0), 90, 1030) : s.bossX,
          y: kind === 'circle' ? clamp(s.y + (i ? Math.random() * 90 - 45 : 0), 325, 525) : s.bossY,
          radius: kind === 'cone' ? 265 : kind === 'circle' ? 95 : 68,
          damage: kind === 'cone' ? 44 : kind === 'circle' ? 36 : 52 });
      }
    }
    s.zones = s.zones.filter(z => {
      z.timer -= dt;
      if (z.timer > 0) return true;
      const x = s.x - z.x, y = s.y - z.y;
      const hit = z.kind === 'circle' ? Math.hypot(x, y / 0.52) <= z.radius :
        z.kind === 'cross' ? Math.abs(x) <= z.radius || Math.abs(y) <= z.radius * 0.65 :
        Math.hypot(x, y * 1.45) <= z.radius && x * z.facing! >= -10 && Math.atan2(Math.abs(y) * 1.45, Math.abs(x)) <= 0.68;
      if (hit && elapsed >= safe) {
        s.hp = Math.max(0, s.hp - Math.round(Math.max(10, z.damage - Math.floor(stats.def * 0.4)) * (elapsed < shield ? 0.5 : 1)));
        safe = elapsed + 0.6;
      }
      return false;
    });
    return s;
  }
  return {
    bossId, owner: p.id, state: s, input, tick,
    restore(kind: 'hp' | 'mp', amount: number) {
      if (s.hp && s.bossHp) s[kind] = Math.min(kind === 'hp' ? stats.maxHp : stats.maxMp, s[kind] + amount);
    },
  };
}

/** Journal the clear and enqueue a durable reward together. A disconnected winner can collect on sign-in. */
export async function finishRaid(db: Database, playId: string, raid: ReturnType<typeof createRaid>) {
  const { state, owner: id, bossId } = raid;
  if (!state.hp || state.bossHp !== 0 || state.elapsed <= 0) return;
  const now = Date.now(), week = getKstWeekKey(now), clearMs = Math.max(1, Math.round(state.elapsed * 1000));
  return db.transaction(async tx => {
    const [me] = await tx.select().from(characters).where(and(eq(characters.id, id), eq(characters.activePlayId, playId),
      isNull(characters.deletedAt))).for('no key update');
    if (!me) return;
    const once = async (source: string) => (await tx.insert(settlements).values({ characterId: id, source }).onConflictDoNothing().returning()).length === 1;
    if (!await once('raid/' + state.run)) return;
    const paid = canClaimWeeklyReward(me.profile.raidRewardWeeks?.[bossId], now) && await once('weekly/' + week + '/' + bossId);
    const drop = rollEquipmentDropForLevel(me.profile.level, true, { forceRarity: RAID_REWARD.gearRarity });
    drop.id = randomUUID();
    await tx.insert(earnedEvents).values({ characterId: id, id: state.run,
      payload: { kind: 'raid', bossId, at: now, drop: paid ? drop : null } });
    await tx.insert(raidRecords).values({ characterId: id, bossId, week, clearMs })
      .onConflictDoUpdate({ target: [raidRecords.characterId, raidRecords.bossId, raidRecords.week],
        set: { clearMs, achievedAt: sql`now()` }, setWhere: sql`${raidRecords.clearMs} > ${clearMs}` });
    return { paid, dismantled: (me.profile.inventory?.length ?? 0) >= BAG_MAX_SLOTS, drop };
  });
}
