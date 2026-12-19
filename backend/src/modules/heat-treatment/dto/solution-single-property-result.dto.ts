import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PropertyPredictionDto } from './property-prediction.dto';

/**
 * One property evaluation with the model that produced it.
 */
export class SolutionSinglePropertyResultDto {
  @ApiProperty()
  solute!: string;

  @ApiProperty()
  massFraction!: number;

  @ApiProperty()
  temperatureK!: number;

  @ApiProperty()
  pressurePa!: number;

  @ApiProperty()
  property!: string;

  @ApiPropertyOptional()
  model?: string;

  @ApiProperty({ type: [String] })
  availableModels!: string[];

  @ApiProperty({ type: PropertyPredictionDto })
  result!: PropertyPredictionDto;
}
