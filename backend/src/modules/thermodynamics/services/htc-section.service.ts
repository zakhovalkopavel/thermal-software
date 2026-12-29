import { Injectable } from '@nestjs/common';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { DimensionlessResultDto } from '../dto/dimensionless/dimensionless-result.dto';
import { CorrelationName } from '../enums/correlation-name.enum';
import { CorrelationAuto } from '../utils/correlation-auto';
import { CorrelationNameAlias } from '../utils/correlation-name-alias';
import { ObjectFormGeometry } from '../utils/object-form-geometry';
import { TransferSideGeometry } from '../utils/transfer-side-geometry';
import { DimensionlessCalculationService } from './dimensionless-calculation.service';
import { HtcCorrelationRankService } from './htc-correlation-rank.service';
import { HtcGasRadiationService } from './htc-gas-radiation.service';
import { HtcRegimeHintService } from './htc-regime-hint.service';
import { PoolBoilingRangeService } from './pool-boiling-range.service';
import { NusseltCompareService } from './nusselt-compare.service';

/**
 * UI pack for POST /thermodynamics/dimensionless: convection Nu/h plus hint, rank and gas radiation.
 * Tiny `htc()` stays convection-only for process callers.
 */
@Injectable()
export class HtcSectionService {
  constructor(
    private readonly calc: DimensionlessCalculationService,
    private readonly compare: NusseltCompareService,
    private readonly hint: HtcRegimeHintService,
    private readonly rank: HtcCorrelationRankService,
    private readonly gasRadiation: HtcGasRadiationService,
    private readonly poolRange: PoolBoilingRangeService,
  ) {}

  evaluate(dto: DimensionlessInputDto): DimensionlessResultDto {
    TransferSideGeometry.assertMatch(dto.geometry, dto.transferSide);
    const origin = dto;
    const wantsCompare = Boolean(origin.compareAll)
      || Boolean(origin.compareKeys && origin.compareKeys.length > 0);
    const pack = wantsCompare ? this.compare.nusseltCompare(origin) : this.calc.nusselt(origin);
    dto = this.mappedForm(origin, pack.Re ?? 0, pack.Gr ?? 0);
    const autoKey = this.autoKey(dto, pack);
    const ranked = this.rank.rank(
      dto.geometry,
      pack.Re ?? 0,
      pack.Pr ?? 0,
      pack.Ra ?? 0,
      autoKey,
      dto.preferredCorrelation
        ? CorrelationNameAlias.resolve(dto.preferredCorrelation)
        : undefined,
    );
    const regimeHint = this.hint.forFluid(dto);
    const transferSide = dto.transferSide ?? TransferSideGeometry.of(dto.geometry);
    const result: DimensionlessResultDto = {
      ...pack,
      transferSide,
      regimeHint,
      correlations: this.poolRange.markRanked(dto, ranked),
    };
    if (pack.h_W_m2K === undefined) return result;
    const split = this.gasRadiation.split(dto, pack.h_W_m2K);
    if (!split) return result;
    return {
      ...result,
      h_conv_W_m2K: split.h_conv_W_m2K,
      h_W_m2K: split.h_W_m2K,
      ...(split.h_rad_W_m2K !== undefined ? { h_rad_W_m2K: split.h_rad_W_m2K } : {}),
      ...(split.shareConv !== undefined ? { shareConv: split.shareConv } : {}),
      ...(split.shareRad !== undefined ? { shareRad: split.shareRad } : {}),
      ...(split.meanBeamLength_m !== undefined ? { meanBeamLength_m: split.meanBeamLength_m } : {}),
      ...(split.radiationSkippedReason ? { radiationSkippedReason: split.radiationSkippedReason } : {}),
    };
  }

  private mappedForm(
    dto: DimensionlessInputDto,
    Re: number,
    Gr: number,
  ): DimensionlessInputDto {
    const velocity = ObjectFormGeometry.fromVelocity(dto);
    if (dto.forceRegime) return velocity;
    return ObjectFormGeometry.fromBuoyancy(dto, Re, Gr);
  }

  private autoKey(dto: DimensionlessInputDto, pack: DimensionlessResultDto): CorrelationName | undefined {
    try {
      return CorrelationAuto.best(dto.geometry, pack.Re ?? 0, pack.regime, dto, 0, pack.Pr);
    } catch {
      return undefined;
    }
  }
}
