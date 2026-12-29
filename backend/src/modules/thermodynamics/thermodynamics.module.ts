import { Module } from '@nestjs/common';
import { MetalsModule } from '../metals/metals.module';
import { RefractoryModule } from '../refractory/refractory.module';
import { ThermodynamicsController } from './controllers/thermodynamics.controller';
import { ThermodynamicsChfController } from './controllers/thermodynamics-chf.controller';
import { ThermodynamicsFluidizedBedController } from './controllers/thermodynamics-fluidized-bed.controller';
import { ThermodynamicsLeidenfrostController } from './controllers/thermodynamics-leidenfrost.controller';
import { ThermodynamicsGasController } from './controllers/thermodynamics-gas.controller';
import { ThermodynamicsBodyGeometryController } from './controllers/thermodynamics-body-geometry.controller';
import { ThermodynamicsFluidController } from './controllers/thermodynamics-fluid.controller';
import { ThermodynamicsSolidController } from './controllers/thermodynamics-solid.controller';
import { NumericController } from './controllers/numeric.controller';
import { GasPropertiesService } from './services/gas-properties.service';
import { TransportService } from './services/transport.service';
import { FluidPropertyService } from './services/fluid-property.service';
import { SolidPropertyService } from './services/solid-property.service';
import { DimensionlessNumbersService } from './services/dimensionless-numbers.service';
import { DimensionlessCalculationService } from './services/dimensionless-calculation.service';
import { AerodynamicsService } from './services/aerodynamics.service';
import { DiffusionService } from './services/diffusion.service';
import { RadiationService } from './services/radiation.service';
import { CompoundFluidPropsService } from './services/compound-fluid-props.service';
import { CondensationFilmService } from './services/condensation-film.service';
import { PoolBoilingFilmService } from './services/pool-boiling-film.service';
import { FilmBoilingFilmService } from './services/film-boiling-film.service';
import { FlowBoilingFilmService } from './services/flow-boiling-film.service';
import { FluidizedBedFilmService } from './services/fluidized-bed-film.service';
import { ChfFilmService } from './services/chf-film.service';
import { ChfService } from './services/chf.service';
import { DimensionlessPropsService } from './services/dimensionless-props.service';
import { FluidResolveService } from './services/fluid-resolve.service';
import { NusseltCompareService } from './services/nusselt-compare.service';
import { HtcRegimeHintService } from './services/htc-regime-hint.service';
import { KobaskoNucleateWindowService } from './services/kobasko-nucleate-window.service';
import { HtcCorrelationRankService } from './services/htc-correlation-rank.service';
import { HtcGasRadiationService } from './services/htc-gas-radiation.service';
import { HtcSectionService } from './services/htc-section.service';
import { PoolBoilingRangeService } from './services/pool-boiling-range.service';
import { LeidenfrostPropsService } from './services/leidenfrost-props.service';
import { LeidenfrostGateService } from './services/leidenfrost-gate.service';
import { LeidenfrostClassicalService } from './services/leidenfrost-classical.service';
import { LeidenfrostMethodService } from './services/leidenfrost-method.service';
import { LeidenfrostService } from './services/leidenfrost.service';
import { AhmadMinimumFilmService } from './services/ahmad-minimum-film.service';
import { MinimumFilmCheckService } from './services/minimum-film-check.service';

@Module({
  imports: [MetalsModule, RefractoryModule],
  controllers: [
    ThermodynamicsController,
    ThermodynamicsChfController,
    ThermodynamicsFluidizedBedController,
    ThermodynamicsLeidenfrostController,
    ThermodynamicsGasController,
    ThermodynamicsBodyGeometryController,
    ThermodynamicsFluidController,
    ThermodynamicsSolidController,
    NumericController,
  ],
  providers: [
    GasPropertiesService,
    TransportService,
    CompoundFluidPropsService,
    CondensationFilmService,
    PoolBoilingFilmService,
    FilmBoilingFilmService,
    FlowBoilingFilmService,
    FluidizedBedFilmService,
    ChfFilmService,
    ChfService,
    DimensionlessPropsService,
    FluidResolveService,
    NusseltCompareService,
    HtcRegimeHintService,
    HtcCorrelationRankService,
    HtcGasRadiationService,
    HtcSectionService,
    KobaskoNucleateWindowService,
    PoolBoilingRangeService,
    LeidenfrostPropsService,
    LeidenfrostClassicalService,
    AhmadMinimumFilmService,
    MinimumFilmCheckService,
    LeidenfrostMethodService,
    LeidenfrostGateService,
    LeidenfrostService,
    FluidPropertyService,
    SolidPropertyService,
    DimensionlessNumbersService,
    DimensionlessCalculationService,
    AerodynamicsService,
    DiffusionService,
    RadiationService,
  ],
  exports: [
    GasPropertiesService,
    TransportService,
    CompoundFluidPropsService,
    CondensationFilmService,
    PoolBoilingFilmService,
    FilmBoilingFilmService,
    FlowBoilingFilmService,
    FluidizedBedFilmService,
    ChfService,
    FluidPropertyService,
    SolidPropertyService,
    DimensionlessNumbersService,
    DimensionlessCalculationService,
    FluidResolveService,
    NusseltCompareService,
    HtcSectionService,
    HtcRegimeHintService,
    KobaskoNucleateWindowService,
    HtcCorrelationRankService,
    AerodynamicsService,
    DiffusionService,
    RadiationService,
  ],
})
export class ThermodynamicsModule {}

