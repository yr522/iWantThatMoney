import * as PIXI from 'pixi.js';
import type { AvatarAppearance, CharacterProfile, EmoteId, PlazaPlayerSnapshot } from '@moratorium/shared';
import { computeCombatPower } from '@moratorium/shared';
import { bakeAvatarCanvas } from './avatarRenderer';
import { audioManager } from './audioManager';
import { computeClampedCameraX } from './viewport';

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
  appearanceKey: string;
  appearance: AvatarAppearance;
  animTimer: number;
  frame: number;
  isNpc?: boolean;
  npcHomeX?: number;
  npcLineTimer?: number;
  npcLines?: string[];
  textures: Record<string, PIXI.Texture>;
  isCustomSprite?: boolean;
  baseScale?: number;
  customLayers?: PIXI.Container;
  dressSprite?: PIXI.Sprite;
  hairSprite?: PIXI.Sprite;
}

const WORLD_WIDTH = 1720;
const WALK_MIN_Y = 390;
const WALK_MAX_Y = 560;

const AMBIENT_NPCS: Array<PlazaPlayerSnapshot & { lines: string[] }> = [
  {
    id: 'npc_sera',
    nickname: '안내원 세라',
    title: '광장 안내',
    classId: 'healer',
    level: 12,
    x: 430,
    y: 445,
    facing: 1,
    moving: false,
    isNpc: true,
    appearance: {
      hairStyle: 'long_straight',
      outfit: 'healer_robe',
      weapon: 'dawn_staff',
      accessory: 'sun_halo',
      skinColor: '#FFE5D4',
      hairColor: '#F3DC9B',
      eyeColor: '#3B82F6',
      outfitPrimary: '#FFFDF7',
      outfitSecondary: '#2A4B9B',
      accentColor: '#F3C65F',
    },
    lines: [
      '빌린 낮의 광장에 오신 걸 환영해요!',
      '오른쪽 차원문으로 잔광 던전에 들어갈 수 있어요 ✨',
      '옷장에서 눈·헤어·의상 색상을 무료로 바꿔보세요!',
    ],
  },
  {
    id: 'npc_rumi',
    nickname: '재봉사 루미',
    title: '의상 공방',
    classId: 'mage',
    level: 18,
    x: 920,
    y: 435,
    facing: -1,
    moving: false,
    isNpc: true,
    appearance: {
      hairStyle: 'high_ponytail',
      outfit: 'starlight_dress',
      weapon: 'star_grimoire',
      accessory: 'blue_ribbon',
      skinColor: '#FFF0E6',
      hairColor: '#D96B8A',
      eyeColor: '#10B981',
      outfitPrimary: '#F8FAFC',
      outfitSecondary: '#7C5BBF',
      accentColor: '#F3C65F',
    },
    lines: [
      '던전에서 모은 골드와 별빛 조각으로 새 의상을 제작해 보세요!',
      '태양의 광륜 헤일로가 요즘 광장에서 제일 인기예요 💛',
    ],
  },
  {
    id: 'npc_valen',
    nickname: '기사단장 발렌',
    title: '잔광 수호자',
    classId: 'knight',
    level: 30,
    x: 1360,
    y: 465,
    facing: -1,
    moving: false,
    isNpc: true,
    appearance: {
      hairStyle: 'short_tousled',
      outfit: 'dawn_paladin',
      weapon: 'sunburst_greatsword',
      accessory: 'royal_cape',
      skinColor: '#F8D2BA',
      hairColor: '#2C334D',
      eyeColor: '#F59E0B',
      outfitPrimary: '#F5F7FB',
      outfitSecondary: '#27293D',
      accentColor: '#E8A838',
    },
    lines: [
      '저 거대한 손이 또 해를 앗아가려 하고 있군...',
      '독촉관 루브릭을 쓰러뜨리고 세계의 낮을 되찾아주게!',
    ],
  },
];
// NPCs have no gear: their power is the class/level baseline, computed by the same formula as players.
for (const npc of AMBIENT_NPCS) npc.combatPower = computeCombatPower(npc);

export interface PlazaSceneOptions {
  profile: CharacterProfile;
  onEnterDungeon: () => void;
  onSelectPlayer: (player: PlazaPlayerSnapshot) => void;
  onMoveSync: (x: number, y: number, facing: 1 | -1, moving: boolean) => void;
  onSunsetStateChange: (active: boolean) => void;
}

