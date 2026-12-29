import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum, IsIn, IsNumber, IsOptional, IsString, ValidateNested,
} from 'class-validator';
import { FluidPhase } from '../../enums/fluid-phase.enum';
import { ChfGeometry } from '../../enums/chf-geometry.enum';
import { KnownFluid } from '../../types/known-fluid.type';
import { KnownFluids } from '../../utils/known-fluids';
import { STANDARD_CONDITIONS } from '../../../../common/thermal';
import { ChfOverridesDto } from './chf-overrides.dto';

const T_DEFAULT = STANDARD_CONDITIONS.TEMPERATURE_K;
const P_DEFAULT = STANDARD_CONDITIONS.PRESSURE_PA;

/** Input for pool-boiling CHF and minimum heat flux. */
export class ChfInputDto {
  @ApiProperty({ enum: ChfGeometry, example: ChfGeometry.LargePlate })
  @IsEnum(ChfGeometry)
  geometry: ChfGeometry;

  @ApiPropertyOptional({
    description: 'Catalogue compoundId. Alternative to `fluid`. Auto-fills CHF saturation properties.',
    example: 'water',
  })
  @IsOptional() @IsString()
  compoundId?: string;

  @ApiPropertyOptional({
    description: `FLUID_REGISTRY key or "gas_mix": ${KnownFluids.description()}.`,
    example: 'water',
  })
  @IsOptional() @IsString()
  @IsIn(KnownFluids.allowedNames())
  fluid?: KnownFluid;

  @ApiPropertyOptional({ enum: FluidPhase, default: FluidPhase.Liquid })
  @IsOptional() @IsEnum(FluidPhase)
  phase?: FluidPhase;

  @ApiPropertyOptional({ description: `Saturation temperature [K]. Default ${T_DEFAULT}.`, example: 373.15 })
  @IsOptional() @IsNumber()
  @Transform(({ value }) => value ?? T_DEFAULT)
  T_sat_K?: number;

  @ApiPropertyOptional({ description: `Absolute pressure [Pa]. Default ${P_DEFAULT}.` })
  @IsOptional() @IsNumber()
  @Transform(({ value }) => value ?? P_DEFAULT)
  P_Pa?: number;

  @ApiPropertyOptional({ description: 'Liquid subcooling T_sat − T_l [K]. Default 0.', example: 0 })
  @IsOptional() @IsNumber()
  deltaT_sub_K?: number;

  @ApiPropertyOptional({ description: 'Cylinder radius or plate shortest side [m].', example: 0.01 })
  @IsOptional() @IsNumber()
  length_m?: number;

  @ApiPropertyOptional({ description: 'Gravity [m/s²]. Default standard gravity.' })
  @IsOptional() @IsNumber()
  g_m_s2?: number;

  @ApiPropertyOptional({ type: ChfOverridesDto })
  @IsOptional() @ValidateNested() @Type(() => ChfOverridesDto)
  overrides?: ChfOverridesDto;
}
