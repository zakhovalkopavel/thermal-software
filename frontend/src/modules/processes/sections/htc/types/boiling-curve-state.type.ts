export type BoilingCurveState = {
  T_wall_K: number;
  q_W_m2: number;
  h_W_m2K: number;
  regime: 'convection' | 'nucleate' | 'transition' | 'film';
};
