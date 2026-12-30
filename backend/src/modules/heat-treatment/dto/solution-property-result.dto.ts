import { ApiProperty } from '@nestjs/swagger';
import { PropertyPredictionDto } from './property-prediction.dto';

/**
 * Full activity → boiling → saturation → transport result.
 */
export class SolutionPropertyResultDto {
  @ApiProperty()
  solute!: string;

  @ApiProperty()
  massFraction!: number;

  @ApiProperty()
  temperatureK!: number;

  @ApiProperty()
  pressurePa!: number;

  @ApiProperty({ nullable: true, description: 'Lowest T [K] still inside the homogeneous liquid window.' })
  liquidTmin_K!: number | null;

  @ApiProperty({ nullable: true, description: 'Boiling T [K] of this composition at the stated pressure.' })
  liquidTmax_K!: number | null;

  @ApiProperty({ type: PropertyPredictionDto })
  waterActivity!: PropertyPredictionDto;

  @ApiProperty({
    type: PropertyPredictionDto,
    description: 'Zemaitis mean ionic activity coefficient γ± from solution-data',
  })
  meanIonicActivityCoefficient!: PropertyPredictionDto;

  @ApiProperty({ type: PropertyPredictionDto })
  boilingTemperature!: PropertyPredictionDto;

  @ApiProperty({
    type: PropertyPredictionDto,
    description: 'Ice-limb freeze-out mass fraction. Distinct from salt saturation.',
  })
  freezeOutConcentration!: PropertyPredictionDto;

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
