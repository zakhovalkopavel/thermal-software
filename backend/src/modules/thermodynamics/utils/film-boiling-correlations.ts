import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { FILM_BOILING } from '../constants/film-boiling.constants';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FilmBoilingProps } from '../types/film-boiling-props.type';

/**
 * Film-boiling heat-transfer coefficients.
 * Stateless. Returns α [W/(m²·K)] or undefined when inputs are invalid.
 */
export class FilmBoilingCorrelations {
  static alpha(
    corr: CorrelationName,
    props: FilmBoilingProps,
    characteristicLength_m: number,
  ): number | undefined {
    switch (corr) {
      case CorrelationName.BromleyFilmCylinder:
        return FilmBoilingCorrelations.bromley(
          props, characteristicLength_m, FILM_BOILING.bromleyCylinderC,
        );
      case CorrelationName.BromleyFilmSphere:
        return FilmBoilingCorrelations.bromley(
          props, characteristicLength_m, FILM_BOILING.bromleySphereC,
        );
      case CorrelationName.IsachenkoFilmVertical:
        return FilmBoilingCorrelations.isachenko(props, characteristicLength_m);
      default:
        return undefined;
    }
  }

  static nusselt(alpha: number, lambda: number, length: number): number | undefined {
    if (!(alpha > 0) || !(lambda > 0) || !(length > 0)) return undefined;
    return (alpha * length) / lambda;
  }

  static defaultCorrelation(geometry: FlowGeometry): CorrelationName | undefined {
    if (geometry === FlowGeometry.FILM_BOILING_HORIZONTAL_CYLINDER) {
      return CorrelationName.BromleyFilmCylinder;
    }
    if (geometry === FlowGeometry.FILM_BOILING_SPHERE) return CorrelationName.BromleyFilmSphere;
    if (geometry === FlowGeometry.FILM_BOILING_VERTICAL_PLATE) {
      return CorrelationName.IsachenkoFilmVertical;
    }
    return undefined;
  }

  /** Bromley Nu (10.8) recovered as α, plus optional radiation (10.10). */
  static bromley(props: FilmBoilingProps, diameter_m: number, coefficient: number): number | undefined {
    const hConv = FilmBoilingCorrelations.bromleyConvection(props, diameter_m, coefficient);
    if (hConv === undefined) return undefined;
    if (props.emissivity === undefined) return hConv;
    const hRad = FilmBoilingCorrelations.radiation(props);
    if (hRad === undefined || !(hRad < hConv)) return hConv;
    return hConv + FILM_BOILING.bromleyRadiationWeight * hRad;
  }

  /** Isachenko (13.26): α = c·[λ³ρ_v·r·(ρ_l − ρ_v)·g / (μ_v·Δt·b)]^¼, r = latent heat. */
  static isachenko(props: FilmBoilingProps, height_m: number): number | undefined {
    const { lambda_v, rho_v, rho_l, mu_v, g_m_s2, deltaT_K, h_fg } = props;
    if (!(height_m > 0) || !(deltaT_K > 0) || !(mu_v > 0) || !(lambda_v > 0)) return undefined;
    const bracket = (lambda_v ** 3 * rho_v * h_fg * g_m_s2 * (rho_l - rho_v))
      / (mu_v * deltaT_K * height_m);
    if (!(bracket > 0)) return undefined;
    return FILM_BOILING.isachenkoFreeInterfaceC * (bracket ** 0.25);
  }

  private static bromleyConvection(
    props: FilmBoilingProps,
    diameter_m: number,
    coefficient: number,
  ): number | undefined {
    const { lambda_v, rho_v, rho_l, mu_v, g_m_s2, deltaT_K, h_fg, Cp_v } = props;
    if (!(diameter_m > 0) || !(deltaT_K > 0) || !(mu_v > 0) || !(lambda_v > 0) || !(rho_v > 0)) {
      return undefined;
    }
    const hfgPrime = h_fg + FILM_BOILING.bromleyLatentFactor * Cp_v * deltaT_K;
    const nuV = mu_v / rho_v;
    const bracket = (g_m_s2 * (rho_l - rho_v) * hfgPrime * (diameter_m ** 3))
      / (nuV * lambda_v * deltaT_K);
    if (!(bracket > 0)) return undefined;
    const nu = coefficient * (bracket ** 0.25);
    return (nu * lambda_v) / diameter_m;
  }

  private static radiation(props: FilmBoilingProps): number | undefined {
    const eps = props.emissivity;
    if (eps === undefined || !(eps > 0) || !(eps <= 1)) return undefined;
    const ts = props.T_wall_K;
    const tsat = props.T_sat_K;
    return eps * PHYSICAL_CONSTANTS.STEFAN_BOLTZMANN_W_M2K4 * (ts + tsat) * (ts * ts + tsat * tsat);
  }
}
