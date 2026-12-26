import { Module } from '@nestjs/common';
import { ThermodynamicsController } from './controllers/thermodynamics.controller';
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
import { DimensionlessPropsService } from './services/dimensionless-props.service';

@Module({
  controllers: [
    ThermodynamicsController,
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
    DimensionlessPropsService,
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
    FluidPropertyService,
    SolidPropertyService,
    DimensionlessNumbersService,
    DimensionlessCalculationService,
    AerodynamicsService,
    DiffusionService,
    RadiationService,
  ],
})
export class ThermodynamicsModule {}

