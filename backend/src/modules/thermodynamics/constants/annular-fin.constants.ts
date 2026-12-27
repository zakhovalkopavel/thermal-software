/**
 * Rectangular annular-fin efficiency.
 * Incropera2011 (3.96), printed pp. 167–168. Convecting tip uses r₂c = r₂ + t/2.
 */
export const ANNULAR_FIN = {
  tipHalfThickness: 0.5,
  bothFaces: 2,
  efficiencyMax: 1,
} as const;
