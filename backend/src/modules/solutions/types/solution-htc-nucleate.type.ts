/** Nucleate coefficient and optional Kobasko duration. */
export type SolutionHtcNucleate = {
  alpha_W_m2K: number | null;
  Nu: number | null;
  capillaryLength_m: number | null;
  duration_s: number | null;
  correlation?: string;
  message?: string;
};
