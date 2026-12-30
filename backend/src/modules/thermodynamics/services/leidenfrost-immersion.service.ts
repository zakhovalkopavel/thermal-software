import { Injectable } from '@nestjs/common';
import { KALININ_WETTING } from '../constants/kalinin-wetting.constants';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostResult } from '../types/leidenfrost-result.type';
import { CarbajoLeidenfrost } from '../utils/carbajo-leidenfrost';
import { CarbajoSurfaceGamma } from '../utils/carbajo-surface-gamma';
import { KalininWallSuperheat } from '../utils/kalinin-wall-superheat';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { LeidenfrostClassicalService } from './leidenfrost-classical.service';
import { LeidenfrostPropsService } from './leidenfrost-props.service';

/** Leidenfrost rows for steel in water and for other pure liquids on a known wall. */
@Injectable()
export class LeidenfrostImmersionService {
  constructor(
    private readonly props: LeidenfrostPropsService,
    private readonly classical: LeidenfrostClassicalService,
  ) {}

  /** Water on steel: the larger of Carbajo (55) and Kalinin (62). */
  waterSteel(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const carbajo = this.classical.carbajo(request, [...warnings]);
    const kalinin = this.kalininWetting(request, [...warnings]);
    if (carbajo.temperature_K === undefined) return carbajo;
    if (kalinin.temperature_K === undefined) return carbajo;
    return kalinin.temperature_K > carbajo.temperature_K ? kalinin : carbajo;
  }

  /** `KalininBerlinKostiouk1987` (62). Needs a contact angle for every liquid except water. */
  kalininWetting(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.lambda_W_mK || !liquid.rho_kg_m3 || !liquid.cp_J_kgK) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    const contactAngle_deg = this.contactAngle(request);
    if (contactAngle_deg === undefined) return { warnings, reason: LEIDENFROST.missingContactAngle };
    if (request.contactAngle_deg === undefined) warnings.push(LEIDENFROST.waterAngleAssumed);
    warnings.push(LEIDENFROST.estimate);
    const superheat = KalininWallSuperheat.minimumK({
      criticalTemperature_K: liquid.criticalTemperature_K,
      bathTemperature_K: Math.min(request.T_fluid_K, liquid.T_sat_K),
      beta: CarbajoLeidenfrost.beta(
        { lambda: liquid.lambda_W_mK, rho: liquid.rho_kg_m3, cp: liquid.cp_J_kgK },
        { lambda: wall.lambda_W_mK, rho: wall.rho_kg_m3, cp: wall.cp_J_kgK },
      ),
      contactAngle_deg,
    });
    return { temperature_K: liquid.T_sat_K + superheat, model: LeidenfrostModel.KalininWetting, warnings };
  }

  /** `Carbajo1985` general isothermal form. The bath term is printed for water only and is left out. */
  carbajoGeneral(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const liquid = this.props.liquid(request);
    const wall = this.props.wall(request);
    if (!liquid?.criticalTemperature_K || !liquid.mu_Pa_s || !liquid.lambda_W_mK
      || !liquid.rho_kg_m3 || !liquid.cp_J_kgK) {
      return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
    if (!wall) return { warnings, reason: LEIDENFROST.missingWall };
    if (CarbajoSurfaceGamma.isAssumed(request)) warnings.push(LEIDENFROST.carbajoGammaAssumed);
    if (request.T_fluid_K < liquid.T_sat_K) warnings.push(LEIDENFROST.carbajoGeneralSubcooling);
    warnings.push(LEIDENFROST.carbajoGeneralScatter, LEIDENFROST.estimate);
    const superheat = CarbajoLeidenfrost.generalSuperheatK({
      deltaTiso_K: CarbajoLeidenfrost.isothermalGeneralK(
        liquid.criticalTemperature_K, liquid.T_sat_K, liquid.mu_Pa_s,
      ),
      beta: CarbajoLeidenfrost.beta(
        { lambda: liquid.lambda_W_mK, rho: liquid.rho_kg_m3, cp: liquid.cp_J_kgK },
        { lambda: wall.lambda_W_mK, rho: wall.rho_kg_m3, cp: wall.cp_J_kgK },
      ),
      gamma: CarbajoSurfaceGamma.of(request),
      massFlux_kg_m2s: this.classical.massFlux(request, liquid),
      a: 0,
      deltaT_sub_K: 0,
    });
    return { temperature_K: liquid.T_sat_K + superheat, model: LeidenfrostModel.CarbajoGeneral, warnings };
  }

  private contactAngle(request: LeidenfrostRequest): number | undefined {
    if (request.contactAngle_deg !== undefined) return request.contactAngle_deg;
    if (!LeidenfrostIdentity.isWater(LeidenfrostIdentity.catalogueId(request))) return undefined;
    return request.wallOxidized
      ? KALININ_WETTING.waterOxidizedAngle_deg
      : KALININ_WETTING.waterCleanAngle_deg;
  }
}
