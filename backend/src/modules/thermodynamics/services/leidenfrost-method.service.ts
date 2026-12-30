import { Injectable } from '@nestjs/common';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { MINIMUM_FILM } from '../constants/minimum-film.constants';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostResult } from '../types/leidenfrost-result.type';
import { MinimumFilmCheck } from '../types/minimum-film-check.type';
import { LeidenfrostBoundary } from '../utils/leidenfrost-boundary';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { AhmadMinimumFilmService } from './ahmad-minimum-film.service';
import { LeidenfrostClassicalService } from './leidenfrost-classical.service';
import { LeidenfrostImmersionService } from './leidenfrost-immersion.service';
import { LeidenfrostPropsService } from './leidenfrost-props.service';
import { MinimumFilmCheckService } from './minimum-film-check.service';

/** Evaluates one named Leidenfrost method. */
@Injectable()
export class LeidenfrostMethodService {
  constructor(
    private readonly props: LeidenfrostPropsService,
    private readonly checks: MinimumFilmCheckService,
    private readonly classical: LeidenfrostClassicalService,
    private readonly ahmad: AhmadMinimumFilmService,
    private readonly immersion: LeidenfrostImmersionService,
  ) {}

  evaluate(request: LeidenfrostRequest, model: LeidenfrostModel, forced = false): LeidenfrostResult {
    const warnings = this.pressureWarnings(request);
    if (forced) this.forcedWarnings(request, model, warnings);
    switch (model) {
      case LeidenfrostModel.MeasuredCurve:
        return this.classical.curve(request.coolingCurveId);
      case LeidenfrostModel.WaterDroplet:
        return this.classical.droplet();
      case LeidenfrostModel.Kalinin:
        return this.classical.kalinin(request, warnings);
      case LeidenfrostModel.Carbajo:
        return !forced && LeidenfrostIdentity.isSteel(request)
          ? this.immersion.waterSteel(request, warnings)
          : this.classical.carbajo(request, warnings);
      case LeidenfrostModel.CarbajoGeneral:
        return this.immersion.carbajoGeneral(request, warnings);
      case LeidenfrostModel.KalininWetting:
        return this.immersion.kalininWetting(request, warnings);
      case LeidenfrostModel.BaumeisterSimon:
        return this.classical.baumeister(request, warnings);
      case LeidenfrostModel.DeSalvePanella:
        return this.classical.deSalve(request, warnings);
      case LeidenfrostModel.Spiegler:
        return this.classical.spiegler(request, warnings);
      case LeidenfrostModel.Lienhard:
        return this.classical.lienhard(request, warnings);
      case LeidenfrostModel.Dhir:
        return this.classical.dhir(request, warnings);
      case LeidenfrostModel.Ahmad:
        return this.ahmad.evaluate(request, warnings);
      case LeidenfrostModel.Berenson:
        return this.fromCheck(this.checks.evaluate(request).berenson, model, warnings);
      case LeidenfrostModel.Henry:
        return this.fromCheck(this.checks.evaluate(request).henry, model, warnings);
      case LeidenfrostModel.Iloeje:
        return this.fromCheck(this.checks.evaluate(request).iloeje, model, warnings);
      case LeidenfrostModel.GroeneveldStewart:
        return this.fromCheck(this.checks.evaluate(request).groeneveldStewart, model, warnings);
      case LeidenfrostModel.PetersonBajorek:
        return this.peterson(request, warnings);
      default:
        return { warnings, reason: LEIDENFROST.missingLiquidProps };
    }
  }

  private peterson(request: LeidenfrostRequest, warnings: string[]): LeidenfrostResult {
    const T_sat_K = request.T_sat_K ?? this.props.liquid(request)?.T_sat_K;
    if (T_sat_K !== undefined
      && LeidenfrostBoundary.subcoolingK(request, T_sat_K) < LEIDENFROST.petersonSaturationBand_K) {
      warnings.push(LEIDENFROST.petersonNearSaturation);
    }
    return this.fromCheck(
      this.checks.evaluate(request).petersonBajorek, LeidenfrostModel.PetersonBajorek, warnings,
    );
  }

  private fromCheck(
    check: MinimumFilmCheck,
    model: LeidenfrostModel,
    warnings: string[],
  ): LeidenfrostResult {
    const merged = [...warnings, ...check.warnings];
    if (check.temperature_K === undefined) {
      return { warnings: merged, reason: check.reason ?? MINIMUM_FILM.missingProps };
    }
    merged.push(LEIDENFROST.estimate);
    return { temperature_K: check.temperature_K, model, warnings: merged };
  }

  private forcedWarnings(
    request: LeidenfrostRequest,
    model: LeidenfrostModel,
    warnings: string[],
  ): void {
    const liquid = this.props.liquid(request);
    const compoundId = LeidenfrostIdentity.catalogueId(request);
    const T_sat_K = request.T_sat_K ?? liquid?.T_sat_K;
    const massFlux = this.classical.massFlux(request, liquid);
    const wallKnown = this.props.wall(request) !== undefined;
    const inside = this.insideBoundary(request, model, compoundId, T_sat_K, massFlux, wallKnown, liquid?.criticalPressure_Pa);
    if (!inside) warnings.push(LEIDENFROST.forcedOutsideBoundary);
  }

  private insideBoundary(
    request: LeidenfrostRequest,
    model: LeidenfrostModel,
    compoundId: string | undefined,
    T_sat_K: number | undefined,
    massFlux: number,
    wallKnown: boolean,
    criticalPressure_Pa: number | undefined,
  ): boolean {
    if (T_sat_K === undefined && model !== LeidenfrostModel.MeasuredCurve && model !== LeidenfrostModel.WaterDroplet) {
      return true;
    }
    switch (model) {
      case LeidenfrostModel.Iloeje:
        return LeidenfrostBoundary.iloejeInside(request, compoundId, massFlux);
      case LeidenfrostModel.PetersonBajorek:
        return T_sat_K !== undefined && LeidenfrostBoundary.petersonInside(request, compoundId, T_sat_K);
      case LeidenfrostModel.GroeneveldStewart:
        return LeidenfrostBoundary.groeneveldInside(request, compoundId, criticalPressure_Pa);
      case LeidenfrostModel.Carbajo:
        return T_sat_K !== undefined && LeidenfrostBoundary.carbajoInside(request, compoundId, T_sat_K);
      case LeidenfrostModel.Henry:
        return LeidenfrostBoundary.henryInside(request, compoundId, wallKnown);
      case LeidenfrostModel.Berenson:
        return T_sat_K !== undefined
          && LeidenfrostBoundary.berensonInside(request, compoundId, T_sat_K, wallKnown);
      case LeidenfrostModel.Kalinin:
      case LeidenfrostModel.Ahmad:
        return LeidenfrostIdentity.isCryogen(LeidenfrostIdentity.fluidKey(compoundId))
          || LeidenfrostIdentity.isAhmadFluid(compoundId);
      default:
        return true;
    }
  }

  private pressureWarnings(request: LeidenfrostRequest): string[] {
    const liquid = this.props.liquid(request);
    if (!liquid?.criticalPressure_Pa) return [];
    if (request.P_Pa / liquid.criticalPressure_Pa > LEIDENFROST.pressureRatioWarn) {
      return [LEIDENFROST.pressureRatio];
    }
    return [];
  }
}
