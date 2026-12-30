import * as fs from 'fs';
import * as path from 'path';
import { CompoundData } from '../../../common/thermal/utils/compound-data/compound-data';
import { WANG_ANDERKO_SALT_IONS } from '../../heat-treatment/constants/wang-anderko-salt-ions.constants';
import { SolutionDataCompound } from '../../heat-treatment/types/solution-data-compound.type';
import { SolutionDataModel } from '../../heat-treatment/types/solution-data-model.type';
import { PropertyIdToKebab } from '../../heat-treatment/utils/property-id-to-kebab';
import { SolutionDataStore } from '../../heat-treatment/utils/solution-data-store';
import { SOLUTION_SALT_CATALOG } from '../constants/solution-salt-catalog.constants';
import { SolutionDataIndex } from '../types/solution-data-index.type';
import { SolutionSaltSummary } from '../types/solution-salt-summary.type';
import { AqueousDiagramStore } from './aqueous-diagram-store';

type Coverage = {
  measured: Set<string>;
  models: Set<string>;
  properties: Set<string>;
};

/**
 * Aqueous salts covered by a solution-data method, a measured property,
 * or a confirmed calculation-ready diagram.
 * The compound-data catalogue is used only to name and classify those salts.
 */
export class SolutionSaltCatalog {
  private static cache: SolutionSaltSummary[] | undefined;
  private static inorganicNames: Map<string, string> | undefined;
  private static organicFormulas: Set<string> | undefined;

  static list(): SolutionSaltSummary[] {
    SolutionSaltCatalog.cache ??= SolutionSaltCatalog.build();
    return SolutionSaltCatalog.cache;
  }

  static has(formula: string): boolean {
    return SolutionSaltCatalog.list().some((row) => row.formula === formula);
  }

  static resetCache(): void {
    SolutionSaltCatalog.cache = undefined;
    SolutionSaltCatalog.inorganicNames = undefined;
    SolutionSaltCatalog.organicFormulas = undefined;
    AqueousDiagramStore.resetCache();
  }

  private static build(): SolutionSaltSummary[] {
    const coverage = SolutionSaltCatalog.coverage();
    const candidates = [...coverage.keys()].filter((formula) =>
      SolutionSaltCatalog.isSelectableSalt(formula, coverage.get(formula)!),
    );
    const kept = candidates.filter(
      (formula) => !SolutionSaltCatalog.isTruncated(formula, candidates),
    );
    return kept
      .map((formula) => SolutionSaltCatalog.summary(formula, coverage.get(formula)!))
      .sort((left, right) => (left.formula < right.formula ? -1 : left.formula > right.formula ? 1 : 0));
  }

  private static coverage(): Map<string, Coverage> {
    const map = new Map<string, Coverage>();
    const index = SolutionSaltCatalog.index();
    for (const [formula, entry] of Object.entries(index.compounds.entries)) {
      const compound = SolutionSaltCatalog.readCompound(entry.path);
      const measured = Object.keys(compound.experimental ?? {});
      if (measured.length === 0) continue;
      const row = SolutionSaltCatalog.ensure(map, formula);
      for (const property of measured) {
        row.measured.add(property);
        row.properties.add(property);
      }
    }
    for (const entry of Object.values(index.models.entries)) {
      const model = SolutionSaltCatalog.readModel(entry.path);
      const property = SolutionSaltCatalog.apiProperty(entry.property);
      for (const formula of SolutionSaltCatalog.modelFormulas(model)) {
        const row = SolutionSaltCatalog.ensure(map, formula);
        row.models.add(entry.model);
        if (property) row.properties.add(property);
      }
    }
    for (const formula of Object.keys(WANG_ANDERKO_SALT_IONS)) {
      const row = SolutionSaltCatalog.ensure(map, formula);
      row.models.add('wang-anderko-2012');
      row.properties.add('thermalConductivity');
    }
    for (const formula of AqueousDiagramStore.listReadyFormulas()) {
      const row = SolutionSaltCatalog.ensure(map, formula);
      row.models.add('aqueous-phase-diagram');
      row.properties.add('boilingTemperature');
      row.properties.add('saturationConcentration');
      row.properties.add('freezeOutConcentration');
    }
    return map;
  }

