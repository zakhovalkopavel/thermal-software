import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { SolutionMeasurementPointDto } from './solution-measurement-point.dto';

/**
 * One property from the solution algorithm.
 * The object is always returned. Refused results set `value` to `null`.
 */
export class PropertyPredictionDto {
  @ApiProperty({ enum: PropertyRangeFlag })
  flag!: PropertyRangeFlag;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'SI value, or null when the state is outside every registered range and no matching measurement exists.',
  })
  value!: number | null;

  @ApiPropertyOptional()
  unit?: string;

  @ApiPropertyOptional()
  ref?: string;

  @ApiPropertyOptional()
  page?: number;

  @ApiPropertyOptional({ enum: HeatTreatmentConfidence })
  confidence?: HeatTreatmentConfidence;

  @ApiPropertyOptional()
  message?: string;

  @ApiPropertyOptional({
    type: SolutionMeasurementPointDto,
    nullable: true,
    description: 'Closest stored measurement when the main value is not itself measured. Omitted when value is measured.',
  })
  measuredNearby?: SolutionMeasurementPointDto | null;
}
