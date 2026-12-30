import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min, ValidateNested,
} from 'class-validator';
import { CorrelationName } from '../../thermodynamics/enums/correlation-name.enum';
import { FlowGeometry } from '../../thermodynamics/enums/flow-geometry.enum';
import { GeometryDimsDto } from '../../thermodynamics/dto/geometry/geometry-dims.dto';
import { HtcSurfaceInputDto } from '../../thermodynamics/dto/dimensionless/htc-surface-input.dto';
import { SolutionHtcComparisonDto } from './solution-htc-comparison.dto';
import { SolutionHtcPartDto } from './solution-htc-part.dto';
import { SolutionHtcRegime } from '../enums/solution-htc-regime.enum';

/** Natural-convection HTC for one aqueous solution. Velocity is 0. */
export class SolutionHtcQueryDto {
  @ApiProperty({ example: 'NaCl' })
  @IsString()
  solute!: string;

  @ApiProperty({ example: 0.1 })
  @IsNumber()
  @Min(0)
  massFraction!: number;

  @ApiProperty({ example: 293.15 })
  @IsNumber()
  @Min(0)
  temperatureK!: number;

  @ApiProperty({ example: 101325 })
  @IsNumber()
  @Min(0)
  pressurePa!: number;

  @ApiProperty({ example: 313.15 })
  @IsNumber()
  @Min(0)
  T_surface_K!: number;

  @ApiProperty({ enum: FlowGeometry, example: FlowGeometry.VERTICAL_PLATE })
  @IsEnum(FlowGeometry)
  geometry!: FlowGeometry;

  @ApiProperty({ type: GeometryDimsDto })
  @ValidateNested()
  @Type(() => GeometryDimsDto)
  dimensions!: GeometryDimsDto;

  @ApiPropertyOptional({ type: HtcSurfaceInputDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => HtcSurfaceInputDto)
  surface?: HtcSurfaceInputDto;

  @ApiPropertyOptional({ description: 'Initial part temperature T_o [K] for Kobasko T_I.' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  T_initial_K?: number;

  @ApiPropertyOptional({ description: 'Part radius R [m] for Kobasko T_I.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  partRadius_m?: number;

  @ApiPropertyOptional({ example: 9.80665 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  g_m_s2?: number;

  @ApiPropertyOptional({ type: SolutionHtcComparisonDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SolutionHtcComparisonDto)
  comparison?: SolutionHtcComparisonDto;

  @ApiPropertyOptional({ type: SolutionHtcPartDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SolutionHtcPartDto)
  part?: SolutionHtcPartDto;

  @ApiPropertyOptional({
    enum: SolutionHtcRegime,
    description:
      'convection reports natural-convection h only. nucleate reports nucleate α as h. '
      + 'Omit to keep the combined convection + optional nucleate result. '
      + 'Film boiling and condensation are not offered for solutions.',
  })
  @IsOptional()
  @IsEnum(SolutionHtcRegime)
  regime?: SolutionHtcRegime;

  @ApiPropertyOptional({ description: 'Preferred Nusselt correlation key.' })
  @IsOptional()
  @IsString()
  preferredCorrelation?: CorrelationName;

  @ApiPropertyOptional({ description: 'When true, return Nu from every applicable correlation.' })
  @IsOptional()
  @IsBoolean()
  compareAll?: boolean;

  @ApiPropertyOptional({ type: [String], description: 'Selected comparison set of correlation keys.' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  compareKeys?: CorrelationName[];
}
