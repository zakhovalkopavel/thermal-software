import { Module } from '@nestjs/common';
import { HeatTreatmentController } from './controllers/heat-treatment.controller';
import { HeatTreatmentCatalogService } from './services/heat-treatment-catalog.service';
import { HeatTreatmentGapReportService } from './services/heat-treatment-gap-report.service';
import { SolutionPropertyReportService } from './services/solution-property-report.service';
import { SolutionPropertyService } from './services/solution-property.service';
import { WaterSaturationPressureService } from './services/water-saturation-pressure.service';

@Module({
  controllers: [HeatTreatmentController],
  providers: [
    HeatTreatmentCatalogService,
    HeatTreatmentGapReportService,
    WaterSaturationPressureService,
    SolutionPropertyService,
    SolutionPropertyReportService,
  ],
  exports: [
    HeatTreatmentCatalogService,
    HeatTreatmentGapReportService,
    SolutionPropertyService,
    SolutionPropertyReportService,
  ],
})
export class HeatTreatmentModule {}
