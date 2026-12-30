import { MINIMUM_FILM } from '../constants/minimum-film.constants';

/**
 * Iloeje water minimum-film superheat. Iloeje–Plummer–Rohsenow–Griffith
 * 1975 eqs. (5)–(6). ΔT_BER uses the Berenson 0.127 coefficient.
 */
export class IloejeMinimumFilm {
  static superheatK(input: {
    berensonSuperheat_K: number;
    quality: number;
    massFlux_kg_m2s: number;
  }): number | undefined {
    if (!(input.berensonSuperheat_K > 0) || input.quality < 0 || !(input.massFlux_kg_m2s >= 0)) {
      return undefined;
    }
    const flux = input.massFlux_kg_m2s * MINIMUM_FILM.lbPerHrFt2PerKgM2s;
    const qualityTerm = 1 - MINIMUM_FILM.iloejeQualityCoeff
      * (input.quality ** MINIMUM_FILM.iloejeQualityExponent);
    const fluxTerm = 1 + (flux / MINIMUM_FILM.iloejeFluxDivisor) ** MINIMUM_FILM.iloejeFluxExponent;
    if (!(qualityTerm > 0)) return undefined;
    return MINIMUM_FILM.iloejePrefactor * input.berensonSuperheat_K * qualityTerm * fluxTerm;
  }

  static outsidePrintedRange(massFlux_kg_m2s: number): boolean {
    const english = massFlux_kg_m2s * MINIMUM_FILM.lbPerHrFt2PerKgM2s;
    return english < MINIMUM_FILM.iloejeFluxMin_lb_hr_ft2
      || english > MINIMUM_FILM.iloejeFluxMax_lb_hr_ft2;
  }
}
