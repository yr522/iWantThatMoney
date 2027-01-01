import type { CharacterProfile, FarmTileState } from '@moratorium/shared';

/** Wire shapes of /api/farm/* (mirrors apps/server/src/private/farm.ts). */
export type FarmActionName = 'buy' | 'till' | 'plant' | 'water' | 'harvest' | 'well';

export interface FarmActionBody {
  /** Not needed by `well`, which touches no plot. */
  plotIndex?: number;
  tileIndex?: number;
  cropId?: string;
  /** `buy` only: the price the player saw; the server refuses with `price_changed` if it moved. */
  expectedPrice?: number;
}

export interface FarmTileView extends FarmTileState {
  tileIndex: number;
  grade: number;
  cropId: string | null;
  /** Only present on the viewer's own plots. */
  failCount?: number;
}

export interface FarmPlotView {
  plotIndex: number;
  ownerNickname: string | null;
  isMine: boolean;
  tiles: FarmTileView[];
}

export interface FarmStateView {
  serverNow: number;
  myPlotCount: number;
  nextPlotPrice: number | null;
  /** Waterings left in the viewer's can, and the most it holds. */
  waterLeft: number;
  waterCap: number;
  plots: FarmPlotView[];
}

/** What a harvest actually paid: `amount` includes `bonus`, which is above 0 only on a bountiful harvest (docs/31). */
export interface FarmHarvestResult {
  amount: number;
  bonus: number;
  exp: number;
}

/** One tilling hit: where the tile is now and whether its grade rose. */
export interface FarmTillResult {
  tillProgress: number;
  completed: boolean;
  upgraded: boolean;
  newGrade: number;
}

export interface FarmActionResult {
  /** Absent after `well`. */
  plot?: FarmPlotView;
  /** Present after `water` and `well`. */
  waterLeft?: number;
  /** Present after `till`. */
  tillResult?: FarmTillResult;
  /** Neighbour watering: Life EXP granted. */
  helperExp?: number;
  /** Present after `harvest`. */
  harvest?: FarmHarvestResult;
  /** Present after `buy`. */
  myPlotCount?: number;
  nextPlotPrice?: number | null;
}

/** Thrown by a backend with a message that is safe to show the player. */
export class FarmActionError extends Error {}

/** What a farm backend offers the controller. The private server and the local demo both implement it. */
export interface FarmBackend {
  fetchState(): Promise<FarmStateView>;
  act(action: FarmActionName, body: FarmActionBody): Promise<FarmActionResult>;
}

/** What the scene owner (App) gives Field25DScene for the farm. `remote` is absent in the public/solo demo. */
export interface FarmHost {
  onSuccess?:(action:FarmActionName,qty:number)=>void;
  remote?: FarmBackend;
  /** Asked before anything is done here; says why when it is not allowed. */
  mayAct?: () => boolean;
  /** Latest profile: demo mode reads gold from it. */
  getProfile: () => CharacterProfile;
  /** Demo mode only: apply a local profile change (gold, materials, life EXP). */
  patchProfile: (fn: (p: CharacterProfile) => CharacterProfile) => void;
}
