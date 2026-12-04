import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MetalRangeAverageResultDto {
  @ApiProperty()
  material: string;

  @ApiProperty()
  T_lo_K: number;

  @ApiProperty()
  T_hi_K: number;

  @ApiProperty({ description: 'Average thermal conductivity λ̄ [W/(m·K)]' })
  lambda_WmK: number;

  @ApiPropertyOptional({ description: 'Average specific heat Cp̄ [J/(kg·K)]' })
  specificHeat_JkgK?: number;

  @ApiPropertyOptional({ description: 'Average density ρ̄ [kg/m³]' })
  density_kgm3?: number;

  @ApiPropertyOptional({
    description: 'Thermal diffusivity a = λ̄/(ρ̄·Cp̄) [m²/s] when ρ and Cp are available',
  })
  thermalDiffusivity_m2s?: number;

  @ApiPropertyOptional({ type: [String] })
  notes?: string[];
}
