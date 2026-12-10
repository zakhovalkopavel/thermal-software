/**
 * Standard format identity block on every heat-treatment dataset file.
 * Matches source-extract FormatVersion.to_dict().
 */
export type DatasetFormatBlock = {
  id: string;
  version: number;
};
