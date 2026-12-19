import * as fs from 'fs';
import * as path from 'path';
import { CompoundData } from '../../../common/thermal/utils/compound-data/compound-data';
import { CompoundDataRecord } from '../../../common/thermal/utils/compound-data/types/record/compound-data-record.type';
import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { SolutionDataCompound } from '../types/solution-data-compound.type';
import { SolutionDataModel } from '../types/solution-data-model.type';
import { SolutionDataSoluteBlock } from '../types/solution-data-solute-block.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';
import { PropertyIdToKebab } from './property-id-to-kebab';

/**
 * Loads solution coefficients via compound-data → solution-data.
 * Does not read `shared/processed/solution/<source>/` trees.
 */
export class SolutionDataStore {
  private static formulaCache: Map<string, string> | undefined;
  private static compoundCache = new Map<string, SolutionDataCompound>();
  private static modelCache = new Map<string, SolutionDataModel>();

  /** Molar mass [kg/mol] from the linked compound-data record. */
  static molarMassKgMol(solute: string): number | undefined {
    const record = SolutionDataStore.compoundRecord(solute);
    return record?.Mr !== undefined && record.Mr > 0 ? record.Mr : undefined;
  }

  /** First correlation for solute + property + model (via compound approximations). */
  static correlation(
    solute: string,
    property: string,
    modelId: string = SOLUTION_DATA_MODEL.ZEMAITIS_1986,
  ): SolutionPropertyCorrelation | undefined {
    return SolutionDataStore.correlations(solute, property, modelId)[0];
  }

  /** All correlations for one solute + property + model. */
  static correlations(
    solute: string,
    property: string,
    modelId: string,
  ): SolutionPropertyCorrelation[] {
    const block = SolutionDataStore.soluteBlock(solute, property, modelId);
    if (!block?.correlations?.length) return [];
    return block.correlations.filter((row) => row.property === property);
  }

  /**
   * Every correlation in a model file for one property
   * (report / catalog; no compound-data discovery required).
   */
  static correlationsInModel(
    property: string,
    modelId: string,
  ): SolutionPropertyCorrelation[] {
    const model = SolutionDataStore.loadModel(
      SolutionDataStore.modelRelativePath(property, modelId),
    );
    if (!model) return [];
    const rows: SolutionPropertyCorrelation[] = [];
    for (const block of Object.values(model.solutes ?? {})) {
      for (const row of block.correlations ?? []) {
        if (row.property === property) rows.push(row);
      }
    }
    return rows;
  }

  /** Non-correlation solute payload (e.g. Laliberté density coefficients). */
  static soluteBlock(
    solute: string,
    property: string,
    modelId: string,
  ): SolutionDataSoluteBlock | undefined {
    const model = SolutionDataStore.modelForLink(solute, property, modelId);
    if (!model) return undefined;
    const record = SolutionDataStore.compoundRecord(solute);
    const solutionId = SolutionDataStore.solutionId(solute, record);
    if (!solutionId) return undefined;
    return model.solutes?.[solutionId] ?? model.solutes?.[solute];
  }

  /** Model ids listed under compound approximations for this property. */
  static linkedModelIds(solute: string, property: string): string[] {
    const record = SolutionDataStore.compoundRecord(solute);
    const solutionId = SolutionDataStore.solutionId(solute, record);
    if (!solutionId) return [];
    const compound = SolutionDataStore.loadCompound(solutionId);
    const links = compound.approximations?.[property] ?? [];
    return links.map((row) => row.model).filter((id): id is string => typeof id === 'string');
  }

  /** Loaded model for a compound approximation link. */
  static modelForLink(
    solute: string,
    property: string,
    modelId: string,
  ): SolutionDataModel | undefined {
    const record = SolutionDataStore.compoundRecord(solute);
    const solutionId = SolutionDataStore.solutionId(solute, record);
    if (!solutionId) return undefined;
    const compound = SolutionDataStore.loadCompound(solutionId);
    const links = compound.approximations?.[property];
    const link = links?.find((row) => row.model === modelId);
    if (link) return SolutionDataStore.loadModel(link.path);
    return SolutionDataStore.loadModelFile(property, modelId);
  }

  /** Model file at a known path (Aseyev methods constants, etc.). */
  static loadModelFile(
    property: string,
    modelId: string,
  ): SolutionDataModel | undefined {
    return SolutionDataStore.loadModel(
      SolutionDataStore.modelRelativePath(property, modelId),
    );
  }

