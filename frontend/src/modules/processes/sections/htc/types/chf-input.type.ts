export type ChfInput = {
  geometry: 'large_plate' | 'horizontal_cylinder';
  compoundId?: string;
  fluid?: string;
  phase?: 'liquid';
  T_sat_K?: number;
  P_Pa?: number;
  deltaT_sub_K?: number;
  length_m?: number;
  g_m_s2?: number;
};
