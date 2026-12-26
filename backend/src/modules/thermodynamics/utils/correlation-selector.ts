import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { CorrelationName } from '../enums/correlation-name.enum';
import { CorrelationFamily } from '../enums/correlation-family.enum';
import { CORRELATION_NAME_TO_FAMILY } from '../constants/correlation-families.constants';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FlowRegime } from '../types/flow-regime.type';
import { ResolvedDimensionlessPropsDto } from '../dto/dimensionless/resolved-dimensionless-props.dto';
import { CORRELATION_VALIDITY } from '../constants/correlation-validity.constants';
import { ChannelGeometryHelper } from './channel-geometry';
import { CondensationFilmReynolds } from './condensation-film-reynolds';
import { pipeDuctNu } from './nu-formulas/pipe-duct.nu';
import { flatPlateNu } from './nu-formulas/flat-plate.nu';
import { cylinderNu } from './nu-formulas/cylinder.nu';
import { sphereNu } from './nu-formulas/sphere.nu';
import { tubeBankNu } from './nu-formulas/tube-bank.nu';
import { naturalConvectionNu } from './nu-formulas/natural-convection.nu';
import { specialNu } from './nu-formulas/special.nu';
import { PoolBoilingCorrelations } from './pool-boiling-correlations';
import { FilmBoilingCorrelations } from './film-boiling-correlations';
import { BoilingGeometry } from './boiling-geometry';
import { CorrelationAuto } from './correlation-auto';
import { VdiG1Transitional } from './vdi-g1-transitional';
import { VdiG3Coil } from './vdi-g3-coil';
import { VdiG9PackedBed } from './vdi-g9-packed-bed';

/**
 * Routes a CorrelationName to its Nu-formula implementation.
 *
 * Static-method class (not injectable) — owns only pure routing logic.
 * No state; no side effects.  All callers use CorrelationSelectorHelper.run()
 * or CorrelationSelectorHelper.compute() instead of the previous three exports.
 */
export class CorrelationSelectorHelper {

  /**
   * Run a single named Nu correlation, return Nu + range validity.
   *
   * @param corr    Correlation to evaluate.
   * @param resolved  Pre-resolved dimensionless properties (all mandatory).
   * @param params  Original DTO — needed for geometry dims and control flags.
   * @param regime  Pre-resolved flow regime.
   */
  static run(
    corr: CorrelationName,
    resolved: ResolvedDimensionlessPropsDto,
    params: DimensionlessInputDto,
    regime: FlowRegime,
  ): { Nu: number; rangeValid: boolean; warning?: string } {
    const v = CORRELATION_VALIDITY[corr];
    let warning: string | undefined;
    let rangeValid = true;
    if (v?.Re && (resolved.Re < v.Re[0] || resolved.Re > v.Re[1])) {
      rangeValid = false;
      warning = `Re=${resolved.Re.toFixed(0)} outside [${v.Re[0]},${v.Re[1]}]`;
    }
    if (v?.Pr && (resolved.Pr < v.Pr[0] || resolved.Pr > v.Pr[1])) {
      rangeValid = false;
      warning = (warning ? warning + '; ' : '') + `Pr outside range`;
    }
    if (v?.Ra && (resolved.Ra < v.Ra[0] || resolved.Ra > v.Ra[1])) {
      rangeValid = false;
      warning = (warning ? warning + '; ' : '') + `Ra outside range`;
    }
    const Nu = CorrelationSelectorHelper.compute(corr, resolved, params, regime);
    return { Nu, rangeValid, warning };
  }

