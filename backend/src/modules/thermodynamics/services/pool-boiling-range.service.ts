import { Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { POOL_BOILING_RANGE } from '../constants/pool-boiling-range.constants';
import { ChfInputDto } from '../dto/dimensionless/chf-input.dto';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { DimensionlessResultDto } from '../dto/dimensionless/dimensionless-result.dto';
import { ChfGeometry } from '../enums/chf-geometry.enum';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';
import { RankedCorrelation } from '../types/ranked-correlation.type';
import { HtcBoilingTemperature } from '../utils/htc-boiling-temperature';
import { PoolBoilingCorrelations } from '../utils/pool-boiling-correlations';
import { rohsenowChfSuperheat } from '../utils/rohsenow-chf-superheat.util';
import { ChfService } from './chf.service';
import { PoolBoilingFilmService } from './pool-boiling-film.service';

/**
 * Marks nucleate pool boiling out of range when the wall flux exceeds CHF.
 * Auto Rohsenow supplies the hint flux; each compared key uses its own α.
 */
@Injectable()
export class PoolBoilingRangeService {
  constructor(
    private readonly chf: ChfService,
    private readonly poolFilm: PoolBoilingFilmService,
  ) {}

  criticalFlux(dto: DimensionlessInputDto): number | undefined {
    const Tsat = HtcBoilingTemperature.of(dto) ?? dto.poolBoiling?.T_sat_K;
    if (Tsat === undefined) return undefined;
    const T = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const P = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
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
      return this.chf.evaluate(chfDto).q_crit_W_m2;
    } catch {
      return undefined;
    }
  }

  nucleateFlux(dto: DimensionlessInputDto): number | undefined {
    try {
      const props = this.poolFilm.resolve(dto);
      const alpha = PoolBoilingCorrelations.rohsenow(props);
      if (alpha === undefined) return undefined;
      return alpha * props.deltaT_K;
    } catch {
      return undefined;
    }
  }

  exceedsCritical(dto: DimensionlessInputDto): boolean {
    const q = this.nucleateFlux(dto);
    const qCrit = this.criticalFlux(dto);
    return q !== undefined && qCrit !== undefined && q > qCrit;
  }

  /**
   * Surface temperature at which Auto Rohsenow flux equals CHF.
   * Developed nucleate boiling occupies \(T_\mathrm{sat}\) to this wall temperature.
   */
  criticalSurfaceTemperatureK(dto: DimensionlessInputDto): number | undefined {
    const Tsat = HtcBoilingTemperature.of(dto) ?? dto.poolBoiling?.T_sat_K;
    const qCrit = this.criticalFlux(dto);
    if (Tsat === undefined || qCrit === undefined) return undefined;
    const probe: DimensionlessInputDto = {
      ...dto,
      T_surface_K: dto.T_surface_K !== undefined && dto.T_surface_K > Tsat
        ? dto.T_surface_K
        : Tsat + POOL_BOILING_RANGE.chfProbeSuperheat_K,
    };
    try {
      const props = this.poolFilm.resolve(probe);
      const alpha = PoolBoilingCorrelations.rohsenow(props);
      if (alpha === undefined) return undefined;
      const deltaTcrit = rohsenowChfSuperheat(props.deltaT_K, alpha * props.deltaT_K, qCrit);
      return deltaTcrit === undefined ? undefined : Tsat + deltaTcrit;
    } catch {
      return undefined;
    }
  }

  apply(dto: DimensionlessInputDto, pack: DimensionlessResultDto): DimensionlessResultDto {
    if (dto.geometry !== FlowGeometry.POOL_BOILING) return pack;
    const qCrit = this.criticalFlux(dto);
    if (qCrit === undefined) return pack;
    let props;
    try {
      props = this.poolFilm.resolve(dto);
    } catch {
      return pack;
    }
    const next: DimensionlessResultDto = { ...pack };
    if (pack.allCorrelations) {
      next.allCorrelations = { ...pack.allCorrelations };
      for (const [name, row] of Object.entries(pack.allCorrelations)) {
        if (this.correlationPastCritical(name, props, qCrit)) {
          next.allCorrelations[name] = {
            ...row,
            rangeValid: false,
            warning: this.joinWarning(row.warning),
          };
        }
      }
    }
    if (pack.h_W_m2K !== undefined && pack.h_W_m2K * props.deltaT_K > qCrit) {
      next.rangeValid = false;
      next.warning = this.joinWarning(pack.warning);
    }
    return next;
  }

  markRanked(
    dto: DimensionlessInputDto,
    ranked: RankedCorrelation[],
  ): RankedCorrelation[] {
    if (dto.geometry !== FlowGeometry.POOL_BOILING) return ranked;
    const qCrit = this.criticalFlux(dto);
    if (qCrit === undefined) return ranked;
    let props;
    try {
      props = this.poolFilm.resolve(dto);
    } catch {
      return ranked;
    }
    return ranked.map((row) => (
      this.correlationPastCritical(row.name, props, qCrit)
        ? { ...row, rangeValid: false }
        : row
    ));
  }

  private correlationPastCritical(
    name: string,
    props: PoolBoilingProps,
    qCrit: number,
  ): boolean {
    const alpha = PoolBoilingCorrelations.alpha(name as CorrelationName, props);
    return alpha !== undefined && alpha * props.deltaT_K > qCrit;
  }

  private joinWarning(existing: string | undefined): string {
    return [existing, POOL_BOILING_RANGE.pastCriticalFlux].filter(Boolean).join('; ');
  }
}
