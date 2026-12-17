import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Min } from 'class-validator';

/**
 * State at which the solution-property algorithm is evaluated.
 */
export class SolutionPropertyQueryDto {
  @ApiProperty({ example: 'CaCl2', description: 'Conventional formula. LiCl is accepted from Conde and is outside the registry.' })
  @IsString()
  solute!: string;

  @ApiProperty({ example: 0.2, description: 'Salt mass fraction, 0 ≤ ξ < 1.' })
  @IsNumber()
  @Min(0)
  massFraction!: number;

  @ApiProperty({ example: 293.15, description: 'Temperature [K] for activity and transport.' })
  @IsNumber()
  @Min(0)
  temperatureK!: number;

  @ApiProperty({ example: 101325, description: 'Absolute pressure [Pa] for the boiling point.' })
  @IsNumber()
  @Min(0)
  pressurePa!: number;
}
