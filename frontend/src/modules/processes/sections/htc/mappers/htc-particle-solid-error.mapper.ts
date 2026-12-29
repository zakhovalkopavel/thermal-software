import type { CompoundSolidBounds } from '../../../../materials/types/compound-solid-bounds.type';
import type { HtcDraft } from '../types/htc-draft.type';
import { htcSolidCoversTemperature } from './htc-solid-covers-temperature.mapper';

/** User-facing refusal when the fluidized-bed particle is missing or not solid at T. */
export function htcParticleSolidError(
  draft: HtcDraft,
  bounds: CompoundSolidBounds | undefined,
): string | null {
  if (draft.fluidMode !== 'fluidized') return null;
  if (!draft.particleCompound) return 'Select a particle material.';
  if (!htcSolidCoversTemperature(bounds, draft.values.T_fluid_K)) {
    return 'Particle is not solid at the fluid temperature.';
  }
  return null;
}
