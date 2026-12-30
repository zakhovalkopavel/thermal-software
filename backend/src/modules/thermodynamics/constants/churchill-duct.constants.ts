/**
 * Churchill all-regime duct Nu. RohsenowHartnettCho1998 (5.98)–(5.101).
 * Friction uses ChurchillPipeFriction, not the Table 5.9 print.
 */
export const CHURCHILL_DUCT = {
  blendExp: 10,
  innerExp: 2,
  braceExp: -5,
  reCrit: 2200,
  blendScale: 365,
  nuT: 3.657,
  nuH: 4.364,
  turbPrefactor: 0.079,
  prExp: 0.8,
  prDenomExp: 5 / 6,
  nu0T: 4.8,
  nu0H: 6.3,
} as const;
