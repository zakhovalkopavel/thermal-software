import type { ReactNode } from 'react';
import { Box, Grid, Paper, Stack, Typography } from '@mui/material';
import { SectionIntro } from '@/modules/cms/components/SectionIntro';

type CalculatorPageProps = {
  /** Omit when the section tab already names the calculator (e.g. Body geometry). */
  title?: ReactNode;
  description?: string;
  infoPath?: string;
  inputs: ReactNode;
  results: ReactNode;
  inputsWidth?: 'narrow' | 'wide';
};

export function CalculatorPage({
  title,
  description,
  infoPath,
  inputs,
  results,
  inputsWidth = 'narrow',
}: CalculatorPageProps) {
  const inputSize = inputsWidth === 'wide' ? { xs: 12, lg: 6 } : { xs: 12, md: 4, lg: 4 };
  const resultSize = inputsWidth === 'wide' ? { xs: 12, lg: 6 } : { xs: 12, md: 8, lg: 8 };
  return (
    <Stack spacing={2}>
      <Box>
        {title ? <Typography variant="h5">{title}</Typography> : null}
        {infoPath ? (
          <SectionIntro infoPath={infoPath} fallbackResume={description} />
        ) : description ? (
          <Typography color="text.secondary">{description}</Typography>
        ) : null}
      </Box>
      <Grid container spacing={3} alignItems="flex-start">
        <Grid size={inputSize}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            {inputs}
          </Paper>
        </Grid>
        <Grid size={resultSize}>{results}</Grid>
      </Grid>
    </Stack>
  );
}
