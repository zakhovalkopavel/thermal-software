import { BadRequestException, Injectable } from '@nestjs/common';
import { CHF } from '../constants/chf.constants';
import { ChfGeometry } from '../enums/chf-geometry.enum';
import { ChfInputDto } from '../dto/dimensionless/chf-input.dto';
import { ChfResultDto } from '../dto/dimensionless/chf-result.dto';
import { ChfCorrelations } from '../utils/chf-correlations';
import { ChfFilmService } from './chf-film.service';

const MM_PER_M = 1000;

/** Pool-boiling CHF and minimum-flux calculator. */
@Injectable()
export class ChfService {
  constructor(private readonly film: ChfFilmService) {}

  evaluate(dto: ChfInputDto): ChfResultDto {
    if (dto.geometry === ChfGeometry.HorizontalCylinder
      && !(dto.length_m !== undefined && dto.length_m > 0)) {
      throw new BadRequestException('Horizontal-cylinder CHF requires length_m (cylinder radius).');
    }
    const props = this.film.resolve(dto);
    const saturated = ChfCorrelations.saturated(dto.geometry, props, dto.length_m);
    const qMin = ChfCorrelations.minimumFlux(props);
    if (!saturated || qMin === undefined) {
      throw new BadRequestException('CHF could not be formed from the resolved saturation properties.');
    }
    const deltaT = dto.deltaT_sub_K ?? 0;
    const pureWater = this.film.isPureWater(dto);
    const ratioCap = pureWater ? undefined : CHF.subcoolFluxCap;
    const warning = [
      saturated.warning,
      pureWater ? this.waterRangeWarning(deltaT) : undefined,
      deltaT > 0 ? this.wireDataWarning(dto) : undefined,
    ].filter(Boolean).join('; ');
    return {
      q_crit_sat_W_m2: saturated.q,
      q_crit_W_m2: ChfCorrelations.withSubcooling(saturated.q, props, deltaT, ratioCap),
      q_min_W_m2: qMin,
      K: saturated.K,
      ...(warning ? { warning } : {}),
    };
  }

  private waterRangeWarning(deltaT_sub_K: number): string | undefined {
    if (!(deltaT_sub_K > CHF.waterSubcoolDataMax_K)) return undefined;
    return `Subcooling ${deltaT_sub_K.toFixed(0)} K is above the ${CHF.waterSubcoolDataMax_K} K `
      + 'reached by the Ivey–Morris water data';
  }

  /** The subcooling factor was measured on thin horizontal wires. `length_m` is the cylinder radius. */
  private wireDataWarning(dto: ChfInputDto): string | undefined {
    const cylinder = dto.geometry === ChfGeometry.HorizontalCylinder;
    const diameter = 2 * (dto.length_m ?? 0);
    if (
      cylinder
      && diameter >= CHF.subcoolWireDiameterMin_m
      && diameter <= CHF.subcoolWireDiameterMax_m
    ) {
      return undefined;
    }
    const range = [CHF.subcoolWireDiameterMin_m, CHF.subcoolWireDiameterMax_m]
      .map((value) => (value * MM_PER_M).toFixed(2))
      .join('–');
    const heater = cylinder ? `a ${Number((diameter * MM_PER_M).toPrecision(3))} mm cylinder` : 'a large plate';
    return `CHF subcooling factor was measured on horizontal wires ${range} mm in diameter `
      + `and is applied here to ${heater}`;
  }
}
