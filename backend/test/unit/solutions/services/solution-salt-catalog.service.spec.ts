import { SolutionSaltCatalogService } from '../../../../src/modules/solutions/services/solution-salt-catalog.service';
import { SolutionSaltCatalog } from '../../../../src/modules/solutions/utils/solution-salt-catalog';

describe('SolutionSaltCatalogService', () => {
  const service = new SolutionSaltCatalogService();

  beforeEach(() => {
    SolutionSaltCatalog.resetCache();
  });

  it('returns the catalogue built from solution-data coverage', () => {
    expect(service.list()).toEqual(SolutionSaltCatalog.list());
    expect(service.list().length).toBeGreaterThan(20);
  });
});
