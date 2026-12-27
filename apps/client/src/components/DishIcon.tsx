import type { DishId } from '../game/restaurantGame';

export function DishIcon({ id, size = 40 }: { id: DishId; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" fill="none" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    {id === 'food_milk_bread' ? <g transform="rotate(-17 20 20)">
      <path d="M2 23C2 5 38 5 38 23Q38 32 20 32T2 23Z" fill="#ca692a" stroke="#743714"/>
      <path d="M4 21C5 8 33 5 36 21Q32 28 19 28T4 21" fill="#f2a546"/>
      <path d="M8 17Q12 17 14 24Q15 15 11 14M16 12Q21 16 21 22Q23 14 19 11M24 11Q28 15 28 21Q31 15 28 12" fill="#fff2bb" stroke="#ffdc88"/>
    </g> : <g>
      <path d="M4 19Q6 34 20 34T36 19" fill="#ffe8be" stroke="#733c23"/>
      <path d="M6 25Q20 33 34 25" stroke="#4882a1"/>
      <ellipse cx="20" cy="19" rx="16" ry="7.5" fill="#ffbe58" stroke="#733c23"/>
      <path d="M9 18L14 15L17 19L12 22ZM22 20L27 16L31 20L26 23Z" fill="#ef641b" stroke="#c64c13"/>
      <path d="M21 18Q13 16 16 11Q21 11 21 18Q22 11 27 12Q27 17 21 18" fill="#83ac39" stroke="#4f791e"/>
      <path d="M12 10Q9 8 12 5M21 8Q19 6 22 3M29 10Q27 8 29 6" stroke="#c68452"/>
    </g>}
  </svg>;
}
