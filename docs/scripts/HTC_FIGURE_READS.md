# HTC figure-read adapter

HTC adapter for boiling marker plots. Generic marker-plot reading lives in
source-extractor: `source_extract.diagrams.markers`. Accept rule:
[`../plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](../plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md).

Adapter: `python/src/htc_figure_reads/`. Adapter tests: `python/tests/htc_figure_reads/`.
Reader tests: `vendor/source-extract/tests/unit/test_marker_*.py` and the
related plot-axis, grid, plus-arm, and review-sheet tests.

The adapter checks `RefKey`, writes under the HTC report folder, and refuses
`shared/processed/heat-transfer/`. A detector list is a working file. A point
is stored only after its mark sits on the drawn marker of the stated series
on the page image.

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

The adapter rejects an unknown `RefKey`. The generic reader keeps `ref` as the
citation string. Marks outside the labelled ticks use the nearest labelled
pair. Axis uncertainty is two pixels on the calibrated axis.

## Detection and scoring

The generic reader:

1. Clears long axis-aligned grid runs inside the plot box.
2. Matches each legend template on the cleaned plot and skips legend boxes.
3. Keeps a plus only when both arms are present and the mark is not a grid
   crossing.
4. Collapses series conflicts in the same neighbourhood.
5. Scores isolation, series gap, and ink fraction against the legend marker.

| Working status | Meaning |
|---|---|
| `auto_keep` | isolated high-score match; still needs the overlay check |
| `review` | doubtful crop on the review sheet |
| `drop` | below the working minimum, missing plus arms, or too little cleaned ink |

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
  bash -c "pip install -q pytest && pytest /app/vendor/source-extract/tests/unit/test_marker_plot_reader.py /app/vendor/source-extract/tests/unit/test_marker_plot_config_loader.py /app/vendor/source-extract/tests/unit/test_plot_axis.py /app/vendor/source-extract/tests/unit/test_plus_arm_check.py /app/vendor/source-extract/tests/unit/test_grid_suppressor.py /app/vendor/source-extract/tests/unit/test_review_sheet_writer.py -q"
```

## Overlay check

1. Open `overlay.png` and confirm every auto-keep ring sits on the drawn
   marker of the named series.
2. Accept or reject each `review-sheet.png` crop at 6× / 8×.
3. Inventory the plot for markers the detector missed.
4. Store only the accepted page pixels in `figure-reads.json`.

Tolubinsky 1980 Fig. 64 is already stored from an earlier overlay pass. A
working run of that figure is a detector check. It does not replace the
stored reads.
