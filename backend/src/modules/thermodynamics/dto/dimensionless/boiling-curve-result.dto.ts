import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BoilingCurveAnchorDto } from './boiling-curve-anchor.dto';
import { BoilingCurvePointDto } from './boiling-curve-point.dto';

/** Curve from convection to film boiling, or the reason for no curve. */
export class BoilingCurveResultDto {
  @ApiPropertyOptional() compoundId?: string;

  @ApiPropertyOptional({ description: 'Saturation temperature [K].' }) T_sat_K?: number;

  @ApiPropertyOptional({ description: 'Bath temperature [K].' }) T_bath_K?: number;

  @ApiPropertyOptional({ description: 'Pressure [Pa].' }) P_Pa?: number;

  @ApiPropertyOptional({
    type: BoilingCurveAnchorDto,
    description: 'Start of nucleate boiling. Absent when boiling starts at saturation.',
  })
  onset?: BoilingCurveAnchorDto;

  @ApiPropertyOptional({ type: BoilingCurveAnchorDto, description: 'Peak heat flux.' })
  peak?: BoilingCurveAnchorDto;

  @ApiPropertyOptional({ type: BoilingCurveAnchorDto, description: 'Minimum of film boiling.' })
  minimum?: BoilingCurveAnchorDto;

  @ApiProperty({ type: [BoilingCurvePointDto] }) points: BoilingCurvePointDto[];

  @ApiProperty({ type: [String] }) warnings: string[];

  @ApiPropertyOptional({ description: 'Why no curve was formed.' }) reason?: string;
}
