import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeidenfrostModel } from '../../enums/leidenfrost-model.enum';

/** Leidenfrost temperature from the gate or from a forced method. */
export class LeidenfrostResultDto {
  @ApiPropertyOptional({ description: 'Leidenfrost temperature [K]. Absent when the method returns no value.' })
  temperature_K?: number;

  @ApiPropertyOptional({ enum: LeidenfrostModel })
  model?: LeidenfrostModel;

  @ApiProperty({ type: [String] })
  warnings: string[];

  @ApiPropertyOptional({ description: 'Why the method returned no value.' })
  reason?: string;

  @ApiPropertyOptional()
  noFilmStage?: boolean;

  @ApiPropertyOptional({ description: 'Ahmad 2024 minimum heat flux [W/m²], when that method is evaluated.' })
  q_min_W_m2?: number;
}
