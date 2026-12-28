import { Injectable } from '@nestjs/common';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { LeidenfrostContact } from '../enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostWallClass } from '../enums/leidenfrost-wall-class.enum';
import { LeidenfrostLiquidProps } from '../types/leidenfrost-liquid-props.type';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostResult } from '../types/leidenfrost-result.type';
import { LeidenfrostWallProps } from '../types/leidenfrost-wall-props.type';
import { BaumeisterSimon } from '../utils/baumeister-simon';
import { CarbajoLeidenfrost } from '../utils/carbajo-leidenfrost';
import { CoolingCurveFilmCollapse } from '../utils/cooling-curve-film-collapse';
import { KalininLeidenfrost } from '../utils/kalinin-leidenfrost';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { LeidenfrostPropsService } from './leidenfrost-props.service';

/** First matching Leidenfrost gate row. Missing inputs return no value. */
@Injectable()
export class LeidenfrostGateService {
  constructor(private readonly props: LeidenfrostPropsService) {}

  evaluate(request: LeidenfrostRequest): LeidenfrostResult {
    if (request.coolingCurveId) return this.fromCurve(request.coolingCurveId);
    const kind = LeidenfrostIdentity.liquidKind(request);
    if (
      kind === LeidenfrostLiquidKind.Oil
      || kind === LeidenfrostLiquidKind.Polymer
      || kind === LeidenfrostLiquidKind.Mixture
    ) {
      return { warnings: [], reason: LEIDENFROST.measuredCurveRequired };
    }
    if (kind === LeidenfrostLiquidKind.Salt) {
      return { warnings: [], reason: LEIDENFROST.saltNoModel };
    }
    const compoundId = LeidenfrostIdentity.catalogueId(request);
    const contact = request.contact ?? LeidenfrostContact.Immersion;
    if (compoundId === 'water' && contact === LeidenfrostContact.Droplet) {
      return {
        temperature_K: LEIDENFROST.waterDropletSpheroid_K,
        model: LeidenfrostModel.WaterDroplet,
        warnings: [LEIDENFROST.dropletSeparation],
      };
    }
    const liquid = this.props.liquid(request);
    const warnings = this.pressureWarnings(liquid, request.P_Pa);
    const massFlux = request.massFlux_kg_m2s ?? 0;
    if (
      LeidenfrostIdentity.isCryogen(compoundId)
      && LeidenfrostIdentity.isPipe(request.geometry)
      && massFlux > 0
    ) {
      return { warnings: [...warnings, LEIDENFROST.pipeFlowHeld], reason: LEIDENFROST.pipeFlowHeld };
    }
    if (LeidenfrostIdentity.isCryogen(compoundId)) {
      return this.kalinin(request, liquid, compoundId, warnings);
    }
    const T_sat_K = request.T_sat_K ?? liquid?.T_sat_K;
    if (
      compoundId === 'water'
      && contact === LeidenfrostContact.Immersion
      && T_sat_K !== undefined
      && request.T_fluid_K < T_sat_K
    ) {
      return this.carbajo(request, liquid, T_sat_K, massFlux, warnings);
    }
    return this.baumeister(request, liquid, compoundId, warnings);
  }

  private fromCurve(curveId: string): LeidenfrostResult {
    const read = CoolingCurveFilmCollapse.read(curveId);
    if (!read) return { warnings: [], reason: LEIDENFROST.missingCurve };
    if (read.noFilmStage || read.temperature_K === undefined) {
      return { warnings: [], reason: LEIDENFROST.noFilmStage, noFilmStage: true };
    }
    return {
      temperature_K: read.temperature_K,
      model: LeidenfrostModel.MeasuredCurve,
      warnings: [],
    };
  }

