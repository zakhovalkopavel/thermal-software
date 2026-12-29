import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import { switchHtcFluidMode } from './switch-htc-fluid-mode.mapper';
import { switchHtcFluidizedFluid } from './switch-htc-fluidized-fluid.mapper';

describe('htc › switch-fluidized-fluid', () => {
  it('drops gas temperatures when the fluidized bed switches to a liquid', () => {
    const bed = {
      ...switchHtcFluidMode(HTC_DEFAULTS.draft, 'fluidized'),
      values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 300, T_surface_K: 400, w_m_s: 0.3, P_Pa: 101325 },
    };
    const liquid = switchHtcFluidizedFluid(bed, 'liquid');
    expect(liquid.fluidizedFluid).toBe('liquid');
    expect(liquid.values.T_fluid_K).toBeNull();
    expect(liquid.values.T_surface_K).toBeNull();
    expect(liquid.values.P_Pa).toBeNull();
    expect(liquid.values.w_m_s).toBe(HTC_UI.fluidizedLiquidVelocity_m_s);
    expect(liquid.geometry).toBe('fluidized_bed');
    const gas = switchHtcFluidizedFluid(liquid, 'named');
    expect(gas.fluidizedFluid).toBe('named');
    expect(gas.fluid).toBe(HTC_UI.fluidizedNamedFluid);
    expect(gas.values.w_m_s).toBe(HTC_UI.fluidizedVelocity_m_s);
  });
});
