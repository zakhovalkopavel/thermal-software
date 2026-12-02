import { FLUID_REGISTRY } from '../../compound/gas/registry';
import { GAS_COMPOUND_BINDING } from '../../compound/gas/gas-compound-binding';
import { CompoundValue } from '../../types/compound-value.type';
import { CompoundDecomposition } from './compound-decomposition';
import { CompoundText } from './compound-text';
import { CompoundData } from './compound-data';
import { GasCompoundConstants } from './types/bounds/gas-compound-constants.type';
import { CompoundDataCompoundFile } from './types/record/compound-data-compound-file.type';
import { CompoundDataPropertyValue } from './types/property/compound-data-property-value.type';
import { CompoundDataRecord } from './types/record/compound-data-record.type';

/**
 * Scalar compound constants for gas UI / `GET /compounds/:id/gas-constants`.
 */
export class CompoundGasConstants {
  static forCompound(id: string): GasCompoundConstants {
    const fluid = FLUID_REGISTRY[id];
    if (fluid?.isComposition) {
      return CompoundGasConstants.fromCompoundValue(id, fluid);
    }

    const loaded = CompoundGasConstants.loadRecord(id);
    const { record } = loaded;
    const properties = record.properties ?? {};
    const sigma = CompoundGasConstants.collisionPotential(properties.collisionDiameter);
    const epsilon = CompoundGasConstants.collisionPotential(properties.epsilonToKb);
    const critical = CompoundGasConstants.criticalScalars(properties);
    const enthalpy = CompoundGasConstants.gasPhase(properties.enthalpyFormation298);
    const gibbs = CompoundGasConstants.gasPhase(properties.gibbsEnergy298);

    return {
      id: loaded.id,
      name: loaded.name,
      formula: loaded.displayFormula,
      molecularWeight_kg_mol: record.Mr ?? null,
      meltingPoint_K: CompoundGasConstants.firstNumeric(properties.meltingPoint),
      normalBoilingPoint_K: CompoundGasConstants.firstNumeric(properties.boilingPoint),
      decompositionTemperature_K: CompoundDecomposition.temperature_K(record),
      estimatedDecompositionTemperature_K:
        CompoundDecomposition.estimatedTemperature_K(record),
      collisionDiameter_A: sigma ? sigma.value * 1e10 : null,
      epsilonToKb_K: epsilon ? epsilon.value : null,
      stockmayerDelta: critical.stockmayerDelta ?? null,
      criticalTemperature_K: critical.criticalTemperature ?? null,
      criticalPressure_Pa: critical.criticalPressure ?? null,
      criticalVolume_m3_mol: critical.criticalVolume ?? null,
      acentricFactor: critical.acentricFactor ?? null,
      dipoleMoment_C_m: critical.dipoleMoment ?? null,
      enthalpyFormation298_J_mol: enthalpy ?? null,
      gibbsEnergy298_J_mol: gibbs ?? null,
    };
  }

  private static fromCompoundValue(id: string, compound: CompoundValue): GasCompoundConstants {
    return {
      id,
      name: compound.name,
      formula: compound.chemicalFormula,
      molecularWeight_kg_mol: compound.Mr,
      meltingPoint_K: null,
      normalBoilingPoint_K: null,
      decompositionTemperature_K: null,
      estimatedDecompositionTemperature_K: null,
      collisionDiameter_A: compound.collisionDiameter ?? null,
      epsilonToKb_K: compound.epsilonToKb ?? null,
      stockmayerDelta: compound.stockmayerDelta ?? null,
      criticalTemperature_K: compound.criticalTemperature ?? null,
      criticalPressure_Pa: compound.criticalPressure ?? null,
      criticalVolume_m3_mol: compound.criticalVolume ?? null,
      acentricFactor: compound.acentricFactor ?? null,
      dipoleMoment_C_m: compound.dipoleMoment ?? null,
      enthalpyFormation298_J_mol: compound.enthalpyFormation298 ?? null,
      gibbsEnergy298_J_mol: compound.gibbsEnergy298 ?? null,
    };
  }

