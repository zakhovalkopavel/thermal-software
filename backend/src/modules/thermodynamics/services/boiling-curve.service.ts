import { Injectable } from '@nestjs/common';
import { BOILING_CURVE } from '../constants/boiling-curve.constants';
import { BoilingCurveInputDto } from '../dto/dimensionless/boiling-curve-input.dto';
import { BoilingCurveRegime } from '../enums/boiling-curve-regime.enum';
import { BoilingCurveAnchor } from '../types/boiling-curve-anchor.type';
import { BoilingCurveModel } from '../types/boiling-curve-model.type';
import { BoilingCurvePoint } from '../types/boiling-curve-point.type';
import { BoilingCurveAt } from '../types/boiling-curve-at.type';
import { BoilingCurveResult } from '../types/boiling-curve-result.type';
import { BoilingCurveShape } from '../utils/boiling-curve-shape';
import { BoilingConvectionService } from './boiling-convection.service';
import { BoilingCurveModelService } from './boiling-curve-model.service';

/** Boiling curve of a pure liquid: convection, nucleate, transition and film boiling. */
@Injectable()
export class BoilingCurveService {
  constructor(
    private readonly models: BoilingCurveModelService,
    private readonly convection: BoilingConvectionService,
  ) {}

  evaluate(dto: BoilingCurveInputDto): BoilingCurveResult {
    const model = this.models.form(dto);
    if ('reason' in model) {
      return { points: [], warnings: [...new Set(model.warnings)], reason: model.reason };
    }
    const onset_K = this.convection.onsetSuperheat(model);
    const onsetFlux = onset_K === undefined ? undefined : this.convection.flux(model, onset_K);
    const convects = this.convection.flux(model, BOILING_CURVE.firstSuperheat_K) !== undefined;
    return {
      compoundId: model.compoundId,
      T_sat_K: model.T_sat_K,
      T_bath_K: model.T_sat_K - model.deltaT_sub_K,
      P_Pa: model.P_Pa,
      ...(onset_K !== undefined && onsetFlux !== undefined
        ? { onset: BoilingCurveService.anchor(model, onset_K, onsetFlux, BOILING_CURVE.onsetMethod) }
        : {}),
      peak: BoilingCurveService.anchor(
        model, model.peakSuperheat_K, model.peakFlux_W_m2, model.peakMethod, model.peakFluxMethod,
      ),
      minimum: BoilingCurveService.anchor(
        model, model.minimumSuperheat_K, model.minimumFlux_W_m2, model.minimumMethod,
        BOILING_CURVE.minimumFluxMethod,
      ),
      points: this.sample(model, dto, onset_K),
      warnings: convects ? model.warnings : [...model.warnings, BOILING_CURVE.missingConvection],
    };
  }

  /** Curve state at one wall and the wall temperature of the peak. No value when no curve is formed. */
  at(
    dto: BoilingCurveInputDto,
    T_wall_K: number,
  ): BoilingCurveAt | undefined {
    const model = this.models.form(dto);
    if ('reason' in model) return undefined;
    const point = T_wall_K > model.T_sat_K ? this.point(model, T_wall_K - model.T_sat_K) : undefined;
    return {
      peakTemperature_K: model.T_sat_K + model.peakSuperheat_K,
      peakFlux_W_m2: model.peakFlux_W_m2,
      peakMethod: model.peakMethod,
      peakFluxMethod: model.peakFluxMethod,
      minimumTemperature_K: model.T_sat_K + model.minimumSuperheat_K,
      minimumFlux_W_m2: model.minimumFlux_W_m2,
      minimumMethod: model.minimumMethod,
      minimumFluxMethod: BOILING_CURVE.minimumFluxMethod,
      ...(point ? { point } : {}),
    };
  }

  private sample(
    model: BoilingCurveModel, dto: BoilingCurveInputDto, onset_K: number | undefined,
  ): BoilingCurvePoint[] {
    const total = dto.pointCount ?? BOILING_CURVE.defaultPoints;
    const below = model.deltaT_sub_K > 0 ? Math.round(total * BOILING_CURVE.convectionShare) : 0;
    const count = total - below;
    const last = dto.T_wall_max_K !== undefined
      ? dto.T_wall_max_K - model.T_sat_K
      : model.minimumSuperheat_K * BOILING_CURVE.endRatio;
    const first = Math.min(BOILING_CURVE.firstSuperheat_K, model.peakSuperheat_K);
    // Even ratios up to the peak, even steps beyond it.
    const rise = last > model.peakSuperheat_K ? Math.ceil(count / 2) : count;
    const top = Math.min(last, model.peakSuperheat_K);
    const grid = Array.from({ length: count }, (_, index) => (index < rise
      ? first * (top / first) ** (index / (rise - 1))
      : top + ((last - top) * (index + 1 - rise)) / (count - rise)));
    // Even steps from just above the bath up to saturation.
    const cold = Array.from({ length: below }, (_, index) => -model.deltaT_sub_K * (1 - (index + 1) / below));
    const anchors = [onset_K, model.peakSuperheat_K, model.minimumSuperheat_K]
      .filter((value): value is number => value !== undefined);
    return [...new Set([...cold, ...grid, ...anchors])]
      .filter((value) => value <= last)
      .sort((a, b) => a - b)
      .map((deltaT_K) => this.point(model, deltaT_K))
      .filter((point): point is BoilingCurvePoint => point !== undefined);
  }

  private point(model: BoilingCurveModel, deltaT_K: number): BoilingCurvePoint | undefined {
    const convection = deltaT_K < model.peakSuperheat_K ? this.convection.flux(model, deltaT_K) : undefined;
    const boiling = deltaT_K > 0 ? this.boilingPoint(model, deltaT_K) : undefined;
    if (convection === undefined || (boiling && boiling.q_W_m2 >= convection)) return boiling;
    return {
      T_wall_K: model.T_sat_K + deltaT_K,
      q_W_m2: convection,
      h_W_m2K: convection / (deltaT_K + model.deltaT_sub_K),
      regime: BoilingCurveRegime.Convection,
    };
  }

  private boilingPoint(model: BoilingCurveModel, deltaT_K: number): BoilingCurvePoint | undefined {
    const film = deltaT_K > model.minimumSuperheat_K;
    const q = film
      ? this.models.filmFlux(model, deltaT_K)
      : BoilingCurveShape.flux({ ...model, deltaT_K });
    if (q === undefined) return undefined;
    const wetted = deltaT_K <= model.peakSuperheat_K
      ? BoilingCurveRegime.Nucleate
      : BoilingCurveRegime.Transition;
    return {
      T_wall_K: model.T_sat_K + deltaT_K,
      q_W_m2: q,
      h_W_m2K: q / (deltaT_K + model.deltaT_sub_K),
      regime: film ? BoilingCurveRegime.Film : wetted,
    };
  }

  private static anchor(
    model: BoilingCurveModel, deltaT_K: number, q_W_m2: number, method: string, fluxMethod?: string,
  ): BoilingCurveAnchor {
    return {
      T_wall_K: model.T_sat_K + deltaT_K,
      deltaT_K,
      q_W_m2,
      h_W_m2K: q_W_m2 / (deltaT_K + model.deltaT_sub_K),
      method,
      ...(fluxMethod ? { fluxMethod } : {}),
    };
  }
}
