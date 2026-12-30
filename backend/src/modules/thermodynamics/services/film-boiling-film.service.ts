import { BadRequestException, Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';
import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FilmBoilingInputDto } from '../dto/dimensionless/film-boiling-input.dto';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { FilmBoilingProps } from '../types/film-boiling-props.type';
import { GasDensity } from '../utils/density/gas-density';
import { HtcBoilingTemperature } from '../utils/htc-boiling-temperature';
import { KnownFluids } from '../utils/known-fluids';
import { LiquidFluidResolve } from '../utils/liquid-fluid-resolve';
import { WaterEnthalpyVaporization } from '../utils/water-enthalpy-vaporization';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { CompoundFluidPropsService } from './compound-fluid-props.service';

const FILM_PROP_KEYS = ['rho_l', 'rho_v', 'mu_v', 'lambda_v', 'Cp_v', 'h_fg'] as const;

type FilmPropKey = (typeof FILM_PROP_KEYS)[number];

/**
 * Hybrid film-boiling property resolver.
 * Liquid density at T_sat; vapour transport at T_film. Water auto + overrides.
 */
@Injectable()
export class FilmBoilingFilmService {
  constructor(private readonly compoundFluidProps: CompoundFluidPropsService) {}

  resolve(dto: DimensionlessInputDto): FilmBoilingProps {
    const overrides = dto.filmBoiling ?? {};
    const T_sat_K = HtcBoilingTemperature.saturationK(dto, overrides.T_sat_K);
    const T_wall_K = dto.T_surface_K;
    if (T_wall_K === undefined || !(T_wall_K > 0)) {
      throw new BadRequestException('Film boiling requires T_surface_K above T_sat.');
    }
    if (!(T_wall_K > T_sat_K)) {
      throw new BadRequestException(
        `Film boiling requires T_wall > T_sat (got T_sat=${T_sat_K} K, T_wall=${T_wall_K} K).`,
      );
    }

    const T_film_K = 0.5 * (T_wall_K + T_sat_K);
    const partial = this.seedFromOverrides(overrides);
    if (this.isWater(dto)) {
      this.fillWaterAuto(partial, T_sat_K, T_film_K, dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA);
    }

    const missing = FILM_PROP_KEYS.filter((key) => !this.isPositiveFinite(partial[key]));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Incomplete film-boiling properties: missing ${missing.join(', ')}. `
        + 'Supply them under filmBoiling{} or use water for auto-resolve.',
      );
    }

    return {
      rho_l: partial.rho_l!,
      rho_v: partial.rho_v!,
      mu_v: partial.mu_v!,
      lambda_v: partial.lambda_v!,
      Cp_v: partial.Cp_v!,
      h_fg: partial.h_fg!,
      T_sat_K,
      T_wall_K,
      deltaT_K: T_wall_K - T_sat_K,
      T_film_K,
      g_m_s2: dto.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
      ...(overrides.emissivity !== undefined ? { emissivity: overrides.emissivity } : {}),
      ...(this.isPositiveFinite(partial.sigma) ? { sigma: partial.sigma } : {}),
    };
  }

  private seedFromOverrides(
    overrides: FilmBoilingInputDto,
  ): Partial<Record<FilmPropKey | 'sigma', number>> {
    return {
      rho_l: overrides.rho_l,
      rho_v: overrides.rho_v,
      mu_v: overrides.mu_v,
      lambda_v: overrides.lambda_v,
      Cp_v: overrides.Cp_v,
      h_fg: overrides.h_fg,
      sigma: overrides.sigma,
    };
  }

  private fillWaterAuto(
    partial: Partial<Record<FilmPropKey | 'sigma', number>>,
    T_sat_K: number,
    T_film_K: number,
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
    const vaporCompound = FLUID_REGISTRY.H2O;
    if (vaporCompound) {
      const vapor = this.compoundFluidProps.resolve(vaporCompound, T_film_K, P_Pa);
      if (!this.isPositiveFinite(partial.rho_v)) {
        partial.rho_v = this.isPositiveFinite(vapor.rho_kg_m3)
          ? vapor.rho_kg_m3
          : GasDensity.forCompound(vaporCompound, T_film_K, P_Pa);
      }
      if (!this.isPositiveFinite(partial.mu_v) && this.isPositiveFinite(vapor.mu_Pa_s)) {
        partial.mu_v = vapor.mu_Pa_s;
      }
      if (!this.isPositiveFinite(partial.lambda_v) && this.isPositiveFinite(vapor.lambda)) {
        partial.lambda_v = vapor.lambda;
      }
      if (!this.isPositiveFinite(partial.Cp_v) && this.isPositiveFinite(vapor.Cp_J_kgK)) {
        partial.Cp_v = vapor.Cp_J_kgK;
      }
    }
    if (!this.isPositiveFinite(partial.h_fg)) {
      partial.h_fg = WaterEnthalpyVaporization.at(T_sat_K);
    }
    if (!this.isPositiveFinite(partial.sigma)) {
      const sigma = new CompoundPropertyResolver(compound).surfaceTension(T_liquid_K);
      if (this.isPositiveFinite(sigma)) partial.sigma = sigma;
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
