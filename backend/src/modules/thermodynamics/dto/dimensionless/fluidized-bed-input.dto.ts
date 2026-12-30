import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

/** Fluidized-bed inputs. Particle diameter is dimensions.a. U_mf is optional. */
export class FluidizedBedInputDto {
  @ApiPropertyOptional({
    description:
      'Particle catalogue id. When set, ρ_p, C_p and λ_p are taken from the solid at T_fluid_K unless those numbers are also supplied.',
    example: 'quartz_(SiO2)',
  })
  @IsOptional() @IsString()
  particleCompoundId?: string;

  @ApiPropertyOptional({ description: 'Particle density ρ_p [kg/m³]', example: 2500 })
  @IsOptional() @IsNumber()
  rho_p?: number;

  @ApiPropertyOptional({ description: 'Particle heat capacity C_p [J/(kg·K)]', example: 800 })
  @IsOptional() @IsNumber()
  Cp_p?: number;

  @ApiPropertyOptional({ description: 'Particle conductivity λ_p [W/(m·K)]', example: 1.5 })
  @IsOptional() @IsNumber()
  lambda_p?: number;

  @ApiPropertyOptional({ description: 'Voidage at minimum fluidization α_mf', example: 0.45 })
  @IsOptional() @IsNumber()
  alpha_mf?: number;

  @ApiPropertyOptional({ description: 'Minimum fluidization velocity U_mf [m/s]. Computed from M5 eq. (2a) when omitted.', example: 0.05 })
  @IsOptional() @IsNumber()
  U_mf_m_s?: number;

  @ApiPropertyOptional({ description: 'Accommodation constant C_A for VDI M5 eq. (23). Looked up for named gases when omitted.', example: 2.8 })
  @IsOptional() @IsNumber()
  C_A?: number;
}
