import { BadRequestException, Injectable } from '@nestjs/common';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { BodyGeometry } from '../enums/body-geometry.enum';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { ResolvedDimensionlessPropsDto } from '../dto/dimensionless/resolved-dimensionless-props.dto';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FlowRegime } from '../types/flow-regime.type';
import { NusseltResult } from '../interfaces/nusselt-result.interface';
import { ChannelGeometryHelper } from '../utils/channel-geometry';

export { NusseltResult } from '../interfaces/nusselt-result.interface';
import { BodyGeometryHelper } from '../utils/body-geometry';
import { CorrelationValidity } from '../utils/correlation-validity';
import { CorrelationSelectorHelper } from '../utils/correlation-selector';
import { CorrelationNameAlias } from '../utils/correlation-name-alias';
import { CondensationFilmReynolds } from '../utils/condensation-film-reynolds';
import { specialNu } from '../utils/nu-formulas/special.nu';
import { BoilingGeometry } from '../utils/boiling-geometry';
import { PoolBoilingCorrelations } from '../utils/pool-boiling-correlations';
import { FilmBoilingCorrelations } from '../utils/film-boiling-correlations';
import { FlowBoilingCorrelations } from '../utils/flow-boiling-correlations';
import { FluidizedBedPack } from '../utils/fluidized-bed-pack';
import { FILM_BOILING } from '../constants/film-boiling.constants';
import { FLAT_PLATE_ROUGH } from '../constants/flat-plate-rough.constants';
import { RaithbyCharacteristicLength } from '../utils/raithby-characteristic-length';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';

@Injectable()
export class DimensionlessNumbersService {

  // ══════════════════════════════════════════════════════════════════════
  // Scalar dimensionless numbers
  // ══════════════════════════════════════════════════════════════════════

  /** Re = ρ·w·L / μ */
  reynolds(rho: number, w: number, L: number, mu: number): number {
    return (rho * w * L) / mu;
  }

  /** Re = w·L / ν */
  reynoldsKinematic(w: number, L: number, nu: number): number {
    return (w * L) / nu;
  }

  /** Pr = μ·Cp / λ */
  prandtl(mu: number, Cp_J_kgK: number, lambda: number): number {
    return (mu * Cp_J_kgK) / lambda;
  }

  /**
   * Gr = g·β·ΔT·L³ / ν²   β = 2/(T_hot+T_cold) (ideal gas)
   * g defaults to PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2 (9.80665 m/s²); override for non-Earth conditions.
   */
  grashof(T_hot_K: number, T_cold_K: number, L: number, nu: number, g = PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2): number {
    const beta = 2 / (T_hot_K + T_cold_K);
    return g * beta * Math.abs(T_hot_K - T_cold_K) * Math.pow(L, 3) / (nu * nu);
  }

  /**
   * Gr = g·β·|T_s − T|·L³ / ν² with a caller-supplied volumetric expansion β [1/K].
   * Used by the solution HTC path; gas and catalogue-liquid Grashof stay on `grashof`.
   */
  grashofFromBeta(
    T_surface_K: number,
    T_fluid_K: number,
    L: number,
    nu: number,
    beta: number,
    g = PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
  ): number {
    return g * beta * Math.abs(T_surface_K - T_fluid_K) * Math.pow(L, 3) / (nu * nu);
  }

  /** Ra = Gr · Pr */
  rayleigh(T_hot_K: number, T_cold_K: number, L: number, nu: number, Pr: number, g = PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2): number {
    return this.grashof(T_hot_K, T_cold_K, L, nu, g) * Pr;
  }

  /** h = Nu · λ / L  (heat transfer coefficient) */
  htc(Nu: number, lambda: number, L: number): number {
    return (Nu * lambda) / L;
  }

  // ══════════════════════════════════════════════════════════════════════
  // Geometry — delegate to helpers
  // ══════════════════════════════════════════════════════════════════════

  characteristicLength(geometry: FlowGeometry, dims: GeometryDimsDto): number {
    return ChannelGeometryHelper.characteristicLength(geometry, dims);
  }

  channelArea(geometry: FlowGeometry, dims: GeometryDimsDto): number {
    return ChannelGeometryHelper.area(geometry, dims);
  }

  channelPerimeter(geometry: FlowGeometry, dims: GeometryDimsDto): number {
    return ChannelGeometryHelper.perimeter(geometry, dims);
  }

  hydraulicDiameter(geometry: FlowGeometry, dims: GeometryDimsDto): number {
    return ChannelGeometryHelper.hydraulicDiameter(geometry, dims);
  }

  bodyArea(geometry: BodyGeometry, dims: GeometryDimsDto, insulationH = 0): number {
    return BodyGeometryHelper.area(geometry, dims, insulationH);
  }

  bodyVolume(geometry: BodyGeometry, dims: GeometryDimsDto): number {
    return BodyGeometryHelper.volume(geometry, dims);
  }

  meanBeamLength(geometry: BodyGeometry, dims: GeometryDimsDto): number {
    return BodyGeometryHelper.meanBeamLength(geometry, dims);
  }

