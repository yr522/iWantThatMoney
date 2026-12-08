import type { AvatarAppearance, CharacterProfile, EmoteId } from '@moratorium/shared';
import { STARTER_CLASSES, resolveAvatarLayers } from '@moratorium/shared';

export type AvatarAnimState = 'idle' | 'walk' | 'attack' | 'emote';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full || '888888', 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Hue-shifted 3-tone + colored sel-out outline ramp (DNF pixel art rule:
 * no pure black outlines; shadows shift cool/violet-brown, highlights shift warm).
 */
function makeRamp(baseHex: string, warmShadow = false) {
  const c = hexToRgb(baseHex);
  const highlight = rgbToHex({
    r: c.r + (255 - c.r) * 0.36 + 6,
    g: c.g + (255 - c.g) * 0.34 + 4,
    b: c.b + (255 - c.b) * 0.24,
  });
  const mid = rgbToHex(c);
  const shadow = rgbToHex({
    r: c.r * (warmShadow ? 0.78 : 0.72),
    g: c.g * (warmShadow ? 0.71 : 0.70),
    b: c.b * (warmShadow ? 0.73 : 0.80) + (warmShadow ? 0 : 8),
  });
  const outline = rgbToHex({
    r: c.r * (warmShadow ? 0.48 : 0.42) + (warmShadow ? 14 : 6),
    g: c.g * (warmShadow ? 0.38 : 0.39) + 4,
    b: c.b * (warmShadow ? 0.40 : 0.52) + 12,
  });
  return { highlight, mid, shadow, outline };
}

/**
 * Draws a crisp 64x96 native pixel-art DNF-inspired 6.5-head anime character.
 * Every pixel is 1x1 on the 64x96 offscreen buffer, scaled up with nearest-neighbor.
 */
