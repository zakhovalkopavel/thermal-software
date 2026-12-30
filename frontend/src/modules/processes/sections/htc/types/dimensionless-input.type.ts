import type { CondensationFilmInput } from './condensation-film-input.type';
import type { FilmBoilingInput } from './film-boiling-input.type';
import type { PoolBoilingInput } from './pool-boiling-input.type';
import type { FlowBoilingInput } from './flow-boiling-input.type';
import type { FluidizedBedInput } from './fluidized-bed-input.type';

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
  flowBoiling?: FlowBoilingInput;
  fluidizedBed?: FluidizedBedInput;
  forceRegime?: string;
  preferredCorrelation?: string;
  compareAll?: boolean;
  compareKeys?: string[];
  transferSide?: 'internal' | 'external';
  surface?: {
    surfaceMaterial?: string;
    surfaceMaterialKind?: 'metal' | 'refractory';
    emissivity?: number;
    surfaceFactorGamma?: number;
  };
  kobasko?: {
    T_initial_K?: number;
    partRadius_m?: number;
    objectGeometry?: string;
    objectDimensions?: Record<string, number>;
  };
  gasRadiation?: {
    bodyGeometry?: string;
    dimensions?: Record<string, number>;
    volume_m3?: number;
    area_m2?: number;
  };
  isHeating?: boolean;
  wallCondition?: string;
  heatedWall?: string;
};
