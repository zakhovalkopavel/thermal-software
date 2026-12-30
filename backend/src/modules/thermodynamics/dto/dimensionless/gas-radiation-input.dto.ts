import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { BodyGeometry } from '../../enums/body-geometry.enum';
import { GeometryDimsDto } from '../geometry/geometry-dims.dto';

/** External-flow gas enclosure for mean beam length. Internal ducts use the duct itself. */
export class GasRadiationInputDto {
  @ApiPropertyOptional({ enum: BodyGeometry, description: 'Enclosure shape when transfer is external.' })
  @IsOptional() @IsEnum(BodyGeometry)
  bodyGeometry?: BodyGeometry;

  @ApiPropertyOptional({ type: GeometryDimsDto, description: 'Enclosure body dimensions [m].' })
  @IsOptional() @ValidateNested() @Type(() => GeometryDimsDto)
  dimensions?: GeometryDimsDto;

  @ApiPropertyOptional({ description: 'Enclosure gas volume V [m³], used with area_m2 as L = 3.6 V/S.' })
  @IsOptional() @IsNumber() @Min(0)
  volume_m3?: number;

  @ApiPropertyOptional({ description: 'Enclosure surface S [m²], used with volume_m3 as L = 3.6 V/S.' })
  @IsOptional() @IsNumber() @Min(0)
  area_m2?: number;
}
