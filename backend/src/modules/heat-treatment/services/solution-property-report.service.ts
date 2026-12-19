import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { CONDE_REPORT_PROPERTIES } from '../constants/conde-report-properties.constants';
import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { SolutionSoluteId } from '../enums/solution-solute-id.enum';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';
import { ValueBasis } from '../types/value-basis.type';
import { SolutionDataStore } from '../utils/solution-data-store';

/** Conde covers LiCl; the solute stays outside SOLUTION_REGISTRY (gap G10). */
const LICL_SOLUTE = 'LiCl';

const REFUSED_WITHOUT_WATER_FACTOR = new Set([
  'viscosity',
  'thermalConductivity',
  'heatCapacity',
]);

/**
 * Property × salt × range table for the solution algorithm (step A6).
 * Stated uncertainty is recorded only when the source printed one.
 */
@Injectable()
export class SolutionPropertyReportService {
  writeReport(): string {
    const lines = [
      '# Solution property coverage',
      '',
      `Generated: ${new Date().toISOString()}`,
      '',
      'Verification examples are not evaluated here (step D11).',
      'A property outside its registered range is refused by `SolutionPropertyService`.',
      '',
      '| Solute | Property | Ref | Concentration | Stated uncertainty | Evaluator |',
      '|---|---|---|---|---|---|',
    ];
    const rows = this.correlations();
    for (const solute of this.solutes()) {
      for (const property of CONDE_REPORT_PROPERTIES) {
        const matches = rows.filter((row) => row.solute === solute && row.property === property);
        lines.push(this.line(solute, property, matches));
      }
    }
    const reportDir = this.resolveReportDir();
    fs.mkdirSync(reportDir, { recursive: true });
    const outPath = path.join(reportDir, 'solution-property-coverage.md');
    fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
    return outPath;
  }

  private line(
    solute: string,
    property: string,
    matches: SolutionPropertyCorrelation[],
  ): string {
    if (matches.length === 0) {
      return `| ${solute} | ${property} | — | — | — | refused: no registered correlation |`;
    }
    const ref = SolutionPropertyReportService.literatureRef(matches[0].basis);
    const low = Math.min(...matches.map((row) => row.validRange.concentrationMin));
    const high = Math.max(...matches.map((row) => row.validRange.concentrationMax));
    const evaluator = REFUSED_WITHOUT_WATER_FACTOR.has(property)
      ? 'refused: pure-water factor not in the correlation'
      : 'evaluated inside the registered range';
    return `| ${solute} | ${property} | ${ref} | ${low}–${high} | not stated | ${evaluator} |`;
  }

  private static literatureRef(basis: ValueBasis): string {
    return 'ref' in basis ? basis.ref : '—';
  }

  private solutes(): string[] {
    return [...Object.values(SolutionSoluteId), LICL_SOLUTE];
  }

  private correlations(): SolutionPropertyCorrelation[] {
    const rows: SolutionPropertyCorrelation[] = [];
    for (const property of CONDE_REPORT_PROPERTIES) {
      rows.push(
        ...SolutionDataStore.correlationsInModel(property, SOLUTION_DATA_MODEL.CONDE_2014),
      );
    }
    return rows;
  }

  private resolveReportDir(): string {
    for (let dir = __dirname; ; dir = path.dirname(dir)) {
      const marker = path.join(dir, 'shared', 'processed', 'heat-treatment', 'index.json');
      if (fs.existsSync(marker)) return path.join(dir, 'tmp', 'reports', 'solutions');
      if (path.dirname(dir) === dir) {
        throw new Error(`project root not found above ${__dirname}`);
      }
    }
  }
}
