import * as PIXI from 'pixi.js';
import type { CharacterProfile, ClassSkillDef } from '@moratorium/shared';
import { OUTFIT_META, STARTER_CLASSES, WEAPON_META } from '@moratorium/shared';
import { bakeAvatarCanvas } from './avatarRenderer';
import { audioManager } from './audioManager';

export interface DungeonHudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  wave: number;
  totalWaves: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  cooldowns: [number, number, number];
  dashCooldown: number;
  shieldActive: boolean;
  potions: number;
  status: 'fighting' | 'victory' | 'defeat';
  reward?: {
    gold: number;
    exp: number;
    residualLight: number;
    starShards: number;
    bossDefeated: boolean;
  };
}

interface EnemyEntity {
  id: string;
  name: string;
  isBoss: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  speed: number;
  facing: 1 | -1;
  attackTimer: number;
  telegraphTimer: number;
  telegraphX: number;
  telegraphY: number;
  telegraphRadius: number;
  hurtFlash: number;
  phase: number;
  container: PIXI.Container;
  bodyG: PIXI.Graphics;
  hpBar: PIXI.Graphics;
}

interface FloatingText {
  text: PIXI.Text;
  vy: number;
  life: number;
}

interface VfxEntity {
  g: PIXI.Graphics;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  damage?: number;
  radius?: number;
  hitIds?: Set<string>;
}

const ARENA_W = 1120;
const ARENA_MIN_Y = 340;
const ARENA_MAX_Y = 535;

export class DungeonScene {
  private app: PIXI.Application;
  private profile: CharacterProfile;
  private onHudUpdate: (snap: DungeonHudSnapshot) => void;
  private onConsumePotion: () => void;

  private root = new PIXI.Container();
  private worldLayer = new PIXI.Container();
  private telegraphLayer = new PIXI.Graphics();
  private entityLayer = new PIXI.Container();
  private vfxLayer = new PIXI.Container();

  private playerContainer = new PIXI.Container();
  private playerSprite!: PIXI.Sprite;
  private playerTextures: Record<string, PIXI.Texture> = {};

  private px = 220;
  private py = 440;
  private pFacing: 1 | -1 = 1;
  private hp = 200;
  private maxHp = 200;
  private mp = 100;
  private maxMp = 100;
  private atk = 30;
  private def = 10;
  private potions = 3;

  private attackAnimTimer = 0;
  private basicAtkCd = 0;
  private skillCds: [number, number, number] = [0, 0, 0];
  private dashCd = 0;
  private invulnTimer = 0;
  private shieldTimer = 0;
  private screenShake = 0;
  private animTimer = 0;
  private frame = 0;

  private wave = 1;
  private status: 'fighting' | 'victory' | 'defeat' = 'fighting';
  private enemies: EnemyEntity[] = [];
  private vfxList: VfxEntity[] = [];
  private floatingTexts: FloatingText[] = [];
  private keys = new Set<string>();
  private virtualDir = { x: 0, y: 0 };
  private hudEmitTimer = 0;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;

  constructor(
    app: PIXI.Application,
    profile: CharacterProfile,
    onHudUpdate: (snap: DungeonHudSnapshot) => void,
    onConsumePotion: () => void,
  ) {
    this.app = app;
    this.profile = profile;
    this.onHudUpdate = onHudUpdate;
    this.onConsumePotion = onConsumePotion;

    const cls = STARTER_CLASSES[profile.classId];
    const outfitBonus = OUTFIT_META[profile.appearance.outfit];
    const weaponBonus = WEAPON_META[profile.appearance.weapon];
    this.maxHp = cls.baseHp + (profile.level - 1) * 22 + outfitBonus.hpBonus;
    this.hp = this.maxHp;
    this.maxMp = cls.baseMp + (profile.level - 1) * 10;
    this.mp = this.maxMp;
    this.atk = cls.baseAtk + (profile.level - 1) * 4 + weaponBonus.atkBonus;
    this.def = cls.baseDef + (profile.level - 1) * 2 + outfitBonus.defBonus;
    this.potions = profile.potions;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
  }

