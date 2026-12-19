import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { AseyevSurfaceTensionCoefficients } from '../types/aseyev-surface-tension-coefficients.type';
import { AseyevVaporPressureCoefficients } from '../types/aseyev-vapor-pressure-coefficients.type';
import { SolutionDataStore } from './solution-data-store';

/**
 * Reads Aseyev Methods coefficient models from solution-data.
 * A missing model file is not a correlation: the caller refuses.
 */
export class AseyevMethodsDataset {
  static readSurfaceTension(): AseyevSurfaceTensionCoefficients | undefined {
    const model = SolutionDataStore.loadModelFile(
      'surfaceTension',
      SOLUTION_DATA_MODEL.ASEYEV_METHODS,
    );
    if (!model?.constants || !model.equations?.length || !model.basis?.ref) {
      return undefined;
    }
    const { factor, B, b, mu, Tc } = model.constants;
    if (
      ![factor, B, b, mu, Tc].every((value) => typeof value === 'number')
    ) {
      return undefined;
    }
    return {
      content: 'coefficients',
      basis: { ref: model.basis.ref },
      equations: model.equations.map((row) => ({
        id: row.id,
        expression: row.expression ?? '',
      })),
      constants: { factor, B, b, mu, Tc },
    };
  }

  static readVaporPressure(): AseyevVaporPressureCoefficients | undefined {
    const model = SolutionDataStore.loadModelFile(
      'vaporPressure',
      SOLUTION_DATA_MODEL.ASEYEV_METHODS,
    );
    if (!model?.equations?.length) return undefined;
    return {
      content: 'coefficients',
      equations: model.equations.map((row) => ({ id: row.id })),
      tables: AseyevMethodsDataset.usableTables(model.tables),
    };
  }

  /** Drop OCR caption rows such as `TABLES` / `(Continued)`. */
  private static usableTables(
    tables: AseyevVaporPressureCoefficients['tables'],
  ): AseyevVaporPressureCoefficients['tables'] {
    if (!tables?.length) return tables;
    return tables.map((table) => ({
      ...table,
      groups: (table.groups ?? []).filter((group) => {
        const formula = group.formula;
        return typeof formula === 'string'
          && formula.length > 0
          && formula !== 'TABLES'
          && !formula.includes('Continued');
      }),
    }));
  }
}
