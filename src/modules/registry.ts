import type { AxisId, ModuleDef } from '../lib/types';
import { workspaceModule } from './workspace';
import { spatialModule } from './spatial';
import { sequentialModule } from './sequential';
import { temporalModule } from './temporal';
import { relationalModule } from './relational';
import { flexibilityModule } from './flexibility';

/** Assessment order: concrete/visual first, abstract later, speed test last. */
export const MODULES: ModuleDef[] = [
  workspaceModule,
  spatialModule,
  sequentialModule,
  temporalModule,
  relationalModule,
  flexibilityModule,
];

export const BASELINES = Object.fromEntries(
  MODULES.map((m) => [m.id, m.baselineRtMs]),
) as Record<AxisId, number>;
