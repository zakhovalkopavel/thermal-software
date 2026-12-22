import type { SolutionHtcPoint } from './solution-htc-point.type';

export type SolutionHtcSweepResult = {
  axis: 'temperature' | 'massFraction';
  primary: SolutionHtcPoint[];
  comparison: SolutionHtcPoint[] | null;
};
