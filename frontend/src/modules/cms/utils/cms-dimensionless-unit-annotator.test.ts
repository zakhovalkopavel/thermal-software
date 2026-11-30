import { describe, expect, it } from 'vitest';
import { CmsDimensionlessUnitAnnotator } from './cms-dimensionless-unit-annotator';

describe('CmsDimensionlessUnitAnnotator', () => {
  it('wraps [–] with an abbr titled dimensionless', () => {
    const html = '<h3>ω — Acentric factor [–]</h3><p>ok</p>';
    const out = CmsDimensionlessUnitAnnotator.annotateHtml(html);
    expect(out).toContain('title="dimensionless"');
    expect(out).toContain('>[–]</abbr>');
    expect(out).toContain('Acentric factor');
  });

  it('leaves HTML without [–] unchanged', () => {
    const html = '<p>Cp [J/(kg·K)]</p>';
    expect(CmsDimensionlessUnitAnnotator.annotateHtml(html)).toBe(html);
  });
});
