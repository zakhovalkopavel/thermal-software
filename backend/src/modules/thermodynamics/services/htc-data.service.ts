import { Injectable, NotFoundException } from '@nestjs/common';
import { CompoundData } from '../../../common/thermal/utils/compound-data/compound-data';
import { HtcDataFluidSummaryDto } from '../dto/dimensionless/htc-data-fluid-summary.dto';
import { HtcDataFluid } from '../types/htc-data-fluid.type';
import { HtcDataStore } from '../utils/htc-data-store';

/** Measured heat-transfer data by fluid. */
@Injectable()
export class HtcDataService {
  /** Fluids with measured data, the one with most points first. */
  list(): HtcDataFluidSummaryDto[] {
    const { compounds } = CompoundData.loadIndex();
    return Object.entries(HtcDataStore.index())
      .map(([compoundId, { name, sets, points }]) => {
        const { hill, displayFormula, cas } = compounds[compoundId];
        return { compoundId, name, formula: hill, displayFormula, cas: cas ?? null, sets, points };
      })
      .sort((a, b) => b.points - a.points);
  }

  /** Every measured set of one fluid. */
  fluid(compoundId: string): HtcDataFluid {
    const fluid = HtcDataStore.fluid(compoundId);
    if (!fluid) throw new NotFoundException(`No measured heat-transfer data for ${compoundId}`);
    return fluid;
  }
}
