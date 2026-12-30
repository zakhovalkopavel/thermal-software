import { BadRequestException, Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CompoundValueBuilder } from '../../../common/thermal/utils/compound-data';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';
import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { ChfInputDto } from '../dto/dimensionless/chf-input.dto';
import { ChfOverridesDto } from '../dto/dimensionless/chf-overrides.dto';
import { ChfProps } from '../types/chf-props.type';
import { DensityModel } from '../enums/density-model.enum';
import { GasDensity } from '../utils/density/gas-density';
import { KnownFluids } from '../utils/known-fluids';
import { LiquidFluidResolve } from '../utils/liquid-fluid-resolve';
import { WaterEnthalpyVaporization } from '../utils/water-enthalpy-vaporization';
import { CompoundFluidPropsService } from './compound-fluid-props.service';

const CHF_PROP_KEYS = ['rho_l', 'rho_v', 'mu_l', 'Cp_l', 'sigma', 'h_fg'] as const;

type ChfPropKey = (typeof CHF_PROP_KEYS)[number];

/** Saturation-line CHF property resolver. Catalogue liquid auto plus overrides. */
@Injectable()
export class ChfFilmService {
  constructor(private readonly compoundFluidProps: CompoundFluidPropsService) {}

  resolve(dto: ChfInputDto): ChfProps {
    const T_sat_K = dto.T_sat_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const P_Pa = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    const partial = this.seedFromOverrides(dto.overrides ?? {});
    this.fillCatalogueAuto(dto, partial, T_sat_K, P_Pa);
    const missing = CHF_PROP_KEYS.filter((key) => !this.isPositiveFinite(partial[key]));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Incomplete CHF properties: missing ${missing.join(', ')}. `
        + 'Supply them under overrides{} or use a catalogue liquid for auto-resolve.',
      );
    }
    return {
      rho_l: partial.rho_l!,
      rho_v: partial.rho_v!,
      mu_l: partial.mu_l!,
      Cp_l: partial.Cp_l!,
      sigma: partial.sigma!,
      h_fg: partial.h_fg!,
      g_m_s2: dto.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
    };
  }

  /**
   * True when the request names water, or names no liquid and overrides nothing.
   * Overrides without a liquid name can describe an aqueous solution, so they do not count as water.
   */
  isPureWater(dto: ChfInputDto): boolean {
    if (!dto.fluid && !dto.compoundId) return dto.overrides === undefined;
    return this.catalogueId(dto) === LIQUID_FLUID.waterCompoundId;
  }

  private seedFromOverrides(overrides: ChfOverridesDto): Partial<Record<ChfPropKey, number>> {
    return {
      rho_l: overrides.rho_l,
      rho_v: overrides.rho_v,
      mu_l: overrides.mu_l,
      Cp_l: overrides.Cp_l,
      sigma: overrides.sigma,
      h_fg: overrides.h_fg,
    };
  }

  private fillCatalogueAuto(
    dto: ChfInputDto,
    partial: Partial<Record<ChfPropKey, number>>,
    T_sat_K: number,
    P_Pa: number,
  ): void {
    const catalogueId = this.catalogueId(dto);
    if (!catalogueId) return;
    const { compound } = LiquidFluidResolve.compound(undefined, catalogueId);
    const atSat = this.compoundFluidProps.resolve(compound, T_sat_K, P_Pa, true);
    const T_liquid_K = this.isPositiveFinite(atSat.rho_kg_m3)
      ? T_sat_K
      : T_sat_K - POOL_BOILING.saturationPropertyOffset_K;
    const liquid = T_liquid_K === T_sat_K
      ? atSat
      : this.compoundFluidProps.resolve(compound, T_liquid_K, P_Pa, true);
    const resolver = new CompoundPropertyResolver(compound);
    if (!this.isPositiveFinite(partial.rho_l) && this.isPositiveFinite(liquid.rho_kg_m3)) {
      partial.rho_l = liquid.rho_kg_m3;
    }
    if (!this.isPositiveFinite(partial.mu_l) && this.isPositiveFinite(liquid.mu_Pa_s)) {
      partial.mu_l = liquid.mu_Pa_s;
    }
    if (!this.isPositiveFinite(partial.Cp_l) && this.isPositiveFinite(liquid.Cp_J_kgK)) {
      partial.Cp_l = liquid.Cp_J_kgK;
    }
    if (!this.isPositiveFinite(partial.sigma)) {
      const sigma = resolver.surfaceTension(T_liquid_K);
      if (this.isPositiveFinite(sigma)) partial.sigma = sigma;
    }
    if (!this.isPositiveFinite(partial.rho_v)) {
      partial.rho_v = this.vapourDensity(catalogueId, compound.Mr, T_sat_K, P_Pa);
    }
    if (!this.isPositiveFinite(partial.h_fg)) {
      partial.h_fg = this.latentHeat(catalogueId, resolver, compound.Mr, T_sat_K);
    }
  }

  private vapourDensity(
    catalogueId: string,
    Mr: number,
    T_sat_K: number,
    P_Pa: number,
  ): number | undefined {
    if (catalogueId === LIQUID_FLUID.waterCompoundId) {
      const vapor = FLUID_REGISTRY.H2O;
      return vapor
        ? GasDensity.forCompound(vapor, T_sat_K, P_Pa, DensityModel.Helmholtz)
        : undefined;
    }
    try {
      const gas = CompoundValueBuilder.fromId(catalogueId);
      const rho = this.compoundFluidProps.resolve(gas, T_sat_K, P_Pa).rho_kg_m3;
      if (this.isPositiveFinite(rho)) return rho;
    } catch {
      // Ideal-gas fallback when gas equations are missing.
    }
    return this.isPositiveFinite(Mr) ? GasDensity.ideal(Mr, T_sat_K, P_Pa) : undefined;
  }

  private latentHeat(
    catalogueId: string,
    resolver: CompoundPropertyResolver,
    Mr: number,
    T_sat_K: number,
  ): number | undefined {
    if (catalogueId === LIQUID_FLUID.waterCompoundId) {
      return WaterEnthalpyVaporization.at(T_sat_K);
    }
    const molar = resolver.enthalpyVaporization(T_sat_K);
    if (!this.isPositiveFinite(molar) || !(Mr > 0)) return undefined;
    return molar / Mr;
  }

  private catalogueId(dto: ChfInputDto): string | undefined {
    const id = KnownFluids.liquidCatalogueId(dto.fluid, dto.compoundId);
    if (id) return id;
    if (!dto.fluid && !dto.compoundId) return LIQUID_FLUID.waterCompoundId;
    return undefined;
  }

  private isPositiveFinite(value: number | undefined): value is number {
    return value !== undefined && Number.isFinite(value) && value > 0;
  }
}
