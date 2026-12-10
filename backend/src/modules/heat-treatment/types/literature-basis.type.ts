/**
 * Literature provenance for a stored value.
 * `ref` must be a registered RefKey name once sources are wired.
 */
export type LiteratureBasis = {
  ref: string;
  page?: number;
};
