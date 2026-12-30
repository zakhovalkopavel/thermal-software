/** Peak heat flux or minimum of film boiling. */
export type BoilingCurveAnchor = {
  T_wall_K: number;
  deltaT_K: number;
  q_W_m2: number;
  h_W_m2K: number;
  method: string;
  /** Method that gave the heat flux. Absent at the start of boiling. */
  fluxMethod?: string;
};
