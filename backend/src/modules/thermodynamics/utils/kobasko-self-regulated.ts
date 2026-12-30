import { brentq } from '../../../common/utils/root-finding';
import { KOBASKO_SRTP } from '../constants/kobasko-srtp.constants';

/**
 * Kobasko implicit superheats at the start and end of transient nucleate boiling.
 * Both equations are solved with the approved Brent wrapper.
 */
export class KobaskoSelfRegulated {
  /**
   * Tolubinsky–Kobasko β from `Kobasko2020Accuracy` eq. (6).
   * \(1/\beta\) is the superheat prefactor.
   */
  static beta(
    lambda_l: number,
    rho_l: number,
    rho_v: number,
    sigma: number,
    h_fg: number,
    growth_m_s: number,
    prandtl: number,
    g_m_s2: number,
  ): number | undefined {
    const density = rho_l - rho_v;
    const growth = rho_v * h_fg * growth_m_s;
    if (
      !(lambda_l > 0) || !(density > 0) || !(sigma > 0) || !(growth > 0)
      || !(prandtl > 0) || !(g_m_s2 > 0)
    ) {
      return undefined;
    }
    const numerator = KOBASKO_SRTP.tolubinskyPrefactor * lambda_l
      * (density ** KOBASKO_SRTP.densityExponent)
      * (g_m_s2 ** KOBASKO_SRTP.densityExponent);
    const denominator = (sigma ** KOBASKO_SRTP.densityExponent)
      * (growth ** KOBASKO_SRTP.growthExponent)
      * (prandtl ** KOBASKO_SRTP.prandtlExponent);
    if (!(denominator > 0)) return undefined;
    const beta = numerator / denominator;
    return Number.isFinite(beta) && beta > 0 ? beta : undefined;
  }

  static prefactor(beta: number): number | undefined {
    if (!(beta > 0) || !Number.isFinite(beta)) return undefined;
    return 1 / beta;
  }

  /**
   * Superheat at the end of nucleate boiling.
   * \(\vartheta_{II} = (1/\beta)\,[\alpha_\mathrm{conv}(\vartheta_{II}+\vartheta_\mathrm{uh})]^{0.3}\).
   */
  static superheatEndK(
    prefactor: number,
    alphaConv_W_m2K: number,
    underheat_K: number,
  ): number | undefined {
    if (!(prefactor > 0) || !(alphaConv_W_m2K > 0) || underheat_K < 0) return undefined;
    return KobaskoSelfRegulated.solve((theta) => (
      theta - prefactor * ((alphaConv_W_m2K * (theta + underheat_K)) ** KOBASKO_SRTP.superheatExponent)
    ), KOBASKO_SRTP.superheatMin_K, KOBASKO_SRTP.superheatMax_K);
  }

  /**
   * Superheat at the start of nucleate boiling.
   * \(\vartheta_I = (1/\beta)\,[2\lambda(\vartheta_o-\vartheta_I)/R]^{0.3}\).
   */
  static superheatStartK(
    prefactor: number,
    lambda_W_mK: number,
    radius_m: number,
    initialSuperheat_K: number,
  ): number | undefined {
    if (
      !(prefactor > 0) || !(lambda_W_mK > 0) || !(radius_m > 0) || !(initialSuperheat_K > 0)
    ) {
      return undefined;
    }
    const upper = initialSuperheat_K - KOBASKO_SRTP.superheatMin_K;
    if (!(upper > KOBASKO_SRTP.superheatMin_K)) return undefined;
    return KobaskoSelfRegulated.solve((theta) => {
      const remaining = initialSuperheat_K - theta;
      if (!(remaining > 0)) return theta;
      const flux = KOBASKO_SRTP.wallFluxFactor * lambda_W_mK * remaining / radius_m;
      return theta - prefactor * (flux ** KOBASKO_SRTP.superheatExponent);
    }, KOBASKO_SRTP.superheatMin_K, upper);
  }

  private static solve(
    residual: (theta: number) => number,
    lower: number,
    upper: number,
  ): number | undefined {
    try {
      const left = residual(lower);
      const right = residual(upper);
      if (!Number.isFinite(left) || !Number.isFinite(right) || left * right > 0) return undefined;
      const root = brentq(residual, lower, upper).root;
      return Number.isFinite(root) && root > 0 ? root : undefined;
    } catch {
      return undefined;
    }
  }
}
