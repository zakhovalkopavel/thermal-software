import { BUNDLE_CONDENSATION as C } from '../constants/bundle-condensation.constants';
import { CondensationFilmProps } from '../types/condensation-film-props.type';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { AnnularFinEfficiency } from './annular-fin-efficiency';

/** Tube-bundle row correction and Beatty–Katz finned-tube Nu. Stateless. */
export class BundleCondensation {
  static tubeBundle(film: CondensationFilmProps, diameter: number, tubes: number | undefined): number {
    if (!(tubes !== undefined && tubes >= 1)) {
      throw new Error('condensation_horizontal_tube_bundle needs N_L ≥ 1.');
    }
    return BundleCondensation.singleTube(film, diameter) * Math.pow(tubes, C.rowExp);
  }

  static finned(
    film: CondensationFilmProps,
    dims: GeometryDimsDto,
    eta: number | undefined,
    finLambda_W_mK: number | undefined,
  ): number {
    const root = 2 * (dims.a ?? 0);
    const height = dims.e ?? 0;
    const pitch = dims.p ?? 0;
    const thick = dims.c ?? 0;
    if (!(root > 0) || !(height > 0) || !(pitch > thick) || !(thick > 0)) {
      throw new Error('condensation_finned_tube needs a, e, p and c.');
    }
    const tip = root + 2 * height;
    const length = Math.PI * (tip * tip - root * root) / (4 * tip);
    const efficiency = eta ?? BundleCondensation.finEfficiency(
      film, finLambda_W_mK, thick, root / 2, tip / 2, length,
    );
    if (!(efficiency > 0) || efficiency > 1) {
      throw new Error('condensation.eta_f must be in (0, 1].');
    }
    const finArea = 2 * (Math.PI / 4) * (tip * tip - root * root);
    const tubeArea = Math.PI * root * (pitch - thick);
    const effective = efficiency * finArea + tubeArea;
    const invDeq = C.deqFinLead * efficiency * finArea / (effective * Math.pow(length, 0.25))
      + tubeArea / (effective * Math.pow(root, 0.25));
    const deq = 1 / Math.pow(invDeq, 4);
    const h = C.beattyPrefactor * Math.pow(
      film.rho_l * film.rho_l * Math.pow(film.lambda_l, 3) * film.g_m_s2 * film.h_fg
        / (film.mu_l * film.deltaT_K * deq),
      0.25,
    );
    return h * root / film.lambda_l;
  }

  private static finEfficiency(
    film: CondensationFilmProps,
    finLambda_W_mK: number | undefined,
    thick: number,
    rootRadius: number,
    tipRadius: number,
    length: number,
  ): number {
    if (!(finLambda_W_mK !== undefined && finLambda_W_mK > 0)) {
      throw new Error('condensation_finned_tube needs condensation.eta_f or condensation.lambda_f.');
    }
    const group = film.rho_l * film.rho_l * Math.pow(film.lambda_l, 3) * film.g_m_s2 * film.h_fg
      / (film.mu_l * film.deltaT_K);
    const hFin = C.beattyPrefactor * C.deqFinLead * Math.pow(group, 0.25) / Math.pow(length, 0.25);
    return AnnularFinEfficiency.evaluate(hFin, finLambda_W_mK, thick, rootRadius, tipRadius);
  }

  private static singleTube(film: CondensationFilmProps, diameter: number): number {
    const bracket = film.rho_l * (film.rho_l - film.rho_v) * film.g_m_s2 * film.h_fg * Math.pow(diameter, 3)
      / (film.mu_l * film.lambda_l * film.deltaT_K);
    return C.rowCoeff * Math.pow(bracket, 0.25);
  }
}
