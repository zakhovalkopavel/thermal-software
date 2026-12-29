import { Box } from '@mui/material';
import { HTC_SKETCH } from './constants/htc-sketch.constants';
import { HTC_GEOMETRY_SKETCHES } from './data/htc-geometry-sketches.data';

export function HtcGeometrySketch({ geometry }: { geometry: string }) {
  const sketch = HTC_GEOMETRY_SKETCHES[geometry];
  if (!sketch) return null;
  return (
    <Box
      component="svg"
      viewBox={sketch.viewBox}
      role="img"
      aria-label="Form dimensions"
      sx={{ width: 160, height: 110, flexShrink: 0, color: 'text.secondary' }}
    >
      {sketch.strokes.map((stroke, index) => (
        <path
          key={`${stroke.d}-${index}`}
          d={stroke.d}
          fill={stroke.fill ?? 'none'}
          fillOpacity={stroke.fill ? HTC_SKETCH.fillOpacity : 1}
          stroke={stroke.color ?? 'currentColor'}
          strokeWidth={stroke.width ?? (stroke.color ? HTC_SKETCH.dimWidth : HTC_SKETCH.outlineWidth)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {sketch.labels.map((label) => (
        <text
          key={`${label.key}-${label.x}-${label.y}`}
          x={label.x}
          y={label.y}
          fontSize={11}
          fill={label.color}
        >
          {label.key}
        </text>
      ))}
    </Box>
  );
}
