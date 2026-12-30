# Aqueous salt–water phase diagrams (A3)

Digitise **H₂O–salt** diagrams from Kirgintsev et al. (1972) with the **same
binary pipeline** as melts (`pd-calibrate` / `pd-extract`). Binary extraction
keeps the curve pixels and reduces them to anchors and fitted spans
([curve construction](../../algorithms/phase-diagrams/CURVE_CONSTRUCTION.md)).
Review in the **source-extractor** UI. Confirm writes the reviewed system to
`systems/<system>.json`, including `liquidus[].points` and `liquidus[].fits`
(the approximations used in later calculations). The same JSON is written to
`candidates/<system>.json`. These files are not SPE point tables from plots.

## Aqueous curve model

Every H₂O–salt figure is two seeded curves (oxide “liquidus” slots in the
binary config):

| Curve | Config | Meaning |
|---|---|---|
| **Freezing** | `liquidus[]` with solid `phase` (ice, hydrates) | Solid–liquid line: ice then salt hydrates |
| **Boiling** | `liquidus[]` with `phase: "boiling"` | Liquid–vapour line of the solution |

The freezing curve is **one continuous SLE path**, split into segments at
invariants. Each segment’s `phase` is the solid in equilibrium with liquid in
that composition range (hydrate existence field). Seed each segment (or the
whole path via waypoints). Extract then stores the critical anchors and one
fit per span. Those anchors stay on the drawn stroke. A freezing or boiling
start is the crossing where the curve leaves the temperature axis. When that
edge is 100% H2O, freezing starts on the axis at 0 °C and boiling starts on
the axis at 100 °C. A composition offset that leaves the edge away from
100% H2O keeps the digitized end. The temperature scale uses left and right
ticks together. A tick whose neighbour gaps are both much shorter than the
modal spacing is dropped, and a pair more than 6 px off the straight line is
dropped. Composition ticks prefer bottom-edge ink; when that edge is empty
they use bottom OCR labels, then the top edge. An OCR value that breaks the
modal step (e.g. 65 on a 0/20/40 scale) is dropped. A composition reading outside 0–100 wt% is dropped, a clipped digit (0 or 2 where another read of that tick is 20) keeps the longer value, and a point past the composition axis is stored on 0% or 100% at the same temperature. A split minus stays with
its number, so `−20` is negative. A labeled line that crosses the frame is
kept as a tick. Analyze keeps the crop and rebuilds the binary config, axes,
and curve seeds from that crop. Hand Seed stores the clicked points and a
quadratic or cubic fit on each clicked span.
An automatic freezing seed stays on the salt stroke and leaves a label leader.
A pointer that touches the stroke is a seed junction only when the stroke itself has a lasting corner there.
Freezing and boiling seeds end at the junction where those strokes meet.

In the source-extractor Diagrams UI, **Seed** on Water–salt is **Freezing | Boiling**
(minerals stay Boundary | Isotherm). Freezing asks for the solid phase; boiling
writes `phase: "boiling"`. **Delete** removes the selected liquidus branch
(`POST …/liquidus/delete`; guest drafts apply the same removal locally).
The diagram opens fitted to the canvas, so every invariant and anchor is on
screen. Click a liquidus handle to select that anchor. The side panel shows that point id, its temperature, and its composition (`L0.0` is liquidus branch 0, anchor 0). The canvas marks the selected point with its temperature. The canvas draws a temperature ruler on the same interval as the printed ticks (10 °C, 20 °C, 50 °C, 100 °C, or whatever the plate uses), and only inside the plot frame. **Correct tick** takes a temperature and an axis wt% (0% salt is 100% H2O; use another percent when the plot does not start at pure water). The click is that point on the leaned axis: both the temperature scale and the composition scale shift together. 0 °C also sets L0.0 there, and 100 °C sets the boiling end on that axis. Click a freezing section to select the whole connected freezing curve.
A freezing or boiling section ends on the same point where the next section starts. That junction and its invariant are one point, so the curve includes the invariant. Anchors within 4 px share one coordinate. Moving a point onto another point merges them and the status names that point. A section left with one anchor after that merge is removed, and Confirm writes the remaining fitted spans. A temperature read from the plot is stored and shown to 0.1 °C. Deleting a section end that belongs to a named junction keeps the section and refits it onto that junction.
Delete, or click the selected curve again, removes that freezing curve. A rectangle selection
deletes every selected invariant and liquidus vertex in one step. Admin deletes
are saved on the water–salt review session, so reopening the system keeps the
remaining anchors. Deleting a liquidus anchor joins its neighbours with one
span traced again on the printed stroke. Moving an invariant or a liquidus handle uses the binary
axes: the stored pixel, composition, and temperature follow the drop. Each span
that meets the moved anchor is traced again on the printed stroke and fitted to
that stroke; the other spans stay. Add point on a selected freezing or boiling curve inserts the
click between the two nearest anchors, or continues the curve from the nearer
anchor when the click is past both. Each new span is traced again on the
printed stroke and fitted to that stroke. The same handles move in a guest draft.

