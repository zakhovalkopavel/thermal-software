/** One fluid of `shared/processed/htc-data/index.json`. */
export type HtcDataIndexEntry = {
  name: string;
  file: string;
  /** Number of sets by kind: boiling-curve, critical-flux, minimum-film, nucleate. */
  sets: Record<string, number>;
  points: number;
};
