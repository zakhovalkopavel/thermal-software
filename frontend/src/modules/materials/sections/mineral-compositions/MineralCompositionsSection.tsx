import { Box, Stack, Typography } from '@mui/material';
import { SectionIntro } from '@/modules/cms/components/SectionIntro';
import { SECTION_INFO_PATHS } from '@/modules/cms/constants/section-info-paths.constants';
import { MixProvider } from './mix/MixContext';
import { MixWorkspace } from './MixWorkspace';

export function MineralCompositionsSection() {
  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="h5">Mineral compositions</Typography>
        <SectionIntro infoPath={SECTION_INFO_PATHS.mineralCompositions} />
      </Box>
      <MixProvider>
        <MixWorkspace />
      </MixProvider>
    </Stack>
  );
}
