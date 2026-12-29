import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChfService } from '../services/chf.service';
import { ChfInputDto } from '../dto/dimensionless/chf-input.dto';
import { ChfResultDto } from '../dto/dimensionless/chf-result.dto';
import { ChfGeometry } from '../enums/chf-geometry.enum';

@ApiTags('thermodynamics')
@Controller('thermodynamics')
export class ThermodynamicsChfController {
  constructor(private readonly chf: ChfService) {}

  @Post('chf')
  @ApiOperation({
    summary: 'Pool-boiling CHF and minimum heat flux',
    description:
      'Lienhard–Dhir saturated CHF, Ivey–Morris subcooling, and Berenson minimum flux. '
      + 'A catalogue liquid auto-fills saturation properties.',
  })
  @ApiBody({
    type: ChfInputDto,
    examples: {
      waterPlate: {
        summary: 'Water on a large plate at 1 atm',
        value: {
          geometry: ChfGeometry.LargePlate,
          compoundId: 'water',
          phase: 'liquid',
          T_sat_K: 373.15,
          P_Pa: 101325,
        },
      },
      waterCylinder: {
        summary: 'Water on a 10 mm radius horizontal cylinder',
        value: {
          geometry: ChfGeometry.HorizontalCylinder,
          compoundId: 'water',
          phase: 'liquid',
          T_sat_K: 373.15,
          length_m: 0.01,
        },
      },
    },
  })
  @ApiCreatedResponse({ type: ChfResultDto })
  evaluate(@Body() dto: ChfInputDto): ChfResultDto {
    return this.chf.evaluate(dto);
  }
}
