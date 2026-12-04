import { CONDENSATION } from '../constants/condensation.constants';
import { CondensationFilmProps } from '../types/condensation-film-props.type';

/**
 * Film Reynolds number Re_δ for film condensation (Incropera §10.8).
 * Stateless.
 */
export class CondensationFilmReynolds {
  /** Modified latent heat h_fg' = h_fg + 0.68·Cp_l·ΔT [J/kg]. */
  static hfgPrime(film: CondensationFilmProps): number {
    return film.h_fg + CONDENSATION.hfgSensibleFactor * film.Cp_l * film.deltaT_K;
  }

  /**
   * Re_δ = 4·Γ/μ_l with Γ = (Nu_L·λ_l·ΔT)/h_fg' for plate height L
   * (Nu_L = hL/k so heat rate per unit width = h·L·ΔT).
   */
  static fromNusselt(Nu_L: number, film: CondensationFilmProps): number {
    const hfgPrime = CondensationFilmReynolds.hfgPrime(film);
    if (hfgPrime <= 0 || film.mu_l <= 0) return 0;
    return (
      CONDENSATION.filmReynoldsFactor
      * Nu_L
      * film.lambda_l
      * film.deltaT_K
      / (film.mu_l * hfgPrime)
    );
  }

  /** Liquid Prandtl number Pr_l = μ_l·Cp_l/λ_l. */
  static prandtl(film: CondensationFilmProps): number {
    if (!(film.lambda_l > 0)) return 0;
    return (film.mu_l * film.Cp_l) / film.lambda_l;
  }
}
