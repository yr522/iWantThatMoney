import type { DungeonZoneId } from '@moratorium/shared';
import type { HuntStage } from '../stage';
import { forest } from './forest';
import { gate } from './gate';
import { iris } from './iris';
import { meadow } from './meadow';
import { river } from './river';
import { wheat } from './wheat';

export const STAGES: Record<DungeonZoneId, HuntStage> = {
  zone0_meadow: meadow,
  zone1_forest: forest,
  zone2_river: river,
  zone3_wheat: wheat,
  zone4_gate: gate,
  zone5_iris: iris,
};
