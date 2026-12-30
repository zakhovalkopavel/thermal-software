import { Box, Slider, Stack, Typography } from '@mui/material';
import { formatValue } from '@/shared/ui/calc';
import { HTC_UI } from './constants/htc-ui.constants';
import { sliderStepToVelocity } from './mappers/slider-step-to-velocity.mapper';
import { velocityToSliderStep } from './mappers/velocity-to-slider-step.mapper';
import type { VelocityRange } from './types/velocity-range.type';

/** Logarithmic flow-velocity slider: one value gives one handle, two values give an interval. */
export function HtcVelocitySlider({
  label,
  values_m_s,
  range,
  onChange,
}: {
  label: string;
  values_m_s: number[];
  range: VelocityRange | undefined;
  onChange: (values_m_s: number[]) => void;
}) {
  const steps = values_m_s.map((value) => (range ? velocityToSliderStep(value, range) : 0));
  const marks = range && [
    { value: 0, label: formatValue(range.from_m_s) },
    { value: HTC_UI.velocitySliderSteps, label: formatValue(range.to_m_s) },
  ];

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {range ? values_m_s.map((value) => formatValue(value)).join(' – ') : '—'} m/s
        </Typography>
      </Stack>
      <Box sx={{ px: 2 }}>
        <Slider
          size="small"
          disabled={!range}
          min={0}
          max={HTC_UI.velocitySliderSteps}
          step={1}
          value={steps.length === 1 ? steps[0] : steps}
          marks={marks}
          getAriaLabel={(index) => (steps.length === 1 ? label : `${label} ${index === 0 ? 'from' : 'to'}`)}
          getAriaValueText={(_, index) => `${formatValue(values_m_s[index])} m/s`}
          onChange={(_, next) => range && onChange([next].flat().map((step) => sliderStepToVelocity(step, range)))}
        />
      </Box>
    </Box>
  );
}
