/**
 * What a player may do while a hunt runs in the background (docs/27-background-hunt.md §3-6).
 * The game and the server read this one table: switching an entry to `true` allows it in both.
 *
 * `claimMail` safely merges server-claimed items onto the live hunting profile (`mergeClaimedMail`).
 * Before allowing the entries marked (sync): they change the character on the server or its fighting strength. The hunt
 * reads gear, skills, food and potion settings from the character at once, but a reward earned while the server replaces
 * the character (farm, ranch, sendMail) would be lost, so `SaveQueue.exclusive` has to merge it first.
 */
export const ALLOWED_WHILE_HUNTING = {
  move: true,
  chat: true,
  emote: true,
  changeField: true,
  changeChannel: true,
  enterInn: true,
  bookmark: true,
  reportOrBlock: true,
  /** Taming, renaming or letting go of a pet: its own table, never the character the hunt reads (docs/40-pets.md). */
  pet: true,

  equip: false,
  enhance: false,
  dismantle: false,
  sellGear: false,
  changeLook: false,
  editProfile: false,
  changeSkills: false,
  advanceClass: false,
  changeHuntSettings: false,
  useFood: false,
  craft: false,
  shop: false,
  gather: false,
  /** (sync) */
  farm: false,
  /** (sync) */
  ranch: false,
  claimMail: true,
  /** (sync) */
  sendMail: false,
  claimReward: true,
  rentInn: false,
  boss: false,
  startHunt: false,
} as const satisfies Record<string, boolean>;

export type GameAction = keyof typeof ALLOWED_WHILE_HUNTING;

export const isAllowedWhileHunting = (action: GameAction): boolean => ALLOWED_WHILE_HUNTING[action];
export const HUNTING_REFUSAL = '전투 중에는 할 수 없어요. 전투를 끝낸 뒤에 해 주세요.';

/**
 * One hunt lasts at most this long from its start, wall-clock: with the tab open, closed, or fought by the server
 * (docs/27-background-hunt.md §3-7). The game and the server both end it here.
 */
export const MAX_HUNT_DURATION_SEC = 12 * 3600;
export const MAX_HUNT_DURATION_MS = MAX_HUNT_DURATION_SEC * 1000;
export const HUNT_TIME_LIMIT_NOTICE = '12시간 자동전투 한도에 도달해 전투가 종료되었어요. 보상을 확인한 뒤 다시 전투를 시작해 주세요.';
