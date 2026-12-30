import { Box } from '@mui/material';
import { useLayoutEffect, useRef } from 'react';
import 'katex/dist/katex.min.css';
import { CMS_HTML_CONTENT } from '../constants/cms-html-content.constants';
import { CMS_MERMAID_CLASS } from '../constants/cms-mermaid.constants';
import {
  CMS_SECTION_ICON_SX,
  CMS_SECTION_ICONS,
} from '../constants/cms-section-icons.constants';
import { CMS_SOCIAL } from '../constants/cms-social.constants';
import { CmsDimensionlessUnitAnnotator } from '../utils/cms-dimensionless-unit-annotator';
import { CmsHtmlTabs } from '../utils/cms-html-tabs';
import { CmsMathFit } from '../utils/cms-math-fit';
import { CmsMathHtml } from '../utils/cms-math-html';
import { CmsMathRenderer } from '../utils/cms-math-renderer';
import { CmsMermaidRenderer } from '../utils/cms-mermaid-renderer';

type HtmlContentProps = {
  html: string;
  /** When true, parent already provides the centered reading column (no nested gutters). */
  contained?: boolean;
};

/**
 * Renders CMS HTML, then KaTeX and Mermaid in the same layout effect so a later
 * React commit cannot leave raw TeX / diagram source visible (SSR info pages).
 */
