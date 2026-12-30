import { NotFoundException } from '@nestjs/common';
import { CompoundData } from '../../../../src/common/thermal/utils/compound-data/compound-data';
import { ThermodynamicsHtcDataController } from '../../../../src/modules/thermodynamics/controllers/thermodynamics-htc-data.controller';
import { HtcDataService } from '../../../../src/modules/thermodynamics/services/htc-data.service';
import { HtcDataStore } from '../../../../src/modules/thermodynamics/utils/htc-data-store';

describe('HtcDataService', () => {
  const service = new HtcDataService();
  const controller = new ThermodynamicsHtcDataController(service);

  beforeEach(() => HtcDataStore.resetCache());

  it('lists the fluids with measured data, most points first', () => {
    const list = controller.list();
    expect(list[0].compoundId).toBe('water');
    expect(list.map((row) => row.compoundId)).toEqual(
      expect.arrayContaining(['acetone', 'Pentane', 'benzene', 'nitrogen', 'dichlorodifluoromethane']),
    );
    expect(list[0]).not.toHaveProperty('file');
  });

  it('uses ids that exist in compound-data', () => {
    const { compounds } = CompoundData.loadIndex();
    for (const { compoundId } of service.list()) {
      expect(compounds).toHaveProperty([compoundId]);
    }
  });

  it('returns sets whose points add up to the index', () => {
    for (const { compoundId, points } of service.list()) {
      const fluid = controller.fluid(compoundId);
      expect(fluid.sets.reduce((sum, set) => sum + set.points.length, 0)).toBe(points);
      expect(fluid.sets.every((set) => set.ref.length > 0)).toBe(true);
    }
  });

  it('answers 404 for a fluid without data', () => {
    expect(() => service.fluid('glycerol')).toThrow(NotFoundException);
    expect(() => service.fluid('constructor')).toThrow(NotFoundException);
  });
});
