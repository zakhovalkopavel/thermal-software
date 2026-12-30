import { describe, expect, it } from 'vitest';
import type { HtcDataSet } from '../types/htc-data-set.type';
import { htcMeasuredGroups } from './htc-measured-groups.mapper';

const set = (extra: Partial<HtcDataSet>): HtcDataSet => ({
  id: 'x',
  kind: 'boiling-curve',
  ref: 'BuiDhir1985',
  pages: '1',
  conditions: { pressurePa: 101325, bulkSubcoolingK: 0, wall: 'copper', wallCompoundId: 'copper' },
  points: [{ wallSuperheatK: 20, heatFlux_W_m2: 8e5, alpha_W_m2K: 4e4 }],
  ...extra,
});
const copper = { P_Pa: 101325, subcooling_K: 0, wallCompoundId: 'copper', oxidized: false };

describe('htcMeasuredGroups', () => {
  it('merges the sets of one source and surface', () => {
    const groups = htcMeasuredGroups([set({}), set({ id: 'y' })], copper);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ name: 'Bui & Dhir 1985: copper', sameWall: true });
    expect(groups[0].points).toHaveLength(2);
  });

  it('marks another wall and an oxidized wall as other walls', () => {
    const steel = set({ conditions: { pressurePa: 101325, bulkSubcoolingK: 0, wall: 'AISI 304', wallCompoundId: 'aisi_304' } });
    const oxidized = set({ conditions: { ...set({}).conditions, oxidized: true } });
    expect(htcMeasuredGroups([steel, oxidized], copper).map((group) => group.sameWall)).toEqual([false, false]);
  });

  it('drops another pressure, another bath, flow and points without flux', () => {
    const base = set({}).conditions;
    expect(htcMeasuredGroups([
      set({ conditions: { ...base, pressurePa: 3e5 } }),
      set({ conditions: { ...base, bulkSubcoolingK: 20 } }),
      set({ points: [{ wallSuperheatK: 100, heatFlux_W_m2: 3e4, alpha_W_m2K: 300, velocity_m_s: 0.3 }] }),
      set({ points: [{ wallTemperatureK: 640 }] }),
    ], copper)).toEqual([]);
  });

  it('reads the bath temperature when the subcooling is not stored', () => {
    const quench = set({ conditions: { pressurePa: 101325, bathTemperatureK: 293.15, saturationK: 373.15, wallCompoundId: 'copper' } });
    expect(htcMeasuredGroups([quench], { ...copper, subcooling_K: 80 })).toHaveLength(1);
  });
});
