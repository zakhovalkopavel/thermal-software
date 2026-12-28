import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { SurfaceMaterialKind } from '../../enums/surface-material-kind.enum';

/** Surface material or scalar emissivity for radiation and film-boiling paths. */
export class HtcSurfaceInputDto {
  @ApiPropertyOptional({ description: 'Catalogue material id used to resolve emissivity at T_surface_K.' })
  @IsOptional() @IsString()
  surfaceMaterial?: string;

  @ApiPropertyOptional({ enum: SurfaceMaterialKind, description: 'Catalogue family of surfaceMaterial.' })
  @IsOptional() @IsEnum(SurfaceMaterialKind)
  surfaceMaterialKind?: SurfaceMaterialKind;

  @ApiPropertyOptional({ description: 'Scalar surface emissivity override [0–1].', minimum: 0, maximum: 1 })
  @IsOptional() @IsNumber() @Min(0) @Max(1)
  emissivity?: number;
}
