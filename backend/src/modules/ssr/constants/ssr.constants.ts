export const SSR_CONSTANTS = {
  DEFAULT_TITLE: 'Thermosolver',
  DEFAULT_DESCRIPTION:
    'Engineering calculations for materials and furnace processes.',
  BOOTSTRAP_ELEMENT_ID: 'page-bootstrap',
  /** Self-hosted brand wordmark face (see frontend/public/brand/fonts). */
  BRAND_FONT_FACE: `
    <style>
      @font-face {
        font-family: 'Anta';
        font-style: normal;
        font-weight: 400;
        font-display: swap;
        src: url('/brand/fonts/Anta-Regular.ttf') format('truetype');
      }
    </style>`,
} as const;
