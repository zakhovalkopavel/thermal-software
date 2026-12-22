import type { SolutionHtcPoint } from './solution-htc-point.type';

export type SolutionHtcResult = {
  primary: SolutionHtcPoint;
  comparison: SolutionHtcPoint | null;
};
