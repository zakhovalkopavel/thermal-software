import type { CorrelationComparison } from './correlation-comparison.type';
import type { RankedCorrelation } from './ranked-correlation.type';
import type { RegimeHint } from './regime-hint.type';
import type { SolutionHtcPoint } from './solution-htc-point.type';

export type SolutionHtcResult = {
  primary: SolutionHtcPoint;
  comparison: SolutionHtcPoint | null;
  regimeHint?: RegimeHint;
  correlations?: RankedCorrelation[];
  allCorrelations?: Record<string, CorrelationComparison>;
};
