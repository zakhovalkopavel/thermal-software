import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PropertyPredictionDto } from '../../heat-treatment/dto/property-prediction.dto';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionPropertySweepPointDto } from './solution-property-sweep-point.dto';
import { SolutionSweepMeasuredSeriesDto } from './solution-sweep-measured-series.dto';

export class SolutionPropertySweepResultDto {
  @ApiProperty()
  solute!: string;

  @ApiProperty()
  pressurePa!: number;

  @ApiProperty({ enum: SolutionSweepAxis })
  axis!: SolutionSweepAxis;

  @ApiPropertyOptional()
  massFraction?: number;

  @ApiPropertyOptional()
  temperatureK?: number;

  @ApiProperty({ type: PropertyPredictionDto })
  boilingTemperature!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  freezeOutConcentration!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  saturationConcentration!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  boilingSaturation!: PropertyPredictionDto;

  @ApiProperty({ type: [SolutionPropertySweepPointDto] })
  points!: SolutionPropertySweepPointDto[];

  @ApiProperty({ type: SolutionSweepMeasuredSeriesDto })
  measured!: SolutionSweepMeasuredSeriesDto;
}
