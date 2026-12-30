import { FlowGeometry } from '../../enums/flow-geometry.enum';
import { GeometryDimsDto } from '../../dto/geometry/geometry-dims.dto';
import { ZukauskasNusselt } from '../zukauskas-nusselt';
import { WhitakerTubeBank } from '../whitaker-tube-bank';

/**
 * Nu correlations for tube banks (inline and staggered).
 * All equations taken directly from cited sources.
 */
export const tubeBankNu = {

  /**
   * Zukauskas — tube bank, Incropera 2011 (7.58)–(7.59), Tables 7.5–7.6.
   * Re_max is built upstream from V_max.
   */
  zukauskas(
    re_max: number,
    pr: number,
    pr_s: number | undefined,
    dims: GeometryDimsDto,
    geometry: FlowGeometry,
  ): number {
    return ZukauskasNusselt.evaluate(re_max, pr, pr_s, dims, geometry);
  },

  /**
   * Whitaker (1972) staggered tube bank, eqs. (58)/(59).
   * Inline bundles refuse, as printed on p. 369.
   */
  whitaker(re_max: number, pr: number, mu: number, mu_s: number, _dims: GeometryDimsDto, geometry: FlowGeometry): number {
    return WhitakerTubeBank.nusselt(re_max, pr, mu, mu_s, geometry);
  },

  // ── Dispatcher ─────────────────────────────────────────────────────────
  compute(
    corr: string,
    re_max: number,
    pr: number,
    mu: number,
    mu_s: number,
    dims: GeometryDimsDto,
    geometry: FlowGeometry,
    pr_s?: number,
  ): number {
    switch (corr) {
      case 'zukauskas':          return tubeBankNu.zukauskas(re_max, pr, pr_s, dims, geometry);
      case 'whitaker_tube_bank': return tubeBankNu.whitaker(re_max, pr, mu, mu_s, dims, geometry);
      default: throw new Error(`Unknown tube-bank correlation: ${corr}`);
    }
  },
};