  private static firstNumeric(rows: CompoundDataPropertyValue[] | undefined): number | null {
    if (!rows?.length) return null;
    const value = rows.find((row) => typeof row.value === 'number')?.value;
    return typeof value === 'number' ? value : null;
  }

  private static gasPhase(rows: CompoundDataPropertyValue[] | undefined): number | undefined {
    return rows?.find((row) => row.phase === 'gas')?.value;
  }

  private static collisionPotential(
    rows: CompoundDataPropertyValue[] | undefined,
  ): CompoundDataPropertyValue | undefined {
    if (!rows?.length) return undefined;
    return rows.find((row) => row.potential === 'lennardJones')
      ?? rows.find((row) => row.potential === 'stockmayer')
      ?? rows.find((row) => row.potential === 'correspondingStates')
      ?? rows[0];
  }

  private static criticalScalars(properties: {
    criticalTemperature?: CompoundDataPropertyValue[];
    criticalPressure?: CompoundDataPropertyValue[];
    criticalVolume?: CompoundDataPropertyValue[];
    acentricFactor?: CompoundDataPropertyValue[];
    dipoleMoment?: CompoundDataPropertyValue[];
    stockmayerDelta?: CompoundDataPropertyValue[];
  }): Partial<{
    criticalTemperature: number;
    criticalPressure: number;
    criticalVolume: number;
    acentricFactor: number;
    dipoleMoment: number;
    stockmayerDelta: number;
  }> {
    const criticalTemperature = properties.criticalTemperature?.[0]?.value;
    const criticalPressure = properties.criticalPressure?.[0]?.value;
    const criticalVolume = properties.criticalVolume?.[0]?.value;
    const acentricFactor = properties.acentricFactor?.[0]?.value;
    const dipoleMoment = properties.dipoleMoment?.[0]?.value;
    const stockmayerDelta = properties.stockmayerDelta?.[0]?.value;
    return {
      ...(criticalTemperature !== undefined ? { criticalTemperature } : {}),
      ...(criticalPressure !== undefined ? { criticalPressure } : {}),
      ...(criticalVolume !== undefined ? { criticalVolume } : {}),
      ...(acentricFactor !== undefined ? { acentricFactor } : {}),
      ...(dipoleMoment !== undefined ? { dipoleMoment } : {}),
      ...(stockmayerDelta !== undefined ? { stockmayerDelta } : {}),
    };
  }

  private static resolveRegistryKey(id: string): string | undefined {
    const binding = (GAS_COMPOUND_BINDING as Record<string, { formula: string; nasa7Key: string }>)[id];
    if (!binding) return undefined;
    const index = CompoundData.loadIndex();
    const hill = CompoundText.hillFormula(binding.formula);
    const candidates = (index.byFormula[hill] ?? [])
      .map((cid) => ({ id: cid, meta: index.compounds[cid] }))
      .filter((row) => row.meta?.nasa7?.includes(binding.nasa7Key));
    return candidates[0]?.id;
  }

  private static loadRecord(id: string): {
    id: string;
    name: string;
    displayFormula: string;
    record: CompoundDataRecord;
    doc: CompoundDataCompoundFile;
  } {
    const index = CompoundData.loadIndex();
    const registryId = CompoundGasConstants.resolveRegistryKey(id);
    const lookupId = registryId
      ?? (index.compounds[id] ? id : undefined)
      ?? index.byCas?.[id]
      ?? index.byOtherCas[id];
    const meta = lookupId ? index.compounds[lookupId] : undefined;
    if (!meta || !lookupId) throw new Error(`Unknown compound id: ${id}`);
    const doc = CompoundData.loadFile(meta.file);
    const record = doc.entries[meta.entry];
    if (!record) throw new Error(`Compound file ${meta.file} has no entry "${meta.entry}"`);
    return {
      id: lookupId,
      name: meta.name ?? record.name ?? doc.displayFormula,
      displayFormula: meta.displayFormula,
      record,
      doc,
    };
  }
}
