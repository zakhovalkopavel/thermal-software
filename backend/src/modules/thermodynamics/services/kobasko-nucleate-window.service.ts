import { Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { KOBASKO_SRTP } from '../constants/kobasko-srtp.constants';
import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { KobaskoNucleateWindow } from '../types/kobasko-nucleate-window.type';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';
import { HtcBoilingTemperature } from '../utils/htc-boiling-temperature';
import { KobaskoPartRadius } from '../utils/kobasko-part-radius';
import { KobaskoSelfRegulated } from '../utils/kobasko-self-regulated';
import { LeidenfrostRequestFromDto } from '../utils/leidenfrost-request-from-dto';
import { DimensionlessCalculationService } from './dimensionless-calculation.service';
import { LeidenfrostPropsService } from './leidenfrost-props.service';
import { PoolBoilingFilmService } from './pool-boiling-film.service';

/**
 * Kobasko nucleate window: \(T_{II}\) where nucleate and convective fluxes meet,
 * and \(T_I\) at the start of the self-regulated interval.
 */
@Injectable()
export class KobaskoNucleateWindowService {
  constructor(
    private readonly calc: DimensionlessCalculationService,
    private readonly poolFilm: PoolBoilingFilmService,
    private readonly wallProps: LeidenfrostPropsService,
  ) {}

  forFluid(dto: DimensionlessInputDto, Tsat_K: number): KobaskoNucleateWindow {
    const missing: string[] = [];
    const prefactor = this.prefactor(dto, Tsat_K);
    const minimumTemperature_K = prefactor === undefined
      ? undefined
      : this.minimumK(dto, Tsat_K, prefactor);
    if (minimumTemperature_K === undefined && HtcBoilingTemperature.isWater(dto)) {
      missing.push(KOBASKO_SRTP.missingMinimum);
    }
    const maximumTemperature_K = prefactor === undefined
      ? undefined
      : this.maximumK(dto, Tsat_K, prefactor);
    if (prefactor !== undefined && maximumTemperature_K === undefined) {
      missing.push(KOBASKO_SRTP.missingMaximum);
    }
    return {
      ...(minimumTemperature_K !== undefined ? { minimumTemperature_K } : {}),
      ...(maximumTemperature_K !== undefined ? { maximumTemperature_K } : {}),
      missing,
    };
  }

  fromPrefactor(input: {
    Tsat_K: number;
    T_bath_K: number;
    prefactor: number;
    alphaConv_W_m2K: number;
  }): number | undefined {
    const underheat_K = Math.max(0, input.Tsat_K - input.T_bath_K);
    const superheat = KobaskoSelfRegulated.superheatEndK(
      input.prefactor,
      input.alphaConv_W_m2K,
      underheat_K,
    );
    return superheat === undefined ? undefined : input.Tsat_K + superheat;
  }

  private minimumK(
    dto: DimensionlessInputDto,
    Tsat_K: number,
    prefactor: number,
  ): number | undefined {
    const T_bath_K = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    let wall_K = Tsat_K + KOBASKO_SRTP.convectionProbeSuperheat_K;
    let minimum_K: number | undefined;
    for (let i = 0; i < KOBASKO_SRTP.couplingMaxIterations; i += 1) {
      const alpha = this.alphaConv(dto, wall_K);
      if (alpha === undefined) return undefined;
      minimum_K = this.fromPrefactor({
        Tsat_K,
        T_bath_K,
        prefactor,
        alphaConv_W_m2K: alpha,
      });
      if (minimum_K === undefined) return undefined;
      if (Math.abs(minimum_K - wall_K) <= KOBASKO_SRTP.couplingTolerance_K) return minimum_K;
      wall_K = minimum_K;
    }
    return minimum_K;
  }

  /**
   * Kobasko \(T_\mathrm{I}\) from a known prefactor, wall conductivity and radius.
   */
  startTemperatureK(
    Tsat_K: number,
    prefactor: number,
    T_initial_K: number,
    lambda_W_mK: number,
    radius_m: number,
  ): number | undefined {
    if (!(T_initial_K > Tsat_K)) return undefined;
    const superheat = KobaskoSelfRegulated.superheatStartK(
      prefactor,
      lambda_W_mK,
      radius_m,
      T_initial_K - Tsat_K,
    );
    return superheat === undefined ? undefined : Tsat_K + superheat;
  }

  private maximumK(
    dto: DimensionlessInputDto,
    Tsat_K: number,
    prefactor: number,
  ): number | undefined {
    const T_initial_K = dto.kobasko?.T_initial_K
      ?? (KOBASKO_SRTP.defaultInitialTemperature_C + STANDARD_CONDITIONS.ZERO_CELSIUS_K);
    const lambda = this.wallLambda(dto);
    const radius = this.partRadius(dto) ?? KOBASKO_SRTP.defaultPartRadius_m;
    if (lambda === undefined) return undefined;
    return this.startTemperatureK(Tsat_K, prefactor, T_initial_K, lambda, radius);
  }

  private prefactor(dto: DimensionlessInputDto, Tsat_K: number): number | undefined {
    const props = this.saturationProps(dto, Tsat_K);
    if (!props) {
      return HtcBoilingTemperature.isWater(dto) ? KOBASKO_SRTP.waterPrefactor : undefined;
    }
    if (!props.isWater && !HtcBoilingTemperature.isWater(dto)) return undefined;
    const prandtl = (props.mu_l * props.Cp_l) / props.lambda_l;
    const beta = KobaskoSelfRegulated.beta(
      props.lambda_l,
      props.rho_l,
      props.rho_v,
      props.sigma,
      props.h_fg,
      POOL_BOILING.tolubinskyWaterGrowth_m_s,
      prandtl,
      props.g_m_s2,
    );
    return beta === undefined ? KOBASKO_SRTP.waterPrefactor : KobaskoSelfRegulated.prefactor(beta);
  }

  private saturationProps(dto: DimensionlessInputDto, Tsat_K: number): PoolBoilingProps | undefined {
    try {
      return this.poolFilm.resolve({
        ...dto,
        T_surface_K: Tsat_K + KOBASKO_SRTP.convectionProbeSuperheat_K,
        poolBoiling: { ...dto.poolBoiling, T_sat_K: dto.poolBoiling?.T_sat_K ?? Tsat_K },
      });
    } catch {
      return undefined;
    }
  }

  private alphaConv(dto: DimensionlessInputDto, T_surface_K: number): number | undefined {
    const geometry = dto.kobasko?.objectGeometry
      ?? (dto.geometry === FlowGeometry.POOL_BOILING ? undefined : dto.geometry);
    if (geometry === undefined) return undefined;
    const dimensions = dto.kobasko?.objectDimensions ?? dto.dimensions;
    try {
      const pack = this.calc.nusselt({
        ...dto,
        geometry,
        dimensions,
        T_surface_K,
        phase: dto.phase ?? FluidPhase.Liquid,
        compareAll: false,
        compareKeys: undefined,
      });
      return pack.h_W_m2K !== undefined && pack.h_W_m2K > 0 ? pack.h_W_m2K : undefined;
    } catch {
      return undefined;
    }
  }

  private wallLambda(dto: DimensionlessInputDto): number | undefined {
    if (dto.poolBoiling?.wallLambda_W_mK && dto.poolBoiling.wallLambda_W_mK > 0) {
      return dto.poolBoiling.wallLambda_W_mK;
    }
    const resolved = this.wallProps.wall(LeidenfrostRequestFromDto.of(dto))?.lambda_W_mK;
    if (resolved !== undefined) return resolved;
    return this.wallProps.wall({
      ...LeidenfrostRequestFromDto.of(dto),
      wallCompoundId: KOBASKO_SRTP.defaultSurfaceMaterial,
    })?.lambda_W_mK;
  }

  private partRadius(dto: DimensionlessInputDto): number | undefined {
    const geometry = dto.kobasko?.objectGeometry ?? dto.geometry;
    const dimensions = dto.kobasko?.objectDimensions ?? dto.dimensions;
    return KobaskoPartRadius.of(geometry, dimensions, dto.kobasko?.partRadius_m);
  }
}
