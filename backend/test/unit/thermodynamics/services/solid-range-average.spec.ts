import { BadRequestException } from '@nestjs/common';
import { SolidPropertyService } from '../../../../src/modules/thermodynamics/services/solid-property.service';

describe('SolidPropertyService.getRangeAverage', () => {
  const service = new SolidPropertyService();

  it('averages aluminum λ and returns diffusivity when ρ and Cp exist', () => {
    const result = service.getRangeAverage({
      compoundId: 'aluminum',
      T0_K: 300,
      T1_K: 800,
    });
    expect(result.compoundId).toBe('aluminum');
    expect(result.T_lo_K).toBe(300);
    expect(result.T_hi_K).toBe(800);
    expect(result.lambda_WmK).toBeGreaterThan(100);
    expect(result.specificHeat_JkgK).toBeGreaterThan(0);
    expect(result.density_kgm3).toBeGreaterThan(2000);
    expect(result.thermalDiffusivity_m2s).toBeGreaterThan(0);
  });

  it('averages magnesium oxide λ', () => {
    const result = service.getRangeAverage({
      compoundId: 'magnesium_oxide',
      T0_K: 400,
      T1_K: 900,
    });
    expect(result.lambda_WmK).toBeGreaterThan(0);
  });

  it('rejects compounds without solid λ', () => {
    expect(() =>
      service.getRangeAverage({
        compoundId: 'aluminium_oxide',
        T0_K: 400,
        T1_K: 900,
      }),
    ).toThrow(BadRequestException);
  });
});