  /** Experimental density groups from the solution-data compound file. */
  static experimentalProperty(
    solute: string,
    property: string,
  ): Array<Record<string, unknown>> | undefined {
    const record = SolutionDataStore.compoundRecord(solute);
    const solutionId = SolutionDataStore.solutionId(solute, record);
    if (!solutionId) return undefined;
    const compound = SolutionDataStore.loadCompound(solutionId);
    const blocks = compound.experimental?.[property];
    return Array.isArray(blocks) ? blocks as Array<Record<string, unknown>> : undefined;
  }

  static chargeType(correlation: SolutionPropertyCorrelation): string | undefined {
    const value = correlation.auxiliaries?.chargeType;
    return typeof value === 'string' ? value : undefined;
  }

  static hasConcentrationLimit(correlation: SolutionPropertyCorrelation): boolean {
    return correlation.validRange.concentrationMax > 0;
  }

  static withinConcentration(
    correlation: SolutionPropertyCorrelation,
    concentration: number,
  ): boolean {
    if (!SolutionDataStore.hasConcentrationLimit(correlation)) return false;
    const { concentrationMin, concentrationMax } = correlation.validRange;
    return concentration >= concentrationMin && concentration <= concentrationMax;
  }

  static resetCache(): void {
    SolutionDataStore.formulaCache = undefined;
    SolutionDataStore.compoundCache.clear();
    SolutionDataStore.modelCache.clear();
  }

  /** Absolute path of `shared/processed/solution-data`. */
  static dataRoot(): string {
    return SolutionDataStore.root();
  }

  static modelRelativePath(property: string, modelId: string): string {
    return `models/${PropertyIdToKebab.convert(property)}/${modelId}.json`;
  }

  private static solutionId(
    solute: string,
    record: CompoundDataRecord | undefined,
  ): string | undefined {
    if (record?.solutionData) {
      const linked = path.join(
        SolutionDataStore.root(),
        'compounds',
        `${record.solutionData}.json`,
      );
      if (fs.existsSync(linked)) return record.solutionData;
    }
    const fallback = path.join(SolutionDataStore.root(), 'compounds', `${solute}.json`);
    return fs.existsSync(fallback) ? solute : undefined;
  }

  private static compoundRecord(solute: string): CompoundDataRecord | undefined {
    const compoundId = SolutionDataStore.compoundIdForFormula(solute);
    if (!compoundId) return undefined;
    const meta = CompoundData.loadIndex().compounds[compoundId];
    if (!meta) return undefined;
    return CompoundData.loadFile(meta.file).entries[meta.entry];
  }

  private static compoundIdForFormula(solute: string): string | undefined {
    SolutionDataStore.formulaCache ??= SolutionDataStore.buildFormulaCache();
    return SolutionDataStore.formulaCache.get(solute);
  }

  private static buildFormulaCache(): Map<string, string> {
    const map = new Map<string, string>();
    const index = CompoundData.loadIndex();
    for (const [compoundId, meta] of Object.entries(index.compounds)) {
      if (meta.displayFormula) map.set(meta.displayFormula, compoundId);
      if (meta.formula) map.set(meta.formula, compoundId);
    }
    return map;
  }

  private static loadCompound(solutionId: string): SolutionDataCompound {
    const cached = SolutionDataStore.compoundCache.get(solutionId);
    if (cached) return cached;
    const file = path.join(SolutionDataStore.root(), 'compounds', `${solutionId}.json`);
    if (!fs.existsSync(file)) {
      throw new Error(`solution-data compound ${solutionId} not found at ${file}`);
    }
    const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as SolutionDataCompound;
    SolutionDataStore.compoundCache.set(solutionId, doc);
    return doc;
  }

  private static loadModel(relativePath: string): SolutionDataModel | undefined {
    const cached = SolutionDataStore.modelCache.get(relativePath);
    if (cached) return cached;
    const file = path.join(SolutionDataStore.root(), relativePath);
    if (!fs.existsSync(file)) return undefined;
    const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as SolutionDataModel;
    SolutionDataStore.modelCache.set(relativePath, doc);
    return doc;
  }

  private static root(): string {
    for (let current = __dirname; ; current = path.dirname(current)) {
      const candidate = path.join(current, 'shared', 'processed', 'solution-data');
      if (fs.existsSync(candidate)) return candidate;
      if (path.dirname(current) === current) {
        throw new Error(`solution-data directory not found above ${__dirname}`);
      }
    }
  }
}
