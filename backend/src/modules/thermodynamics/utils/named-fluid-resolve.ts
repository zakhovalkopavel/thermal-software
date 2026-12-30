import { BadRequestException } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CompoundValue } from '../../../common/thermal/types/compound-value.type';
import { CompoundValueBuilder } from '../../../common/thermal/utils/compound-data';
import { FluidPhase } from '../enums';
import { FluidBaseInputDto } from '../dto/fluid/fluid-base-input.dto';
import { KnownFluids } from './known-fluids';
import { LiquidFluidResolve } from './liquid-fluid-resolve';

/**
 * Resolve a pure named fluid from flat DTO fields (registry / catalogue / liquid phase).
 * Stateless — no DI. Solids are not resolved here.
 */
export class NamedFluidResolve {
  /**
   * Liquid / gas catalogue or registry compound.
   * Returns null for composition / gas_mix paths.
   */
  static named(
    dto: FluidBaseInputDto,
  ): { compound: CompoundValue; label: string } | null {
    if (dto.phase === FluidPhase.Liquid) {
      if (LiquidFluidResolve.hasComposition(dto.composition)) {
        throw new BadRequestException('Liquid phase does not support composition mixtures');
      }
      const named = LiquidFluidResolve.compound(dto.fluid, dto.compoundId);
      if (dto.T_fluid_K) {
        LiquidFluidResolve.assertWindow(
          named.label,
          dto.T_fluid_K,
          dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
        );
      }
      return named;
    }
    if (dto.compoundId) {
      if (dto.fluid && dto.fluid !== 'gas_mix') {
        throw new BadRequestException('Provide either fluid or compoundId, not both');
      }
      try {
        return { compound: CompoundValueBuilder.fromId(dto.compoundId), label: dto.compoundId };
      } catch (error) {
        throw new BadRequestException((error as Error).message);
      }
    }
    const fluid = KnownFluids.normalize(dto.fluid);
    if (fluid && fluid !== 'gas_mix') {
      const compound = FLUID_REGISTRY[fluid];
      if (!compound) throw new BadRequestException(`Unknown fluid: ${fluid}`);
      return { compound, label: fluid };
    }
    return null;
  }

  /** Skip composition conflict checks for liquid catalogue paths. */
  static skipsCompositionConflict(phase?: FluidPhase): boolean {
    return phase === FluidPhase.Liquid;
  }
}
