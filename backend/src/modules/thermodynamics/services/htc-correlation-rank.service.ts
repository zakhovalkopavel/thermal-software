import { Injectable } from '@nestjs/common';
import { CORRELATION_VALIDITY } from '../constants/correlation-validity.constants';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { RankedCorrelation } from '../types/ranked-correlation.type';
import { CorrelationValidity } from '../utils/correlation-validity';

/**
 * Ranks applicable correlations: the form selection or Auto first, then in-range
 * keys with a printed Pr window that contains the fluid first, then out-of-range.
 * Ties keep GET /thermodynamics/correlations catalogue order.
 */
@Injectable()
export class HtcCorrelationRankService {
  rank(
    geometry: FlowGeometry,
    Re: number,
    Pr: number,
    Ra: number,
    autoKey: CorrelationName | undefined,
    preferredKey?: CorrelationName,
  ): RankedCorrelation[] {
    const catalogue = CorrelationValidity.availableCorrelations(geometry);
    const head = this.headKey(catalogue, autoKey, preferredKey, Re, Pr, Ra);
    const scored = catalogue.map((name, index) => ({
      name,
      index,
      rangeValid: this.inPrintedRange(name, Re, Pr, Ra),
      auto: name === autoKey,
      head: name === head,
      fluidFit: this.fluidFit(name, Pr),
    }));
    scored.sort((left, right) => {
      const leftBand = this.band(left.head, left.auto, left.rangeValid);
      const rightBand = this.band(right.head, right.auto, right.rangeValid);
      if (leftBand !== rightBand) return leftBand - rightBand;
      if (left.fluidFit !== right.fluidFit) return left.fluidFit - right.fluidFit;
      return left.index - right.index;
    });
    return scored.map((item, rank) => ({
      name: item.name,
      rank: rank + 1,
      rangeValid: item.rangeValid,
      auto: item.auto,
    }));
  }

  private headKey(
    catalogue: CorrelationName[],
    autoKey: CorrelationName | undefined,
    preferredKey: CorrelationName | undefined,
    Re: number,
    Pr: number,
    Ra: number,
  ): CorrelationName | undefined {
    if (preferredKey && catalogue.includes(preferredKey)) return preferredKey;
    if (autoKey && catalogue.includes(autoKey) && this.inPrintedRange(autoKey, Re, Pr, Ra)) {
      return autoKey;
    }
    return undefined;
  }

  private band(head: boolean, auto: boolean, rangeValid: boolean): number {
    if (head) return 0;
    if (auto && rangeValid) return 1;
    if (rangeValid) return 2;
    return 3;
  }

  /** Lower is a better fluid match: printed Pr window, then unbounded, then mismatch. */
  private fluidFit(name: CorrelationName, Pr: number): number {
    const validity = CORRELATION_VALIDITY[name];
    if (!validity?.Pr) return 1;
    if (Pr < validity.Pr[0] || Pr > validity.Pr[1]) return 2;
    return 0;
  }

  private inPrintedRange(name: CorrelationName, Re: number, Pr: number, Ra: number): boolean {
    const validity = CORRELATION_VALIDITY[name];
    if (!validity) return false;
    if (validity.Re && (Re < validity.Re[0] || Re > validity.Re[1])) return false;
    if (validity.Pr && (Pr < validity.Pr[0] || Pr > validity.Pr[1])) return false;
    if (validity.Ra && (Ra < validity.Ra[0] || Ra > validity.Ra[1])) return false;
    return true;
  }
}
