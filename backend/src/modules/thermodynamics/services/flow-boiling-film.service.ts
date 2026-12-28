import { BadRequestException, Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { FLOW_BOILING } from '../constants/flow-boiling.constants';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';
import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { KANDLIKAR_FLUID_FACTOR } from '../data/kandlikar-fluid-factor.data';
import { CondensationFilmInputDto } from '../dto/dimensionless/condensation-film-input.dto';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { FlowBoilingProps } from '../types/flow-boiling-props.type';
import { DensityModel } from '../enums/density-model.enum';
import { GasDensity } from '../utils/density/gas-density';
import { KnownFluids } from '../utils/known-fluids';
import { LiquidFluidResolve } from '../utils/liquid-fluid-resolve';
import { WaterEnthalpyVaporization } from '../utils/water-enthalpy-vaporization';
import { CompoundFluidPropsService } from './compound-fluid-props.service';

const FLOW_PROP_KEYS = ['rho_l', 'rho_v', 'mu_l', 'lambda_l', 'Cp_l', 'h_fg'] as const;

type FlowPropKey = (typeof FLOW_PROP_KEYS)[number];

/**
 * Saturation-line flow-boiling property resolver.
 * Liquid and vapour at T_sat. Optional condensation{} overrides fill non-water fluids.
 */
@Injectable()
export class FlowBoilingFilmService {
  constructor(private readonly compoundFluidProps: CompoundFluidPropsService) {}

  resolve(dto: DimensionlessInputDto): FlowBoilingProps {
    const flow = dto.flowBoiling ?? {};
    const G = flow.G_kg_m2s;
    const x = flow.x;
    const q = flow.q_W_m2;
    const a = dto.dimensions?.a;
    if (!(G !== undefined && G > 0) || x === undefined || !(q !== undefined && q > 0)
      || !(a !== undefined && a > 0)) {
      throw new BadRequestException(
        'Flow boiling requires flowBoiling.G_kg_m2s, flowBoiling.x, flowBoiling.q_W_m2 and dimensions.a.',
      );
    }
    if (!(x > 0) || !(x < 1)) {
      throw new BadRequestException('Flow boiling quality x must lie in (0, 1).');
    }
    const T_sat_K = dto.condensation?.T_sat_K ?? dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const P_Pa = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    const partial = this.seedFromOverrides(dto.condensation ?? {});
    if (this.isWater(dto)) this.fillWaterAuto(partial, T_sat_K, P_Pa);
    const missing = FLOW_PROP_KEYS.filter((key) => !this.isPositiveFinite(partial[key]));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Incomplete flow-boiling properties: missing ${missing.join(', ')}. `
        + 'Supply them under condensation{} or use water for auto-resolve.',
      );
    }
    const F_fl = flow.F_fl
      ?? KANDLIKAR_FLUID_FACTOR[dto.compoundId ?? '']
      ?? KANDLIKAR_FLUID_FACTOR[dto.fluid ?? '']
      ?? FLOW_BOILING.kandlikarWaterFfl;
    return {
      rho_l: partial.rho_l!,
      rho_v: partial.rho_v!,
      mu_l: partial.mu_l!,
      lambda_l: partial.lambda_l!,
      Cp_l: partial.Cp_l!,
      h_fg: partial.h_fg!,
      G_kg_m2s: G,
      x,
      q_W_m2: q,
      D_m: 2 * a,
      horizontal: flow.horizontal !== false,
      F_fl,
      g_m_s2: dto.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
    };
  }

  private seedFromOverrides(
    overrides: CondensationFilmInputDto,
  ): Partial<Record<FlowPropKey, number>> {
    return {
      rho_l: overrides.rho_l,
      rho_v: overrides.rho_v,
      mu_l: overrides.mu_l,
      lambda_l: overrides.lambda_l,
      Cp_l: overrides.Cp_l,
      h_fg: overrides.h_fg,
    };
  }

  private fillWaterAuto(
    partial: Partial<Record<FlowPropKey, number>>,
    T_sat_K: number,
    P_Pa: number,
  ): void {
    const { compound } = LiquidFluidResolve.compound(undefined, LIQUID_FLUID.waterCompoundId);
    const atSat = this.compoundFluidProps.resolve(compound, T_sat_K, P_Pa, true);
    const T_liquid_K = this.isPositiveFinite(atSat.rho_kg_m3)
      ? T_sat_K
      : T_sat_K - POOL_BOILING.saturationPropertyOffset_K;
    const liquid = T_liquid_K === T_sat_K
      ? atSat
      : this.compoundFluidProps.resolve(compound, T_liquid_K, P_Pa, true);
    if (!this.isPositiveFinite(partial.rho_l) && this.isPositiveFinite(liquid.rho_kg_m3)) {
      partial.rho_l = liquid.rho_kg_m3;
    }
    if (!this.isPositiveFinite(partial.mu_l) && this.isPositiveFinite(liquid.mu_Pa_s)) {
      partial.mu_l = liquid.mu_Pa_s;
    }
    if (!this.isPositiveFinite(partial.lambda_l) && this.isPositiveFinite(liquid.lambda)) {
      partial.lambda_l = liquid.lambda;
    }
    if (!this.isPositiveFinite(partial.Cp_l) && this.isPositiveFinite(liquid.Cp_J_kgK)) {
      partial.Cp_l = liquid.Cp_J_kgK;
    }
    if (!this.isPositiveFinite(partial.rho_v)) {
      const vapor = FLUID_REGISTRY.H2O;
      if (vapor) partial.rho_v = GasDensity.forCompound(vapor, T_sat_K, P_Pa, DensityModel.Helmholtz);
    }
    if (!this.isPositiveFinite(partial.h_fg)) {
      partial.h_fg = WaterEnthalpyVaporization.at(T_sat_K);
    }
  }

  private isWater(dto: DimensionlessInputDto): boolean {
    if (dto.compoundId === LIQUID_FLUID.waterCompoundId) return true;
    if (dto.phase === FluidPhase.Liquid) {
      const id = KnownFluids.liquidCatalogueId(dto.fluid, dto.compoundId);
      if (id === LIQUID_FLUID.waterCompoundId) return true;
    }
    if (!dto.fluid) return false;
    return (LIQUID_FLUID.waterFluidKeys as readonly string[]).includes(dto.fluid)
      || (LIQUID_FLUID.waterFluidKeys as readonly string[]).includes(
        KnownFluids.normalize(dto.fluid) ?? '',
      );
  }

  private isPositiveFinite(value: number | undefined): value is number {
    return value !== undefined && Number.isFinite(value) && value > 0;
  }
}
