import { BadRequestException } from '@nestjs/common';
import { CompoundValue } from '../../../common/thermal/types/compound-value.type';
import { CompoundLiquidBounds, CompoundLiquidValue } from '../../../common/thermal/utils/compound-data';
import { LIQUID_STATE } from '../constants/liquid-state.constants';
import { KnownFluids } from './known-fluids';

/**
 * Shared liquid-fluid identity → `CompoundValue` for transport / HTC.
 * Stateless — no DI.
 */
export class LiquidFluidResolve {
  /**
   * Build liquid transport compound from `compoundId` or water/H2O alias.
   * Throws `BadRequestException` on invalid liquid identity or missing data.
   */
  static compound(fluid?: string, compoundId?: string): { compound: CompoundValue; label: string } {
    if (fluid === 'gas_mix') {
      throw new BadRequestException('Liquid phase does not support gas_mix');
    }
    if (compoundId && fluid && fluid !== 'gas_mix') {
      throw new BadRequestException('Provide either fluid or compoundId, not both');
    }
    const catalogueId = KnownFluids.liquidCatalogueId(fluid, compoundId);
    if (!catalogueId) {
      throw new BadRequestException(
        'Liquid phase requires compoundId (catalogue id with any liquid Cp/μ/λ/ρ) '
        + 'or fluid water/H2O',
      );
    }
    try {
      return { compound: CompoundLiquidValue.forTransport(catalogueId), label: catalogueId };
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }

  /** True when composition was supplied (unsupported for liquid). */
  static hasComposition(composition?: Record<string, number>): boolean {
    return Boolean(composition && Object.keys(composition).length > 0);
  }

  /**
   * Refuse a liquid request whose (T, P) sits outside the compound liquid window.
   */
  static assertState(
    fluid: string | undefined,
    compoundId: string | undefined,
    T_K: number,
    P_Pa: number,
  ): void {
    const { label } = LiquidFluidResolve.compound(fluid, compoundId);
    LiquidFluidResolve.assertWindow(label, T_K, P_Pa);
  }

  /** Window check for a resolved catalogue id. */
  static assertWindow(id: string, T_K: number, P_Pa: number): void {
    let bounds;
    try {
      bounds = CompoundLiquidBounds.forCompound(id, P_Pa);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
    if (!bounds.capable) {
      throw new BadRequestException(
        bounds.message ?? `${id} has no liquid state at P=${P_Pa} Pa`,
      );
    }
    const slack = LIQUID_STATE.WINDOW_T_SLACK_K;
    const below = bounds.Tmin_K != null && T_K < bounds.Tmin_K - slack;
    const above = bounds.Tmax_K != null && T_K > bounds.Tmax_K + slack;
    if (below || above) {
      throw new BadRequestException(
        `${id} is not liquid at T=${T_K} K and P=${P_Pa} Pa`
        + ` (liquid window ${bounds.Tmin_K ?? '—'}–${bounds.Tmax_K ?? '—'} K)`,
      );
    }
  }
}
