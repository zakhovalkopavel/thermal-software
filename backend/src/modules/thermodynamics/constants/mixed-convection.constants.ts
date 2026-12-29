/**
 * Incropera buoyancy gate: Gr/Re² ≪ 0.1 forced, ≫ 10 natural, otherwise mixed.
 * Handbook p. 628, eq. 9.64 notes.
 */
export const MIXED_CONVECTION = {
  forcedMaxGrOverReSquared: 0.1,
  naturalMinGrOverReSquared: 10,
} as const;
