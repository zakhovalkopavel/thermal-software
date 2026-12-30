/** Pressure, bath and wall that a boiling curve and its measured points share. */
export type HtcCurveCondition = {
  key: string;
  label: string;
  P_Pa: number;
  subcooling_K: number;
  wall?: string;
  wallCompoundId?: string;
  oxidized: boolean;
  diameter_m?: number;
  points: number;
};
