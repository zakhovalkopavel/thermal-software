import { Controller, Get, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { HtcDataFluidSummaryDto } from '../dto/dimensionless/htc-data-fluid-summary.dto';
import { HtcDataService } from '../services/htc-data.service';
import { HtcDataFluid } from '../types/htc-data-fluid.type';

@ApiTags('thermodynamics')
@Controller('thermodynamics')
export class ThermodynamicsHtcDataController {
  constructor(private readonly data: HtcDataService) {}

  @Get('htc-data')
  @ApiOperation({ summary: 'Fluids with measured heat-transfer data' })
  @ApiOkResponse({ type: [HtcDataFluidSummaryDto] })
  list(): HtcDataFluidSummaryDto[] {
    return this.data.list();
  }

  @Get('htc-data/:compoundId')
  @ApiOperation({ summary: 'Measured heat-transfer sets of one fluid' })
  @ApiParam({ name: 'compoundId', example: 'water' })
  @ApiOkResponse({ description: 'Sets with their source, conditions and points in SI units' })
  @ApiNotFoundResponse({ description: 'Nothing is measured for this fluid' })
  fluid(@Param('compoundId') compoundId: string): HtcDataFluid {
    return this.data.fluid(compoundId);
  }
}
