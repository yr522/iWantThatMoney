import type { GatherNodeState, GatherNodeTier, GatherTimingGrade, MineDropItem, AvatarAppearance, CharacterProfile, EmoteId, FieldPoint, LifeSkillId, PlazaPlayerSnapshot } from '@moratorium/shared';
import { computeCombatPower } from '@moratorium/shared';
import { NPC_POSTS, type TownAction } from './plazaTownLayout';
import type { MineLootReward, MiningHudSnapshot } from './mineController';
import type { FishingHudSnapshot } from './fishingController';
import type { FarmHost } from './farmTypes';
import type { RanchHost } from './ranchTypes';
import type { RanchFeedId } from '@moratorium/shared';
import type { LifeDestination } from './plazaPaths';
import type { OwnedPet, PetColorId, PetSpeciesId } from '@moratorium/shared';
import type { PetOverlayState } from '../components/RanchPetOverlay';
import type { WildPetHud } from './wildPetController';
import type { MinimapView } from './minimap';

/** `auto` follows the clock of the game (dayCycle.ts); the others are held for photos. */
export type LightingMode = 'auto' | 'day' | 'sunset' | 'twilight';
/** The hour each held light stands for. */
export const LIGHTING_HOURS: Record<Exclude<LightingMode, 'auto'>, number> = { day: 13, sunset: 20.9, twilight: 23.5 };

/** A wild-pet message (docs/40-pets.md). Pets inside are still unchecked; the scene checks them. */
export type WildPetEvent =
  | { type: 'sync'; fieldId: string; now: unknown; pets: unknown[] }
  | { type: 'pet'; fieldId: string; now: unknown; pet: unknown }
  | { type: 'tamed'; fieldId: string; petId: string; by: string | null }
  | { type: 'tame_ok'; fieldId: string; wildId: string; pet: OwnedPet }
  | { type: 'refused'; petId: string | null; reason: string };

/** A shared-gathering message in the order the server sent it. */
export type GatherEvent =
  | { type: 'spawn'; fieldId: string; node: GatherNodeState }
  | { type: 'hit'; fieldId: string; hit: { nodeId: string; playerId: string; damage: number; hp: number; maxHp: number; grade: GatherTimingGrade; petAssist?: boolean } }
  | { type: 'break'; fieldId: string; info: { nodeId: string; winnerId: string | null; winnerName: string | null; xWorld: number; zWorld: number } };

/** What was really credited for each drop of a reward, in drop order. */
export type GatherRewardCredit = { credited: number; capped: boolean };

export type NpcDef = PlazaPlayerSnapshot & { lines: string[]; action: TownAction; greet: string };

export interface ServerPositionCorrection {
  placeSeq: number;
  ackSeq: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  reason: string;
}

export const DIALOG_NPC_IDS = new Set<string>(['npc_poko']);

