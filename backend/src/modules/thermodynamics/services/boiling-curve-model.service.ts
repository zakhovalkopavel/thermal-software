import { BadRequestException, Injectable } from '@nestjs/common';
import { BOILING_CURVE } from '../constants/boiling-curve.constants';
import { KALININ_PEAK_FLUX } from '../constants/kalinin-peak-flux.constants';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { BoilingCurveInputDto } from '../dto/dimensionless/boiling-curve-input.dto';
import { ChfGeometry } from '../enums/chf-geometry.enum';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { LeidenfrostWallClass } from '../enums/leidenfrost-wall-class.enum';
import { BoilingCurveModel } from '../types/boiling-curve-model.type';
import { LeidenfrostLiquidProps } from '../types/leidenfrost-liquid-props.type';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { BoilingContactAngle } from '../utils/boiling-contact-angle';
import { DhirPurohitFilm } from '../utils/dhir-purohit-film';
import { KalininPeakFlux } from '../utils/kalinin-peak-flux';
import { KalininWallSuperheat } from '../utils/kalinin-wall-superheat';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { LeidenfrostRequestFromInput } from '../utils/leidenfrost-request-from-input';
import { BoilingPropsService } from './boiling-props.service';
import { ChfFilmService } from './chf-film.service';
import { ChfService } from './chf.service';
import { LeidenfrostGateService } from './leidenfrost-gate.service';
import { LeidenfrostImmersionService } from './leidenfrost-immersion.service';
import { LeidenfrostPropsService } from './leidenfrost-props.service';
import { PoolBoilingRangeService } from './pool-boiling-range.service';

/** Forms the peak flux and the film-boiling minimum that carry the boiling curve. */
@Injectable()
export class BoilingCurveModelService {
  constructor(
    private readonly gate: LeidenfrostGateService,
    private readonly immersion: LeidenfrostImmersionService,
    private readonly liquids: LeidenfrostPropsService,
    private readonly boilingProps: BoilingPropsService,
    private readonly chf: ChfService,
    private readonly chfFilm: ChfFilmService,
    private readonly poolRange: PoolBoilingRangeService,
  ) {}

  /** Returns the model, or the reason why it could not be formed. */
  form(dto: BoilingCurveInputDto): BoilingCurveModel | { reason: string; warnings: string[] } {
    const request = this.request(dto);
    const angle = BoilingContactAngle.of(request);
    request.contactAngle_deg = angle.angle_deg;
    const warnings = angle.assumed ? [BOILING_CURVE.assumedAngle as string] : [];
    const minimum = this.gate.evaluate(request);
    warnings.push(...minimum.warnings);
    if (minimum.temperature_K === undefined) {
      return { reason: minimum.reason ?? LEIDENFROST.missingLiquidProps, warnings };
    }
    const liquid = this.liquids.liquid(request);
    if (!liquid?.h_fg_J_kg || !liquid.rho_kg_m3) {
      return { reason: LEIDENFROST.missingLiquidProps, warnings };
    }
    const deltaT_sub_K = Math.max(0, liquid.T_sat_K - request.T_fluid_K);
    const flux = this.peakFlux(dto, request, liquid, deltaT_sub_K, warnings);
    if (typeof flux === 'string') return { reason: flux, warnings };
    const peak = this.peakSuperheat(dto, request, liquid, warnings);
    if (typeof peak === 'string') return { reason: peak, warnings };
    const minimumSuperheat_K = minimum.temperature_K - liquid.T_sat_K;
    if (!(minimumSuperheat_K > peak.superheat_K)) {
      return { reason: BOILING_CURVE.pointsCrossed, warnings };
    }
    const bath = deltaT_sub_K > 0
      ? this.boilingProps.bath(liquid.compoundId, liquid.T_sat_K - deltaT_sub_K / 2, request.P_Pa)
      : undefined;
    if (deltaT_sub_K > 0 && !bath) return { reason: BOILING_CURVE.missingBath, warnings };
    const model: BoilingCurveModel = {
      compoundId: liquid.compoundId,
      P_Pa: request.P_Pa,
      T_sat_K: liquid.T_sat_K,
      deltaT_sub_K,
      peakFlux_W_m2: flux.q_W_m2,
      peakSuperheat_K: peak.superheat_K,
      peakMethod: peak.method,
      peakFluxMethod: flux.method,
      minimumFlux_W_m2: 0,
      minimumSuperheat_K,
      minimumMethod: minimum.model ?? '',
      shape: this.shape(request, deltaT_sub_K, warnings),
      filmLength_m: dto.diameter_m ?? BOILING_CURVE.filmLength_m,
      ...(dto.diameter_m !== undefined ? { diameter_m: dto.diameter_m } : {}),
      h_fg_J_kg: liquid.h_fg_J_kg,
      rho_l_kg_m3: liquid.rho_kg_m3,
      ...(bath ? { bath } : {}),
      warnings: [...new Set(warnings)],
    };
    const minimumFlux = this.filmFlux(model, minimumSuperheat_K);
    if (minimumFlux === undefined) return { reason: BOILING_CURVE.missingVapour, warnings };
    return { ...model, minimumFlux_W_m2: minimumFlux };
  }

