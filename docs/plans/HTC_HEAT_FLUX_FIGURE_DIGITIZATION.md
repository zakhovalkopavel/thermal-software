# Plan: heat-flux and HTC figure digitization

Status: in progress. New session starts here, then opens
[`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](HTC_HEAT_FLUX_FIGURE_CHECKLIST.md).
Related: [`PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md`](PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md),
[`HTC_CORRELATION_VERIFICATION_STATE.md`](HTC_CORRELATION_VERIFICATION_STATE.md),
[`HTC_SOURCE_AND_META_INVENTORY.md`](HTC_SOURCE_AND_META_INVENTORY.md),
[`../DATASET_ORGANIZATION.md`](../DATASET_ORGANIZATION.md),
[`../AUTHOR_CHECKPOINT_TESTS.md`](../AUTHOR_CHECKPOINT_TESTS.md),
[`../scripts/OCR_POLICY.md`](../scripts/OCR_POLICY.md),
[`../scripts/HTC_FIGURE_READS.md`](../scripts/HTC_FIGURE_READS.md).

## 1. Goal

Read every local boiling graphic whose axes carry heat flux \(q\) or the
heat-transfer coefficient \(\alpha\) (or \(h\)), and store the accepted numbers
as test datasets under `shared/processed/heat-transfer/`.

A figure read stays a figure read. It is not a printed author checkpoint.
Printed calculated cells stay in `checkpoints.json`. A measurement stays a
measurement. The three kinds are three files.

## 2. Where the numbers live

| Kind | Path | Content |
|---|---|---|
| Figure reads | `shared/processed/heat-transfer/<source-id>/figure-reads.json` | marker or curve reads, `confidence: figure-read` |
| Printed calculated HTC | `shared/processed/heat-transfer/<source-id>/checkpoints.json` | numbers the source prints as its own result |
| Working crop, overlay, rejected automatic list | `tmp/reports/` | not a dataset |

`<source-id>` is the folder name already used for that work, for example
`tolubinsky1980` and `kutateladze1979`.

The file follows [`DATASET_ORGANIZATION.md`](../DATASET_ORGANIZATION.md):
citation and units on the file, figure conditions on the table, the series
on the group, and the changing coordinates on the point. Store SI after the
printed scale is applied. A figure-read point also keeps the page pixel and
the axis uncertainty.

The nucleate-boiling specs read the shared JSON. Calculator-minus-source
differences stay in the backend register files.

Working files stay under project `tmp/`, never `/tmp`. The Python container
sees reports at `/app/reports`, which is host `tmp/reports/python`.

## 3. Accept rule

A point is stored only when its mark sits on the drawn marker or curve of
the stated series, on the page image.

- Chandra and Surya may invent a table from a graphic. Those tables are not
  dataset numbers. Tolubinsky `page-0150.txt`, Kutateladze 1979
  `page-0291.txt` and `page-0305.txt` already did this.
- An automatic detector list is a working file until every stored mark has
  been checked on the overlay. A missed mark is recorded as unread. A false
  mark is dropped.
- A missing tick, unit, pressure, or caption stays missing. Fig. 22.1 of
  Kutateladze 1979 does not print the pressure.
- Axis labels are read from the page image. Fig. 58 of Tolubinsky 1980 has
  `w, м/с` on the crop and `w'', м/с` on the full page; the plotted speed is
  about 140–180 m/s, which is not the calculator `W'' = 0.155 m/s`.
- A calculated curve is stored as a calculated graphic. Borishansky 1958
  Fig. 12-3 is formula (12-6) drawn as curves. Evaluating the printed
  formula at \(p=10\) and \(q=10^5\) does not reproduce the drawn \(\alpha\).
  The printed formula is left as printed.
- A reprint is compared with the earlier drawing before a second copy is
  stored. Nakoryakov 1984 Figs. 14.10, 14.13, and 14.15 reprint Kutateladze
  1979 Figs. 21.11, 22.1, and 21.19. Fig. 14.13 markers look filled.
- Circulating boiling, tube boiling, barbotage, and a schematic boiling
  curve stay labelled as such. They are not free-pool nucleate tests.
- `Borishanskii1959` is a different work. Borishansky 1958 is
  `KutateladzeBorishanskiy1958`. Nakoryakov 1984 is
  `KutateladzeNakoryakov1984`.

OCR: page map from pdftotext or Tesseract; final caption text from
page-ocr, Chandra for Russian. Dataset numbers come from the page image.

Scan page and printed page differ. For Kutateladze 1979, Borishansky 1958,
and Nakoryakov 1984, the cache page already opened is the printed page plus
one. Confirm the printed page on the image before citing any other source.
Incropera cache rasters are 400 dpi. Other boiling caches named here are
300 dpi.

## 4. How a new session continues

1. Read this plan and the checklist. Tick only a row whose overlay has been
   accepted.
2. Run `docker compose exec backend npm run test -- nucleate-boiling-htc`.
   The specs already read the shared JSON.
3. Finish the current pass in checklist order: Tolubinsky 1980, Kutateladze
   1979, Borishansky 1958, Nakoryakov 1984.
4. For each figure: open the cache page, crop with axis labels, calibrate
   ticks, take marks, draw the overlay, accept or reject, then Confirm on
   `/source-extractor/figures` to write `figure-reads.json`. Marker plots may start from the generic reader in
   `source_extract.diagrams.markers`, called through the HTC adapter in
   [`../scripts/HTC_FIGURE_READS.md`](../scripts/HTC_FIGURE_READS.md). The
   detector list stays under `tmp/reports/` until every stored mark has been
   checked on the overlay.
5. After the current pass, continue with the later sources on the checklist:
   Mikheev 1977, Isachenko and Osipova 1981, VDI 2010 H2, Incropera 2011,
   Jamialahmadi 2004, and the other boiling papers that plot \(q\) or \(h\).
6. Update the checklist state in the same change that stores a figure.
   Keep each doc at or under 500 lines.

Calibrated and not yet accepted, from the last pass:

| Figure | Cache page | Crop box on that raster | Scale already checked |
|---|---|---|---|
| Kutateladze 1979 Fig. 21.10 | `page-p291-300dpi.png` | `(500,680,1520,1300)` | piecewise log; tick overlay on the labelled grid |
| Kutateladze 1979 Fig. 21.11 | `page-p292-300dpi.png` | `(1080,540,1760,1200)` | tick grid matched |
| Kutateladze 1979 Fig. 22.1 | `page-p305-300dpi.png` | `(560,1240,1550,1780)` | tick grid matched; pressure not printed |
| Nakoryakov 1984 Fig. 14.2 | `page-p251-300dpi.png` | `(760,140,1650,900)` | linear ticks |
| Borishansky 1958 Fig. 12-3 | `page-p176-300dpi.png` | `(180,980,1250,2050)` | x piecewise, y linear; station columns sit on major grid lines |

Working overlays: `tmp/reports/python/htc/kutateladze-figures/` and
`tmp/reports/python/htc/kutateladze-survey/`. Tolubinsky crops and the
accepted marker JSON: `tmp/reports/htc/tolubinsky-fig58-59/`.

Rejected automatic lists, do not store:
`tmp/reports/python/htc/kutateladze-figures/digitized-points.json` and
`verified-digitized-points.json`.

## 5. Already stored

| Dataset | Shared file | State |
|---|---|---|
| Tolubinsky 1980 Fig. 56 marker reads | `shared/processed/heat-transfer/tolubinsky1980/figure-reads.json` | water, \(p=0.4\,\mathrm{MPa}\), \(\Delta T_{\mathrm{нед}}=20\,\mathrm{K}\); three tube finishes |
| Tolubinsky 1980 Fig. 57 marker reads | same file | helium, \(p=0.1\,\mathrm{MPa}\), \(q\) vs \(\Delta T_c\); \(R_z=1,5,10\,\mu\mathrm{m}\); 49 markers |
| Tolubinsky 1980 Figs. 58–59 marker reads | same file | accepted markers and the station rows used by the current test |
| Tolubinsky 1980 Fig. 63 marker reads | same file | alcohol \(Nu Pr^{-0.2}\) vs \(K=q/r\rho_n w''\); eight experimental series, 146 markers |
| Tolubinsky 1980 Fig. 64 marker reads | same file | freon \(Nu Pr^{-0.2}\) vs \(K=q/r\rho_n w''\); six experimental series, 112 markers |
| Printed nucleate HTC checkpoints | `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json` | printed cells only; figure reads omitted |

Fig. 57 is helium boiling at \(p = 0.1\,\mathrm{MPa}\) on the horizontally
placed end of a copper rod. The plotted axes are \(q\) and wall superheat
\(\Delta T_c\).

Figs. 58–59 are subcooled circulating boiling of distilled water at
\(q = 0.47\,\mathrm{MW/m^2}\). \(\alpha = q/(T_c - T_n)\), with \(T_n\) the
saturation temperature. Fig. 58 varies bulk subcooling at
\(0.1\,\mathrm{MPa}\). Fig. 59 holds \(\Delta T_{\mathrm{нед}} = 20\,\mathrm{K}\)
and varies pressure. A calculator comparison recovers wall superheat as
\(q/\alpha_{\mathrm{э}}\) and records the deviation as a figure read.

Fig. 63 is alcohol boiling in the plotted coordinates \(Nu Pr^{-0.2}\) and
\(K=q/r\rho_n w''\). Series 1–5 are ethanol, 6–7 methanol, and 8 butanol.
The solid line is the calculated value by (V.24). The stored points are the
experimental markers. The calculated line and the \(\pm 25\%\) dashes stay
unread. Marks left of \(K=0.1\) or right of \(K=20\) are log-extrapolated
from the nearest labelled ticks.

Fig. 64 is freon boiling in the same plotted coordinates. Series 1 is
freon-11, 2–4 freon-12, and 5–6 freon-22. The solid line is the calculated
value by (V.24). The stored points are the experimental markers. The
calculated line and the \(\pm 25\%\) dashes stay unread. Marks left of
\(K=0.1\) or right of \(K=10\) are log-extrapolated from the nearest
labelled ticks.

## 6. Done when

- Every checklist row in the current pass is `shared`, `skip`, or `unread`
  with the reason.
- Accepted figure reads and printed checkpoints are the shared JSON files.
- The specs read those files, and the Docker test passes.
- HTC docs name the shared paths. Grandfathered 500-line files do not grow.
