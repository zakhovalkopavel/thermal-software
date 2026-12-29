import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { HTC_PARTICLE_MATERIALS } from '../constants/htc-particle-materials.constants';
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

  it('opens the fluidized-bed tab with air, no chosen velocity and quartz', () => {
    const draft = switchHtcFluidMode(HTC_DEFAULTS.draft, 'fluidized');
    expect(draft.fluidMode).toBe('fluidized');
    expect(draft.fluidizedFluid).toBe('named');
    expect(draft.fluid).toBe(HTC_UI.fluidizedNamedFluid);
    expect(draft.geometry).toBe('fluidized_bed');
    expect(draft.dims.a).toBe(HTC_UI.fluidizedParticleDiameter_m);
    expect(draft.values.w_m_s).toBeNull();
    expect(draft.particleCompound?.id).toBe(HTC_PARTICLE_MATERIALS.defaultId);
  });

  it('keeps a chosen liquid when entering the fluidized-bed tab', () => {
    const liquid = {
      ...switchHtcFluidMode(HTC_DEFAULTS.draft, 'liquid'),
      liquidCompound: { source: 'compound' as const, id: 'water', label: 'water' },
    };
    const draft = switchHtcFluidMode(liquid, 'fluidized');
    expect(draft.fluidMode).toBe('fluidized');
    expect(draft.fluidizedFluid).toBe('liquid');
    expect(draft.liquidCompound?.id).toBe('water');
    expect(draft.values.w_m_s).toBeNull();
  });

  it('returns from the fluidized-bed tab to the pipe default', () => {
    const bed = switchHtcFluidMode(HTC_DEFAULTS.draft, 'fluidized');
    const named = switchHtcFluidMode(bed, 'named');
    expect(named.fluidMode).toBe('named');
    expect(named.geometry).toBe('pipe_circular');
    expect(named.values.w_m_s).toBe(HTC_DEFAULTS.draft.values.w_m_s);
  });

  it('still sends a solution onto the vertical plate at bath conditions', () => {
    const draft = switchHtcFluidMode(HTC_DEFAULTS.draft, 'solution');
    expect(draft.fluidMode).toBe('solution');
    expect(draft.geometry).toBe('vertical_plate');
    expect(draft.values.T_fluid_K).toBe(293);
    expect(draft.values.T_surface_K).toBe(313);
    expect(draft.values.w_m_s).toBe(0);
  });
});
