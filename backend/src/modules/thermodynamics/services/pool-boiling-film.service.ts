import { BadRequestException, Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CompoundValueBuilder } from '../../../common/thermal/utils/compound-data';
import { CompoundGasConstants } from '../../../common/thermal/utils/compound-data/compound-gas-constants';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { GORENFLO_POOL } from '../constants/gorenflo-pool.constants';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';
import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { GORENFLO_WATER_REFERENCE } from '../data/gorenflo-water-reference.data';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { PoolBoilingInputDto } from '../dto/dimensionless/pool-boiling-input.dto';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';
import { DensityModel } from '../enums/density-model.enum';
import { GasDensity } from '../utils/density/gas-density';
import { KnownFluids } from '../utils/known-fluids';
import { LiquidFluidResolve } from '../utils/liquid-fluid-resolve';
import { HtcBoilingTemperature } from '../utils/htc-boiling-temperature';
import { PoolBoilingCorrelations } from '../utils/pool-boiling-correlations';
import { WaterEnthalpyVaporization } from '../utils/water-enthalpy-vaporization';
import { CompoundFluidPropsService } from './compound-fluid-props.service';

const POOL_PROP_KEYS = [
  'rho_l', 'rho_v', 'mu_l', 'lambda_l', 'Cp_l', 'sigma', 'h_fg', 'Pc_Pa', 'Mr_kg_mol',
] as const;

type PoolPropKey = (typeof POOL_PROP_KEYS)[number];

/**
 * Hybrid nucleate pool-boiling property resolver.
 * Overrides first; missing fields filled from the catalogue liquid.
 * Saturation line: liquid at T_sat, vapour density at T_sat and P.
 */
@Injectable()
export class PoolBoilingFilmService {
  constructor(private readonly compoundFluidProps: CompoundFluidPropsService) {}

