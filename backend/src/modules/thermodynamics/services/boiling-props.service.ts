import { Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { CompoundLiquidValue, CompoundValueBuilder } from '../../../common/thermal/utils/compound-data';
import { densityExpansion } from '../../solutions/utils/density-expansion.util';
import { LIQUID_EXPANSION } from '../constants/liquid-expansion.constants';
import { LIQUID_FLUID } from '../constants/liquid-fluid.constants';
import { BoilingBathProps } from '../types/boiling-bath-props.type';
import { BoilingVapourProps } from '../types/boiling-vapour-props.type';
import { CompoundFluidPropsService } from './compound-fluid-props.service';

/** Vapour-film and bath properties of a catalogue liquid. A missing property gives no value. */
@Injectable()
export class BoilingPropsService {
  constructor(private readonly fluidProps: CompoundFluidPropsService) {}

  vapour(compoundId: string, T_film_K: number, P_Pa: number): BoilingVapourProps | undefined {
    try {
      const compound = compoundId === LIQUID_FLUID.waterCompoundId && FLUID_REGISTRY.H2O
        ? FLUID_REGISTRY.H2O
        : CompoundValueBuilder.fromId(compoundId);
      const props = this.fluidProps.resolve(compound, T_film_K, P_Pa);
      const vapour: BoilingVapourProps = {
        rho_kg_m3: props.rho_kg_m3,
        mu_Pa_s: props.mu_Pa_s,
        lambda_W_mK: props.lambda,
        cp_J_kgK: props.Cp_J_kgK,
      };
      return BoilingPropsService.complete(vapour) ? vapour : undefined;
    } catch {
      return undefined;
    }
  }

  bath(compoundId: string, T_mean_K: number, P_Pa: number): BoilingBathProps | undefined {
    try {
      const compound = CompoundLiquidValue.forTransport(compoundId);
      const at = (T_K: number) => this.fluidProps.resolve(compound, T_K, P_Pa, true);
      const props = at(T_mean_K);
      const step = LIQUID_EXPANSION.DELTA_T_K;
      const beta = densityExpansion(
        props.rho_kg_m3, at(T_mean_K + step).rho_kg_m3, at(T_mean_K - step).rho_kg_m3, step,
      );
      const bath: BoilingBathProps = {
        rho_kg_m3: props.rho_kg_m3,
        mu_Pa_s: props.mu_Pa_s,
        lambda_W_mK: props.lambda,
        cp_J_kgK: props.Cp_J_kgK,
        beta_1_K: Math.abs(beta ?? Number.NaN),
      };
      return BoilingPropsService.complete(bath) ? bath : undefined;
    } catch {
      return undefined;
    }
  }

  private static complete(props: Record<string, number>): boolean {
    return Object.values(props).every((value) => Number.isFinite(value) && value > 0);
  }
}
