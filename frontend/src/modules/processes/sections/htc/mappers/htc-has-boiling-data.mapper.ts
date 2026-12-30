import { HTC_BOILING_CURVE } from '../constants/htc-boiling-curve.constants';
import type { HtcDataFluidSummary } from '../types/htc-data-fluid-summary.type';

/** True when a liquid has more than peak-flux tables, so the boiling-curve chart can use its data. */
export function htcHasBoilingData(fluid: HtcDataFluidSummary): boolean {
  return Object.keys(fluid.sets).some((kind) => kind !== HTC_BOILING_CURVE.peakKind);
}
