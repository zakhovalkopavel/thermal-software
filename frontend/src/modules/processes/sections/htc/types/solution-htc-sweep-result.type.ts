import type { SolutionHtcPoint } from './solution-htc-point.type';
import type { SolutionHtcSweepAxis } from './solution-htc-sweep-axis.type';

export type SolutionHtcSweepResult = {
  axis: SolutionHtcSweepAxis;
  primary: SolutionHtcPoint[];
  comparison: SolutionHtcPoint[] | null;
};
