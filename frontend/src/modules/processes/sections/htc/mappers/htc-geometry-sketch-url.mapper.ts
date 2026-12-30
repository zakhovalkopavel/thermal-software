const SKETCH_FOLDER = '../assets/geometry-sketches';

const SKETCH_URLS = import.meta.glob<string>('../assets/geometry-sketches/*.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});

/** URL of the dimension sketch for an object form, e.g. `pipe_circular` → `pipe-circular.svg`. */
export function htcGeometrySketchUrl(geometry: string): string | null {
  return SKETCH_URLS[`${SKETCH_FOLDER}/${geometry.replace(/_/g, '-')}.svg`] ?? null;
}
