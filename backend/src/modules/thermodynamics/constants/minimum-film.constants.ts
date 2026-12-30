/**
 * Minimum-film temperature coefficients used by the Leidenfrost gate and the checks.
 * Berenson `Berenson1961` eq. (40), SI denominators from `Carbajo1985` eq. (19).
 * Henry `PetersonBajorek2002` eq. (2) and `Carbajo1985` eq. (20).
 * Iloeje `IloejePlummerRohsenow1975` eqs. (5)–(6).
 * Groeneveld–Stewart `Carbajo1985` eqs. (46)–(47).
 * Peterson–Bajorek `PetersonBajorek2002` eqs. (6)–(8).
 */
export const MINIMUM_FILM = {
  waterId: 'water',
  berensonPrefactor: 0.127,
  berensonDensityExponent: 2 / 3,
  berensonLengthExponent: 1 / 2,
  berensonViscosityExponent: 1 / 3,
  henryCoeff: 0.42,
  henryExponent: 0.6,
  iloejePrefactor: 0.29,
  iloejeQualityCoeff: 0.295,
  iloejeQualityExponent: 2.45,
  iloejeFluxExponent: 0.49,
  iloejeFluxDivisor: 1e4,
  iloejeFluxMin_lb_hr_ft2: 40000,
  iloejeFluxMax_lb_hr_ft2: 100000,
  /** 1 kg/(m²·s) in lb/(hr·ft²). */
  lbPerHrFt2PerKgM2s: 737.33812,
  groeneveldIntercept_C: 284.7,
  groeneveldPressureSlope: 44.1,
  groeneveldPressureQuad: 3.72,
  groeneveldQualityScale: 1e4,
  groeneveldQualityDenom: 2.82,
  groeneveldQualitySlope: 1.22,
  groeneveldPressureLimit_MPa: 9,
  paPerMPa: 1e6,
  lienhardIntercept: 0.905,
  lienhardSlope: 0.095,
  lienhardExponent: 8,
  petersonPrefactor: 0.095,
  petersonRoughnessExponent: 0.283,
  petersonEffusivityExponent: 0.170,
  petersonJakobExponent: 0.957,
  petersonSmoothPrefactor: 0.239,
  petersonSmoothEffusivityExponent: 0.250,
  petersonSmoothJakobExponent: 0.832,
  petersonReferenceRoughness_um: 1.0,
  petersonPressureMin_Pa: 0.101e6,
  petersonPressureMax_Pa: 3.0e6,
  petersonSubcoolingMax_K: 34,
  berensonWallScanStart_K: 1,
  berensonWallScanStop_K: 800,
  berensonWallScanStep_K: 5,
  waterOnly: 'This minimum-film model was printed for water only.',
  missingProps: 'Properties required by this minimum-film model are missing.',
  noRoot: 'Berenson film-temperature iteration found no root.',
  negativeQuality: 'Iloeje uses a non-negative equilibrium quality.',
  iloejeFluxRange: 'Iloeje confidence is doubtful outside 40 000–100 000 lb/(hr·ft²).',
  petersonRange: 'Peterson–Bajorek data cover 0.101–3.0 MPa and subcooling up to 34 K.',
  groeneveldQualityMap: 'Pool subcooling is mapped to equilibrium quality x = −c_p ΔT_sub / h_fg.',
} as const;
