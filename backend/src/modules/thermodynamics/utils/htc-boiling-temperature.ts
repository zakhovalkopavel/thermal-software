import { CompoundData, CompoundGasBounds, CompoundLiquidBounds } from '../../../common/thermal/utils/compound-data';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { KnownFluids } from './known-fluids';

/** Boiling temperature [K] at the request pressure, or undefined when unsourced. */
export class HtcBoilingTemperature {
  /**
   * Override, else the boiling point at the request pressure, else `T_fluid_K`.
   * Pool and film boiling use this so a subcooled bath is not taken as \(T_\mathrm{sat}\).
   */
  static saturationK(dto: DimensionlessInputDto, override_K?: number): number {
    if (override_K !== undefined) return override_K;
    return HtcBoilingTemperature.of(dto) ?? dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
  }

  static of(dto: DimensionlessInputDto): number | undefined {
    const P_Pa = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    const catalogueId = HtcBoilingTemperature.catalogueId(dto);
    if (!catalogueId) return undefined;
    try {
      if (dto.phase === FluidPhase.Liquid || HtcBoilingTemperature.isWater(dto)) {
        const liquid = CompoundLiquidBounds.forCompound(catalogueId, P_Pa);
        if (liquid.boilingPoint_K != null) return liquid.boilingPoint_K;
      }
      const gas = CompoundGasBounds.forCompound(catalogueId, P_Pa);
      return gas.Tmin_K ?? undefined;
    } catch {
      return undefined;
    }
  }

  static isWater(dto: DimensionlessInputDto): boolean {
    const id = HtcBoilingTemperature.catalogueId(dto);
    if (id === LIQUID_FLUID.waterCompoundId) return true;
    if (dto.fluid && (LIQUID_FLUID.waterFluidKeys as readonly string[]).includes(dto.fluid)) return true;
    const normalized = KnownFluids.normalize(dto.fluid);
    return Boolean(normalized && (LIQUID_FLUID.waterFluidKeys as readonly string[]).includes(normalized));
  }

  private static catalogueId(dto: DimensionlessInputDto): string | undefined {
    if (dto.compoundId) return dto.compoundId;
    if (dto.phase === FluidPhase.Liquid) {
      return KnownFluids.liquidCatalogueId(dto.fluid, dto.compoundId);
    }
    if (HtcBoilingTemperature.namedWater(dto.fluid)) return LIQUID_FLUID.waterCompoundId;
    if (dto.fluid === 'gas_mix' && dto.composition && (dto.composition.H2O ?? 0) > 0) {
      return LIQUID_FLUID.waterCompoundId;
    }
    const fluid = KnownFluids.normalize(dto.fluid);
    if (!fluid || fluid === 'gas_mix') return undefined;
    const compound = FLUID_REGISTRY[fluid];
    const formula = compound?.chemicalFormula;
    if (!formula) return undefined;
    return HtcBoilingTemperature.catalogueIdFromFormula(formula);
  }

  private static catalogueIdFromFormula(formula: string): string | undefined {
    const compounds = CompoundData.loadIndex().compounds;
    for (const entry of Object.values(compounds)) {
      if (entry.hill === formula || entry.displayFormula === formula) return entry.compoundId;
    }
    return undefined;
  }

  private static namedWater(fluid?: string): boolean {
    if (!fluid) return false;
    return (LIQUID_FLUID.waterFluidKeys as readonly string[]).includes(fluid)
      || (LIQUID_FLUID.waterFluidKeys as readonly string[]).includes(KnownFluids.normalize(fluid) ?? '');
  }
}
