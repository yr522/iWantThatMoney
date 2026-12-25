/** Where the fight's flat coordinates (px, `y` = depth on the road) lie in the 3D scene (metres). */
import { ARENA_W, ROAD_BOTTOM_Y, ROAD_TOP_Y } from '@moratorium/shared';

export const PX = 1 / 45;
export const ORIGIN_X = ARENA_W / 2;
export const ORIGIN_Y = (ROAD_TOP_Y + ROAD_BOTTOM_Y) / 2;
/** The fight measures depth squashed by this much. */
export const DEPTH = 1.35;

export const toX = (x: number) => (x - ORIGIN_X) * PX;
export const toZ = (groundY: number) => (groundY - ORIGIN_Y) * PX * DEPTH;
