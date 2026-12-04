import type { CondensationFilmInput } from './condensation-film-input.type';

export type DimensionlessInput = {
  geometry: string;
  fluid?: string;
  compoundId?: string;
  phase?: 'gas' | 'liquid';
  composition?: Record<string, number>;
  T_fluid_K?: number;
  T_surface_K?: number;
  P_Pa?: number;
  w_m_s?: number;
  dimensions?: Record<string, number>;
  g_m_s2?: number;
  condensation?: CondensationFilmInput;
  forceRegime?: string;
  preferredCorrelation?: string;
  compareAll?: boolean;
  isHeating?: boolean;
};
