import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateNested,
} from 'class-validator';
import { FlowGeometry } from '../../thermodynamics/enums/flow-geometry.enum';
import { GeometryDimsDto } from '../../thermodynamics/dto/geometry/geometry-dims.dto';
import { HtcSurfaceInputDto } from '../../thermodynamics/dto/dimensionless/htc-surface-input.dto';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { SolutionHtcSweepAxis } from '../enums/solution-htc-sweep-axis.enum';
import { SolutionHtcComparisonDto } from './solution-htc-comparison.dto';
import { SolutionHtcPartDto } from './solution-htc-part.dto';
import { SolutionHtcRegime } from '../enums/solution-htc-regime.enum';

/** HTC sweep on bath temperature, mass fraction, or wall temperature. */
export class SolutionHtcSweepQueryDto {
  @ApiProperty({ example: 'NaCl' })
  @IsString()
  solute!: string;

  @ApiProperty({ example: 101325 })
  @IsNumber()
  @Min(0)
  pressurePa!: number;

  @ApiProperty({ enum: SolutionHtcSweepAxis })
  @IsEnum(SolutionHtcSweepAxis)
  axis!: SolutionHtcSweepAxis;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  massFraction?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  temperatureK?: number;

  @ApiProperty()
  @IsNumber()
  from!: number;

  @ApiProperty()
  @IsNumber()
  to!: number;

  @ApiProperty({ minimum: AQUEOUS_DIAGRAM.SWEEP_POINT_MIN, maximum: AQUEOUS_DIAGRAM.SWEEP_POINT_MAX })
  @Type(() => Number)
  @IsInt()
  @Min(AQUEOUS_DIAGRAM.SWEEP_POINT_MIN)
  @Max(AQUEOUS_DIAGRAM.SWEEP_POINT_MAX)
  pointCount!: number;

  @ApiPropertyOptional({ description: 'Fixed wall temperature [K] unless axis is surfaceTemperature.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  T_surface_K?: number;

  @ApiProperty({ enum: FlowGeometry })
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

  @ApiPropertyOptional()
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

  @ApiPropertyOptional({ enum: SolutionHtcRegime })
  @IsOptional()
  @IsEnum(SolutionHtcRegime)
  regime?: SolutionHtcRegime;
}
