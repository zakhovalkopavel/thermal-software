import { Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { brentq } from '../../../common/utils/root-finding';
import { BOILING_CURVE } from '../constants/boiling-curve.constants';
import { BoilingCurveModel } from '../types/boiling-curve-model.type';
import { BoilingCurveShape } from '../utils/boiling-curve-shape';
import { naturalConvectionNu } from '../utils/nu-formulas/natural-convection.nu';
import { BoilingPropsService } from './boiling-props.service';

/** Natural convection of the liquid below the start of boiling, and the wall temperature where boiling takes over. */
@Injectable()
export class BoilingConvectionService {
  constructor(private readonly boilingProps: BoilingPropsService) {}

  /** Convective flux from the wall to the bath. No value when a liquid property is missing. */
  flux(model: BoilingCurveModel, deltaT_K: number): number | undefined {
    const difference_K = deltaT_K + model.deltaT_sub_K;
    if (!(difference_K > 0)) return undefined;
    // The liquid film is not hotter than saturation.
    const film_K = Math.min(
      model.T_sat_K + deltaT_K - difference_K / 2,
      model.T_sat_K - BOILING_CURVE.convectionBelowSaturation_K,
    );
    const liquid = this.boilingProps.bath(model.compoundId, film_K, model.P_Pa);
    if (!liquid) return undefined;
    const length_m = model.diameter_m ?? BOILING_CURVE.convectionPlateLength_m;
    const prandtl = (liquid.mu_Pa_s * liquid.cp_J_kgK) / liquid.lambda_W_mK;
    const rayleigh = (PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2 * liquid.beta_1_K * difference_K
      * length_m ** 3 * liquid.rho_kg_m3 ** 2 * prandtl) / liquid.mu_Pa_s ** 2;
    const nusselt = model.diameter_m !== undefined
      ? naturalConvectionNu.churchillChuHorizontal(rayleigh, prandtl)
      : naturalConvectionNu.mcAdamsHotUp(rayleigh);
    return ((nusselt * liquid.lambda_W_mK) / length_m) * difference_K;
  }

  /**
   * Wall superheat where the nucleate flux overtakes convection. No value when a property is
   * missing or when boiling is already stronger at saturation.
   */
  onsetSuperheat(model: BoilingCurveModel): number | undefined {
    const excess = (deltaT_K: number): number => (
      BoilingCurveShape.flux({ ...model, deltaT_K }) - (this.flux(model, deltaT_K) ?? Number.NaN)
    );
    const low = BOILING_CURVE.lowestOnset_K;
    const high = model.peakSuperheat_K;
    if (!(excess(low) < 0) || !(excess(high) > 0)) return undefined;
    return brentq(excess, low, high).root;
  }
}
