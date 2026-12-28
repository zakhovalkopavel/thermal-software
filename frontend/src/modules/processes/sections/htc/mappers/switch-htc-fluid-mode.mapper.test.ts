import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import { switchHtcFluidMode } from './switch-htc-fluid-mode.mapper';

describe('htc › switch-fluid-mode', () => {
  it('drops mixture temperatures when entering liquid, until a liquid is chosen', () => {
    const draft = switchHtcFluidMode(
      { ...HTC_DEFAULTS.draft, values: { ...HTC_DEFAULTS.draft.values, P_Pa: 200000 } },
      'liquid',
    );
    expect(draft.fluidMode).toBe('liquid');
    expect(draft.values.T_fluid_K).toBeNull();
    expect(draft.values.T_surface_K).toBeNull();
    expect(draft.values.P_Pa).toBeNull();
  });

  it('drops a named-gas temperature when entering liquid', () => {
    const draft = switchHtcFluidMode({ ...HTC_DEFAULTS.draft, fluidMode: 'named', fluid: 'N2' }, 'liquid');
    expect(draft.values.T_fluid_K).toBeNull();
    expect(draft.values.T_surface_K).toBeNull();
  });

  it('keeps liquid temperatures when switching back to a mixture', () => {
    const liquid = {
      ...switchHtcFluidMode(HTC_DEFAULTS.draft, 'liquid'),
      values: {
        ...HTC_DEFAULTS.draft.values,
        T_fluid_K: HTC_UI.solutionBath_K,
        T_surface_K: HTC_UI.solutionSurface_K,
      },
    };
    const mixture = switchHtcFluidMode(liquid, 'mixture');
    expect(mixture.fluidMode).toBe('mixture');
    expect(mixture.values.T_fluid_K).toBe(HTC_UI.solutionBath_K);
  });

  it('still sends a solution onto the vertical plate at bath conditions', () => {
    const draft = switchHtcFluidMode(HTC_DEFAULTS.draft, 'solution');
    expect(draft.fluidMode).toBe('solution');
    expect(draft.geometry).toBe('vertical_plate');
    expect(draft.values.T_fluid_K).toBe(HTC_UI.solutionBath_K);
    expect(draft.values.T_surface_K).toBe(HTC_UI.solutionSurface_K);
    expect(draft.values.w_m_s).toBe(0);
  });
});
