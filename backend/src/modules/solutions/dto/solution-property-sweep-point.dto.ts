import { ApiProperty } from '@nestjs/swagger';
import { PropertyPredictionDto } from '../../heat-treatment/dto/property-prediction.dto';

export class SolutionPropertySweepPointDto {
  @ApiProperty()
  axisValue!: number;

  @ApiProperty()
  temperatureK!: number;

  @ApiProperty()
  massFraction!: number;

  @ApiProperty({ type: PropertyPredictionDto })
  waterActivity!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  meanIonicActivityCoefficient!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  density!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  viscosity!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  thermalConductivity!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  heatCapacity!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  surfaceTension!: PropertyPredictionDto;
}
