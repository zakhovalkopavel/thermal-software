import { Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import {
  CompoundGasConstants,
  CompoundLiquidBounds,
  CompoundLiquidValue,
  CompoundSolidDensity,
} from '../../../common/thermal/utils/compound-data';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { MetalThermalService } from '../../metals/services/metal-thermal.service';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostLiquidProps } from '../types/leidenfrost-liquid-props.type';
import { LeidenfrostWallProps } from '../types/leidenfrost-wall-props.type';
import { LeidenfrostAtomicWeight } from '../utils/leidenfrost-atomic-weight';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { SolidCompoundResolve } from '../utils/solid-compound-resolve';
import { WaterEnthalpyVaporization } from '../utils/water-enthalpy-vaporization';
import { CompoundFluidPropsService } from './compound-fluid-props.service';

/** Resolves liquid and wall properties for the Leidenfrost gate. */
@Injectable()
export class LeidenfrostPropsService {
  constructor(
    private readonly fluidProps: CompoundFluidPropsService,
    private readonly metals: MetalThermalService,
  ) {}

  liquid(request: LeidenfrostRequest): LeidenfrostLiquidProps | undefined {
    const compoundId = LeidenfrostIdentity.catalogueId(request);
    if (!compoundId) return undefined;
    try {
      const compound = CompoundLiquidValue.forTransport(compoundId);
      const resolver = new CompoundPropertyResolver(compound);
      const T_sat_K = request.T_sat_K
        ?? CompoundLiquidBounds.forCompound(compoundId, request.P_Pa).boilingPoint_K
        ?? undefined;
      if (T_sat_K === undefined) return undefined;
      const props = this.fluidProps.resolve(compound, T_sat_K, request.P_Pa, true);
      const constants = CompoundGasConstants.forCompound(compoundId);
      return {
        compoundId,
        T_sat_K,
        criticalTemperature_K: constants.criticalTemperature_K ?? undefined,
        criticalPressure_Pa: constants.criticalPressure_Pa ?? undefined,
        rho_kg_m3: LeidenfrostPropsService.finite(props.rho_kg_m3),
        mu_Pa_s: LeidenfrostPropsService.finite(props.mu_Pa_s),
        cp_J_kgK: LeidenfrostPropsService.finite(props.Cp_J_kgK),
        lambda_W_mK: LeidenfrostPropsService.finite(props.lambda),
        sigma_N_m: LeidenfrostPropsService.finite(resolver.surfaceTension(T_sat_K)),
        h_fg_J_kg: this.latentHeat(compoundId, resolver, compound.Mr, T_sat_K),
        saturatedLiquidEnthalpy_J_kg: compoundId === 'water'
          ? this.waterEnthalpy(resolver, compound.Mr, T_sat_K)
          : undefined,
      };
    } catch {
      return undefined;
    }
  }

  wall(request: LeidenfrostRequest): LeidenfrostWallProps | undefined {
    const atomicWeight = LeidenfrostAtomicWeight.of(request.wallCompoundId, request.wallAtomicWeight);
    if (
      LeidenfrostPropsService.positive(request.wallLambda_W_mK)
      && LeidenfrostPropsService.positive(request.wallRho_kg_m3)
      && LeidenfrostPropsService.positive(request.wallCp_J_kgK)
    ) {
      return {
        lambda_W_mK: request.wallLambda_W_mK!,
        rho_kg_m3: request.wallRho_kg_m3!,
        cp_J_kgK: request.wallCp_J_kgK!,
        ...(atomicWeight !== undefined ? { atomicWeight } : {}),
      };
    }
    if (!request.wallCompoundId) return undefined;
    const T_K = request.T_surface_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    return this.solidWall(request.wallCompoundId, T_K, atomicWeight)
      ?? this.metalWall(request.wallCompoundId, T_K, atomicWeight);
  }

  private latentHeat(
    compoundId: string,
    resolver: CompoundPropertyResolver,
    molarMass: number,
    T_sat_K: number,
  ): number | undefined {
    try {
      if (compoundId === 'water') return WaterEnthalpyVaporization.at(T_sat_K);
      const molar = resolver.enthalpyVaporization(T_sat_K);
      if (!Number.isFinite(molar) || molarMass <= 0) return undefined;
      return molar / molarMass;
    } catch {
      return undefined;
    }
  }

  private waterEnthalpy(
    resolver: CompoundPropertyResolver,
    molarMass: number,
    T_sat_K: number,
  ): number | undefined {
    const T0 = STANDARD_CONDITIONS.ZERO_CELSIUS_K;
    if (!(T_sat_K > T0) || molarMass <= 0) return undefined;
    try {
      const cpAvg = resolver.heatCapacityAverage(T0, T_sat_K);
      if (!Number.isFinite(cpAvg)) return undefined;
      return (cpAvg / molarMass) * (T_sat_K - T0);
    } catch {
      return undefined;
    }
  }

  private solidWall(
    compoundId: string,
    T_K: number,
    atomicWeight: number | undefined,
  ): LeidenfrostWallProps | undefined {
    try {
      const { compound } = SolidCompoundResolve.fromId(compoundId);
      const resolver = new CompoundPropertyResolver(compound);
      const lambda = resolver.thermalConductivity(T_K);
      const cp = resolver.heatCapacity(T_K) / compound.Mr;
      const rho = CompoundSolidDensity.kgPerM3(compoundId);
      if (!LeidenfrostPropsService.positive(lambda) || !LeidenfrostPropsService.positive(cp) || !rho) {
        return undefined;
      }
      return {
        lambda_W_mK: lambda,
        rho_kg_m3: rho,
        cp_J_kgK: cp,
        ...(atomicWeight !== undefined ? { atomicWeight } : {}),
      };
    } catch {
      return undefined;
    }
  }

  private metalWall(
    materialId: string,
    T_K: number,
    atomicWeight: number | undefined,
  ): LeidenfrostWallProps | undefined {
    try {
      const lambda = this.metals.lambda(materialId, T_K);
      const rho = this.metals.density(materialId, T_K);
      const cp = this.metals.specificHeat(materialId, T_K);
      if (!LeidenfrostPropsService.positive(lambda) || !LeidenfrostPropsService.positive(rho)
        || !LeidenfrostPropsService.positive(cp)) {
        return undefined;
      }
      return {
        lambda_W_mK: lambda,
        rho_kg_m3: rho,
        cp_J_kgK: cp,
        ...(atomicWeight !== undefined ? { atomicWeight } : {}),
      };
    } catch {
      return undefined;
    }
  }

  private static finite(value: number): number | undefined {
    return Number.isFinite(value) ? value : undefined;
  }

  private static positive(value: number | undefined): boolean {
    return value !== undefined && Number.isFinite(value) && value > 0;
  }
}
