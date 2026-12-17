import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';

/**
 * One property from the solution algorithm. Refused results omit `value`.
 */
export class PropertyPredictionDto {
  @ApiProperty({ enum: PropertyRangeFlag })
  flag!: PropertyRangeFlag;

  @ApiPropertyOptional()
  value?: number;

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
}
