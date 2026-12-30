import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Max, Min,
} from 'class-validator';
import { STANDARD_CONDITIONS } from '../../../../common/thermal';
import { FlowGeometry } from '../../enums/flow-geometry.enum';
import { LeidenfrostContact } from '../../enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../../enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostModel } from '../../enums/leidenfrost-model.enum';
import { LeidenfrostWallClass } from '../../enums/leidenfrost-wall-class.enum';

const T_DEFAULT = STANDARD_CONDITIONS.TEMPERATURE_K;
const P_DEFAULT = STANDARD_CONDITIONS.PRESSURE_PA;

/** Input for the Leidenfrost temperature. An omitted method uses the gate. */
export class LeidenfrostInputDto {
  @ApiPropertyOptional({ description: 'Catalogue compoundId.', example: 'water' })
  @IsOptional() @IsString()
  compoundId?: string;

  @ApiPropertyOptional({ description: 'Named fluid key when compoundId is omitted.', example: 'water' })
  @IsOptional() @IsString()
  fluid?: string;

  @ApiPropertyOptional({ description: `Liquid temperature [K]. Default ${T_DEFAULT}.`, example: 293.15 })
  @IsOptional() @IsNumber()
  @Transform(({ value }) => value ?? T_DEFAULT)
  T_fluid_K?: number;

  @ApiPropertyOptional({ description: 'Saturation temperature [K].' })
  @IsOptional() @IsNumber()
  T_sat_K?: number;

  @ApiPropertyOptional({ description: `Absolute pressure [Pa]. Default ${P_DEFAULT}.` })
  @IsOptional() @IsNumber()
  @Transform(({ value }) => value ?? P_DEFAULT)
  P_Pa?: number;

  @ApiPropertyOptional({ enum: FlowGeometry })
  @IsOptional() @IsEnum(FlowGeometry)
  geometry?: FlowGeometry;

  @ApiPropertyOptional({ enum: LeidenfrostContact })
  @IsOptional() @IsEnum(LeidenfrostContact)
  contact?: LeidenfrostContact;

  @ApiPropertyOptional({ enum: LeidenfrostLiquidKind })
  @IsOptional() @IsEnum(LeidenfrostLiquidKind)
  liquidKind?: LeidenfrostLiquidKind;

  @ApiPropertyOptional({ description: 'Stored cooling-curve id.' })
  @IsOptional() @IsString()
  coolingCurveId?: string;

  @ApiPropertyOptional({ description: 'Mass flux [kg/(m²·s)].' })
  @IsOptional() @IsNumber()
  massFlux_kg_m2s?: number;

  @ApiPropertyOptional({ description: 'Flow velocity [m/s]. Used when mass flux is omitted.' })
  @IsOptional() @IsNumber()
  w_m_s?: number;

  @ApiPropertyOptional({ enum: LeidenfrostWallClass })
  @IsOptional() @IsEnum(LeidenfrostWallClass)
  wallClass?: LeidenfrostWallClass;

  @ApiPropertyOptional({ description: 'Wall catalogue id.' })
  @IsOptional() @IsString()
  wallCompoundId?: string;

  @ApiPropertyOptional({ description: 'Caller-supplied wall atomic weight.' })
  @IsOptional() @IsNumber()
  wallAtomicWeight?: number;

  @ApiPropertyOptional() @IsOptional() @IsNumber()
  wallLambda_W_mK?: number;

  @ApiPropertyOptional() @IsOptional() @IsNumber()
  wallRho_kg_m3?: number;

  @ApiPropertyOptional() @IsOptional() @IsNumber()
  wallCp_J_kgK?: number;

  @ApiPropertyOptional() @IsOptional() @IsBoolean()
  wallCoated?: boolean;

  @ApiPropertyOptional() @IsOptional() @IsBoolean()
  wallOxidized?: boolean;

  @ApiPropertyOptional({ description: 'Carbajo surface factor gamma.' })
  @IsOptional() @IsNumber()
  surfaceFactorGamma?: number;

  @ApiPropertyOptional({ description: 'Contact angle of the liquid on the wall [deg]. Water has a default.' })
  @IsOptional() @IsNumber() @Min(0) @Max(180)
  contactAngle_deg?: number;

  @ApiPropertyOptional() @IsOptional() @IsNumber()
  T_surface_K?: number;

  @ApiPropertyOptional({ description: 'Equilibrium quality. Iloeje and Groeneveld–Stewart.' })
  @IsOptional() @IsNumber()
  quality?: number;

  @ApiPropertyOptional({ description: 'Surface roughness [µm] for Peterson–Bajorek eq. (6).' })
  @IsOptional() @IsNumber()
  surfaceRoughness_um?: number;

  @ApiPropertyOptional({ description: 'Ahmad coating thickness [m].' })
  @IsOptional() @IsNumber()
  coatingThickness_m?: number;

  @ApiPropertyOptional({ description: 'Ahmad coating conductivity [W/(m·K)].' })
  @IsOptional() @IsNumber()
  coatingLambda_W_mK?: number;

  @ApiPropertyOptional({ description: 'Ahmad surface inclination [deg].' })
  @IsOptional() @IsNumber()
  inclination_deg?: number;

  @ApiPropertyOptional({
    enum: LeidenfrostModel,
    description: 'Force one method. Omit to use the gate.',
  })
  @IsOptional() @IsEnum(LeidenfrostModel)
  method?: LeidenfrostModel;
}
