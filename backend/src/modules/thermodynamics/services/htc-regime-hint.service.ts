import { Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { HTC_HINT } from '../constants/htc-hint.constants';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { POOL_BOILING_RANGE } from '../constants/pool-boiling-range.constants';
import { ChfInputDto } from '../dto/dimensionless/chf-input.dto';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { ChfGeometry } from '../enums/chf-geometry.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { HtcHintRegime } from '../enums/htc-hint-regime.enum';
import { RegimeHint } from '../types/regime-hint.type';
import { HtcBoilingTemperature } from '../utils/htc-boiling-temperature';
import { LeidenfrostRequestFromDto } from '../utils/leidenfrost-request-from-dto';
import { ChfService } from './chf.service';
import { KobaskoNucleateWindowService } from './kobasko-nucleate-window.service';
import { LeidenfrostGateService } from './leidenfrost-gate.service';
import { PoolBoilingRangeService } from './pool-boiling-range.service';

/** Advisory condensation / convection / nucleate / film hint. Does not change geometry. */
@Injectable()
export class HtcRegimeHintService {
  constructor(
    private readonly chf: ChfService,
    private readonly poolRange: PoolBoilingRangeService,
    private readonly leidenfrost: LeidenfrostGateService,
    private readonly kobasko: KobaskoNucleateWindowService,
  ) {}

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
    if (chf.warning && Tsat !== undefined && Ts > Tsat) notes.push(`${chf.warning}.`);
    const gate = dto.phase === FluidPhase.Liquid
      ? this.leidenfrost.evaluate(LeidenfrostRequestFromDto.of(dto))
      : undefined;
    const leidenfrost = gate?.temperature_K;
    if (gate?.warnings.length) notes.push(...gate.warnings);
    if (gate?.reason) notes.push(gate.reason);
    const criticalTemperature_K = dto.phase === FluidPhase.Liquid
      ? this.poolRange.criticalSurfaceTemperatureK(dto)
      : undefined;
    const window = dto.phase === FluidPhase.Liquid && Tsat !== undefined
      ? this.kobasko.forFluid(dto, Tsat)
      : undefined;
    if (window?.missing.length) missing.push(...window.missing);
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
      ...(criticalTemperature_K !== undefined ? { criticalTemperature_K } : {}),
      ...(window?.minimumTemperature_K !== undefined
        ? { nucleateMinimumTemperature_K: window.minimumTemperature_K } : {}),
      ...(window?.maximumTemperature_K !== undefined
        ? { nucleateMaximumTemperature_K: window.maximumTemperature_K } : {}),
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
    const water = HtcBoilingTemperature.isWater(dto);
    const floor_K = window?.minimumTemperature_K ?? (water ? undefined : Tsat);
    if (floor_K === undefined) {
      hint.regime = null;
      return hint;
    }
    if (Ts <= floor_K) {
      hint.regime = HtcHintRegime.Convection;
      return hint;
    }
    if (leidenfrost === undefined) {
      hint.regime = null;
      return hint;
    }
    if (Ts > leidenfrost) {
      hint.regime = HtcHintRegime.Film;
      return hint;
    }
    if (
      window?.maximumTemperature_K !== undefined
      && Ts > window.maximumTemperature_K
    ) {
      hint.regime = null;
      return hint;
    }
    if (this.poolRange.exceedsCritical(dto)) {
      hint.notes = [...notes, POOL_BOILING_RANGE.pastCriticalFlux];
      return hint;
    }
    hint.regime = HtcHintRegime.Nucleate;
    return hint;
  }

  forSolution(input: {
    temperatureK: number;
    T_surface_K: number;
    boilingTemperature_K?: number;
    nucleateMinimumTemperature_K?: number;
    nucleateMaximumTemperature_K?: number;
    criticalTemperature_K?: number;
    q_crit_W_m2?: number;
    q_min_W_m2?: number;
    chfWarning?: string;
  }): RegimeHint {
    const missing: string[] = [HTC_HINT.saltThresholdUnknown];
    const notes: string[] = [HTC_HINT.solutionFilmRefused, LEIDENFROST.saltNoModel];
    if (input.boilingTemperature_K === undefined) {
      missing.push(HTC_HINT.missingBoilingPoint);
      return { regime: null, missingBoundaries: missing, notes };
    }
    if (input.q_crit_W_m2 === undefined) missing.push(HTC_HINT.missingChf);
    const boiling = input.boilingTemperature_K;
    if (input.chfWarning && input.T_surface_K > boiling) notes.push(`${input.chfWarning}.`);
    const floor = input.nucleateMinimumTemperature_K ?? boiling;
    const ceiling = input.nucleateMaximumTemperature_K ?? input.criticalTemperature_K;
    let regime: HtcHintRegime | null = input.T_surface_K <= floor
      ? HtcHintRegime.Convection
      : HtcHintRegime.Nucleate;
    if (ceiling !== undefined && input.T_surface_K > ceiling) {
      regime = null;
    }
    return {
      regime,
      boilingTemperature_K: boiling,
      ...(input.nucleateMinimumTemperature_K !== undefined
        ? { nucleateMinimumTemperature_K: input.nucleateMinimumTemperature_K } : {}),
      ...(input.nucleateMaximumTemperature_K !== undefined
        ? { nucleateMaximumTemperature_K: input.nucleateMaximumTemperature_K } : {}),
      ...(input.criticalTemperature_K !== undefined
        ? { criticalTemperature_K: input.criticalTemperature_K } : {}),
      ...(input.q_crit_W_m2 !== undefined ? { q_crit_W_m2: input.q_crit_W_m2 } : {}),
      ...(input.q_min_W_m2 !== undefined ? { q_min_W_m2: input.q_min_W_m2 } : {}),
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

  private tryChf(
    dto: DimensionlessInputDto,
    Tsat: number | undefined,
    T: number,
    P: number,
  ): { q_crit_W_m2?: number; q_min_W_m2?: number; warning?: string; missing: boolean } {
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
      return {
        q_crit_W_m2: result.q_crit_W_m2,
        q_min_W_m2: result.q_min_W_m2,
        warning: result.warning,
        missing: false,
      };
    } catch {
      return { missing: true };
    }
  }
}
