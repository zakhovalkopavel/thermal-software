/**
 * SolidPropertyService — separate from fluid stack.
 */

import { BadRequestException } from '@nestjs/common';
import { SolidPropertyService } from '../../../../src/modules/thermodynamics/services/solid-property.service';

const T_K = 500;

describe('SolidPropertyService', () => {
  const service = new SolidPropertyService();

  it('returns KCl solid Cp without fluid fields', () => {
    const result = service.getCp({ compoundId: 'potassium_chloride', T_K });
    expect(result.compoundId).toBe('potassium_chloride');
    expect(result.T_K).toBe(T_K);
    expect(result.Cp_J_kgK).toBeGreaterThan(500);
    expect(result.molecularWeight_kg_mol).toBeGreaterThan(0.07);
    expect((result as { Cv_J_kgK?: number }).Cv_J_kgK).toBeUndefined();
  });

  it('returns KCl solid λ when published', () => {
    const result = service.getThermalConductivity({ compoundId: 'potassium_chloride', T_K });
    expect(result.lambda).toBeGreaterThan(0);
    expect(result.compoundId).toBe('potassium_chloride');
  });

  it('rejects aluminium oxide λ when unpublished', () => {
    expect(() =>
      service.getThermalConductivity({ compoundId: 'aluminium_oxide', T_K }),
    ).toThrow(BadRequestException);
  });
});
