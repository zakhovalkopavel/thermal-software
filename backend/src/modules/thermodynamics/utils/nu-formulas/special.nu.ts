import { GeometryDimsDto } from '../../dto/geometry/geometry-dims.dto';
import { CONDENSATION } from '../../constants/condensation.constants';
import { FlowGeometry } from '../../enums/flow-geometry.enum';
import { CondensationFilmProps } from '../../types/condensation-film-props.type';
import { CondensationFilmReynolds } from '../condensation-film-reynolds';
import { CondensationModifiedNu } from '../condensation-modified-nu';
import { InTubeCondensation } from '../in-tube-condensation';
import { WhitakerPackedBed } from '../whitaker-packed-bed';
import { VdiG10Jet } from '../vdi-g10-jet';

/**
 * Nu correlations for special geometries:
 * packed beds, rotating surfaces, impinging jets, condensation,
 * elliptical cylinders, cones.
 * All equations taken directly from cited sources.
 */
export const specialNu = {

  // ── Packed beds ────────────────────────────────────────────────────────

  /**
   * Gunn (1978) — packed bed, wide Re range
   * Nu = (7−10ε+5ε²)·(1+0.7·Re_p^0.2·Pr^(1/3)) + (1.33−2.4ε+1.2ε²)·Re_p^0.7·Pr^(1/3)
   * Source: [Leg HeatTransfer.js 22–27]; Gunn D.J. (1978) Int.J.Heat Mass Transfer 21:467
   * Range: Re [0–10⁵], ε [0.35–1.0]
   */
  gunn(re: number, pr: number, epsilon: number): number {
    const eps = epsilon;
    return (7 - 10*eps + 5*eps*eps) * (1 + 0.7 * Math.pow(re, 0.2) * Math.pow(pr, 1/3))
      + (1.33 - 2.4*eps + 1.2*eps*eps) * Math.pow(re, 0.7) * Math.pow(pr, 1/3);
  },

  /**
   * Wakao & Funazkri (1978) — packed bed, mass/heat transfer
   * Nu = 2 + 1.1·Re^0.6·Pr^(1/3)
   * Source: Wakao N., Funazkri T. (1978) Chem.Eng.Sci. 33:1375; [VDI M8]
   */
  wakaoFunazkri(re: number, pr: number): number {
    return 2 + 1.1 * Math.pow(re, 0.6) * Math.pow(pr, 1/3);
  },

  /**
   * Whitaker (1972) packed bed, eq. (54). Reynolds number from (51).
   */
  whitakerPackedBed(re: number, pr: number, epsilon: number | undefined): number {
    return WhitakerPackedBed.nusselt(re, pr, epsilon);
  },

  // ── Rotating surfaces ──────────────────────────────────────────────────

  /**
   * Dorfman — rotating disk
   * Re_ω = ω·r²/ν
   * Laminar (Re_ω < 2.5×10⁵): Nu = 0.36·Re_ω^0.5·Pr^0.6
   * Turbulent:                  Nu = 0.0195·Re_ω^0.8·Pr^0.6
   * Source: Dorfman L.A. (1963) Hydrodynamic Resistance; [VDI H4]
   *
   * nu_f — kinematic viscosity [m²/s], resolved upstream from fluid state.
   * Defaults to air at 300 K (1.5×10⁻⁵ m²/s) when not supplied.
   */
  dorfmanDisk(re: number, pr: number, dims: GeometryDimsDto, nu_f: number): number {
    const Re_w  = (dims.omega !== undefined && dims.a !== undefined)
      ? dims.omega * dims.a * dims.a / nu_f : re;
    return Re_w < 2.5e5
      ? 0.36  * Math.pow(Re_w, 0.5) * Math.pow(pr, 0.6)
      : 0.0195 * Math.pow(Re_w, 0.8) * Math.pow(pr, 0.6);
  },

  /**
   * Bjorklund & Kays (1959) — rotating cylinder (Taylor-Couette)
   * Nu = 0.386·(Ta·Pr)^0.5
   * Source: Bjorklund I.C., Kays W.M. (1959) J.Heat Transfer 81:175; [VDI H5]
   *
   * nu_f — kinematic viscosity [m²/s], resolved upstream from fluid state.
   * Defaults to air at 300 K (1.5×10⁻⁵ m²/s) when not supplied.
   */
  bjorklundKays(pr: number, dims: GeometryDimsDto, nu_f: number): number {
    const r_i   = dims.a ?? 0.05;
    const delta = (dims.b ?? 0.1) - r_i;
    const Ta    = (dims.omega ?? 10) ** 2 * r_i * Math.pow(delta, 3) / (nu_f * nu_f);
    return 0.386 * Math.pow(Ta * pr, 0.5);
  },

  // ── Impinging jets ─────────────────────────────────────────────────────

  /**
   * VDI G10 single round nozzle, printed p. 746 eq. (6). Reads d_jet.
   */
  martinJetSingle(re: number, pr: number, dims: GeometryDimsDto, _D: number): number {
    return VdiG10Jet.single(re, pr, dims);
  },

  /**
   * VDI G10 array of round nozzles, printed p. 746 eq. (8), Re^{2/3}.
   */
  martinJetArray(re: number, pr: number, dims: GeometryDimsDto, _D: number): number {
    return VdiG10Jet.array(re, pr, dims);
  },

  // ── Condensation ───────────────────────────────────────────────────────

  /**
   * Nusselt laminar film condensation (Incropera §10.7 / §10.9).
   * Plate: Nu_L = 0.943·[ρ_l(ρ_l−ρ_v)g h_fg' L³/(μ_l λ_l ΔT)]^(1/4)
   * Tube:  Nu_D = 0.729·[… D³ …]^(1/4)
   * Returns Nu_L = hL/k (or Nu_D). Wave-free regime Re_δ ≤ 30.
   */
  nusseltCondensation(film: CondensationFilmProps, L_or_D: number, geometry: FlowGeometry): number {
    if (L_or_D <= 0 || film.deltaT_K <= 0 || film.mu_l <= 0 || film.lambda_l <= 0) return 0;
    const hfgPrime = CondensationFilmReynolds.hfgPrime(film);
    const coeff = geometry === FlowGeometry.CONDENSATION_HORIZONTAL_TUBE
      ? CONDENSATION.nusseltTubeCoeff
      : geometry === FlowGeometry.CONDENSATION_SPHERE
        ? CONDENSATION.nusseltSphereCoeff
        : CONDENSATION.nusseltPlateCoeff;
    const bracket =
      film.rho_l * (film.rho_l - film.rho_v) * film.g_m_s2 * hfgPrime * Math.pow(L_or_D, 3)
      / (film.mu_l * film.lambda_l * film.deltaT_K);
    if (bracket <= 0) return 0;
    return coeff * Math.pow(bracket, 0.25);
  },

  /**
   * Wave-free laminar rewritten as modified Nu* (Incropera §10.8 Eq. 10.38).
   * Nu* = 1.47·Re_δ^(-1/3); returned as Nu_L = hL/k.
   */
  nusseltCondensationWaveFree(
    film: CondensationFilmProps,
    Re_delta: number,
    L: number,
  ): number {
    if (!(Re_delta > 0) || !(L > 0)) return 0;
    const { waveFree } = CONDENSATION;
    const Nu_star = waveFree.coeff * Math.pow(Re_delta, waveFree.reExponent);
    return CondensationModifiedNu.toLengthNu(Nu_star, film, L);
  },

  /**
   * Kutateladze wavy-laminar film (Incropera §10.8 Eq. 10.39).
   * Nu* = Re_δ / (1.08·Re_δ^1.22 − 5.2); 30 < Re_δ ≤ 1800.
   * Returned as Nu_L = hL/k.
   */
  kutateladzeCondensation(film: CondensationFilmProps, Re_delta: number, L: number): number {
    if (!(Re_delta > 0) || !(L > 0)) return 0;
    const { kutateladze: k } = CONDENSATION;
    const denom = k.denomA * Math.pow(Re_delta, k.denomReExponent) - k.denomB;
    if (denom <= 0) return 0;
    return CondensationModifiedNu.toLengthNu(Re_delta / denom, film, L);
  },

  /**
   * Labuntsov turbulent film (Incropera §10.8 Eq. 10.40).
   * Nu* = Re_δ / [8750 + 58·Pr_l^(-1/2)·(Re_δ^0.75 − 253)]; Re_δ > 1800, Pr_l ≥ 1.
   * Returned as Nu_L = hL/k.
   */
  labuntsovCondensation(film: CondensationFilmProps, Re_delta: number, L: number): number {
    const Pr_l = CondensationFilmReynolds.prandtl(film);
    if (!(Re_delta > 0) || !(Pr_l >= 1) || !(L > 0)) return 0;
    const { labuntsov: lb } = CONDENSATION;
    const denom =
      lb.denomA
      + lb.denomB * Math.pow(Pr_l, lb.prExponent)
        * (Math.pow(Re_delta, lb.reExponent) - lb.reOffset);
    if (denom <= 0) return 0;
    return CondensationModifiedNu.toLengthNu(Re_delta / denom, film, L);
  },

  // ── Other external geometries ──────────────────────────────────────────

  /**
   * Owen (1952) — elliptical cylinder in crossflow
   * Nu = 0.228·Re^0.731·Pr^(1/3)   (simplified from Owen's tabulated data)
   * Source: Owen P.R. (1952) Aero.Quart. 3:230
   */
  ellipticalCylinderOwen(re: number, pr: number): number {
    return 0.228 * Math.pow(re, 0.731) * Math.pow(pr, 1/3);
  },

  /**
   * Yuge (1960) — cone in crossflow
   * Nu ≈ 0.58·Re^0.5·Pr^(1/3)
   * Source: Yuge T. (1960) J.Heat Transfer 82:214; [VDI F6]
   */
  coneYuge(re: number, pr: number): number {
    return 0.58 * Math.pow(re, 0.5) * Math.pow(pr, 1/3);
  },

  // ── Dispatcher ─────────────────────────────────────────────────────────
  /**
   * Route a special-geometry correlation name to its implementation.
   *
   * @param corr   Correlation name (must be in the SPECIAL set).
   * @param re     Reynolds number.
   * @param pr     Prandtl number.
   * @param mu     Dynamic viscosity [Pa·s] at bulk temperature.
   * @param mu_s   Dynamic viscosity [Pa·s] at wall temperature (for viscosity-correction correlations).
   * @param dims   Geometry dimensions object.
   * @param D      Characteristic diameter [m] (pipe or jet nozzle diameter).
   * @param nu_f   Kinematic viscosity [m²/s] — needed by rotating-surface correlations.
   * @param film   Resolved condensation film props (required for condensation correlations).
   * @param L_cond Characteristic length / diameter for condensation [m].
   * @param geo    Flow geometry (plate vs tube condensation coefficient).
   * @param Re_delta Film Reynolds number (Kutateladze / Labuntsov / wave-free Re form).
   */
  compute(
    corr: string,
    re: number,
    pr: number,
    mu: number,
    mu_s: number,
    dims: GeometryDimsDto,
    D: number,
    nu_f: number,
    film?: CondensationFilmProps,
    L_cond = 0,
    geo: FlowGeometry = FlowGeometry.CONDENSATION_VERTICAL_PLATE,
    Re_delta = 0,
  ): number {
    switch (corr) {
      case 'gunn':                     return specialNu.gunn(re, pr, dims.epsilon ?? 0.4);
      case 'wakao_funazkri':           return specialNu.wakaoFunazkri(re, pr);
      case 'whitaker_packed_bed':      return specialNu.whitakerPackedBed(re, pr, dims.epsilon);
      case 'dorfman_disk':             return specialNu.dorfmanDisk(re, pr, dims, nu_f);
      case 'bjorklund_kays':           return specialNu.bjorklundKays(pr, dims, nu_f);
      case 'martin_jet_single':        return specialNu.martinJetSingle(re, pr, dims, D);
      case 'martin_jet_array':         return specialNu.martinJetArray(re, pr, dims, D);
      case 'nusselt_condensation':
        if (!film) throw new Error('nusselt_condensation requires resolved condensation film props');
        return specialNu.nusseltCondensation(film, L_cond, geo);
      case 'nusselt_condensation_sphere_rohsenow': {
        if (!film) throw new Error('nusselt_condensation_sphere_rohsenow requires resolved condensation film props');
        const saved = CONDENSATION.nusseltSphereCoeff;
        return specialNu.nusseltCondensation(
          film, L_cond, FlowGeometry.CONDENSATION_SPHERE,
        ) * (CONDENSATION.nusseltSphereRohsenowCoeff / saved);
      }
      case 'shah_condensation': {
        if (!film) throw new Error('shah_condensation requires resolved condensation film props');
        const Nu = InTubeCondensation.shah(film);
        if (Nu === undefined) throw new Error('shah_condensation could not be formed');
        return Nu;
      }
      case 'jaster_kosky_condensation': {
        if (!film) throw new Error('jaster_kosky_condensation requires resolved condensation film props');
        const Nu = InTubeCondensation.jasterKosky(film);
        if (Nu === undefined) throw new Error('jaster_kosky_condensation could not be formed');
        return Nu;
      }
      case 'nusselt_condensation_wave_free':
        if (!film) throw new Error('nusselt_condensation_wave_free requires resolved condensation film props');
        return specialNu.nusseltCondensationWaveFree(film, Re_delta, L_cond);
      case 'kutateladze_condensation':
        if (!film) throw new Error('kutateladze_condensation requires resolved condensation film props');
        return specialNu.kutateladzeCondensation(film, Re_delta, L_cond);
      case 'labuntsov_condensation':
        if (!film) throw new Error('labuntsov_condensation requires resolved condensation film props');
        return specialNu.labuntsovCondensation(film, Re_delta, L_cond);
      case 'chen_condensation':
        throw new Error(
          'chen_condensation is retired (invalid stub); use labuntsov_condensation or kutateladze_condensation',
        );
      case 'elliptical_cylinder_owen': return specialNu.ellipticalCylinderOwen(re, pr);
      case 'cone_yuge':                return specialNu.coneYuge(re, pr);
      default: throw new Error(`Unknown special correlation: ${corr}`);
    }
  },
};