export interface PlazaSceneOptions {
  onEnterLifeField?: (id: LifeDestination) => void;
  /** 기능 NPC·건물·소품 클릭 시 호출. 던전 입장은 onEnterDungeon으로 분리. */
  onTownAction: (action: Exclude<TownAction, 'dungeon'>) => void;
  /** NPC 클릭 시 대화창을 연다. 기능 창은 대화창의 버튼으로 연다. */
  onNpcTalk: (npc: { id: string; name: string; lines: string[]; appearance: AvatarAppearance; action: Exclude<TownAction, 'dungeon'> }) => void;
  profile: CharacterProfile;
  /** This player is a GM: their name says so instead of showing the level icon. */
  gm: boolean;
  /** This player's hunt goes on in the background. */
  fighting: boolean;
  /** Asked before gathering starts; says why when it is not allowed. */
  mayGather: () => boolean;
  onEnterDungeon: () => void;
  onSelectPlayer: (player: PlazaPlayerSnapshot) => void;
  /** Returns the assigned wire move sequence id when transmitted (2.5D mode), else null. */
  onMoveSync: (x: number, y: number, facing: 1 | -1, moving: boolean, placeSeq?: number) => number | null | void;
  /** Takes the player through a floor passage on the server. Absent when playing alone: the scene moves them itself. */
  onFieldWarp?: (warp: string) => void;
  onSunsetStateChange: (active: boolean) => void;
  /** In a rented room of the inn instead of the town. */
  inRoom: boolean;
  /** Came out of the inn just now, so this player appears in front of it. */
  fromInn: boolean;
  onLeaveRoom: () => void;
  /** Scene-bound server transition generation (prevents stale RAF packets after place changes). */
  placeSeq?: number;
  /** Authoritative spawn coordinate in wire units for 2.5D fields. */
  initialSelf?: FieldPoint & { facing?: 1 | -1 };
  /** Called if a 2.5D WebGL context is lost and fails to restore. */
  onContextLost?: () => void;
  /** Mining HUD state (null when the scene closes). */
  onMiningHudChange?: (snapshot: MiningHudSnapshot | null) => void;
  /** Fishing HUD state (null when the scene closes). */
  onFishingHudChange?: (snapshot: FishingHudSnapshot | null) => void;
  /** A mined drop reached the player (granted exactly once; also fired when the scene closes with drops on the ground). */
  onMiningLoot?: (reward: MineLootReward) => { credited: number; capped: boolean } | void;
  onLifeExp?: (skill: LifeSkillId, exp: number) => void;
  onFieldNotice?: (text: string) => void;
  /** Clears a persistent emote (e.g. sitting) on the server when mining stands the player up. */
  onEmoteClear?: () => void;
  /**
   * Shared gathering on the private server: the server owns nodes, damage and loot. Absent when playing alone,
   * where the scene rolls everything itself.
   */
  gather?: {
    selfId: string;
    fish: import('@moratorium/shared').FishTransport;
    beginSwing: (fieldId: string, nodeId: string, first: boolean, show: (center: number) => void) => void;
    sendHit: (fieldId: string, nodeId: string, tapped: boolean) => void;
    /** Our pet's headbutt on the node we gather (docs/40-pets.md). */
    sendPetHit: (fieldId: string, nodeId: string) => void;
    /** The nodes the server told last, for a scene that was built after the message came. */
    initialNodes: (fieldId: string) => GatherNodeState[] | null;
    /** Hits, spawns and breaks that came after that sync but before the scene could show them; handing them over empties the queue. */
    takePendingEvents: (fieldId: string) => GatherEvent[];
  };
  /** Farm wiring for `solaris_farm`: the private-server backend, or (absent) the local demo. */
  farm?: FarmHost;
  /** Ranch wiring for `solaris_ranch`. */
  ranch?: RanchHost;
  /** Wild pets on the private server; absent in the demo, which roams its own. */
  wildPets?: {
    selfId: string;
    sendHold: (fieldId: string, petId: string) => void;
    sendRelease: (fieldId: string) => void;
    sendTame: (fieldId: string, petId: string) => void;
    /** Messages of this field told before the scene was built, oldest first. */
    takePending: (fieldId: string) => WildPetEvent[];
  };
  /** The Z prompt by a wild pet and the rubbing step of taming. */
  onWildPetHudChange?: (hud: WildPetHud | null) => void;
  /** Asked before taming starts; says why when it is not allowed. */
  mayTamePet?: () => boolean;
  /** The demo tamed a wild pet; online the page hears `wild_pet_tame_ok` itself. */
  onDemoPetTamed?: (pet: { species: PetSpeciesId; color: PetColorId }) => void;
  /** The demo's own pet landed a headbutt; it costs fullness. Online the server takes it and sends `pet_sync`. */
  onPetGatherDrain?: () => void;
  /** The demo's player walked this many metres (timid pets); online the server counts. */
  onDemoPetWalk?: (metres: number) => void;
  /** Our pet was stroked to the end. Settles once it is known whether it counted. */
  onPetStroked?: (petId: string) => Promise<void> | void;
  onPetStrokeHudChange?: (petting: PetOverlayState | null) => void;
}

