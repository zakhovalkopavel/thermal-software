import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize, ArrayNotEmpty, IsArray, IsEnum, IsNumber, IsOptional, Min,
} from 'class-validator';
import { STANDARD_CONDITIONS } from '../../../common/thermal';
import { PHASE_PROPERTIES_LIMITS } from '../constants/phase-properties-limits.constants';
import { CompoundPhase } from '../enums/compound-phase.enum';

export class CompoundPhasePropertiesInputDto {
  @ApiProperty({ enum: CompoundPhase, description: 'State to evaluate' })
  @IsEnum(CompoundPhase)
  phase: CompoundPhase;

  @ApiProperty({ type: [Number], description: 'Temperatures [K]', example: [200, 250] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(PHASE_PROPERTIES_LIMITS.maxTemperatures)
  @IsNumber({}, { each: true })
  @Min(PHASE_PROPERTIES_LIMITS.minTemperature_K, { each: true })
  temperatures_K: number[];

  @ApiPropertyOptional({
    description: `Pressure [Pa]; default ${STANDARD_CONDITIONS.PRESSURE_PA}. Not used for a solid`,
    example: STANDARD_CONDITIONS.PRESSURE_PA,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  P_Pa?: number;
}
