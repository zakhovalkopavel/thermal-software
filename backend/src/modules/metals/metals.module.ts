import { Module } from '@nestjs/common';
import { MetalThermalService } from './services/metal-thermal.service';
import { MetalRangeAverageService } from './services/metal-range-average.service';
import { CopperAlloyThermalService } from './services/copper-alloy-thermal.service';
import { MetalsController } from './controllers/metals.controller';

@Module({
  controllers: [MetalsController],
  providers: [MetalThermalService, MetalRangeAverageService, CopperAlloyThermalService],
  exports: [MetalThermalService, MetalRangeAverageService, CopperAlloyThermalService],
})
export class MetalsModule {}
