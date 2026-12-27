import { BadRequestException, Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';
import { CompoundFluidPropsService } from './compound-fluid-props.service';
import { NamedFluidResolve } from '../utils/named-fluid-resolve';

/** Resolves gas and particle props for Molerus fluidized-bed Nu. */
@Injectable()
export class FluidizedBedFilmService {
  constructor(private readonly compoundFluidProps: CompoundFluidPropsService) {}

  resolve(dto: DimensionlessInputDto): FluidizedBedProps {
    const bed = dto.fluidizedBed ?? {};
    const d_p = dto.dimensions?.a;
    const rho_p = bed.rho_p;
    const Cp_p = bed.Cp_p;
    const lambda_p = bed.lambda_p;
    const alpha_mf = bed.alpha_mf ?? dto.dimensions?.epsilon;
    const U_mf = bed.U_mf_m_s;
    const U = dto.w_m_s;
    if (!(d_p !== undefined && d_p > 0) || !(rho_p !== undefined && rho_p > 0)
      || !(Cp_p !== undefined && Cp_p > 0) || !(lambda_p !== undefined && lambda_p > 0)
      || !(alpha_mf !== undefined && alpha_mf > 0 && alpha_mf < 1)
      || !(U_mf !== undefined && U_mf > 0) || !(U !== undefined && U > U_mf)) {
      throw new BadRequestException(
        'Fluidized bed requires dimensions.a, w_m_s > U_mf, and fluidizedBed rho_p, Cp_p, lambda_p, alpha_mf, U_mf_m_s.',
      );
    }
    const T = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const P = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    if (!dto.fluid && !dto.compoundId) {
      throw new BadRequestException('Fluidized bed requires a named gas fluid or compoundId.');
    }
    const named = dto.compoundId
      ? NamedFluidResolve.named({ compoundId: dto.compoundId, T_fluid_K: T, P_Pa: P })
      : NamedFluidResolve.named({ fluid: dto.fluid, T_fluid_K: T, P_Pa: P });
    if (!named) {
      throw new BadRequestException('Fluidized bed requires a named gas fluid or compoundId.');
    }
    const gas = this.compoundFluidProps.resolve(named.compound, T, P);
    if (!(gas.rho_kg_m3 > 0) || !(gas.mu_Pa_s > 0) || !(gas.lambda > 0) || !(gas.Cp_J_kgK > 0)) {
      throw new BadRequestException('Fluidized-bed gas properties could not be resolved.');
    }
    return {
      d_p_m: d_p,
      rho_g: gas.rho_kg_m3,
      mu_g: gas.mu_Pa_s,
      lambda_g: gas.lambda,
      Cp_g: gas.Cp_J_kgK,
      rho_p,
      Cp_p,
      lambda_p,
      alpha_mf,
      U_m_s: U,
      U_mf_m_s: U_mf,
      g_m_s2: dto.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
    };
  }
}
