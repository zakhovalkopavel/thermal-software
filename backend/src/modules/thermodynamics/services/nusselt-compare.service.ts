import { Injectable } from '@nestjs/common';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { DimensionlessResultDto } from '../dto/dimensionless/dimensionless-result.dto';
import { DimensionlessNumbersService } from './dimensionless-numbers.service';
import { DimensionlessPropsService } from './dimensionless-props.service';
import { FluidResolveService } from './fluid-resolve.service';
import { PoolBoilingRangeService } from './pool-boiling-range.service';
import { CorrelationValidity } from '../utils/correlation-validity';
import { CorrelationSelectorHelper } from '../utils/correlation-selector';
import { CorrelationNameAlias } from '../utils/correlation-name-alias';

/**
 * Fills `allCorrelations` for API comparison packs.
 * Core Nusselt evaluates only the selected correlation.
 */
@Injectable()
export class NusseltCompareService {
  constructor(
    private readonly numbers: DimensionlessNumbersService,
    private readonly props: DimensionlessPropsService,
    private readonly fluidResolve: FluidResolveService,
    private readonly poolRange: PoolBoilingRangeService,
  ) {}

  nusseltCompare(dto: DimensionlessInputDto): DimensionlessResultDto {
    const resolved = this.props.resolve(dto, (input) => this.fluidResolve.scalars(input));
    const result = this.numbers.nusselt(dto, resolved);
    const allCorrelations: Record<string, { Nu: number; rangeValid: boolean; warning?: string }> = {};
    const keys = dto.compareKeys && dto.compareKeys.length > 0 && !dto.compareAll
      ? dto.compareKeys
        .map((key) => CorrelationNameAlias.resolve(key))
        .filter((key) => CorrelationValidity.availableCorrelations(dto.geometry).includes(key))
      : CorrelationValidity.availableCorrelations(dto.geometry);
    for (const corr of keys) {
      try {
        allCorrelations[corr] = CorrelationSelectorHelper.run(
          corr, resolved, dto, result.regime,
        );
      } catch { /* skip unsupported */ }
    }
    const { Re, Pr, Gr, Ra } = resolved;
    return this.poolRange.apply(dto, { Re, Pr, Gr, Ra, ...result, allCorrelations });
  }
}
