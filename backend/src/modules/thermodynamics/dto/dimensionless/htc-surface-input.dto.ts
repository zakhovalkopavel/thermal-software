import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Max, Min,
} from 'class-validator';
import { LeidenfrostContact } from '../../enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../../enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostModel } from '../../enums/leidenfrost-model.enum';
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

  @ApiPropertyOptional({ enum: LeidenfrostWallClass, description: 'Wall class for Carbajo stainless-steel, Zircaloy and copper warnings.' })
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

  @ApiPropertyOptional({ description: 'Carbajo surface factor gamma. Eq. (55) uses 1 for a smooth fully wetted wall when this field is omitted.' })
  @IsOptional() @IsNumber()
  surfaceFactorGamma?: number;

  @ApiPropertyOptional({ description: 'Contact angle of the liquid on the wall [deg]. Water has a default.' })
  @IsOptional() @IsNumber() @Min(0) @Max(180)
  contactAngle_deg?: number;

  @ApiPropertyOptional({ description: 'Mass flux [kg/(m²·s)] for the Leidenfrost gate.' })
  @IsOptional() @IsNumber()
  massFlux_kg_m2s?: number;

  @ApiPropertyOptional({ description: 'Equilibrium quality for Iloeje and Groeneveld–Stewart.' })
  @IsOptional() @IsNumber()
  quality?: number;

  @ApiPropertyOptional({ description: 'Surface roughness [µm] for Peterson–Bajorek.' })
  @IsOptional() @IsNumber()
  surfaceRoughness_um?: number;

  @ApiPropertyOptional({ enum: LeidenfrostModel, description: 'Force one Leidenfrost method instead of the gate.' })
  @IsOptional() @IsEnum(LeidenfrostModel)
  leidenfrostMethod?: LeidenfrostModel;

  @ApiPropertyOptional({ description: 'Oxidized wall for a forced Ahmad 2024 evaluation.' })
  @IsOptional() @IsBoolean()
  wallOxidized?: boolean;

  @ApiPropertyOptional({ description: 'Coating thickness [m] for a forced Ahmad 2024 evaluation.' })
  @IsOptional() @IsNumber()
  coatingThickness_m?: number;

  @ApiPropertyOptional({ description: 'Coating conductivity [W/(m·K)] for a forced Ahmad 2024 evaluation.' })
  @IsOptional() @IsNumber()
  coatingLambda_W_mK?: number;

  @ApiPropertyOptional({ description: 'Surface inclination [deg] for a forced Ahmad 2024 evaluation.' })
  @IsOptional() @IsNumber()
  inclination_deg?: number;
}
