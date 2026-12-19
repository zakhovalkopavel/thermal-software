import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HeatTreatmentDatasetKind } from '../enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentCatalogEntryDto } from '../dto/heat-treatment-catalog-entry.dto';
import { HeatTreatmentCatalogSummaryDto } from '../dto/heat-treatment-catalog-summary.dto';
import { HeatTreatmentGapDto } from '../dto/heat-treatment-gap.dto';
import { HeatTreatmentCatalogService } from '../services/heat-treatment-catalog.service';
import { HeatTreatmentGapReportService } from '../services/heat-treatment-gap-report.service';

@ApiTags('heat-treatment')
@Controller('heat-treatment')
export class HeatTreatmentController {
  constructor(
    private readonly catalog: HeatTreatmentCatalogService,
    private readonly gaps: HeatTreatmentGapReportService,
  ) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Promoted heat-treatment datasets (empty until data is wired)' })
  @ApiOkResponse({ type: HeatTreatmentCatalogSummaryDto })
  listCatalog(): HeatTreatmentCatalogSummaryDto {
    return this.catalog.listAll();
  }

  @Get('catalog/:kind')
  @ApiOperation({ summary: 'Promoted datasets for one kind' })
  @ApiOkResponse({ type: [HeatTreatmentCatalogEntryDto] })
  listByKind(@Param('kind') kind: HeatTreatmentDatasetKind): HeatTreatmentCatalogEntryDto[] {
    return this.catalog.listByKind(kind);
  }

  @Get('gaps')
  @ApiOperation({ summary: 'Seeded gaps G1–G10 from the heat-treatment data plan' })
  @ApiOkResponse({ type: [HeatTreatmentGapDto] })
  listGaps(): HeatTreatmentGapDto[] {
    return this.gaps.listGaps();
  }

  @Post('gaps/report')
  @ApiOperation({ summary: 'Write gap report markdown under tmp/reports/heat-treatment/' })
  @ApiOkResponse({ schema: { type: 'object', properties: { path: { type: 'string' } } } })
  writeGapReport(): { path: string } {
    return { path: this.gaps.writeReport() };
  }
}
