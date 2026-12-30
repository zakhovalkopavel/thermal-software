import { HtcDataConditions } from './htc-data-conditions.type';
import { HtcDataPoint } from './htc-data-point.type';

/** One measured series: one fluid, one surface, one set of conditions. */
export type HtcDataSet = {
  id: string;
  kind: string;
  /** RefKey name of the source. */
  ref: string;
  pages: string;
  figure?: string;
  confidence: string;
  origin: { table: string; series?: string };
  conditions: HtcDataConditions;
  points: HtcDataPoint[];
};
