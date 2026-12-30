import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional } from 'class-validator';

/** In-tube saturated flow-boiling inputs. Tube radius is dimensions.a. */
export class FlowBoilingInputDto {
  @ApiPropertyOptional({ description: 'Mass flux G [kg/(m²·s)]', example: 400 })
  @IsOptional() @IsNumber()
  G_kg_m2s?: number;

  @ApiPropertyOptional({ description: 'Local quality x', example: 0.3 })
  @IsOptional() @IsNumber()
  x?: number;

  @ApiPropertyOptional({ description: 'Wall heat flux q [W/m²]', example: 50000 })
  @IsOptional() @IsNumber()
  q_W_m2?: number;

  @ApiPropertyOptional({ description: 'True for a horizontal tube. Default true.' })
  @IsOptional() @IsBoolean()
  horizontal?: boolean;

  @ApiPropertyOptional({ description: 'Kandlikar fluid factor F_fl. Water default 1.' })
  @IsOptional() @IsNumber()
  F_fl?: number;
}
