# CMS API specification

Human-friendly site content, SEO meta, admin auth, and SSR HTML shell.
Scientific datasets remain file-based; this module only stores editorial CMS data in Postgres.

## Entities

| Table | Purpose |
|-------|---------|
| `admin_user` | Single admin password hash (`singleton` unique). Boot keeps one row if duplicates exist. |
| `page` | One row per public route (`path` unique) |
| `site_setting` | Key/value (`gaMeasurementId`, `siteName`) |

`page.kind`: `calc` | `hub` | `info` | `standalone`

- `calc` / `hub`: SEO + short `resume` for hub cards (no body required). Calculator under-title intros are **not** taken from `calc` pages.
- `info` (calculator surface): path under `/info/materials/...` or `/info/processes/...`. `resume` ≈ short intro (~300 characters plain text); `bodyHtml` = expandable in-page full info (target ≤5000 characters plain text after stripping HTML/entities — `FULL_INFO_PLAIN_CHARS`). Rendered under the calculator title via `SectionIntro` (more / less), not as a separate “About this tool” chapter for ordinary use.
- `info` (overflow details): path containing `/details/` for formula-heavy topics that exceed the inline budget. Overflow pages show a **Back to calculator** control.
- `standalone`: SEO + `resume` + WYSIWYG `bodyHtml` (`/about`, `/backstory`, `/overview`, `/roadmap`).

Property symbols in the short intro are tokenized in the frontend (`PROPERTY_TERMS`); matching headings in `bodyHtml` use `id="prop-…"` anchors. Token clicks expand the intro and scroll with a sticky-AppBar offset (`StickyAnchorScroll`) so the target heading is not hidden under the header.

**Dimensionless units:** write the en-dash marker `[–]` (not ASCII `-`) next to dimensionless quantities. `HtmlContent` wraps every `[–]` with an `<abbr title="dimensionless">` so hover explains the marker. Result tables use the same `–` unit string with the same hover label.

### Math (LaTeX / KaTeX)

`bodyHtml` may include TeX delimiters. The SPA `HtmlContent` component runs KaTeX auto-render after mount:

| Delimiter | Mode |
|-----------|------|
| `$...$` or `\(...\)` | inline |
| `$$...$$` or `\[...\]` | display |

Example: `<p>Mayer: $C_v = C_p - R/M$</p>` or a display block `$$\mathrm{Pr}=\mu C_p/\lambda$$`. Prefer TeX in formula-heavy overflow pages; keep the short `resume` as plain text so property-token matching still works. Avoid stray `$` characters in prose. `HtmlContent` escapes `<` inside TeX before mount, keeps the KaTeX subscript strut inside the line box, and scales a display formula that is wider than the reading column, so inequalities stay intact and the info block does not open a horizontal scrollbar.

### Diagrams (Mermaid)

At most one UML/flowchart per info page. Put Mermaid source in
`<div class="cms-mermaid">…</div>` (allowed by the HTML sanitizer). `HtmlContent`
runs Mermaid after KaTeX in the same layout effect. Prefer `flowchart` diagrams;
keep node IDs free of spaces.

### About / CV tabs

The `/about` seed mirrors `tmp/CV/index.html`: a `role="tablist"` (`.cms-about-tabs`)
and `role="tabpanel"` sections (`#panel-experience`, `#panel-education`,
`#panel-competencies`). `HtmlContent` activates tab clicks via `CmsHtmlTabs` after
mount. The HTML sanitizer allows `button`, `section`, and the related `role` /
`aria-*` / `hidden` attributes for this markup.

## Public API (`/api/v1`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/pages?path=/about` | Published page by path |
| GET | `/pages/list?prefix=/materials` | Published pages under prefix |
| GET | `/site-settings/public` | `gaMeasurementId`, `siteName` |

## Admin API (JWT Bearer)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/admin/auth/login` | `{ password }` → `{ accessToken, refreshToken }` |
| POST | `/admin/auth/refresh` | `{ refreshToken }` → new `{ accessToken, refreshToken }` (rotation). Invalid/expired refresh → **401**. |
| PATCH | `/admin/auth/password` | Change password (`currentPassword`, `newPassword`). Wrong current password is **400**, so the admin session stays signed in. |
| GET | `/admin/pages` | List all pages |
| POST | `/admin/pages` | Create page |
| PATCH | `/admin/pages?path=/about` | Update page fields |
| GET/PATCH | `/admin/site-settings` | Read/update GA id and site name |

