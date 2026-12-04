import { BadRequestException, Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { RangeSampleGrid } from '../../../common/utils/range-sample-grid';
import { METAL_RANGE_AVERAGE } from '../constants/metal-range-average.constants';
import { MetalRangeAverageQueryDto } from '../dto/metal-range-average-query.dto';
import { MetalRangeAverageResultDto } from '../dto/metal-range-average-result.dto';
import { MetalMaterial } from '../enums/metal-material.enum';
import { MetalDataset } from '../utils/metal-dataset';
import { SteelDiffusivityEligibility } from '../utils/steel-diffusivity-eligibility';
import { MetalThermalService } from './metal-thermal.service';

/**
 * Average λ / Cp / ρ over a temperature window for process material lookup.
 * Cp and ρ fall back to table values at standard T, then to shared carbon-steel
 * standards for eligible families when ASM omits density (or poly lacks Cp).
 */
@Injectable()
export class MetalRangeAverageService {
  constructor(private readonly metalThermal: MetalThermalService) {}

  getRangeAverage(dto: MetalRangeAverageQueryDto): MetalRangeAverageResultDto {
    const T_lo_K = Math.min(dto.T0_K, dto.T1_K);
    const T_hi_K = Math.max(dto.T0_K, dto.T1_K);
    const family = this.resolveFamily(dto.material);
    const samples = RangeSampleGrid.temperatures_K(
      T_lo_K,
      T_hi_K,
      METAL_RANGE_AVERAGE.SAMPLE_COUNT,
    );
    const notes: string[] = [];
    const lambdas: number[] = [];
    const cps: number[] = [];
    const densities: number[] = [];

    for (const T_K of samples) {
      try {
        lambdas.push(this.metalThermal.lambda(dto.material, T_K));
      } catch {
        // outside λ domain — skip
      }
      try {
        cps.push(this.metalThermal.specificHeat(dto.material, T_K));
      } catch {
        // try fallbacks below
      }
      try {
        densities.push(this.metalThermal.density(dto.material, T_K));
      } catch {
        // try fallbacks below
      }
    }

    const lambda_WmK = RangeSampleGrid.mean(lambdas);
    if (lambda_WmK === undefined) {
      throw new BadRequestException(
        `No λ samples in [${T_lo_K}, ${T_hi_K}] K for metal material: ${dto.material}`,
      );
    }

    const result: MetalRangeAverageResultDto = {
      material: dto.material,
      T_lo_K,
      T_hi_K,
      lambda_WmK,
    };

    const specificHeat_JkgK = this.resolveProperty(
      RangeSampleGrid.mean(cps),
      () => this.metalThermal.specificHeat(dto.material, STANDARD_CONDITIONS.TEMPERATURE_K),
      SteelDiffusivityEligibility.standardSpecificHeat_JkgK(family),
      notes,
      'Cp',
      family,
    );
    if (specificHeat_JkgK !== undefined) {
      result.specificHeat_JkgK = specificHeat_JkgK;
    }

    const density_kgm3 = this.resolveProperty(
      RangeSampleGrid.mean(densities),
      () => this.metalThermal.density(dto.material, STANDARD_CONDITIONS.TEMPERATURE_K),
      SteelDiffusivityEligibility.standardDensity_kgm3(family),
      notes,
      'Density',
      family,
    );
    if (density_kgm3 !== undefined) {
      result.density_kgm3 = density_kgm3;
    }

    if (
      specificHeat_JkgK !== undefined
      && specificHeat_JkgK > 0
      && density_kgm3 !== undefined
      && density_kgm3 > 0
    ) {
      result.thermalDiffusivity_m2s = lambda_WmK / (density_kgm3 * specificHeat_JkgK);
    } else {
      notes.push('Thermal diffusivity omitted (need ρ and Cp)');
    }

    if (notes.length) result.notes = notes;
    return result;
  }

  private resolveFamily(materialId: string): string | undefined {
    if (materialId === MetalMaterial.MILD_STEEL) return 'carbon';
    if (materialId === MetalMaterial.AISI_304) return 'stainless';
    return MetalDataset.loadIndex().materials[materialId]?.family ?? undefined;
  }

  private resolveProperty(
    inRange: number | undefined,
    atStandardT: () => number,
    familyStandard: number | undefined,
    notes: string[],
    label: string,
    family: string | undefined,
  ): number | undefined {
    if (inRange !== undefined) return inRange;
    try {
      const value = atStandardT();
      notes.push(
        `${label} unavailable over this range; using table at T = ${STANDARD_CONDITIONS.TEMPERATURE_K} K`,
      );
      return value;
    } catch {
      if (familyStandard !== undefined) {
        const unit = label === 'Density' ? 'kg/m³' : 'J/(kg·K)';
        notes.push(
          `${label} not published for family '${family}'; using shared carbon/low-alloy `
            + `standard ${familyStandard} ${unit}`,
        );
        return familyStandard;
      }
      notes.push(`${label} unavailable (no in-range, table, or family standard)`);
      return undefined;
    }
  }
}
