/**
 * Film-condensation coefficients (Incropera §10.7–10.8).
 * `RefKey.Incropera` — Fundamentals of Heat and Mass Transfer.
 */
export const CONDENSATION = {
  /** Vertical plate laminar Nu_L = hL/k prefactor (§10.7) */
  nusseltPlateCoeff: 0.943,
  /** Horizontal tube laminar Nu_D = hD/k prefactor, Incropera (10.46) */
  nusseltTubeCoeff: 0.729,
  /** Sphere laminar Nu_D prefactor, Incropera (10.46) */
  nusseltSphereCoeff: 0.826,
  /** Sphere laminar Nu_D prefactor, RohsenowHartnettCho1998 (14.109) */
  nusseltSphereRohsenowCoeff: 0.815,
  /** Sensible-heat correction: h_fg' = h_fg + factor·Cp_l·ΔT */
  hfgSensibleFactor: 0.68,
  /** Re_δ = 4·Γ/μ_l */
  filmReynoldsFactor: 4,
  /** Wave-free laminar ceiling (Incropera §10.8) */
  waveFreeReMax: 30,
  /** Turbulent onset (Incropera §10.8) */
  turbulentReMin: 1800,
  /** Wave-free modified Nu*: Nu* = coeff · Re_δ^(-1/3) */
  waveFree: {
    coeff: 1.47,
    reExponent: -1 / 3,
  },
  /** Kutateladze wavy laminar: Nu* = Re / (a·Re^b − c) */
  kutateladze: {
    denomA: 1.08,
    denomReExponent: 1.22,
    denomB: 5.2,
  },
  /** Labuntsov turbulent: Nu* = Re / (a + b·Pr^(-1/2)·(Re^c − d)) */
  labuntsov: {
    denomA: 8750,
    denomB: 58,
    prExponent: -0.5,
    reExponent: 0.75,
    reOffset: 253,
  },
} as const;