export function drawPixelAvatar(
  ctx: CanvasRenderingContext2D,
  appearance: AvatarAppearance,
  state: AvatarAnimState = 'idle',
  frame = 0,
  emote: EmoteId | null = null,
) {
  ctx.clearRect(0, 0, 64, 96);

  const skin = makeRamp(appearance.skinColor, true);
  const hair = makeRamp(appearance.hairColor, false);
  const eye = makeRamp(appearance.eyeColor, false);
  const prim = makeRamp(appearance.outfitPrimary, false);
  const sec = makeRamp(appearance.outfitSecondary, false);
  const acc = makeRamp(appearance.accentColor, true);
  const silver = makeRamp('#C9D3E3', false);

  // 8-slot cosmetic resolution: hidden -> cosmetic -> default look (top/bottom fall back to a basic outfit)
  const { slots: layer, hidden } = resolveAvatarLayers(appearance);
  const outfitId = layer.top; // null when top is hidden -> basic tunic (no cape / pauldrons / dress)
  const weaponId = layer.weapon;
  const basic = makeRamp('#4A5170', false);
  const gold = makeRamp('#D9A93A', true);
  const crimson = makeRamp('#A63A32', true);
  const leather = makeRamp('#6B4E2E', true);
  const bottomMode: 'outfit' | 'skirt' | 'trousers' | 'basic' =
    layer.bottom === 'pleated_skirt'
      ? 'skirt'
      : layer.bottom === 'tailored_trousers'
        ? 'trousers'
        : hidden.bottom
          ? 'basic'
          : 'outfit';
  const shoeRamp =
    hidden.shoes ? skin : layer.shoes === 'gold_boots' ? gold : layer.shoes === 'crimson_boots' ? crimson : null;
  const handRamp =
    layer.gloves === 'silver_gauntlets' ? silver : layer.gloves === 'leather_gloves' ? leather : skin;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // Animation offsets
  const breathe = state === 'idle' ? (frame % 2 === 0 ? 0 : 1) : 0;
  const walkPhase = state === 'walk' ? frame % 4 : 0;
  const bob =
    state === 'walk'
      ? walkPhase === 1 || walkPhase === 3
        ? -1
        : 0
      : state === 'emote' && emote === 'cheer'
        ? frame % 2 === 0
          ? -3
          : 0
        : state === 'emote' && emote === 'sit'
          ? 7
          : breathe;

  const legLOffset = state === 'walk' ? [0, -3, 0, 3][walkPhase] : 0;
  const legROffset = state === 'walk' ? [0, 3, 0, -3][walkPhase] : 0;
  const armSwing = state === 'attack' ? (frame % 2 === 0 ? -8 : 6) : state === 'walk' ? [0, 2, 0, -2][walkPhase] : 0;

  const cx = 32;
  const baseY = 14 + bob; // head top around y=14, feet around y=89 (~75px tall = 6.5 head ratio!)

  // 1. Ground contact shadow
  px(cx - 11, 88, 22, 3, 'rgba(28, 34, 58, 0.28)');
  px(cx - 8, 87, 16, 5, 'rgba(28, 34, 58, 0.22)');

  // 2. Back Accessory: Sun Halo (just like DNF ref #1!)
  if (layer.head === 'sun_halo') {
    const hy = baseY + 5;
    const pulse = frame % 2 === 0 ? 0 : -1;
    // Outer glow rays
    px(cx - 1, hy - 14 + pulse, 2, 4, acc.highlight);
    px(cx - 12, hy - 9 + pulse, 3, 2, acc.highlight);
    px(cx + 9, hy - 9 + pulse, 3, 2, acc.highlight);
    px(cx - 15, hy + 1 + pulse, 3, 2, acc.mid);
    px(cx + 12, hy + 1 + pulse, 3, 2, acc.mid);
    // Ring
    px(cx - 9, hy - 10 + pulse, 18, 2, acc.highlight);
    px(cx - 11, hy - 8 + pulse, 2, 12, acc.mid);
    px(cx + 9, hy - 8 + pulse, 2, 12, acc.mid);
    px(cx - 9, hy + 4 + pulse, 18, 2, acc.mid);
    // Inner sparkle dots
    px(cx - 8, hy - 9 + pulse, 2, 2, '#FFFDF0');
    px(cx + 6, hy - 9 + pulse, 2, 2, '#FFFDF0');
  }

  // 3. Back Cape (Royal Cape or Knight/Paladin/Mantle built-in cape)
  const hasCape =
    layer.neck === 'royal_cape' ||
    outfitId === 'knight_tunic' ||
    outfitId === 'dawn_paladin' ||
    outfitId === 'celestial_mantle';
  if (hasCape) {
    const capeSway = state === 'walk' ? (walkPhase % 2 === 0 ? -1 : 1) : 0;
    const capeColor = outfitId === 'celestial_mantle' ? sec : prim;
    px(cx - 14 + capeSway, baseY + 22, 28, 50, capeColor.outline);
    px(cx - 13 + capeSway, baseY + 23, 26, 48, capeColor.shadow);
    px(cx - 11 + capeSway, baseY + 24, 22, 45, capeColor.mid);
    // Gold hem
    px(cx - 12 + capeSway, baseY + 68, 24, 2, acc.mid);
    px(cx - 11 + capeSway, baseY + 69, 22, 1, acc.highlight);
  }

  // 4. Back Hair Layer (behind shoulders/torso)
  if (appearance.hairStyle === 'long_straight') {
    px(cx - 9, baseY + 8, 18, 34, hair.outline);
    px(cx - 8, baseY + 9, 16, 32, hair.shadow);
    px(cx - 6, baseY + 11, 12, 26, hair.mid);
  } else if (appearance.hairStyle === 'high_ponytail') {
    const sway = state === 'walk' ? (walkPhase % 2 === 0 ? 1 : -1) : 0;
    px(cx + 4 + sway, baseY + 1, 9, 28, hair.outline);
    px(cx + 5 + sway, baseY + 2, 7, 25, hair.mid);
    px(cx + 6 + sway, baseY + 4, 4, 14, hair.highlight);
    px(cx + 5 + sway, baseY + 20, 6, 7, hair.shadow);
  } else if (appearance.hairStyle === 'layered_bob') {
    px(cx - 9, baseY + 8, 18, 16, hair.outline);
    px(cx - 8, baseY + 9, 16, 14, hair.shadow);
  }

  // Blue ribbon accessory behind/top of hair
  if (layer.head === 'blue_ribbon') {
    px(cx - 11, baseY + 4, 6, 4, '#21459C');
    px(cx - 10, baseY + 5, 4, 2, '#538BFF');
    px(cx + 5, baseY + 3, 7, 4, '#21459C');
    px(cx + 6, baseY + 4, 5, 2, '#538BFF');
  }

  // 5. Legs (long, sleek 6.5-head anime legs — ~30px tall!)
  const legTopY = baseY + 44;
  const isDress = outfitId === 'starlight_dress' || outfitId === 'healer_robe';
  const isKnightly = outfitId === 'knight_tunic' || outfitId === 'dawn_paladin';
  const trouserRamp = bottomMode === 'trousers' ? sec : bottomMode === 'basic' ? basic : null;
  const tightsColor = trouserRamp ?? (isKnightly ? sec : skin);

  // Left Leg
  const lx = cx - 6 + legLOffset;
  px(lx - 1, legTopY, 6, 26, tightsColor.outline);
  px(lx, legTopY, 4, 25, tightsColor.mid);
  px(lx + 1, legTopY + 1, 2, 20, tightsColor.highlight);
  // Left Boot / Greave
  const bootColor = shoeRamp ?? (isKnightly ? silver : sec);
  px(lx - 1, legTopY + 19, 6, 11, bootColor.outline);
  px(lx, legTopY + 20, 4, 9, bootColor.mid);
  px(lx + 1, legTopY + 20, 2, 7, bootColor.highlight);
  px(lx - 1, legTopY + 28, 7, 3, bootColor.outline);
  px(lx, legTopY + 28, 5, 2, bootColor.shadow);

  // Right Leg
  const rx = cx + 2 + legROffset;
  px(rx - 1, legTopY, 6, 26, tightsColor.outline);
  px(rx, legTopY, 4, 25, tightsColor.mid);
  px(rx + 1, legTopY + 1, 2, 20, tightsColor.highlight);
  // Right Boot / Greave
  px(rx - 1, legTopY + 19, 6, 11, bootColor.outline);
  px(rx, legTopY + 20, 4, 9, bootColor.mid);
  px(rx + 1, legTopY + 20, 2, 7, bootColor.highlight);
  px(rx - 1, legTopY + 28, 7, 3, bootColor.outline);
  px(rx, legTopY + 28, 5, 2, bootColor.shadow);

  // 6. Torso & Outfit (sleek waist + stylized medieval fantasy silhouette)
  const ty = baseY + 19;
  // Neck
  px(cx - 2, baseY + 15, 4, 5, skin.outline);
  px(cx - 1, baseY + 15, 2, 5, skin.shadow);

  // Main Bodice
  px(cx - 8, ty, 16, 24, prim.outline);
  px(cx - 7, ty + 1, 14, 22, prim.mid);
  px(cx - 5, ty + 2, 6, 14, prim.highlight);
  px(cx + 3, ty + 2, 4, 20, prim.shadow);

  // Secondary corset / vest / armor trim
  px(cx - 7, ty + 10, 14, 11, sec.outline);
  px(cx - 6, ty + 11, 12, 9, sec.mid);
  px(cx - 4, ty + 12, 5, 6, sec.highlight);

  // Gold belt & emblem
  px(cx - 7, ty + 19, 14, 3, acc.outline);
  px(cx - 6, ty + 20, 12, 1, acc.highlight);
  px(cx - 1, ty + 18, 2, 5, acc.highlight);

  // Skirt / Coat Tails / Tunic Hem (bottom cosmetic overrides the outfit-driven hem)
  if (bottomMode === 'trousers' || bottomMode === 'basic') {
    // Trousers are drawn on the legs themselves; only a short hem line under the belt
    px(cx - 8, ty + 22, 16, 3, (bottomMode === 'trousers' ? sec : basic).outline);
    px(cx - 7, ty + 22, 14, 2, (bottomMode === 'trousers' ? sec : basic).mid);
  } else if (bottomMode === 'skirt' || (bottomMode === 'outfit' && isDress)) {
    px(cx - 10, ty + 22, 20, 14, prim.outline);
    px(cx - 9, ty + 23, 18, 12, prim.mid);
    px(cx - 6, ty + 23, 6, 11, prim.highlight);
    px(cx + 3, ty + 23, 5, 11, prim.shadow);
    px(cx - 9, ty + 33, 18, 2, acc.mid);
  } else {
    // Stylish asymmetric fantasy tunic / coat flap
    px(cx - 9, ty + 22, 18, 10, prim.outline);
    px(cx - 8, ty + 23, 16, 8, prim.mid);
    px(cx - 7, ty + 23, 7, 13, sec.mid);
    px(cx - 6, ty + 33, 5, 2, acc.highlight);
    px(cx + 2, ty + 23, 5, 8, prim.shadow);
  }

  // Shoulder Pauldrons for knight/paladin/duelist
  if (outfitId === 'knight_tunic' || outfitId === 'dawn_paladin' || outfitId === 'crimson_duelist') {
    px(cx - 11, ty - 1, 6, 7, silver.outline);
    px(cx - 10, ty, 4, 5, silver.mid);
    px(cx - 9, ty, 2, 3, silver.highlight);
    px(cx + 5, ty - 1, 6, 7, silver.outline);
    px(cx + 6, ty, 4, 5, silver.mid);
    px(cx + 7, ty, 2, 3, silver.highlight);
  }

  // Dawn Scarf accessory
  if (layer.neck === 'dawn_scarf') {
    px(cx - 6, ty - 1, 12, 4, '#A63A32');
    px(cx - 5, ty, 10, 2, '#E86A42');
    px(cx + 3, ty + 2, 4, 11, '#A63A32');
    px(cx + 4, ty + 3, 2, 9, '#F39C6B');
  }
  // Pearl choker (neck cosmetic)
  if (layer.neck === 'pearl_choker') {
    px(cx - 3, ty - 3, 6, 1, '#EDE6D8');
    px(cx - 2, ty - 2, 4, 1, '#FFFDF5');
    px(cx - 1, ty - 1, 2, 1, acc.highlight);
  }

  // 7. Arms & Hands
  const armLY = ty + 2;
  const armRY = ty + 2 + (state === 'emote' && emote === 'wave' ? -7 : 0);
  // Left arm (back/shield side)
  px(cx - 11, armLY + armSwing * 0.25, 4, 16, prim.outline);
  px(cx - 10, armLY + 1 + armSwing * 0.25, 2, 13, prim.mid);
  px(cx - 10, armLY + 13 + armSwing * 0.25, 3, 4, handRamp.mid);
  if (handRamp !== skin) px(cx - 11, armLY + 10 + armSwing * 0.25, 4, 4, handRamp.outline); // gauntlet cuff
  // Right arm (weapon side)
  const rArmX = cx + 7;
  px(rArmX, armRY - armSwing * 0.3, 4, 16, prim.outline);
  px(rArmX + 1, armRY + 1 - armSwing * 0.3, 2, 13, prim.highlight);
  px(rArmX + 1, armRY + 13 - armSwing * 0.3, 3, 4, handRamp.mid);
  if (handRamp !== skin) px(rArmX, armRY + 10 - armSwing * 0.3, 4, 4, handRamp.outline); // gauntlet cuff

  // 8. Weapon (crisp side-view medieval fantasy weapon!)
  const wx = rArmX + 2;
  const wy = armRY + 12 - armSwing * 0.4;
  if (weaponId === 'iron_longsword' || weaponId === 'sunburst_greatsword') {
    const bladeLen = weaponId === 'sunburst_greatsword' ? 28 : 22;
    const bladeC = weaponId === 'sunburst_greatsword' ? acc : silver;
    if (state === 'attack') {
      // Forward horizontal slash pose
      px(wx + 1, wy - 2, bladeLen, 4, bladeC.outline);
      px(wx + 2, wy - 1, bladeLen - 2, 2, bladeC.highlight);
      px(wx - 1, wy - 4, 3, 8, acc.mid);
    } else {
      // Stylish angled resting sword
      for (let i = 0; i < bladeLen; i++) {
        px(wx + 2 + i * 0.55, wy - i * 0.75, 3, 3, bladeC.outline);
        px(wx + 2.5 + i * 0.55, wy - i * 0.75, 2, 2, i > bladeLen - 8 ? '#FFFFFF' : bladeC.highlight);
      }
      px(wx - 1, wy - 1, 6, 3, acc.outline);
      px(wx, wy, 4, 1, acc.highlight);
    }
  } else if (weaponId === 'azure_blade') {
    const len = 24;
    for (let i = 0; i < len; i++) {
      const dx = state === 'attack' ? wx + i : wx + 2 + i * 0.5;
      const dy = state === 'attack' ? wy - 1 : wy - i * 0.8;
      px(dx, dy, 2, 2, '#1E3A5F');
      px(dx + 0.5, dy, 1.5, 1.5, '#7DD3FC');
    }
    px(wx, wy, 4, 2, acc.highlight);
  } else if (weaponId === 'dawn_staff' || weaponId === 'seraph_scepter') {
    px(wx + 2, wy - 18, 2, 34, '#6B4E2E');
    px(wx + 2, wy - 18, 1, 32, '#B68952');
    // Glowing crystal head
    px(wx - 1, wy - 24, 8, 7, acc.outline);
    px(wx, wy - 23, 6, 5, acc.mid);
    px(wx + 1, wy - 22, 4, 3, '#FFFDF0');
  } else if (weaponId === 'star_grimoire') {
    // Floating open magical book!
    const floatY = wy - 10 + (frame % 2 === 0 ? -1 : 1);
    px(wx + 2, floatY, 10, 8, sec.outline);
    px(wx + 3, floatY + 1, 8, 6, '#FFFDF5');
    px(wx + 6, floatY + 1, 2, 6, acc.mid);
    px(wx + 4, floatY - 3, 2, 2, '#7CC6FE');
  }

  // 9. Head & Anime Face (bright, crisp 12x13 face with colored sel-out!)
  const hx = cx - 6;
  const hy = baseY + 3;
  // Face outline & fill
  px(hx, hy, 12, 13, skin.outline);
  px(hx + 1, hy + 1, 10, 11, skin.mid);
  px(hx + 2, hy + 1, 7, 8, skin.highlight);
  // Subtle blush
  px(hx + 2, hy + 9, 2, 1, '#F7A8A8');
  px(hx + 8, hy + 9, 2, 1, '#F7A8A8');
  // Anime Eyes (3/4 view looking slightly right)
  px(hx + 3, hy + 6, 2, 3, eye.outline);
  px(hx + 3, hy + 7, 2, 2, eye.mid);
  px(hx + 3, hy + 6, 1, 1, '#FFFFFF');
  px(hx + 8, hy + 6, 2, 3, eye.outline);
  px(hx + 8, hy + 7, 2, 2, eye.mid);
  px(hx + 8, hy + 6, 1, 1, '#FFFFFF');
  // Face cosmetics (drawn over the eyes, under the hair)
  if (layer.face === 'round_glasses') {
    const frame = '#8A6420';
    px(hx + 2, hy + 5, 4, 1, frame);
    px(hx + 2, hy + 9, 4, 1, frame);
    px(hx + 2, hy + 6, 1, 3, frame);
    px(hx + 5, hy + 6, 1, 3, frame);
    px(hx + 7, hy + 5, 4, 1, frame);
    px(hx + 7, hy + 9, 4, 1, frame);
    px(hx + 7, hy + 6, 1, 3, frame);
    px(hx + 10, hy + 6, 1, 3, frame);
    px(hx + 6, hy + 7, 1, 1, frame);
  } else if (layer.face === 'star_mask') {
    px(hx + 1, hy + 5, 10, 1, '#27293D');
    px(hx + 1, hy + 9, 10, 1, '#27293D');
    px(hx + 1, hy + 6, 1, 3, '#27293D');
    px(hx + 10, hy + 6, 1, 3, '#27293D');
    px(hx + 5, hy + 6, 2, 2, '#F2D694');
  }

  // 10. Front Hair & Bangs (with luminous anime highlight band!)
  px(cx - 8, baseY, 16, 7, hair.outline);
  px(cx - 7, baseY + 1, 14, 5, hair.mid);
  // Anime highlight strip across hair crown
  px(cx - 5, baseY + 2, 10, 2, hair.highlight);
  // Side framing locks & bangs
  px(cx - 8, baseY + 5, 3, 9, hair.outline);
  px(cx - 7, baseY + 5, 2, 8, hair.mid);
  px(cx + 5, baseY + 5, 3, 9, hair.outline);
  px(cx + 5, baseY + 5, 2, 8, hair.mid);
  // Center bangs
  px(cx - 4, baseY + 5, 3, 3, hair.mid);
  px(cx + 1, baseY + 5, 3, 3, hair.mid);
  px(cx - 1, baseY + 5, 2, 2, hair.highlight);

  // Head cosmetic: silver circlet over the hair crown
  if (layer.head === 'iron_circlet') {
    px(cx - 8, baseY + 3, 16, 2, silver.outline);
    px(cx - 7, baseY + 3, 14, 1, silver.highlight);
    px(cx - 1, baseY + 2, 2, 3, acc.highlight);
  }

  // Emote floating icon above head
  if (state === 'emote' && emote === 'heart') {
    const ey = baseY - 10 + (frame % 2 === 0 ? -1 : 0);
    px(cx - 3, ey, 2, 2, '#F43F5E');
    px(cx + 1, ey, 2, 2, '#F43F5E');
    px(cx - 4, ey + 1, 8, 3, '#FB7185');
    px(cx - 2, ey + 4, 4, 2, '#F43F5E');
    px(cx - 1, ey + 6, 2, 1, '#E11D48');
  }
}

