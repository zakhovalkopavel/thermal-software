import type { CorrelationInfo } from './correlation-info.type';
import type { VelocitySweepPoint } from './velocity-sweep-point.type';

export type HtcVelocityChartProps = {
  points: VelocitySweepPoint[];
  correlation: CorrelationInfo | undefined;
  /** False leaves h alone on the chart, without the Re line and the Re limits. */
  showRe?: boolean;
};
