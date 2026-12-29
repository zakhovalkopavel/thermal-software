import { BadRequestException, Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CompoundSolidBounds, CompoundSolidDensity } from '../../../common/thermal/utils/compound-data';
import { MOLTEN_SALT_FLUIDIZED } from '../constants/molten-salt-fluidized.constants';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FluidizedBedInputDto } from '../dto/dimensionless/fluidized-bed-input.dto';
import { FluidizedBedParticleProps } from '../types/fluidized-bed-particle-props.type';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';
import { CompoundFluidPropsService } from './compound-fluid-props.service';
import { SolidPropertyService } from './solid-property.service';
import { NamedFluidResolve } from '../utils/named-fluid-resolve';
import { VdiM5Fluidization } from '../utils/vdi-m5-fluidization';
import { VdiM5GasFluidizedNusselt } from '../utils/vdi-m5-gas-fluidized-nusselt';

/** Resolves fluid and particle props, limits, and voidage for a fluidized bed. */
@Injectable()
export class FluidizedBedFilmService {
  constructor(
    private readonly compoundFluidProps: CompoundFluidPropsService,
    private readonly solidProps: SolidPropertyService,
  ) {}

  resolve(dto: DimensionlessInputDto): FluidizedBedProps {
    this.assertNotMoltenSalt(dto);
    const liquid = dto.phase === FluidPhase.Liquid;
    const bed = dto.fluidizedBed ?? {};
    const d_p = dto.dimensions?.a;
    const T = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const particle = this.particleProps(bed, T, liquid);
    const rho_p = particle.rho_p;
    const Cp_p = particle.Cp_p;
    const lambda_p = particle.lambda_p;
    const alpha_mf = bed.alpha_mf ?? dto.dimensions?.epsilon;
    const U = dto.w_m_s;
    if (!(d_p !== undefined && d_p > 0) || !(rho_p > 0)
      || !(alpha_mf !== undefined && alpha_mf > 0 && alpha_mf < 1)
      || !(U !== undefined && U > 0)) {
      throw new BadRequestException(
        'Fluidized bed requires dimensions.a, w_m_s, particle density, and fluidizedBed alpha_mf.',
      );
    }
    if (!liquid && !(Cp_p > 0)) {
      throw new BadRequestException(
        'Gas-fluidized bed requires particle heat capacity.',
      );
    }
    const P = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    if (!dto.fluid && !dto.compoundId) {
      throw new BadRequestException('Fluidized bed requires a named fluid or compoundId.');
    }
    const named = dto.compoundId
      ? NamedFluidResolve.named({
        compoundId: dto.compoundId, T_fluid_K: T, P_Pa: P, phase: dto.phase,
      })
      : NamedFluidResolve.named({ fluid: dto.fluid, T_fluid_K: T, P_Pa: P, phase: dto.phase });
    if (!named) {
      throw new BadRequestException('Fluidized bed requires a named fluid or compoundId.');
    }
    const fluid = this.compoundFluidProps.resolve(named.compound, T, P, liquid);
    if (!(fluid.rho_kg_m3 > 0) || !(fluid.mu_Pa_s > 0) || !(fluid.lambda > 0) || !(fluid.Cp_J_kgK > 0)) {
      throw new BadRequestException('Fluidized-bed fluid properties could not be resolved.');
    }
    if (!(rho_p > fluid.rho_kg_m3)) {
      throw new BadRequestException('Fluidized-bed particle density must exceed the fluid density.');
    }
    const g = dto.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2;
    const Ar = VdiM5Fluidization.archimedes(d_p, fluid.rho_kg_m3, rho_p, fluid.mu_Pa_s, g);
    const Re_mf = VdiM5Fluidization.reynoldsMf(Ar, alpha_mf);
    const Re_t = liquid
      ? VdiM5Fluidization.reynoldsT(Ar)
      : VdiM5Fluidization.gasTerminalReynolds(Ar);
    if (Re_t === undefined) {
      throw new BadRequestException('Fluidized-bed terminal Reynolds number could not be formed.');
    }
    const U_mf_computed = VdiM5Fluidization.velocity(Re_mf, fluid.mu_Pa_s, fluid.rho_kg_m3, d_p);
    const U_mf_supplied = bed.U_mf_m_s !== undefined && bed.U_mf_m_s > 0;
    const U_mf = U_mf_supplied ? bed.U_mf_m_s! : U_mf_computed;
    const U_t = VdiM5Fluidization.velocity(Re_t, fluid.mu_Pa_s, fluid.rho_kg_m3, d_p);
    if (!(U > U_mf)) {
      throw new BadRequestException(
        `Fluidized-bed velocity is outside the fluidized range: fixed_bed. U_mf=${U_mf} m/s, U_t=${U_t} m/s.`,
      );
    }
    if (!(U < U_t)) {
      throw new BadRequestException(
        `Fluidized-bed velocity is outside the fluidized range: above_terminal. U_mf=${U_mf} m/s, U_t=${U_t} m/s.`,
      );
    }
    const Re = VdiM5Fluidization.reynolds(U, d_p, fluid.rho_kg_m3, fluid.mu_Pa_s);
    const n = VdiM5Fluidization.expansionExponent(Re_mf, Re_t, alpha_mf);
    const voidage = liquid
      ? VdiM5Fluidization.homogeneousVoidage(Re, Re_t, n)
      : VdiM5Fluidization.linearVoidage(U, U_mf, U_t, alpha_mf);
    const C_A = liquid
      ? undefined
      : VdiM5GasFluidizedNusselt.accommodationConstant(dto.fluid, dto.compoundId, bed.C_A);
    return {
      d_p_m: d_p,
      rho_g: fluid.rho_kg_m3,
      mu_g: fluid.mu_Pa_s,
      lambda_g: fluid.lambda,
      Cp_g: fluid.Cp_J_kgK,
      rho_p,
      Cp_p,
      lambda_p,
      alpha_mf,
      U_m_s: U,
      U_mf_m_s: U_mf,
      U_t_m_s: U_t,
      U_mf_supplied,
      voidage,
      g_m_s2: g,
      liquid,
      T_K: T,
      P_Pa: P,
      molarMass_kg_mol: named.compound.Mr,
      ...(C_A !== undefined ? { C_A } : {}),
      ...(dto.surface?.emissivity !== undefined ? { emissivity: dto.surface.emissivity } : {}),
      ...(dto.T_surface_K !== undefined ? { T_surface_K: dto.T_surface_K } : {}),
    };
  }

