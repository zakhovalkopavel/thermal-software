import { Module } from '@nestjs/common';
import { CompoundsController } from './controllers/compounds.controller';
import { ThermodynamicsModule } from '../thermodynamics/thermodynamics.module';
import { CompoundBoundsService } from './services/compound-bounds.service';
import { CompoundPhasePropertiesService } from './services/compound-phase-properties.service';
import { CompoundSearchService } from './services/compound-search.service';
import { CompoundSolidConductorsService } from './services/compound-solid-conductors.service';

@Module({
  imports: [ThermodynamicsModule],
  controllers: [CompoundsController],
  providers: [
    CompoundSearchService,
    CompoundBoundsService,
    CompoundSolidConductorsService,
    CompoundPhasePropertiesService,
  ],
  exports: [CompoundSearchService, CompoundBoundsService, CompoundSolidConductorsService],
})
export class CompoundsModule {}
