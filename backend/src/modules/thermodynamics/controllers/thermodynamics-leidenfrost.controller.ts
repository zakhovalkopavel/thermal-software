import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LeidenfrostInputDto } from '../dto/dimensionless/leidenfrost-input.dto';
import { LeidenfrostResultDto } from '../dto/dimensionless/leidenfrost-result.dto';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostService } from '../services/leidenfrost.service';

@ApiTags('thermodynamics')
@Controller('thermodynamics')
export class ThermodynamicsLeidenfrostController {
  constructor(private readonly leidenfrost: LeidenfrostService) {}

  @Post('leidenfrost')
  @ApiOperation({
    summary: 'Leidenfrost temperature',
    description:
      'Uses the Leidenfrost gate, or one forced method when method is set. '
      + 'A missing input of the chosen method returns no value.',
  })
  @ApiBody({
    type: LeidenfrostInputDto,
    examples: {
      gate: {
        summary: 'Gate selection for subcooled water on aluminium',
        value: {
          compoundId: 'water',
          T_fluid_K: 353.15,
          T_sat_K: 373.15,
          P_Pa: 101325,
          wallCompoundId: 'aluminum',
          surfaceFactorGamma: 1,
        },
      },
      forcedBerenson: {
        summary: 'Forced Berenson temperature',
        value: {
          compoundId: 'water',
          T_fluid_K: 373.15,
          P_Pa: 101325,
          method: LeidenfrostModel.Berenson,
        },
      },
    },
  })
  @ApiCreatedResponse({ type: LeidenfrostResultDto })
  evaluate(@Body() dto: LeidenfrostInputDto): LeidenfrostResultDto {
    return this.leidenfrost.evaluate(dto);
  }
}
