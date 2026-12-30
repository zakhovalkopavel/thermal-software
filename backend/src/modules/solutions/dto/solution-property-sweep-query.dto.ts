import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';

/** Temperature or mass-fraction sweep of the single-salt property bundle. */
export class SolutionPropertySweepQueryDto {
  @ApiProperty({ example: 'NaCl' })
  @IsString()
  solute!: string;

  @ApiProperty({ example: 101325 })
  @IsNumber()
  @Min(0)
  pressurePa!: number;

  @ApiProperty({ enum: SolutionSweepAxis })
  @IsEnum(SolutionSweepAxis)
  axis!: SolutionSweepAxis;

  @ApiPropertyOptional({ example: 0.1, description: 'Fixed mass fraction when axis is temperature.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  massFraction?: number;

  @ApiPropertyOptional({ example: 293.15, description: 'Fixed temperature [K] when axis is massFraction.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  temperatureK?: number;

  @ApiProperty({ example: 273.15 })
  @IsNumber()
  from!: number;

  @ApiProperty({ example: 353.15 })
  @IsNumber()
  to!: number;

  @ApiProperty({ example: 21, minimum: AQUEOUS_DIAGRAM.SWEEP_POINT_MIN, maximum: AQUEOUS_DIAGRAM.SWEEP_POINT_MAX })
  @Type(() => Number)
  @IsInt()
  @Min(AQUEOUS_DIAGRAM.SWEEP_POINT_MIN)
  @Max(AQUEOUS_DIAGRAM.SWEEP_POINT_MAX)
  pointCount!: number;
}
