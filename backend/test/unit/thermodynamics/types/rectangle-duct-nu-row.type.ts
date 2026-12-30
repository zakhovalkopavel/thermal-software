/** One printed rectangular-duct Nusselt row. A missing Nu is a blank table cell. */
export type RectangleDuctNuRow = {
  aspect: number | null;
  nuT?: number;
  nuH1?: number;
};