Access tokens use `JWT_SECRET` / `JWT_EXPIRES_IN` (default `15m`). Refresh tokens use `JWT_REFRESH_SECRET` / `JWT_REFRESH_EXPIRES_IN` (default `7d`) and carry claim `typ: "refresh"`. The SPA stores both in `localStorage` (`thermal.admin.accessToken`, `thermal.admin.refreshToken`), refreshes proactively on a 60s tick when fewer than 2 minutes remain on the access token, and also refreshes once on admin API `401` before signing out. The source-extractor UI shares the same storage keys and Nest `POST /admin/auth/refresh` endpoint.

`bodyHtml` is sanitized on write (allowlisted tags/attributes via `HtmlSanitizer`). `id` is allowed so property and citation anchors work.

## First-install admin password

1. Optional `ADMIN_PASSWORD` in `.env` (also generated by `make setup-secrets`)
2. If no `admin_user` row exists on boot: use env password or a random one
3. If more than one `admin_user` row exists: keep the row that still matches `ADMIN_PASSWORD` when it does, otherwise the most recently updated row, and delete the extras
4. Password is logged once and written to `tmp/reports/admin/initial-admin-password.txt`
5. Change it in `/admin/password`. Login and password change always use that single remaining row, so a successful update is the password required at the next login.

## Seed / install

```bash
make db-install
# or: docker compose exec backend npm run db:install
```

Upserts from:

- `shared/seed/cms/pages.json` — hubs, calc SEO, 16 in-page calculator-info pages, 48 overflow detail pages
- `shared/seed/cms/site-settings.json`

Content status: all calculator-info and overflow `/details/` pages have editorial text. Section `resume` ≤300 characters; in-page `bodyHtml` ≤5000 plain-text characters after stripping HTML (`FULL_INFO_PLAIN_CHARS`). Section pages describe the task, define abbreviations, and name each algorithm; overflow pages expand the algorithms (formulas and steps). In-page Further reading and in-text links open the matching overflow pages (for HTC: regimes, boiling curve, Leidenfrost gate, transition boiling, nucleate boiling, film boiling, condensation, and the other HTC detail pages). The boiling-curve page shows calculated HTC and heat flux. The Leidenfrost page is the separate minimum-film-boiling gate page. Under “Why we need it” it states that published minimum-film formulas do not agree and that the analysis produced a combined selection algorithm, then it holds the one-screen algorithm diagram, the selected conditions, the rows and every gate formula. The regimes page links there. The transition page, under “Why we need it”, states that a quench part cools through the partly wet branch and that the numbers are estimates that must keep the calculated properties continuous. It then states the two-point approach from the measured boiling-curve analysis, the proposed log–log cubic, the formulas, the fitted shape constants, and comparative images. The Metals λ section and Further reading open `/info/materials/metals/details/carbon-steel-conductivity`, which shows why the surface was fitted, which ASM points were kept, and the λ(C,T) figures. Sources use the full bibliographic form. In-text citations are numbered `[n]` links to `#ref-n` on the same page, placed after the full algorithm name (`Funk–Dinger [2]`). `HtmlContent` keeps `ref-*` anchors clear of the sticky AppBar. Re-seed with `make db-install` after editing the seed.

Also deletes retired seed paths listed in `RETIRED_CMS_PATHS` (e.g. former combined `/info/materials/gases` and the former HTC overflow path `/info/processes/htc/details/pool-boiling`).

Migrations run on backend boot (`migrationsRun: true`) and again from `db-install`.

## Frontend routes

- Calculators: `/materials/*`, `/processes/*` — `SectionIntro` loads the matching `/info/...` page inline.
- Overflow / standalone: `/info/materials/*`, `/info/processes/*`, `/about`, `/backstory`, `/overview`, `/roadmap` — `CmsContentPage` (overflow shows back link).

## SSR shell

`GET /ssr` and `GET /ssr/*` (excluded from `/api/v1` prefix) render an HTML document with:

- `<title>`, description, keywords, OG, canonical from the matching `page`
- optional `#ssr-content` with raw `bodyHtml` inside `<noscript>` (SEO / no-JS fallback; TeX is not rendered there — avoids a plain-text flash before SPA boot)
- `#page-bootstrap` JSON for the SPA
- gtag when `gaMeasurementId` is set
- Vite client scripts (dev) or hashed assets (production)

On SPA boot the frontend removes `#ssr-content` if present and renders `bodyHtml` through `HtmlContent` (KaTeX). Nginx document routes rewrite to `/ssr/...`; `/src`, `/@vite`, `/assets`, `/brand`, `/favicon.ico`, etc. stay on the frontend.

Client-side navigations update `<title>`, meta description / OG tags, and canonical via `DocumentMeta` / `useCmsDocumentMeta` (SSR only sets them on the first document load).
