import { useState } from 'react';
import { Box, Collapse, List, ListItem, Typography } from '@mui/material';
import { HTC_RANKED } from './constants/htc-ranked.constants';
import { HtcCollapseToggle } from './HtcCollapseToggle';
import { formatHtcRankedCorrelation } from './mappers/format-htc-ranked-correlation.mapper';
import { htcCorrelationTitle } from './mappers/htc-correlation-title.mapper';
import { splitHtcRankedCorrelations } from './mappers/htc-ranked-correlation-split.mapper';
import type { CorrelationInfo } from './types/correlation-info.type';
import type { RankedCorrelation } from './types/ranked-correlation.type';

export function HtcRankedCorrelations({
  ranked,
  correlations,
  compareAll,
  compareKeys,
  preferredCorrelation,
}: {
  ranked: RankedCorrelation[];
  correlations: CorrelationInfo[];
  compareAll?: boolean;
  compareKeys?: string[];
  preferredCorrelation?: string;
}) {
  const [open, setOpen] = useState(false);
  const { visible, collapsed } = splitHtcRankedCorrelations(ranked, {
    compareAll,
    compareKeys,
    preferredCorrelation,
  });
  const line = (item: RankedCorrelation) =>
    formatHtcRankedCorrelation(item, htcCorrelationTitle(item.name, correlations));
  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        {HTC_RANKED.title}
      </Typography>
      <List dense disablePadding>
        {visible.map((item) => (
          <ListItem key={item.name} disableGutters sx={{ py: 0 }}>
            <Typography variant="body2" color="text.secondary">
              {line(item)}
            </Typography>
          </ListItem>
        ))}
      </List>
      {collapsed.length > 0 && (
        <>
          {!open && <HtcCollapseToggle open={false} onToggle={() => setOpen(true)} />}
          <Collapse in={open} unmountOnExit>
            <List dense disablePadding>
              {collapsed.map((item) => (
                <ListItem key={item.name} disableGutters sx={{ py: 0 }}>
                  <Typography variant="body2" color="text.secondary">
                    {line(item)}
                  </Typography>
                </ListItem>
              ))}
            </List>
            <HtcCollapseToggle open onToggle={() => setOpen(false)} />
          </Collapse>
        </>
      )}
    </Box>
  );
}
