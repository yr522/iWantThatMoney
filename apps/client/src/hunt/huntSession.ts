import type { AutoKillSummary, CharacterProfile, DungeonZoneId, HuntClock, HuntGain, HuntGainResult, OwedKill, PartyWorldState, PotionId } from '@moratorium/shared';
import { addPaidMark, adjustPotionStock, applyHuntGain, paidUpTo, trimKillSummary } from '@moratorium/shared';
import type { CustomArt } from '../game/customArt';
import type { PartyView } from '../network/plazaClient';
import { startHuntClock } from './huntClock';
import { HuntEngine, type HuntTotals, type PartyMember } from './huntEngine';

/** The light of a hunt goes to the world in portions, not with every kill. */
const LIGHT_EVERY_MS = 10_000;
/**
 * Hunting alone goes on this long without the server. After that it waits, because the server counts the time as being
 * away and pays the offline reward for it (from OFFLINE_REWARD_MIN_SEC on).
 */
export const OFFLINE_HOLD_MS = 30_000;
const ART_RETRY_MAX_MS = 30_000;

export interface HuntSessionOptions {
  potionCommand?: (id: PotionId, autoBuy: boolean) => void;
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
  /** The server's word on this run; without it (the demo) the hunt has its full 12 hours. */
  clock?: HuntClock;
  /** The 12 hours are up; the hunt has stopped and paid everything. */
  onTimeLimit?: () => void;
}

/**
 * The profile after a gain, marked with the last server kill it includes. The save carries the mark along, and only
 * that save tells the server the kills were paid (docs/27-background-hunt.md §3-7): until it is stored, the server keeps
 * them and tells them again, and the mark keeps them from being paid twice here.
 */
const withPaidMark = (profile: CharacterProfile, huntId: string | null, n: number): CharacterProfile =>
  huntId && n > paidUpTo(profile.huntPaid, huntId) ? { ...profile, huntPaid: addPaidMark(profile.huntPaid, huntId, n) } : profile;

/** What of `summary` this character state does not include yet. */
const unpaidPart = (profile: CharacterProfile, summary: AutoKillSummary) => trimKillSummary(summary, paidUpTo(profile.huntPaid, summary.huntId));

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
        authoritative: !!opts.potionCommand,
        gain: this.gain,
        usePotion: (id: PotionId) => opts.potionCommand ? opts.potionCommand(id, false) : opts.setProfile((p) => adjustPotionStock(p, id, -1)),
        buyPotions: (id: PotionId, qty: number, cost: number) => opts.potionCommand ? opts.potionCommand(id, true) : opts.setProfile((p) => ({ ...adjustPotionStock(p, id, qty), gold: Math.max(0, p.gold - cost) })),
        send: opts.send,
        onPartyLost: () => {
          opts.leaveParty();
          this.setMembers([]);
        },
        onTimeLimit: () => opts.onTimeLimit?.(),
      },
      { seat: party.seats[opts.getProfile().id] ?? 0, members: this.members },
    );
    const clock = opts.clock ?? party.clock;
    if (clock) this.engine.setClock(clock);
    if (party.self) this.engine.syncSelf(party.self);
    for (const m of this.members) this.loadArt(m.id);
    this.stopClock = startHuntClock(this.tick);
  }

  private readonly tick = () => {
    const now = performance.now();
    const connected = this.opts.isConnected();
    if (connected) this.connectedAt = now;
    this.engine.connected = connected;
    this.engine.offline = now - this.connectedAt > OFFLINE_HOLD_MS;
    this.engine.advance(now);
    if (now - this.lightAt >= LIGHT_EVERY_MS) this.giveLight();
    this.opts.onTick();
  };

  private readonly gain = (gain: HuntGain): HuntGainResult => {
    let result!: HuntGainResult;
    const { huntId, paidKillN } = this.engine;
    this.opts.setProfile((p) => withPaidMark((result = applyHuntGain(p, gain)).profile, huntId, paidKillN));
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

  /** The server's word on how long this run has left. */
  setClock(clock: HuntClock) {
    this.engine.setClock(clock);
  }

  /**
   * Kills the server made for this player while they were away. Those of this hunt are paid into it, so the ones it
   * was also told of one by one are not paid twice; those of another hunt are paid on their own, in their zone.
   */
  applyKillSummary(summary: AutoKillSummary) {
    const left = unpaidPart(this.opts.getProfile(), summary);
    if (!left) return;
    if (left.huntId !== this.engine.huntId) {
      const { getProfile, setProfile, onLight, onBossKills } = this.opts;
      settleKillSummary({ summary: left, getProfile, setProfile, onLight, onBossKills });
      return;
    }
    this.engine.applyKillSummary(left);
    if (this.stopped) this.giveLight();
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
    if (party.self && this.members.length) this.engine.syncSelf(party.self);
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

export interface SettleOptions {
  /** Paid in its own zone. */
  summary: AutoKillSummary;
  getProfile: () => CharacterProfile;
  setProfile: (change: (p: CharacterProfile) => CharacterProfile) => void;
  onLight: (amount: number) => void;
  onBossKills: (count: number) => void;
}

/**
 * Pays a summary of kills that belongs to no hunt running here: one that ended while this player was away (the party
 * broke up, its 12 hours ran out), or an earlier one. The same rolls as in a hunt, without one being shown. What the
 * character's marks say was paid already is left out; the totals are of what was paid now.
 */
export function settleKillSummary({ summary: told, getProfile, setProfile, onLight, onBossKills }: SettleOptions): HuntTotals | null {
  const summary = unpaidPart(getProfile(), told);
  if (!summary) return null;
  let light = 0;
  const engine = new HuntEngine(summary.zoneId, {
    profile: getProfile,
    gain: (gain) => {
      let result!: HuntGainResult;
      setProfile((p) => withPaidMark((result = applyHuntGain(p, gain)).profile, summary.huntId, summary.toN));
      light += gain.light;
      if (gain.bossKills) onBossKills(gain.bossKills);
      return result;
    },
    usePotion: () => {},
    buyPotions: () => {},
    send: () => false,
    onPartyLost: () => {},
  });
  engine.applyKillSummary(summary);
  engine.stop();
  if (light > 0) onLight(light);
  return engine.totals;
}
