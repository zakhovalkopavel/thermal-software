import { BadRequestException, Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { CompoundSolidBounds, CompoundSolidDensity } from '../../../common/thermal/utils/compound-data';
import { MOLTEN_SALT_FLUIDIZED } from '../constants/molten-salt-fluidized.constants';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FluidizedBedInputDto } from '../dto/dimensionless/fluidized-bed-input.dto';
import { FluidizedBedLimitsDto } from '../dto/dimensionless/fluidized-bed-limits.dto';
import { FluidizedBedBase } from '../types/fluidized-bed-base.type';
import { FluidizedBedParticleProps } from '../types/fluidized-bed-particle-props.type';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';
import { CompoundFluidPropsService } from './compound-fluid-props.service';
import { SolidPropertyService } from './solid-property.service';
import { FluidizedBedCorrelations } from '../utils/fluidized-bed-correlations';
import { FluidizedBedOptimum } from '../utils/fluidized-bed-optimum';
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

  /** Fluidized velocity range and the velocity of the highest wall h. The flow velocity is not used. */
  limits(dto: DimensionlessInputDto): FluidizedBedLimitsDto {
    const base = this.base(dto);
    const { U_mf_m_s, U_t_m_s } = base;
    const U_hmax_m_s = this.optimumVelocity(base, dto.preferredCorrelation);
    return { U_mf_m_s, U_t_m_s, ...(U_hmax_m_s !== undefined ? { U_hmax_m_s } : {}) };
  }

  resolve(dto: DimensionlessInputDto): FluidizedBedProps {
    const base = this.base(dto);
    const U = dto.w_m_s;
    if (!(U !== undefined && U > 0)) {
      throw new BadRequestException('Fluidized bed requires w_m_s.');
    }
    if (!base.liquid && !(base.Cp_p > 0)) {
      throw new BadRequestException(
        'Gas-fluidized bed requires particle heat capacity.',
      );
    }
    this.assertFluidized(U, base);
    return { ...base, U_m_s: U, voidage: this.voidage(U, base) };
  }

  /** The preferred correlation decides, or Auto when it gives no value for this bed. */
  private optimumVelocity(base: FluidizedBedBase, preferred?: CorrelationName): number | undefined {
    const auto = base.liquid ? CorrelationName.VdiM5LiquidFluidized : CorrelationName.MolerusFluidized;
    const velocity = (correlation: CorrelationName) =>
      FluidizedBedOptimum.velocity(base.U_mf_m_s, base.U_t_m_s, (U) =>
        FluidizedBedCorrelations.nusselt(correlation, { ...base, U_m_s: U, voidage: this.voidage(U, base) }));
    return (preferred ? velocity(preferred) : undefined) ?? velocity(auto);
  }

  private base(dto: DimensionlessInputDto): FluidizedBedBase {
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
    if (!(d_p !== undefined && d_p > 0) || !(rho_p > 0)
      || !(alpha_mf !== undefined && alpha_mf > 0 && alpha_mf < 1)) {
      throw new BadRequestException(
        'Fluidized bed requires dimensions.a, particle density, and fluidizedBed alpha_mf.',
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
    this.assertRange(U_mf, U_t, U_mf_supplied);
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
      U_mf_m_s: U_mf,
      U_t_m_s: U_t,
      U_mf_supplied,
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

  private assertRange(U_mf: number, U_t: number, supplied: boolean): void {
    if (U_mf < U_t) return;
    throw new BadRequestException(
      supplied
        ? `Supplied U_mf=${U_mf} m/s must be below the terminal velocity U_t=${U_t} m/s. `
          + 'Omit U_mf_m_s to compute it.'
        : `Fluidized bed has no velocity range: U_mf=${U_mf} m/s, U_t=${U_t} m/s.`,
    );
  }

  private assertFluidized(U: number, base: FluidizedBedBase): void {
    const limits = `U_mf=${base.U_mf_m_s} m/s, U_t=${base.U_t_m_s} m/s.`;
    if (!(U > base.U_mf_m_s)) {
      throw new BadRequestException(
        `Fluidized-bed velocity is outside the fluidized range: fixed_bed. ${limits}`,
      );
    }
    if (!(U < base.U_t_m_s)) {
      throw new BadRequestException(
        `Fluidized-bed velocity is outside the fluidized range: above_terminal. ${limits}`,
      );
    }
  }

  private voidage(U: number, base: FluidizedBedBase): number {
    if (!base.liquid) {
      return VdiM5Fluidization.linearVoidage(U, base.U_mf_m_s, base.U_t_m_s, base.alpha_mf);
    }
    const Ar = VdiM5Fluidization.archimedes(
      base.d_p_m, base.rho_g, base.rho_p, base.mu_g, base.g_m_s2,
    );
    const Re_mf = VdiM5Fluidization.reynoldsMf(Ar, base.alpha_mf);
    const Re_t = VdiM5Fluidization.reynolds(base.U_t_m_s, base.d_p_m, base.rho_g, base.mu_g);
    const Re = VdiM5Fluidization.reynolds(U, base.d_p_m, base.rho_g, base.mu_g);
    const n = VdiM5Fluidization.expansionExponent(Re_mf, Re_t, base.alpha_mf);
    return VdiM5Fluidization.homogeneousVoidage(Re, Re_t, n);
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
