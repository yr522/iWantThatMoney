/**
 * What a player may do while a hunt runs in the background (docs/27-background-hunt.md §3-6).
 * The game and the server read this one table: switching an entry to `true` allows it in both.
 *
 * Before allowing the entries marked (sync): they change the character on the server or its fighting strength. The hunt
 * reads gear, skills, food and potion settings from the character at once, but a reward earned while the server replaces
 * the character (mail, farm) would be lost, so `SaveQueue.exclusive` has to merge it first.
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
  mail: false,
  claimReward: false,
  rentInn: false,
  boss: false,
  startHunt: false,
} as const satisfies Record<string, boolean>;

export type GameAction = keyof typeof ALLOWED_WHILE_HUNTING;

export const isAllowedWhileHunting = (action: GameAction): boolean => ALLOWED_WHILE_HUNTING[action];
export const HUNTING_REFUSAL = '전투 중에는 할 수 없어요. 전투를 끝낸 뒤에 해 주세요.';
