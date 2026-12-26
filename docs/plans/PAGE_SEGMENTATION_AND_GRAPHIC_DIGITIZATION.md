# Plan: page segmentation and universal graphic digitization

Status: planned. Marker-plot reading already lives in
`source_extract.diagrams.markers`. The rest of this plan is still open.
Related: [`SOURCE_EXTRACTOR_MIGRATION.md`](SOURCE_EXTRACTOR_MIGRATION.md),
[`../scripts/OCR_POLICY.md`](../scripts/OCR_POLICY.md),
[`../algorithms/phase-diagrams/CURVE_CONSTRUCTION.md`](../algorithms/phase-diagrams/CURVE_CONSTRUCTION.md),
[`../scripts/phase-diagrams/OUTPUT.md`](../scripts/phase-diagrams/OUTPUT.md),
[`../DATASET_ORGANIZATION.md`](../DATASET_ORGANIZATION.md).

## 1. Goal

A source page, or one image that may contain a graphic, is split into text,
tables, and graphics. Text and tables are read by the page OCR engines.
Graphics are digitized by the same reviewable method already used for binary
diagrams: crop, calibrated axes, points taken from the drawing, an overlay on
the original, and an approximation.

The later product is one Markdown file, one HTML file, or both, plus
attachments. Each graphic keeps its crop, caption, taken points, and
approximation. Each table keeps its cells. A table that continues on the next
page is one dataset.

This plan records the next steps. It does not add a source-extractor screen,
command, or API.

## 2. What already exists

| Piece | Where it stands |
|---|---|
| Binary diagrams | Crop, frame, tick scale, stroke trace, anchors, fitted spans, review overlay, confirmed JSON. Construction: [`CURVE_CONSTRUCTION.md`](../algorithms/phase-diagrams/CURVE_CONSTRUCTION.md). |
| Marker plots | Legend-template detection, axis calibration, working overlay, and review sheet in `source_extract.diagrams.markers`. Domain adapters add citation keys, paths, and store rules. |
| Aqueous binary diagrams | Same binary extract and the same source-extractor review canvas. |
| Ternary diagrams | Boundary curves stay polylines until the follow-up already named in the source-extractor plan. |
| Page OCR | `page-ocr`: Surya by default, Chandra for Russian. Final dataset text comes from those engines. |
| Region OCR | Source-extractor already has `ocr_region` over a crop. |
| Tables | `source_extract/tables/` shapes and verifies table JSON. |
| Mixed pages | `source_extract/papers/` is a scaffold: `DocumentRegion` and `ParsedDocument`, not a working segmenter. |
| Tesseract | Orientation and, where a layout needs it, segmentation. Its text is not the dataset text. |

Surya and Chandra read prose, formulas, and tables. They do not return curve
points. That gap is the digitizer.