Example (MgCl₂ Fig. 47): ice 0–20.6% → 12H₂O → α-8H₂O → 6H₂O → 4H₂O → 2H₂O;
boiling is one stroke: solid from the left axis, then dashed toward the high-c
end. Place the boiling `seedPixel` and `waypoints` on that stroke, including
the solid stretch and the dashes. The freezing waypoints stay on the solid
freezing stroke. On this scan the solid boiling line meets the left axis near
96 °C, the dashed continuation reads 160 °C at 54 wt%, and the stroke then
continues to the drawn MgCl₂·4H₂O–MgCl₂·2H₂O junction. The MgCl₂·6H₂O–MgCl₂·4H₂O
junction sits on the drawn curve at 110 °C and 46.9 wt% MgCl₂. Record ranges in
`verbatim.solidRanges` (copied into the system file).

Set `"axisPointers": true` on aqueous configs: vertical/horizontal strokes on
these plates normally only point to the axes (composition / temperature
guides). They are **not** melt-style invariant isotherms. Extract then uses
printed labels + seed pixels for junctions and clears straight H/V guides from
the trace mask. A sloping freezing or boiling stroke stays, even where it is
locally flat, so the tracer can follow the solid boiling line onto its dashes.

## Sources

| Asset | Path |
|---|---|
| Handbook DjVu (248 pp) | `tmp/sources/solutions/phase-diagrams/Растворимость неорганических веществ (Киргинцев, Трушникова, Лаврентьева 1972).djvu` |
| MgCl₂ Fig. 47 crop | `tmp/sources/solutions/phase-diagrams/MgCl2-H2O diagram (Киргинцев, Трушникова, Лаврентьева 1972).png` |
| CaCl₂ Figs. 48–50 crop | `tmp/sources/solutions/phase-diagrams/CaCl2-H2O diagram (Киргинцев, Трушникова, Лаврентьева 1972).png` |
| OCR jobs | `a3-mgcl2-diagram`, `a3-cacl2-diagram`, `a3-solubility-handbook` |
| Binary dataset | `shared/processed/aqueous-phase-diagrams/` |

RefKey: `RussianPhaseEquilibriaHandbook` —
Киргинцев А. Н., Трушникова Л. Н., Лаврентьева В. Г., *Химия*, Л., 1972.

## Salts of interest

Chlorides, nitrates and nitrites of **Na, K, Ca, Mg**; carbonates of **Na, K**.
The approved first pass also includes **LiCl** and **NaOH**:

NaCl, KCl, CaCl₂, MgCl₂, NaNO₃, KNO₃, Ca(NO₃)₂, Mg(NO₃)₂, NaNO₂, KNO₂,
Ca(NO₂)₂, Mg(NO₂)₂, Na₂CO₃, K₂CO₃, LiCl, NaOH.

