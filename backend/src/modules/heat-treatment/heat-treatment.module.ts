import { Module } from '@nestjs/common';
import { HeatTreatmentController } from './controllers/heat-treatment.controller';
import { HeatTreatmentCatalogService } from './services/heat-treatment-catalog.service';
import { HeatTreatmentGapReportService } from './services/heat-treatment-gap-report.service';

@Module({
  controllers: [HeatTreatmentController],
  providers: [
    HeatTreatmentCatalogService,
    HeatTreatmentGapReportService,
  ],
  exports: [
    HeatTreatmentCatalogService,
    HeatTreatmentGapReportService,
  ],
})
export class HeatTreatmentModule {}
