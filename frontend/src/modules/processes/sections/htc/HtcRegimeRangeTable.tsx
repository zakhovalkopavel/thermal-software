import { Box, Table, TableBody, TableCell, TableContainer, TableRow } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { HtcSatSymbol } from './HtcSatSymbol';
import type { HtcRegimeHintRow } from './types/htc-regime-hint-row.type';
import type { RegimeHint } from './types/regime-hint.type';

export function HtcRegimeRangeTable({
  hint,
  rows,
}: {
  hint: RegimeHint;
  rows: HtcRegimeHintRow[];
}) {
  if (rows.length === 0) return null;
  return (
    <TableContainer sx={{ width: '100%' }}>
      <Table size="small" sx={{ width: '100%' }}>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key}>
              <TableCell
                align="left"
                sx={row.emphasis ? { color: 'info.main', fontWeight: 600 } : undefined}
              >
                {row.satLabel ? <HtcSatSymbol /> : row.label}
              </TableCell>
              <TableCell
                align="left"
                sx={row.emphasis ? { color: 'info.main', fontWeight: 600 } : undefined}
              >
                {row.key === 'probable' ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                    <Box component="span" sx={{ color: hint.regime ? 'info.main' : 'warning.main', fontWeight: 600 }}>
                      {row.value}
                    </Box>
                    <InfoOutlinedIcon fontSize="small" color={hint.regime ? 'info' : 'warning'} />
                  </Box>
                ) : (
                  row.value
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
