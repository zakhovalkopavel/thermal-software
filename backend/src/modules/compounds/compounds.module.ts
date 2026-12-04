import { Module } from '@nestjs/common';
import { CompoundsController } from './controllers/compounds.controller';
import { CompoundBoundsService } from './services/compound-bounds.service';
import { CompoundSearchService } from './services/compound-search.service';
import { CompoundSolidConductorsService } from './services/compound-solid-conductors.service';

@Module({
  controllers: [CompoundsController],
  providers: [CompoundSearchService, CompoundBoundsService, CompoundSolidConductorsService],
  exports: [CompoundSearchService, CompoundBoundsService, CompoundSolidConductorsService],
})
export class CompoundsModule {}
