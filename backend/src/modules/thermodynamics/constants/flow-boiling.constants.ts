/**
 * In-tube saturated flow-boiling coefficients.
 * Gungor–Winterton RohsenowHartnettCho1998 (15.248)–(15.249);
 * Kandlikar Table 17.26; liquid Dittus–Boelter (15.230).
 */
export const FLOW_BOILING = {
  dittusCoeff: 0.023,
  dittusReExponent: 0.8,
  dittusPrExponent: 0.4,
  gungorBoCoeff: 3000,
  gungorBoExponent: 0.86,
  gungorQualityCoeff: 1.12,
  gungorQualityExponent: 0.75,
  gungorDensityExponent: 0.41,
  gungorFrLead: 0.1,
  gungorFrSlope: 2,
  kandlikarFrFactor: 25,
  kandlikarFrCutoff: 0.04,
  kandlikarWaterFfl: 1,
  kandlikarConvC1: 1.136,
  kandlikarConvC2: -0.9,
  kandlikarConvC3: 667.2,
  kandlikarNuclC1: 0.6683,
  kandlikarNuclC2: -0.2,
  kandlikarNuclC3: 1058,
  kandlikarC4: 0.7,
  kandlikarC5Horizontal: 0.3,
  coQualityExponent: 0.8,
  coDensityExponent: 0.5,
  qualityFloor: 1e-4,
  qualityCeil: 1 - 1e-4,
} as const;
