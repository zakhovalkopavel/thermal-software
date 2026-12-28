import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { LeidenfrostContact } from '../../enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../../enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostWallClass } from '../../enums/leidenfrost-wall-class.enum';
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

  @ApiPropertyOptional({ description: 'Stored cooling-curve id for the Leidenfrost gate.' })
  @IsOptional() @IsString()
  coolingCurveId?: string;

  @ApiPropertyOptional({ enum: LeidenfrostContact, description: 'Immersion or droplet contact.' })
  @IsOptional() @IsEnum(LeidenfrostContact)
  leidenfrostContact?: LeidenfrostContact;

  @ApiPropertyOptional({ enum: LeidenfrostLiquidKind, description: 'Liquid class for the Leidenfrost gate.' })
  @IsOptional() @IsEnum(LeidenfrostLiquidKind)
  liquidKind?: LeidenfrostLiquidKind;

  @ApiPropertyOptional({ enum: LeidenfrostWallClass, description: 'Wall class for Carbajo shortcuts.' })
  @IsOptional() @IsEnum(LeidenfrostWallClass)
  wallClass?: LeidenfrostWallClass;

  @ApiPropertyOptional({ description: 'Wall catalogue id used to resolve Leidenfrost wall properties.' })
  @IsOptional() @IsString()
  wallCompoundId?: string;

  @ApiPropertyOptional({ description: 'Caller-supplied wall atomic weight for an alloy.' })
  @IsOptional() @IsNumber()
  wallAtomicWeight?: number;

  @ApiPropertyOptional({ description: 'Coated or oxidized wall. Kalinin warns on this state.' })
  @IsOptional() @IsBoolean()
  wallCoated?: boolean;

  @ApiPropertyOptional({ description: 'Carbajo surface factor gamma. Required when eq. (55) is the chosen row.' })
  @IsOptional() @IsNumber()
  surfaceFactorGamma?: number;

  @ApiPropertyOptional({ description: 'Mass flux [kg/(m²·s)] for the Leidenfrost gate.' })
  @IsOptional() @IsNumber()
  massFlux_kg_m2s?: number;
}
