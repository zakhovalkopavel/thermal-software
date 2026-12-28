/**
 * PubChem identifiers of CAS numbers the chemicals identifier files miss (`identifierRef` files
 * "idPubchemRestInorganic", "idPubchemRestOrganic", "idPubchemRestUnclassified")
 */
export type CompoundDataPubchemSource = {
  /** PUG REST base URL the files were filled from */
  api: string;
  /** Local folder of the pubchem-<class>.jsonl files, e.g. "tmp/sources/physical-properties/pubchem" */
  cache: string;
  /** Compound page template with "{cid}" (`CompoundDataRecord.pubchemCid`) */
  compoundUrl: string;
}
