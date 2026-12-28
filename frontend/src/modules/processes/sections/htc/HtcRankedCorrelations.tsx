import { useState } from 'react';
import { Box, Button, Collapse, List, ListItem, Typography } from '@mui/material';
import { HTC_RANKED } from './constants/htc-ranked.constants';
import { formatHtcRankedCorrelation } from './mappers/format-htc-ranked-correlation.mapper';
import { splitHtcRankedCorrelations } from './mappers/htc-ranked-correlation-split.mapper';
import type { RankedCorrelation } from './types/ranked-correlation.type';

export function HtcRankedCorrelations({
  ranked,
  compareAll,
  compareKeys,
  preferredCorrelation,
}: {
  ranked: RankedCorrelation[];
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
  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        {HTC_RANKED.title}
      </Typography>
      <List dense disablePadding>
        {visible.map((item) => (
          <ListItem key={item.name} disableGutters sx={{ py: 0 }}>
            <Typography variant="body2" color="text.secondary">
              {formatHtcRankedCorrelation(item)}
            </Typography>
          </ListItem>
        ))}
      </List>
      {collapsed.length > 0 && (
        <>
          <Button size="small" onClick={() => setOpen((current) => !current)}>
            {open ? HTC_RANKED.hideMore : HTC_RANKED.showMore}
          </Button>
          <Collapse in={open} unmountOnExit>
            <List dense disablePadding>
              {collapsed.map((item) => (
                <ListItem key={item.name} disableGutters sx={{ py: 0 }}>
                  <Typography variant="body2" color="text.secondary">
                    {formatHtcRankedCorrelation(item)}
                  </Typography>
                </ListItem>
              ))}
            </List>
          </Collapse>
        </>
      )}
    </Box>
  );
}
