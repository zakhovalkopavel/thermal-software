import type { CompoundSelection } from '../../../../materials/types/compound-selection.type';
import type { HtcDataFluidSummary } from '../types/htc-data-fluid-summary.type';

/** Liquid with measured data as a picker entry. */
export function htcDataLiquidOption(fluid: HtcDataFluidSummary): CompoundSelection {
  return {
    source: 'compound',
    id: fluid.compoundId,
    label: fluid.name,
    formula: fluid.formula,
    displayFormula: fluid.displayFormula,
    cas: fluid.cas,
  };
}