  private kalinin(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
    compoundId: string | undefined,
    warnings: string[],
  ): LeidenfrostResult {
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.lambda_W_mK || !liquid.rho_kg_m3 || !liquid.cp_J_kgK) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    if (!(LEIDENFROST.kalininTestedIds as readonly string[]).includes(compoundId ?? '')) {
      warnings.push(LEIDENFROST.kalininUntested);
    }
    if (request.wallCoated) warnings.push(LEIDENFROST.kalininCoated);
    warnings.push(LEIDENFROST.estimate);
    return {
      temperature_K: KalininLeidenfrost.temperatureK({
        T_sat_K: liquid.T_sat_K,
        criticalTemperature_K: liquid.criticalTemperature_K,
        liquidLambda: liquid.lambda_W_mK,
        liquidRho: liquid.rho_kg_m3,
        liquidCp: liquid.cp_J_kgK,
        wallLambda: wall.lambda_W_mK,
        wallRho: wall.rho_kg_m3,
        wallCp: wall.cp_J_kgK,
      }),
      model: LeidenfrostModel.Kalinin,
      warnings,
    };
  }

  private carbajo(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
    T_sat_K: number,
    massFlux: number,
    warnings: string[],
  ): LeidenfrostResult {
    const deltaT_sub_K = T_sat_K - request.T_fluid_K;
    const wallClass = LeidenfrostIdentity.wallClass(request);
    if (request.P_Pa >= LEIDENFROST.carbajoShortcutPressure_Pa) warnings.push(LEIDENFROST.carbajoPressure);
    if (wallClass === LeidenfrostWallClass.Stainless && deltaT_sub_K > LEIDENFROST.carbajoStainlessSubcoolingWarn_K) {
      warnings.push(LEIDENFROST.carbajoStainlessSubcooling);
    }
    if (wallClass === LeidenfrostWallClass.Copper) {
      warnings.push(LEIDENFROST.carbajoCopperGamma);
      if (deltaT_sub_K > LEIDENFROST.carbajoCopperSubcoolingWarn_K) {
        warnings.push(LEIDENFROST.carbajoCopperSubcooling);
      }
    }
    const shortcut = request.P_Pa < LEIDENFROST.carbajoShortcutPressure_Pa
      && (wallClass === LeidenfrostWallClass.Stainless || wallClass === LeidenfrostWallClass.Zircaloy);
    if (shortcut) {
      const superheat = wallClass === LeidenfrostWallClass.Stainless
        ? CarbajoLeidenfrost.stainlessShortcutK(deltaT_sub_K)
        : CarbajoLeidenfrost.zircaloyShortcutK(deltaT_sub_K);
      warnings.push(LEIDENFROST.estimate);
      return { temperature_K: T_sat_K + superheat, model: LeidenfrostModel.Carbajo, warnings };
    }
    return this.carbajoGeneral(request, liquid, T_sat_K, deltaT_sub_K, massFlux, warnings);
  }

  private carbajoGeneral(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
    T_sat_K: number,
    deltaT_sub_K: number,
    massFlux: number,
    warnings: string[],
  ): LeidenfrostResult {
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.mu_Pa_s || !liquid.cp_J_kgK
      || !liquid.lambda_W_mK || !liquid.rho_kg_m3 || !liquid.h_fg_J_kg
      || !liquid.saturatedLiquidEnthalpy_J_kg) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    if (request.surfaceFactorGamma === undefined) return { warnings, reason: LEIDENFROST.missingGamma };
    const deltaTiso = CarbajoLeidenfrost.isothermalWaterK(
      liquid.criticalTemperature_K,
      T_sat_K,
      liquid.mu_Pa_s,
    );
    const beta = CarbajoLeidenfrost.beta(
      { lambda: liquid.lambda_W_mK, rho: liquid.rho_kg_m3, cp: liquid.cp_J_kgK },
      { lambda: wall.lambda_W_mK, rho: wall.rho_kg_m3, cp: wall.cp_J_kgK },
    );
    const a = CarbajoLeidenfrost.subcoolingFactor({
      liquidCp: liquid.cp_J_kgK,
      h_fg: liquid.h_fg_J_kg,
      h_f: liquid.saturatedLiquidEnthalpy_J_kg,
      beta,
      wallCp: wall.cp_J_kgK,
      deltaTiso_K: deltaTiso,
    });
    const superheat = CarbajoLeidenfrost.generalSuperheatK({
      deltaTiso_K: deltaTiso,
      beta,
      gamma: request.surfaceFactorGamma,
      massFlux_kg_m2s: massFlux,
      a,
      deltaT_sub_K,
    });
    warnings.push(LEIDENFROST.estimate);
    return { temperature_K: T_sat_K + superheat, model: LeidenfrostModel.Carbajo, warnings };
  }

  private baumeister(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
    compoundId: string | undefined,
    warnings: string[],
  ): LeidenfrostResult {
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.sigma_N_m) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    if (wall.atomicWeight === undefined) {
      return { warnings: [...warnings, LEIDENFROST.alloyAtomicWeight], reason: LEIDENFROST.missingAtomicWeight };
    }
    if (!(LEIDENFROST.baumeisterTestedIds as readonly string[]).includes(compoundId ?? '')) {
      warnings.push(LEIDENFROST.baumeisterUntested);
    }
    warnings.push(LEIDENFROST.estimate);
    return {
      temperature_K: BaumeisterSimon.temperatureK({
        T_f_K: request.T_fluid_K,
        criticalTemperature_K: liquid.criticalTemperature_K,
        wallRho_kg_m3: wall.rho_kg_m3,
        wallAtomicWeight: wall.atomicWeight,
        sigma_N_m: liquid.sigma_N_m,
        wallLambda_W_mK: wall.lambda_W_mK,
        wallCp_J_kgK: wall.cp_J_kgK,
      }),
      model: LeidenfrostModel.BaumeisterSimon,
      warnings,
    };
  }

  private pressureWarnings(liquid: LeidenfrostLiquidProps | undefined, P_Pa: number): string[] {
    if (!liquid?.criticalPressure_Pa) return [];
    if (P_Pa / liquid.criticalPressure_Pa > LEIDENFROST.pressureRatioWarn) {
      return [LEIDENFROST.pressureRatio];
    }
    return [];
  }
}
