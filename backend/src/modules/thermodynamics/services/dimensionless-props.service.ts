import { BadRequestException, Injectable } from '@nestjs/common';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { FlowRegime } from '../types/flow-regime.type';
import { CorrelationValidity } from '../utils/correlation-validity';
import { LIQUID_EXPANSION } from '../constants/liquid-expansion.constants';
import { densityExpansion } from '../../solutions/utils/density-expansion.util';
import { DimensionlessNumbersService } from './dimensionless-numbers.service';
import { CondensationFilmService } from './condensation-film.service';
import { PoolBoilingFilmService } from './pool-boiling-film.service';
import { FilmBoilingFilmService } from './film-boiling-film.service';
import { FlowBoilingFilmService } from './flow-boiling-film.service';
import { FluidizedBedFilmService } from './fluidized-bed-film.service';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { ResolvedDimensionlessPropsDto } from '../dto/dimensionless/resolved-dimensionless-props.dto';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CondensationGeometry } from '../utils/condensation-geometry';
import { BoilingGeometry } from '../utils/boiling-geometry';
import { LiquidFluidResolve } from '../utils/liquid-fluid-resolve';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FlatFluidInput } from '../types/flat-fluid-input.type';
import { FluidTransportScalars } from '../types/fluid-transport-scalars.type';
import { TubeBankFlow } from '../utils/tube-bank-flow';
import { TransferSideGeometry } from '../utils/transfer-side-geometry';

/**
 * Resolves Re, Pr, Gr, Ra and phase-change film props for Nusselt / HTC.
 */
@Injectable()
export class DimensionlessPropsService {
  constructor(
    private readonly numbers: DimensionlessNumbersService,
    private readonly condensationFilm: CondensationFilmService,
    private readonly poolBoilingFilm: PoolBoilingFilmService,
    private readonly filmBoilingFilm: FilmBoilingFilmService,
    private readonly flowBoilingFilm: FlowBoilingFilmService,
    private readonly fluidizedBedFilm: FluidizedBedFilmService,
  ) {}

  resolve(
    dto: DimensionlessInputDto,
    resolveFluid: (input: FlatFluidInput) => FluidTransportScalars | null,
  ): ResolvedDimensionlessPropsDto {
    TransferSideGeometry.assertMatch(dto.geometry, dto.transferSide);
    const T  = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const Ts = dto.T_surface_K;
    const w  = dto.w_m_s ?? 0;
    const isCondensation = CondensationGeometry.isCondensation(dto.geometry);
    if (dto.phase === FluidPhase.Liquid && !isCondensation) {
      LiquidFluidResolve.assertState(
        dto.fluid,
        dto.compoundId,
        T,
        dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
      );
    }
    const isPool = BoilingGeometry.isPoolBoiling(dto.geometry);
    const isFilmBoil = BoilingGeometry.isFilmBoiling(dto.geometry);
    const isFlowBoil = dto.geometry === FlowGeometry.FLOW_BOILING_IN_TUBE;
    const isFluidized = dto.geometry === FlowGeometry.FLUIDIZED_BED;
    const film = isCondensation ? this.condensationFilm.resolve(dto) : undefined;
    const poolBoiling = isPool ? this.poolBoilingFilm.resolve(dto) : undefined;
    const filmBoiling = isFilmBoil ? this.filmBoilingFilm.resolve(dto) : undefined;
    const flowBoiling = isFlowBoil ? this.flowBoilingFilm.resolve(dto) : undefined;
    const fluidizedBed = isFluidized ? this.fluidizedBedFilm.resolve(dto) : undefined;
    const resolveAvailable = (input: FlatFluidInput): FluidTransportScalars | null =>
      this.resolveAvailable(resolveFluid, input);
    const fluid = (film || poolBoiling || filmBoiling || flowBoiling) ? null : resolveAvailable({
      fluid: dto.fluid,
      compoundId: dto.compoundId,
      composition: dto.composition,
      T_fluid_K: T,
      P_Pa: dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
      phase: dto.phase,
    });

    if (!fluid && !film && !poolBoiling && !filmBoiling && !flowBoiling && !fluidizedBed) {
      throw new Error(
        'Cannot resolve fluid properties: supply compoundId, a known fluid name, or a composition map.',
      );
    }

    const fromPhase = film ? CondensationGeometry.transportFromFilm(film)
      : poolBoiling ? BoilingGeometry.transportFromPool(poolBoiling)
        : filmBoiling ? BoilingGeometry.transportFromFilm(filmBoiling)
          : flowBoiling ? {
            mu: flowBoiling.mu_l, Cp: flowBoiling.Cp_l, lambda: flowBoiling.lambda_l,
            rho: flowBoiling.rho_l, nu: flowBoiling.mu_l / flowBoiling.rho_l,
          }
          : fluidizedBed ? {
            mu: fluidizedBed.mu_g, Cp: fluidizedBed.Cp_g, lambda: fluidizedBed.lambda_g,
            rho: fluidizedBed.rho_g, nu: fluidizedBed.mu_g / fluidizedBed.rho_g,
          }
          : null;
    const mu = fromPhase?.mu ?? fluid?.mu_Pa_s;
    const Cp = fromPhase?.Cp ?? fluid?.Cp_J_kgK;
    const lambda = fromPhase?.lambda ?? fluid?.lambda;
    const rho = fromPhase?.rho ?? fluid?.rho_kg_m3;
    const nu_f = fromPhase?.nu ?? fluid?.nu_m2s;
    if (!mu || !Cp || !lambda || !rho || !nu_f) {
      throw new Error('Fluid property resolution returned zero/null values — check species data.');
    }

    const Pr = this.numbers.prandtl(mu, Cp, lambda);
    let Re = 0;
    if (w > 0 && dto.dimensions) {
      const dims = dto.dimensions as GeometryDimsDto;
      const L = this.numbers.characteristicLength(dto.geometry, dims);
      Re = this.numbers.reynolds(rho, w, L, mu);
      if (TubeBankFlow.isTubeBank(dto.geometry)) {
        Re *= TubeBankFlow.maxVelocityFactor(dto.geometry, dims);
      }
    }

    let Gr = 0;
    let Ra = 0;
    if (Ts !== undefined && dto.dimensions && !isCondensation && !isPool && !isFilmBoil
      && !isFlowBoil && !isFluidized) {
      const L = this.numbers.characteristicLength(dto.geometry, dto.dimensions as GeometryDimsDto);
      const regime = CorrelationValidity.resolveRegime(dto.geometry, Re, 0);
      const buoyancyDriven = regime === FlowRegime.NATURAL || regime === FlowRegime.MIXED;
      Gr = this.grashof(
        { ...dto, T_fluid_K: T, P_Pa: dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA },
        Ts, T, L, nu_f, dto.g_m_s2, buoyancyDriven, resolveAvailable,
      );
      Ra = Gr * Pr;
    }

    const wall = Ts !== undefined && fluid && !isCondensation && !isPool && !isFilmBoil
      && !isFlowBoil && !isFluidized
      ? resolveAvailable({
        fluid: dto.fluid,
        compoundId: dto.compoundId,
        composition: dto.composition,
        T_fluid_K: Ts,
        P_Pa: dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
        phase: dto.phase,
      })
      : null;
    const Pr_s = wall
      ? this.numbers.prandtl(wall.mu_Pa_s, wall.Cp_J_kgK, wall.lambda)
      : undefined;
    const mu_s = wall?.mu_Pa_s;

    return {
      Re, Pr, Gr, Ra, lambda, mu_f: mu, nu_f,
      ...(Pr_s !== undefined && Number.isFinite(Pr_s) ? { Pr_s } : {}),
      ...(mu_s !== undefined && Number.isFinite(mu_s) ? { mu_s } : {}),
      ...(film ? { condensationFilm: film } : {}),
      ...(poolBoiling ? { poolBoiling } : {}),
      ...(filmBoiling ? { filmBoiling } : {}),
      ...(flowBoiling ? { flowBoiling } : {}),
      ...(fluidizedBed ? { fluidizedBed } : {}),
    };
  }

