import { Injectable } from '@nestjs/common';
import { POOL_BOILING_RANGE } from '../../thermodynamics/constants/pool-boiling-range.constants';
import { DimensionlessInputDto } from '../../thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { FlowGeometry } from '../../thermodynamics/enums/flow-geometry.enum';
import { ChfService } from '../../thermodynamics/services/chf.service';
import { PoolBoilingFilmService } from '../../thermodynamics/services/pool-boiling-film.service';
import { PoolBoilingCorrelations } from '../../thermodynamics/utils/pool-boiling-correlations';
import { rohsenowChfSuperheat } from '../../thermodynamics/utils/rohsenow-chf-superheat.util';
import { SolutionNucleateWindow } from '../types/solution-nucleate-window.type';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';
import { SolutionPoolBoilingPropsService } from './solution-pool-boiling-props.service';

/**
 * Solution nucleate ceiling: the wall where Auto Rohsenow flux equals CHF
 * from solution saturation properties.
 */
@Injectable()
export class SolutionNucleateWindowService {
  constructor(
    private readonly sle: SolutionBoilingSleService,
    private readonly props: SolutionPoolBoilingPropsService,
    private readonly poolFilm: PoolBoilingFilmService,
    private readonly chf: ChfService,
  ) {}

  evaluate(
    solute: string,
    massFraction: number,
    bathK: number,
    pressurePa: number,
    surfaceK: number,
    geometry: FlowGeometry,
    cylinderRadiusM: number | undefined,
    g_m_s2?: number,
  ): SolutionNucleateWindow {
    const boilingK = this.sle.boilingTemperature(solute, massFraction, pressurePa);
    if (boilingK === undefined) return {};
    const probeK = surfaceK > boilingK
      ? surfaceK
      : boilingK + POOL_BOILING_RANGE.chfProbeSuperheat_K;
    const pack = this.props.resolve(
      solute, massFraction, bathK, pressurePa, probeK, geometry, cylinderRadiusM, g_m_s2,
    );
    if (!pack) return {};
    let qCrit: number | undefined;
    let qMin: number | undefined;
    let chfWarning: string | undefined;
    try {
      const flux = this.chf.evaluate(pack.chf);
      qCrit = flux.q_crit_W_m2;
      qMin = flux.q_min_W_m2;
      chfWarning = flux.warning;
    } catch {
      return {};
    }
    const ceiling = this.ceilingK(pack.film, pack.boilingK, qCrit);
    return {
      ...(ceiling !== undefined
        ? { nucleateMaximumTemperature_K: ceiling, criticalTemperature_K: ceiling }
        : {}),
      ...(qCrit !== undefined ? { q_crit_W_m2: qCrit } : {}),
      ...(qMin !== undefined ? { q_min_W_m2: qMin } : {}),
      ...(chfWarning ? { chfWarning } : {}),
    };
  }

  private ceilingK(
    film: DimensionlessInputDto,
    boilingK: number,
    qCrit: number | undefined,
  ): number | undefined {
    if (qCrit === undefined) return undefined;
    try {
      const props = this.poolFilm.resolve(film);
      const alpha = PoolBoilingCorrelations.rohsenow(props);
      if (alpha === undefined) return undefined;
      const deltaTcrit = rohsenowChfSuperheat(props.deltaT_K, alpha * props.deltaT_K, qCrit);
      return deltaTcrit === undefined ? undefined : boilingK + deltaTcrit;
    } catch {
      return undefined;
    }
  }
}
