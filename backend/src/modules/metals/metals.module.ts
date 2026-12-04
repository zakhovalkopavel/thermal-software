import { Module } from '@nestjs/common';
import { MetalThermalService } from './services/metal-thermal.service';
import { MetalRangeAverageService } from './services/metal-range-average.service';
import { MetalsController } from './controllers/metals.controller';

@Module({
  controllers: [MetalsController],
  providers: [MetalThermalService, MetalRangeAverageService],
  exports: [MetalThermalService, MetalRangeAverageService],
})
export class MetalsModule {}
