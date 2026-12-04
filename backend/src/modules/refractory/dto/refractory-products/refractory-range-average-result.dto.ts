import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RefractoryThermalMaterial } from '../../enums/refractory-thermal-material.enum';

export class RefractoryRangeAverageResultDto {
  @ApiProperty({ enum: RefractoryThermalMaterial })
  material: RefractoryThermalMaterial;

  @ApiProperty()
  T_lo_K: number;

  @ApiProperty()
  T_hi_K: number;

  @ApiProperty({ description: 'Average thermal conductivity λ̄ [W/(m·K)]' })
  lambda_WmK: number;

  @ApiPropertyOptional({
    description: 'Refractory product catalogue has no Cp/ρ; diffusivity is not computed',
    type: [String],
  })
  notes?: string[];
}
