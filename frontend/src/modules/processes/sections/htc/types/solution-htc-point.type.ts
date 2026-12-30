export type SolutionHtcPoint = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  T_surface_K: number;
  flag: string;
  message?: string;
  h_W_m2K: number | null;
  Nu: number | null;
  Pr: number | null;
  Gr: number | null;
  Ra: number | null;
  beta_1_K: number | null;
  density_kg_m3: number | null;
  viscosity_Pa_s: number | null;
  thermalConductivity_W_mK: number | null;
  heatCapacity_J_kgK: number | null;
  correlation: string | null;
  nucleate: {
    alpha_W_m2K: number | null;
    Nu: number | null;
    capillaryLength_m: number | null;
    duration_s: number | null;
    correlation?: string;
    message?: string;
  } | null;
};
