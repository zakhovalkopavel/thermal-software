import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionHtcPoint } from './solution-htc-point.type';

export type SolutionHtcSweepResult = {
  axis: SolutionSweepAxis;
  primary: SolutionHtcPoint[];
  comparison: SolutionHtcPoint[] | null;
};
