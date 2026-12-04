/** Primary nav — site root is the brand (logo + name) link in `Layout`, not a Home item. */
export const APP_NAV = [
  { path: '/materials', label: 'Materials', end: false },
  { path: '/processes', label: 'Processes', end: false },
  { path: '/overview', label: 'Overview', end: true },
  { path: '/roadmap', label: 'Roadmap', end: true },
  { path: '/about', label: 'About me', end: true },
  { path: '/backstory', label: 'Backstory', end: true },
] as const;

/** Same-origin SE GUI (nginx `/source-extractor/`). */
export const SOURCE_EXTRACTOR_URL =
  import.meta.env.VITE_SOURCE_EXTRACTOR_URL ?? '/source-extractor/';
