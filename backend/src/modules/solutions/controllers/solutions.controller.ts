import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SolutionSelectablePropertyId } from '../../heat-treatment/enums/solution-selectable-property.enum';
import { SolutionPropertyQueryDto } from '../../heat-treatment/dto/solution-property-query.dto';
import { SolutionPropertyResultDto } from '../../heat-treatment/dto/solution-property-result.dto';
import { SolutionSinglePropertyQueryDto } from '../../heat-treatment/dto/solution-single-property-query.dto';
import { SolutionSinglePropertyResultDto } from '../../heat-treatment/dto/solution-single-property-result.dto';
import { SolutionPropertyReportService } from '../../heat-treatment/services/solution-property-report.service';
import { SolutionPropertyService } from '../../heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../../heat-treatment/services/solution-single-property.service';
import { SolutionMixtureQueryDto } from '../dto/solution-mixture-query.dto';
import { SolutionMixtureResultDto } from '../dto/solution-mixture-result.dto';
import { SolutionSaltSummaryDto } from '../dto/solution-salt-summary.dto';
import { SolutionHtcQueryDto } from '../dto/solution-htc-query.dto';
import { SolutionHtcResultDto } from '../dto/solution-htc-result.dto';
import { SolutionHtcSweepQueryDto } from '../dto/solution-htc-sweep-query.dto';
import { SolutionHtcSweepResultDto } from '../dto/solution-htc-sweep-result.dto';
import { SolutionPropertySweepQueryDto } from '../dto/solution-property-sweep-query.dto';
import { SolutionPropertySweepResultDto } from '../dto/solution-property-sweep-result.dto';
import { SolutionHtcService } from '../services/solution-htc.service';
import { SolutionHtcSweepService } from '../services/solution-htc-sweep.service';
import { SolutionMixturePropertyService } from '../services/solution-mixture-property.service';
import { SolutionPropertySweepService } from '../services/solution-property-sweep.service';
import { SolutionSaltCatalogService } from '../services/solution-salt-catalog.service';

@ApiTags('solutions')
@Controller('solutions')
export class SolutionsController {
  constructor(
    private readonly properties: SolutionPropertyService,
    private readonly singleProperty: SolutionSinglePropertyService,
    private readonly propertyReport: SolutionPropertyReportService,
    private readonly salts: SolutionSaltCatalogService,
    private readonly mixtures: SolutionMixturePropertyService,
    private readonly sweep: SolutionPropertySweepService,
    private readonly htc: SolutionHtcService,
    private readonly htcSweep: SolutionHtcSweepService,
  ) {}

  @Get('salts')
  @ApiTags('materials')
  @ApiOperation({
    summary: 'Aqueous salts covered by a solution method or a measured property',
  })
  @ApiOkResponse({ type: [SolutionSaltSummaryDto] })
  listSalts(): SolutionSaltSummaryDto[] {
    return this.salts.list();
  }

  @Post('properties')
  @ApiOperation({ summary: 'Activity, boiling, saturation and transport; refuse outside range' })
  @ApiOkResponse({ type: SolutionPropertyResultDto })
  predict(@Body() query: SolutionPropertyQueryDto): SolutionPropertyResultDto {
    return this.properties.predict(query);
  }

  @Post('properties/sweep')
  @ApiOperation({ summary: 'Single-salt property sweep versus temperature or mass fraction' })
  @ApiOkResponse({ type: SolutionPropertySweepResultDto })
  propertySweep(@Body() query: SolutionPropertySweepQueryDto): SolutionPropertySweepResultDto {
    return this.sweep.sweep(query);
  }

  @Post('htc')
  @ApiOperation({ summary: 'Natural-convection HTC for one solution, with optional comparison' })
  @ApiOkResponse({ type: SolutionHtcResultDto })
  solutionHtc(@Body() query: SolutionHtcQueryDto): SolutionHtcResultDto {
    return this.htc.evaluate(query);
  }

