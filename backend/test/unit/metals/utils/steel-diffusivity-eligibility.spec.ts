import { SteelDiffusivityEligibility } from '../../../../src/modules/metals/utils/steel-diffusivity-eligibility';

describe('SteelDiffusivityEligibility', () => {
  it('allows shared ρ/Cp for carbon and low-alloy families only', () => {
    expect(SteelDiffusivityEligibility.allowsStandardProperties('carbon')).toBe(true);
    expect(SteelDiffusivityEligibility.allowsStandardProperties('low-alloy')).toBe(true);
    expect(SteelDiffusivityEligibility.allowsStandardProperties('stainless')).toBe(false);
    expect(SteelDiffusivityEligibility.allowsStandardProperties('tool')).toBe(false);
  });

  it('lists carbon steels with λ+Cp even when density is unpublished', () => {
    expect(
      SteelDiffusivityEligibility.canCompute(
        ['thermalConductivity', 'specificHeat'],
        'carbon',
      ),
    ).toBe(true);
    expect(
      SteelDiffusivityEligibility.canCompute(
        ['thermalConductivity', 'specificHeat'],
        'stainless',
      ),
    ).toBe(false);
  });
});
