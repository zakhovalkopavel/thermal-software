import { describe, expect, it } from 'vitest';
import { HTC_UI } from '../constants/htc-ui.constants';
import { htcParticleDiameterM } from './htc-particle-diameter-m.mapper';
import { htcParticleDiameterUm } from './htc-particle-diameter-um.mapper';

describe('htc › particle-diameter units', () => {
  it('shows the default 1 mm particle as 1000 µm', () => {
    expect(htcParticleDiameterUm(HTC_UI.fluidizedParticleDiameter_m)).toBe(1000);
    expect(htcParticleDiameterM(1000)).toBe(HTC_UI.fluidizedParticleDiameter_m);
  });

  it('keeps an empty diameter empty in both units', () => {
    expect(htcParticleDiameterUm(null)).toBeNull();
    expect(htcParticleDiameterM(null)).toBeNull();
  });
});
