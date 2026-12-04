/**
 * Molar exchange of non-CaF₂ fluorides onto the Nakamoto 2009 CaF₂ + free-oxide basis.
 *
 * Per 1 mol of source fluoride (after Bills / Susa O–Ca–F picture):
 *   2 NaF + CaO → Na₂O + CaF₂  ⇒  per NaF: ½ CaO → ½ Na₂O + ½ CaF₂
 *   MgF₂ + CaO → MgO + CaF₂
 *   2 AlF₃ + 3 CaO → Al₂O₃ + 3 CaF₂
 *   2 F + CaO → CaF₂
 */
export const NAKAMOTO_FLUORIDE_EXCHANGE = {
  NaF:  { caF2PerMol: 0.5, caOPerMol: 0.5, oxide: 'Na2O',  oxidePerMol: 0.5 },
  KF:   { caF2PerMol: 0.5, caOPerMol: 0.5, oxide: 'K2O',   oxidePerMol: 0.5 },
  LiF:  { caF2PerMol: 0.5, caOPerMol: 0.5, oxide: 'Li2O',  oxidePerMol: 0.5 },
  MgF2: { caF2PerMol: 1.0, caOPerMol: 1.0, oxide: 'MgO',   oxidePerMol: 1.0 },
  AlF3: { caF2PerMol: 1.5, caOPerMol: 1.5, oxide: 'Al2O3', oxidePerMol: 0.5 },
  F:    { caF2PerMol: 0.5, caOPerMol: 0.5, oxide: null,    oxidePerMol: 0 },
} as const;

/** Fluoride keys that participate in the exchange (CaF₂ is kept as-is). */
export const NAKAMOTO_EXCHANGE_FLUORIDE_KEYS = Object.keys(
  NAKAMOTO_FLUORIDE_EXCHANGE,
) as (keyof typeof NAKAMOTO_FLUORIDE_EXCHANGE)[];
