/**
 * Literature provenance for a stored value.
 * `ref` must be a registered RefKey name once sources are wired.
 * Use ``page`` for a single page, or ``pages`` when the dataset spans several.
 */
export type LiteratureBasis = {
  ref: string;
  page?: number;
  pages?: number[];
};
