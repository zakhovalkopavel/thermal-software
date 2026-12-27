import { BadRequestException, Injectable } from '@nestjs/common';
import { ChfGeometry } from '../enums/chf-geometry.enum';
import { ChfInputDto } from '../dto/dimensionless/chf-input.dto';
import { ChfResultDto } from '../dto/dimensionless/chf-result.dto';
import { ChfCorrelations } from '../utils/chf-correlations';
import { ChfFilmService } from './chf-film.service';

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
    return {
      q_crit_sat_W_m2: saturated.q,
      q_crit_W_m2: ChfCorrelations.withSubcooling(saturated.q, props, deltaT),
      q_min_W_m2: qMin,
      K: saturated.K,
      ...(saturated.warning ? { warning: saturated.warning } : {}),
    };
  }
}