  private static isSelectableSalt(formula: string, coverage: Coverage): boolean {
    if (coverage.measured.size === 0 && coverage.models.size === 0) return false;
    if (formula.includes(SOLUTION_SALT_CATALOG.MIXTURE_SEPARATOR)) return false;
    if (!SOLUTION_SALT_CATALOG.FORMULA_PATTERN.test(formula)) return false;
    if (formula.startsWith('H')) return false;
    if ((SOLUTION_SALT_CATALOG.NON_SALT_IDS as readonly string[]).includes(formula)) {
      return false;
    }
    if ((SOLUTION_SALT_CATALOG.OCR_JUNK_IDS as readonly string[]).includes(formula)) {
      return false;
    }
    if (formula.includes(')') !== formula.includes('(')) return false;
    if (/^[A-Z][a-z]{2,}$/.test(formula)) return false;
    if (SolutionSaltCatalog.organic().has(formula)) return false;
    if (SolutionSaltCatalog.inorganic().has(formula)) return true;
    return coverage.measured.size > 0 && SolutionSaltCatalog.looksInorganic(formula);
  }

  private static looksInorganic(formula: string): boolean {
    if (formula.startsWith('NH4') || formula.startsWith('(NH4)')) return true;
    if (/^C(?!a|d|e|o|r|s|u)/.test(formula)) return false;
    return /^[A-Z][a-z]?/.test(formula);
  }

  private static isTruncated(formula: string, candidates: string[]): boolean {
    return candidates.some((other) => {
      if (other === formula || !other.startsWith(formula)) return false;
      return /^\d/.test(other.slice(formula.length));
    });
  }

  private static summary(formula: string, coverage: Coverage): SolutionSaltSummary {
    return {
      formula,
      name: SolutionSaltCatalog.inorganic().get(formula) ?? formula,
      hasMeasured: coverage.measured.size > 0,
      models: [...coverage.models].sort(),
      properties: [...coverage.properties].sort(),
    };
  }

  private static modelFormulas(model: SolutionDataModel): string[] {
    const ids = new Set<string>(Object.keys(model.solutes ?? {}));
    for (const row of [...(model.salts ?? []), ...(model.systems ?? [])]) {
      if (row.formula) ids.add(row.formula);
    }
    for (const table of model.tables ?? []) {
      for (const group of table.groups ?? []) {
        if (group.formula) ids.add(group.formula);
      }
    }
    return [...ids];
  }

  private static apiProperty(folder: string): string | undefined {
    if (folder === 'water-activity' || folder === 'activity' || folder === 'vapor-pressure') {
      return 'waterActivity';
    }
    if ((SOLUTION_SALT_CATALOG.ACTIVITY_MODEL_PROPERTIES as readonly string[]).includes(folder)) {
      return 'meanIonicActivityCoefficient';
    }
    const camel = folder.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    return PropertyIdToKebab.convert(camel) === folder ? camel : undefined;
  }

  private static ensure(map: Map<string, Coverage>, formula: string): Coverage {
    const existing = map.get(formula);
    if (existing) return existing;
    const created = {
      measured: new Set<string>(),
      models: new Set<string>(),
      properties: new Set<string>(),
    };
    map.set(formula, created);
    return created;
  }

  private static index(): SolutionDataIndex {
    const file = path.join(SolutionDataStore.dataRoot(), 'index.json');
    return JSON.parse(fs.readFileSync(file, 'utf8')) as SolutionDataIndex;
  }

  private static readCompound(relativePath: string): SolutionDataCompound {
    const file = path.join(SolutionDataStore.dataRoot(), relativePath);
    return JSON.parse(fs.readFileSync(file, 'utf8')) as SolutionDataCompound;
  }

  private static readModel(relativePath: string): SolutionDataModel {
    const file = path.join(SolutionDataStore.dataRoot(), relativePath);
    return JSON.parse(fs.readFileSync(file, 'utf8')) as SolutionDataModel;
  }

  private static inorganic(): Map<string, string> {
    SolutionSaltCatalog.loadCompoundClasses();
    return SolutionSaltCatalog.inorganicNames!;
  }

  private static organic(): Set<string> {
    SolutionSaltCatalog.loadCompoundClasses();
    return SolutionSaltCatalog.organicFormulas!;
  }

  private static loadCompoundClasses(): void {
    if (SolutionSaltCatalog.inorganicNames && SolutionSaltCatalog.organicFormulas) return;
    const names = new Map<string, string>();
    const organic = new Set<string>();
    for (const meta of Object.values(CompoundData.loadIndex().compounds)) {
      const keys = [meta.formula, meta.displayFormula].filter((key): key is string => Boolean(key));
      for (const key of keys) {
        if (meta.class === 'organic') organic.add(key);
        if (meta.class === 'inorganic' && !names.has(key)) {
          names.set(key, meta.name ?? key);
        }
      }
    }
    SolutionSaltCatalog.inorganicNames = names;
    SolutionSaltCatalog.organicFormulas = organic;
  }
}
