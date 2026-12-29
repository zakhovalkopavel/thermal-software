import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FluidizedBedLimitsDto } from '../dto/dimensionless/fluidized-bed-limits.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FluidizedBedFilmService } from '../services/fluidized-bed-film.service';

@ApiTags('thermodynamics')
@Controller('thermodynamics')
export class ThermodynamicsFluidizedBedController {
  constructor(private readonly fluidizedBed: FluidizedBedFilmService) {}

  @Post('fluidized-bed/limits')
  @ApiOperation({
    summary: 'Fluidization velocity range',
    description:
      'Returns U_mf and U_t from VDI M5 for the fluid, particle and temperature, '
      + 'and the velocity of the highest wall h. '
      + 'The bed is fluidized when U_mf < U < U_t. The flow velocity w_m_s is not used.',
  })
  @ApiBody({
    type: DimensionlessInputDto,
    examples: {
      siliconCarbideInAir: {
        summary: '1 mm silicon carbide in air at 1200 K',
        value: {
          geometry: FlowGeometry.FLUIDIZED_BED,
          fluid: 'air',
          T_fluid_K: 1200,
          dimensions: { a: 0.001 },
          fluidizedBed: { particleCompoundId: 'silicon_carbide', alpha_mf: 0.45 },
        },
      },
    },
  })
  @ApiCreatedResponse({ type: FluidizedBedLimitsDto })
  limits(@Body() dto: DimensionlessInputDto): FluidizedBedLimitsDto {
    return this.fluidizedBed.limits(dto);
  }
}
