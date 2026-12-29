import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { HTC_PARTICLE_MATERIALS } from '../constants/htc-particle-materials.constants';
import { htcParticleSolidError } from './htc-particle-solid-error.mapper';
import { htcSolidCoversTemperature } from './htc-solid-covers-temperature.mapper';
import { switchHtcFluidMode } from './switch-htc-fluid-mode.mapper';

const quartzBounds = {
  id: HTC_PARTICLE_MATERIALS.defaultId,
  cas: '14808-60-7',
  name: 'quartz (SiO2)',
  formula: 'O2Si',
  displayFormula: 'SiO2',
  capable: true,
  Tmin_K: 100,
  Tmax_K: 1983.15,
  meltingPoint_K: 1983.15,
  decompositionTemperature_K: null,
  estimatedDecompositionTemperature_K: null,
};

describe('htc › particle solid window', () => {
  it('keeps a solid inside its window and refuses a melt', () => {
    expect(htcSolidCoversTemperature(quartzBounds, 1200)).toBe(true);
    expect(htcSolidCoversTemperature(quartzBounds, 2000)).toBe(false);
  });

  it('asks for a particle and refuses a molten preset', () => {
    const bed = switchHtcFluidMode(HTC_DEFAULTS.draft, 'fluidized');
    expect(htcParticleSolidError(bed, quartzBounds)).toBeNull();
    expect(htcParticleSolidError({ ...bed, particleCompound: null }, quartzBounds)).toBe(
      'Select a particle material.',
    );
    expect(
      htcParticleSolidError(
        { ...bed, values: { ...bed.values, T_fluid_K: 2100 } },
        quartzBounds,
      ),
    ).toBe('Particle is not solid at the fluid temperature.');
  });
});