/**
 * Bakes a 1-frame or sprite canvas for UI preview / PixiJS texture upload.
 */
export function bakeAvatarCanvas(
  appearance: AvatarAppearance,
  state: AvatarAnimState = 'idle',
  frame = 0,
  emote: EmoteId | null = null,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawPixelAvatar(ctx, appearance, state, frame, emote);
  }
  return canvas;
}

/**
 * Generates a high-craft X (Twitter) Shareable OC Profile Card PNG (900x500).
 */
export function renderShareCardPng(profile: CharacterProfile): string {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 500;
  const ctx = canvas.getContext('2d')!;

  // Warm sunset-to-ivory medieval fantasy backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 900, 500);
  bgGrad.addColorStop(0, '#1E2A47');
  bgGrad.addColorStop(0.45, '#3E476E');
  bgGrad.addColorStop(1, '#D88D63');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 900, 500);

  // Decorative glowing sun disc
  const sunGrad = ctx.createRadialGradient(210, 210, 12, 210, 210, 155);
  sunGrad.addColorStop(0, 'rgba(255, 241, 194, 0.95)');
  sunGrad.addColorStop(0.45, 'rgba(246, 194, 102, 0.45)');
  sunGrad.addColorStop(1, 'rgba(246, 194, 102, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(210, 210, 155, 0, Math.PI * 2);
  ctx.fill();

  // Parchment right-hand profile card
  ctx.fillStyle = '#FBF7EE';
  ctx.beginPath();
  ctx.roundRect(390, 38, 470, 424, 18);
  ctx.fill();
  ctx.strokeStyle = '#C9963B';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Render crisp 4x pixel avatar on left stage
  const avatarCanvas = bakeAvatarCanvas(profile.appearance, 'idle', 0, null);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(avatarCanvas, 74, 70, 64 * 4, 96 * 4);
  ctx.imageSmoothingEnabled = true;

  // Profile Typography
  const cls = STARTER_CLASSES[profile.classId];
  ctx.fillStyle = '#C9963B';
  ctx.font = '700 15px Pretendard, sans-serif';
  ctx.fillText('MORATORIUM : 빌린 낮의 도시  ·  모험가 프로필', 424, 82);

  ctx.fillStyle = '#2A231D';
  ctx.font = '800 38px Pretendard, sans-serif';
  ctx.fillText(profile.nickname, 424, 134);

  // Class & Level Badge
  ctx.fillStyle = '#1E2A47';
  ctx.beginPath();
  ctx.roundRect(424, 152, 175, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#F3D17A';
  ctx.font = '700 15px Pretendard, sans-serif';
  ctx.fillText(`Lv.${profile.level}  ${cls.name} (${cls.role})`, 438, 173);

  ctx.fillStyle = '#6E6254';
  ctx.font = '600 15px Pretendard, sans-serif';
  ctx.fillText(`칭호: ${profile.title}`, 614, 173);

  // Bio
  ctx.fillStyle = '#3C332B';
  ctx.font = '500 17px Pretendard, sans-serif';
  const bio = profile.bio || '빌린 낮의 도시에서 빛을 되찾는 모험가.';
  ctx.fillText(bio.slice(0, 32), 424, 232);
  if (bio.length > 32) {
    ctx.fillText(bio.slice(32, 64), 424, 258);
  }

  // HEX Dye Palette Swatches
  ctx.fillStyle = '#8B6420';
  ctx.font = '700 14px Pretendard, sans-serif';
  ctx.fillText('캐릭터 컬러 팔레트 (HEX)', 424, 310);

  const swatches = [
    { label: '헤어', hex: profile.appearance.hairColor },
    { label: '눈동자', hex: profile.appearance.eyeColor },
    { label: '의상1', hex: profile.appearance.outfitPrimary },
    { label: '의상2', hex: profile.appearance.outfitSecondary },
    { label: '포인트', hex: profile.appearance.accentColor },
  ];

  swatches.forEach((s, idx) => {
    const sx = 424 + idx * 82;
    ctx.fillStyle = s.hex;
    ctx.beginPath();
    ctx.roundRect(sx, 324, 68, 34, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(42,35,29,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#6E6254';
    ctx.font = '600 11px Pretendard, sans-serif';
    ctx.fillText(s.label, sx + 4, 375);
    ctx.fillStyle = '#2A231D';
    ctx.font = '600 10px monospace';
    ctx.fillText(s.hex.toUpperCase(), sx + 4, 390);
  });

  // Footer
  ctx.fillStyle = '#8B6420';
  ctx.font = '700 14px Pretendard, sans-serif';
  ctx.fillText('#모라토리엄  #모라자캐  #빌린낮의도시', 424, 436);

  return canvas.toDataURL('image/png');
}
