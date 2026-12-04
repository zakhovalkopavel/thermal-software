import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SolidRangeAverageResultDto {
  @ApiProperty()
  compoundId: string;

  @ApiProperty({ description: 'Effective lower bound of the average [K]' })
  T_lo_K: number;

  @ApiProperty({ description: 'Effective upper bound of the average [K]' })
  T_hi_K: number;

  @ApiProperty({ description: 'Average solid thermal conductivity λ̄ [W/(m·K)]' })
  lambda_WmK: number;

  @ApiPropertyOptional({ description: 'Average solid Cp̄ [J/(kg·K)] when published' })
  specificHeat_JkgK?: number;

  @ApiPropertyOptional({
    description: 'Published solid / room-temperature density ρ [kg/m³]',
  })
  density_kgm3?: number;

  @ApiPropertyOptional({
    description: 'Thermal diffusivity a = λ̄/(ρ·Cp̄) [m²/s] when ρ and Cp̄ are available',
  })
  thermalDiffusivity_m2s?: number;

  @ApiPropertyOptional({ type: [String] })
  notes?: string[];
}
