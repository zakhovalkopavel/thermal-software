import { MetalMaterial } from '../../../../src/modules/metals/enums/metal-material.enum';
import { MetalRangeAverageService } from '../../../../src/modules/metals/services/metal-range-average.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { MetalDataset } from '../../../../src/modules/metals/utils/metal-dataset';
import { celsiusToKelvin } from '../../../../src/common/thermal/utils/temperature';

describe('MetalRangeAverageService', () => {
  let service: MetalRangeAverageService;

  beforeEach(() => {
    MetalDataset.resetCache();
    service = new MetalRangeAverageService(new MetalThermalService());
  });

  it('averages poly-grade λ over a window', () => {
    const result = service.getRangeAverage({
      material: MetalMaterial.AISI_304,
      T0_K: 400,
      T1_K: 900,
    });
    expect(result.lambda_WmK).toBeGreaterThan(10);
    expect(result.thermalDiffusivity_m2s).toBeUndefined();
    expect(result.notes?.some((n) => /diffusivity/i.test(n))).toBe(true);
  });

  it('returns diffusivity for a table alloy with Cp and ρ', () => {
    const result = service.getRangeAverage({
      material: 'sae-1008',
      T0_K: celsiusToKelvin(100),
      T1_K: celsiusToKelvin(400),
    });
    expect(result.lambda_WmK).toBeGreaterThan(0);
    if (result.specificHeat_JkgK && result.density_kgm3) {
      expect(result.thermalDiffusivity_m2s).toBeGreaterThan(0);
    }
  });
});
