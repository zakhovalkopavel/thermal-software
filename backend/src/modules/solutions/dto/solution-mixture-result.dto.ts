import { ApiProperty } from '@nestjs/swagger';
import { PropertyPredictionDto } from '../../heat-treatment/dto/property-prediction.dto';
import { SolutionComponentDto } from './solution-component.dto';

/**
 * Mixture property bundle. Transport uses Laliberté 2009 and Magomedov or
 * Mohamad λ when every salt is covered. Other fields are refused unless a
 * matching measurement exists.
 */
export class SolutionMixtureResultDto {
  @ApiProperty({ type: [SolutionComponentDto] })
  components!: SolutionComponentDto[];

  @ApiProperty({ description: 'Sum of salt mass fractions.' })
  massFraction!: number;

  @ApiProperty()
  temperatureK!: number;

  @ApiProperty()
  pressurePa!: number;

  @ApiProperty({ type: PropertyPredictionDto })
  waterActivity!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  meanIonicActivityCoefficient!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  boilingTemperature!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  saturationConcentration!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  boilingSaturation!: PropertyPredictionDto;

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
