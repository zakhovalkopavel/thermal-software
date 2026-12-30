import { HtcDataSet } from './htc-data-set.type';

/** Every measured set of one fluid. */
export type HtcDataFluid = {
  compoundId: string;
  name: string;
  units: Record<string, string>;
  sets: HtcDataSet[];
};
