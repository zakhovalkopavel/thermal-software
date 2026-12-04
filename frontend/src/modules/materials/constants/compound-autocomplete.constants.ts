export const COMPOUND_AUTOCOMPLETE = {
  debounce_ms: 250,
  searchLimit: 20,
  registryGroup: 'Registry',
  catalogueGroup: 'Catalogue',
  /** Shown when the list is empty before the user has typed a query. */
  emptyPrompt: 'Type name, formula or CAS of compound',
  /** Shown when a query returned no catalogue / registry hits. */
  noMatches: 'No matching compounds',
  classGroupLabels: {
    organic: 'Organic',
    inorganic: 'Inorganic',
  } as const,
} as const;
