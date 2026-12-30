import { CopperAlloyThermalService } from '../../../../src/modules/metals/services/copper-alloy-thermal.service';
import { CopperAlloyThermal } from '../../../../src/modules/metals/utils/copper-alloy-thermal';

describe('CopperAlloyThermalService', () => {
  const service = new CopperAlloyThermalService();

  it('lists the four Incropera walls with melting points', () => {
    const list = service.list();
    expect(list.map((item) => item.materialId)).toEqual([
      'commercial_bronze',
      'phosphor_gear_bronze',
      'cartridge_brass',
      'nichrome',
    ]);
    expect(list.find((item) => item.materialId === 'cartridge_brass')?.meltingPoint_K).toBe(1188);
    expect(list.every((item) => item.canComputeDiffusivity)).toBe(true);
  });

  it('returns the printed 300 K cartridge-brass properties', () => {
    expect(CopperAlloyThermal.lambda('cartridge_brass', 300)).toBe(110);
    expect(CopperAlloyThermal.density('cartridge_brass')).toBe(8530);
    expect(CopperAlloyThermal.specificHeat('cartridge_brass', 300)).toBe(380);
  });

  it('clamps a property outside the printed knots', () => {
    expect(CopperAlloyThermal.lambda('cartridge_brass', 50)).toBe(75);
    expect(CopperAlloyThermal.specificHeat('phosphor_gear_bronze', 500)).toBe(355);
  });
});
