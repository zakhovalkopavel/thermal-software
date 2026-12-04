import { RefractoryThermalMaterial } from '../../../../src/modules/refractory/enums/refractory-thermal-material.enum';
import { RefractoryThermalService } from '../../../../src/modules/refractory/services/catalog/refractory-thermal.service';

describe('RefractoryThermalService.getRangeAverage', () => {
  const service = new RefractoryThermalService();

  it('averages λ and notes missing diffusivity', () => {
    const result = service.getRangeAverage({
      material: RefractoryThermalMaterial.CHAMOTTE_SOLID,
      T0_K: 500,
      T1_K: 1200,
    });
    expect(result.lambda_WmK).toBeGreaterThan(0);
    expect(result.notes?.[0]).toMatch(/diffusivity/i);
  });
});
