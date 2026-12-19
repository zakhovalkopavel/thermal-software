import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsNumber, Min, ValidateNested } from 'class-validator';
import { SOLUTION_MIXTURE } from '../constants/solution-mixture.constants';
import { SolutionComponentDto } from './solution-component.dto';

/**
 * Two or more salts dissolved in water.
 */
export class SolutionMixtureQueryDto {
  @ApiProperty({ type: [SolutionComponentDto] })
  @IsArray()
  @ArrayMinSize(SOLUTION_MIXTURE.MIN_COMPONENTS)
  @ValidateNested({ each: true })
  @Type(() => SolutionComponentDto)
  components!: SolutionComponentDto[];

  @ApiProperty({ example: 298.15 })
  @IsNumber()
  @Min(0)
  temperatureK!: number;

  @ApiProperty({ example: 101325 })
  @IsNumber()
  @Min(0)
  pressurePa!: number;
}
