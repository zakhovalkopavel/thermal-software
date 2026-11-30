import { BadRequestException, Injectable } from '@nestjs/common';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { SolidPropertyInputDto } from '../dto/solid/solid-property-input.dto';
import { SolidCpResultDto } from '../dto/solid/solid-cp-result.dto';
import { SolidThermalConductivityResultDto } from '../dto/solid/solid-thermal-conductivity-result.dto';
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
