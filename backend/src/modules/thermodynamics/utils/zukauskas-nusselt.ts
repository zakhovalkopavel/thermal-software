import { FlowGeometry } from '../enums/flow-geometry.enum';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { ZUKAUSKAS } from '../constants/zukauskas.constants';
import { cylinderNu } from './nu-formulas/cylinder.nu';

/**
 * Zukauskas tube-bank Nusselt number, Incropera 2011 (7.58)–(7.59).
 * Stateless.
 */
export class ZukauskasNusselt {
  static evaluate(
    reMax: number,
    pr: number,
    prSurface: number | undefined,
    dims: GeometryDimsDto,
    geometry: FlowGeometry,
  ): number {
    const staggered = geometry === FlowGeometry.TUBE_BANK_STAGGERED;
    const transverse = dims.S_T;
    const longitudinal = dims.S_L;
    if (!(transverse !== undefined && transverse > 0) || !(longitudinal !== undefined && longitudinal > 0)) {
      throw new Error('Zukauskas requires S_T and S_L.');
    }
    const pitchRatio = transverse / longitudinal;
    if (!staggered && pitchRatio < ZUKAUSKAS.ALIGNED_PITCH_RATIO_MIN) {
      throw new Error('Aligned tube banks with S_T/S_L < 0.7 are unused.');
    }
    if (reMax >= ZUKAUSKAS.LOW_RE_MAX && reMax < ZUKAUSKAS.ISOLATED_CYLINDER_RE_MAX) {
      return cylinderNu.churchillBernstein(reMax, pr);
    }
    if (prSurface === undefined || !(prSurface > 0)) {
      throw new Error('Zukauskas requires Pr_s from T_surface_K.');
    }
    const [c1, m] = ZukauskasNusselt.coefficients(reMax, staggered, pitchRatio);
    const nu = c1 * (reMax ** m) * (pr ** ZUKAUSKAS.PRANDTL_EXPONENT)
      * ((pr / prSurface) ** ZUKAUSKAS.PRANDTL_RATIO_EXPONENT);
    return nu * ZukauskasNusselt.fewRowFactor(reMax, dims.N_L, staggered);
  }

  static coefficients(
    reMax: number,
    staggered: boolean,
    pitchRatio: number,
  ): [number, number] {
    if (reMax < ZUKAUSKAS.LOW_RE_MAX) {
      return [staggered ? ZUKAUSKAS.STAGGERED_LOW_RE_C1 : ZUKAUSKAS.ALIGNED_LOW_RE_C1, ZUKAUSKAS.LOW_RE_M];
    }
    if (reMax < ZUKAUSKAS.HIGH_RE_MIN) {
      if (!staggered) return [ZUKAUSKAS.ALIGNED_MID_C1, ZUKAUSKAS.ALIGNED_MID_M];
      const c1 = pitchRatio < ZUKAUSKAS.STAGGERED_PITCH_RATIO_SWITCH
        ? ZUKAUSKAS.STAGGERED_MID_C1 * (pitchRatio ** ZUKAUSKAS.STAGGERED_MID_PITCH_EXPONENT)
        : ZUKAUSKAS.STAGGERED_WIDE_C1;
      return [c1, ZUKAUSKAS.STAGGERED_MID_M];
    }
    return [staggered ? ZUKAUSKAS.STAGGERED_HIGH_C1 : ZUKAUSKAS.ALIGNED_HIGH_C1, ZUKAUSKAS.HIGH_RE_M];
  }

  static fewRowFactor(reMax: number, nL: number | undefined, staggered: boolean): number {
    if (nL === undefined || nL >= ZUKAUSKAS.MANY_ROWS || reMax < ZUKAUSKAS.C2_RE_MIN) {
      return ZUKAUSKAS.TABLE_7_6_MANY_ROWS_C2;
    }
    if (!(nL >= 1)) throw new Error('Tube-bank N_L must be at least 1.');
    const nodes = ZUKAUSKAS.TABLE_7_6_NL;
    const values = staggered ? ZUKAUSKAS.TABLE_7_6_STAGGERED : ZUKAUSKAS.TABLE_7_6_ALIGNED;
    if (nL <= nodes[0]) return values[0];
    for (let i = 1; i < nodes.length; i++) {
      if (nL <= nodes[i]) {
        const span = nodes[i] - nodes[i - 1];
        const t = (nL - nodes[i - 1]) / span;
        return values[i - 1] + t * (values[i] - values[i - 1]);
      }
    }
    const last = nodes[nodes.length - 1];
    const t = (nL - last) / (ZUKAUSKAS.MANY_ROWS - last);
    return values[values.length - 1] + t * (ZUKAUSKAS.TABLE_7_6_MANY_ROWS_C2 - values[values.length - 1]);
  }
}
