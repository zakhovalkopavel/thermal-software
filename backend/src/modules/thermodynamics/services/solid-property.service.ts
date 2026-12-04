import { BadRequestException, Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { CompoundSolidDensity } from '../../../common/thermal/utils/compound-data';
import { SolidPropertyInputDto } from '../dto/solid/solid-property-input.dto';
import { SolidCpResultDto } from '../dto/solid/solid-cp-result.dto';
import { SolidThermalConductivityResultDto } from '../dto/solid/solid-thermal-conductivity-result.dto';
import { SolidRangeAverageInputDto } from '../dto/solid/solid-range-average-input.dto';
import { SolidRangeAverageResultDto } from '../dto/solid/solid-range-average-result.dto';
import { SolidCompoundResolve } from '../utils/solid-compound-resolve';

/**
 * SolidPropertyService — orchestration for /thermodynamics/solid/*.
 * Separate from fluid APIs: solids are not fluids (no Pr, μ, fluid density).
 */
@Injectable()
export class SolidPropertyService {
  getCp(dto: SolidPropertyInputDto): SolidCpResultDto {
    const T = this.requireT(dto.T_K);
    const { compound, compoundId } = SolidCompoundResolve.fromId(dto.compoundId);
    const cpR = new CompoundPropertyResolver(compound).heatCapacityResult(T);
    return {
      Cp_J_kgK: cpR.value / compound.Mr,
      molecularWeight_kg_mol: compound.Mr,
      compoundId,
      T_K: T,
      validity: cpR.validity,
    };
  }

  getThermalConductivity(dto: SolidPropertyInputDto): SolidThermalConductivityResultDto {
    const T = this.requireT(dto.T_K);
    const { compound, compoundId } = SolidCompoundResolve.fromId(dto.compoundId);
    if (!compound.thermalConductivity?.values.length) {
      throw new BadRequestException(
        `Solid thermal conductivity is not available for compound '${compoundId}'`,
      );
    }
    const lamR = new CompoundPropertyResolver(compound).thermalConductivityResult(T);
    if (!Number.isFinite(lamR.value)) {
      throw new BadRequestException(
        `Solid thermal conductivity could not be evaluated for compound '${compoundId}'`,
      );
    }
    return {
      lambda: lamR.value,
      compoundId,
      T_K: T,
      validity: lamR.validity,
    };
  }

  /**
   * Average solid λ (and optional Cp / ρ → a) over [T0_K, T1_K]
   * for process material lookup (e.g. thermal distribution).
   */
  getRangeAverage(dto: SolidRangeAverageInputDto): SolidRangeAverageResultDto {
    const T0 = this.requireT(dto.T0_K);
    const T1 = this.requireT(dto.T1_K);
    const T_lo_K = Math.min(T0, T1);
    const T_hi_K = Math.max(T0, T1);
    const { compound, compoundId } = SolidCompoundResolve.fromId(dto.compoundId);
    if (!compound.thermalConductivity?.values.length) {
      throw new BadRequestException(
        `Solid thermal conductivity is not available for compound '${compoundId}'`,
      );
    }

    const resolver = new CompoundPropertyResolver(compound);
    const lamR = resolver.thermalConductivityAverageResult(T_lo_K, T_hi_K);
    if (!Number.isFinite(lamR.value)) {
      throw new BadRequestException(
        `Solid thermal conductivity could not be averaged for compound '${compoundId}'`,
      );
    }

    const notes: string[] = [];
    const result: SolidRangeAverageResultDto = {
      compoundId,
      T_lo_K,
      T_hi_K,
      lambda_WmK: lamR.value,
    };

    try {
      const cpR = resolver.heatCapacityAverageResult(T_lo_K, T_hi_K);
      if (Number.isFinite(cpR.value) && compound.Mr > 0) {
        result.specificHeat_JkgK = cpR.value / compound.Mr;
      }
    } catch {
      // fall through to standard reference Cp
    }
    if (result.specificHeat_JkgK === undefined) {
      try {
        const T_std = STANDARD_CONDITIONS.THERMOCHEMICAL_REFERENCE_TEMPERATURE_K;
        const cpStd = resolver.heatCapacityResult(T_std);
        if (Number.isFinite(cpStd.value) && compound.Mr > 0) {
          result.specificHeat_JkgK = cpStd.value / compound.Mr;
          notes.push(`Cp unavailable over this range; using standard T = ${T_std} K`);
        }
      } catch {
        notes.push('Cp unavailable (no in-range or standard value)');
      }
    }

    const density = CompoundSolidDensity.kgPerM3(compoundId);
    if (density !== undefined && density > 0) {
      result.density_kgm3 = density;
    } else {
      notes.push('Solid density not published (standard absent)');
    }

    if (
      result.specificHeat_JkgK !== undefined
      && result.specificHeat_JkgK > 0
      && result.density_kgm3 !== undefined
      && result.density_kgm3 > 0
    ) {
      result.thermalDiffusivity_m2s =
        result.lambda_WmK / (result.density_kgm3 * result.specificHeat_JkgK);
    } else if (!notes.some((n) => n.includes('diffusivity'))) {
      notes.push('Thermal diffusivity omitted (need ρ and Cp)');
    }

    if (notes.length) result.notes = notes;
    return result;
  }

  private requireT(T: number): number {
    if (T === undefined || T === null) {
      throw new BadRequestException('T_K is required');
    }
    if (T <= 0) {
      throw new BadRequestException('T_K must be > 0 K');
    }
    return T;
  }
}
