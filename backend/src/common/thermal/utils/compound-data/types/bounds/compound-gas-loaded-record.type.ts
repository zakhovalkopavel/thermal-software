import { CompoundDataCompoundFile } from '../record/compound-data-compound-file.type';
import { CompoundDataIndexEntry } from '../dataset/compound-data-index-entry.type';
import { CompoundDataRecord } from '../record/compound-data-record.type';

/** One compound-data record resolved from a catalogue id, CAS, or gas-registry key. */
export type CompoundGasLoadedRecord = {
  id: string;
  cas: string | null;
  name: string;
  formula: string;
  displayFormula: string;
  record: CompoundDataRecord;
  meta: CompoundDataIndexEntry;
  doc: CompoundDataCompoundFile;
};
