import type { HtcDataSet } from './htc-data-set.type';

export type HtcDataFluid = {
  compoundId: string;
  name: string;
  sets: HtcDataSet[];
};
