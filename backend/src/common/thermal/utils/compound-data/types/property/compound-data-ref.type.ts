import { RefKey } from '../../../../enum/ref-key.enum';

/**
 * Source row of a value.
 * - Table row: reference, 1-based line, file key → `{url}#L{line}` via `sources.json`.
 * - Estimated Td: reference + printed page only (`["NSRDS21", 466]`).
 */
export type CompoundDataRef =
  | [ref: RefKey, line: number, file: string]
  | [ref: RefKey, page: number];