  private particleProps(
    bed: FluidizedBedInputDto,
    T_K: number,
    liquid: boolean,
  ): FluidizedBedParticleProps {
    const compoundId = bed.particleCompoundId?.trim();
    if (compoundId) this.assertSolidAt(compoundId, T_K);
    const rho_p = bed.rho_p ?? (compoundId ? CompoundSolidDensity.kgPerM3(compoundId) : undefined);
    if (!(rho_p !== undefined && rho_p > 0)) {
      throw new BadRequestException(
        'Fluidized bed requires particle density or a particle compound with published solid density.',
      );
    }
    const Cp_p = bed.Cp_p ?? (compoundId && !liquid ? this.solidCp(compoundId, T_K) : 0);
    const lambda_p = bed.lambda_p ?? (compoundId ? this.solidLambda(compoundId, T_K) : 0);
    return { rho_p, Cp_p, lambda_p };
  }

  private assertSolidAt(compoundId: string, T_K: number): void {
    const bounds = CompoundSolidBounds.forCompound(compoundId);
    if (!bounds.capable) {
      throw new BadRequestException(`Particle '${compoundId}' has no solid heat capacity.`);
    }
    if (bounds.Tmin_K != null && T_K < bounds.Tmin_K) {
      throw new BadRequestException(
        `Particle '${compoundId}' is outside its solid window at ${T_K} K.`,
      );
    }
    if (bounds.Tmax_K != null && T_K > bounds.Tmax_K) {
      throw new BadRequestException(
        `Particle '${compoundId}' is not solid at ${T_K} K.`,
      );
    }
  }

  private solidCp(compoundId: string, T_K: number): number {
    return this.solidProps.getCp({ compoundId, T_K }).Cp_J_kgK;
  }

  private solidLambda(compoundId: string, T_K: number): number {
    try {
      return this.solidProps.getThermalConductivity({ compoundId, T_K }).lambda;
    } catch (error) {
      if (error instanceof BadRequestException) return 0;
      throw error;
    }
  }

  private assertNotMoltenSalt(dto: DimensionlessInputDto): void {
    const id = dto.compoundId;
    if (id && (MOLTEN_SALT_FLUIDIZED.compoundIds as readonly string[]).includes(id)) {
      throw new BadRequestException(
        'Molten salt is not a fluidized-bed fluid: conductivity and a salt correlation are required.',
      );
    }
  }
}
