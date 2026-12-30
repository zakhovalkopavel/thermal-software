import type { HtcDraft } from '../types/htc-draft.type';

/** True when the HTC request uses a named gas, including a gas-fluidized bed. */
export function htcUsesNamedGas(draft: HtcDraft): boolean {
  return draft.fluidMode === 'named'
    || (draft.fluidMode === 'fluidized' && draft.fluidizedFluid === 'named');
}
