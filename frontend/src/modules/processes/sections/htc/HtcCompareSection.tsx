import { useState } from 'react';
import { Checkbox, Collapse, FormControlLabel, Stack } from '@mui/material';
import { HTC_COMPARE } from './constants/htc-compare.constants';
import { HtcCollapseToggle } from './HtcCollapseToggle';
import { htcCorrelationTitle } from './mappers/htc-correlation-title.mapper';
import type { CorrelationInfo } from './types/correlation-info.type';
import type { HtcDraft } from './types/htc-draft.type';

export function HtcCompareSection({
  draft,
  ordered,
  onDraft,
}: {
  draft: HtcDraft;
  ordered: CorrelationInfo[];
  onDraft: (next: HtcDraft) => void;
}) {
  const [open, setOpen] = useState(false);
  const toggleKey = (name: string, checked: boolean) => {
    const compareKeys = checked
      ? [...draft.compareKeys.filter((key) => key !== name), name]
      : draft.compareKeys.filter((key) => key !== name);
    onDraft({ ...draft, compareKeys, compareAll: false });
  };

  return (
    <Stack>
      <FormControlLabel
        control={
          <Checkbox
            checked={draft.compareAll}
            onChange={(event) =>
              onDraft({
                ...draft,
                compareAll: event.target.checked,
                compareKeys: event.target.checked ? [] : draft.compareKeys,
              })
            }
          />
        }
        label={HTC_COMPARE.all}
      />
      {!draft.compareAll && ordered.length > 0 && (
        <>
          {!open && <HtcCollapseToggle open={false} onToggle={() => setOpen(true)} />}
          <Collapse in={open} unmountOnExit>
            <Stack>
              {ordered.map((item) => (
                <FormControlLabel
                  key={item.name}
                  control={
                    <Checkbox
                      checked={draft.compareKeys.includes(item.name)}
                      onChange={(event) => toggleKey(item.name, event.target.checked)}
                    />
                  }
                  label={`${HTC_COMPARE.keyPrefix}${htcCorrelationTitle(item.name, ordered)}`}
                />
              ))}
              <HtcCollapseToggle open onToggle={() => setOpen(false)} />
            </Stack>
          </Collapse>
        </>
      )}
    </Stack>
  );
}
