/**
 * Film-boiling coefficients.
 * Bromley `Incropera2011` (10.8)–(10.11); Isachenko `IsachenkoHeatTransfer` (13.26).
 */
export const FILM_BOILING = {
  bromleyCylinderC: 0.62,
  bromleySphereC: 0.67,
  bromleyLatentFactor: 0.8,
  bromleyRadiationWeight: 0.75,
  isachenkoFreeInterfaceC: 0.943,
  /** Incropera water 1 atm Leidenfrost excess [K]. */
  waterLeidenfrostExcess_K: 120,
} as const;