  public init() {
    this.app.stage.addChild(this.root);
    this.root.addChild(this.worldLayer);
    this.buildArenaBackground();
    this.worldLayer.addChild(this.telegraphLayer);
    this.worldLayer.addChild(this.entityLayer);
    this.worldLayer.addChild(this.vfxLayer);

    this.buildPlayer();
    this.spawnWave(1);
    this.emitHud();

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.app.ticker.add(this.update, this);
  }

  private buildArenaBackground() {
    const bg = new PIXI.Graphics();
    // Luminous Twilight Cathedral / Sunlit Ruin Hall (Medieval Fantasy, NOT muddy dark!)
    bg.rect(0, 0, ARENA_W, 340).fill(0x222c4c);
    // Warm sunlit arched windows in background
    for (let x = 90; x < ARENA_W - 60; x += 210) {
      bg.roundRect(x, 70, 96, 195, 48).fill(0x4c5882);
      bg.roundRect(x + 8, 80, 80, 175, 40).fill(0xf3c969);
      bg.roundRect(x + 8, 80, 80, 175, 40).stroke({ color: 0x2a3559, width: 3 });
      // Sunbeam slant
      bg.moveTo(x + 8, 255).lineTo(x + 88, 255).lineTo(x + 150, 520).lineTo(x + 30, 520).closePath().fill({ color: 0xffe599, alpha: 0.08 });
    }
    // Stone pillars
    for (let x = 30; x < ARENA_W; x += 210) {
      bg.rect(x, 40, 38, 290).fill(0xd6cbb8).stroke({ color: 0x8e806a, width: 2 });
      bg.rect(x - 6, 315, 50, 18).fill(0xc4b59c);
    }
    // Arena stone floor
    bg.rect(0, 330, ARENA_W, 290).fill(0xd8ccb6);
    bg.rect(0, 326, ARENA_W, 10).fill(0xb9a88c);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 17; c++) {
        const tx = c * 64 + (r % 2 === 0 ? 6 : 28);
        if (tx + 54 <= ARENA_W - 6) {
          bg.roundRect(tx, 342 + r * 34, 54, 28, 4).stroke({
            color: 0xb5a489,
            width: 1.2,
            alpha: 0.6,
          });
        }
      }
    }
    this.worldLayer.addChild(bg);
  }

  private buildPlayer() {
    const makeTex = (k: string, st: 'idle' | 'walk' | 'attack', f: number) => {
      const c = bakeAvatarCanvas(this.profile.appearance, st, f, null);
      const t = PIXI.Texture.from(c);
      t.source.scaleMode = 'nearest';
      this.playerTextures[k] = t;
    };
    makeTex('idle_0', 'idle', 0);
    makeTex('idle_1', 'idle', 1);
    for (let f = 0; f < 4; f++) makeTex(`walk_${f}`, 'walk', f);
    makeTex('attack_0', 'attack', 0);
    makeTex('attack_1', 'attack', 1);

    this.playerSprite = new PIXI.Sprite(this.playerTextures['idle_0']);
    this.playerSprite.anchor.set(0.5, 0.94);
    this.playerSprite.scale.set(1.7);
    this.playerContainer.addChild(this.playerSprite);
    this.playerContainer.position.set(this.px, this.py);
    this.entityLayer.addChild(this.playerContainer);
  }

  private spawnWave(waveNum: number) {
    this.wave = waveNum;
    if (waveNum === 1) {
      this.spawnEnemy('그림자 수금원 A', false, 760, 395, 130, 16, 95);
      this.spawnEnemy('그림자 수금원 B', false, 880, 465, 130, 16, 100);
      this.spawnEnemy('그림자 수금원 C', false, 810, 515, 145, 18, 92);
    } else if (waveNum === 2) {
      this.spawnEnemy('그림자 수금원', false, 780, 390, 160, 18, 105);
      this.spawnEnemy('황금 사슬 기사', false, 890, 455, 240, 24, 88);
      this.spawnEnemy('그림자 수금원', false, 820, 515, 160, 18, 105);
    } else {
      // BOSS WAVE: 주간 보스 「독촉관 루브릭」
      this.spawnEnemy('주간 보스 · 독촉관 루브릭', true, 860, 445, 680, 32, 82);
      audioManager.playSunsetBell();
    }
    this.emitHud();
  }

  private spawnEnemy(name: string, isBoss: boolean, x: number, y: number, maxHp: number, atk: number, speed: number) {
    const container = new PIXI.Container();
    const bodyG = new PIXI.Graphics();
    this.drawEnemySprite(bodyG, isBoss, false);

    const hpBar = new PIXI.Graphics();
    const label = new PIXI.Text({
      text: name,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: isBoss ? 14 : 11,
        fontWeight: '700',
        fill: isBoss ? '#FFE082' : '#FFF8E7',
        stroke: { color: '#1A1D33', width: 3 },
      },
    });
    label.anchor.set(0.5, 1);
    label.position.set(0, isBoss ? -156 : -94);

    container.addChild(bodyG, hpBar, label);
    container.position.set(x, y);
    this.entityLayer.addChild(container);

    this.enemies.push({
      id: `en_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      isBoss,
      x,
      y,
      hp: maxHp,
      maxHp,
      atk,
      speed,
      facing: -1,
      attackTimer: isBoss ? 1.8 : 1.4 + Math.random(),
      telegraphTimer: 0,
      telegraphX: x,
      telegraphY: y,
      telegraphRadius: isBoss ? 115 : 68,
      hurtFlash: 0,
      phase: 1,
      container,
      bodyG,
      hpBar,
    });
  }

  private drawEnemySprite(g: PIXI.Graphics, isBoss: boolean, flash: boolean) {
    g.clear();
    const s = isBoss ? 1.55 : 1.0;
    const coat = flash ? 0xffffff : isBoss ? 0x262848 : 0x383e63;
    const trim = flash ? 0xffffff : isBoss ? 0xf3c65f : 0xc9963b;
    const eye = isBoss ? 0xff5a5f : 0xf6ad55;

    // Ground shadow
    g.ellipse(0, 0, 26 * s, 9 * s).fill({ color: 0x16192c, alpha: 0.35 });
    // Flowing dark-indigo mantle
    g.roundRect(-20 * s, -64 * s, 40 * s, 60 * s, 10 * s).fill(coat).stroke({ color: trim, width: 2.5 });
    // Gold sash & emblem
    g.rect(-6 * s, -60 * s, 12 * s, 54 * s).fill(trim);
    // Head & Crown/Hood
    g.circle(0, -76 * s, 14 * s).fill(flash ? 0xffffff : 0x181b30).stroke({ color: trim, width: 2 });
    // Glowing eyes
    g.rect(-7 * s, -78 * s, 4 * s, 3 * s).fill(eye);
    g.rect(3 * s, -78 * s, 4 * s, 3 * s).fill(eye);

    if (isBoss) {
      // Golden Crown of Greed + Giant Ledger Hammer
      g.moveTo(-14 * s, -88 * s)
        .lineTo(-9 * s, -104 * s)
        .lineTo(0, -92 * s)
        .lineTo(9 * s, -104 * s)
        .lineTo(14 * s, -88 * s)
        .closePath()
        .fill(0xf3c65f);
      // Giant Golden Scepter/Hammer
      g.rect(18 * s, -86 * s, 6 * s, 72 * s).fill(0x8b6420);
      g.roundRect(8 * s, -96 * s, 26 * s, 18 * s, 4).fill(0xf3c65f).stroke({ color: 0x5c3e10, width: 2 });
    }
  }

  public triggerBasicAttack() {
    if (this.status !== 'fighting' || this.basicAtkCd > 0) return;
    this.basicAtkCd = 0.32;
    this.attackAnimTimer = 0.24;
    const isRanged = this.profile.classId === 'mage' || this.profile.classId === 'healer';
    if (isRanged) {
      audioManager.playMagic();
      this.spawnProjectile(this.px + this.pFacing * 28, this.py - 54, this.pFacing * 560, 0, Math.round(this.atk * 1.05), 0x7cc6fe);
    } else {
      audioManager.playSlash();
      this.spawnSlashArc(this.px + this.pFacing * 56, this.py - 46, 78, 0xfff3c4);
      this.hitEnemiesInRadius(this.px + this.pFacing * 56, this.py, 92, Math.round(this.atk * 1.1));
    }
  }

  public triggerSkill(index: 0 | 1 | 2) {
    if (this.status !== 'fighting') return;
    const cls = STARTER_CLASSES[this.profile.classId];
    const skill: ClassSkillDef = cls.skills[index];
    if (this.skillCds[index] > 0 || this.mp < skill.mpCost) return;

    this.mp -= skill.mpCost;
    this.skillCds[index] = skill.cooldownSec;
    this.attackAnimTimer = 0.34;
    const colorNum = parseInt(skill.color.replace('#', ''), 16);

    if (skill.kind === 'heal' || skill.kind === 'shield') {
      audioManager.playHeal();
      const healAmt = Math.round(this.maxHp * skill.powerMultiplier);
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      if (skill.kind === 'shield') this.shieldTimer = 4.5;
      this.spawnFloatingText(this.px, this.py - 110, `+${healAmt} HP`, '#38A169');
      this.spawnRingVfx(this.px, this.py - 30, 88, colorNum);
    } else if (skill.kind === 'projectile') {
      audioManager.playMagic();
      this.spawnProjectile(this.px + this.pFacing * 30, this.py - 54, this.pFacing * 640, 0, Math.round(this.atk * skill.powerMultiplier), colorNum);
      this.spawnProjectile(this.px + this.pFacing * 30, this.py - 38, this.pFacing * 580, 0, Math.round(this.atk * skill.powerMultiplier * 0.55), colorNum);
    } else if (skill.kind === 'dash_slash') {
      audioManager.playSlash();
      const targetX = Math.max(60, Math.min(ARENA_W - 60, this.px + this.pFacing * 175));
      this.spawnSlashArc((this.px + targetX) / 2, this.py - 46, skill.range * 0.65, colorNum);
      this.px = targetX;
      this.invulnTimer = Math.max(this.invulnTimer, 0.35);
      this.hitEnemiesInRadius(this.px, this.py, skill.range * 0.85, Math.round(this.atk * skill.powerMultiplier));
    } else if (skill.kind === 'burst_aoe') {
      audioManager.playMagic();
      this.screenShake = 0.25;
      const cx = this.px + this.pFacing * 110;
      this.spawnRingVfx(cx, this.py - 20, skill.range * 0.72, colorNum);
      this.hitEnemiesInRadius(cx, this.py, skill.range, Math.round(this.atk * skill.powerMultiplier));
    } else {
      // melee_aoe
      audioManager.playSlash();
      this.screenShake = 0.14;
      const cx = this.px + this.pFacing * 72;
      this.spawnSlashArc(cx, this.py - 48, skill.range * 0.75, colorNum);
      this.hitEnemiesInRadius(cx, this.py, skill.range, Math.round(this.atk * skill.powerMultiplier));
    }

    this.emitHud();
  }

  public triggerDash() {
    if (this.status !== 'fighting' || this.dashCd > 0) return;
    this.dashCd = 1.6;
    this.invulnTimer = 0.42;
    this.spawnRingVfx(this.px, this.py - 30, 42, 0x90cdf4);
    this.px = Math.max(60, Math.min(ARENA_W - 60, this.px + this.pFacing * 135));
    audioManager.playSlash();
  }

  public triggerPotion() {
    if (this.status !== 'fighting' || this.potions <= 0 || this.hp >= this.maxHp) return;
    this.potions -= 1;
    this.onConsumePotion();
    const heal = Math.round(this.maxHp * 0.5);
    this.hp = Math.min(this.maxHp, this.hp + heal);
    audioManager.playHeal();
    this.spawnFloatingText(this.px, this.py - 110, `+${heal} 물약!`, '#38A169');
    this.spawnRingVfx(this.px, this.py - 30, 68, 0x68d391);
    this.emitHud();
  }

  private hitEnemiesInRadius(cx: number, cy: number, radius: number, baseDmg: number) {
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      const dist = Math.hypot(en.x - cx, (en.y - cy) * 1.35);
      if (dist <= radius) {
        this.damageEnemy(en, baseDmg);
      }
    }
  }

  private damageEnemy(en: EnemyEntity, baseDmg: number) {
    const isCrit = Math.random() < 0.22;
    const dmg = Math.round(baseDmg * (isCrit ? 1.45 : 0.92 + Math.random() * 0.16));
    en.hp = Math.max(0, en.hp - dmg);
    en.hurtFlash = 0.14;
    this.drawEnemySprite(en.bodyG, en.isBoss, true);
    audioManager.playHit();
    this.spawnFloatingText(en.x, en.y - (en.isBoss ? 125 : 75), isCrit ? `${dmg}!` : `${dmg}`, isCrit ? '#F59E0B' : '#FFFFFF');

    if (en.isBoss && en.phase === 1 && en.hp <= en.maxHp * 0.5 && en.hp > 0) {
      en.phase = 2;
      this.spawnFloatingText(en.x, en.y - 165, '2페이즈 · 압류 집행!', '#FC8181');
      this.screenShake = 0.3;
    }
  }

  private spawnSlashArc(x: number, y: number, radius: number, color: number) {
    const g = new PIXI.Graphics();
    g.arc(0, 0, radius, -0.9, 0.9).stroke({ color, width: 10, alpha: 0.9 });
    g.position.set(x, y);
    g.scale.x = this.pFacing;
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: this.pFacing * 40, vy: 0, life: 0.22, maxLife: 0.22 });
  }

  private spawnRingVfx(x: number, y: number, radius: number, color: number) {
    const g = new PIXI.Graphics();
    g.circle(0, 0, radius).fill({ color, alpha: 0.28 }).stroke({ color, width: 4, alpha: 0.9 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: 0, vy: 0, life: 0.35, maxLife: 0.35 });
  }

  private spawnProjectile(x: number, y: number, vx: number, vy: number, damage: number, color: number) {
    const g = new PIXI.Graphics();
    g.circle(0, 0, 12).fill({ color, alpha: 0.95 }).stroke({ color: 0xffffff, width: 2.5 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx, vy, life: 0.9, maxLife: 0.9, damage, radius: 34, hitIds: new Set() });
  }

  private spawnFloatingText(x: number, y: number, str: string, color: string) {
    const text = new PIXI.Text({
      text: str,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 18,
        fontWeight: '800',
        fill: color,
        stroke: { color: '#1B2236', width: 4 },
      },
    });
    text.anchor.set(0.5);
    text.position.set(x, y);
    this.vfxLayer.addChild(text);
    this.floatingTexts.push({ text, vy: -52, life: 0.85 });
  }

  public setVirtualMove(dx: number, dy: number) {
    this.virtualDir.x = dx;
    this.virtualDir.y = dy;
  }

  private handleKeyDown(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (k === 'z' || k === 'j') this.triggerBasicAttack();
    else if (k === '1') this.triggerSkill(0);
    else if (k === '2') this.triggerSkill(1);
    else if (k === '3') this.triggerSkill(2);
    else if (k === ' ' || k === 'shift') {
      e.preventDefault();
      this.triggerDash();
    } else if (k === 'r') this.triggerPotion();
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.key.toLowerCase());
  }

  private update(ticker: PIXI.Ticker) {
    const dt = ticker.deltaMS / 1000;

    // Cooldowns & Regen
    this.basicAtkCd = Math.max(0, this.basicAtkCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.screenShake = Math.max(0, this.screenShake - dt);
    for (let i = 0; i < 3; i++) this.skillCds[i] = Math.max(0, this.skillCds[i] - dt);

    if (this.status === 'fighting') {
      this.mp = Math.min(this.maxMp, this.mp + dt * 7.5);

      // Player Movement (WASD / Arrows / Touch D-Pad)
      let dx = this.virtualDir.x;
      let dy = this.virtualDir.y;
      if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
      if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;

      const moving = dx !== 0 || dy !== 0;
      if (moving) {
        const len = Math.hypot(dx, dy);
        const speed = 250;
        this.px = Math.max(55, Math.min(ARENA_W - 55, this.px + (dx / len) * speed * dt));
        this.py = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, this.py + (dy / len) * (speed * 0.78) * dt));
        if (dx !== 0) this.pFacing = dx > 0 ? 1 : -1;
      }

      // Player Animation
      this.animTimer += dt * (moving ? 9 : 3);
      this.frame = Math.floor(this.animTimer);
      if (this.attackAnimTimer > 0) {
        this.playerSprite.texture = this.playerTextures[`attack_${this.frame % 2}`];
      } else if (moving) {
        this.playerSprite.texture = this.playerTextures[`walk_${this.frame % 4}`];
      } else {
        this.playerSprite.texture = this.playerTextures[`idle_${this.frame % 2}`];
      }
      this.playerSprite.scale.x = 1.7 * this.pFacing;
      this.playerSprite.alpha = this.invulnTimer > 0 ? 0.55 : 1;
      this.playerContainer.position.set(this.px, this.py);
      this.playerContainer.zIndex = Math.round(this.py);

      // Enemies AI & FFXIV-style Orange Danger Telegraphs
      this.telegraphLayer.clear();
      let aliveCount = 0;

      for (const en of this.enemies) {
        if (en.hp <= 0) {
          en.container.visible = false;
          continue;
        }
        aliveCount++;

        if (en.hurtFlash > 0) {
          en.hurtFlash -= dt;
          if (en.hurtFlash <= 0) this.drawEnemySprite(en.bodyG, en.isBoss, false);
        }

        // Enemy HP bar
        en.hpBar.clear();
        const bw = en.isBoss ? 86 : 48;
        const by = en.isBoss ? -144 : -86;
        en.hpBar.rect(-bw / 2, by, bw, 6).fill(0x1b2236);
        en.hpBar.rect(-bw / 2, by, bw * (en.hp / en.maxHp), 6).fill(en.isBoss ? 0xf59e0b : 0xef4444);

        if (en.telegraphTimer > 0) {
          // Charging telegraphed AoE attack!
          en.telegraphTimer -= dt;
          const progress = 1 - en.telegraphTimer / (en.isBoss ? 1.15 : 0.85);
          this.telegraphLayer
            .ellipse(en.telegraphX, en.telegraphY, en.telegraphRadius, en.telegraphRadius * 0.52)
            .fill({ color: 0xf97316, alpha: 0.18 + progress * 0.25 })
            .stroke({ color: 0xfb923c, width: 2.5, alpha: 0.95 });

          if (en.telegraphTimer <= 0) {
            // Detonate AoE with exact ellipse match to visual telegraph!
            this.spawnRingVfx(en.telegraphX, en.telegraphY, en.telegraphRadius, 0xf97316);
            const rx = en.telegraphRadius;
            const ry = en.telegraphRadius * 0.52;
            const normDist = Math.hypot((this.px - en.telegraphX) / rx, (this.py - en.telegraphY) / ry);
            if (normDist <= 1 && this.invulnTimer <= 0) {
              const raw = Math.max(6, en.atk - Math.floor(this.def * 0.45));
              const dmg = this.shieldTimer > 0 ? Math.round(raw * 0.5) : raw;
              this.hp = Math.max(0, this.hp - dmg);
              this.invulnTimer = 0.55;
              this.screenShake = 0.2;
              audioManager.playHit();
              this.spawnFloatingText(this.px, this.py - 105, `-${dmg}`, '#F87171');
              if (this.hp <= 0) {
                this.status = 'defeat';
                this.emitHud();
              }
            }
          }
        } else {
          // Chase player
          const dxE = this.px - en.x;
          const dyE = this.py - en.y;
          const dist = Math.hypot(dxE, dyE);
          en.facing = dxE >= 0 ? 1 : -1;
          en.bodyG.scale.x = en.facing;

          if (dist > (en.isBoss ? 92 : 66)) {
            const spd = en.phase === 2 ? en.speed * 1.25 : en.speed;
            en.x += (dxE / dist) * spd * dt;
            en.y += (dyE / dist) * (spd * 0.72) * dt;
          }

          en.attackTimer -= dt;
          if (en.attackTimer <= 0 && dist < (en.isBoss ? 220 : 115)) {
            en.telegraphTimer = en.isBoss ? 1.15 : 0.85;
            en.telegraphX = this.px;
            en.telegraphY = this.py;
            en.telegraphRadius = en.isBoss ? (en.phase === 2 ? 132 : 110) : 64;
            en.attackTimer = en.isBoss ? (en.phase === 2 ? 2.1 : 2.8) : 2.2;
          }
        }

        en.container.position.set(en.x, en.y);
        en.container.zIndex = Math.round(en.y);
      }

      // Soft enemy-to-enemy separation so mobs never stack on the exact same pixel
      for (let i = 0; i < this.enemies.length; i++) {
        const a = this.enemies[i];
        if (a.hp <= 0) continue;
        for (let j = i + 1; j < this.enemies.length; j++) {
          const b = this.enemies[j];
          if (b.hp <= 0) continue;
          const dxS = b.x - a.x;
          const dyS = b.y - a.y;
          const distS = Math.hypot(dxS, dyS) || 0.01;
          const minSep = a.isBoss || b.isBoss ? 72 : 48;
          if (distS < minSep) {
            const push = (minSep - distS) * 0.5;
            const nx = dxS / distS;
            const ny = dyS / distS;
            a.x = Math.max(60, Math.min(ARENA_W - 60, a.x - nx * push));
            a.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, a.y - ny * push));
            b.x = Math.max(60, Math.min(ARENA_W - 60, b.x + nx * push));
            b.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, b.y + ny * push));
            a.container.position.set(a.x, a.y);
            b.container.position.set(b.x, b.y);
          }
        }
      }

      // Check Wave Clear / Victory
      if (aliveCount === 0 && this.status === 'fighting') {
        if (this.wave < 3) {
          this.spawnFloatingText(this.px, this.py - 125, `WAVE ${this.wave} 클리어!`, '#F3D17A');
          this.spawnWave(this.wave + 1);
        } else {
          this.status = 'victory';
          audioManager.playCoin();
          this.emitHud();
        }
      }
    }

    // Update VFX & Projectiles
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.life -= dt;
      v.g.x += v.vx * dt;
      v.g.y += v.vy * dt;
      v.g.alpha = Math.max(0, v.life / v.maxLife);

      if (v.damage && v.radius && v.hitIds) {
        for (const en of this.enemies) {
          if (en.hp <= 0 || v.hitIds.has(en.id)) continue;
          if (Math.hypot(en.x - v.g.x, en.y - 45 - v.g.y) <= v.radius + (en.isBoss ? 24 : 10)) {
            v.hitIds.add(en.id);
            this.damageEnemy(en, v.damage);
          }
        }
      }

      if (v.life <= 0) {
        this.vfxLayer.removeChild(v.g);
        v.g.destroy();
        this.vfxList.splice(i, 1);
      }
    }

    // Update Floating Texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.text.y += ft.vy * dt;
      ft.text.alpha = Math.max(0, ft.life / 0.85);
      if (ft.life <= 0) {
        this.vfxLayer.removeChild(ft.text);
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }

    this.entityLayer.sortableChildren = true;

    // Fit Arena cleanly in usable viewport above bottom HUD + screen shake
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    const hudReserveBottom = 110;
    const usableH = Math.max(260, sh - hudReserveBottom);
    const scale = Math.min(sw / ARENA_W, usableH / 620);
    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * 10 : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * 10 : 0;
    this.worldLayer.scale.set(scale);
    this.worldLayer.position.set(
      (sw - ARENA_W * scale) / 2 + shakeX,
      (usableH - 620 * scale) / 2 + shakeY,
    );

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.1) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private emitHud() {
    const boss = this.enemies.find((e) => e.isBoss && e.hp > 0);
    this.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      mp: Math.round(this.mp),
      maxMp: this.maxMp,
      wave: this.wave,
      totalWaves: 3,
      bossName: boss ? boss.name : null,
      bossHp: boss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossPhase: boss ? boss.phase : 1,
      cooldowns: [this.skillCds[0], this.skillCds[1], this.skillCds[2]],
      dashCooldown: this.dashCd,
      shieldActive: this.shieldTimer > 0,
      potions: this.potions,
      status: this.status,
      reward:
        this.status === 'victory'
          ? {
              gold: 240,
              exp: 110,
              residualLight: 85,
              starShards: 3,
              bossDefeated: true,
            }
          : undefined,
    });
  }

  public destroy() {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.app.ticker.remove(this.update, this);
    Object.values(this.playerTextures).forEach((t) => t.destroy(true));
    this.root.destroy({ children: true });
  }
}