  /**
   * Gr for a single-phase fluid. Gas: ideal-gas β = 2/(T_hot + T_cold).
   * Liquid: β from the density model at the film temperature.
   * A liquid without a usable β is rejected when buoyancy drives the flow, otherwise Gr = 0.
   */
  grashof(
    input: FlatFluidInput,
    T_hot_K: number,
    T_cold_K: number,
    L: number,
    nu: number,
    g = PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
    buoyancyDriven: boolean,
    resolveFluid: (input: FlatFluidInput) => FluidTransportScalars | null,
  ): number {
    if (input.phase !== FluidPhase.Liquid) {
      return this.numbers.grashof(T_hot_K, T_cold_K, L, nu, g);
    }
    const beta = this.liquidBeta(input, (T_hot_K + T_cold_K) / 2, resolveFluid);
    if (beta !== undefined) {
      return this.numbers.grashofFromBeta(T_hot_K, T_cold_K, L, nu, beta, g);
    }
    return 0;
  }

  /**
   * Wall and film-temperature property calls may sit outside the liquid window.
   * The bath check already refused a liquid `(T_fluid, P)` outside that window.
   */
  private resolveAvailable(
    resolveFluid: (input: FlatFluidInput) => FluidTransportScalars | null,
    input: FlatFluidInput,
  ): FluidTransportScalars | null {
    try {
      return resolveFluid(input);
    } catch (error) {
      if (error instanceof BadRequestException) return null;
      throw error;
    }
  }

  private liquidBeta(
    input: FlatFluidInput,
    T_film_K: number,
    resolveFluid: (input: FlatFluidInput) => FluidTransportScalars | null,
  ): number | undefined {
    const rhoAt = (T_K: number) => resolveFluid({ ...input, T_fluid_K: T_K })?.rho_kg_m3;
    const step = LIQUID_EXPANSION.DELTA_T_K;
    const rho = rhoAt(T_film_K);
    const plus = rhoAt(T_film_K + step);
    const minus = rhoAt(T_film_K - step);
    if (rho === undefined || plus === undefined || minus === undefined) return undefined;
    const beta = densityExpansion(rho, plus, minus, step);
    // Water below 4 °C has β < 0; buoyancy strength is |β|.
    return beta ? Math.abs(beta) : undefined;
  }
}
