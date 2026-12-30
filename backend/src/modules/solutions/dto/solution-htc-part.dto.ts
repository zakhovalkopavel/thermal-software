import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { SolutionPartShape } from '../enums/solution-part-shape.enum';

/** Optional part data for Kobasko nucleate-boiling duration. */
export class SolutionHtcPartDto {
  @ApiProperty({ enum: SolutionPartShape })
  @IsEnum(SolutionPartShape)
  shape!: SolutionPartShape;

  @ApiProperty({ description: 'Thickness D [m]; cylinder diameter.', example: 0.018 })
  @IsNumber()
  @Min(0)
  thicknessM!: number;

  @ApiProperty({ description: 'Part thermal diffusivity a [m²/s].', example: 4e-6 })
  @IsNumber()
  @Min(0)
  diffusivityM2s!: number;

  @ApiPropertyOptional({ description: 'Part thermal conductivity λ [W/(m·K)] for Bi.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  conductivityWmK?: number;

  @ApiPropertyOptional({ description: 'Part radius R [m]. Defaults to D/2.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  radiusM?: number;
}
