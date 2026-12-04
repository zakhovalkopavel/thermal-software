import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EquationValidityDto } from '../shared/equation-validity.dto';

export class SolidThermalConductivityResultDto {
  @ApiProperty({ description: 'Thermal conductivity λ [W/(m·K)]' })
  lambda: number;

  @ApiProperty({ description: 'Catalogue compound id', example: 'potassium_chloride' })
  compoundId: string;

  @ApiProperty({ description: 'Temperature at which λ was evaluated [K]' })
  T_K: number;

  @ApiPropertyOptional({ type: EquationValidityDto, description: 'Correlation boundary status' })
  validity?: EquationValidityDto;
}
