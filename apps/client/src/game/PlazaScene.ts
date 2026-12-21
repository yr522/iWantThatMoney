import * as PIXI from 'pixi.js';
import type { AvatarAppearance, CharacterProfile, EmoteId, PlazaPlayerSnapshot } from '@moratorium/shared';
import { computeCombatPower } from '@moratorium/shared';
import { bakeAvatarCanvas } from './avatarRenderer';
import { audioManager } from './audioManager';
import { computeClampedCameraX } from './viewport';
import { HeartWaveFx } from './heartWaveFx';
import { createTownAtmosphereFilter, type TownAtmosphereHandle } from './townAtmosphereFilter';
import {
  INN_FRONT,
  INN_ROOM_DOOR,
  INN_ROOM_MAP,
  INN_ROOM_PICTURE,
  NPC_POSTS,
  PLAZA_BACK_LINE_Y,
  PLAZA_PORTAL,
  PLAZA_WORLD_WIDTH,
  TOWN_MAP,
  TOWN_PROPS,
  TOWN_TEXTURES,
  type PlaceMap,
  type TownAction,
  type TownTextureKey,
} from './plazaTownLayout';

export type LightingMode = 'day' | 'sunset' | 'twilight';

interface AvatarActor {
  id: string;
  container: PIXI.Container;
  sprite: PIXI.Sprite;
  nameEl: HTMLDivElement;
  bubbleEl: HTMLDivElement;
  bubbleTimer: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  moving: boolean;
  emote: EmoteId | null;
  emoteTimer: number;
  /** Seconds since the current emote started. */
  emoteElapsed: number;
  appearanceKey: string;
  appearance: AvatarAppearance;
  animTimer: number;
  frame: number;
  isNpc?: boolean;
  npcHomeX?: number;
  npcLineTimer?: number;
  npcLines?: string[];
  npcAction?: TownAction;
  npcGreet?: string;
  textures: Record<string, PIXI.Texture>;
  isCustomSprite?: boolean;
  heartFx?: HeartWaveFx;
  baseScale?: number;
}

const WORLD_WIDTH = PLAZA_WORLD_WIDTH;
/** 하트 파동의 중심(발 기준 y): 커스텀 스탠딩 / 기본 픽셀 아바타 */
const CUSTOM_CHEST_Y = -118;
const PIXEL_CHEST_Y = -52;

const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

/** 유저 원화 (assets/sprites/user-temp). 모두 같은 캔버스 크기와 발 위치로 그려져 있다. */
const CUSTOM_SPRITES = {
  idle: 'new_idle_woman',
  walk1: 'walk1_woman',
  walk2: 'walk2_woman',
  walk3: 'walk3_woman',
  heart: 'heart_woman',
  hello1: 'new_hello1_woman',
  hello2: 'new_hello2_woman',
  hello3: 'new_hello3_woman',
  sit: 'new_sit_woman',
} as const;
type CustomSpriteId = keyof typeof CUSTOM_SPRITES;

/** 감정표현별 원화 프레임. 여기 없는 감정표현은 기본 자세를 유지한다. 인사는 1-2-3-2-1로 왕복한다. */
const CUSTOM_EMOTES: Partial<Record<EmoteId, { frames: CustomSpriteId[]; fps: number }>> = {
  wave: { frames: ['hello1', 'hello2', 'hello3', 'hello2'], fps: 8 },
  heart: { frames: ['heart'], fps: 1 },
  sit: { frames: ['sit'], fps: 1 },
};

/** 앉기는 움직이거나 다른 감정표현을 할 때까지 유지하고, 나머지는 잠깐 보여 준다. */
const EMOTE_SEC = 4.2;
const emoteDuration = (emote: EmoteId) => (emote === 'sit' ? Infinity : EMOTE_SEC);

/** 발에서 말풍선까지의 높이 */
const BUBBLE_HEIGHT = 168;
const CUSTOM_SIT_BUBBLE_HEIGHT = 96;

type NpcDef = PlazaPlayerSnapshot & { lines: string[]; action: TownAction; greet: string };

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

/**
 * 기능 NPC. 각자 자기 건물/소품 앞(NPC_POSTS)에 서 있고, 클릭하면 인사말과 함께 해당 기능 창을 연다.
 * title = 이름표 아래 기능 라벨.
 */
