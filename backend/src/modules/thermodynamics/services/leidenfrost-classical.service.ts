import { Injectable } from '@nestjs/common';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostWallClass } from '../enums/leidenfrost-wall-class.enum';
import { LeidenfrostLiquidProps } from '../types/leidenfrost-liquid-props.type';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostResult } from '../types/leidenfrost-result.type';
import { BaumeisterSimon } from '../utils/baumeister-simon';
import { CarbajoLeidenfrost } from '../utils/carbajo-leidenfrost';
import { CarbajoSurfaceGamma } from '../utils/carbajo-surface-gamma';
import { CoolingCurveFilmCollapse } from '../utils/cooling-curve-film-collapse';
import { DeSalvePanella } from '../utils/de-salve-panella';
import { DhirMinimumFilm } from '../utils/dhir-minimum-film';
import { KalininLeidenfrost } from '../utils/kalinin-leidenfrost';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { LienhardSuperheat } from '../utils/lienhard-superheat';
import { SpieglerSuperheat } from '../utils/spiegler-superheat';
import { LeidenfrostPropsService } from './leidenfrost-props.service';

/** Evaluates the Leidenfrost formulas that do not need a film-temperature root. */
@Injectable()
export class LeidenfrostClassicalService {
  constructor(private readonly props: LeidenfrostPropsService) {}

  curve(curveId: string | undefined): LeidenfrostResult {
    if (!curveId) return { warnings: [], reason: LEIDENFROST.missingCurve };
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

  droplet(): LeidenfrostResult {
    return {
      temperature_K: LEIDENFROST.waterDropletSpheroid_K,
      model: LeidenfrostModel.WaterDroplet,
      warnings: [LEIDENFROST.dropletSeparation],
    };
  }

  kalinin(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.lambda_W_mK || !liquid.rho_kg_m3 || !liquid.cp_J_kgK) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    if (!(LEIDENFROST.kalininTestedIds as readonly string[]).includes(
      LeidenfrostIdentity.fluidKey(LeidenfrostIdentity.catalogueId(request)),
    )) {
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

  carbajo(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    const T_sat_K = request.T_sat_K ?? liquid?.T_sat_K;
    if (T_sat_K === undefined) return { warnings, reason: LEIDENFROST.missingLiquidProps };
    const deltaT_sub_K = Math.max(0, T_sat_K - request.T_fluid_K);
    const wallClass = LeidenfrostIdentity.wallClass(request);
    if (request.P_Pa >= LEIDENFROST.carbajoShortcutPressure_Pa) warnings.push(LEIDENFROST.carbajoPressure);
    if (LeidenfrostIdentity.isSteel(request) && deltaT_sub_K > LEIDENFROST.carbajoStainlessSubcoolingWarn_K) {
      warnings.push(LEIDENFROST.carbajoStainlessSubcooling);
    }
    if (wallClass === LeidenfrostWallClass.Copper) {
      if (deltaT_sub_K > 0) warnings.push(LEIDENFROST.carbajoCopperGamma);
      if (deltaT_sub_K > LEIDENFROST.carbajoCopperSubcoolingWarn_K) {
        warnings.push(LEIDENFROST.carbajoCopperSubcooling);
      }
    }
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.mu_Pa_s || !liquid.cp_J_kgK
      || !liquid.lambda_W_mK || !liquid.rho_kg_m3 || !liquid.h_fg_J_kg
      || !liquid.saturatedLiquidEnthalpy_J_kg) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    if (CarbajoSurfaceGamma.isAssumed(request)) warnings.push(LEIDENFROST.carbajoGammaAssumed);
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
      gamma: CarbajoSurfaceGamma.of(request),
      massFlux_kg_m2s: this.massFlux(request, liquid),
      a,
      deltaT_sub_K,
    });
    warnings.push(LEIDENFROST.estimate);
    return { temperature_K: T_sat_K + superheat, model: LeidenfrostModel.Carbajo, warnings };
  }

  baumeister(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.sigma_N_m) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    if (wall.atomicWeight === undefined) {
      return { warnings: [...warnings, LEIDENFROST.alloyAtomicWeight], reason: LEIDENFROST.missingAtomicWeight };
    }
    const compoundId = LeidenfrostIdentity.fluidKey(LeidenfrostIdentity.catalogueId(request));
    if (!(LEIDENFROST.baumeisterTestedIds as readonly string[]).includes(compoundId)) {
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

  deSalve(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K) return { warnings, reason: LEIDENFROST.missingLiquidProps };
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    warnings.push(LEIDENFROST.deSalveForced, LEIDENFROST.estimate);
    return {
      temperature_K: DeSalvePanella.temperatureK({
        T_sat_K: liquid.T_sat_K,
        criticalTemperature_K: liquid.criticalTemperature_K,
        massFlux_kg_m2s: this.massFlux(request, liquid),
        wallLambda: wall.lambda_W_mK,
        wallRho: wall.rho_kg_m3,
        wallCp: wall.cp_J_kgK,
      }),
      model: LeidenfrostModel.DeSalvePanella,
      warnings,
    };
  }

  spiegler(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    const temperature = liquid?.criticalTemperature_K === undefined
      ? undefined
      : SpieglerSuperheat.temperatureK(liquid.criticalTemperature_K);
    if (temperature === undefined) return { warnings, reason: LEIDENFROST.missingLiquidProps };
    warnings.push(LEIDENFROST.spieglerZeroPressure, LEIDENFROST.estimate);
    return { temperature_K: temperature, model: LeidenfrostModel.Spiegler, warnings };
  }

  lienhard(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    if (!liquid?.criticalTemperature_K) return { warnings, reason: LEIDENFROST.missingLiquidProps };
    const temperature = LienhardSuperheat.temperatureK(liquid.T_sat_K, liquid.criticalTemperature_K);
    if (temperature === undefined) return { warnings, reason: LEIDENFROST.missingLiquidProps };
    warnings.push(LEIDENFROST.estimate);
    return { temperature_K: temperature, model: LeidenfrostModel.Lienhard, warnings };
  }

  dhir(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    if (!LeidenfrostIdentity.isWater(LeidenfrostIdentity.catalogueId(request))) {
      return { warnings, reason: LEIDENFROST.waterOnlyMethod };
    }
    const liquid = this.props.liquid(request);
    const T_sat_K = request.T_sat_K ?? liquid?.T_sat_K;
    if (T_sat_K === undefined) return { warnings, reason: LEIDENFROST.missingLiquidProps };
    const deltaT_sub_K = Math.max(0, T_sat_K - request.T_fluid_K);
    if (deltaT_sub_K > LEIDENFROST.dhirSubcoolingMax_K) {
      warnings.push(LEIDENFROST.forcedOutsideBoundary);
    }
    warnings.push(LEIDENFROST.estimate);
    return {
      temperature_K: DhirMinimumFilm.temperatureK(deltaT_sub_K),
      model: LeidenfrostModel.Dhir,
      warnings,
    };
  }

  massFlux(request: LeidenfrostRequest, liquid: LeidenfrostLiquidProps | undefined): number {
    const massFlux = request.massFlux_kg_m2s ?? 0;
    if (massFlux > 0) return massFlux;
    const velocity = request.w_m_s ?? 0;
    if (!(velocity > 0)) return 0;
    const rho = this.props.liquidDensity(request) ?? liquid?.rho_kg_m3;
    return rho !== undefined ? rho * velocity : 0;
  }
}
