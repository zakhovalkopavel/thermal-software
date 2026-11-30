import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EquationValidityDto } from '../shared/equation-validity.dto';

export class SolidCpResultDto {
  @ApiProperty({ description: 'Isobaric heat capacity [J/(kg·K)]' })
  Cp_J_kgK: number;

  @ApiProperty({ description: 'Molar mass [kg/mol]' })
  molecularWeight_kg_mol: number;

  @ApiProperty({ description: 'Catalogue compound id', example: 'potassium_chloride' })
  compoundId: string;

  @ApiProperty({ description: 'Temperature at which Cp was evaluated [K]' })
  T_K: number;

  @ApiPropertyOptional({ type: EquationValidityDto, description: 'Correlation boundary status' })
  validity?: EquationValidityDto;
}
