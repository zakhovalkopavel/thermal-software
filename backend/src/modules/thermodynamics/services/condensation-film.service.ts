import { BadRequestException, Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CondensationFilmInputDto } from '../dto/dimensionless/condensation-film-input.dto';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { CondensationFilmProps } from '../types/condensation-film-props.type';
import { DensityModel } from '../enums/density-model.enum';
import { GasDensity } from '../utils/density/gas-density';
import { KnownFluids } from '../utils/known-fluids';
import { LiquidFluidResolve } from '../utils/liquid-fluid-resolve';
import { WaterEnthalpyVaporization } from '../utils/water-enthalpy-vaporization';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';
import { CompoundGasConstants } from '../../../common/thermal/utils/compound-data/compound-gas-constants';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { CompoundFluidPropsService } from './compound-fluid-props.service';

/** Film property keys that must be present after resolution. */
const FILM_PROP_KEYS = ['rho_l', 'rho_v', 'mu_l', 'lambda_l', 'Cp_l', 'h_fg'] as const;

type FilmPropKey = (typeof FILM_PROP_KEYS)[number];

/**
 * Hybrid condensation film-property resolver.
 * Overrides first; missing fields filled from water auto (liquid catalogue + H₂O vapour + h_fg).
 */
@Injectable()
export class CondensationFilmService {
  constructor(private readonly compoundFluidProps: CompoundFluidPropsService) {}

  /**
   * Resolve complete film props for condensation Nu.
   * Throws `BadRequestException` when ΔT is invalid or properties remain incomplete.
   */
  resolve(dto: DimensionlessInputDto): CondensationFilmProps {
    const overrides = dto.condensation ?? {};
    const T_sat_K = overrides.T_sat_K ?? dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const T_wall_K = dto.T_surface_K;
    if (T_wall_K === undefined || !(T_wall_K > 0)) {
      throw new BadRequestException(
        'Condensation requires T_surface_K (wall temperature below T_sat).',
      );
    }
    if (!(T_sat_K > T_wall_K)) {
      throw new BadRequestException(
        `Condensation requires T_sat > T_wall (got T_sat=${T_sat_K} K, T_wall=${T_wall_K} K).`,
      );
    }

    const partial = this.seedFromOverrides(overrides);
    if (this.isWater(dto)) {
      this.fillWaterAuto(partial, T_sat_K, T_wall_K, dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA);
    }

    const missing = FILM_PROP_KEYS.filter((key) => !this.isPositiveFinite(partial[key]));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Incomplete condensation film properties: missing ${missing.join(', ')}. `
        + 'Supply them under condensation{} or use water (phase liquid / fluid H2O) for auto-resolve.',
      );
    }

    return {
      rho_l: partial.rho_l!,
      rho_v: partial.rho_v!,
      mu_l: partial.mu_l!,
      lambda_l: partial.lambda_l!,
      Cp_l: partial.Cp_l!,
      h_fg: partial.h_fg!,
      T_sat_K,
      T_wall_K,
      deltaT_K: T_sat_K - T_wall_K,
      g_m_s2: dto.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
      ...this.inTubeFields(dto, overrides),
    };
  }

  private inTubeFields(
    dto: DimensionlessInputDto,
    overrides: CondensationFilmInputDto,
  ): Partial<CondensationFilmProps> {
    if (dto.geometry !== FlowGeometry.CONDENSATION_IN_TUBE) return {};
    const G = overrides.G_kg_m2s;
    const x = overrides.x;
    const a = dto.dimensions?.a;
    if (!(G !== undefined && G > 0) || x === undefined || !(x > 0) || !(x < 1) || !(a !== undefined && a > 0)) {
      throw new BadRequestException(
        'In-tube condensation requires condensation.G_kg_m2s, condensation.x in (0,1), and dimensions.a.',
      );
    }
    let Pc = overrides.Pc_Pa;
    if (!(Pc !== undefined && Pc > 0) && this.isWater(dto)) {
      Pc = CompoundGasConstants.forCompound(LIQUID_FLUID.waterCompoundId).criticalPressure_Pa ?? undefined;
    }
    if (!(Pc !== undefined && Pc > 0)) {
      throw new BadRequestException('In-tube condensation requires condensation.Pc_Pa or water auto.');
    }
    return {
      G_kg_m2s: G,
      x,
      D_m: 2 * a,
      P_Pa: dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
      Pc_Pa: Pc,
    };
  }

  private seedFromOverrides(
    overrides: CondensationFilmInputDto,
  ): Partial<Record<FilmPropKey, number>> {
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
    partial: Partial<Record<FilmPropKey, number>>,
    T_sat_K: number,
    T_wall_K: number,
    P_Pa: number,
  ): void {
    const T_f = 0.5 * (T_sat_K + T_wall_K);
    const { compound } = LiquidFluidResolve.compound(
      undefined,
      LIQUID_FLUID.waterCompoundId,
    );
    const liquid = this.compoundFluidProps.resolve(compound, T_f, P_Pa, true);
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

  /** Water when liquid catalogue id is water, or fluid alias water/H2O. */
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
