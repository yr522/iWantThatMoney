/** Names, bars and numbers over the fight: one flat canvas above the 3D one, drawn anew every frame in CSS pixels. */
import * as THREE from 'three';
import type { SkillMarkId } from '@moratorium/shared';

const FONT = 'Pretendard, sans-serif';
const INK = '#181622';
const TEXT_SEC = 0.78;

interface FloatingText { x: number; y: number; z: number; text: string; color: string; size: number; life: number }

export class HuntOverlay {
  readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d')!;
  private readonly at = new THREE.Vector3();
  private texts: FloatingText[] = [];
  private w = 1;
  private h = 1;
  private ratio = 1;
  /** Grows with the screen, so names stay readable on large ones. */
  private unit = 1;

  constructor(private readonly camera: THREE.PerspectiveCamera) {
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
  }

  resize(w: number, h: number, ratio: number) {
    this.w = w;
    this.h = h;
    this.ratio = ratio;
    this.unit = Math.max(0.85, Math.min(1.5, Math.min(w, h) / 640));
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
  }

  begin() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.textAlign = 'center';
    this.ctx.lineJoin = 'round';
  }

  /** Moves the pen to a place in the scene; one unit is then about one CSS pixel. False when it is out of sight. */
  private goto(x: number, y: number, z: number): boolean {
    const p = this.at.set(x, y, z).project(this.camera);
    if (p.z > 1 || Math.abs(p.x) > 1.2 || Math.abs(p.y) > 1.3) return false;
    const s = this.ratio * this.unit;
    this.ctx.setTransform(s, 0, 0, s, (p.x * 0.5 + 0.5) * this.w * this.ratio, (0.5 - p.y * 0.5) * this.h * this.ratio);
    return true;
  }

  private write(text: string, y: number, size: number, color: string, outline: number, weight = 800) {
    const { ctx } = this;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.lineWidth = outline;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, 0, y);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, y);
  }

  private bar(y: number, width: number, height: number, share: number, color: string) {
    const { ctx } = this;
    ctx.fillStyle = INK;
    ctx.fillRect(-width / 2 - 1, y - 1, width + 2, height + 2);
    ctx.fillStyle = color;
    ctx.fillRect(-width / 2, y, width * Math.max(0, Math.min(1, share)), height);
  }

  /** Bars over someone's head; `tag` under their feet, `state` above everything. */
  person(x: number, z: number, height: number, hp: number, mp: number | null, tag: string | null, state = '') {
    if (this.goto(x, height, z)) {
      this.bar(mp === null ? -9 : -15, 56, 5, hp, '#EF4444');
      if (mp !== null) this.bar(-7, 56, 3, mp, '#38BDF8');
      if (state) this.write(state, -20, 12, '#F3D17A', 3);
    }
    if (tag && this.goto(x, 0, z)) this.write(tag, 14, 11, '#F3D17A', 3);
  }

  enemy(x: number, z: number, height: number, name: string, hp: number, isBoss: boolean, mark: { id: SkillMarkId; stacks: number } | null) {
    if (!this.goto(x, height, z)) return;
    this.bar(-8, isBoss ? 92 : 44, isBoss ? 6 : 4, hp, isBoss ? '#F59E0B' : '#EF4444');
    this.write(name, -13, isBoss ? 14 : 11, isBoss ? '#FFE07A' : '#FFFDF8', 3.5);
    if (mark && mark.stacks > 0) this.pips(mark.id, Math.min(3, mark.stacks), isBoss ? -30 : -27);
  }

  /** The same signs as vfx/fragrancePips.ts: diamonds, heart knots, or one rune. */
  private pips(id: SkillMarkId, n: number, y: number) {
    const { ctx } = this;
    const full = n >= 3;
    const [fill, ink] = id === 'spirit_brand' ? ['#22C55E', '#111217'] : id === 'red_knot' ? [full ? '#F3C98B' : '#E11D48', '#2A0A14'] : [full ? '#D8B4FE' : '#A855F7', '#15101F'];
    const count = id === 'spirit_brand' ? 1 : n;
    for (let i = 0; i < count; i++) {
      const cx = (i - (count - 1) / 2) * 10;
      ctx.beginPath();
      const heart = id === 'red_knot';
      const points = heart ? [[0, 5], [-4, -0.6], [-2.4, -5], [0, -2.6], [2.4, -5], [4, -0.6]] : [[0, -5], [3.6, 0], [0, 5], [-3.6, 0]];
      points.forEach(([px, py], k) => (k ? ctx.lineTo(cx + px, y + py) : ctx.moveTo(cx + px, y + py)));
      ctx.closePath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }

  loot(x: number, y: number, z: number, name: string, color: string, showTag: boolean) {
    if (!this.goto(x, y, z)) return;
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(0, -10, 8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-2, -13, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    if (!showTag) return;
    ctx.font = `800 11px ${FONT}`;
    const w = ctx.measureText(name).width + 10;
    ctx.fillStyle = 'rgba(24,22,34,.85)';
    ctx.fillRect(-w / 2, 2, w, 17);
    ctx.fillStyle = color;
    ctx.fillText(name, 0, 14.5);
  }

  say(x: number, y: number, z: number, text: string, color: string) {
    // The oldest go first when a crowd is hit at once.
    if (this.texts.length >= 60) this.texts.shift();
    this.texts.push({ x, y, z, text, color, size: text.startsWith('CRIT') ? 21 : 17, life: TEXT_SEC });
  }

  /** Numbers stay over the ground they rose from. */
  shift(dx: number) {
    for (const t of this.texts) t.x += dx;
  }

  drawTexts(dt: number, hidden: boolean) {
    for (const t of this.texts) {
      t.life -= dt;
      t.y += dt * 1.3;
      if (hidden || t.life <= 0 || !this.goto(t.x, t.y, t.z)) continue;
      this.ctx.globalAlpha = Math.min(1, (t.life / TEXT_SEC) * 1.6);
      this.write(t.text, 0, t.size, t.color, 4, 900);
    }
    this.ctx.globalAlpha = 1;
    this.texts = this.texts.filter((t) => t.life > 0);
  }
}