export class PlazaScene {
  private app: PIXI.Application;
  private opts: PlazaSceneOptions;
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
  private cameraX = 0;
  private syncTimer = 0;
  private portalPulse = 0;

  // Giant Hand Sunset Event state
  private sunsetActive = false;
  private sunsetElapsed = 0;
  private manualLighting: LightingMode = 'day';
  private zoomLevel = 1;

  private userTempTextures: {
    idle: PIXI.Texture;
    walk1: PIXI.Texture;
    walk2: PIXI.Texture;
    walk3: PIXI.Texture;
    hair: PIXI.Texture;
    dress: PIXI.Texture;
  } | null = null;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;

  constructor(app: PIXI.Application, opts: PlazaSceneOptions) {
    this.app = app;
    this.opts = opts;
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

    this.buildSkyAndSun();
    await this.buildParallaxAndPlaza();
    await this.loadUserTempSprites();
    this.buildSelfActor(this.opts.profile);
    AMBIENT_NPCS.forEach((npc) => this.upsertActor(npc));

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);

    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;
    this.app.stage.on('pointerdown', (ev) => {
      if (this.inputPaused) return;
      const local = this.worldLayer.toLocal(ev.global);
      // Check if clicked near Dungeon Portal (x ~ 1540, y ~ 430)
      if (Math.hypot(local.x - 1545, local.y - 430) < 95) {
        this.opts.onEnterDungeon();
        return;
      }
      this.clickTarget = {
        x: Math.max(70, Math.min(WORLD_WIDTH - 90, local.x)),
        y: Math.max(WALK_MIN_Y, Math.min(WALK_MAX_Y, local.y)),
      };
    });

    this.app.ticker.add(this.update, this);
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