export interface PlazaSceneController {
  init(): Promise<void>;
  destroy(): void;
  resize(width: number, height: number): void;
  setInputPaused(paused: boolean): void;
  syncRemotePlayers(list: PlazaPlayerSnapshot[]): void;
  updateSelfProfile(profile: CharacterProfile): void;
  setSelfFighting(fighting: boolean): void;
  showChatBubble(senderId: string, text: string): void;
  playSelfEmote(emote: EmoteId): EmoteId | null;
  playRemoteEmote(id: string, emote: EmoteId | null): void;
  triggerGiantHandSunset(): void;
  setLightingMode(mode: LightingMode): void;
  setZoom(zoom: number): void;
  captureCanvasDataUrl(): string;
  applyServerPosition(correction: ServerPositionCorrection): void;
  setPlaceSeq(placeSeq: number): void;
  /** Where everybody is right now, for the minimap; null until the place is built. */
  getMinimap(): MinimapView | null;
  triggerMineAction?(): void;
  applyGatherSync?(fieldId: string, nodes: readonly GatherNodeState[]): void;
  /** The next three return false when the scene cannot show the event yet (still building), so the caller keeps it. */
  applyGatherNodeSpawn?(fieldId: string, node: GatherNodeState): boolean;
  applyGatherNodeHit?(fieldId: string, hit: { nodeId: string; playerId: string; damage: number; hp: number; maxHp: number; grade: GatherTimingGrade }): boolean;
  applyGatherNodeBreak?(fieldId: string, info: { nodeId: string; winnerId: string | null; winnerName: string | null; xWorld: number; zWorld: number }): boolean;
  /** Only the drop effects: the loot and EXP were already credited by the app (`credits` says how much of each drop). */
  applyGatherReward?(fieldId: string, reward: { nodeId: string; tier: GatherNodeTier; drops: readonly MineDropItem[]; lifeExp: number }, credits: readonly GatherRewardCredit[]): void;
  cancelMining?(): void;
  triggerFishingAction?(): void;
  cancelFishing?(): void;
  /** Does what the button on the ranch says. */
  triggerRanchDeed?(): void;
  gatherAnimals?(): void;
  dropSack?(): void;
  takeSack?(feed: RanchFeedId): void;
  /** The pat game on the ranch: a pointer move over the overlay, the pointer lifted, and giving up. */
  rubRanchPet?(clientX: number, cssW: number): void;
  liftRanchPet?(): void;
  cancelRanchPet?(): void;
  /** Wild pets: a server message, and the taming overlay's rub, lift and give-up. */
  /** False when this scene has no wild pets of that field, so the page keeps the message for the next one. */
  applyWildPetEvent?(event: WildPetEvent): boolean;
  rubWildPet?(clientX: number, cssW: number): void;
  liftWildPet?(): void;
  cancelWildPet?(): void;
  /** The dock's taming button: same as Z. */
  triggerWildPet?(): void;
  /** A player's pet was fed or stroked (ours or someone else's): it hops for joy. */
  playPetFed?(ownerId: string, stroked?: boolean): void;
  /** The food list of our following pet opened or closed. */
  setPetFoodShown?(shown: boolean): void;
  rubPet?(clientX: number, cssW: number): void;
  liftPet?(): void;
  cancelPetStroke?(): void;
  /** 대화하는 동안 NPC를 정면에서 가까이 비춘다. null이면 원래 카메라로 돌아간다. */
  focusNpc?(npcId: string | null): void;
  triggerTownAction?(action: Exclude<TownAction, 'dungeon'>): void;
  getSelfWirePosition?(): { x: number; z: number; facing: 1 | -1 } | null;
}

