import { CompoundSolidConductors } from '../../../../../src/common/thermal/utils/compound-data';

describe('CompoundSolidConductors', () => {
  afterEach(() => {
    CompoundSolidConductors.resetCache();
  });

  it('lists every compound with solid thermal conductivity', () => {
    const list = CompoundSolidConductors.list();
    expect(list.length).toBeGreaterThanOrEqual(70);
    const aluminum = list.find((row) => row.compoundId === 'aluminum');
    expect(aluminum?.elemental).toBe(true);
    expect(aluminum?.lambdaRange_K?.min).toBeLessThan(aluminum?.lambdaRange_K?.max ?? 0);
    expect(list.some((row) => row.compoundId === 'magnesium_oxide' && !row.elemental)).toBe(true);
    expect(list.every((row) => row.compoundId && row.formula)).toBe(true);
  });

  it('sorts elemental solids before other solids', () => {
    const list = CompoundSolidConductors.list();
    const firstNonElemental = list.findIndex((row) => !row.elemental);
    expect(firstNonElemental).toBeGreaterThan(0);
    expect(list.slice(0, firstNonElemental).every((row) => row.elemental)).toBe(true);
  });
});
