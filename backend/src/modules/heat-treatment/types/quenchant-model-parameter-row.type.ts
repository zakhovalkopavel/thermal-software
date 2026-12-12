/**
 * One printed-table row. Numeric columns are listed in parent ``units``;
 * optional string columns (e.g. ``form``) label the row.
 */
export type QuenchantModelParameterRow = Record<string, number | string>;
