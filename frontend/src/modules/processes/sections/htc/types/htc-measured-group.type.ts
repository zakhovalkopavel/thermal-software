/** Measured points of one source on one surface. */
export type HtcMeasuredGroup = {
  name: string;
  /** The wall is the wall of the curve. */
  sameWall: boolean;
  points: Array<{ deltaT_K: number; q_W_m2: number; h_W_m2K: number }>;
};
