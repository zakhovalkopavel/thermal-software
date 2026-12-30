import { Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { KOBASKO_SRTP } from '../../thermodynamics/constants/kobasko-srtp.constants';
import { POOL_BOILING } from '../../thermodynamics/constants/pool-boiling.constants';
import { POOL_BOILING_RANGE } from '../../thermodynamics/constants/pool-boiling-range.constants';
import { DimensionlessInputDto } from '../../thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { ChfService } from '../../thermodynamics/services/chf.service';
import { KobaskoNucleateWindowService } from '../../thermodynamics/services/kobasko-nucleate-window.service';
import { LeidenfrostPropsService } from '../../thermodynamics/services/leidenfrost-props.service';
import { PoolBoilingFilmService } from '../../thermodynamics/services/pool-boiling-film.service';
import { KobaskoPartRadius } from '../../thermodynamics/utils/kobasko-part-radius';
import { KobaskoSelfRegulated } from '../../thermodynamics/utils/kobasko-self-regulated';
import { PoolBoilingCorrelations } from '../../thermodynamics/utils/pool-boiling-correlations';
import { rohsenowChfSuperheat } from '../../thermodynamics/utils/rohsenow-chf-superheat.util';
import { SolutionHtcQueryDto } from '../dto/solution-htc-query.dto';
import { SolutionNucleateWindow } from '../types/solution-nucleate-window.type';
import { TolubinskyKobasko } from '../utils/tolubinsky-kobasko';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';
import { SolutionPoolBoilingPropsService } from './solution-pool-boiling-props.service';

/**
 * Solution nucleate window: Kobasko \(T_\mathrm{I}\) and the wall where Auto
 * Rohsenow flux equals CHF from solution saturation properties.
 */
@Injectable()
export class SolutionNucleateWindowService {
  constructor(
    private readonly sle: SolutionBoilingSleService,
    private readonly props: SolutionPoolBoilingPropsService,
    private readonly poolFilm: PoolBoilingFilmService,
    private readonly chf: ChfService,
    private readonly kobasko: KobaskoNucleateWindowService,
    private readonly wallProps: LeidenfrostPropsService,
  ) {}

  evaluate(query: SolutionHtcQueryDto): SolutionNucleateWindow {
    const boilingK = this.sle.boilingTemperature(query.solute, query.massFraction, query.pressurePa);
    if (boilingK === undefined) return {};
    const probeK = query.T_surface_K > boilingK
      ? query.T_surface_K
      : boilingK + POOL_BOILING_RANGE.chfProbeSuperheat_K;
    const pack = this.props.resolve(
      query.solute,
      query.massFraction,
      query.temperatureK,
      query.pressurePa,
      probeK,
      query.geometry,
      query.dimensions.a,
      query.g_m_s2,
    );
    const start = this.startK(query, boilingK, pack?.film);
    if (!pack) {
      return start !== undefined ? { nucleateMaximumTemperature_K: start } : {};
    }
    let qCrit: number | undefined;
    let qMin: number | undefined;
    let chfWarning: string | undefined;
    try {
      const flux = this.chf.evaluate(pack.chf);
      qCrit = flux.q_crit_W_m2;
      qMin = flux.q_min_W_m2;
      chfWarning = flux.warning;
    } catch {
      return start !== undefined ? { nucleateMaximumTemperature_K: start } : {};
    }
    const ceiling = this.ceilingK(pack.film, pack.boilingK, qCrit);
    return {
      ...(start !== undefined ? { nucleateMaximumTemperature_K: start } : {}),
      ...(ceiling !== undefined ? { criticalTemperature_K: ceiling } : {}),
      ...(qCrit !== undefined ? { q_crit_W_m2: qCrit } : {}),
      ...(qMin !== undefined ? { q_min_W_m2: qMin } : {}),
      ...(chfWarning ? { chfWarning } : {}),
    };
  }

  private startK(
    query: SolutionHtcQueryDto,
    boilingK: number,
    film: DimensionlessInputDto | undefined,
  ): number | undefined {
    const prefactor = this.prefactor(query, film);
    const lambda = this.wallLambda(query);
    const radius = KobaskoPartRadius.of(query.geometry, query.dimensions, query.partRadius_m)
      ?? KOBASKO_SRTP.defaultPartRadius_m;
    const T_initial_K = query.T_initial_K
      ?? (KOBASKO_SRTP.defaultInitialTemperature_C + STANDARD_CONDITIONS.ZERO_CELSIUS_K);
    if (prefactor === undefined || lambda === undefined) return undefined;
    return this.kobasko.startTemperatureK(boilingK, prefactor, T_initial_K, lambda, radius);
  }

  private prefactor(
    query: SolutionHtcQueryDto,
    film: DimensionlessInputDto | undefined,
  ): number | undefined {
    const pool = film?.poolBoiling;
    if (
      pool?.lambda_l === undefined || pool.rho_l === undefined || pool.rho_v === undefined
      || pool.sigma === undefined || pool.h_fg === undefined || pool.mu_l === undefined
      || pool.Cp_l === undefined
    ) {
      return KOBASKO_SRTP.waterPrefactor;
    }
    const growth = TolubinskyKobasko.bubbleGrowthRate(query.solute, query.massFraction)
      ?? POOL_BOILING.tolubinskyWaterGrowth_m_s;
    const prandtl = (pool.mu_l * pool.Cp_l) / pool.lambda_l;
    const beta = KobaskoSelfRegulated.beta(
      pool.lambda_l,
      pool.rho_l,
      pool.rho_v,
      pool.sigma,
      pool.h_fg,
      growth,
      prandtl,
      query.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
    );
    return beta === undefined ? KOBASKO_SRTP.waterPrefactor : KobaskoSelfRegulated.prefactor(beta);
  }

  private wallLambda(query: SolutionHtcQueryDto): number | undefined {
    const wallCompoundId = query.surface?.wallCompoundId
      ?? query.surface?.surfaceMaterial
      ?? KOBASKO_SRTP.defaultSurfaceMaterial;
    return this.wallProps.wall({
      T_fluid_K: query.temperatureK,
      P_Pa: query.pressurePa,
      T_surface_K: query.T_surface_K,
      wallCompoundId,
    })?.lambda_W_mK;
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
