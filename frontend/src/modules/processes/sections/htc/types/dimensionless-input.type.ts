import type { CondensationFilmInput } from './condensation-film-input.type';
import type { FilmBoilingInput } from './film-boiling-input.type';
import type { PoolBoilingInput } from './pool-boiling-input.type';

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
  poolBoiling?: PoolBoilingInput;
  filmBoiling?: FilmBoilingInput;
  forceRegime?: string;
  preferredCorrelation?: string;
  compareAll?: boolean;
  isHeating?: boolean;
};
