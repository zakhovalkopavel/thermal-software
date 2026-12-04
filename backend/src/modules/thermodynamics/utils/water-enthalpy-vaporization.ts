import { CompoundLiquidValue } from '../../../common/thermal/utils/compound-data';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';

/**
 * Mass-specific latent heat of vaporization for liquid water.
 * Stateless — coefficients come from compound-data PPDS-12 (`RefKey.VDI2010`).
 */
export class WaterEnthalpyVaporization {
  /**
   * h_fg(T) [J/kg] at saturation temperature T [K].
   * Evaluates molar ΔH_vap via `CompoundPropertyResolver`, then divides by Mr.
   */
  static at(T_K: number): number {
    const compound = CompoundLiquidValue.forTransport(LIQUID_FLUID.waterCompoundId);
    const resolver = new CompoundPropertyResolver(compound);
    const deltaH_J_mol = resolver.enthalpyVaporization(T_K);
    if (!Number.isFinite(deltaH_J_mol) || compound.Mr <= 0) {
      throw new Error(`Water h_fg unavailable at T=${T_K} K`);
    }
    return deltaH_J_mol / compound.Mr;
  }
}
