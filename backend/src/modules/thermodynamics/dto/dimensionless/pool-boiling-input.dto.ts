import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsNumber, IsOptional } from 'class-validator';
import { StephanFluidClass } from '../../enums/stephan-fluid-class.enum';

/**
 * Optional nucleate pool-boiling overrides on a dimensionless / HTC request.
 * Missing fields are filled for water; other fluids need the required set.
 */
export class PoolBoilingInputDto {
  @ApiPropertyOptional({
    description: 'Saturation temperature [K]. Default: boiling point at P, else T_fluid_K.',
    example: 373.15,
  })
  @IsOptional() @IsNumber()
  T_sat_K?: number;

  @ApiPropertyOptional({ description: 'Liquid density ρ_l [kg/m³]', example: 958 })
  @IsOptional() @IsNumber()
  rho_l?: number;

  @ApiPropertyOptional({ description: 'Vapour density ρ_v [kg/m³]', example: 0.6 })
  @IsOptional() @IsNumber()
  rho_v?: number;

  @ApiPropertyOptional({ description: 'Liquid dynamic viscosity μ_l [Pa·s]', example: 2.8e-4 })
  @IsOptional() @IsNumber()
  mu_l?: number;

  @ApiPropertyOptional({ description: 'Liquid thermal conductivity λ_l [W/(m·K)]', example: 0.68 })
  @IsOptional() @IsNumber()
  lambda_l?: number;

  @ApiPropertyOptional({ description: 'Liquid specific heat C_p,l [J/(kg·K)]', example: 4217 })
  @IsOptional() @IsNumber()
  Cp_l?: number;

  @ApiPropertyOptional({ description: 'Surface tension σ [N/m]', example: 0.059 })
  @IsOptional() @IsNumber()
  sigma?: number;

  @ApiPropertyOptional({ description: 'Latent heat h_fg [J/kg]', example: 2.257e6 })
  @IsOptional() @IsNumber()
  h_fg?: number;

  @ApiPropertyOptional({ description: 'Critical pressure P_c [Pa]', example: 2.2055e7 })
  @IsOptional() @IsNumber()
  Pc_Pa?: number;

  @ApiPropertyOptional({ description: 'Molar mass [kg/mol]', example: 0.01801528 })
  @IsOptional() @IsNumber()
  Mr_kg_mol?: number;

  @ApiPropertyOptional({ description: 'Rohsenow C_sf. Default: water–copper polished 0.0128.', example: 0.0128 })
  @IsOptional() @IsNumber()
  Csf?: number;

  @ApiPropertyOptional({ description: 'Rohsenow exponent n. Default: 1.0 for water.', example: 1 })
  @IsOptional() @IsNumber()
  n?: number;

  @ApiPropertyOptional({ description: 'Mean roughness R_p [µm]. Default: 1 µm.', example: 1 })
  @IsOptional() @IsNumber()
  Rp_um?: number;

  @ApiPropertyOptional({ description: 'Cooper: use 95 instead of 55 for a horizontal copper cylinder.' })
  @IsOptional() @IsBoolean()
  copperCylinder?: boolean;

  @ApiPropertyOptional({ description: 'Gorenflo α_0 [W/(m²·K)]. Water default: Table 1 α_0,exp = 5600.' })
  @IsOptional() @IsNumber()
  alpha0_W_m2K?: number;

  @ApiPropertyOptional({ description: 'Gorenflo wall roughness R_a [µm]. Default: 0.4 µm.', example: 0.4 })
  @IsOptional() @IsNumber()
  Ra_um?: number;

  @ApiPropertyOptional({
    enum: StephanFluidClass,
    description: 'Stephan–Abdelsalam fluid class. Water Auto of this key stays eq. (6). Unknown class uses eq. (10).',
  })
  @IsOptional() @IsEnum(StephanFluidClass)
  stephanClass?: StephanFluidClass;

  @ApiPropertyOptional({ description: 'Wall thermal conductivity λ [W/(m·K)] for Gorenflo F_W and Stephan X9.' })
  @IsOptional() @IsNumber()
  wallLambda_W_mK?: number;

  @ApiPropertyOptional({ description: 'Wall density ρ [kg/m³] for Gorenflo F_W and Stephan X9.' })
  @IsOptional() @IsNumber()
  wallRho_kg_m3?: number;

  @ApiPropertyOptional({ description: 'Wall specific heat c [J/(kg·K)] for Gorenflo F_W and Stephan X9.' })
  @IsOptional() @IsNumber()
  wallCp_J_kgK?: number;
}