Pool crops first: **MgCl₂**, **CaCl₂**. Formula index (OCR pp. 236–238) → printed
pages for the rest. `make apd-crop` writes each drawn plate to
`tmp/sources/solutions/phase-diagrams/handbook-crops/<system>.png`, a review overlay, and a
Water–salt draft so the system appears in the review list. The review name is
the salt first, for example `NaCl-H2O`. The caption is often
on the page before the drawn plate. A short `Рис. N.` label marks the drawn page.
Reviewed drafts, including MgCl₂, stay in place. Curve extract is a later step.
The Water–salt review crop defaults to the atmospheric plate. Closed-volume and
other sibling figures are also cropped as ``Salt-H2O-fN`` drafts (same salt in
the systems list; plate switch buttons pick the active diagram). Curve seeding
reads figure-index ``boilingMentioned`` / ``kind``: solubility-only plates do
not get a boiling branch.

| Salt | Index page | Atmospheric plate | Closed-volume plate | Notes |
|---|---|---|---|---|
| LiCl | 20 | Fig. 35, p. 21 | Fig. 36, p. 21 | boiling on Fig. 35 |
| NaCl | 20 | Fig. 37, p. 21 | Fig. 38, p. 21 | boiling on Fig. 37 |
| KCl | 20 | Fig. 39, p. 22 | Fig. 40, p. 22 | boiling on Fig. 39 |
| MgCl₂ | 25 | Fig. 47, p. 25 | Fig. 48, p. 26 | Fig. 47 confirmed; Fig. 48 is MgCl₂; 6H₂O–4H₂O is 116.7 °C |
| CaCl₂ | 26 | Figs. 49–50, p. 26 | Fig. 51, p. 27 | Fig. 50 is the metastable detail; Fig. 51 must not be cropped as BaCl₂ |
| BaCl₂ | 27 | Fig. 54, p. 27 | Fig. 55, p. 28 | atmospheric ice + boiling on Fig. 54; high-T hydrates on Fig. 55 |
| NaNO₂ | 142 | Fig. 375, p. 143 | — | dashed boiling on Fig. 375 |
| KNO₂ | 143 | Fig. 376, p. 143 | — | dashed boiling on Fig. 376 |
| Mg(NO₂)₂ | 144 | Fig. 379, p. 144 | — | no boiling curve on the plate |
| Ca(NO₂)₂ | 145 | Fig. 380, p. 145 | — | heading starts on p. 144 |
| NaNO₃ | 148 | Fig. 388, p. 148 | Fig. 389, p. 148 | boiling on Fig. 388 |
| KNO₃ | 148 | Fig. 390, p. 149 | Fig. 391, p. 149 | primary Fig. 390; closed-volume Fig. 391 as `KNO3-H2O-f391`; transitions 45 °C and 61 °C |
| Mg(NO₃)₂ | 152 | Fig. 399, p. 153 | Fig. 401, p. 154 | Fig. 401 is Mg(NO₃)₂ |
| Ca(NO₃)₂ | 152 | Fig. 400, p. 154 | — | boiling on Fig. 400 |
| Na₂CO₃ | 186 | Fig. 467, p. 186 | Fig. 468, p. 187 | boiling on Fig. 467 |
| K₂CO₃ | 187 | Fig. 470, p. 187 | Fig. 471, p. 188 | boiling on Fig. 470 |
| NaOH | 92 | Figs. 239–240, p. 93 | Fig. 239 is the closed-volume plate | saturated boiling 314 °C |

```bash
make heat-treatment-ocr-job JOB=a3-solubility-handbook PAGE="20 142 148 186" BACKEND=modal
```

## Printed special points (measured SPE)

`make heat-treatment-build` still promotes the **printed** special-point tables
into `solution-phase-equilibrium/` (`confidence: measured`). That is separate
from curve approximation.

## Curve approximation (binary extract)

Same flow as melts ([phase-diagrams WORKFLOW](../phase-diagrams/WORKFLOW.md)):

