/** Someone a healing skill can reach: the caster, or one of their party. */
export interface PartyMember {
  readonly id: string;
  readonly hp: number;
  readonly maxHp: number;
  /** on the floor, now */
  at(): { x: number; y: number };
  heal(amount: number): void;
}

/** Who needs a heal most: the smallest share of their own health left. The fallen are passed over; the first of equals wins. */
export function weakestMember(members: readonly PartyMember[]): PartyMember | null {
  let weakest: PartyMember | null = null;
  for (const m of members) {
    if (m.hp <= 0) continue;
    if (!weakest || m.hp / m.maxHp < weakest.hp / weakest.maxHp) weakest = m;
  }
  return weakest;
}
