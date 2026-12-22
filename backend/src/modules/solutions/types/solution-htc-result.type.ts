import { SolutionHtcPoint } from './solution-htc-point.type';

/** Primary HTC result and optional comparison series of one point. */
export type SolutionHtcResult = {
  primary: SolutionHtcPoint;
  comparison: SolutionHtcPoint | null;
};
