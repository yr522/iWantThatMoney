import {
  POTION_COOLDOWN_SEC,
  POTION_DEFS,
  chooseAutoBuyPotion,
  choosePotionToUse,
  countPotionsOfKind,
  getPotionCount,
  planAutoBuy,
  type PotionId,
  type PotionKind,
  type PotionSettings,
  type PotionStock,
} from '@moratorium/shared';

export interface PotionUseResult {
  kind: PotionKind;
  id: PotionId;
  restored: number;
}

export interface PotionControllerOptions {
  level: number;
  stock: PotionStock;
  settings: PotionSettings;
  maxHp: number;
  maxMp: number;
  /** Persist one consumed potion (profile stock is authoritative across scenes) */
  onConsume: (id: PotionId) => void;
  /** Persist an auto-purchase; the scene is responsible for charging `cost` at settlement */
  onBuy?: (id: PotionId, qty: number, cost: number) => void;
  /** Gold available for auto-buy right now. Omit to disable auto-buy (e.g. manual boss raid). */
  getGold?: () => number;
}

const AUTO_BUY_CHECK_INTERVAL_SEC = 1;

/**
 * Per-scene potion runtime shared by dungeon and boss raid: local stock mirror, one cooldown per kind
 * (shared by manual and auto use), threshold-based auto use and gold-limited auto purchase.
 */
export class PotionController {
  private stock: PotionStock;
  private readonly cooldown: Record<PotionKind, number> = { hp: 0, mp: 0 };
  private autoBuyTimer = 0;

  constructor(private readonly opts: PotionControllerOptions) {
    this.stock = { ...opts.stock };
  }

  setMaxHp(maxHp: number) {
    this.opts.maxHp = maxHp;
  }

  tick(dt: number) {
    this.cooldown.hp = Math.max(0, this.cooldown.hp - dt);
    this.cooldown.mp = Math.max(0, this.cooldown.mp - dt);
    if (this.opts.settings.autoBuy && this.opts.getGold) {
      this.autoBuyTimer -= dt;
      if (this.autoBuyTimer <= 0) {
        this.autoBuyTimer = AUTO_BUY_CHECK_INTERVAL_SEC;
        this.refill('hp');
        this.refill('mp');
      }
    }
  }

  getCooldown(kind: PotionKind): number {
    return this.cooldown[kind];
  }

  getCount(kind: PotionKind): number {
    return countPotionsOfKind(this.stock, kind);
  }

  /** Use one potion of `kind` if owned, off cooldown, and the resource is not already full. */
  tryUse(kind: PotionKind, current: number, max: number): PotionUseResult | null {
    if (this.cooldown[kind] > 0 || current >= max) return null;
    const id = choosePotionToUse(kind, this.stock, this.opts.level, max - current);
    if (!id) return null;
    const def = POTION_DEFS[id];
    this.stock[id] = Math.max(0, getPotionCount(this.stock, id) - 1);
    this.cooldown[kind] = POTION_COOLDOWN_SEC;
    this.opts.onConsume(id);
    return { kind, id, restored: Math.min(def.amount, max - current) };
  }

  /** Auto-hunt hook: drink when below the configured thresholds. Caller applies the returned amounts. */
  autoUse(hp: number, mp: number): PotionUseResult[] {
    const out: PotionUseResult[] = [];
    const { hpThreshold, mpThreshold } = this.opts.settings;
    if (hp < this.opts.maxHp * hpThreshold) {
      const r = this.tryUse('hp', hp, this.opts.maxHp);
      if (r) out.push(r);
    }
    if (mp < this.opts.maxMp * mpThreshold) {
      const r = this.tryUse('mp', mp, this.opts.maxMp);
      if (r) out.push(r);
    }
    return out;
  }

  private refill(kind: PotionKind) {
    const { settings, getGold, onBuy, level, maxHp, maxMp } = this.opts;
    if (!getGold || !onBuy) return;
    const max = kind === 'hp' ? maxHp : maxMp;
    const thr = kind === 'hp' ? settings.hpThreshold : settings.mpThreshold;
    const id = chooseAutoBuyPotion(kind, level, max, thr);
    const qty = planAutoBuy(kind, id, this.stock, getGold());
    if (qty <= 0) return;
    this.stock[id] = getPotionCount(this.stock, id) + qty;
    onBuy(id, qty, qty * POTION_DEFS[id].price);
  }
}
