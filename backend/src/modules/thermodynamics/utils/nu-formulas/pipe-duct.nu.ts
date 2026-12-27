import { FlowRegime } from '../../types/flow-regime.type';
import { GeometryDimsDto } from '../../dto/geometry/geometry-dims.dto';
import { MIKHEEV_PIPE } from '../../constants/mikheev-pipe.constants';
import { HAUSEN_ENTRY } from '../../constants/hausen-entry.constants';
import { GNIELINSKI_PIPE } from '../../constants/gnielinski-pipe.constants';
import { PETUKHOV } from '../../constants/petukhov.constants';
import { GOMELAURI } from '../../constants/gomelauri.constants';
import { WHITAKER } from '../../constants/whitaker.constants';
import { FlowGeometry } from '../../enums/flow-geometry.enum';
import { mikheevEpsilonL } from '../mikheev-epsilon-l.util';
import { ChurchillPipeFriction } from '../churchill-pipe-friction';
import { ChannelGeometryHelper } from '../channel-geometry';

/**
 * Nu correlations for internal pipe and duct flow.
 * All equations taken directly from cited sources.
 */
export const pipeDuctNu = {

  /**
   * Hausen thermal-entry laminar Nu. API key remains `mills`.
   * Nu = 3.66 + 0.0668·Gz / (1 + 0.04·Gz^(2/3)), Gz = (D/L)·Re·Pr
   * Source: Incropera 2011 eq. (8.57)
   */
  mills(Re: number, Pr: number, D: number, L: number): number {
    if (D <= 0 || L <= 0) return HAUSEN_ENTRY.FULLY_DEVELOPED_NU;
    const gz = Re * Pr * D / L;
    return HAUSEN_ENTRY.FULLY_DEVELOPED_NU
      + (HAUSEN_ENTRY.GRAETZ_NUMERATOR * gz)
        / (1 + HAUSEN_ENTRY.GRAETZ_DENOMINATOR * Math.pow(gz, HAUSEN_ENTRY.GRAETZ_DENOMINATOR_EXPONENT));
  },

  /**
   * Sieder & Tate (1936) — laminar with viscosity correction
   * Nu = 1.86·(Re·Pr·D/L)^(1/3)·(μ/μ_w)^0.14
   * Source: [Leg 877]; Sieder E.N., Tate G.E. (1936) Ind.Eng.Chem. 28:1429
   */
  siederTateLaminar(Re: number, Pr: number, D: number, L: number, mu: number, mu_s: number): number {
    if (D <= 0 || L <= 0) return 3.66;
    return 1.86 * Math.pow(Re * Pr * D / L, 1/3) * Math.pow(mu / mu_s, 0.14);
  },

  /** Fully developed laminar — uniform wall temperature (Graetz solution)
   * Nu = 3.66  Source: [I7 §8.4] Incropera et al.
   */
  fullyDevelopedUniformT(): number { return 3.66; },

  /** Fully developed laminar — uniform heat flux
   * Nu = 4.36  Source: [I7 §8.4] Incropera et al.
   */
  fullyDevelopedUniformQ(): number { return 4.36; },

  /**
   * Unsourced legacy transitional form. Selector evaluates G1 on this key.
   * Nu = 0.008·Re^0.9·Pr^0.43
   */
  transitional(Re: number, Pr: number): number {
    return 0.008 * Math.pow(Re, 0.9) * Math.pow(Pr, 0.43);
  },

  /**
   * Gnielinski (1976) — turbulent
   * f = (0.790·ln Re − 1.64)^−2
   * Nu = (f/8)·(Re−1000)·Pr / (1 + 12.7·√(f/8)·(Pr^(2/3)−1))
   * Source: [Leg 892]; Gnielinski V. (1976) Int.Chem.Eng. 16:359
   * Range: Re [3000–5×10⁶], Pr [0.5–2000]
   */
  gnielinski(Re: number, Pr: number): number {
    const f = Math.pow(
      GNIELINSKI_PIPE.FRICTION_LN_PREFACTOR * Math.log(Re) - GNIELINSKI_PIPE.FRICTION_LN_OFFSET,
      -2,
    );
    return (f / 8) * (Re - GNIELINSKI_PIPE.RE_OFFSET) * Pr
      / (1 + GNIELINSKI_PIPE.DENOM * Math.sqrt(f / 8) * (Math.pow(Pr, 2 / 3) - 1));
  },

  /**
   * Gnielinski v2 — uses Churchill (1977) all-regime friction factor
   * Extends Gnielinski to full Re range including laminar
   * Source: Churchill S.W. (1977) Chem.Eng.Comm. 1:354
   */
  gnielinskiV2(Re: number, Pr: number, roughness_m = 0, diameter_m = 1): number {
    const f = ChurchillPipeFriction.darcy(Re, roughness_m, diameter_m);
    return (f / 8) * (Re - GNIELINSKI_PIPE.RE_OFFSET) * Pr
      / (1 + GNIELINSKI_PIPE.DENOM * Math.sqrt(f / 8) * (Math.pow(Pr, 2 / 3) - 1));
  },

  /**
   * Dittus & Boelter (1930) — turbulent
   * Nu = 0.023·Re^0.8·Pr^n   n=0.4 heating, n=0.3 cooling
   * Source: [Leg 908]; [I7 §8.5]
   * Range: Re > 10⁴, Pr [0.6–160]
   */
  dittusBoelter(Re: number, Pr: number, isHeating: boolean): number {
    return 0.023 * Math.pow(Re, 0.8) * Math.pow(Pr, isHeating ? 0.4 : 0.3);
  },

  /**
   * Sieder & Tate (1936) — turbulent with viscosity correction
   * Nu = 0.027·Re^0.8·Pr^(1/3)·(μ/μ_w)^0.14
   * Source: [Leg 903]; [C5 §8-3]
   */
  siederTateTurbulent(Re: number, Pr: number, mu: number, mu_s: number): number {
    return 0.027 * Math.pow(Re, 0.8) * Math.pow(Pr, 1/3) * Math.pow(mu / mu_s, 0.14);
  },

  /**
   * Calculates the epsilon_l approximation for given Re and L/D.
   * Fit of Mikheev1977 Table 3-1. Valid for Re: 10,000 - 1,000,000 and L/D: 1 - 50.
   * For L/D ≥ 50, ε_l = 1.
   */
  calculateEpsilon(Re: number, L_d: number): number {
    return mikheevEpsilonL(Re, L_d);
  },

  /**
   * Mikheev (1977) — turbulent pipe, eq. (3-38)
   * Nu = 0.021·Re^0.8·Pr^0.43·(Pr/Pr_w)^0.25·ε_l
   *
   * ε_l = f(Re, L/d) — closed fit of Mikheev1977 Table 3-1.
   *        = 1.0 for fully-developed flow (L/d ≥ 50).
   *
   * Source: Mikheev1977 p. 89 (3-38); reprint IsachenkoHeatTransfer p. 186 (8.11)
   * Range: Re > 10⁴, L/d > 1
   *
   * @param Re    Reynolds number
   * @param Pr    Prandtl number at bulk temperature
   * @param L_d   L/d ratio (pipe length / inner diameter); defaults to 50 (fully developed)
   * @param pr_w  Prandtl number at wall temperature; defaults to Pr (correction = 1)
   */
  mikheev(Re: number, Pr: number, L_d = 50, pr_w = Pr): number {
    const epsilon_l = this.calculateEpsilon(Re, L_d);
    return (
      MIKHEEV_PIPE.PREFACTOR *
      Math.pow(Re, MIKHEEV_PIPE.REYNOLDS_EXPONENT) *
      Math.pow(Pr, MIKHEEV_PIPE.PRANDTL_EXPONENT) *
      Math.pow(Pr / pr_w, MIKHEEV_PIPE.PRANDTL_RATIO_EXPONENT) *
      epsilon_l
    );
  },

  /**
   * Petukhov (1970) — turbulent, more accurate than Dittus-Boelter
   * Nu = (f/8)·Re·Pr / (1.07 + 12.7·√(f/8)·(Pr^(2/3)−1))
   * Source: [I7 §8.5]; [VDI G1]; Petukhov B.S. (1970) Adv.Heat Transfer 6:503
   * Range: Re [10⁴–5×10⁶], Pr [0.5–200]
   */
  petukhov(Re: number, Pr: number): number {
    const xi = Math.pow(
      PETUKHOV.FRICTION_LOG_PREFACTOR * Math.log10(Re) - PETUKHOV.FRICTION_LOG_OFFSET,
      -2,
    );
    const k1 = 1 + PETUKHOV.K1_PREFACTOR * xi;
    const k2 = PETUKHOV.K2_OFFSET + PETUKHOV.K2_PR_PREFACTOR * (Pr ** PETUKHOV.K2_PR_EXPONENT);
    return (xi / 8) * Re * Pr / (k1 + k2 * Math.sqrt(xi / 8) * (Pr ** (2 / 3) - 1));
  },

  /**
   * Whitaker (1972) — pipe, with viscosity correction
   * Nu = 0.015·Re^0.83·Pr^0.42·(μ/μ_w)^0.14
   * Source: Whitaker S. (1972) AIChE J. 18:361, Eq.(22)
   * Range: Re [10⁴–5×10⁵], Pr [0.7–700]
   */
  whitakerPipe(Re: number, Pr: number, mu: number, mu_s: number): number {
    return WHITAKER.PIPE_PREFACTOR * Math.pow(Re, WHITAKER.PIPE_RE_EXPONENT)
      * Math.pow(Pr, WHITAKER.PIPE_PR_EXPONENT) * Math.pow(mu / mu_s, WHITAKER.PIPE_VISCOSITY_EXPONENT);
  },

  /**
   * Seban & McLaughlin (1963) — helical coil
   * Laminar:   Nu = 0.036·Re^0.5·Pr^0.43·(D/D_c)^0.1
   * Turbulent: Nu_straight·(1 + 3.6·(1−D/D_c)·(D/D_c)^0.8)   with Dittus-Boelter base
   * Source: Seban R.A., McLaughlin E.F. (1963) Int.J.Heat Mass Transfer 6:387; [VDI L1.3]
   */
  sebanMcLaughlin(Re: number, Pr: number, D: number, D_c: number, regime: FlowRegime): number {
    const ratio = D / D_c;
    if (regime === FlowRegime.LAMINAR)
      return 0.036 * Math.pow(Re, 0.5) * Math.pow(Pr, 0.43) * Math.pow(ratio, 0.1);
    return 0.023 * Math.pow(Re, 0.8) * Math.pow(Pr, 0.4) * (1 + 3.6 * (1 - ratio) * Math.pow(ratio, 0.8));
  },

  /**
   * Webb, Eckert & Goldstein (1971) — corrugated/ribbed channel
   * St·Pr^(2/3) = c_f/2 with the Fanning c_f = f_Darcy/4, so Nu = (f_Darcy/8)·Re·Pr^(1/3).
   * The roughness factor (1 + 1.77·e/D) is not confirmed by any local original.
   * Source: Webb R.L., Eckert E.R.G., Goldstein R.J. (1971) Int.J.Heat Mass Transfer 14:601; [VDI G8]
   */
  webbEckertGoldstein(Re: number, Pr: number, e: number, D: number): number {
    const e_D = e / D;
    const fDarcy = 0.316 * Math.pow(Re, -0.25) * (1 + 1.77 * e_D);
    return (fDarcy / 8) * Re * Math.pow(Pr, 1/3);
  },

  /**
   * Gomelauri rough-pipe Nu. API key remains `isachenko_roughness`.
   * δ maps to e, s maps to p. Source: Isachenko eq. (8.20).
   */
  isachenkoRoughness(Re: number, Pr: number, e: number, p: number | undefined, pr_w: number): number {
    if (!(e > 0) || p === undefined || !(p > 0)) {
      throw new Error('Gomelauri roughness requires e (δ) and p (s).');
    }
    const pitchRatio = p / e;
    if (!(pitchRatio >= GOMELAURI.MIN_PITCH_RATIO)) {
      throw new Error('Gomelauri (8.20) requires s/δ ≥ 8.');
    }
    const eps = pitchRatio > GOMELAURI.OPTIMAL_PITCH_RATIO
      ? Math.exp(GOMELAURI.ROUGHNESS_EXPONENT_COEFF * GOMELAURI.OPTIMAL_PITCH_RATIO / pitchRatio)
      : Math.exp(GOMELAURI.ROUGHNESS_EXPONENT_COEFF * pitchRatio / GOMELAURI.OPTIMAL_PITCH_RATIO);
    return GOMELAURI.PREFACTOR * Math.pow(Re, GOMELAURI.RE_EXPONENT) * Math.pow(Pr, GOMELAURI.PR_EXPONENT)
      * Math.pow(Pr / pr_w, GOMELAURI.PR_RATIO_EXPONENT) * eps;
  },

  // ── Dispatcher ─────────────────────────────────────────────────────────
  compute(corr: string, geometry: FlowGeometry, dims: GeometryDimsDto, mu: number, mu_s: number, isHeating: boolean, Re: number, Pr: number, regime: FlowRegime, pr_w = Pr): number {
    // Same length as Re and h: D_h for ducts and annuli, tube diameter inside a coil.
    const D   = ChannelGeometryHelper.characteristicLength(geometry, dims);
    const L   = ChannelGeometryHelper.streamLength(geometry, dims) ?? 1;
    const L_d = D > 0 ? L / D : 50;
    switch (corr) {
      case 'mills':                     return pipeDuctNu.mills(Re, Pr, D, L);
      case 'sieder_tate_laminar':       return pipeDuctNu.siederTateLaminar(Re, Pr, D, L, mu, mu_s);
      case 'fully_developed_uniform_T': return pipeDuctNu.fullyDevelopedUniformT();
      case 'fully_developed_uniform_q': return pipeDuctNu.fullyDevelopedUniformQ();
      case 'transitional':              return pipeDuctNu.transitional(Re, Pr);
      case 'gnielinski':                return pipeDuctNu.gnielinski(Re, Pr);
      case 'gnielinski_v2':             return pipeDuctNu.gnielinskiV2(Re, Pr, dims.e ?? 0, D);
      case 'dittus_boelter':            return pipeDuctNu.dittusBoelter(Re, Pr, isHeating);
      case 'sieder_tate_turbulent':     return pipeDuctNu.siederTateTurbulent(Re, Pr, mu, mu_s);
      case 'mikheev':                   return pipeDuctNu.mikheev(Re, Pr, L_d, pr_w);
      case 'petukhov':                  return pipeDuctNu.petukhov(Re, Pr);
      case 'whitaker_pipe':             return pipeDuctNu.whitakerPipe(Re, Pr, mu, mu_s);
      case 'seban_mclaughlin':          return pipeDuctNu.sebanMcLaughlin(Re, Pr, D, dims.D_c ?? 0.5, regime);
      case 'webb_eckert_goldstein':     return pipeDuctNu.webbEckertGoldstein(Re, Pr, dims.e ?? 0.001, D);
      case 'isachenko_roughness':       return pipeDuctNu.isachenkoRoughness(Re, Pr, dims.e ?? 0, dims.p, pr_w);
      case 'duct_laminar_developed':
        throw new Error('duct_laminar_developed is evaluated by CorrelationSelectorHelper.');
      default: throw new Error(`Unknown pipe/duct correlation: ${corr}`);
    }
  },
};

