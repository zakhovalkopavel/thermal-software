import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

/**
 * State for one solution property. Optional `model` forces that correlation.
 */
export class SolutionSinglePropertyQueryDto {
  @ApiProperty({ example: 'NaCl' })
  @IsString()
  solute!: string;

  @ApiProperty({ example: 0.1, description: 'Salt mass fraction, 0 ≤ ξ < 1.' })
  @IsNumber()
  @Min(0)
  massFraction!: number;

  @ApiProperty({ example: 298.15 })
  @IsNumber()
  @Min(0)
  temperatureK!: number;

  @ApiProperty({ example: 101325 })
  @IsNumber()
  @Min(0)
  pressurePa!: number;

  @ApiPropertyOptional({
    example: 'laliberte-2009',
    description: 'Force this model id; omitted → ranked default. Unavailable → 400.',
  })
  @IsOptional()
  @IsString()
  model?: string;
}
