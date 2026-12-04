import type { CompoundSelection } from '../../../../materials';
import type { CondensationFilmKey } from './condensation-film-key.type';
import type { FluidMode } from './fluid-mode.type';
import type { HtcFieldKey } from './htc-field-key.type';

export type HtcDraft = {
  geometry: string;
  dims: Record<string, number | null>;
  fluidMode: FluidMode;
  fluid: string;
  /** Catalogue compound for `fluidMode === 'liquid'`. */
  liquidCompound: Extract<CompoundSelection, { source: 'compound' }> | null;
  composition: Record<string, number>;
  values: Record<HtcFieldKey, number | null>;
  /** Optional condensation film overrides (hybrid water auto fills the rest). */
  condensation: Record<CondensationFilmKey, number | null>;
  /** Empty string = let the backend choose. */
  forceRegime: string;
  /** Empty string = let the backend choose. */
  preferredCorrelation: string;
  isHeating: boolean;
  compareAll: boolean;
};