  private async buildParallaxAndPlaza() {
    // Try loading downloaded Ansimuz mountain parallax
    try {
      const tex = await PIXI.Assets.load('./assets/bg/parallax-mountain.png');
      tex.source.scaleMode = 'nearest';
      const spr = new PIXI.Sprite(tex);
      spr.width = WORLD_WIDTH;
      spr.height = 360;
      spr.y = 70;
      spr.alpha = 0.55;
      this.mountainSprite = spr;
      this.skyLayer.addChildAt(spr, 1);
    } catch {
      // Fallback procedural distant hills
    }

    // Trendy Bright Medieval Fantasy Town Architecture Backdrop
    const town = new PIXI.Graphics();

    // Distant sunlit castle spires & warm ivory medieval houses
    const buildings = [
      { x: 80, w: 170, h: 190, roof: 0x3b5998, wall: 0xf5efe2 },
      { x: 270, w: 145, h: 155, roof: 0xc2594a, wall: 0xfbf6ea },
      { x: 440, w: 210, h: 225, roof: 0x2f487a, wall: 0xf3ead8 }, // Guild Hall
      { x: 690, w: 150, h: 165, roof: 0x457363, wall: 0xfaf4e6 },
      { x: 870, w: 190, h: 195, roof: 0x3b5998, wall: 0xf7f1e3 }, // Tailor Shop
      { x: 1100, w: 170, h: 175, roof: 0xb85b48, wall: 0xfbf6ea },
      { x: 1300, w: 160, h: 210, roof: 0x2f487a, wall: 0xf2e9d8 },
    ];

    for (const b of buildings) {
      const baseY = 372;
      // Wall
      town.rect(b.x, baseY - b.h, b.w, b.h).fill(b.wall);
      town.rect(b.x, baseY - b.h, b.w, b.h).stroke({ color: 0xb8a487, width: 2 });
      // Timber beams
      town.rect(b.x, baseY - b.h + 40, b.w, 6).fill(0x9a7c58);
      town.rect(b.x + b.w / 2 - 3, baseY - b.h + 40, 6, b.h - 40).fill(0x9a7c58);
      // Warm arched windows
      for (let wx = b.x + 24; wx < b.x + b.w - 30; wx += 48) {
        town.roundRect(wx, baseY - b.h + 62, 24, 34, 10).fill(0xffe599);
        town.roundRect(wx, baseY - b.h + 62, 24, 34, 10).stroke({ color: 0x7c5f3f, width: 2 });
      }
      // Pitched Medieval Roof
      town
        .moveTo(b.x - 14, baseY - b.h + 4)
        .lineTo(b.x + b.w / 2, baseY - b.h - 54)
        .lineTo(b.x + b.w + 14, baseY - b.h + 4)
        .closePath()
        .fill(b.roof)
        .stroke({ color: 0x24314d, width: 2 });
      // Gold finial
      town.circle(b.x + b.w / 2, baseY - b.h - 56, 5).fill(0xf3c969);
    }

    // Central Sunlit Fountain (x ~ 760)
    town.ellipse(760, 390, 74, 22).fill(0xd9d2c5).stroke({ color: 0x9b8f7a, width: 2 });
    town.ellipse(760, 384, 62, 16).fill(0x7cc6fe);
    town.rect(750, 332, 20, 52).fill(0xe8e2d5).stroke({ color: 0x9b8f7a, width: 2 });
    town.ellipse(760, 334, 28, 9).fill(0xe8e2d5).stroke({ color: 0x9b8f7a, width: 2 });
    town.circle(760, 320, 8).fill(0xf3c969);

    // Belt-scroll Plaza Cobblestone Floor (y: 372 to 680)
    town.rect(0, 372, WORLD_WIDTH, 320).fill(0xe7dcc6);
    // Top stone curb
    town.rect(0, 368, WORLD_WIDTH, 12).fill(0xcab99b);
    town.rect(0, 379, WORLD_WIDTH, 3).fill(0xaa9677);

    // Subtle cobblestone tile pattern
    for (let row = 0; row < 9; row++) {
      const ry = 390 + row * 28;
      for (let col = 0; col < 38; col++) {
        const rx = col * 48 + (row % 2 === 0 ? 0 : 24);
        town.roundRect(rx, ry, 42, 22, 5).stroke({ color: 0xcab898, width: 1.2, alpha: 0.65 });
      }
    }

    // Warm street lanterns along the plaza
    for (let lx = 200; lx < 1450; lx += 320) {
      town.rect(lx - 3, 295, 6, 82).fill(0x3b445c);
      town.circle(lx, 292, 11).fill(0xfff1b8);
      town.circle(lx, 292, 24).fill({ color: 0xffdf7e, alpha: 0.22 });
    }

    // Right-side Dungeon Portal Gate (잔광 던전 입구, x ~ 1545)
    town.roundRect(1490, 275, 110, 145, 55).fill(0x283556).stroke({ color: 0xd4a246, width: 4 });
    town.roundRect(1504, 290, 82, 128, 40).fill(0x4b74d1);

    this.worldLayer.addChildAt(town, 0);

    // Portal animated glow + sign
    this.portalGlow.position.set(1545, 355);
    this.worldLayer.addChildAt(this.portalGlow, 1);

    const portalLabel = new PIXI.Text({
      text: '⚔️ 잔광 던전 입장 (클릭)',
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 14,
        fontWeight: '700',
        fill: '#FFF8E7',
        stroke: { color: '#1E2944', width: 4 },
      },
    });
    portalLabel.anchor.set(0.5);
    portalLabel.position.set(1545, 256);
    this.worldLayer.addChild(portalLabel);
  }

  private async loadUserTempSprites() {
    try {
      const [idle, walk1, walk2, walk3, hair, dress] = await Promise.all([
        PIXI.Assets.load<PIXI.Texture>('./assets/sprites/user-temp/idle_woman.png'),
        PIXI.Assets.load<PIXI.Texture>('./assets/sprites/user-temp/walk1_woman.png'),
        PIXI.Assets.load<PIXI.Texture>('./assets/sprites/user-temp/walk2_woman.png'),
        PIXI.Assets.load<PIXI.Texture>('./assets/sprites/user-temp/walk3_woman.png'),
        PIXI.Assets.load<PIXI.Texture>('./assets/sprites/user-temp/hair_test.png'),
        PIXI.Assets.load<PIXI.Texture>('./assets/sprites/user-temp/dress_test.png'),
      ]);
      [idle, walk1, walk2, walk3, hair, dress].forEach((tex) => {
        tex.source.scaleMode = 'linear';
        tex.source.autoGenerateMipmaps = true;
      });
      this.userTempTextures = { idle, walk1, walk2, walk3, hair, dress };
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

  private createActor(snapshot: PlazaPlayerSnapshot & { lines?: string[] }, useCustomSprite = false): AvatarActor {
    const container = new PIXI.Container();
    const isCustom = useCustomSprite && this.userTempTextures !== null;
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

    let customLayers: PIXI.Container | undefined;
    let dressSprite: PIXI.Sprite | undefined;
    let hairSprite: PIXI.Sprite | undefined;
    if (isCustom) {
      customLayers = new PIXI.Container();
      customLayers.scale.set(baseScale);
      dressSprite = new PIXI.Sprite(this.userTempTextures!.dress);
      dressSprite.anchor.set(0.5, 0.92);
      hairSprite = new PIXI.Sprite(this.userTempTextures!.hair);
      hairSprite.anchor.set(0.5, 0.92);
      customLayers.addChild(sprite, dressSprite, hairSprite);
    } else {
      sprite.scale.set(baseScale);
    }

    const badge = snapshot.isNpc
      ? '[NPC] '
      : snapshot.level <= 4
        ? '🌱 '
        : snapshot.level >= 10
          ? '👑 '
          : '';

    const nameEl = document.createElement('div');
    nameEl.textContent = snapshot.isNpc
      ? `${badge}${snapshot.nickname}`
      : `${badge}Lv.${snapshot.level} ${snapshot.nickname}`;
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

    // Clickable avatar -> opens OC Profile Card!
    if (snapshot.id !== this.opts.profile.id) {
      sprite.eventMode = 'static';
      sprite.cursor = 'pointer';
      sprite.on('pointerdown', (e) => {
        e.stopPropagation();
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

    container.addChild(customLayers ?? sprite);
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
      emote: snapshot.emote ?? null,
      emoteTimer: 0,
      appearanceKey: JSON.stringify(snapshot.appearance),
      appearance: snapshot.appearance,
      animTimer: Math.random() * 10,
      frame: 0,
      isNpc: snapshot.isNpc,
      npcHomeX: snapshot.x,
      npcLineTimer: 2 + Math.random() * 5,
      npcLines: snapshot.lines,
      textures,
      isCustomSprite: isCustom,
      baseScale,
      customLayers,
      dressSprite,
      hairSprite,
    };
  }

  private buildSelfActor(profile: CharacterProfile) {
    this.selfActor = this.createActor(
      {
        id: profile.id,
        nickname: profile.nickname,
        title: profile.title,
        classId: profile.classId,
        level: profile.level,
        x: 610,
        y: 470,
        facing: 1,
        moving: false,
        appearance: profile.appearance,
      },
      true,
    );
    this.actors.set(profile.id, this.selfActor);
  }

  public updateSelfProfile(profile: CharacterProfile) {
    if (!this.selfActor) return;
    const badge = profile.level <= 4 ? '🌱 ' : profile.level >= 10 ? '👑 ' : '';
    this.selfActor.nameEl.textContent = `${badge}Lv.${profile.level} ${profile.nickname}`;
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

  public upsertActor(snapshot: PlazaPlayerSnapshot & { lines?: string[] }) {
    if (snapshot.id === this.selfActor?.id) return;
    this.actorSnapshots.set(snapshot.id, snapshot);
    const existing = this.actors.get(snapshot.id);
    if (!existing) {
      const created = this.createActor(snapshot);
      created.container.visible = !this.blockedIds.has(snapshot.id);
      this.actors.set(snapshot.id, created);
      return;
    }
    existing.targetX = snapshot.x;
    existing.targetY = snapshot.y;
    existing.facing = snapshot.facing;
    existing.moving = snapshot.moving;
    if (snapshot.emote !== undefined) {
      existing.emote = snapshot.emote;
      if (snapshot.emote) existing.emoteTimer = 3.5;
    }
    const nextKey = JSON.stringify(snapshot.appearance);
    if (nextKey !== existing.appearanceKey) {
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
    if (!actor) return;
    actor.bubbleEl.textContent = text.slice(0, 48);
    actor.bubbleEl.style.display = 'block';
    actor.bubbleTimer = 5.0;
  }

  public playSelfEmote(emote: EmoteId) {
    if (!this.selfActor) return;
    this.selfActor.emote = emote;
    this.selfActor.emoteTimer = 4.2;
  }

  public triggerGiantHandSunset() {
    if (this.sunsetActive) return;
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

    // Lighting overlay tint for world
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

    // 1. Update Giant Hand Sunset Animation or Manual Lighting
    let skyProgress = this.manualLighting === 'day' ? 0 : this.manualLighting === 'sunset' ? 0.5 : 0.92;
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

    // 2. Portal Pulse
    this.portalPulse += dt * 3;
    this.portalGlow.clear();
    const r = 34 + Math.sin(this.portalPulse) * 6;
    this.portalGlow.circle(0, 0, r).fill({ color: 0x7cc6fe, alpha: 0.35 });
    this.portalGlow.circle(0, 0, r * 0.55).fill({ color: 0xfff3c4, alpha: 0.55 });

    // 3. Self Player Movement (WASD / Arrows / Click-to-Move)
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
      this.selfActor.x = Math.max(70, Math.min(WORLD_WIDTH - 90, this.selfActor.x + (dx / len) * speed * dt));
      this.selfActor.y = Math.max(WALK_MIN_Y, Math.min(WALK_MAX_Y, this.selfActor.y + (dy / len) * (speed * 0.72) * dt));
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

    // 4. Sync self position to server at 10Hz
    this.syncTimer += dt;
    if (this.syncTimer >= 0.1) {
      this.syncTimer = 0;
      this.opts.onMoveSync(this.selfActor.x, this.selfActor.y, this.selfActor.facing, this.selfActor.moving);
    }

    // 5. Update All Actors (interpolation, NPC speech, animation, depth-sort)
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

      if (actor.emoteTimer > 0) {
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
      const nextFrame = Math.floor(actor.animTimer);
      if (nextFrame !== actor.frame) {
        actor.frame = nextFrame;
        let texKey = `idle_${actor.frame % 2}`;
        if (actor.moving) texKey = `walk_${actor.frame % 4}`;
        else if (actor.emote && !actor.isCustomSprite) texKey = `emote_${actor.emote}_${actor.frame % 2}`;
        const t = actor.textures[texKey];
        if (t) actor.sprite.texture = t;
      }

      const bs = actor.baseScale ?? 1.65;
      if (actor.isCustomSprite && actor.customLayers) {
        const showIdleLayers = !actor.moving;
        if (actor.dressSprite) actor.dressSprite.visible = showIdleLayers;
        if (actor.hairSprite) actor.hairSprite.visible = showIdleLayers;
        if (!actor.moving) {
          // Gentle idle breathing anchored at feet (body + dress + hair move in lockstep)
          const breath = Math.sin(actor.animTimer * 1.4) * 0.018;
          actor.customLayers.scale.x = bs * (1 - breath * 0.45) * actor.facing;
          actor.customLayers.scale.y = bs * (1 + breath);
        } else {
          actor.customLayers.scale.x = bs * actor.facing;
          actor.customLayers.scale.y = bs;
        }
      } else {
        actor.sprite.scale.x = bs * actor.facing;
        actor.sprite.scale.y = bs;
      }
      actor.container.position.set(actor.x, actor.y);
      actor.container.zIndex = Math.round(actor.y);
    }

    this.actorLayer.sortableChildren = true;

    // 6. Responsive Height-Locked Camera Follow + Zoom (no stretching, centered if view >= world)
    const baseScale = Math.max(0.5, sh / 640);
    const effectiveScale = baseScale * this.zoomLevel;
    const viewWorldW = sw / effectiveScale;
    const targetCamX = computeClampedCameraX(this.selfActor.x, WORLD_WIDTH, viewWorldW);
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6);
    this.worldLayer.scale.set(effectiveScale);
    const verticalOffset = (sh - 640 * effectiveScale) * 0.5;
    this.worldLayer.position.set(-this.cameraX * effectiveScale, verticalOffset);
    if (this.mountainSprite) {
      this.mountainSprite.width = sw + 240;
      this.mountainSprite.height = Math.round(270 * baseScale);
      this.mountainSprite.y = Math.max(0, sh - this.mountainSprite.height - Math.round(140 * baseScale));
    }
    this.app.stage.hitArea = this.app.screen;

    // 7. Sync HTML/DOM name tags & speech bubbles (native DPI crispness, zero GPU text texture overhead)
    for (const actor of this.actors.values()) {
      const sx = (actor.x - this.cameraX) * effectiveScale;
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
          actor.bubbleEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy - 168 * effectiveScale).toFixed(1)}px, 0) translate(-50%, -100%)`;
          actor.bubbleEl.style.zIndex = String(z + 1000);
        } else {
          actor.bubbleEl.style.visibility = 'hidden';
        }
      }
    }
  }

  private destroyActorTextures(actor: AvatarActor) {
    if (actor.isCustomSprite) return;
    Object.values(actor.textures).forEach((tex) => tex.destroy(true));
  }

  public destroy() {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.app.ticker.remove(this.update, this);
    this.app.stage.off('pointerdown');
    for (const actor of this.actors.values()) {
      this.destroyActorTextures(actor);
      actor.nameEl.remove();
      actor.bubbleEl.remove();
    }
    this.actors.clear();
    this.overlayEl?.remove();
    this.overlayEl = null;
    this.root.destroy({ children: true });
  }
}
