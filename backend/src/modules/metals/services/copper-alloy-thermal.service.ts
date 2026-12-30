import { Injectable } from '@nestjs/common';
import { MetalSummaryDto } from '../dto/metal-summary.dto';
import { CopperAlloyThermal } from '../utils/copper-alloy-thermal';

/** Catalogue of Incropera Table A.1 copper-alloy and nichrome walls. */
@Injectable()
export class CopperAlloyThermalService {
  list(): MetalSummaryDto[] {
    return CopperAlloyThermal.list().map((entry) => ({
      materialId: entry.materialId,
      name: entry.name,
      description: entry.description,
      group: 'copper-alloy',
      availableProperties: ['thermalConductivity', 'specificHeat', 'density'],
      hasDonorFill: false,
      canComputeDiffusivity: true,
      meltingPoint_K: entry.meltingPoint_K,
      lambdaRange_K: {
        min: entry.thermalConductivity[0].T_K,
        max: entry.thermalConductivity[entry.thermalConductivity.length - 1].T_K,
      },
    }));
  }
}
