import { CONDENSATION } from '../constants/condensation.constants';
import { IN_TUBE_CONDENSATION as C } from '../constants/in-tube-condensation.constants';
import { CondensationFilmProps } from '../types/condensation-film-props.type';

/** In-tube condensation Nu_D = h D / k_l. Stateless. */
export class InTubeCondensation {
  static dimensionlessVapourVelocity(film: CondensationFilmProps): number | undefined {
    if (film.G_kg_m2s === undefined || film.x === undefined || film.D_m === undefined) return undefined;
    const denom = Math.sqrt(film.g_m_s2 * film.D_m * film.rho_v * (film.rho_l - film.rho_v));
    if (!(denom > 0)) return undefined;
    return (film.x * film.G_kg_m2s) / denom;
  }

  static shah(film: CondensationFilmProps): number | undefined {
    if (film.G_kg_m2s === undefined || film.x === undefined || film.D_m === undefined) return undefined;
    if (film.Pc_Pa === undefined || !(film.Pc_Pa > 0) || film.P_Pa === undefined) return undefined;
    const Re = (film.G_kg_m2s * film.D_m) / film.mu_l;
    const Pr = (film.mu_l * film.Cp_l) / film.lambda_l;
    const NuLo = C.liquidNuCoeff * (Re ** C.liquidNuReExponent) * (Pr ** C.liquidNuPrExponent);
    const x = film.x;
    const pr = film.P_Pa / film.Pc_Pa;
    if (!(pr > 0)) return undefined;
    const multiplier = ((1 - x) ** C.shahLiquidExponent)
      + (C.shahCoeff * (x ** C.shahQualityA) * ((1 - x) ** C.shahQualityB))
        / (pr ** C.shahPressureExponent);
    return NuLo * multiplier;
  }

  static jasterKosky(film: CondensationFilmProps): number | undefined {
    if (film.x === undefined || film.D_m === undefined) return undefined;
    const x = film.x;
    if (!(x > 0) || !(x < 1) || !(film.rho_l > film.rho_v)) return undefined;
    const alphaG = 1 / (1 + ((1 - x) / x) * ((film.rho_v / film.rho_l) ** C.stratifiedDensityExponent));
    const omega = C.jasterCoeff * (alphaG ** C.jasterVoidExponent);
    const hfgPrime = film.h_fg + CONDENSATION.hfgSensibleFactor * film.Cp_l * film.deltaT_K;
    const bracket = (film.rho_l * (film.rho_l - film.rho_v) * film.g_m_s2 * hfgPrime * (film.D_m ** 3))
      / (film.mu_l * film.lambda_l * film.deltaT_K);
    if (!(bracket > 0)) return undefined;
    return omega * (bracket ** 0.25);
  }
}
