import { describe, expect, it } from 'vitest';
import { GEOMETRY_FORM_DIMENSIONS } from '../constants/geometry-form-dimensions.constants';
import { HTC_GEOMETRY_FORMS } from '../constants/htc-geometry-forms.constants';
import { htcGeometrySketchUrl } from './htc-geometry-sketch-url.mapper';

const SKETCH_SOURCES = import.meta.glob<string>('../assets/geometry-sketches/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
});

/** Fields without a mark: roughness is too small to read, the row count is not a length. */
const UNMARKED_FIELDS: Record<string, string[]> = {
  pipe_circular: ['e'],
  tube_bank_inline: ['N_L'],
  tube_bank_staggered: ['N_L'],
};

const FORM_KEYS = Object.keys(HTC_GEOMETRY_FORMS.labels);

describe('htc › geometry sketch url', () => {
  it.each(FORM_KEYS)('has a sketch for %s', (key) => {
    expect(htcGeometrySketchUrl(key)).toContain(`${key.replace(/_/g, '-')}.svg`);
  });

  it.each(FORM_KEYS)('marks every dimension field of %s', (key) => {
    const svg = SKETCH_SOURCES[`../assets/geometry-sketches/${key.replace(/_/g, '-')}.svg`];
    const marked = [...svg.matchAll(/id="dim-(\w+)"/g)].map((match) => match[1]).sort();
    const fields = Object.keys(GEOMETRY_FORM_DIMENSIONS[key] ?? {})
      .filter((field) => !UNMARKED_FIELDS[key]?.includes(field))
      .sort();
    expect(marked).toEqual(fields);
  });

  it('returns null for a key without a sketch', () => {
    expect(htcGeometrySketchUrl('unknown_shape')).toBeNull();
  });
});
