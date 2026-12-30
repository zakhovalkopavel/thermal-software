import type { SolutionHtcRequest } from './solution-htc-request.type';
import type { SolutionHtcSweepAxis } from './solution-htc-sweep-axis.type';

export type SolutionHtcSweepRequest = Omit<SolutionHtcRequest, 'T_surface_K' | 'massFraction' | 'temperatureK'> & {
  axis: SolutionHtcSweepAxis;
  from: number;
  to: number;
  pointCount: number;
  T_surface_K?: number;
  massFraction?: number;
  temperatureK?: number;
};
