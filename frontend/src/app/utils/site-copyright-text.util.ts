import { SITE_FOOTER } from '../constants/site-footer.constants';

/** `© 2026` or `© 2026–{year}` once the calendar year passes the start year. */
export function siteCopyrightText(nowYear = new Date().getFullYear()): string {
  const start = SITE_FOOTER.copyrightStartYear;
  const years = nowYear > start ? `${start}–${nowYear}` : String(start);
  return `© ${years}`;
}
