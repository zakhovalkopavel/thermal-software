/** Stored invariant on a confirmed aqueous diagram. */
export type AqueousInvariantPoint = {
  id: string;
  temperature_C: number;
  liquid_wt?: Record<string, number>;
};
