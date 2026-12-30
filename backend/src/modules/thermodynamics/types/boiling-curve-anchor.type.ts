/** Start of boiling, point 1 (peak flux) or point 2 (minimum of film boiling) of the boiling curve. */
export type BoilingCurveAnchor = {
  T_wall_K: number;
  deltaT_K: number;
  q_W_m2: number;
  h_W_m2K: number;
  /** Method that gave the superheat. */
  method: string;
  /** Method that gave the heat flux. Absent at the start of boiling. */
  fluxMethod?: string;
};
