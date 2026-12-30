import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BoilingCurveInputDto } from '../dto/dimensionless/boiling-curve-input.dto';
import { BoilingCurveResultDto } from '../dto/dimensionless/boiling-curve-result.dto';
import { BoilingCurveService } from '../services/boiling-curve.service';

@ApiTags('thermodynamics')
@Controller('thermodynamics')
export class ThermodynamicsBoilingCurveController {
  constructor(private readonly curve: BoilingCurveService) {}

  @Post('boiling-curve')
  @ApiOperation({
    summary: 'Boiling curve from nucleate to film boiling',
    description:
      'Heat flux and heat-transfer coefficient against wall temperature, with the peak heat flux '
      + 'and the minimum of film boiling. Oil, polymer and salt solutions return a reason and no curve.',
  })
  @ApiBody({
    type: BoilingCurveInputDto,
    examples: {
      quench: {
        summary: 'Water at 20 °C on AISI 304',
        value: { compoundId: 'water', T_fluid_K: 293.15, P_Pa: 101325, wallCompoundId: 'aisi_304' },
      },
      acetone: {
        summary: 'Boiling acetone on copper',
        value: { compoundId: 'acetone', T_fluid_K: 329.2, P_Pa: 101325, wallCompoundId: 'copper' },
      },
    },
  })
  @ApiCreatedResponse({ type: BoilingCurveResultDto })
  evaluate(@Body() dto: BoilingCurveInputDto): BoilingCurveResultDto {
    return this.curve.evaluate(dto);
  }
}