  // ══════════════════════════════════════════════════════════════════════
  // Nu dispatcher — correlation selection and execution
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Compute Nusselt number.
   * All dimensionless properties (Re, Pr, Ra, λ, ν) must be pre-resolved by the
   * caller via DimensionlessCalculationService.resolveDimensionlessProperties().
   */
  nusselt(
    params: DimensionlessInputDto,
    resolved: ResolvedDimensionlessPropsDto,
  ): NusseltResult {
    const { geometry, dimensions = {}, preferredCorrelation } = params;

    const { Re, Pr, Ra } = resolved;
    const { lambda, condensationFilm, poolBoiling, filmBoiling, flowBoiling } = resolved;
    const L = filmBoiling
      ? BoilingGeometry.filmLength(geometry, dimensions as GeometryDimsDto, filmBoiling)
      : BoilingGeometry.characteristicLength(
        geometry, dimensions as GeometryDimsDto, poolBoiling,
      );
    const skipFilmRe = geometry === FlowGeometry.CONDENSATION_IN_TUBE
      || geometry === FlowGeometry.CONDENSATION_HORIZONTAL_TUBE_BUNDLE
      || geometry === FlowGeometry.CONDENSATION_FINNED_TUBE;
    const Re_delta = condensationFilm && !skipFilmRe
      ? CondensationFilmReynolds.fromNusselt(
        specialNu.nusseltCondensation(condensationFilm, L, geometry),
        condensationFilm,
      )
      : 0;

    const regime    = this.boilingRegime(geometry)
      ?? CorrelationValidity.resolveRegime(geometry, Re, Ra, params.forceRegime);
    const isNatural = regime === FlowRegime.NATURAL;

    let selectedCorr: CorrelationName;
    let preferredUsed = false;
    let preferredRejectedReason: string | undefined;

    if (preferredCorrelation) {
      const preferred = CorrelationNameAlias.resolve(preferredCorrelation);
      const rejection = CorrelationValidity.validatePreferredCorrelation(preferred, geometry, Re, Pr, Ra);
      if (!rejection) {
        selectedCorr = preferred;
        preferredUsed = true;
      } else {
        preferredRejectedReason = rejection;
        try {
          selectedCorr = CorrelationSelectorHelper.best(geometry, Re, regime, params, Re_delta, Pr);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          throw new BadRequestException(message);
        }
      }
    } else {
      try {
        selectedCorr = CorrelationSelectorHelper.best(geometry, Re, regime, params, Re_delta, Pr);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new BadRequestException(message);
      }
    }
    if (!preferredUsed) {
      if (geometry === FlowGeometry.FILM_BOILING_VERTICAL_PLATE && filmBoiling) {
        selectedCorr = FilmBoilingCorrelations.verticalAuto(filmBoiling, L);
      }
      if (geometry === FlowGeometry.CONDENSATION_IN_TUBE) {
        selectedCorr = CorrelationSelectorHelper.inTubeAuto(condensationFilm);
      }
    }

    let mainResult: { Nu: number; rangeValid: boolean; warning?: string };
    try {
      mainResult = CorrelationSelectorHelper.run(selectedCorr, resolved, params, regime);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadRequestException(message);
    }
    const Nu        = mainResult.Nu;
    const boilingAlpha = poolBoiling
      ? PoolBoilingCorrelations.alpha(selectedCorr, poolBoiling)
      : filmBoiling
        ? FilmBoilingCorrelations.alpha(selectedCorr, filmBoiling, L)
        : flowBoiling
          ? FlowBoilingCorrelations.alpha(selectedCorr, flowBoiling)
          : undefined;
    const hLength   = this.htcLength(geometry, dimensions as GeometryDimsDto, L);
    const h_W_m2K   = boilingAlpha ?? (lambda && hLength > 0 ? this.htc(Nu, lambda, hLength) : undefined);
    const filmWarning = filmBoiling && filmBoiling.deltaT_K < FILM_BOILING.waterLeidenfrostExcess_K
      ? `ΔT=${filmBoiling.deltaT_K.toFixed(1)} K is below the water Leidenfrost excess ${FILM_BOILING.waterLeidenfrostExcess_K} K`
      : undefined;
    const geometryWarning = geometry === FlowGeometry.FLAT_PLATE_ROUGH
      ? FLAT_PLATE_ROUGH.SMOOTH_PLATE_WARNING
      : filmWarning;

    const fluidizedBed = resolved.fluidizedBed && h_W_m2K !== undefined
      ? FluidizedBedPack.from(resolved.fluidizedBed, h_W_m2K)
      : undefined;
    return {
      Nu, h_W_m2K,
      correlation: selectedCorr,
      regime, isNatural,
      preferredRequested: preferredCorrelation,
      preferredUsed,
      preferredRejectedReason,
      warning: [mainResult.warning, geometryWarning, fluidizedBed?.finePowderWarning]
        .filter(Boolean).join('; ') || undefined,
      rangeValid: geometryWarning ? false : mainResult.rangeValid,
      ...(fluidizedBed ? { fluidizedBed } : {}),
      ...(fluidizedBed?.radiationSkippedReason
        ? { radiationSkippedReason: fluidizedBed.radiationSkippedReason }
        : {}),
    };
  }

  private boilingRegime(geometry: FlowGeometry): FlowRegime | undefined {
    if (BoilingGeometry.isPoolBoiling(geometry)) return FlowRegime.NUCLEATE;
    if (BoilingGeometry.isFilmBoiling(geometry)) return FlowRegime.FILM;
    return undefined;
  }

  /** Length that turns Nu into h. Concentric Nu is k_eff/k, so h refers to the inner surface. */
  private htcLength(geometry: FlowGeometry, dims: GeometryDimsDto, characteristic: number): number {
    const { a = 0, b = 0 } = dims;
    if (geometry === FlowGeometry.CONCENTRIC_CYLINDERS) {
      return RaithbyCharacteristicLength.cylinderInnerSurfaceLength(a, b);
    }
    if (geometry === FlowGeometry.CONCENTRIC_SPHERES) {
      return RaithbyCharacteristicLength.sphereInnerSurfaceLength(a, b);
    }
    return characteristic;
  }
}
