import { DIMENSIONLESS_UNIT } from '@/shared/constants/dimensionless-unit.constants';

const CLASS_NAME = 'cms-dimensionless-unit';

/**
 * Wraps every bare `[–]` in CMS HTML with an abbr so hover shows “dimensionless”.
 * Runs on the HTML string before mount (safe for KaTeX / Mermaid sources).
 */
export class CmsDimensionlessUnitAnnotator {
  static annotateHtml(html: string): string {
    if (!html.includes(DIMENSIONLESS_UNIT.BRACKETED)) return html;
    const titled = `<abbr class="${CLASS_NAME}" title="${DIMENSIONLESS_UNIT.LABEL}">${DIMENSIONLESS_UNIT.BRACKETED}</abbr>`;
    return html.split(DIMENSIONLESS_UNIT.BRACKETED).join(titled);
  }
}
