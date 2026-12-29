import { describe, expect, it } from 'vitest';
import { HTC_SKETCH_DIM_COLOR } from '../constants/htc-sketch-dim-color.constants';
import { HTC_GEOMETRY_SKETCHES } from './htc-geometry-sketches.data';

describe('htc › geometry sketches', () => {
  it('colours every dimension letter with a matching face, radius, or length', () => {
    for (const [geometry, sketch] of Object.entries(HTC_GEOMETRY_SKETCHES)) {
      const strokeColors = new Set(sketch.strokes.map((stroke) => stroke.color).filter(Boolean));
      for (const label of sketch.labels) {
        if (label.key === 'ε') continue;
        expect(strokeColors.has(label.color), `${geometry} ${label.key}`).toBe(true);
      }
    }
  });

  it('draws packed-bed particle diameter across one particle', () => {
    for (const key of ['packed_bed', 'fluidized_bed'] as const) {
      const sketch = HTC_GEOMETRY_SKETCHES[key];
      const diameter = sketch.strokes.find((stroke) => stroke.color === HTC_SKETCH_DIM_COLOR.a);
      expect(diameter?.d.startsWith('M')).toBe(true);
      const nums = diameter?.d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      expect(nums).toHaveLength(4);
      const span = Math.hypot(nums[2] - nums[0], nums[3] - nums[1]);
      expect(span).toBeGreaterThan(18);
      expect(span).toBeLessThan(28);
    }
  });

  it('fills rectangular faces in the matching dimension colour', () => {
    const sketch = HTC_GEOMETRY_SKETCHES.duct_rectangular;
    const fills = sketch.strokes.filter((stroke) => stroke.fill);
    expect(fills.map((stroke) => stroke.fill)).toEqual([
      HTC_SKETCH_DIM_COLOR.a,
      HTC_SKETCH_DIM_COLOR.b,
      HTC_SKETCH_DIM_COLOR.L,
    ]);
  });

  it('draws an angle between concentric inner and outer radii', () => {
    for (const key of ['concentric_cylinders', 'concentric_spheres'] as const) {
      const sketch = HTC_GEOMETRY_SKETCHES[key];
      const radii = sketch.strokes.filter((stroke) => stroke.color);
      expect(radii).toHaveLength(2);
      expect(radii[0]?.d).not.toBe(radii[1]?.d);
      expect(radii[0]?.d.includes(' h')).toBe(false);
      expect(radii[1]?.d.includes(' h')).toBe(false);
      expect(sketch.strokes.some((stroke) => !stroke.color && stroke.d.includes(' A'))).toBe(true);
    }
  });
});
