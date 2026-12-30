/** One measured point. Fields the source does not give are absent. */
export type HtcDataPoint = {
  wallSuperheatK?: number;
  wallSuperheatKRange?: [number, number];
  wallTemperatureK?: number;
  heatFlux_W_m2?: number;
  heatFlux_W_m2Range?: [number, number];
  alpha_W_m2K?: number;
  pressurePa?: number;
  bulkSubcoolingK?: number;
  velocity_m_s?: number;
  wall?: string;
  /** Names of the fields calculated from the others. */
  derived?: string[];
};
