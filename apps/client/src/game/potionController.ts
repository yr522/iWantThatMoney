import {
  POTION_COOLDOWN_SEC,
  POTION_DEFS,
  chooseAutoBuyPotion,
  choosePotionToUse,
  countPotionsOfKind,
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
  /** What the character has right now; `onConsume` and `onBuy` change it. */
  stock: () => PotionStock;
  settings: PotionSettings;
  maxHp: number;
  maxMp: number;
  /** Takes one potion from the stock */
  onConsume: (id: PotionId) => void;
  /** Adds an auto-purchase to the stock and charges `cost` */
  onBuy?: (id: PotionId, qty: number, cost: number) => void;
  /** Gold available for auto-buy right now. Omit to disable auto-buy (e.g. manual boss raid). */
  getGold?: () => number;
}

const AUTO_BUY_CHECK_INTERVAL_SEC = 1;

/**
 * Potion runtime shared by dungeon and boss raid: one cooldown per kind
 * (shared by manual and auto use), threshold-based auto use and gold-limited auto purchase.
 */
export class PotionController {
  private readonly cooldown: Record<PotionKind, number> = { hp: 0, mp: 0 };
  private autoBuyTimer = 0;

  constructor(private readonly opts: PotionControllerOptions) {}

  /** The character changed. */
  configure(changed: Partial<Pick<PotionControllerOptions, 'level' | 'settings' | 'maxHp' | 'maxMp'>>) {
    Object.assign(this.opts, changed);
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
    return countPotionsOfKind(this.opts.stock(), kind);
  }

  /** Use one potion of `kind` if owned, off cooldown, and the resource is not already full. */
  tryUse(kind: PotionKind, current: number, max: number): PotionUseResult | null {
    if (this.cooldown[kind] > 0 || current >= max) return null;
    const id = choosePotionToUse(kind, this.opts.stock(), this.opts.level, max - current);
    if (!id) return null;
    const def = POTION_DEFS[id];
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
    const { settings, stock, getGold, onBuy, level, maxHp, maxMp } = this.opts;
    if (!getGold || !onBuy) return;
    const max = kind === 'hp' ? maxHp : maxMp;
    const thr = kind === 'hp' ? settings.hpThreshold : settings.mpThreshold;
    const id = chooseAutoBuyPotion(kind, level, max, thr);
    const qty = planAutoBuy(kind, id, stock(), getGold());
    if (qty <= 0) return;
    onBuy(id, qty, qty * POTION_DEFS[id].price);
  }
}
