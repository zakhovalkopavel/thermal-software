/** One row of the searchable HTC surface list. */
export type HtcSurfaceOption = {
  kind: 'metal' | 'refractory';
  source: 'alloy' | 'copper-alloy' | 'pure-metal' | 'refractory';
  id: string;
  label: string;
  groupLabel: string;
  search: string;
  meltingPoint_K?: number | null;
};
