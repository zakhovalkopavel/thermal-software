import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Max, Min } from 'class-validator';

/**
 * One salt contribution in a mixture request.
 */
export class SolutionComponentDto {
  @ApiProperty({ example: 'NaCl' })
  @IsString()
  solute!: string;

  @ApiProperty({ example: 0.05, description: 'Salt mass fraction of the whole solution, 0 < ξ < 1.' })
  @IsNumber()
  @Min(0)
  @Max(1)
  massFraction!: number;
}
