import { RefKey } from '../../../../src/common/thermal/enum/ref-key.enum';
import { HeatTransferProcessedStore } from './heat-transfer-processed-store';

type FigurePoint = Record<string, number | string>;

type FigureSeries = { id: string; markerShape: string; points: FigurePoint[] };

type FigureTable = {
  id: string;
  pages: string;
  source?: string;
  x: string;
  y: string;
  series: FigureSeries[];
};

type FigureReadFile = {
  content: string;
  confidence: string;
  basis: { ref: string; pages: string };
  units: Record<string, string>;
  sources?: { id: string }[];
  tables: FigureTable[];
};

/** Confirmed marker counts per figure. */
const CONFIRMED_COUNTS: Record<string, Record<string, number>> = {
  buiDhir1985: { fig3: 38, fig4: 38, fig5: 61 },
  kalinin1987: { fig47a: 50, fig47b: 38, fig47c: 37, fig47d: 54, fig47e: 34, fig47f: 33 },
  petersonBajorek2002: { fig4: 1135, fig5: 1058, fig6: 28, fig7: 116, fig8: 51 },
  zakharchenko2014: { fig13: 21, fig218: 161, fig219: 149, fig220: 142 },
};

const load = (sourceId: string): FigureReadFile =>
  HeatTransferProcessedStore.load<FigureReadFile>(`${sourceId}/figure-reads.json`);

const values = (sourceId: string, tableId: string, seriesId: string, name: string): number[] => {
  const table = HeatTransferProcessedStore.tableById(load(sourceId).tables, tableId);
  const series = table.series.find((row) => row.id === seriesId);
  if (!series) throw new Error(`series missing: ${tableId} ${seriesId}`);
  return series.points.map((point) => Number(point[name]));
};

describe('transition-boiling figure reads', () => {
  describe.each(Object.keys(CONFIRMED_COUNTS))('%s', (sourceId) => {
    const file = load(sourceId);

    it('is a figure read with a registered source', () => {
      expect(file.content).toBe('figure-reads');
      expect(file.confidence).toBe('figure-read');
      expect(RefKey[file.basis.ref as keyof typeof RefKey]).toBeDefined();
    });

    it('keeps every confirmed marker', () => {
      const counts = Object.fromEntries(
        file.tables.map((table) => [
          table.id,
          table.series.reduce((sum, series) => sum + series.points.length, 0),
        ]),
      );
      expect(counts).toEqual(CONFIRMED_COUNTS[sourceId]);
    });

    it('declares a real unit for each axis and a page for each figure', () => {
      const sourceIds = (file.sources ?? []).map((row) => row.id);
      for (const table of file.tables) {
        expect(file.basis.pages.split(', ')).toContain(table.pages);
        for (const axis of [table.x, table.y]) {
          expect(file.units[axis]).toEqual(expect.any(String));
          expect(file.units[axis]).not.toBe('1');
        }
        if (table.source) expect(sourceIds).toContain(table.source);
      }
    });

    it('stores finite coordinates with an axis uncertainty', () => {
      for (const table of file.tables) {
        for (const point of table.series.flatMap((series) => series.points)) {
          for (const axis of [table.x, table.y]) {
            expect(Number.isFinite(point[axis])).toBe(true);
            expect(Number(point[`${axis}Uncertainty`])).toBeGreaterThan(0);
          }
        }
      }
    });
  });

  it('matches the maximum heat fluxes printed by Bui and Dhir, p. 759', () => {
    const mirror = Math.max(...values('buiDhir1985', 'fig3', 'smooth-steady', 'heatFlux_W_m2'));
    const rough = Math.max(...values('buiDhir1985', 'fig3', 'rough-steady', 'heatFlux_W_m2'));
    expect(Math.abs(mirror / 57e4 - 1)).toBeLessThan(0.03);
    expect(Math.abs(rough / 72e4 - 1)).toBeLessThan(0.03);
  });

  it('keeps Peterson wall temperatures inside the plotted axes in kelvin', () => {
    const minimum = values('petersonBajorek2002', 'fig8', 'carbon-steel-1018', 'minimumFilmBoilingTemperatureK');
    expect(Math.min(...minimum)).toBeGreaterThan(373.15);
    expect(Math.max(...minimum)).toBeLessThan(973.15);
    const pressure = values('petersonBajorek2002', 'fig7', 'carbon-steel-1018', 'pressurePa');
    expect(Math.max(...pressure) / 3e6).toBeCloseTo(1, 1);
  });

  it('shows a lower self-tempering temperature on the second rail treatment', () => {
    const last = (tableId: string): number =>
      values('zakharchenko2014', tableId, 'air', 'surfaceTemperatureK').slice(-1)[0];
    const drop = last('fig218') - last('fig219');
    // Text on p. 68: about 110 °C lower.
    expect(Math.abs(drop - 110)).toBeLessThan(15);
  });
});