  @Post('htc/sweep')
  @ApiOperation({ summary: 'Solution HTC sweep versus bath temperature, mass fraction, or wall temperature' })
  @ApiOkResponse({ type: SolutionHtcSweepResultDto })
  solutionHtcSweep(@Body() query: SolutionHtcSweepQueryDto): SolutionHtcSweepResultDto {
    return this.htcSweep.sweep(query);
  }

  @Post('properties/mixture')
  @ApiOperation({
    summary: 'Two or more salts: measurements, else Laliberté ρ/η/cp and Magomedov/Mohamad λ',
  })
  @ApiOkResponse({ type: SolutionMixtureResultDto })
  predictMixture(@Body() query: SolutionMixtureQueryDto): SolutionMixtureResultDto {
    return this.mixtures.predict(query);
  }

  @Post('properties/density')
  @ApiOperation({ summary: 'Solution density; optional model id (default = ranked best)' })
  @ApiOkResponse({ type: SolutionSinglePropertyResultDto })
  density(@Body() query: SolutionSinglePropertyQueryDto): SolutionSinglePropertyResultDto {
    return this.singleProperty.evaluate(SolutionSelectablePropertyId.Density, query);
  }

  @Post('properties/viscosity')
  @ApiOperation({ summary: 'Solution viscosity; optional model id (default = ranked best)' })
  @ApiOkResponse({ type: SolutionSinglePropertyResultDto })
  viscosity(@Body() query: SolutionSinglePropertyQueryDto): SolutionSinglePropertyResultDto {
    return this.singleProperty.evaluate(SolutionSelectablePropertyId.Viscosity, query);
  }

  @Post('properties/thermal-conductivity')
  @ApiOperation({ summary: 'Solution thermal conductivity; optional model id' })
  @ApiOkResponse({ type: SolutionSinglePropertyResultDto })
  thermalConductivity(
    @Body() query: SolutionSinglePropertyQueryDto,
  ): SolutionSinglePropertyResultDto {
    return this.singleProperty.evaluate(
      SolutionSelectablePropertyId.ThermalConductivity,
      query,
    );
  }

  @Post('properties/heat-capacity')
  @ApiOperation({ summary: 'Solution heat capacity; optional model id' })
  @ApiOkResponse({ type: SolutionSinglePropertyResultDto })
  heatCapacity(@Body() query: SolutionSinglePropertyQueryDto): SolutionSinglePropertyResultDto {
    return this.singleProperty.evaluate(SolutionSelectablePropertyId.HeatCapacity, query);
  }

  @Post('properties/surface-tension')
  @ApiOperation({ summary: 'Solution surface tension; optional model id' })
  @ApiOkResponse({ type: SolutionSinglePropertyResultDto })
  surfaceTension(@Body() query: SolutionSinglePropertyQueryDto): SolutionSinglePropertyResultDto {
    return this.singleProperty.evaluate(SolutionSelectablePropertyId.SurfaceTension, query);
  }

  @Post('properties/water-activity')
  @ApiOperation({ summary: 'Water activity a_w; optional model id (conde / zemaitis)' })
  @ApiOkResponse({ type: SolutionSinglePropertyResultDto })
  waterActivity(@Body() query: SolutionSinglePropertyQueryDto): SolutionSinglePropertyResultDto {
    return this.singleProperty.evaluate(SolutionSelectablePropertyId.WaterActivity, query);
  }

  @Post('properties/mean-ionic-activity-coefficient')
  @ApiOperation({ summary: 'Mean ionic activity coefficient γ± (Zemaitis)' })
  @ApiOkResponse({ type: SolutionSinglePropertyResultDto })
  meanIonicActivityCoefficient(
    @Body() query: SolutionSinglePropertyQueryDto,
  ): SolutionSinglePropertyResultDto {
    return this.singleProperty.evaluate(
      SolutionSelectablePropertyId.MeanIonicActivityCoefficient,
      query,
    );
  }

  @Post('properties/report')
  @ApiOperation({ summary: 'Write the property × salt coverage table under tmp/reports/solutions/' })
  @ApiOkResponse({ schema: { type: 'object', properties: { path: { type: 'string' } } } })
  writePropertyReport(): { path: string } {
    return { path: this.propertyReport.writeReport() };
  }
}