```bash
make apd-crop
# optional: make apd-crop SYSTEM=LiCl-H2O
# → tmp/sources/solutions/phase-diagrams/handbook-crops/<system>.png
#    work overlays/<system>.png and candidates/<system>.json
# Each PNG is the primary figure, with its axis labels, not the full book page.
# A saved crop is cut again when its caption is another figure, its printed salt
# is another formula, or a top or bottom frame line is missing. Overlapping split
# ink pieces of one plate are merged before the crop box is cut, and again when
# detect_frame fits the plot edges (KNO₂ Fig. 376). A rewritten crop refreshes the
# Analyze render cache and replaces an overlay that still has the old size.
# A missing caption on a single-diagram crop uses the crop frame.
# Restart source-extractor, then open Water–salt. A crop draft opens on that
# diagram with no curves. Axes are filled later by calibrate / extract.

make apd-calibrate SYSTEM=MgCl2-H2O
make apd-extract   SYSTEM=MgCl2-H2O
make apd-extract-batch
# Batch extract runs every candidate that still has no liquidus points.
# A missing config is written from the crop frame and the printed axis labels.
# An empty liquidus list is seeded from the printed freezing and boiling strokes.
# Seeding skips boiling when figure-index boilingMentioned/kind say the plate has none.
# Sibling plates (closed volume, etc.) are Salt-H2O-fN crops/configs; SE shows one salt
# row with plate switch buttons next to Analyze/tools.
# A short flat ice liquidus (Na₂CO₃) still counts: stroke length uses the longer of
# horizontal and vertical travel, not vertical span alone.
# A crop that names another salt is left without a config.
# → tmp/reports/python/heat-treatment/aqueous-diagrams/candidates/MgCl2-H2O.json
#    overlays + review/ — liquidus[].points are the anchors; liquidus[].fits are the spans

make apd-se-review   # restart SE; both adapters registered
# In Diagrams UI: toggle **Water–salt** (minerals stay under **Minerals**).
# Open a system → last active session, otherwise the last saved edit. The canvas and the review overlay draw the stored fits, so a dashed limb is the fitted stroke and not the chord between its anchors.
# Analyze, Seed, move, add, and delete verify segments and save that new working version.
# Confirm writes the stable verified system to systems/<system>.json. Calculations use only that file.
# View confirmed shows the accepted dataset. Rollback restores the working version to it.
# Clear history keeps the primary config and the confirmed version, and removes drafts and undo.
# **Analyze** needs admin login (/admin).
# Analyze keeps the crop and rebuilds axes, frame, and curve seeds from it, clears prior draft curves, then extracts.
# Water–salt **Analyze pending** does the same for every draft that still has no curves.
# Hand Seed corrects a stroke after Analyze when a printed path needs a click.
# The job log shows each traced and fitted branch while extract runs, then the draft reloads.
# Analyze starts a fresh interpreter, so extract uses the rebuilt seeds currently on disk.
# Confirm (admin) writes systems/<system>.json with the reviewed anchors and fits.
# apd-promote copies that candidate only when Confirm has already stored the reviewed fits there.
make apd-promote SYSTEM=MgCl2-H2O
```

SE adapters (do not overwrite mineral `SE_DATASET_ROOT`):

| UI toggle | Adapter id | Dataset |
|---|---|---|
| Minerals | `phase-diagrams` | `shared/processed/phase-diagrams/` |
| Water–salt | `aqueous-phase-diagrams` | `shared/processed/aqueous-phase-diagrams/` |


## OCR

```bash
make heat-treatment-ocr-job JOB=a3-solubility-handbook PAGE="1 2 25 26 230 240 248" BACKEND=modal
```

The handbook body pages now have Surya dumps. The figure index covers all 589 captions, and the all-system analysis locates each salt plate. MgCl₂·6H₂O–MgCl₂·4H₂O is 116.7 °C. Where Surya dropped a figure number, the index records the Tesseract caption for that number only. `make apd-crop` prepares the plate crops and Water–salt drafts. A closed-volume sibling whose crop matches the atmospheric plate (same top pixels) is dropped so it does not appear as a second system. A saved crop is cut again when its caption is another figure, its printed salt is another formula, or a top or bottom frame line is missing. Split overlapping ink pieces of one plate are merged into one crop box. Opening a crop draft shows the diagram crop before axes exist. `make apd-extract-batch` and Water–salt **Analyze pending** rebuild the binary config from the crop frame and printed axis labels, seed freezing and boiling strokes, clear prior draft curves, then extract every draft that still has no liquidus points. Analyze does the same for the open draft: the crop stays; axes, seeds, and extract output start over.
