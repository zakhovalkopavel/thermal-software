import { RankedCorrelation } from '../../thermodynamics/types/ranked-correlation.type';
import { RegimeHint } from '../../thermodynamics/types/regime-hint.type';
import { SolutionHtcPoint } from './solution-htc-point.type';

/** Primary HTC result and optional comparison series of one point. */
export type SolutionHtcResult = {
  primary: SolutionHtcPoint;
  comparison: SolutionHtcPoint | null;
  regimeHint: RegimeHint;
  correlations: RankedCorrelation[];
  allCorrelations?: Record<string, { Nu: number; rangeValid: boolean; warning?: string }>;
};
