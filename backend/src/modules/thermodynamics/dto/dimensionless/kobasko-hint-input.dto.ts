import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { FlowGeometry } from '../../enums/flow-geometry.enum';
import { GeometryDimsDto } from '../geometry/geometry-dims.dto';

/** Optional Kobasko inputs for the nucleate window on an HTC hint. */
export class KobaskoHintInputDto {
  @ApiPropertyOptional({ description: 'Initial part temperature T_o [K] for ϑ_I.' })
  @IsOptional() @IsNumber() @Min(1)
  T_initial_K?: number;

  @ApiPropertyOptional({ description: 'Part radius R [m]. Cylinder and sphere default to geometry a.' })
  @IsOptional() @IsNumber() @Min(0)
  partRadius_m?: number;

  @ApiPropertyOptional({
    enum: FlowGeometry,
    description: 'Object geometry used for α_conv when the calculation geometry is pool_boiling.',
  })
  @IsOptional() @IsEnum(FlowGeometry)
  objectGeometry?: FlowGeometry;

  @ApiPropertyOptional({ type: GeometryDimsDto, description: 'Object dimensions for α_conv.' })
  @IsOptional() @ValidateNested() @Type(() => GeometryDimsDto)
  objectDimensions?: GeometryDimsDto;
}