const AMBIENT_NPCS: NpcDef[] = [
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
    id: 'npc_timo', nickname: '행상인 티모', title: '행상 노점 · 거래/판매', classId: 'swordsman', level: 16,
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
for (const npc of AMBIENT_NPCS) npc.combatPower = computeCombatPower(npc);

/** 대화창을 쓰는 NPC. 임시로 우체부(집배원 포코)만 켠다. */
const DIALOG_NPC_IDS = new Set<string>(['npc_poko']);

export interface PlazaSceneOptions {
  /** 기능 NPC·건물·소품 클릭 시 호출. 던전 입장은 onEnterDungeon으로 분리. */
  onTownAction: (action: Exclude<TownAction, 'dungeon'>) => void;
  /** NPC 클릭 시 대화창을 연다. 기능 창은 대화창의 버튼으로 연다. */
  onNpcTalk: (npc: { id: string; name: string; lines: string[]; appearance: AvatarAppearance; action: Exclude<TownAction, 'dungeon'> }) => void;
  profile: CharacterProfile;
  onEnterDungeon: () => void;
  onSelectPlayer: (player: PlazaPlayerSnapshot) => void;
  onMoveSync: (x: number, y: number, facing: 1 | -1, moving: boolean) => void;
  onSunsetStateChange: (active: boolean) => void;
  /** In a rented room of the inn instead of the town. */
  inRoom: boolean;
  /** Came out of the inn just now, so this player appears in front of it. */
  fromInn: boolean;
  onLeaveRoom: () => void;
}

const playerLabel = ({ level, nickname }: { level: number; nickname: string }) =>
  `${level <= 4 ? '🌱 ' : level >= 10 ? '👑 ' : ''}Lv.${level} ${nickname}`;

export class PlazaScene {
  private app: PIXI.Application;
  private opts: PlazaSceneOptions;
  private map: PlaceMap;
  private root = new PIXI.Container();
  private skyLayer = new PIXI.Container();
  private skyBg = new PIXI.Graphics();
  private sunContainer = new PIXI.Container();
  private giantHand = new PIXI.Graphics();
  private mountainSprite: PIXI.Sprite | null = null;
  private worldLayer = new PIXI.Container();
  private actorLayer = new PIXI.Container();
  private tintOverlay = new PIXI.Graphics();
  private portalGlow = new PIXI.Graphics();
  private frontLayer: PIXI.Container | null = null;
  private townFx: TownAtmosphereHandle | null = null;
  private fxTime = 0;

  private actors = new Map<string, AvatarActor>();
  private actorSnapshots = new Map<string, PlazaPlayerSnapshot>();
  /** Peers whose actor failed to build; logged once each so a bad snapshot doesn't flood the console. */
  private renderFailedIds = new Set<string>();
  private blockedIds = new Set<string>();
  private overlayEl: HTMLDivElement | null = null;
  private selfActor!: AvatarActor;
  private keys = new Set<string>();
  private clickTarget: { x: number; y: number } | null = null;
  private inputPaused = false;
  /** Unset until the first frame, so the view starts at the player. */
  private cameraX: number | null = null;
  private syncTimer = 0;
  private portalPulse = 0;

  // Giant Hand Sunset Event state
  private sunsetActive = false;
  private sunsetElapsed = 0;
  private manualLighting: LightingMode = 'day';
  private zoomLevel = 1;

  private userTempTextures: Record<CustomSpriteId, PIXI.Texture> | null = null;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;

  constructor(app: PIXI.Application, opts: PlazaSceneOptions) {
    this.app = app;
    this.opts = opts;
    this.map = opts.inRoom ? INN_ROOM_MAP : TOWN_MAP;
    this.blockedIds = new Set(opts.profile.blockedIds ?? []);
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
  }

  public async init() {
    this.app.stage.addChild(this.root);
    this.root.addChild(this.skyLayer);
    this.root.addChild(this.worldLayer);
    this.worldLayer.addChild(this.actorLayer);
    this.root.addChild(this.tintOverlay);
    if (!this.opts.inRoom) {
      try {
        this.townFx = createTownAtmosphereFilter();
        this.root.filters = [this.townFx.filter];
      } catch (err) {
        // 셰이더 컴파일 실패 시에도 마을은 정상 표시
        console.warn('[plaza] town atmosphere filter disabled', err);
        this.townFx = null;
      }
    }

    // Native HTML/DOM overlay for crisp, zero-VRAM-overhead name tags & speech bubbles
    const host = this.app.canvas.parentElement;
    if (host) {
      const overlay = document.createElement('div');
      overlay.setAttribute('data-plaza-text-overlay', 'true');
      overlay.style.cssText =
        'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:10;user-select:none;';
      host.appendChild(overlay);
      this.overlayEl = overlay;
    }

    if (this.opts.inRoom) {
      await this.buildRoom();
    } else {
      this.buildSkyAndSun();
      await this.buildParallaxAndPlaza();
    }
    await this.loadUserTempSprites();
    this.buildSelfActor(this.opts.profile);
    if (!this.opts.inRoom) AMBIENT_NPCS.forEach((npc) => this.upsertActor(npc));

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);

    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;
    this.app.stage.on('pointerdown', (ev) => {
      if (this.inputPaused) return;
      const local = this.worldLayer.toLocal(ev.global);
      // 차원문 텍스처가 없을 때도 입장 가능하도록 좌표 판정 유지
      if (!this.opts.inRoom && Math.hypot(local.x - PLAZA_PORTAL.x, local.y - (PLAZA_PORTAL.y - 110)) < PLAZA_PORTAL.radius) {
        this.opts.onEnterDungeon();
        return;
      }
      this.clickTarget = this.walkable(local.x, local.y);
    });

    this.app.ticker.add(this.update, this);
  }

  private walkable(x: number, y: number) {
    const { left, right, top, bottom } = this.map.walk;
    return { x: Math.max(left, Math.min(right, x)), y: Math.max(top, Math.min(bottom, y)) };
  }

  private async buildRoom() {
    try {
      const picture = new PIXI.Sprite(await PIXI.Assets.load<PIXI.Texture>(INN_ROOM_PICTURE.src));
      picture.y = INN_ROOM_PICTURE.y;
      picture.setSize(this.map.width, INN_ROOM_PICTURE.height);
      this.worldLayer.addChildAt(picture, 0);
    } catch {
      console.warn('[plaza] missing inn room picture');
      const wall = new PIXI.Graphics()
        .rect(0, -60, this.map.width, PLAZA_BACK_LINE_Y + 60).fill(0xe7dcc6)
        .rect(0, PLAZA_BACK_LINE_Y, this.map.width, 320).fill(0x8b6a4c);
      this.worldLayer.addChildAt(wall, 0);
    }
    const door = new PIXI.Container();
    door.position.set(INN_ROOM_DOOR.x, INN_ROOM_DOOR.y);
    door.hitArea = new PIXI.Rectangle(-INN_ROOM_DOOR.width / 2, -INN_ROOM_DOOR.height, INN_ROOM_DOOR.width, INN_ROOM_DOOR.height);
    door.eventMode = 'static';
    door.cursor = 'pointer';
    door.on('pointerdown', (e) => {
      if (this.inputPaused) return;
      e.stopPropagation();
      this.opts.onLeaveRoom();
    });
    this.worldLayer.addChildAt(door, 1);
  }

  private buildSkyAndSun() {
    this.skyLayer.addChild(this.skyBg);

    // Glowing Sun disc
    const sunG = new PIXI.Graphics();
    sunG.circle(0, 0, 76).fill({ color: 0xffe8a3, alpha: 0.25 });
    sunG.circle(0, 0, 50).fill({ color: 0xfff3c4, alpha: 0.55 });
    sunG.circle(0, 0, 34).fill({ color: 0xfffbeb, alpha: 0.98 });
    this.sunContainer.addChild(sunG);
    this.sunContainer.position.set(520, 128);
    this.skyLayer.addChild(this.sunContainer);

    // Colossal Shadow-Gold Hand (placed above mountain parallax inside root so fingers are never occluded!)
    this.drawGiantHand(this.giantHand);
    this.giantHand.position.set(520, -340);
    this.giantHand.alpha = 0;
    this.root.addChildAt(this.giantHand, 1);
  }

  private drawGiantHand(g: PIXI.Graphics) {
    g.clear();
    // Ethereal dark-indigo forearm descending from sky
    g.rect(-46, -260, 92, 200).fill({ color: 0x16192c, alpha: 0.92 });
    g.rect(-42, -260, 84, 200).stroke({ color: 0xd8a84a, width: 2, alpha: 0.55 });
    // Palm
    g.roundRect(-62, -75, 124, 90, 28).fill({ color: 0x181b30, alpha: 0.96 });
    g.roundRect(-62, -75, 124, 90, 28).stroke({ color: 0xf0c050, width: 2.5, alpha: 0.7 });
    // Golden constellation sigil on back of hand
    g.circle(0, -30, 18).stroke({ color: 0xf6d365, width: 2, alpha: 0.85 });
    g.moveTo(0, -52).lineTo(0, -8).stroke({ color: 0xf6d365, width: 1.5, alpha: 0.85 });
    g.moveTo(-22, -30).lineTo(22, -30).stroke({ color: 0xf6d365, width: 1.5, alpha: 0.85 });

    // 5 elongated eerie fingers reaching down to grasp the sun
    const fingers = [
      { x: -56, y: 6, w: 18, h: 68, rot: 0.22 },
      { x: -30, y: 12, w: 19, h: 86, rot: 0.08 },
      { x: -4, y: 14, w: 20, h: 94, rot: 0 },
      { x: 22, y: 10, w: 19, h: 84, rot: -0.09 },
      { x: 46, y: 2, w: 18, h: 62, rot: -0.24 },
    ];
    for (const f of fingers) {
      g.roundRect(f.x - f.w / 2, f.y, f.w, f.h, 8).fill({ color: 0x141728, alpha: 0.96 });
      g.roundRect(f.x - f.w / 2, f.y, f.w, f.h, 8).stroke({ color: 0xe6b856, width: 1.5, alpha: 0.65 });
    }
  }

  /** 텍스처 로드 실패 시 null — 누락 에셋 하나가 마을 전체 빌드를 막지 않게 한다. */
  private async loadTownTexture(key: TownTextureKey): Promise<PIXI.Texture | null> {
    try {
      const tex = await PIXI.Assets.load<PIXI.Texture>(TOWN_TEXTURES[key]);
      tex.source.scaleMode = 'nearest';
      return tex;
    } catch {
      console.warn(`[plaza] missing town texture: ${key}`);
      return null;
    }
  }

  private async buildParallaxAndPlaza() {
    const keys = Object.keys(TOWN_TEXTURES) as TownTextureKey[];
    const loaded = await Promise.all(keys.map((k) => this.loadTownTexture(k)));
    const tex = new Map<TownTextureKey, PIXI.Texture>();
    keys.forEach((k, i) => {
      const t = loaded[i];
      if (t) tex.set(k, t);
    });

    // 원경(산·성채 실루엣, 하늘은 투명) — 화면 기준 패럴랙스. 하늘/노을은 기존 절차적 하늘이 담당.
    const backdrop = tex.get('backdrop');
    if (backdrop) {
      const spr = new PIXI.Sprite(backdrop);
      spr.alpha = 0.95;
      this.mountainSprite = spr;
      this.skyLayer.addChildAt(spr, 1);
    }

    // 바닥: 광장 석판 타일(반복). 뒷벽 기준선부터 월드 하단까지.
    const floorTex = tex.get('floor');
    const floorH = 640 + 120 - PLAZA_BACK_LINE_Y;
    if (floorTex) {
      const tileScale = 230 / floorTex.height; // 판석 크기를 캐릭터 발 폭 대비 2~3배로
      const floor = new PIXI.TilingSprite({ texture: floorTex, width: WORLD_WIDTH, height: floorH });
      floor.tileScale.set(tileScale);
      floor.y = PLAZA_BACK_LINE_Y - 4;
      this.worldLayer.addChildAt(floor, 0);
    } else {
      const g = new PIXI.Graphics().rect(0, PLAZA_BACK_LINE_Y - 4, WORLD_WIDTH, floorH).fill(0xe7dcc6);
      this.worldLayer.addChildAt(g, 0);
    }

    // 뒷벽 그늘 띠 — 건물 발밑을 바닥에 붙여 보이게 하는 접지 그림자.
    const contact = new PIXI.Graphics();
    contact.rect(0, PLAZA_BACK_LINE_Y - 2, WORLD_WIDTH, 14).fill({ color: 0x3b5998, alpha: 0.16 });
    contact.rect(0, PLAZA_BACK_LINE_Y + 12, WORLD_WIDTH, 10).fill({ color: 0x3b5998, alpha: 0.06 });
    this.worldLayer.addChildAt(contact, 1);

    const backLayer = new PIXI.Container();
    this.worldLayer.addChildAt(backLayer, 2);
    this.frontLayer = new PIXI.Container();
    this.worldLayer.addChild(this.frontLayer);

    for (const p of TOWN_PROPS) {
      const t = tex.get(p.tex);
      if (!t) continue;
      const spr = new PIXI.Sprite(t);
      spr.anchor.set(0.5, 1);
      const s = p.h / t.height;
      spr.scale.set(p.flip ? -s : s, s);
      spr.position.set(p.x, p.y);
      if (p.layer === 'back') backLayer.addChild(spr);
      else if (p.layer === 'front') {
        spr.tint = 0xc9cfdc; // 근경은 살짝 어둡고 차갑게 → 깊이감
        this.frontLayer.addChild(spr);
      } else {
        spr.zIndex = Math.round(p.y);
        this.actorLayer.addChild(spr);
      }
      if (p.action) this.bindPropAction(spr, p.action);
      if (p.action === 'postbox') {
        const label = new PIXI.Text({ text: '✉ 우체통', style: {
          fontFamily: 'Pretendard, sans-serif', fontSize: 17, fontWeight: 'bold',
          fill: 0xffebbb, stroke: { color: 0x251c34, width: 4 },
        } });
        label.anchor.set(0.5, 1);
        label.position.set(p.x, p.y - p.h);
        label.zIndex = p.y + 1;
        // Keep the mailbox clickable above the courier's overlapping sprite bounds.
        label.hitArea = new PIXI.Rectangle(-31, -24, 62, p.h + 24);
        this.frontLayer.addChild(label);
        this.bindPropAction(label, p.action);
      }
    }

    // 차원문 맥동 글로우 (차원문 아치 안쪽)
    this.portalGlow.position.set(PLAZA_PORTAL.x, PLAZA_PORTAL.y - 120);
    this.portalGlow.blendMode = 'add';
    backLayer.addChild(this.portalGlow);

    const portalLabel = new PIXI.Text({
      text: '⚔️ 잔광 던전 입장',
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 14,
        fontWeight: '700',
        fill: '#FFF8E7',
        stroke: { color: '#1E2944', width: 4 },
      },
    });
    portalLabel.anchor.set(0.5);
    portalLabel.position.set(PLAZA_PORTAL.x, PLAZA_PORTAL.y - 285);
    backLayer.addChild(portalLabel);
  }

  private bindPropAction(target: PIXI.Container, action: TownAction) {
    target.eventMode = 'static';
    target.cursor = 'pointer';
    target.on('pointerdown', (e) => {
      if (this.inputPaused) return;
      e.stopPropagation();
      this.runTownAction(action);
    });
  }

  /** 대화창 버튼에서 NPC의 기능 창을 연다. */
  public triggerTownAction(action: TownAction) {
    this.runTownAction(action);
  }

  private runTownAction(action: TownAction) {
    if (action === 'dungeon') this.opts.onEnterDungeon();
    else this.opts.onTownAction(action);
  }

  private async loadUserTempSprites() {
    try {
      const ids = Object.keys(CUSTOM_SPRITES) as CustomSpriteId[];
      const loaded = await Promise.all(
        ids.map((id) => PIXI.Assets.load<PIXI.Texture>(`./assets/sprites/user-temp/${CUSTOM_SPRITES[id]}.png`)),
      );
      for (const tex of loaded) {
        tex.source.scaleMode = 'linear';
        tex.source.autoGenerateMipmaps = true;
      }
      this.userTempTextures = Object.fromEntries(ids.map((id, i) => [id, loaded[i]])) as Record<CustomSpriteId, PIXI.Texture>;
    } catch {
      this.userTempTextures = null;
    }
  }

  private buildTexturesForAppearance(appearance: AvatarAppearance): Record<string, PIXI.Texture> {
    const map: Record<string, PIXI.Texture> = {};
    const makeTex = (key: string, state: 'idle' | 'walk' | 'emote', frame: number, emote: EmoteId | null = null) => {
      const c = bakeAvatarCanvas(appearance, state, frame, emote);
      const tex = PIXI.Texture.from(c);
      tex.source.scaleMode = 'nearest';
      map[key] = tex;
    };
    makeTex('idle_0', 'idle', 0);
    makeTex('idle_1', 'idle', 1);
    for (let f = 0; f < 4; f++) makeTex(`walk_${f}`, 'walk', f);
    (['wave', 'heart', 'cheer', 'sit'] as EmoteId[]).forEach((em) => {
      makeTex(`emote_${em}_0`, 'emote', 0, em);
      makeTex(`emote_${em}_1`, 'emote', 1, em);
    });
    return map;
  }

  private createActor(
    snapshot: PlazaPlayerSnapshot & { lines?: string[]; action?: TownAction; greet?: string },
  ): AvatarActor {
    const container = new PIXI.Container();
    // 플레이어는 모두 유저 원화, NPC는 도트로 그린다. 원화를 못 불러오면 도트로 대신한다.
    const isCustom = !snapshot.isNpc && this.userTempTextures !== null;
    const textures: Record<string, PIXI.Texture> = isCustom
      ? {
          idle_0: this.userTempTextures!.idle,
          idle_1: this.userTempTextures!.idle,
          // Ping-pong walk cycle: 1 -> 2 -> 3 -> 2 -> 1 ...
          walk_0: this.userTempTextures!.walk1,
          walk_1: this.userTempTextures!.walk2,
          walk_2: this.userTempTextures!.walk3,
          walk_3: this.userTempTextures!.walk2,
        }
      : this.buildTexturesForAppearance(snapshot.appearance);
    const baseScale = isCustom ? 0.25 : 1.65;
    const sprite = new PIXI.Sprite(textures['idle_0']);
    sprite.anchor.set(0.5, isCustom ? 0.92 : 0.94);

    sprite.scale.set(baseScale);

    const nameEl = document.createElement('div');
    nameEl.textContent = snapshot.isNpc
      ? `${snapshot.nickname}${snapshot.title ? `\n${snapshot.title}` : ''}`
      : playerLabel(snapshot);
    nameEl.style.cssText = [
      'position:absolute',
      'left:0',
      'top:0',
      'font-family:var(--font-editorial)',
      'font-size:13px',
      'font-weight:700',
      'line-height:1.2',
      'white-space:nowrap',
      `color:${snapshot.isNpc ? '#FFF3C4' : '#FFFFFF'}`,
      'text-shadow:0 1px 3px rgba(30,41,68,0.95),1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944',
      'will-change:transform',
      'visibility:hidden',
    ].join(';');
    if (snapshot.isNpc) {
      // 2줄 이름표: 이름 + 기능 라벨
      nameEl.style.whiteSpace = 'pre';
      nameEl.style.textAlign = 'center';
    }

    // Clickable avatar -> opens OC Profile Card!
    if (snapshot.id !== this.opts.profile.id) {
      sprite.eventMode = 'static';
      sprite.cursor = 'pointer';
      sprite.on('pointerdown', (e) => {
        e.stopPropagation();
        if (this.inputPaused) return;
        const npc = this.actors.get(snapshot.id);
        if (npc?.isNpc && npc.npcAction) {
          npc.npcLineTimer = 10;
          // 대화창은 아직 임시라서 우체부에게만 적용한다. 나머지 NPC는 기존처럼 말풍선 + 기능 창.
          if (npc.npcAction === 'dungeon' || !DIALOG_NPC_IDS.has(npc.id)) {
            if (npc.npcGreet) this.showChatBubble(npc.id, npc.npcGreet);
            this.runTownAction(npc.npcAction);
            return;
          }
          const snap = this.actorSnapshots.get(npc.id) ?? snapshot;
          this.opts.onNpcTalk({
            id: npc.id,
            name: snap.nickname,
            lines: [npc.npcGreet, ...(npc.npcLines ?? []).slice(0, 2)].filter((l): l is string => Boolean(l)),
            appearance: npc.appearance,
            action: npc.npcAction,
          });
          return;
        }
        const latest = this.actorSnapshots.get(snapshot.id) ?? snapshot;
        this.opts.onSelectPlayer(latest);
      });
    }
    this.actorSnapshots.set(snapshot.id, snapshot);

    const bubbleEl = document.createElement('div');
    bubbleEl.style.cssText = [
      'position:absolute',
      'left:0',
      'top:0',
      'display:none',
      'font-family:var(--font-editorial)',
      'font-size:13px',
      'line-height:1.4',
      'color:#1A2238',
      'background:rgba(255,253,248,0.96)',
      'border:1.5px solid #C9963B',
      'border-radius:10px',
      'padding:6px 12px',
      'max-width:220px',
      'text-align:center',
      'word-break:keep-all',
      'overflow-wrap:break-word',
      'box-shadow:0 4px 12px rgba(26,34,56,0.18)',
      'will-change:transform',
    ].join(';');

    this.overlayEl?.append(nameEl, bubbleEl);

    container.addChild(sprite);
    container.position.set(snapshot.x, snapshot.y);
    this.actorLayer.addChild(container);

    return {
      id: snapshot.id,
      container,
      sprite,
      nameEl,
      bubbleEl,
      bubbleTimer: 0,
      x: snapshot.x,
      y: snapshot.y,
      targetX: snapshot.x,
      targetY: snapshot.y,
      facing: snapshot.facing,
      moving: snapshot.moving,
      // Only sitting lasts; a wave from before this player came into view is over.
      emote: snapshot.emote === 'sit' ? 'sit' : null,
      emoteTimer: snapshot.emote === 'sit' ? Infinity : 0,
      emoteElapsed: 0,
      appearanceKey: JSON.stringify(snapshot.appearance),
      appearance: snapshot.appearance,
      animTimer: Math.random() * 10,
      frame: 0,
      isNpc: snapshot.isNpc,
      npcHomeX: snapshot.x,
      npcLineTimer: 2 + Math.random() * 5,
      npcLines: snapshot.lines,
      npcAction: snapshot.action,
      npcGreet: snapshot.greet,
      textures,
      isCustomSprite: isCustom,
      baseScale,
    };
  }

  private buildSelfActor(profile: CharacterProfile) {
    const { x, y, spreadX, spreadY } = !this.opts.inRoom && this.opts.fromInn ? INN_FRONT : this.map.arrival;
    this.selfActor = this.createActor(
      {
        id: profile.id,
        nickname: profile.nickname,
        title: profile.title,
        classId: profile.classId,
        level: profile.level,
        x: x + Math.round((Math.random() - 0.5) * spreadX),
        y: y + Math.round((Math.random() - 0.5) * spreadY),
        facing: 1,
        moving: false,
        appearance: profile.appearance,
      },
    );
    this.actors.set(profile.id, this.selfActor);
  }

  public updateSelfProfile(profile: CharacterProfile) {
    if (!this.selfActor) return;
    this.selfActor.nameEl.textContent = playerLabel(profile);
    this.blockedIds = new Set(profile.blockedIds ?? []);
    for (const [id, actor] of this.actors.entries()) {
      if (id !== this.selfActor.id) {
        actor.container.visible = !this.blockedIds.has(id);
      }
    }
    const nextKey = JSON.stringify(profile.appearance);
    if (nextKey !== this.selfActor.appearanceKey && !this.selfActor.isCustomSprite) {
      this.destroyActorTextures(this.selfActor);
      this.selfActor.appearance = profile.appearance;
      this.selfActor.appearanceKey = nextKey;
      this.selfActor.textures = this.buildTexturesForAppearance(profile.appearance);
      this.selfActor.sprite.texture = this.selfActor.textures['idle_0'];
    }
  }

  public upsertActor(snapshot: PlazaPlayerSnapshot & { lines?: string[]; action?: TownAction; greet?: string }) {
    if (snapshot.id === this.selfActor?.id) return;
    this.actorSnapshots.set(snapshot.id, snapshot);
    const existing = this.actors.get(snapshot.id);
    if (!existing) {
      const created = this.createActor(snapshot);
      created.container.visible = !this.blockedIds.has(snapshot.id);
      this.actors.set(snapshot.id, created);
      return;
    }
    if (!snapshot.isNpc) existing.nameEl.textContent = playerLabel(snapshot);
    existing.targetX = snapshot.x;
    existing.targetY = snapshot.y;
    existing.facing = snapshot.facing;
    existing.moving = snapshot.moving;
    const nextKey = JSON.stringify(snapshot.appearance);
    if (nextKey !== existing.appearanceKey && !existing.isCustomSprite) {
      // Build first: if baking throws, the actor keeps its previous look instead of losing textures.
      const nextTextures = this.buildTexturesForAppearance(snapshot.appearance);
      this.destroyActorTextures(existing);
      existing.appearance = snapshot.appearance;
      existing.appearanceKey = nextKey;
      existing.textures = nextTextures;
    }
  }

  public syncRemotePlayers(list: PlazaPlayerSnapshot[]) {
    const keepIds = new Set<string>([this.selfActor.id, ...AMBIENT_NPCS.map((n) => n.id)]);
    for (const p of list) {
      keepIds.add(p.id);
      // Isolate each peer: a snapshot that still fails to render must not stop the rest of the list.
      try {
        this.upsertActor(p);
      } catch (err) {
        if (!this.renderFailedIds.has(p.id)) {
          this.renderFailedIds.add(p.id);
          console.warn(`[plaza] failed to render player ${p.id}`, err);
        }
      }
    }
    for (const [id, actor] of this.actors.entries()) {
      if (!keepIds.has(id)) {
        this.destroyActorTextures(actor);
        actor.heartFx?.destroy();
        actor.nameEl.remove();
        actor.bubbleEl.remove();
        this.actorLayer.removeChild(actor.container);
        actor.container.destroy({ children: true });
        this.actors.delete(id);
      }
    }
  }

  public showChatBubble(senderId: string, text: string) {
    const actor = this.actors.get(senderId);
    if (!actor || this.blockedIds.has(senderId)) return;
    actor.bubbleEl.textContent = text.slice(0, 48);
    actor.bubbleEl.style.display = 'block';
    actor.bubbleTimer = 5.0;
  }

  /** Returns what is now shown: choosing to sit while sitting stands up again. */
  public playSelfEmote(emote: EmoteId): EmoteId | null {
    const self = this.selfActor;
    if (!self || MOVE_KEYS.some((k) => this.keys.has(k))) return null;
    this.clickTarget = null;
    self.moving = false;
    // Others must hear about the stop before the pose.
    this.opts.onMoveSync(self.x, self.y, self.facing, false);
    const next = emote === 'sit' && self.emote === 'sit' ? null : emote;
    this.setEmote(self, next);
    return next;
  }

  /** Snapshots repeat on every movement, so another player's emote starts only from its own message. */
  public playRemoteEmote(id: string, emote: EmoteId | null) {
    const actor = this.actors.get(id);
    if (!actor || actor === this.selfActor) return;
    // The stop itself arrives with the next position update.
    if (emote) actor.moving = false;
    this.setEmote(actor, emote);
  }

  private setEmote(actor: AvatarActor, emote: EmoteId | null) {
    actor.emote = emote;
    actor.emoteTimer = emote ? emoteDuration(emote) : 0;
    actor.emoteElapsed = 0;
    if (emote === 'heart') actor.heartFx?.restart();
  }

  public triggerGiantHandSunset() {
    if (this.sunsetActive || this.opts.inRoom) return;
    this.sunsetActive = true;
    this.sunsetElapsed = 0;
    this.opts.onSunsetStateChange(true);
    audioManager.playSunsetBell();
  }

  public setLightingMode(mode: LightingMode) {
    this.manualLighting = mode;
  }

  public setZoom(zoom: number) {
    this.zoomLevel = Math.max(1.0, Math.min(1.6, zoom));
  }

  public captureCanvasDataUrl(): string {
    this.app.renderer.render(this.app.stage);
    return (this.app.canvas as HTMLCanvasElement).toDataURL('image/png');
  }

  public setInputPaused(paused: boolean) {
    this.inputPaused = paused;
    if (paused) {
      this.keys.clear();
      this.clickTarget = null;
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.inputPaused) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    this.keys.add(e.key.toLowerCase());
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.key.toLowerCase());
  }

  private drawSky(t: number) {
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    this.skyBg.clear();

    // t = 0 (bright sunlit noon), t = 0.5 (golden crimson sunset), t = 1 (deep twilight)
    let topColor = 0x5ca0e6;
    let midColor = 0x9fd0f5;
    let horizonColor = 0xffe9c7;

    if (t > 0.25 && t <= 0.72) {
      topColor = 0x3b3d6b;
      midColor = 0xc96b5c;
      horizonColor = 0xffc67c;
    } else if (t > 0.72) {
      topColor = 0x131933;
      midColor = 0x262d54;
      horizonColor = 0x694661;
    }

    this.skyBg.rect(0, 0, w, h * 0.35).fill(topColor);
    this.skyBg.rect(0, h * 0.35, w, h * 0.28).fill(midColor);
    this.skyBg.rect(0, h * 0.63, w, h * 0.37).fill(horizonColor);

    this.drawTint(t);
  }

  /** Lighting overlay tint for world */
  private drawTint(t: number) {
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    this.tintOverlay.clear();
    if (t > 0.25 && t <= 0.72) {
      this.tintOverlay.rect(0, 0, w, h).fill({ color: 0xff8c42, alpha: 0.14 });
    } else if (t > 0.72) {
      this.tintOverlay.rect(0, 0, w, h).fill({ color: 0x161b3a, alpha: 0.36 });
    }
  }

  private update(ticker: PIXI.Ticker) {
    const dt = ticker.deltaMS / 1000;
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;

    const skyProgress = this.updateSky(dt);

    // Self Player Movement (WASD / Arrows / Click-to-Move)
    let dx = 0;
    let dy = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      this.clickTarget = null;
      this.selfActor.emote = null;
      const len = Math.hypot(dx, dy);
      const speed = 235;
      Object.assign(this.selfActor, this.walkable(
        this.selfActor.x + (dx / len) * speed * dt,
        this.selfActor.y + (dy / len) * (speed * 0.72) * dt,
      ));
      if (dx !== 0) this.selfActor.facing = dx > 0 ? 1 : -1;
      this.selfActor.moving = true;
    } else if (this.clickTarget) {
      const tx = this.clickTarget.x - this.selfActor.x;
      const ty = this.clickTarget.y - this.selfActor.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 8) {
        this.clickTarget = null;
        this.selfActor.moving = false;
      } else {
        const speed = 230;
        this.selfActor.x += (tx / dist) * speed * dt;
        this.selfActor.y += (ty / dist) * (speed * 0.75) * dt;
        this.selfActor.facing = tx >= 0 ? 1 : -1;
        this.selfActor.moving = true;
        this.selfActor.emote = null;
      }
    } else {
      this.selfActor.moving = false;
    }

    // Sync self position to server at 10Hz
    this.syncTimer += dt;
    if (this.syncTimer >= 0.1) {
      this.syncTimer = 0;
      this.opts.onMoveSync(this.selfActor.x, this.selfActor.y, this.selfActor.facing, this.selfActor.moving);
    }

    // Update All Actors (interpolation, NPC speech, animation, depth-sort)
    for (const actor of this.actors.values()) {
      if (actor.id !== this.selfActor.id && !actor.isNpc) {
        actor.x += (actor.targetX - actor.x) * Math.min(1, dt * 10);
        actor.y += (actor.targetY - actor.y) * Math.min(1, dt * 10);
      }

      if (actor.isNpc && actor.npcLines && actor.npcLines.length > 0) {
        actor.npcLineTimer = (actor.npcLineTimer ?? 4) - dt;
        if (actor.npcLineTimer <= 0) {
          actor.npcLineTimer = 8 + Math.random() * 7;
          const line = actor.npcLines[Math.floor(Math.random() * actor.npcLines.length)];
          this.showChatBubble(actor.id, line);
        }
      }

      if (actor.moving) actor.emote = null;
      if (actor.emoteTimer > 0) {
        actor.emoteElapsed += dt;
        actor.emoteTimer -= dt;
        if (actor.emoteTimer <= 0) actor.emote = null;
      }

      if (actor.bubbleTimer > 0) {
        actor.bubbleTimer -= dt;
        if (actor.bubbleTimer <= 0) {
          actor.bubbleEl.style.display = 'none';
        }
      }

      actor.animTimer += dt * (actor.moving ? (actor.isCustomSprite ? 7.5 : 8) : 2.6);
      actor.frame = Math.floor(actor.animTimer);
      let texKey = `idle_${actor.frame % 2}`;
      if (actor.moving) texKey = `walk_${actor.frame % 4}`;
      else if (actor.emote) texKey = `emote_${actor.emote}_${actor.frame % 2}`;
      const drawn = actor.isCustomSprite && actor.emote && !actor.moving ? CUSTOM_EMOTES[actor.emote] : undefined;
      const tex = drawn
        ? this.userTempTextures![drawn.frames[Math.floor(actor.emoteElapsed * drawn.fps) % drawn.frames.length]]
        : (actor.textures[texKey] ?? actor.textures.idle_0);
      if (actor.sprite.texture !== tex) actor.sprite.texture = tex;

      const hearting = actor.emote === 'heart' && !actor.moving;
      if (hearting && !actor.heartFx) {
        actor.heartFx = new HeartWaveFx();
        actor.heartFx.view.y = actor.isCustomSprite ? CUSTOM_CHEST_Y : PIXEL_CHEST_Y;
        actor.container.addChildAt(actor.heartFx.view, 0);
        actor.heartFx.front.y = actor.heartFx.view.y;
        actor.container.addChild(actor.heartFx.front);
      }
      actor.heartFx?.update(dt, hearting);

      const bs = actor.baseScale ?? 1.65;
      // Gentle idle breathing anchored at feet (custom sprite only)
      const breath = actor.isCustomSprite && !actor.moving ? Math.sin(actor.animTimer * 1.4) * 0.018 : 0;
      actor.sprite.scale.x = bs * (1 - breath * 0.45) * actor.facing;
      actor.sprite.scale.y = bs * (1 + breath);
      actor.container.position.set(actor.x, actor.y);
      actor.container.zIndex = Math.round(actor.y);
    }

    this.actorLayer.sortableChildren = true;

    // Responsive Height-Locked Camera Follow + Zoom (no stretching, centered if view >= world)
    const baseScale = Math.max(0.5, sh / 640);
    const effectiveScale = baseScale * this.zoomLevel;
    const viewWorldW = sw / effectiveScale;
    const targetCamX = computeClampedCameraX(this.selfActor.x, this.map.width, viewWorldW);
    const from = this.cameraX ?? targetCamX;
    const cameraX = from + (targetCamX - from) * Math.min(1, dt * 6);
    this.cameraX = cameraX;
    this.worldLayer.scale.set(effectiveScale);
    const verticalOffset = (sh - 640 * effectiveScale) * 0.5;
    this.worldLayer.position.set(-cameraX * effectiveScale, verticalOffset);
    const maxCam = Math.max(1, this.map.width - viewWorldW);
    const camFrac = Math.max(0, Math.min(1, cameraX / maxCam));
    if (this.mountainSprite) {
      // 원경: 화면 폭+여유 240px, 비율 유지, 하단을 광장 뒷벽선에 맞춤, 카메라의 일부만 따라 움직이는 패럴랙스
      const tex = this.mountainSprite.texture;
      const w = sw + 240;
      const h = (w / tex.width) * tex.height;
      this.mountainSprite.width = w;
      this.mountainSprite.height = h;
      this.mountainSprite.x = -camFrac * 240;
      this.mountainSprite.y = PLAZA_BACK_LINE_Y * effectiveScale + verticalOffset - h + 8 * effectiveScale;
    }
    if (this.townFx) {
      this.fxTime += dt;
      this.townFx.update({
        time: this.fxTime,
        camFrac: cameraX / WORLD_WIDTH,
        sunFrac: this.sunContainer.x / Math.max(1, sw),
        daylight: 1 - Math.min(1, skyProgress * 1.6),
      });
    }
    this.app.stage.hitArea = this.app.screen;

    // Sync HTML/DOM name tags & speech bubbles (native DPI crispness, zero GPU text texture overhead)
    for (const actor of this.actors.values()) {
      const sx = (actor.x - cameraX) * effectiveScale;
      const sy = actor.y * effectiveScale + verticalOffset;
      const visible = actor.container.visible && sx > -260 && sx < sw + 260;
      const z = Math.round(actor.y);

      if (visible) {
        actor.nameEl.style.visibility = 'visible';
        actor.nameEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy + 6 * effectiveScale).toFixed(1)}px, 0) translate(-50%, 0)`;
        actor.nameEl.style.zIndex = String(z);
      } else {
        actor.nameEl.style.visibility = 'hidden';
      }

      if (actor.bubbleTimer > 0) {
        if (visible) {
          actor.bubbleEl.style.visibility = 'visible';
          const height = actor.isCustomSprite && actor.emote === 'sit' ? CUSTOM_SIT_BUBBLE_HEIGHT : BUBBLE_HEIGHT;
          actor.bubbleEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy - height * effectiveScale).toFixed(1)}px, 0) translate(-50%, -100%)`;
          actor.bubbleEl.style.zIndex = String(z + 1000);
        } else {
          actor.bubbleEl.style.visibility = 'hidden';
        }
      }
    }
  }

  /** Sky, sun and portal. Returns how far the day has gone (0 noon, 1 twilight). */
  private updateSky(dt: number): number {
    const sw = this.app.screen.width;
    let skyProgress = this.manualLighting === 'day' ? 0 : this.manualLighting === 'sunset' ? 0.5 : 0.92;
    if (this.opts.inRoom) {
      this.drawTint(skyProgress);
      return skyProgress;
    }
    if (this.sunsetActive) {
      this.sunsetElapsed += dt;
      const sunCenterX = sw * 0.52;
      if (this.sunsetElapsed < 3.0) {
        // Hand descends ominously toward the sun
        const p = this.sunsetElapsed / 3.0;
        const ease = 1 - Math.pow(1 - p, 3);
        this.giantHand.alpha = Math.min(1, p * 1.6);
        this.giantHand.position.set(sunCenterX, -240 + ease * 350);
        this.sunContainer.position.set(sunCenterX, 118);
        skyProgress = p * 0.45;
      } else if (this.sunsetElapsed < 6.2) {
        // Hand grasps the sun and pulls it down!
        const p = (this.sunsetElapsed - 3.0) / 3.2;
        const dragY = p * 230;
        this.giantHand.alpha = 1;
        this.giantHand.position.set(sunCenterX, 110 + dragY);
        this.sunContainer.position.set(sunCenterX, 118 + dragY);
        this.sunContainer.alpha = Math.max(0.15, 1 - p * 0.85);
        skyProgress = 0.45 + p * 0.55;
      } else if (this.sunsetElapsed < 9.5) {
        // Twilight lingers, then hand fades
        const p = (this.sunsetElapsed - 6.2) / 3.3;
        this.giantHand.alpha = Math.max(0, 1 - p * 1.4);
        skyProgress = 0.95;
      } else if (this.sunsetElapsed < 11.5) {
        // Residual light restores the borrowed noon!
        const p = (this.sunsetElapsed - 9.5) / 2.0;
        this.sunContainer.position.set(sunCenterX, 340 - p * 222);
        this.sunContainer.alpha = 0.2 + p * 0.8;
        this.giantHand.alpha = 0;
        skyProgress = 0.95 * (1 - p);
      } else {
        this.sunsetActive = false;
        this.giantHand.alpha = 0;
        this.sunContainer.alpha = 1;
        this.opts.onSunsetStateChange(false);
      }
    } else {
      this.sunContainer.position.set(sw * 0.52, this.manualLighting === 'twilight' ? 320 : this.manualLighting === 'sunset' ? 190 : 115);
      this.sunContainer.alpha = this.manualLighting === 'twilight' ? 0.2 : 1;
      this.giantHand.alpha = 0;
    }
    this.drawSky(skyProgress);

    // Portal Pulse
    this.portalPulse += dt * 3;
    this.portalGlow.clear();
    const r = 34 + Math.sin(this.portalPulse) * 6;
    this.portalGlow.circle(0, 0, r).fill({ color: 0x7cc6fe, alpha: 0.35 });
    this.portalGlow.circle(0, 0, r * 0.55).fill({ color: 0xfff3c4, alpha: 0.55 });
    return skyProgress;
  }

  private destroyActorTextures(actor: AvatarActor) {
    if (actor.isCustomSprite) return;
    Object.values(actor.textures).forEach((tex) => tex.destroy(true));
  }

  public destroy() {
    if (this.sunsetActive) this.opts.onSunsetStateChange(false);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.app.ticker.remove(this.update, this);
    this.app.stage.off('pointerdown');
    for (const actor of this.actors.values()) {
      this.destroyActorTextures(actor);
      actor.heartFx?.destroy();
      actor.nameEl.remove();
      actor.bubbleEl.remove();
    }
    this.actors.clear();
    this.overlayEl?.remove();
    this.overlayEl = null;
    this.root.destroy({ children: true });
  }
}