  resolve(dto: DimensionlessInputDto): PoolBoilingProps {
    const overrides = dto.poolBoiling ?? {};
    const T_sat_K = HtcBoilingTemperature.saturationK(dto, overrides.T_sat_K);
    const T_wall_K = dto.T_surface_K;
    if (T_wall_K === undefined || !(T_wall_K > 0)) {
      throw new BadRequestException('Pool boiling requires T_surface_K above T_sat.');
    }
    if (!(T_wall_K > T_sat_K)) {
      throw new BadRequestException(
        `Pool boiling requires T_wall > T_sat (got T_sat=${T_sat_K} K, T_wall=${T_wall_K} K).`,
      );
    }

    const partial = this.seedFromOverrides(overrides);
    const water = this.isWater(dto);
    const catalogueId = water ? LIQUID_FLUID.waterCompoundId : this.liquidId(dto);
    if (catalogueId) {
      this.fillAuto(catalogueId, partial, T_sat_K, dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA);
    }

    const missing = POOL_PROP_KEYS.filter((key) => !this.isPositiveFinite(partial[key]));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Incomplete pool-boiling properties: missing ${missing.join(', ')}. `
        + 'Supply them under poolBoiling{} or use a catalogue liquid for auto-resolve.',
      );
    }

    const g = dto.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2;
    const capillary = PoolBoilingCorrelations.capillaryLength(
      partial.sigma!, partial.rho_l!, partial.rho_v!, g,
    );
    if (capillary === undefined) {
      throw new BadRequestException('Pool-boiling capillary length could not be formed.');
    }

    const alpha0 = this.isPositiveFinite(overrides.alpha0_W_m2K)
      ? overrides.alpha0_W_m2K
      : water
        ? GORENFLO_WATER_REFERENCE.alpha0Exp_kW_m2K * GORENFLO_POOL.alpha0_kW_to_W
        : undefined;
    // Gorenflo needs α0; Rohsenow / Cooper / Stephan / Tolubinsky do not.

    return {
      rho_l: partial.rho_l!,
      rho_v: partial.rho_v!,
      mu_l: partial.mu_l!,
      lambda_l: partial.lambda_l!,
      Cp_l: partial.Cp_l!,
      sigma: partial.sigma!,
      h_fg: partial.h_fg!,
      Pc_Pa: partial.Pc_Pa!,
      Mr_kg_mol: partial.Mr_kg_mol!,
      T_sat_K,
      T_wall_K,
      deltaT_K: T_wall_K - T_sat_K,
      P_Pa: dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
      g_m_s2: g,
      Csf: overrides.Csf ?? POOL_BOILING.rohsenowCsf,
      n: overrides.n ?? (water ? POOL_BOILING.rohsenowN : POOL_BOILING.rohsenowOtherN),
      Rp_um: overrides.Rp_um ?? POOL_BOILING.roughnessDefault_um,
      copperCylinder: overrides.copperCylinder === true,
      alpha0_W_m2K: alpha0,
      Ra_um: overrides.Ra_um ?? GORENFLO_POOL.ra0_um,
      capillaryLength_m: capillary,
      isWater: water,
      ...(overrides.stephanClass !== undefined ? { stephanClass: overrides.stephanClass } : {}),
      ...(this.isPositiveFinite(overrides.wallLambda_W_mK)
        ? { wallLambda_W_mK: overrides.wallLambda_W_mK } : {}),
      ...(this.isPositiveFinite(overrides.wallRho_kg_m3)
        ? { wallRho_kg_m3: overrides.wallRho_kg_m3 } : {}),
      ...(this.isPositiveFinite(overrides.wallCp_J_kgK)
        ? { wallCp_J_kgK: overrides.wallCp_J_kgK } : {}),
    };
  }

  private seedFromOverrides(overrides: PoolBoilingInputDto): Partial<Record<PoolPropKey, number>> {
    return {
      rho_l: overrides.rho_l,
      rho_v: overrides.rho_v,
      mu_l: overrides.mu_l,
      lambda_l: overrides.lambda_l,
      Cp_l: overrides.Cp_l,
      sigma: overrides.sigma,
      h_fg: overrides.h_fg,
      Pc_Pa: overrides.Pc_Pa,
      Mr_kg_mol: overrides.Mr_kg_mol,
    };
  }

  private fillAuto(
    catalogueId: string,
    partial: Partial<Record<PoolPropKey, number>>,
    T_sat_K: number,
    P_Pa: number,
  ): void {
    const { compound } = LiquidFluidResolve.compound(undefined, catalogueId);
    const T_props = this.liquidTemperature(compound, T_sat_K, P_Pa);
    const liquid = this.compoundFluidProps.resolve(compound, T_props, P_Pa, true);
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
    if (!this.isPositiveFinite(partial.sigma)) {
      const sigma = new CompoundPropertyResolver(compound).surfaceTension(T_props);
      if (this.isPositiveFinite(sigma)) partial.sigma = sigma;
    }
    if (!this.isPositiveFinite(partial.rho_v)) {
      partial.rho_v = this.vapourDensity(catalogueId, compound.Mr, T_sat_K, P_Pa);
    }
    if (!this.isPositiveFinite(partial.h_fg)) {
      partial.h_fg = this.latentHeat(catalogueId, compound, T_sat_K);
    }
    if (!this.isPositiveFinite(partial.Pc_Pa) || !this.isPositiveFinite(partial.Mr_kg_mol)) {
      const constants = CompoundGasConstants.forCompound(catalogueId);
      if (!this.isPositiveFinite(partial.Pc_Pa) && constants.criticalPressure_Pa) {
        partial.Pc_Pa = constants.criticalPressure_Pa;
      }
      if (!this.isPositiveFinite(partial.Mr_kg_mol) && constants.molecularWeight_kg_mol) {
        partial.Mr_kg_mol = constants.molecularWeight_kg_mol;
      }
    }
  }

  private vapourDensity(
    catalogueId: string, Mr: number, T_sat_K: number, P_Pa: number,
  ): number | undefined {
    if (catalogueId === LIQUID_FLUID.waterCompoundId) {
      return FLUID_REGISTRY.H2O
        ? GasDensity.forCompound(FLUID_REGISTRY.H2O, T_sat_K, P_Pa, DensityModel.Helmholtz)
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
    compound: ReturnType<typeof LiquidFluidResolve.compound>['compound'],
    T_sat_K: number,
  ): number | undefined {
    if (catalogueId === LIQUID_FLUID.waterCompoundId) return WaterEnthalpyVaporization.at(T_sat_K);
    const molar = new CompoundPropertyResolver(compound).enthalpyVaporization(T_sat_K);
    return this.isPositiveFinite(molar) && compound.Mr > 0 ? molar / compound.Mr : undefined;
  }

  private liquidId(dto: DimensionlessInputDto): string | undefined {
    return dto.phase === FluidPhase.Liquid
      ? KnownFluids.liquidCatalogueId(dto.fluid, dto.compoundId)
      : undefined;
  }

  private liquidTemperature(
    compound: ReturnType<typeof LiquidFluidResolve.compound>['compound'],
    T_sat_K: number,
    P_Pa: number,
  ): number {
    const atSat = this.compoundFluidProps.resolve(compound, T_sat_K, P_Pa, true);
    if (this.isPositiveFinite(atSat.Cp_J_kgK) && this.isPositiveFinite(atSat.rho_kg_m3)) {
      return T_sat_K;
    }
    return T_sat_K - POOL_BOILING.saturationPropertyOffset_K;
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
