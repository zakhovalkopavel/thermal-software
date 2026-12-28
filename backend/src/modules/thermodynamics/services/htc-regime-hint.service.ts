import { Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { FILM_BOILING } from '../constants/film-boiling.constants';
import { HTC_HINT } from '../constants/htc-hint.constants';
import { ChfInputDto } from '../dto/dimensionless/chf-input.dto';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { ChfGeometry } from '../enums/chf-geometry.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { HtcHintRegime } from '../enums/htc-hint-regime.enum';
import { RegimeHint } from '../types/regime-hint.type';
import { HtcBoilingTemperature } from '../utils/htc-boiling-temperature';
import { ChfService } from './chf.service';

/** Advisory condensation / convection / nucleate / film hint. Does not change geometry. */
@Injectable()
export class HtcRegimeHintService {
  constructor(private readonly chf: ChfService) {}

  forFluid(dto: DimensionlessInputDto): RegimeHint {
    const missing: string[] = [];
    const notes: string[] = [];
    const Ts = dto.T_surface_K;
    const T = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const P = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    if (Ts === undefined) {
      return { regime: null, missingBoundaries: [HTC_HINT.missingSurfaceTemperature], notes };
    }
    const Tsat = HtcBoilingTemperature.of(dto);
    if (Tsat === undefined) missing.push(HTC_HINT.missingBoilingPoint);
    const chf = this.tryChf(dto, Tsat, T, P);
    if (chf.missing) missing.push(HTC_HINT.missingChf);
    const leidenfrost = this.leidenfrostK(dto, Tsat, P);
    if (
      dto.phase === FluidPhase.Liquid
      && leidenfrost === undefined
      && Tsat !== undefined
      && Ts > Tsat
    ) {
      missing.push(HTC_HINT.missingLeidenfrost);
    }
    const hint: RegimeHint = {
      regime: null,
      ...(Tsat !== undefined ? { boilingTemperature_K: Tsat } : {}),
      ...(leidenfrost !== undefined ? { leidenfrostTemperature_K: leidenfrost } : {}),
      ...(chf.q_crit_W_m2 !== undefined ? { q_crit_W_m2: chf.q_crit_W_m2 } : {}),
      ...(chf.q_min_W_m2 !== undefined ? { q_min_W_m2: chf.q_min_W_m2 } : {}),
      missingBoundaries: missing,
      notes,
    };
    if (this.condensationPossible(dto, Ts, T, Tsat)) {
      hint.regime = HtcHintRegime.Condensation;
      return hint;
    }
    if (dto.phase !== FluidPhase.Liquid) {
      hint.regime = HtcHintRegime.Convection;
      return hint;
    }
    if (Tsat === undefined) {
      hint.regime = null;
      return hint;
    }
    if (Ts <= Tsat) {
      hint.regime = HtcHintRegime.Convection;
      return hint;
    }
    if (leidenfrost === undefined) {
      hint.regime = null;
      return hint;
    }
    hint.regime = Ts > leidenfrost ? HtcHintRegime.Film : HtcHintRegime.Nucleate;
    return hint;
  }

  forSolution(input: {
    temperatureK: number;
    T_surface_K: number;
    boilingTemperature_K?: number;
  }): RegimeHint {
    const missing: string[] = [HTC_HINT.saltThresholdUnknown];
    const notes: string[] = [HTC_HINT.solutionFilmRefused];
    if (input.boilingTemperature_K === undefined) {
      missing.push(HTC_HINT.missingBoilingPoint);
      return { regime: null, missingBoundaries: missing, notes };
    }
    const boiling = input.boilingTemperature_K;
    const regime = input.T_surface_K <= boiling ? HtcHintRegime.Convection : HtcHintRegime.Nucleate;
    return {
      regime,
      boilingTemperature_K: boiling,
      missingBoundaries: missing,
      notes,
    };
  }

  private condensationPossible(
    dto: DimensionlessInputDto,
    Ts: number,
    T: number,
    Tsat: number | undefined,
  ): boolean {
    if (dto.phase === FluidPhase.Liquid) return false;
    if (Tsat === undefined) return false;
    return Ts < T && Ts < Tsat;
  }

  private leidenfrostK(
    dto: DimensionlessInputDto,
    Tsat: number | undefined,
    P_Pa: number,
  ): number | undefined {
    if (Tsat === undefined || !HtcBoilingTemperature.isWater(dto)) return undefined;
    if (Math.abs(P_Pa - HTC_HINT.waterLeidenfrostPressure_Pa) > HTC_HINT.waterLeidenfrostPressureAbsTol_Pa) {
      return undefined;
    }
    return Tsat + FILM_BOILING.waterLeidenfrostExcess_K;
  }

  private tryChf(
    dto: DimensionlessInputDto,
    Tsat: number | undefined,
    T: number,
    P: number,
  ): { q_crit_W_m2?: number; q_min_W_m2?: number; missing: boolean } {
    if (Tsat === undefined) return { missing: true };
    if (dto.phase !== FluidPhase.Liquid) {
      return { missing: false };
    }
    const cylinder = dto.geometry === FlowGeometry.HORIZONTAL_CYLINDER
      || dto.geometry === FlowGeometry.CYLINDER_CROSSFLOW
      || dto.geometry === FlowGeometry.FILM_BOILING_HORIZONTAL_CYLINDER;
    const chfDto: ChfInputDto = {
      geometry: cylinder ? ChfGeometry.HorizontalCylinder : ChfGeometry.LargePlate,
      compoundId: dto.compoundId,
      fluid: dto.fluid,
      phase: dto.phase ?? FluidPhase.Liquid,
      T_sat_K: Tsat,
      P_Pa: P,
      deltaT_sub_K: Math.max(0, Tsat - T),
      ...(cylinder && dto.dimensions?.a ? { length_m: dto.dimensions.a } : {}),
    };
    try {
      const result = this.chf.evaluate(chfDto);
      return { q_crit_W_m2: result.q_crit_W_m2, q_min_W_m2: result.q_min_W_m2, missing: false };
    } catch {
      return { missing: true };
    }
  }
}
