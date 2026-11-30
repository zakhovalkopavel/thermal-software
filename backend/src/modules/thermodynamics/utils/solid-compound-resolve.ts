import { BadRequestException } from '@nestjs/common';
import { CompoundValue } from '../../../common/thermal/types/compound-value.type';
import { CompoundValueBuilder } from '../../../common/thermal/utils/compound-data';

/**
 * Catalogue id → solid-phase `CompoundValue`.
 * Stateless — no DI. Not a fluid path.
 */
export class SolidCompoundResolve {
  /** Build solid compound from catalogue id (or CAS). */
  static fromId(compoundId: string): { compound: CompoundValue; compoundId: string } {
    if (!compoundId?.trim()) {
      throw new BadRequestException(
        'Solid properties require compoundId (catalogue id with solid Cp or condensed NASA keys)',
      );
    }
    try {
      const compound = CompoundValueBuilder.forSolid(compoundId);
      return { compound, compoundId };
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }
}
