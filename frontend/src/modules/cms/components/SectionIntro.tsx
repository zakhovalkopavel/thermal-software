import { Box, Button, Stack } from '@mui/material';
import { useCallback, useLayoutEffect, useState } from 'react';
import { CMS_HTML_CONTENT } from '../constants/cms-html-content.constants';
import { useCmsDocumentMeta } from '../hooks/useCmsDocumentMeta';
import { useCmsPage } from '../hooks/useCmsPage';
import type { PropertyTerm } from '../types/property-term.type';
import { StickyAnchorScroll } from '../utils/sticky-anchor-scroll';
import { HtmlContent } from './HtmlContent';
import { PropertyTokenText } from './PropertyTokenText';

type SectionIntroProps = {
  infoPath: string;
  fallbackResume?: string;
};

export function SectionIntro({ infoPath, fallbackResume }: SectionIntroProps) {
  const page = useCmsPage(infoPath);
  useCmsDocumentMeta(page.data);
  const [expanded, setExpanded] = useState(false);
  const [pendingAnchorId, setPendingAnchorId] = useState<string | null>(null);

  const resume = page.data?.resume?.trim() || fallbackResume?.trim() || '';
  const bodyHtml = page.data?.bodyHtml?.trim() || '';

  const expandToTerm = useCallback((term: PropertyTerm) => {
    setExpanded(true);
    setPendingAnchorId(term.anchorId);
  }, []);

  useLayoutEffect(() => {
    if (!pendingAnchorId || !expanded) {
      return;
    }
    StickyAnchorScroll.toId(pendingAnchorId);
    setPendingAnchorId(null);
  }, [pendingAnchorId, expanded, bodyHtml]);

  if (!resume && !bodyHtml) {
    return null;
  }

  if (expanded && bodyHtml) {
    return (
      <Stack spacing={1} sx={{ ...CMS_HTML_CONTENT.infoBlockSx, mb: 0.5 }}>
        <HtmlContent html={bodyHtml} />
        <Box>
          <Button size="small" onClick={() => setExpanded(false)}>
            less
          </Button>
        </Box>
      </Stack>
    );
  }

  if (!resume) {
    return null;
  }

  return (
    <Stack spacing={0.5} sx={{ ...CMS_HTML_CONTENT.infoBlockSx, mb: 0.5 }}>
      <Box>
        <PropertyTokenText text={resume} onTokenActivate={bodyHtml ? expandToTerm : undefined} />
        {bodyHtml ? (
          <>
            {' '}
            <Button size="small" onClick={() => setExpanded(true)} sx={{ verticalAlign: 'baseline', minWidth: 0, px: 0.5 }}>
              … more
            </Button>
          </>
        ) : null}
      </Box>
    </Stack>
  );
}
