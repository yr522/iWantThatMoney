import type {
  RanchAct, RanchCraftId, RanchFeedId, RanchGain, RanchHarvestResult, RanchKeeperView, RanchSpeciesId, RanchStage, TroughLevel,
} from '@moratorium/shared';
import type { RanchMirror } from './ranchMirror';

/** Shapes of /api/ranch/* and of the ranch messages a page sends (mirrors apps/server/src/private/ranch.ts). */
export type RanchActionName = 'buy' | 'feed' | 'care' | 'harvest' | 'sell' | 'release' | 'craft';

export interface RanchActionBody {
  animalId?: string;
  feed?: RanchFeedId;
  species?: RanchSpeciesId;
  name?: string;
  material?: string;
  amount?: number;
  /** The price the player saw; the server refuses with `price_changed` if it moved. */
  expectedPrice?: number;
  /** What the dairy bench makes, and how often the pot was stirred for it. */
  output?: RanchCraftId;
  stirs?: number;
}

export interface RanchReply {
  gain: RanchGain;
  harvest?: RanchHarvestResult;
  /** Portions that went into the trough, and what is left in the sack. */
  added?: number;
  left?: number;
  animalId?: string;
}

/** What needs no answer; the ranch tells everybody the result. */
export type RanchAsk =
  | { type: 'ranch_sack'; feed: RanchFeedId | null }
  | { type: 'ranch_hold'; animalId: string; act: RanchAct }
  /** Stopped before it was done. */
  | { type: 'ranch_hold'; animalId: null }
  | { type: 'ranch_gather' }
  | { type: 'ranch_thank'; to: string }
  /** Put milk in the pot at the dairy bench; `craft` hands in cheese or butter from it. */
  | { type: 'ranch_stir' }
  | { type: 'ranch_craft_start' };

/** The private server and the local demo both implement it. What happens on the ranch arrives in the `RanchMirror`. */
export interface RanchBackend {
  ask(ask: RanchAsk): void;
  act(action: RanchActionName, body: RanchActionBody): Promise<RanchReply>;
  keeper(): Promise<RanchKeeperView>;
}

/** What the app gives the scene for the ranch. `act` also credits what was earned. */
export interface RanchHost {
  selfId: string;
  mirror: RanchMirror;
  backend: RanchBackend;
  /** Asked before anything is done here; says why when it is not allowed. */
  mayAct: () => boolean;
  onHudChange: (hud: RanchHudSnapshot | null) => void;
  /** Opens the dairy bench. */
  openDairy: () => void;
}

export type RanchDeed =
  | { kind: 'harvest' | 'care' | 'pet'; animalId: string }
  | { kind: 'pour'; feed: RanchFeedId }
  | { kind: 'sack'; feed: RanchFeedId }
  | { kind: 'keeper' }
  | { kind: 'dairy' };

export type RanchMineState = 'sick' | 'hungry' | 'ready' | 'wash' | 'pet' | 'growing';

export interface RanchHudSnapshot {
  paused: boolean;
  /** Inside the fence, where the gather button works. */
  inPen: boolean;
  /** Seconds until the gather button works again. */
  gatherWait: number;
  total: number;
  troughs: { feed: RanchFeedId; food: number; capacity: number; level: TroughLevel; shortInSec: number | null; missing: number; carried: number }[];
  mine: { id: string; name: string; species: RanchSpeciesId; stage: RanchStage; state: RanchMineState; /** Seconds: until it dies when sick, until ready when growing. */ sec: number }[];
  sack: { feed: RanchFeedId; left: number } | null;
  /** What Z does right now. */
  deed: RanchDeed | null;
  deedLabel: string;
  /** The animal Z is about. */
  target: { name: string; owner: string | null; species: RanchSpeciesId; stage: RanchStage; harvestsLeft: number; care: number } | null;
  /** Rubbing an animal right now: the screen catches the pointer until it is done. */
  petting: RanchPetting | null;
  /** The other sack at the storage. */
  otherSack: RanchFeedId | null;
  busy: boolean;
  recent: { id: number; text: string } | null;
}

export interface RanchPetting {
  name: string;
  species: RanchSpeciesId;
  strokes: number;
  need: number;
  /** Answers a wish: done, it counts as care. */
  wished: boolean;
  /** Seconds until it stops by itself. */
  leftSec: number;
}
