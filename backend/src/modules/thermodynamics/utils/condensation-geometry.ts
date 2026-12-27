import { FlowGeometry } from '../enums/flow-geometry.enum';
import { CondensationFilmProps } from '../types/condensation-film-props.type';

/**
 * Condensation geometry helpers — characteristic detection and film→transport mapping.
 * Stateless.
 */
export class CondensationGeometry {
  static isCondensation(geometry: FlowGeometry): boolean {
    return geometry === FlowGeometry.CONDENSATION_VERTICAL_PLATE
      || geometry === FlowGeometry.CONDENSATION_HORIZONTAL_TUBE
      || geometry === FlowGeometry.CONDENSATION_SPHERE
      || geometry === FlowGeometry.CONDENSATION_IN_TUBE
      || geometry === FlowGeometry.CONDENSATION_HORIZONTAL_TUBE_BUNDLE
      || geometry === FlowGeometry.CONDENSATION_FINNED_TUBE;
  }

  /** Map resolved film props onto the Mode-B transport fields used by Nu/HTC. */
  static transportFromFilm(film: CondensationFilmProps): {
    mu: number; Cp: number; lambda: number; rho: number; nu: number;
  } {
    return {
      mu: film.mu_l,
      Cp: film.Cp_l,
      lambda: film.lambda_l,
      rho: film.rho_l,
      nu: film.mu_l / film.rho_l,
    };
  }
}
