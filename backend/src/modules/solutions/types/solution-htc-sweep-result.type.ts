import { SolutionHtcSweepAxis } from '../enums/solution-htc-sweep-axis.enum';
import { SolutionHtcPoint } from './solution-htc-point.type';

export type SolutionHtcSweepResult = {
  axis: SolutionHtcSweepAxis;
  primary: SolutionHtcPoint[];
  comparison: SolutionHtcPoint[] | null;
};