export const playerLabel = ({ level, nickname }: { level: number; nickname: string }, gm = false) =>
  `${gm ? '[GM] ' : level <= 4 ? '🌱 ' : level >= 10 ? '👑 ' : ''}Lv.${level} ${nickname}`;

const npcLook = (
  hairStyle: AvatarAppearance['hairStyle'],
  outfit: AvatarAppearance['outfit'],
  weapon: AvatarAppearance['weapon'],
  accessory: AvatarAppearance['accessory'],
  c: [skin: string, hair: string, eye: string, primary: string, secondary: string, accent: string],
): AvatarAppearance => ({
  hairStyle,
  outfit,
  weapon,
  accessory,
  skinColor: c[0],
  hairColor: c[1],
  eyeColor: c[2],
  outfitPrimary: c[3],
  outfitSecondary: c[4],
  accentColor: c[5],
});

/** Shared functional NPC roster used by both 2D Pixi and 2.5D Three.js plazas. */
export const AMBIENT_NPCS: NpcDef[] = [
  {
    id: 'npc_sera', nickname: '안내원 세라', title: '모험가 길드 · 의뢰', classId: 'healer', level: 12,
    ...NPC_POSTS.guide, facing: 1, moving: false, isNpc: true, action: 'quest',
    appearance: npcLook('long_straight', 'healer_robe', 'dawn_staff', 'sun_halo', ['#FFE5D4', '#F3DC9B', '#3B82F6', '#FFFDF7', '#2A4B9B', '#F3C65F']),
    greet: '오늘의 의뢰를 확인해 볼까요?',
    lines: ['빌린 낮의 광장에 오신 걸 환영해요!', '길드 의뢰를 완료하면 보상을 드려요.', '오른쪽 끝 차원문이 잔광 던전 입구예요 ✨'],
  },
  {
    id: 'npc_bron', nickname: '대장장이 브론', title: '대장간 · 장비 강화', classId: 'knight', level: 24,
    ...NPC_POSTS.smith, facing: 1, moving: false, isNpc: true, action: 'enhance',
    appearance: npcLook('short_tousled', 'swordsman_coat', 'iron_longsword', 'none', ['#E8B898', '#5A3A2A', '#B45309', '#8B5E3C', '#3F2A1E', '#F59E0B']),
    greet: '강화석 가져왔나? 모루가 달궈져 있다네.',
    lines: ['쇠는 뜨거울 때 두드려야지!', '강화석만 있으면 장비를 한 단계 올려주지.'],
  },
  {
    id: 'npc_marta', nickname: '잡화상 마르타', title: '잡화점 · 물약/보급', classId: 'healer', level: 15,
    ...NPC_POSTS.grocer, facing: 1, moving: false, isNpc: true, action: 'shop',
    appearance: npcLook('layered_bob', 'healer_robe', 'dawn_staff', 'dawn_scarf', ['#FFE2CC', '#B5653A', '#16A34A', '#FFF7E8', '#4F7A4A', '#F3C65F']),
    greet: '물약 챙겼어요? 던전 가기 전엔 꼭!',
    lines: ['물약은 넉넉히! 던전은 기다려주지 않아요.', '오늘 들어온 물약, 신선해요~'],
  },
  {
    id: 'npc_rumi', nickname: '재봉사 루미', title: '의상 공방 · 옷장', classId: 'mage', level: 18,
    ...NPC_POSTS.tailor, facing: -1, moving: false, isNpc: true, action: 'wardrobe',
    appearance: npcLook('high_ponytail', 'starlight_dress', 'star_grimoire', 'blue_ribbon', ['#FFF0E6', '#D96B8A', '#10B981', '#F8FAFC', '#7C5BBF', '#F3C65F']),
    greet: '어떤 모습으로 꾸며볼까요?',
    lines: ['헤어·눈·의상 색은 언제든 바꿀 수 있어요!', '태양의 광륜 헤일로가 요즘 제일 인기예요 💛'],
  },
  {
    id: 'npc_mona', nickname: '여관주인 모나', title: '낮잠 여관 · 방 빌리기', classId: 'healer', level: 14,
    ...NPC_POSTS.innkeeper, facing: -1, moving: false, isNpc: true, action: 'inn',
    appearance: npcLook('layered_bob', 'healer_robe', 'dawn_staff', 'blue_ribbon', ['#FFE5D4', '#7A5138', '#3B5998', '#F2E6CC', '#7C5BBF', '#F3C65F']),
    greet: '어서 와요. 빈방 있는지 볼까요?',
    lines: ['친구들이랑 조용히 쉬다 가요.', '방은 하루에 한 번, 세 시간까지 빌려드려요.'],
  },
  {
    id: 'npc_timo', nickname: '행상인 티모', title: '행상 노점 · 거래/판매', classId: 'archer', level: 16,
    ...NPC_POSTS.peddler, facing: -1, moving: false, isNpc: true, action: 'market',
    appearance: npcLook('short_tousled', 'crimson_duelist', 'azure_blade', 'dawn_scarf', ['#F5CDB0', '#E2A54A', '#0EA5E9', '#7A2E2E', '#F2E6CC', '#F3C65F']),
    greet: '전리품 정리하러 왔지? 값 쳐줄게!',
    lines: ['던전에서 막 돌아왔어? 쓸 만한 거 있으면 보여줘!', '골라 골라~ 오늘만 이 가격!'],
  },
  {
    id: 'npc_poko', nickname: '집배원 포코', title: '우편함 · 우편/보상', classId: 'mage', level: 8,
    ...NPC_POSTS.courier, facing: 1, moving: false, isNpc: true, action: 'mail',
    appearance: npcLook('layered_bob', 'mage_cloak', 'star_grimoire', 'blue_ribbon', ['#FFE9D6', '#3B5998', '#F59E0B', '#3B5998', '#F2E6CC', '#F3C65F']),
    greet: '우편 왔어요! 자리를 비운 동안 모인 보상도요.',
    lines: ['편지 배달 왔습니다~!', '자리를 비운 동안 쌓인 보상은 우편으로 받아요.'],
  },
  {
    id: 'npc_valen', nickname: '기사단장 발렌', title: '잔광 수호자 · 보스 레이드', classId: 'knight', level: 30,
    ...NPC_POSTS.commander, facing: -1, moving: false, isNpc: true, action: 'bossRaid',
    appearance: npcLook('short_tousled', 'dawn_paladin', 'sunburst_greatsword', 'royal_cape', ['#F8D2BA', '#2C334D', '#F59E0B', '#F5F7FB', '#27293D', '#E8A838']),
    greet: '동료를 모아 독촉관을 토벌하러 가겠나?',
    lines: ['저 거대한 손이 또 해를 앗아가려 하고 있군...', '독촉관 루브릭을 쓰러뜨리고 세계의 낮을 되찾아주게!'],
  },
];
/** People who live in one of the life fields; the field's map says where they stand. */
export const FIELD_NPCS: NpcDef[] = [
  {
    id: 'npc_haru', nickname: '목장지기 하루', title: '구름마루 목장 · 가축/생산물', classId: 'archer', level: 17,
    x: 0, y: 0, facing: 1, moving: false, isNpc: true, action: 'ranch',
    appearance: npcLook('layered_bob', 'knight_tunic', 'star_grimoire', 'dawn_scarf', ['#F3CDAE', '#8A5A34', '#4F7A4A', '#6F8F5A', '#F2E6CC', '#C9803A']),
    greet: '어서 와! 오늘도 다들 배가 고프대.',
    lines: ['먹이통은 누가 채워도 모두가 먹어.', '말풍선이 뜬 아이는 남의 동물이라도 한번 봐 줘.', '흩어진 동물은 울타리 안에서 부르면 와.'],
  },
];
for (const npc of [...AMBIENT_NPCS, ...FIELD_NPCS]) npc.combatPower = computeCombatPower(npc);
