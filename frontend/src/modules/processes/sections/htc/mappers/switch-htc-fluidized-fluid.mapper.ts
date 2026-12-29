import { HTC_UI } from '../constants/htc-ui.constants';
import type { FluidizedFluid } from '../types/fluidized-fluid.type';
import type { HtcDraft } from '../types/htc-draft.type';

/** Switch the fluidized-bed tab between a named gas and a liquid. */
export function switchHtcFluidizedFluid(draft: HtcDraft, fluid: FluidizedFluid): HtcDraft {
  if (fluid === draft.fluidizedFluid) return draft;
  if (fluid === 'liquid') {
    return {
      ...draft,
      fluidizedFluid: 'liquid',
      preferredCorrelation: '',
      values: {
        ...draft.values,
        T_fluid_K: null,
        T_surface_K: null,
        P_Pa: null,
        w_m_s: HTC_UI.fluidizedLiquidVelocity_m_s,
      },
    };
  }
  return {
    ...draft,
    fluidizedFluid: 'named',
    fluid: draft.fluid || HTC_UI.fluidizedNamedFluid,
    preferredCorrelation: '',
    values: {
      ...draft.values,
      w_m_s: HTC_UI.fluidizedVelocity_m_s,
    },
  };
}
