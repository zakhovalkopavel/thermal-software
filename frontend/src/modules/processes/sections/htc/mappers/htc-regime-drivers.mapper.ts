import type { HtcDraft } from '../types/htc-draft.type';

/** True when a medium or surface-state change should reopen regime prediction. */
export function htcRegimeDriversChanged(previous: HtcDraft, next: HtcDraft): boolean {
  return (
    previous.fluidMode !== next.fluidMode
    || previous.fluid !== next.fluid
    || previous.liquidCompound?.id !== next.liquidCompound?.id
    || previous.solutionSolute !== next.solutionSolute
    || previous.solutionMassPercent !== next.solutionMassPercent
    || previous.values.T_fluid_K !== next.values.T_fluid_K
    || previous.values.T_surface_K !== next.values.T_surface_K
    || previous.values.P_Pa !== next.values.P_Pa
    || previous.composition !== next.composition
  );
}
