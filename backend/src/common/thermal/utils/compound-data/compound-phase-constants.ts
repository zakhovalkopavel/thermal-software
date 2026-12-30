import { STANDARD_CONDITIONS } from '../../constants/standard-conditions.constants';
import { CompoundData } from './compound-data';
import { CompoundDecomposition } from './compound-decomposition';
import { CompoundGasConstants } from './compound-gas-constants';
import { CompoundSolidDensity } from './compound-solid-density';
import { CompoundPhaseConstantsData } from './types/bounds/compound-phase-constants-data.type';
import { PhaseConstants } from './types/bounds/phase-constants.type';
import { CompoundDataPhase } from './types/property/compound-data-phase.type';
import { CompoundDataProperties } from './types/property/compound-data-properties.type';
import { CompoundDataPropertyValue } from './types/property/compound-data-property-value.type';
import { CompoundDataRecord } from './types/record/compound-data-record.type';

/**
 * Published scalars of a compound, split by the phase they are valid for
 * (`GET /compounds/:id/phase-constants`). Stateless — no DI.
 */
export class CompoundPhaseConstants {
  /** Scalars of a catalogue compound; a value tagged with one phase never appears under another. */
  static forCompound(id: string): CompoundPhaseConstantsData {
    const index = CompoundData.loadIndex();
    const lookupId = (index.compounds[id] ? id : undefined) ?? index.byCas?.[id] ?? index.byOtherCas[id];
    const meta = lookupId ? index.compounds[lookupId] : undefined;
    const record = meta ? CompoundData.loadFile(meta.file).entries[meta.entry] : undefined;
    if (!lookupId || !record) throw new Error(`Unknown compound id: ${id}`);
    const properties = record.properties ?? {};
    return {
      id: lookupId,
      common: CompoundPhaseConstants.common(record, properties),
      gas: CompoundPhaseConstants.gas(lookupId, properties),
      liquid: CompoundPhaseConstants.liquid(properties),
      solid: CompoundPhaseConstants.solid(record, properties),
    };
  }

  private static common(record: CompoundDataRecord, p: CompoundDataProperties): PhaseConstants {
    const first = CompoundPhaseConstants.first;
    return CompoundPhaseConstants.published({
      molecularWeight_kg_mol: record.Mr,
      meltingPoint_K: first(p.meltingPoint),
      normalBoilingPoint_K: first(p.boilingPoint),
      decompositionTemperature_K: CompoundDecomposition.temperature_K(record) ?? undefined,
      estimatedDecompositionTemperature_K:
        CompoundDecomposition.estimatedTemperature_K(record) ?? undefined,
      criticalTemperature_K: first(p.criticalTemperature),
      criticalPressure_Pa: first(p.criticalPressure),
      criticalVolume_m3_mol: first(p.criticalVolume),
      acentricFactor: first(p.acentricFactor),
      dipoleMoment_C_m: first(p.dipoleMoment),
      enthalpyFusion_J_mol: first(p.heatOfFusion),
      flashPoint_K: first(p.flashPoint),
      autoignitionTemperature_K: first(p.autoignitionTemperature),
      logKow: first(p.logKow),
      vdwArea_m2_mol: first(p.vdwArea),
      vdwVolume_m3_mol: first(p.vdwVolume),
    });
  }

  private static gas(id: string, p: CompoundDataProperties): PhaseConstants {
    const tagged = CompoundPhaseConstants.tagged;
    const potential = CompoundGasConstants.forCompound(id);
    return CompoundPhaseConstants.published({
      collisionDiameter_A: potential.collisionDiameter_A ?? undefined,
      epsilonToKb_K: potential.epsilonToKb_K ?? undefined,
      stockmayerDelta: potential.stockmayerDelta ?? undefined,
      lowerExplosionLimit: tagged(p.lowerExplosionLimit, 'gas'),
      upperExplosionLimit: tagged(p.upperExplosionLimit, 'gas'),
      ...CompoundPhaseConstants.thermo(p, 'gas'),
    });
  }

  private static liquid(p: CompoundDataProperties): PhaseConstants {
    const tagged = CompoundPhaseConstants.tagged;
    return CompoundPhaseConstants.published({
      density298_kg_m3:
        tagged(p.density, 'liquid') ?? CompoundPhaseConstants.untaggedLiquidDensity(p),
      molarVolume_m3_mol: tagged(p.liquidMolarVolume, 'liquid'),
      viscosity298_Pa_s: tagged(p.viscosity, 'liquid'),
      thermalConductivity298_WmK: tagged(p.thermalConductivity, 'liquid'),
      solubilityParameter_Pa05: tagged(p.solubilityParameter, 'liquid'),
      waterSolubility: tagged(p.waterSolubility, 'liquid'),
      ...CompoundPhaseConstants.thermo(p, 'liquid'),
    });
  }

  private static solid(record: CompoundDataRecord, p: CompoundDataProperties): PhaseConstants {
    return CompoundPhaseConstants.published({
      density298_kg_m3: CompoundSolidDensity.ofRecord(record),
      molarVolume_m3_mol: CompoundPhaseConstants.tagged(p.molarVolume, 'solid'),
      ...CompoundPhaseConstants.thermo(p, 'solid'),
    });
  }

  private static thermo(p: CompoundDataProperties, phase: CompoundDataPhase): PhaseConstants {
    const tagged = CompoundPhaseConstants.tagged;
    return {
      heatCapacity298_J_molK: tagged(p.heatCapacity298, phase),
      enthalpyFormation298_J_mol: tagged(p.enthalpyFormation298, phase),
      entropy298_J_molK: tagged(p.entropy298, phase),
      gibbsEnergy298_J_mol: tagged(p.gibbsEnergy298, phase),
      enthalpyCombustion_J_mol: tagged(p.enthalpyCombustion, phase),
    };
  }

  /** A density row without a phase is a room-temperature value: liquid only when Tm < 298.15 K < Tb. */
  private static untaggedLiquidDensity(p: CompoundDataProperties): number | undefined {
    const T = STANDARD_CONDITIONS.THERMOCHEMICAL_REFERENCE_TEMPERATURE_K;
    const Tm = CompoundPhaseConstants.first(p.meltingPoint);
    const Tb = CompoundPhaseConstants.first(p.boilingPoint);
    if (Tm === undefined || Tb === undefined || Tm >= T || Tb <= T) return undefined;
    const value = p.density?.find((row) => row.phase === undefined)?.value;
    return value !== undefined && value > 0 ? value : undefined;
  }

  private static first(rows: CompoundDataPropertyValue[] | undefined): number | undefined {
    return rows?.find((row) => Number.isFinite(row.value))?.value;
  }

  private static tagged(
    rows: CompoundDataPropertyValue[] | undefined,
    phase: CompoundDataPhase,
  ): number | undefined {
    return rows?.find((row) => row.phase === phase && Number.isFinite(row.value))?.value;
  }

  /** Drop the fields without a published value. */
  private static published(values: PhaseConstants): PhaseConstants {
    return Object.fromEntries(
      Object.entries(values).filter(([, value]) => typeof value === 'number'),
    ) as PhaseConstants;
  }
}
