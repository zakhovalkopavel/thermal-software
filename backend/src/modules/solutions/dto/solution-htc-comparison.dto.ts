import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

/** One comparison solution. Surface temperature, geometry, pressure, and gravity stay shared. */
export class SolutionHtcComparisonDto {
  @ApiPropertyOptional({ example: 'KCl' })
  @IsOptional()
  @IsString()
  solute?: string;

  @ApiPropertyOptional({ example: 0.15 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  massFraction?: number;

  @ApiPropertyOptional({ example: 303.15 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  temperatureK?: number;
}