  /**
   * Route a correlation to the appropriate Nu formula helper.
   * Dispatches via CorrelationFamily enum — no raw string sets.
   *
   * @param corr    Correlation to evaluate.
   * @param resolved  Pre-resolved dimensionless properties (all mandatory).
   * @param params  Original DTO — needed for geometry dims and control flags.
   * @param regime  Pre-resolved flow regime.
   */
  static compute(
    corr: CorrelationName,
    resolved: ResolvedDimensionlessPropsDto,
    params: DimensionlessInputDto,
    regime: FlowRegime,
  ): number {
    const { Re, Pr, Ra, mu_f, nu_f, condensationFilm, poolBoiling, filmBoiling } = resolved;
    const mu_s      = resolved.mu_s ?? mu_f;
    const pr_s      = resolved.Pr_s;
    const dims      = (params.dimensions ?? {}) as GeometryDimsDto;
    const D         = (dims.a ?? 0.05) * 2;
    const isHeating = params.isHeating !== false;
    const L_cond    = ChannelGeometryHelper.characteristicLength(params.geometry, dims);
    const Re_delta  = condensationFilm
      ? CondensationFilmReynolds.fromNusselt(
        specialNu.nusseltCondensation(condensationFilm, L_cond, params.geometry),
        condensationFilm,
      )
      : 0;

    if (corr === CorrelationName.VdiG1Transitional || corr === CorrelationName.Transitional) {
      const length = ChannelGeometryHelper.streamLength(params.geometry, dims);
      if (length === undefined) throw new Error('VDI G1 requires pipe length L.');
      const diameter = ChannelGeometryHelper.characteristicLength(params.geometry, dims);
      return VdiG1Transitional.nusselt(Re, Pr, diameter, length);
    }
    if (corr === CorrelationName.VdiG3Coil) {
      return VdiG3Coil.nusselt(Re, Pr, pr_s, mu_f, resolved.mu_s, dims.D ?? 0, dims.D_c ?? 0);
    }
    if (corr === CorrelationName.VdiG9PackedBed) {
      return VdiG9PackedBed.nusselt(Re, Pr, dims.epsilon, params.geometry);
    }

    const family = CORRELATION_NAME_TO_FAMILY[corr];

    switch (family) {
      case CorrelationFamily.PipeDuct:
        return pipeDuctNu.compute(
          corr, params.geometry, dims, mu_f, mu_s, isHeating, Re, Pr, regime, pr_s ?? Pr,
        );
      case CorrelationFamily.FlatPlate:
        return flatPlateNu.compute(corr, Re, Pr, mu_f, resolved.mu_s);
      case CorrelationFamily.Cylinder:
        return cylinderNu.compute(corr, Re, Pr, mu_f, mu_s);
      case CorrelationFamily.Sphere:
        return sphereNu.compute(corr, Re, Pr, mu_f, mu_s);
      case CorrelationFamily.TubeBank:
        return tubeBankNu.compute(corr, Re, Pr, mu_f, mu_s, dims, params.geometry, pr_s);
      case CorrelationFamily.NaturalConvection: {
        const nuForced = corr === CorrelationName.MixedPowerSum
          ? CorrelationSelectorHelper.mixedForcedNu(params, resolved)
          : undefined;
        return naturalConvectionNu.compute(corr, Re, Pr, Ra, dims, nuForced, params.opposingFlow === true);
      }
      case CorrelationFamily.PoolBoiling: {
        if (!poolBoiling) throw new Error(`${corr} requires resolved pool-boiling props`);
        const alpha = PoolBoilingCorrelations.alpha(corr, poolBoiling);
        const Nu = alpha === undefined ? undefined : PoolBoilingCorrelations.nusselt(alpha, poolBoiling);
        if (Nu === undefined) throw new Error(`${corr} pool-boiling coefficient could not be formed`);
        return Nu;
      }
      case CorrelationFamily.FilmBoiling: {
        if (!filmBoiling) throw new Error(`${corr} requires resolved film-boiling props`);
        const L = BoilingGeometry.characteristicLength(params.geometry, dims);
        const alpha = FilmBoilingCorrelations.alpha(corr, filmBoiling, L);
        const Nu = alpha === undefined
          ? undefined
          : FilmBoilingCorrelations.nusselt(alpha, filmBoiling.lambda_v, L);
        if (Nu === undefined) throw new Error(`${corr} film-boiling coefficient could not be formed`);
        return Nu;
      }
      case CorrelationFamily.Special:
        return specialNu.compute(
          corr, Re, Pr, mu_f, mu_s, dims, D, nu_f,
          condensationFilm, L_cond, params.geometry, Re_delta,
        );
      default:
        throw new Error(`Unknown correlation family for: ${corr}`);
    }
  }

  /** Select the best correlation for a given geometry and regime. */
  static best(
    geo: FlowGeometry,
    Re: number,
    regime: FlowRegime,
    params: DimensionlessInputDto,
    Re_delta = 0,
  ): CorrelationName {
    return CorrelationAuto.best(geo, Re, regime, params, Re_delta);
  }

  private static mixedForcedNu(
    params: DimensionlessInputDto,
    resolved: ResolvedDimensionlessPropsDto,
  ): number {
    const { Re, Pr } = resolved;
    if (params.geometry === FlowGeometry.MIXED_PLATE_VERTICAL) {
      return Re <= 5e5
        ? flatPlateNu.laminar(Re, Pr)
        : flatPlateNu.mixed(Re, Pr);
    }
    const dims = (params.dimensions ?? {}) as GeometryDimsDto;
    if (Re < 2300) {
      const diameter = ChannelGeometryHelper.characteristicLength(params.geometry, dims);
      const length = ChannelGeometryHelper.streamLength(params.geometry, dims) ?? diameter;
      return pipeDuctNu.mills(Re, Pr, diameter, length);
    }
    if (Re < 3000) {
      const length = ChannelGeometryHelper.streamLength(params.geometry, dims);
      if (length === undefined) throw new Error('Mixed pipe G1 needs length L.');
      const diameter = ChannelGeometryHelper.characteristicLength(params.geometry, dims);
      return VdiG1Transitional.nusselt(Re, Pr, diameter, length);
    }
    return pipeDuctNu.gnielinski(Re, Pr);
  }
}
