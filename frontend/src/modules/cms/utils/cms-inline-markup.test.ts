import { describe, expect, it } from 'vitest';
import { CmsInlineMarkup } from './cms-inline-markup';

describe('CmsInlineMarkup', () => {
  it('leaves plain text unchanged', () => {
    expect(CmsInlineMarkup.split('α and CO₂')).toEqual([{ kind: 'text', value: 'α and CO₂' }]);
  });

  it('splits sub and sup tags', () => {
    expect(CmsInlineMarkup.split('α<sub>rad</sub> and T<sup>4</sup>')).toEqual([
      { kind: 'text', value: 'α' },
      { kind: 'sub', value: 'rad' },
      { kind: 'text', value: ' and T' },
      { kind: 'sup', value: '4' },
    ]);
  });
});
