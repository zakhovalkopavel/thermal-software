import type { HtcDraft } from '../types/htc-draft.type';

/** True when the HTC request resolves a liquid, including a liquid-fluidized bed. */
export function htcUsesLiquid(draft: HtcDraft): boolean {
  return draft.fluidMode === 'liquid'
    || (draft.fluidMode === 'fluidized' && draft.fluidizedFluid === 'liquid');
}
