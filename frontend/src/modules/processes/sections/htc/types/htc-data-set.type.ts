import type { HtcDataConditions } from './htc-data-conditions.type';
import type { HtcDataPoint } from './htc-data-point.type';

export type HtcDataSet = {
  id: string;
  kind: string;
  ref: string;
  pages: string;
  figure?: string;
  conditions: HtcDataConditions;
  points: HtcDataPoint[];
};
