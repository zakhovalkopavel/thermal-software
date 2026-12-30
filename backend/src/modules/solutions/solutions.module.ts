import { Module } from '@nestjs/common';
import { SolutionPropertyReportService } from '../heat-treatment/services/solution-property-report.service';
import { SolutionPropertyService } from '../heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../heat-treatment/services/solution-single-property.service';
import { WaterLiquidTransportService } from '../heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../heat-treatment/services/zemaitis-solution-activity.service';
import { ThermodynamicsModule } from '../thermodynamics/thermodynamics.module';
import { SolutionsController } from './controllers/solutions.controller';
import { SolutionActivityBoilingService } from './services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from './services/solution-boiling-sle.service';
import { SolutionCondeSleService } from './services/solution-conde-sle.service';
import { SolutionExpansionService } from './services/solution-expansion.service';
import { SolutionHtcService } from './services/solution-htc.service';
import { SolutionHtcSweepService } from './services/solution-htc-sweep.service';
import { SolutionMixturePropertyService } from './services/solution-mixture-property.service';
import { SolutionElectrolyteBoilingService } from './services/solution-electrolyte-boiling.service';
import { SolutionNucleateBoilingService } from './services/solution-nucleate-boiling.service';
import { SolutionNucleateWindowService } from './services/solution-nucleate-window.service';
import { SolutionPoolBoilingPropsService } from './services/solution-pool-boiling-props.service';
import { SolutionPropertySweepService } from './services/solution-property-sweep.service';
import { SolutionSaltCatalogService } from './services/solution-salt-catalog.service';

@Module({
  imports: [ThermodynamicsModule],
  controllers: [SolutionsController],
  providers: [
    WaterSaturationPressureService,
    WaterLiquidTransportService,
    ZemaitisSolutionActivityService,
    SolutionActivityBoilingService,
    SolutionCondeSleService,
    SolutionBoilingSleService,
    SolutionPropertyService,
    SolutionSinglePropertyService,
    SolutionPropertyReportService,
    SolutionSaltCatalogService,
    SolutionMixturePropertyService,
    SolutionPropertySweepService,
    SolutionExpansionService,
    SolutionElectrolyteBoilingService,
    SolutionPoolBoilingPropsService,
    SolutionNucleateBoilingService,
    SolutionNucleateWindowService,
    SolutionHtcService,
    SolutionHtcSweepService,
  ],
  exports: [
    ZemaitisSolutionActivityService,
    SolutionPropertyService,
    SolutionSinglePropertyService,
    SolutionPropertyReportService,
    SolutionSaltCatalogService,
    SolutionMixturePropertyService,
    SolutionBoilingSleService,
    SolutionPropertySweepService,
    SolutionHtcService,
    SolutionHtcSweepService,
  ],
})
export class SolutionsModule {}
