import { Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { CompoundValueBuilder } from '../../../common/thermal/utils/compound-data';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostResult } from '../types/leidenfrost-result.type';
import { AhmadMinimumFilm } from '../utils/ahmad-minimum-film';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { CompoundFluidPropsService } from './compound-fluid-props.service';
import { LeidenfrostPropsService } from './leidenfrost-props.service';

/** Ahmad 2024 T_min and q_min for saturated pool boiling of He, H2, N2 and Ar. */
@Injectable()
export class AhmadMinimumFilmService {
  constructor(
    private readonly props: LeidenfrostPropsService,
    private readonly fluidProps: CompoundFluidPropsService,
  ) {}

  evaluate(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const compoundId = LeidenfrostIdentity.catalogueId(request);
    if (!LeidenfrostIdentity.isAhmadFluid(compoundId)) {
      return { warnings, reason: LEIDENFROST.ahmadFluidOnly };
    }
    const liquid = this.props.liquid(request);
    if (
      !liquid?.criticalTemperature_K
      || !liquid.lambda_W_mK
      || !liquid.rho_kg_m3
      || !liquid.cp_J_kgK
    ) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    const wall = this.props.wall({ ...request, T_surface_K: liquid.T_sat_K });
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    const coated = request.coatingThickness_m !== undefined
      || request.coatingLambda_W_mK !== undefined
      || request.inclination_deg !== undefined;
    if (coated && (
      request.coatingThickness_m === undefined
      || request.coatingLambda_W_mK === undefined
      || request.inclination_deg === undefined
    )) {
      return { warnings, reason: LEIDENFROST.ahmadCoatingInputs };
    }
    const surface = {
      oxidized: Boolean(request.wallOxidized || (request.wallCoated && !coated)),
      coated,
      coatingThickness_m: request.coatingThickness_m,
      coatingLambda_W_mK: request.coatingLambda_W_mK,
      inclination_deg: request.inclination_deg,
    };
    const temperatureFactor = AhmadMinimumFilm.temperatureSurfaceFactor(surface);
    const fluxFactor = AhmadMinimumFilm.fluxSurfaceFactor(surface);
    if (temperatureFactor === undefined || fluxFactor === undefined) {
      return { warnings, reason: LEIDENFROST.ahmadCoatingThickness };
    }
    const liquidInertia = liquid.lambda_W_mK * liquid.rho_kg_m3 * liquid.cp_J_kgK;
    const wallInertia = wall.lambda_W_mK * wall.rho_kg_m3 * wall.cp_J_kgK;
    const temperature = AhmadMinimumFilm.temperatureK({
      T_sat_K: liquid.T_sat_K,
      criticalTemperature_K: liquid.criticalTemperature_K,
      liquidInertia,
      wallInertia,
      surfaceFactor: temperatureFactor,
    });
    const cleanSuperheat = AhmadMinimumFilm.cleanSuperheatK({
      T_sat_K: liquid.T_sat_K,
      criticalTemperature_K: liquid.criticalTemperature_K,
      liquidInertia,
      wallInertia,
    });
    if (temperature === undefined || cleanSuperheat === undefined) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    const vapour = this.vapour(compoundId, liquid.T_sat_K, request.P_Pa);
    const flux = vapour
      ? AhmadMinimumFilm.flux_W_m2({
        vapourCp_J_kgK: vapour.cp,
        vapourLambda_W_mK: vapour.lambda,
        vapourMu_Pa_s: vapour.mu,
        vapourRho_kg_m3: vapour.rho,
        liquidRho_kg_m3: liquid.rho_kg_m3,
        g_m_s2: PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
        cleanSuperheat_K: cleanSuperheat,
        surfaceFactor: fluxFactor,
      })
      : undefined;
    warnings.push(LEIDENFROST.estimate);
    return {
      temperature_K: temperature,
      model: LeidenfrostModel.Ahmad,
      warnings,
      ...(flux !== undefined ? { q_min_W_m2: flux } : {}),
    };
  }

  private vapour(
    compoundId: string | undefined,
    T_K: number,
    P_Pa: number,
  ): { rho: number; lambda: number; mu: number; cp: number } | undefined {
    if (!compoundId) return undefined;
    try {
      const props = this.fluidProps.resolve(CompoundValueBuilder.fromId(compoundId), T_K, P_Pa);
      if (!(props.rho_kg_m3 > 0) || !(props.lambda > 0) || !(props.mu_Pa_s > 0) || !(props.Cp_J_kgK > 0)) {
        return undefined;
      }
      return { rho: props.rho_kg_m3, lambda: props.lambda, mu: props.mu_Pa_s, cp: props.Cp_J_kgK };
    } catch {
      return undefined;
    }
  }
}
