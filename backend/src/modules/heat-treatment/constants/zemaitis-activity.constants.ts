/**
 * Shared constants for Zemaitis 1986 single-salt activity models.
 * Sources: docs/algorithms/zemaitis/.
 */
export const ZEMAITIS_ACTIVITY = {
  /** Prefer `SOLUTION_DATA_MODEL.ZEMAITIS_1986` for new call sites. */
  MODEL_ID: 'zemaitis-1986',
  REF_TEMPERATURE_C: 25,
  REF_TEMPERATURE_K: 298.15,
  /** Water molar mass used in (2.30) / Chen mole fractions (pdf 264). */
  WATER_MOLAR_MASS_G_MOL: 18.02,
  /** Meissner (4.48)/(4.50) water-mole constant. */
  MEISSNER_WATER_MOLES: 55.51,
  /** Bromley Debye–Hückel A(t) polynomial, t in °C (8.44). */
  BROMLEY_A0: 0.49192,
  BROMLEY_A1: 0.71445e-3,
  BROMLEY_A2: 0.21063e-5,
  BROMLEY_A3: 0.11776e-7,
  BROMLEY_SOFT_B0: 0.06,
  BROMLEY_SOFT_B1: 0.6,
  BROMLEY_SOFT_A: 1.5,
  /** Meissner (4.46). */
  MEISSNER_DH: 0.5107,
  MEISSNER_B0: 0.75,
  MEISSNER_B1: 0.065,
  MEISSNER_C0: 0.055,
  MEISSNER_C_EXP: 0.023,
  MEISSNER_I_SCALE: 0.1,
  /** Meissner q(t) (4.96). */
  MEISSNER_Q_T_SLOPE: 0.0027,
  /** Meissner Γ(t) from Γ(25) (4.94). */
  MEISSNER_GAMMA_T_A: 1.125,
  MEISSNER_GAMMA_T_B: 0.005,
  MEISSNER_GAMMA_T_C: 0.125,
  /** Common-log factor in Bromley osmotic (5.51). */
  BROMLEY_LOG10_E: 2.303,
  MEISSNER_REF_A: 0.41,
  MEISSNER_REF_B: 0.039,
  MEISSNER_REF_I_EXP: 0.92,
  /** Pitzer. */
  PITZER_B: 1.2,
  PITZER_ALPHA: 2.0,
  PITZER_ALPHA1_2_2: 1.4,
  PITZER_ALPHA2_2_2: 12.0,
  /** Chen. */
  CHEN_ALPHA: 0.2,
  CHEN_RHO: 14.9,
  /** Chen A_φ(T) (4.100), T in K. */
  CHEN_APH_C0: -61.44534,
  CHEN_APH_C1: 2.864468,
  CHEN_APH_C2: 183.5379,
  CHEN_APH_C3: -0.6820223,
  CHEN_APH_C4: 0.0007875695,
  CHEN_APH_C5: 58.95788,
  CHEN_APH_T0: 273.15,
} as const;