  /** Gate request; a given subcooling sets the bath temperature from the solved saturation temperature. */
  private request(dto: BoilingCurveInputDto): LeidenfrostRequest {
    const request = LeidenfrostRequestFromInput.of(dto);
    if (dto.bathSubcooling_K === undefined) return request;
    const T_sat_K = this.liquids.liquid(request)?.T_sat_K;
    return T_sat_K === undefined ? request : { ...request, T_fluid_K: T_sat_K - dto.bathSubcooling_K };
  }

  /** Film-boiling flux at a wall superheat, Dhir & Purohit (35). */
  filmFlux(model: BoilingCurveModel, deltaT_K: number): number | undefined {
    const vapour = this.boilingProps.vapour(model.compoundId, model.T_sat_K + deltaT_K / 2, model.P_Pa);
    if (!vapour) return undefined;
    return DhirPurohitFilm.flux({
      deltaT_K,
      deltaT_sub_K: model.deltaT_sub_K,
      T_sat_K: model.T_sat_K,
      length_m: model.filmLength_m,
      rho_l_kg_m3: model.rho_l_kg_m3,
      h_fg_J_kg: model.h_fg_J_kg,
      vapour,
      ...(model.bath ? { bath: model.bath } : {}),
    });
  }

  private peakFlux(
    dto: BoilingCurveInputDto,
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps,
    deltaT_sub_K: number,
    warnings: string[],
  ): { q_W_m2: number; method: string } | string {
    if (this.usesKalininPeakFlux(dto, request, liquid, deltaT_sub_K)) {
      try {
        const props = this.chfFilm.resolve({
          geometry: ChfGeometry.LargePlate,
          compoundId: liquid.compoundId,
          phase: FluidPhase.Liquid,
          T_sat_K: liquid.T_sat_K,
          P_Pa: request.P_Pa,
        });
        const q_W_m2 = KalininPeakFlux.flux(props, deltaT_sub_K, KALININ_PEAK_FLUX.verticalAngle_deg);
        return q_W_m2 === undefined
          ? LEIDENFROST.missingLiquidProps
          : { q_W_m2, method: BOILING_CURVE.kalininPeakFluxMethod };
      } catch (error) {
        if (error instanceof BadRequestException) return error.message;
        throw error;
      }
    }
    try {
      const result = this.chf.evaluate({
        geometry: dto.diameter_m ? ChfGeometry.HorizontalCylinder : ChfGeometry.LargePlate,
        compoundId: liquid.compoundId,
        phase: FluidPhase.Liquid,
        T_sat_K: liquid.T_sat_K,
        P_Pa: request.P_Pa,
        deltaT_sub_K,
        ...(dto.diameter_m ? { length_m: dto.diameter_m / 2 } : {}),
      });
      if (result.warning) warnings.push(`${result.warning}.`);
      return { q_W_m2: result.q_crit_W_m2, method: BOILING_CURVE.peakFluxMethod };
    } catch (error) {
      if (error instanceof BadRequestException) return error.message;
      throw error;
    }
  }

