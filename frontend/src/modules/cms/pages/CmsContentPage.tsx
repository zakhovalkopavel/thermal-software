import { Alert, Box, CircularProgress, Stack, Typography } from '@mui/material';
import { useLocation } from 'react-router-dom';
import { HtmlContent } from '../components/HtmlContent';
import { InfoPageBackLink } from '../components/InfoPageBackLink';
import { CMS_HTML_CONTENT } from '../constants/cms-html-content.constants';
import { useCmsDocumentMeta } from '../hooks/useCmsDocumentMeta';
import { useCmsPage } from '../hooks/useCmsPage';
import { CmsInlineMarkup } from '../utils/cms-inline-markup';

export function CmsContentPage() {
  const location = useLocation();
  const page = useCmsPage(location.pathname);
  useCmsDocumentMeta(page.data);

  if (page.isLoading) {
    return <CircularProgress />;
  }
  if (page.isError || !page.data) {
    return <Alert severity="warning">This page is not published yet.</Alert>;
  }

  const showChromeTitle = page.data.kind !== 'standalone';
  const isInfoPath = location.pathname.startsWith('/info/');
  const article = (
    <>
      {page.data.resume ? (
        <Typography color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
          {CmsInlineMarkup.render(page.data.resume)}
        </Typography>
      ) : null}
      {page.data.bodyHtml ? <HtmlContent html={page.data.bodyHtml} contained /> : null}
    </>
  );

  return (
    <Stack spacing={2} sx={{ ...CMS_HTML_CONTENT.columnSx, minWidth: 0 }}>
      {isInfoPath ? <InfoPageBackLink /> : null}
      {showChromeTitle ? (
        <Typography variant="h4" sx={{ overflowWrap: 'anywhere' }}>
          {page.data.title}
        </Typography>
      ) : null}
      {isInfoPath ? (
        <Box sx={{ ...CMS_HTML_CONTENT.infoBlockSx, display: 'flex', flexDirection: 'column', gap: 2 }}>{article}</Box>
      ) : (
        article
      )}
    </Stack>
  );
}
