import { ElementSymbol, PERIODIC_TABLE } from '../../../common/chemistry/elements';
import { CompoundData } from '../../../common/thermal/utils/compound-data';

/**
 * Atomic weight for Baumeister–Simon.
 * A pure element uses the periodic table. An alloy needs a caller-supplied value.
 */
export class LeidenfrostAtomicWeight {
  static of(compoundId: string | undefined, supplied?: number): number | undefined {
    if (supplied !== undefined && supplied > 0) return supplied;
    if (!compoundId) return undefined;
    const meta = CompoundData.loadIndex().compounds[compoundId];
    if (!meta) return undefined;
    const doc = CompoundData.loadFile(meta.file);
    if (doc.elements.length !== 1) return undefined;
    const symbol = doc.elements[0] as ElementSymbol;
    const element = PERIODIC_TABLE[symbol];
    if (!element || element.atomicWeight == null) return undefined;
    return element.atomicWeight;
  }
}
