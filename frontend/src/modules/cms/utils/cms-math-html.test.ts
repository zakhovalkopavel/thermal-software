import { describe, expect, it } from 'vitest';
import { CmsMathHtml } from './cms-math-html';

describe('CmsMathHtml', () => {
  it('escapes a less-than sign inside inline TeX', () => {
    expect(CmsMathHtml.escapeMarkup('<p>When $h_{\\mathrm{rad}}<h_{\\mathrm{conv}}$.</p>')).toBe(
      '<p>When $h_{\\mathrm{rad}}&lt;h_{\\mathrm{conv}}$.</p>',
    );
  });

  it('leaves HTML tags outside TeX unchanged', () => {
    expect(CmsMathHtml.escapeMarkup('<p>See <a href="#ref-1">[1]</a>.</p>')).toBe(
      '<p>See <a href="#ref-1">[1]</a>.</p>',
    );
  });

  it('keeps an HTML link that sits inside a TeX span', () => {
    expect(
      CmsMathHtml.escapeMarkup('$\\mathrm{Pr} <a href="#ref-2">[2]</a>$'),
    ).toBe('$\\mathrm{Pr} <a href="#ref-2">[2]</a>$');
  });
});
