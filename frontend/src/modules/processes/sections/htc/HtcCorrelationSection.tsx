import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import { toValidityText } from './mappers/correlation-validity-text.mapper';
import { HtcCompareSection } from './HtcCompareSection';
import { HTC_REGIME } from './constants/htc-regime.constants';
import type { CorrelationInfo } from './types/correlation-info.type';
import type { FlowModeInfo } from './types/flow-mode-info.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcRegime } from './types/htc-regime.type';
import type { RankedCorrelation } from './types/ranked-correlation.type';

export function HtcCorrelationSection({
  draft,
  applicable,
  ranked,
  flowModes,
  solutionMode,
  onDraft,
  onApplyHint,
}: {
  draft: HtcDraft;
  applicable: CorrelationInfo[];
  ranked: RankedCorrelation[] | undefined;
  flowModes: FlowModeInfo[];
  solutionMode: boolean;
  onDraft: (next: HtcDraft) => void;
  onApplyHint: (regime: HtcRegime) => void;
}) {
  const preferred = applicable.find((item) => item.name === draft.preferredCorrelation);
  const ordered = ranked
    ? ranked.map((item) => applicable.find((corr) => corr.name === item.name)).filter((item): item is CorrelationInfo => Boolean(item))
    : applicable;
  const hintOptions = solutionMode
    ? HTC_REGIME.solutionOptions
    : draft.fluidMode === 'fluidized'
      ? HTC_REGIME.fluidizedOptions
      : HTC_REGIME.options;

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Correlations and regime</Typography>
      {!solutionMode && (
        <TextField
          select
          size="small"
          fullWidth
          label="Preferred correlation"
          value={preferred ? draft.preferredCorrelation : ''}
          onChange={(event) => onDraft({ ...draft, preferredCorrelation: event.target.value })}
          helperText={preferred ? `Valid for ${toValidityText(preferred) || 'any range listed by the backend'}` : 'Auto: the backend picks the documented correlation'}
        >
          <MenuItem value="">Auto</MenuItem>
          {ordered.map((item) => {
            const rank = ranked?.find((row) => row.name === item.name);
            return (
              <MenuItem key={item.name} value={item.name}>
                {rank ? `${rank.rank}. ` : ''}
                {item.title ?? item.name}
                {rank?.auto ? ' · Auto' : ''}
                {toValidityText(item) && (
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    {toValidityText(item)}
                  </Typography>
                )}
              </MenuItem>
            );
          })}
        </TextField>
      )}
      <HtcCompareSection draft={draft} ordered={ordered} onDraft={onDraft} />
      <TextField
        select
        size="small"
        fullWidth
        label="Regime"
        value={draft.regime}
        onChange={(event) => onApplyHint(event.target.value as HtcRegime)}
        helperText="Preselected from the predicted regime. You can change it."
      >
        {hintOptions.map((item) => (
          <MenuItem key={item.value} value={item.value}>
            {item.label}
          </MenuItem>
        ))}
      </TextField>
      {!solutionMode && draft.fluidMode !== 'fluidized' && (
        <TextField
          select
          size="small"
          fullWidth
          label="Force flow regime"
          value={draft.forceRegime}
          onChange={(event) => onDraft({ ...draft, forceRegime: event.target.value })}
        >
          <MenuItem value="">Auto-detect</MenuItem>
          {flowModes.map((mode) => (
            <MenuItem key={mode.key} value={mode.key}>
              {mode.key} — {mode.description}
            </MenuItem>
          ))}
        </TextField>
      )}
    </Stack>
  );
}
