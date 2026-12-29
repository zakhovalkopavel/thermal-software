import { Box } from '@mui/material';
import { HTC_GEOMETRY_FORMS } from './constants/htc-geometry-forms.constants';
import { HTC_SKETCH } from './constants/htc-sketch.constants';
import { htcGeometrySketchUrl } from './mappers/htc-geometry-sketch-url.mapper';

export function HtcGeometrySketch({ geometry }: { geometry: string }) {
  const url = htcGeometrySketchUrl(geometry);
  if (!url) return null;
  const name = HTC_GEOMETRY_FORMS.labels[geometry as keyof typeof HTC_GEOMETRY_FORMS.labels] ?? 'Form';
  return (
    <Box
      component="img"
      src={url}
      alt={`${name} dimensions`}
      width={HTC_SKETCH.width}
      height={HTC_SKETCH.height}
      sx={{ flexShrink: 0 }}
    />
  );
}
