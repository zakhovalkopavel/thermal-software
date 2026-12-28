import type { CompoundSelection } from '../../../../materials';
import type { CondensationFilmKey } from './condensation-film-key.type';
import type { FluidMode } from './fluid-mode.type';
import type { HtcFieldKey } from './htc-field-key.type';
import type { HtcRegime } from './htc-regime.type';
import type { FilmBoilingKey } from './film-boiling-key.type';
import type { PoolBoilingKey } from './pool-boiling-key.type';
import type { FlowBoilingKey } from './flow-boiling-key.type';
import type { FluidizedBedKey } from './fluidized-bed-key.type';
import type { TransferSide } from './transfer-side.type';

export type HtcDraft = {
  regime: HtcRegime;
  transferSide: TransferSide;
  geometry: string;
  dims: Record<string, number | null>;
  fluidMode: FluidMode;
  fluid: string;
  /** Catalogue compound for `fluidMode === 'liquid'`. */
  liquidCompound: Extract<CompoundSelection, { source: 'compound' }> | null;
  solutionSolute: string;
  solutionMassPercent: number | null;
  comparisonEnabled: boolean;
  comparisonSolute: string;
  comparisonMassPercent: number | null;
  comparisonTemperature_K: number | null;
  composition: Record<string, number>;
  values: Record<HtcFieldKey, number | null>;
  /** Optional condensation film overrides (hybrid water auto fills the rest). */
  condensation: Record<CondensationFilmKey, number | null>;
  poolBoiling: Record<PoolBoilingKey, number | null>;
  copperCylinder: boolean;
  filmBoiling: Record<FilmBoilingKey, number | null>;
  flowBoiling: Record<FlowBoilingKey, number | null>;
  flowBoilingHorizontal: boolean;
  fluidizedBed: Record<FluidizedBedKey, number | null>;
  /** Empty string = let the backend choose. */
  forceRegime: string;
  /** Empty string = let the backend choose. */
  preferredCorrelation: string;
  isHeating: boolean;
  compareAll: boolean;
  compareKeys: string[];
  surfaceMaterial: string;
  surfaceMaterialKind: '' | 'metal' | 'refractory';
  emissivity: number | null;
  enclosureGeometry: string;
  enclosureDims: Record<string, number | null>;
  enclosureVolume_m3: number | null;
  enclosureArea_m2: number | null;
  /** Empty string = backend default uniform_T. */
  wallCondition: string;
  /** Empty string = backend default. */
  heatedWall: string;
};
