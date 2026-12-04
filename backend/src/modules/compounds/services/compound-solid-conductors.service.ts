import { Injectable } from '@nestjs/common';
import { CompoundSolidConductors } from '../../../common/thermal/utils/compound-data';
import { SolidConductorSummaryDto } from '../dto/solid-conductor-summary.dto';

@Injectable()
export class CompoundSolidConductorsService {
  /** Compounds that publish solid thermal conductivity (for material pickers). */
  list(): SolidConductorSummaryDto[] {
    return CompoundSolidConductors.list();
  }
}
