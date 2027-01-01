import { GROUND_DEPTH_RATIO } from '@moratorium/shared';

/**
 * 마법사, last of the basic combo: an orb that flies straight until an enemy ahead is close to it, then bends after that
 * enemy for a short way and goes out. Numbers are provisional.
 */
export const SEEKER = {
  /** how close to the orb an enemy has to be, body aside */
  sight: 130,
  /** how far it follows once it has seen one */
  chase: 210,
  /** radians a second; it turns harder the longer it follows, so that it cannot circle around its enemy */
  turn: 5,
  turnGain: 26,
};

export interface SeekerState {
  preyId: string | null;
  /** how far, and how long, it has followed */
  chased: number;
  sec: number;
}

export const newSeeker = (preyId: string | null = null): SeekerState => ({ preyId, chased: 0, sec: 0 });

interface Flying { x: number; groundY: number; vx: number; groundVy: number }
interface Prey { id: string; x: number; y: number; bodyRadius: number }

/** Turns the orb for this frame. False when it has followed far enough and goes out. */
export function steerSeeker(orb: Flying, state: SeekerState, enemies: readonly Prey[], dt: number): boolean {
  const vz = orb.groundVy * GROUND_DEPTH_RATIO;
  const speed = Math.hypot(orb.vx, vz);
  const to = (e: Prey) => ({ x: e.x - orb.x, z: (e.y - orb.groundY) * GROUND_DEPTH_RATIO });
  let prey = enemies.find((e) => e.id === state.preyId);
  if (!prey) {
    let nearest = Infinity;
    for (const e of enemies) {
      const { x, z } = to(e);
      const away = Math.hypot(x, z) - e.bodyRadius;
      // what it has flown past is no longer ahead
      if (away > SEEKER.sight || away >= nearest || x * orb.vx + z * vz <= 0) continue;
      nearest = away;
      prey = e;
    }
    if (!prey) return true;
    state.preyId = prey.id;
  }
  state.sec += dt;
  state.chased += speed * dt;
  const { x, z } = to(prey);
  const now = Math.atan2(vz, orb.vx);
  const off = Math.atan2(Math.sin(Math.atan2(z, x) - now), Math.cos(Math.atan2(z, x) - now));
  const most = (SEEKER.turn + SEEKER.turnGain * state.sec) * dt;
  const way = now + Math.max(-most, Math.min(most, off));
  orb.vx = Math.cos(way) * speed;
  orb.groundVy = (Math.sin(way) * speed) / GROUND_DEPTH_RATIO;
  return state.chased < SEEKER.chase;
}
