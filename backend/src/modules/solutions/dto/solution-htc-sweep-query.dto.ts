import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateNested,
} from 'class-validator';
import { FlowGeometry } from '../../thermodynamics/enums/flow-geometry.enum';
import { GeometryDimsDto } from '../../thermodynamics/dto/geometry/geometry-dims.dto';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionHtcComparisonDto } from './solution-htc-comparison.dto';
import { SolutionHtcPartDto } from './solution-htc-part.dto';
import { SolutionHtcRegime } from '../enums/solution-htc-regime.enum';

/** HTC sweep on temperature or mass fraction, with the §7.1 axis contract. */
export class SolutionHtcSweepQueryDto {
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

  @ApiProperty()
  @IsNumber()
  @Min(0)
  T_surface_K!: number;

  @ApiProperty({ enum: FlowGeometry })
  @IsEnum(FlowGeometry)
  geometry!: FlowGeometry;

  @ApiProperty({ type: GeometryDimsDto })
  @ValidateNested()
  @Type(() => GeometryDimsDto)
  dimensions!: GeometryDimsDto;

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
