import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean, IsInt, IsNumber, IsOptional, IsPositive, Max, Min,
} from 'class-validator';
import { BOILING_CURVE } from '../../constants/boiling-curve.constants';
import { LeidenfrostInputDto } from './leidenfrost-input.dto';

/** Boiling-curve request: the Leidenfrost inputs plus the peak-flux and sampling inputs. */
export class BoilingCurveInputDto extends LeidenfrostInputDto {
  @ApiPropertyOptional({ description: 'Bath temperature below saturation [K]. Replaces T_fluid_K.' })
  @IsOptional() @IsNumber() @Min(0)
  bathSubcooling_K?: number;

  @ApiPropertyOptional({ description: 'Cylinder diameter [m]. Omit for a plate.' })
  @IsOptional() @IsNumber() @IsPositive()
  diameter_m?: number;

  @ApiPropertyOptional({ description: 'Measured wall superheat at the peak heat flux [K].' })
  @IsOptional() @IsNumber() @IsPositive()
  peakSuperheat_K?: number;

  @ApiPropertyOptional({ description: 'Rohsenow surface-fluid factor. Sets the peak superheat when supplied.' })
  @IsOptional() @IsNumber() @IsPositive()
  rohsenowCsf?: number;

  @ApiPropertyOptional({ description: 'Rough wall. Warns when no measured peak superheat is supplied.' })
  @IsOptional() @IsBoolean()
  wallRough?: boolean;

  @ApiPropertyOptional({ description: 'Highest wall temperature of the returned curve [K].' })
  @IsOptional() @IsNumber() @IsPositive()
  T_wall_max_K?: number;

  @ApiPropertyOptional({ description: 'Number of curve points.', default: BOILING_CURVE.defaultPoints })
  @IsOptional() @IsInt() @Min(BOILING_CURVE.minPoints) @Max(BOILING_CURVE.maxPoints)
  pointCount?: number;
}
