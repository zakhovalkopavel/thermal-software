import { CondensationFilmProps } from '../types/condensation-film-props.type';

/**
 * Convert Incropera modified film Nu* = h(ν²/g)^{1/3}/k into API Nu_L = hL/k.
 * Stateless.
 */
export class CondensationModifiedNu {
  /** Film length scale L* = (ν_l²/g)^{1/3} [m]. */
  static lengthScale(film: CondensationFilmProps): number {
    const nu = film.mu_l / film.rho_l;
    if (!(nu > 0) || !(film.g_m_s2 > 0)) return 0;
    return Math.pow((nu * nu) / film.g_m_s2, 1 / 3);
  }

  /** Nu_L so that h = Nu_L·λ/L matches Nu*·λ/L*. */
  static toLengthNu(Nu_star: number, film: CondensationFilmProps, L: number): number {
    const L_star = CondensationModifiedNu.lengthScale(film);
    if (!(L_star > 0) || !(L > 0)) return 0;
    return Nu_star * (L / L_star);
  }
}
