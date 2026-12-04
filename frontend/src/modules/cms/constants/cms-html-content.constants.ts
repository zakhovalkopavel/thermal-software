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
  /** Surface behind calculator SectionIntro and /info/ article bodies. */
  infoBlockSx: {
    p: { xs: 1.5, sm: 2 },
    borderRadius: 1,
    border: '1px solid',
    borderColor: 'divider',
    bgcolor: 'common.white',
    boxSizing: 'border-box',
  },
  /** Shrink-wrap label column (e.g. viscosity-models Boundaries “Model”). */
  colModelClass: 'cms-col-model',
  /** Narrow numeric / short header column that must not wrap (e.g. “Count”). */
  colNowrapClass: 'cms-col-nowrap',
  /** Wider side column (~2× a tight label; e.g. Nu family Name / Typical window). */
  colWideClass: 'cms-col-wide',
  /** Left edge of a multi-group column block (e.g. Fluegel coefficient groups). */
  colGroupStartClass: 'cms-col-group-start',
} as const;
