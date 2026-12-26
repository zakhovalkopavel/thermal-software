import { GAS_COMPOUND_BINDING } from '../../compound/gas/gas-compound-binding';
import { CompoundData } from './compound-data';
import { CompoundText } from './compound-text';
import { CompoundGasLoadedRecord } from './types/bounds/compound-gas-loaded-record.type';

/**
 * Loads a compound-data record for gas-bounds lookup.
 * Accepts a catalogue id, CAS, or gas-registry key. Stateless.
 */
export class CompoundGasRecord {
  static load(id: string): CompoundGasLoadedRecord {
    const index = CompoundData.loadIndex();
    const registryId = CompoundGasRecord.resolveRegistryKey(id);
    const lookupId = registryId
      ?? (index.compounds[id] ? id : undefined)
      ?? index.byCas?.[id]
      ?? index.byOtherCas[id];
    const meta = lookupId ? index.compounds[lookupId] : undefined;
    if (!meta || !lookupId) throw new Error(`Unknown compound id: ${id}`);
    const doc = CompoundData.loadFile(meta.file);
    const record = doc.entries[meta.entry];
    if (!record) throw new Error(`Compound file ${meta.file} has no entry "${meta.entry}"`);
    return {
      id: lookupId,
      cas: meta.cas ?? null,
      name: meta.name ?? record.name ?? doc.displayFormula,
      formula: meta.hill,
      displayFormula: meta.displayFormula,
      record,
      meta,
      doc,
    };
  }

  private static resolveRegistryKey(id: string): string | undefined {
    const binding = (GAS_COMPOUND_BINDING as Record<string, { formula: string; nasa7Key: string }>)[id];
    if (!binding) return undefined;
    const index = CompoundData.loadIndex();
    const hill = CompoundText.hillFormula(binding.formula);
    const candidates = (index.byFormula[hill] ?? [])
      .map((cid) => ({ id: cid, meta: index.compounds[cid] }))
      .filter((row) => row.meta?.nasa7?.includes(binding.nasa7Key));
    return candidates[0]?.id;
  }
}
