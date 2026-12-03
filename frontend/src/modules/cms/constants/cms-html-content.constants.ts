/** Shared reading-column layout for CMS HTML bodies (About, info, standalone, SectionIntro). */
export const CMS_HTML_CONTENT = {
  maxWidthPx: 860,
  columnSx: {
    width: '100%',
    maxWidth: { xs: '100%', sm: 720, md: 860 },
    mx: 'auto',
    px: { xs: 1.5, sm: 2, md: 2.5 },
    boxSizing: 'border-box',
  },
} as const;
