import * as fs from 'fs';
import * as path from 'path';
import { AqueousPhaseSystem } from '../types/aqueous-phase-system.type';
import { AqueousCurve } from './aqueous-curve';
import { AqueousFreezingPath } from './aqueous-freezing-path';

/**
 * Loads confirmed `shared/processed/aqueous-phase-diagrams/systems/<Salt>-H2O.json`.
 * Unconfirmed candidates are unused. Cache only; call `resetCache()` in tests.
 */
export class AqueousDiagramStore {
  private static cache = new Map<string, AqueousPhaseSystem | undefined>();
  private static formulaCache: string[] | undefined;

  static systemName(solute: string): string {
    return `${solute}-H2O`;
  }

  static soluteFromSystem(system: string): string {
    return system.endsWith('-H2O') ? system.slice(0, -4) : system;
  }

  /** Confirmed system, or undefined when the file is missing or unconfirmed. */
  static load(solute: string): AqueousPhaseSystem | undefined {
    if (AqueousDiagramStore.cache.has(solute)) {
      return AqueousDiagramStore.cache.get(solute);
    }
    const file = path.join(AqueousDiagramStore.systemsDir(), `${AqueousDiagramStore.systemName(solute)}.json`);
    if (!fs.existsSync(file)) {
      AqueousDiagramStore.cache.set(solute, undefined);
      return undefined;
    }
    const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as AqueousPhaseSystem;
    const confirmed = Boolean(doc.digitization?.confirmedAt);
    const value = confirmed ? doc : undefined;
    AqueousDiagramStore.cache.set(solute, value);
    return value;
  }

  static isConfirmed(solute: string): boolean {
    return AqueousDiagramStore.load(solute) !== undefined;
  }

  /** Confirmed systems whose used branches store fits. */
  static listReadyFormulas(): string[] {
    AqueousDiagramStore.formulaCache ??= AqueousDiagramStore.scanReady();
    return AqueousDiagramStore.formulaCache;
  }

  static resetCache(): void {
    AqueousDiagramStore.cache.clear();
    AqueousDiagramStore.formulaCache = undefined;
  }

  private static scanReady(): string[] {
    const dir = AqueousDiagramStore.systemsDir();
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
      .filter((name) => name.endsWith('-H2O.json'))
      .map((name) => AqueousDiagramStore.soluteFromSystem(name.replace(/\.json$/, '')))
      .filter((solute) => AqueousDiagramStore.ready(solute))
      .sort();
  }

  private static ready(solute: string): boolean {
    const system = AqueousDiagramStore.load(solute);
    if (!system?.liquidus?.length) return false;
    const used = system.liquidus.filter((branch) => branch.phase);
    if (used.length === 0 || used.some((branch) => !AqueousCurve.hasFits(branch))) {
      return false;
    }
    return AqueousFreezingPath.freezingBranches(system).length > 0;
  }

  private static systemsDir(): string {
    for (let current = __dirname; ; current = path.dirname(current)) {
      const candidate = path.join(
        current,
        'shared',
        'processed',
        'aqueous-phase-diagrams',
        'systems',
      );
      if (fs.existsSync(candidate)) return candidate;
      if (path.dirname(current) === current) {
        throw new Error(`aqueous-phase-diagrams systems not found above ${__dirname}`);
      }
    }
  }
}
