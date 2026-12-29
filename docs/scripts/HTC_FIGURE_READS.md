# HTC figure-read adapter

HTC adapter for boiling marker plots. Generic marker-plot reading lives in
source-extractor: `source_extract.diagrams.markers`. Accept rule:
[`../plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](../plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md).

Adapter: `python/src/htc_figure_reads/`. Adapter tests: `python/tests/htc_figure_reads/`.
Reader tests: `vendor/source-extract/tests/unit/test_marker_*.py` and the
related plot-axis, grid, plus-arm, and review-sheet tests.

The adapter checks `RefKey`, writes under the HTC report folder, and refuses
`shared/processed/heat-transfer/`. A detector list is a working file. A point
is stored only after Confirm on the Figures screen, when its mark sits on
the drawn marker of the stated series on the page image.

## What one run writes

Output stays under `tmp/reports/python/htc/figure-pipeline/<figure-id>/`
(container path `/app/reports/htc/figure-pipeline/<figure-id>/`):

| File | Content |
|---|---|
| `candidates.json` | working marks, `confidence: working-detector` |
| `overlay.png` | plot crop with green auto-keep rings and orange review rings |
| `review-sheet.png` | one fine crop per review mark, pixel-centre cross |
| `summary.json` | auto-keep, review, drop, and total counts |

Green and orange rings are working status. They are not overlay acceptance.
A missed marker is recorded as unread during the overlay inventory. A false
mark is dropped.

## Config

One JSON file per figure. Axis ticks, plot box, and legend boxes come from the
page image. A missing tick stays missing.

| Field | Meaning |
|---|---|
| `id` | working figure id |
| `ref` | `RefKey` of the work that prints the page |
| `pageImage` | cache raster path |
| `plotBox` | `[x0, y0, x1, y1]` of the plot |
| `series` | `id`, legend `shape`, and `legendBox` |
| `xTicks` / `yTicks` | `[pixel, printed value]` pairs |
| `xName` / `yName` | stored coordinate names |
| `logX` / `logY` | piecewise log axes when true |
| `skipTemplateBoxes` | skip matches inside template boxes; default true |

The adapter rejects an unknown `RefKey`. The generic reader keeps `ref` as the
citation string. Marks outside the labelled ticks use the nearest labelled
pair. Axis uncertainty is two pixels on the calibrated axis.

## Detection and scoring

The generic reader:

1. Clears long axis-aligned grid rules, including light rules, and restores
   marker ink that crosses a rule. Remaining full-span bands are cleared the
   same way.
2. Matches each legend template on the inverted cleaned plot. Legend boxes
   are skipped unless `skipTemplateBoxes` is false, which is the case when
   the template was taken from a drawn plot marker.
3. Adds open-circle centres whose ring is ink and whose centre is clear.
4. Snaps an open circle to the ring centre and a filled circle to the ink
   centroid. A triangle peak snaps to a nearby centre whose outline matches
   that triangle. A plus stays only when both arms are present. An open circle
   stays when the ring is present, even if a nearby dash or curve sits
   outside the marker. A square, triangle, x, or other compact mark stays
   only when the local ink matches that shape. An x legend keeps a plot mark
   only when both short diagonals are present. A round open-circle ring, or a
   ring whose outline radius stays even, stays even when the template score
   is low, if that open-circle template still beats the other series. A
   triangle peak does not snap onto a round closed hole. An open centre
   moves to the centre of its own closed paper hole. A triangle label moves
   to the open-circle series when that hole is round and the figure has one
   open-circle series. An open centre whose outline does not cover a ring
   moves to a nearby paper centre whose outline does. An open circle,
   triangle, or inverted triangle stays only when at least 21 of 24 rays from
   the centre hit ink within 8 px. A thin stroke is not kept as an x or other
   compact mark.
5. Collapses series conflicts in the same neighbourhood.
6. Scores isolation, series gap, and ink fraction against the legend marker.

| Working status | Meaning |
|---|---|
| `auto_keep` | isolated high-score match; still needs the overlay check |
| `review` | doubtful crop on the review sheet |
| `drop` | below the working minimum, or a plus whose arms are missing |
| `review` | also a match whose cleaned ink is thinner than the template |

Auto-keep is not a stored read. Clustered markers, a second series in the
same neighbourhood, and a mark on a calculated curve stay on the review sheet
or unread.

## Command

```bash
docker compose exec -T python python -m htc_figure_reads \
  --config /app/reports/htc/figure-pipeline/<figure-id>.config.json \
  --out /app/reports/htc/figure-pipeline/<figure-id>
```

```bash
docker compose exec -T python pytest /app/tests/htc_figure_reads -q
docker compose run --rm --no-deps source-extractor \
  bash -c "pip install -q pytest && pytest /app/vendor/source-extract/tests/unit/test_marker_plot_reader.py /app/vendor/source-extract/tests/unit/test_marker_plot_config_loader.py /app/vendor/source-extract/tests/unit/test_marker_shape_check.py /app/vendor/source-extract/tests/unit/test_open_circle_finder.py /app/vendor/source-extract/tests/unit/test_marker_centre_snap.py /app/vendor/source-extract/tests/unit/test_template_ink_hit.py /app/vendor/source-extract/tests/unit/test_plot_axis.py /app/vendor/source-extract/tests/unit/test_plus_arm_check.py /app/vendor/source-extract/tests/unit/test_grid_suppressor.py /app/vendor/source-extract/tests/unit/test_review_sheet_writer.py /app/vendor/source-extract/tests/unit/test_figure_mark_edits.py /app/vendor/source-extract/tests/unit/test_figure_curve_review.py -q"
```

## Overlay edit

Open `/source-extractor/figures`. The Figures screen lists each working
marker plot that already has a detector list. Select, move, add, delete,
and change the series of a mark on the page image, then undo if needed.
Drag a rectangle to select several marks. Pan with Alt-drag, Space-drag,
or middle-drag. Each overlay mark uses the series colour and the printed
sign: plus, open or filled circle, square, triangle, inverted triangle, or
cross. Overlay colours stay off black, the printed ink colour. The legend shows the printed crop beside that overlay sign. Click a
legend row to highlight every mark of that series and dim the others;
click the same row or All series to show every series again. The pointer
tooltip shows the page pixel and the calibrated axis values.

Seed a printed curve by clicking waypoints, or fit a curve through one
series or every series. Auto curves copies the plot crop, fills each
marker series, the grid, the axes, and hatch strokes with named colours,
then traces the remaining lines. A gap where a curve crosses a filled
grid line, marker, or axis is bridged. Each traced curve keeps a stroke
style: solid, dashed, dotted, or dash-dot. Isolate shows the filled crop.

Admin edits are saved under `tmp/reports/python/htc/figure-review/` and
written to `figure-pipeline/<figure-id>/edited.json`. An edit does not
create or change the shared dataset. Confirm writes
`figure-pipeline/<figure-id>/confirmed.json` and upserts that figure in
`shared/processed/heat-transfer/<source-id>/figure-reads.json`. A later
Confirm replaces that figure table. Dataset opens the stored JSON file.

Confirm also copies the full page image and the figure config to
`shared/processed/heat-transfer/<source-id>/pages/`. In that copy `pageImage`
is only the file name. Figures on the same page share one image. The Figures
screen shows the stored page when it exists, and the working page before the
first Confirm. A working config is used before the stored one. When the
working files are gone, the screen lists the figure from the stored config
and takes its marks from `figure-reads.json`. Traced curves are not stored
there. A later Confirm refreshes the stored page. The page images are scans
of published works and are git-ignored; the configs are not. Move the images
with [`PROCESSED_IMAGES.md`](PROCESSED_IMAGES.md).

Confirm takes the coordinate names from `xName` and `yName`, and writes the
unit `1` for a name it does not know. Use SI names such as `wallSuperheatK`,
`heatFlux_W_m2` and `surfaceTemperatureK`, with ticks in the same unit, before
Confirm. After the first Confirm, set the units on the file and the fluid,
pressure, wall and finish on the table or series. A later Confirm keeps them.

The figure list shows `not confirmed`, `edited, not confirmed`,
`confirmed`, or `confirmed, then edited`.

## Overlay check

1. Open `overlay.png` and confirm every auto-keep ring sits on the drawn
   marker of the named series.
2. Accept or reject each `review-sheet.png` crop at 6× / 8×.
3. Inventory the plot for markers the detector missed.
4. Confirm the overlay. Confirm stores the accepted page pixels in
   `figure-reads.json`.

Tolubinsky 1980 Fig. 64 is already stored from an earlier overlay pass.
Confirm on that figure replaces the stored Fig. 64 table. An edit without
Confirm leaves the stored reads unchanged.
