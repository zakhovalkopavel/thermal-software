import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';

/** Fluidized-bed inputs for Molerus eq. 13.3.3. Particle diameter is dimensions.a. */
export class FluidizedBedInputDto {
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

  @ApiPropertyOptional({ description: 'Minimum fluidization velocity U_mf [m/s]', example: 0.05 })
  @IsOptional() @IsNumber()
  U_mf_m_s?: number;
}
