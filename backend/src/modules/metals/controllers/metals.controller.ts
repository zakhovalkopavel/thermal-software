import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MetalThermalService } from '../services/metal-thermal.service';
import { MetalRangeAverageService } from '../services/metal-range-average.service';
import { CopperAlloyThermalService } from '../services/copper-alloy-thermal.service';
import { MetalThermalQueryDto } from '../dto/metal-thermal-query.dto';
import { MetalThermalResultDto } from '../dto/metal-thermal-result.dto';
import { MetalSummaryDto } from '../dto/metal-summary.dto';
import { MetalRangeAverageQueryDto } from '../dto/metal-range-average-query.dto';
import { MetalRangeAverageResultDto } from '../dto/metal-range-average-result.dto';

@ApiTags('metals')
@Controller('metals')
export class MetalsController {
  constructor(
    private readonly metalThermalService: MetalThermalService,
    private readonly metalRangeAverageService: MetalRangeAverageService,
    private readonly copperAlloyThermalService: CopperAlloyThermalService,
  ) {}

  @Get('list')
  @ApiTags('materials')
  @ApiOperation({
    summary: 'Catalogue of metal grades (poly overrides + synthesized ASM alloys)',
  })
  @ApiOkResponse({ type: [MetalSummaryDto] })
  listMaterials(): MetalSummaryDto[] {
    return this.metalThermalService.listMaterials();
  }

  @Get('copper-alloys')
  @ApiTags('materials')
  @ApiOperation({
    summary: 'Incropera Table A.1 copper-alloy and nichrome walls',
  })
  @ApiOkResponse({ type: [MetalSummaryDto] })
  listCopperAlloys(): MetalSummaryDto[] {
    return this.copperAlloyThermalService.list();
  }

  @Get('thermal-properties')
  @ApiOperation({
    summary: 'Thermal properties for a metal material',
    description:
      'Poly grades (`aisi_304`, `mild_steel`): λ and ε from cubic polynomials. '
      + 'Synthesized alloys: λ / Cp / CTE / ρ from table cubic splines '
      + '(reject outside tabulated range); donor provenance when a series was filled. '
      + 'Optional `lambdaModel=kCT56`: Chebyshev F(C,T) carbon-steel alternative '
      + 'using alloy composition.C (domain C∈[0.05,1.1] wt%, T∈[0,815] °C).',
  })
  @ApiOkResponse({ type: MetalThermalResultDto })
  getThermalProperties(@Query() dto: MetalThermalQueryDto): MetalThermalResultDto {
    return this.metalThermalService.getThermalProperties(dto);
  }

  @Get('thermal-properties/range-average')
  @ApiOperation({
    summary: 'Average λ (and optional Cp / ρ → a) over [T0_K, T1_K]',
  })
  @ApiOkResponse({ type: MetalRangeAverageResultDto })
  getRangeAverage(@Query() dto: MetalRangeAverageQueryDto): MetalRangeAverageResultDto {
    return this.metalRangeAverageService.getRangeAverage(dto);
  }
}