  /** Vertical copper plate in boiling water. Other walls keep Lienhard–Dhir. */
  private usesKalininPeakFlux(
    dto: BoilingCurveInputDto,
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps,
    deltaT_sub_K: number,
  ): boolean {
    return dto.diameter_m === undefined
      && deltaT_sub_K < BOILING_CURVE.saturatedBelow_K
      && LeidenfrostIdentity.isWater(liquid.compoundId)
      && LeidenfrostIdentity.wallClass(request) === LeidenfrostWallClass.Copper;
  }

  private peakSuperheat(
    dto: BoilingCurveInputDto,
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps,
    warnings: string[],
  ): { superheat_K: number; method: string } | string {
    if (dto.peakSuperheat_K !== undefined) {
      return { superheat_K: dto.peakSuperheat_K, method: BOILING_CURVE.callerMethod };
    }
    if (dto.wallRough) warnings.push(BOILING_CURVE.roughWall);
    const waterOnCopper = LeidenfrostIdentity.isWater(liquid.compoundId)
      && LeidenfrostIdentity.wallClass(request) === LeidenfrostWallClass.Copper;
    if (dto.rohsenowCsf !== undefined || waterOnCopper) {
      const T_wall_K = this.poolRange.criticalSurfaceTemperatureK({
        geometry: FlowGeometry.POOL_BOILING,
        compoundId: liquid.compoundId,
        phase: FluidPhase.Liquid,
        T_fluid_K: liquid.T_sat_K,
        P_Pa: request.P_Pa,
        poolBoiling: {
          T_sat_K: liquid.T_sat_K,
          ...(dto.rohsenowCsf !== undefined ? { Csf: dto.rohsenowCsf } : {}),
        },
      });
      return T_wall_K === undefined
        ? LEIDENFROST.missingLiquidProps
        : { superheat_K: T_wall_K - liquid.T_sat_K, method: BOILING_CURVE.rohsenowMethod };
    }
    const kalinin = this.immersion.kalininWetting(this.peakWetting(dto, request, liquid), warnings);
    if (kalinin.temperature_K === undefined) return kalinin.reason ?? LEIDENFROST.missingLiquidProps;
    return {
      superheat_K: KalininWallSuperheat.peakK(kalinin.temperature_K - liquid.T_sat_K),
      method: BOILING_CURVE.kalininPeakMethod,
    };
  }

  /** Full wetting of clean steel in a cold water bath, unless the caller supplied an angle. */
  private peakWetting(
    dto: BoilingCurveInputDto,
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps,
  ): LeidenfrostRequest {
    const cold = liquid.T_sat_K - request.T_fluid_K >= BOILING_CURVE.saturatedBelow_K;
    if (
      dto.contactAngle_deg !== undefined
      || !cold
      || !LeidenfrostIdentity.isSteel(request)
      || !LeidenfrostIdentity.isWater(liquid.compoundId)
    ) {
      return request;
    }
    return { ...request, contactAngle_deg: BOILING_CURVE.fullWettingAngle_deg };
  }

  private shape(request: LeidenfrostRequest, deltaT_sub_K: number, warnings: string[]) {
    if (LeidenfrostIdentity.isSteel(request)) {
      return deltaT_sub_K >= BOILING_CURVE.saturatedBelow_K
        ? BOILING_CURVE.steelColdShape
        : BOILING_CURVE.steelShape;
    }
    if (LeidenfrostIdentity.wallClass(request) !== LeidenfrostWallClass.Copper) {
      warnings.push(BOILING_CURVE.otherWallShape);
    }
    return BOILING_CURVE.copperShape;
  }
}
