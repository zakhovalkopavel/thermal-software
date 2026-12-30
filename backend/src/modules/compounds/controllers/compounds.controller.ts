import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CompoundBoundsService } from '../services/compound-bounds.service';
import { CompoundPhasePropertiesService } from '../services/compound-phase-properties.service';
import { CompoundSearchService } from '../services/compound-search.service';
import { CompoundSolidConductorsService } from '../services/compound-solid-conductors.service';
import { CompoundGasBoundsDto } from '../dto/compound-gas-bounds.dto';
import { CompoundGasBoundsQueryDto } from '../dto/compound-gas-bounds-query.dto';
import { CompoundGasConstantsDto } from '../dto/compound-gas-constants.dto';
import { CompoundLiquidBoundsDto } from '../dto/compound-liquid-bounds.dto';
import { CompoundLiquidBoundsQueryDto } from '../dto/compound-liquid-bounds-query.dto';
import { CompoundPhaseConstantsDto } from '../dto/compound-phase-constants.dto';
import { CompoundPhasePropertiesInputDto } from '../dto/compound-phase-properties-input.dto';
import { CompoundPhasePropertiesDto } from '../dto/compound-phase-properties.dto';
import { CompoundSolidBoundsDto } from '../dto/compound-solid-bounds.dto';
import { CompoundIdParamDto } from '../dto/compound-id-param.dto';
import { CompoundSearchHitDto } from '../dto/compound-search-hit.dto';
import { CompoundSearchQueryDto } from '../dto/compound-search-query.dto';
import { SolidConductorSummaryDto } from '../dto/solid-conductor-summary.dto';

@ApiTags('compounds')
@Controller('compounds')
export class CompoundsController {
  constructor(
    private readonly searchService: CompoundSearchService,
    private readonly boundsService: CompoundBoundsService,
    private readonly solidConductorsService: CompoundSolidConductorsService,
    private readonly phaseProperties: CompoundPhasePropertiesService,
  ) {}

  @Get('search')
  @ApiOperation({ summary: 'Search compounds by name, synonym, CAS, or formula' })
  @ApiOkResponse({ type: [CompoundSearchHitDto] })
  search(@Query() query: CompoundSearchQueryDto): CompoundSearchHitDto[] {
    return this.searchService.search(
      query.q,
      query.limit,
      query.gasesOnly,
      query.liquidsOnly,
      query.solidsOnly,
    );
  }

  @Get('solid-conductors')
  @ApiOperation({
    summary:
      'Catalogue of compounds that publish solid thermal conductivity λ '
      + '(pure metals and other solids; for process material pickers)',
  })
  @ApiOkResponse({ type: [SolidConductorSummaryDto] })
  listSolidConductors(): SolidConductorSummaryDto[] {
    return this.solidConductorsService.list();
  }

  @Get(':id/gas-bounds')
  @ApiOperation({
    summary: 'Gas-phase temperature bounds for a compound at pressure P (Tmin = Tb(P))',
  })
  @ApiOkResponse({ type: CompoundGasBoundsDto })
  gasBounds(
    @Param() params: CompoundIdParamDto,
    @Query() query: CompoundGasBoundsQueryDto,
  ): CompoundGasBoundsDto {
    return this.boundsService.gasBounds(params.id, query.P_Pa);
  }

  @Get(':id/gas-constants')
  @ApiOperation({
    summary:
      'T-independent gas compound scalars (Tm, normal Tb, LJ, critical, formation) from compound-data',
  })
  @ApiOkResponse({ type: CompoundGasConstantsDto })
  gasConstants(@Param() params: CompoundIdParamDto): CompoundGasConstantsDto {
    return this.boundsService.gasConstants(params.id);
  }

  @Get(':id/liquid-bounds')
  @ApiOperation({
    summary:
      'Liquid-phase temperature bounds for a compound at pressure P '
      + '(capable when any liquid Cp/μ/λ/ρ exists; Tmax = Tb(P))',
  })
  @ApiOkResponse({ type: CompoundLiquidBoundsDto })
  liquidBounds(
    @Param() params: CompoundIdParamDto,
    @Query() query: CompoundLiquidBoundsQueryDto,
  ): CompoundLiquidBoundsDto {
    return this.boundsService.liquidBounds(params.id, query.P_Pa);
  }

  @Get(':id/solid-bounds')
  @ApiOperation({
    summary:
      'Solid-phase temperature bounds for a compound '
      + '(capable when solid Cp or condensed NASA keys exist; Tmax = Tm)',
  })
  @ApiOkResponse({ type: CompoundSolidBoundsDto })
  solidBounds(@Param() params: CompoundIdParamDto): CompoundSolidBoundsDto {
    return this.boundsService.solidBounds(params.id);
  }

  @Get(':id/phase-constants')
  @ApiOperation({
    summary: 'All published T-independent scalars: of the compound, and of its gas, liquid and solid',
  })
  @ApiOkResponse({ type: CompoundPhaseConstantsDto })
  phaseConstants(@Param() params: CompoundIdParamDto): CompoundPhaseConstantsDto {
    return this.phaseProperties.constants(params.id);
  }

  @Post(':id/phase-properties')
  @ApiOperation({
    summary: 'All published T-dependent properties that are valid for one state at each temperature',
  })
  @ApiCreatedResponse({ type: CompoundPhasePropertiesDto })
  phasePropertyRows(
    @Param() params: CompoundIdParamDto,
    @Body() dto: CompoundPhasePropertiesInputDto,
  ): CompoundPhasePropertiesDto {
    return this.phaseProperties.properties(params.id, dto);
  }
}
