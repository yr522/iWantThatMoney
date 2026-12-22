import type { CharacterProfile, DungeonZoneId, HuntGain, HuntGainResult, OwedKill, PartyWorldState, PotionId } from '@moratorium/shared';
import { adjustPotionStock, applyHuntGain } from '@moratorium/shared';
import type { CustomArt } from '../game/customArt';
import type { PartyView } from '../network/plazaClient';
import { startHuntClock } from './huntClock';
import { HuntEngine, type PartyMember } from './huntEngine';

/** The light of a hunt goes to the world in portions, not with every kill. */
const LIGHT_EVERY_MS = 10_000;
/**
 * Hunting alone goes on this long without the server. After that it waits, because the server counts the time as being
 * away and pays the offline reward for it (from OFFLINE_REWARD_MIN_SEC on).
 */
export const OFFLINE_HOLD_MS = 30_000;
const ART_RETRY_MAX_MS = 30_000;

export interface HuntSessionOptions {
  zoneId: DungeonZoneId;
  party: PartyView;
  /** The character that hunts. Changed at once, so a reward is never computed on an old state. */
  getProfile: () => CharacterProfile;
  setProfile: (change: (p: CharacterProfile) => CharacterProfile) => void;
  /** The world's light that this hunt brought. */
  onLight: (amount: number) => void;
  onBossKills: (count: number) => void;
  /** Every tick, for whatever else has to go on behind another tab. */
  onTick: () => void;
  /** Whether the server is needed, and there. */
  isConnected: () => boolean;
  send: (message: object) => boolean;
  leaveParty: () => void;
  loadArt?: (id: string) => Promise<CustomArt>;
}

/** One hunt from entering to leaving. It belongs to the app, not to a screen, and goes on whatever is shown. */
export class HuntSession {
  readonly engine: HuntEngine;
  private readonly stopClock: () => void;
  private members: PartyMember[] = [];
  private light = 0;
  private lightAt = performance.now();
  private connectedAt = performance.now();
  private stopped = false;

  constructor(private readonly opts: HuntSessionOptions) {
    const { party } = opts;
    this.members = this.membersOf(party);
    this.engine = new HuntEngine(
      opts.zoneId,
      {
        profile: opts.getProfile,
        gain: this.gain,
        usePotion: (id: PotionId) => opts.setProfile((p) => adjustPotionStock(p, id, -1)),
        buyPotions: (id: PotionId, qty: number, cost: number) => opts.setProfile((p) => ({ ...adjustPotionStock(p, id, qty), gold: Math.max(0, p.gold - cost) })),
        send: opts.send,
        onPartyLost: () => {
          opts.leaveParty();
          this.setMembers([]);
        },
      },
      { seat: party.seats[opts.getProfile().id] ?? 0, members: this.members },
    );
    for (const m of this.members) this.loadArt(m.id);
    this.stopClock = startHuntClock(this.tick);
  }

  private readonly tick = () => {
    const now = performance.now();
    if (this.opts.isConnected()) this.connectedAt = now;
    this.engine.offline = now - this.connectedAt > OFFLINE_HOLD_MS;
    this.engine.advance(now);
    if (now - this.lightAt >= LIGHT_EVERY_MS) this.giveLight();
    this.opts.onTick();
  };

  private readonly gain = (gain: HuntGain): HuntGainResult => {
    let result!: HuntGainResult;
    this.opts.setProfile((p) => (result = applyHuntGain(p, gain)).profile);
    this.light += gain.light;
    if (gain.bossKills) this.opts.onBossKills(gain.bossKills);
    return result;
  };

  private giveLight() {
    this.lightAt = performance.now();
    if (this.light > 0) this.opts.onLight(this.light);
    this.light = 0;
  }

  /** Real seconds fought so far. */
  get activeSec(): number {
    return Math.floor(this.engine.activeSec);
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    this.stopClock();
    this.engine.stop();
    this.giveLight();
  }

  // ---------- party ----------

  receiveWorld = (state: PartyWorldState) => this.engine.receiveWorld(state);
  receiveKills(kills: OwedKill[]) {
    this.engine.receiveKills(kills);
    if (this.stopped) this.giveLight();
  }
  memberChat = (id: string, text: string) => this.engine.memberChat(id, text);
  memberLeft = (id: string) => this.setMembers(this.members.filter((m) => m.id !== id));

  /** The party as the server knows it after a reconnect. */
  syncParty(party: PartyView) {
    const known = this.members;
    this.setMembers(this.membersOf(party), party.seats[this.opts.getProfile().id]);
    for (const m of this.members) if (!known.includes(m)) this.loadArt(m.id);
  }

  loadArt(id: string, attempt = 0) {
    const isHere = () => !this.stopped && this.members.some((m) => m.id === id);
    this.opts.loadArt?.(id).then(
      (art) => isHere() && this.setMembers(this.members.map((m) => (m.id === id ? { ...m, art } : m))),
      () => window.setTimeout(() => isHere() && this.loadArt(id, attempt + 1), Math.min(ART_RETRY_MAX_MS, 2000 * 2 ** attempt)),
    );
  }

  private membersOf({ others, seats }: PartyView): PartyMember[] {
    return others.map(
      ({ id, nickname, classId, appearance }) => this.members.find((m) => m.id === id) ?? { id, seat: seats[id] ?? 0, nickname, classId, appearance, art: {} },
    );
  }

  private setMembers(members: PartyMember[], seat = this.engine.seat) {
    this.members = members;
    this.engine.setMembers(seat, members);
  }
}
