import { CompoundsController } from '../../../../src/modules/compounds/controllers/compounds.controller';
import { CompoundPhase } from '../../../../src/modules/compounds/enums/compound-phase.enum';

describe('CompoundsController phase routes', () => {
  const phase = { constants: jest.fn(() => 'constants'), properties: jest.fn(() => 'rows') };
  const controller = new CompoundsController(null as never, null as never, null as never, phase as never);

  it('delegates to the phase service', () => {
    const dto = { phase: CompoundPhase.Solid, temperatures_K: [200] };
    expect(controller.phaseConstants({ id: 'aniline' })).toBe('constants');
    expect(controller.phasePropertyRows({ id: 'aniline' }, dto)).toBe('rows');
    expect(phase.properties).toHaveBeenCalledWith('aniline', dto);
  });
});
