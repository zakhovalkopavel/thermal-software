import { Injectable } from '@nestjs/common';
import { SolutionSaltSummary } from '../types/solution-salt-summary.type';
import { SolutionSaltCatalog } from '../utils/solution-salt-catalog';

/**
 * Read-only catalogue of aqueous salts with method or measured coverage.
 */
@Injectable()
export class SolutionSaltCatalogService {
  list(): SolutionSaltSummary[] {
    return SolutionSaltCatalog.list();
  }
}