The Tolubinsky 1980 Figs. 58 and 59 reads in `tmp/reports/htc/tolubinsky-fig58-59/`
show the missing path: a two-axis plot with markers, not a phase diagram.
Those reads were made by hand-seeded centroids. The next digitizer has to do
that class of figure through the shared graphic path. The boiling heat-flux
and HTC checklist is
[`HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md).
Accepted reads are stored under `shared/processed/heat-transfer/`.

## 3. Target result for one source

Processing a document writes a working folder under `tmp/reports/`. Nothing
in that folder is a confirmed dataset until a person accepts it.

```text
<work>/<source-id>/
  document.md
  document.html
  pages/page-NNNN.png
  regions/page-NNNN/<region-id>.png
  graphics/<graphic-id>/
    crop.png
    overlay.png
    points.json
    approximation.json
  tables/<table-id>.json
  ocr/page-NNNN.txt
```

`document.md` and `document.html` follow reading order. A text region is the
recognized text. A graphic region shows the crop, the caption, the overlay,
the taken values, and the approximation. A table region shows the recognized
cells and links its dataset. A photograph or apparatus drawing that has no
axes stays a crop with its caption.

Each graphic attachment stores:

- source id, page, figure label, crop box, and caption text
- axis calibration: printed tick labels, tick pixels, linear or logarithmic scale
- taken points: series, marker, pixel, and calibrated value
- the approximation used for that series
- reading uncertainty from the axis scale and the mark size

Each table attachment stores the recognized cells, units taken from the header,
and the page span. Continuation pages are merged before the dataset is written.

A figure read stays a figure read. It is not stored as a printed author
checkpoint. Printed numbers stay the printed numbers.

## 4. Universal graphic path

The binary method is the common path. Domain adapters add axes names and
models. They do not replace the crop, the overlay, or the review.

1. Find the plot frame on the crop.
2. Read the printed axis labels and tick marks. Chandra for a Russian page,
   Surya otherwise, on the crop or on the label bands.
3. Build the scale from those ticks. Record a failed scale instead of inventing
   missing ticks.
4. Separate series by the drawn mark: stroke, filled mark, open mark, or a
   legend sample.
5. Take points from the drawing. A continuous stroke uses the binary trace,
   anchors, and fitted spans. A marker plot uses the mark centres.
6. Draw the overlay on the original crop: each taken point, its series, and
   the lines back to the axes.
7. Fit the approximation that the figure type needs. A binary liquidus keeps
   the current span fit. A smooth measured curve may use the same span fit on
   its own axes. A marker series stores the taken points and, when the source
   draws a curve through them, that curve as a separate series.
8. A reviewer can move a point, drop a false mark, or correct a tick. The
   overlay and the dataset follow that edit.

The later API accepts an image or a page crop and returns the crop, the
overlay, the points, and the approximation. The same call serves a binary
diagram, a ternary diagram, and an ordinary plot. The source-extractor screen
for “give an image, detect the graphic, digitize it, show the overlay and the
dataset” is a later step, after this plan is accepted.

## 5. Page segmentation

One page image is divided into regions before recognition:

| Region | Later treatment |
|---|---|
| Text block | A column, a paragraph group, a caption, or a heading. OCR on that crop. |
| Table | Cell grid, then OCR of the table crop or of the cells. |
| Graphic | Crop with axis labels and caption. Digitizer in §4. |
| Other image | Crop and caption only. |

Region boxes stay on the page raster. Reading order is top to bottom, and
left column before right column on a two-column page. A caption is attached
to the graphic or table it names.

`source_extract/papers/` is the later home of this segmentation. The first
implementation may live beside the comparison runs in `tmp/` until the
comparison chooses the segmenter.

## 6. OCR comparison

Two approaches are both open. The choice follows measured pages, not a guess.

| Approach | What is sent to the OCR engine |
|---|---|
| Whole page | The full page raster. Regions are cut afterwards from the returned layout, or from a separate segmenter. |
| Block crops | Only text blocks and table blocks. Graphics are not sent as prose. |

The comparison uses pages that already sit in the source pool, at least:

- a Russian two-column page with a formula
- a page with one plot and its caption, such as Tolubinsky 1980 p. 150
- a page with a printed table
- a table that continues on the next page
- a binary handbook plate
- a dense page with text, a figure, and a table together

For each page and each approach, record engine, elapsed time, and:

- prose: missing lines, broken words, reading order
- formulas: whether the printed relation is recoverable
- tables: row and column alignment, header units, continuation merge
- graphics: whether the plot crop kept the axis labels and dropped the body text
- missed regions and regions of the wrong kind

Surya and Chandra are both run where the page language allows it. Russian
pages keep Chandra as the candidate for final text. Tesseract may propose
boxes. Its string is not scored as the dataset text.

The report goes to `tmp/reports/`. The chosen approach, and any page class
that needs the other approach, is written back into this plan before the
source-extractor work starts. Until that choice, [`OCR_POLICY.md`](../scripts/OCR_POLICY.md)
stays in force: final text from page-ocr, Chandra for Russian, Tesseract for
orientation and for segmentation where the layout needs it.

## 7. Later source-extractor work

After the comparison, and only then:

1. A segment command and API: page or image in, regions out.
2. A graphic command and API: crop in, overlay, points, and approximation out.
3. A document command: source in, Markdown, HTML, and attachments out.
4. A source-extractor screen that shows the page regions, the graphic overlay,
   and the table cells, with the same review idea as the binary canvas.

Adapters still own source-specific names, units, and promote rules. The
segmenter, the digitizer, and the document writer stay general.

## 8. Work breakdown

| Step | Work | Done when |
|---|---|---|
| 1 | Build the page sample and the scoring sheet in §6. | The sample list and the empty score sheet are in `tmp/reports/`. |
| 2 | Run whole-page OCR and block-crop OCR on that sample. | Both reports exist, with time and the scores in §6. |
| 3 | Choose the OCR approach, or the split by page class. | This plan names the choice and the evidence path. |
| 4 | Specify the region record, the graphic attachment, and the table attachment. | A short spec beside this plan, within the docs line limit. |
| 5 | Specify the graphic API on top of the binary crop, scale, trace, overlay, and fit. | The spec covers a stroke plot and a marker plot. |
| 6 | Implement segmentation, digitization, and document export in source-extractor. | Not part of the current step. Starts only after steps 3–5. |

## 9. Rules that stay

- Final recognized text comes from page-ocr. Chandra for Russian.
- A dataset number taken from a figure is marked as a figure read, with its
  pixel and its uncertainty.
- A missing tick, unit, or caption is left missing.
- Working files stay under `tmp/`, never `/tmp`.
- Tests, when implementation starts, run inside Docker.
- Source-extractor code stays in the source-extractor repository. This
  repository keeps the plan, the later adapter hooks, and the docs.