export function HtmlContent({ html, contained = false }: HtmlContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    element.innerHTML = CmsDimensionlessUnitAnnotator.annotateHtml(CmsMathHtml.escapeMarkup(html));
    CmsMathRenderer.render(element);
    const stopMathFit = CmsMathFit.observe(element);
    void CmsMermaidRenderer.render(element);
    const stopTabs = CmsHtmlTabs.activate(element);
    return () => {
      stopMathFit();
      stopTabs();
    };
  }, [html]);

  return (
    <Box
      ref={ref}
      className="cms-html-content"
      sx={{
        ...(contained ? { width: '100%' } : CMS_HTML_CONTENT.columnSx),
        minWidth: 0,
        overflowX: 'auto',
        WebkitOverflowScrolling: 'touch',
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
        '& h2': { mt: 3, mb: 1.5, clear: 'both' },
        '& h3': { mt: 2, mb: 1 },
        // Keep prop-* and ref-* anchors clear of the sticky AppBar on native hash jumps.
        '& [id^="prop-"], & [id^="ref-"]': { scrollMarginTop: '5.5rem' },
        // Secondary notes under each property heading (Physical / Practical, …).
        '& h3[id^="prop-"] ~ p': { pl: { xs: 1.5, sm: 2.5 } },
        '& p': { mb: 1.5 },
        '& ul, & ol': { pl: { xs: 2, sm: 3 }, mb: 1.5 },
        '& a': { color: 'primary.main' },
        '& abbr.cms-dimensionless-unit': {
          textDecoration: 'underline dotted',
          textUnderlineOffset: '0.15em',
          cursor: 'help',
        },
        // Real table layout so header and body columns share the same widths.
        '& table': {
          width: '100%',
          maxWidth: '100%',
          borderCollapse: 'collapse',
          mb: 2,
          tableLayout: 'auto',
        },
        '& th, & td': {
          border: '1px solid',
          borderColor: 'divider',
          p: { xs: 0.75, sm: 1 },
          verticalAlign: 'top',
          textAlign: 'center',
        },
        // Keep math left-aligned inside centered cells.
        '& th .katex, & td .katex, & th .katex-display, & td .katex-display': {
          textAlign: 'left',
        },
        // Label / short columns size to content (one line); sibling columns take the rest.
        [`& th.${CMS_HTML_CONTENT.colModelClass}, & td.${CMS_HTML_CONTENT.colModelClass}, & th.${CMS_HTML_CONTENT.colNowrapClass}, & td.${CMS_HTML_CONTENT.colNowrapClass}`]:
          {
            width: 'auto',
            whiteSpace: 'nowrap',
            overflowWrap: 'normal',
            wordBreak: 'normal',
          },
        // Wider side columns (e.g. Nu family Name / Typical window) — ~2× a tight label.
        [`& th.${CMS_HTML_CONTENT.colWideClass}, & td.${CMS_HTML_CONTENT.colWideClass}`]: {
          minWidth: { xs: '8.5rem', sm: '11rem' },
          width: '18%',
          whiteSpace: 'normal',
          overflowWrap: 'normal',
          wordBreak: 'normal',
          verticalAlign: 'top',
        },
        // Stacked display math in formula cells.
        '& td .katex-display': {
          margin: '0.4em 0',
          overflow: 'visible',
        },

        // border-collapse can mute border-width; inset shadow keeps group dividers visible.
        [`& th.${CMS_HTML_CONTENT.colGroupStartClass}, & td.${CMS_HTML_CONTENT.colGroupStartClass}`]: {
          boxShadow: (theme) => `inset 3px 0 0 ${theme.palette.text.secondary}`,
        },
        '& figure.cms-doc-figure': {
          my: 2,
          mx: 0,
          textAlign: 'center',
        },
        '& figure.cms-doc-figure img': {
          display: 'block',
          width: '100%',
          maxWidth: '100%',
          height: 'auto',
          borderRadius: 1,
          border: '1px solid',
          borderColor: 'divider',
        },
        '& figure.cms-doc-figure figcaption': {
          mt: 1,
          typography: 'caption',
          color: 'text.secondary',
        },
        '& .cms-about-name': {
          mt: '1.25rem',
          mb: 0.35,
          fontSize: '1.35rem',
          fontWeight: 650,
          lineHeight: 1.3,
        },
        '& .cms-about-role': {
          mt: 0,
          mb: 0.5,
          fontWeight: 600,
          color: 'text.primary',
        },
        '& .cms-about-tagline': {
          mt: 0,
          mb: 1.25,
          color: 'text.secondary',
        },
        '& figure.cms-about-photo': {
          float: { xs: 'none', sm: 'left' },
          m: { xs: '0 auto 1.25rem', sm: '1.25rem 1.25rem 1.25rem 0' },
          maxWidth: 128,
          textAlign: 'center',
        },
        '& figure.cms-about-photo img': {
          display: 'block',
          width: 128,
          height: 128,
          objectFit: 'cover',
          objectPosition: 'center top',
          borderRadius: '50%',
        },
        '& figure.cms-about-photo figcaption': {
          mt: 0.75,
          typography: 'caption',
          color: 'text.secondary',
        },
        '& p.cms-about-social': {
          display: 'flex',
          alignItems: 'center',
          justifyContent: { xs: 'center', sm: 'flex-start' },
          flexWrap: 'wrap',
          gap: 1.25,
          mb: 2,
        },
        '& a.cms-social-link': {
          display: 'inline-flex',
          alignItems: 'center',
          lineHeight: 0,
          textDecoration: 'none',
          transition: 'transform 0.15s ease, background-color 0.15s ease, color 0.15s ease',
        },
        '& a.cms-social-linkedin, & a.cms-social-github': {
          width: CMS_SOCIAL.iconSizePx,
          height: CMS_SOCIAL.iconSizePx,
          flexShrink: 0,
          backgroundColor: 'currentColor',
          WebkitMask: 'var(--cms-social-mask) center / contain no-repeat',
          mask: 'var(--cms-social-mask) center / contain no-repeat',
          '& img': { display: 'none' },
          '&:hover': { transform: `scale(${CMS_SOCIAL.hoverScale})` },
        },
        '& a.cms-social-linkedin': {
          color: CMS_SOCIAL.linkedin,
          '--cms-social-mask': 'url(/brand/linkedin.svg)',
          '&:hover': { color: CMS_SOCIAL.linkedinHover },
        },
        '& a.cms-social-github': {
          color: CMS_SOCIAL.github,
          '--cms-social-mask': 'url(/brand/github.svg)',
          '&:hover': { color: CMS_SOCIAL.githubHover },
        },
        '& a.cms-social-text': {
          typography: 'body2',
          lineHeight: 1.4,
          fontSize: 'inherit',
          '&:hover': {
            transform: 'none',
            textDecoration: 'underline',
          },
        },
        '& a.cms-social-repo': {
          ml: -0.5,
        },
        '& .cms-about-repo': {
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 0.75,
        },
        '& .cms-about-repo .cms-social-github': {
          width: 20,
          height: 20,
        },
        '& .cms-about-repo .cms-social-repo': {
          ml: 0,
          fontWeight: 600,
        },
        '& .cms-about-tabs': {
          display: 'flex',
          flexWrap: { xs: 'nowrap', sm: 'wrap' },
          gap: 0.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
          overflowX: { xs: 'auto', sm: 'visible' },
          WebkitOverflowScrolling: 'touch',
        },
        '& .cms-about-tabs [role="tab"]': {
          appearance: 'none',
          border: '1px solid transparent',
          borderBottom: 'none',
          backgroundColor: 'transparent',
          px: { xs: 1, sm: 1.25 },
          py: 0.75,
          cursor: 'pointer',
          color: 'text.secondary',
          font: 'inherit',
          borderRadius: '6px 6px 0 0',
          flex: '0 0 auto',
          whiteSpace: 'nowrap',
        },
        '& .cms-about-tabs [role="tab"][aria-selected="true"]': {
          backgroundColor: 'background.paper',
          color: 'text.primary',
          borderColor: 'divider',
          fontWeight: 600,
          mb: '-1px',
          pb: 'calc(0.75rem + 1px)',
        },
        '& .cms-about-panel[hidden]': { display: 'none' },
        // Tab labels already name these sections.
        '& #panel-experience > h2, & #panel-competencies > h2, & h2.cms-about-tab-heading': {
          display: 'none',
        },
        '& .cms-about-job': {
          mb: 1.5,
          px: { xs: 1, sm: 1.5 },
          py: { xs: 1, sm: 1.25 },
          borderRadius: 1,
          backgroundColor: 'background.paper',
        },
        '& .cms-about-panel > .cms-about-job:nth-of-type(even)': {
          backgroundColor: 'action.hover',
        },
        '& .cms-backstory > .cms-about-job > h2': {
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          borderBottom: 'none',
          pb: 0,
          mb: 1.25,
          fontSize: '1.15rem',
        },
        '& .cms-backstory > .cms-about-job > h3': {
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          borderBottom: 'none',
          mt: 1.5,
          mb: 0.75,
          fontSize: '1.05rem',
        },
        '& .cms-section-icon': {
          display: 'inline-block',
          flexShrink: 0,
          width: CMS_SECTION_ICONS.sizePx,
          height: CMS_SECTION_ICONS.sizePx,
          backgroundColor: 'primary.main',
          WebkitMask: 'var(--cms-section-icon) center / contain no-repeat',
          mask: 'var(--cms-section-icon) center / contain no-repeat',
        },
        '& h3 .cms-section-icon': {
          width: CMS_SECTION_ICONS.subSizePx,
          height: CMS_SECTION_ICONS.subSizePx,
        },
        ...CMS_SECTION_ICON_SX,
        '& .cms-about-job > h2:first-of-type, & .cms-about-job > h3:first-of-type': {
          mt: 0,
        },
        '& .cms-about-job .meta': { color: 'text.secondary', mb: 1 },
        '& .cms-about-job .project': {
          my: 1.25,
          pl: { xs: 1, sm: 1.5 },
          borderLeft: '3px solid',
          borderColor: 'divider',
        },
        '& .cms-about-job .project h4': { mt: 0, mb: 0.75 },
        // No scrollbars on formulas — scale a wide display formula to the column.
        '& .katex-display': {
          my: 2,
          overflow: 'visible',
          textAlign: 'center',
          maxWidth: '100%',
        },
        '& .katex-display > .katex': {
          whiteSpace: 'nowrap',
          maxWidth: '100%',
          display: 'inline-block',
          overflow: 'visible',
          padding: '0.35em 0',
          boxSizing: 'border-box',
          verticalAlign: 'middle',
        },
        // Keep the KaTeX subscript strut inside the line box.
        '& .katex .katex-base': {
          paddingRight: `${CMS_HTML_CONTENT.katexStrutPx}px`,
        },
        [`& .${CMS_MERMAID_CLASS}`]: {
          my: 2,
          overflowX: 'auto',
          textAlign: 'center',
          WebkitOverflowScrolling: 'touch',
        },
        // Keep native SVG size so hub diagrams stay readable; scroll when wider than the column.
        [`& .${CMS_MERMAID_CLASS} svg`]: {
          display: 'inline-block',
          maxWidth: 'none',
          height: 'auto',
          margin: '0 auto',
        },
      }}
    />
  );
}
