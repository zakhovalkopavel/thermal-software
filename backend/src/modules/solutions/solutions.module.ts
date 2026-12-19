import { Module } from '@nestjs/common';
import { SolutionPropertyReportService } from '../heat-treatment/services/solution-property-report.service';
import { SolutionPropertyService } from '../heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../heat-treatment/services/solution-single-property.service';
import { WaterLiquidTransportService } from '../heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionsController } from './controllers/solutions.controller';
import { SolutionMixturePropertyService } from './services/solution-mixture-property.service';
import { SolutionSaltCatalogService } from './services/solution-salt-catalog.service';

@Module({
  controllers: [SolutionsController],
  providers: [
    WaterSaturationPressureService,
    WaterLiquidTransportService,
    ZemaitisSolutionActivityService,
    SolutionPropertyService,
    SolutionSinglePropertyService,
    SolutionPropertyReportService,
    SolutionSaltCatalogService,
    SolutionMixturePropertyService,
  ],
  exports: [
    ZemaitisSolutionActivityService,
    SolutionPropertyService,
    SolutionSinglePropertyService,
    SolutionPropertyReportService,
    SolutionSaltCatalogService,
    SolutionMixturePropertyService,
  ],
})
export class SolutionsModule {}
