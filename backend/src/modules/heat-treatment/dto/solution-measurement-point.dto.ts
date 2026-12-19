import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Closest stored experimental point: temperature, concentration, and SI value.
 */
export class SolutionMeasurementPointDto {
  @ApiProperty({ description: 'Measurement temperature [K].' })
  temperatureK!: number;

  @ApiProperty({ description: 'Salt mass fraction [-].' })
  massFraction!: number;

  @ApiProperty({ description: 'Measured property in SI units.' })
  value!: number;

  @ApiProperty()
  unit!: string;

  @ApiPropertyOptional()
  source?: string;

  @ApiPropertyOptional()
  ref?: string;

  @ApiPropertyOptional()
  page?: number;
}
