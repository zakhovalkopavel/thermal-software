# Aqueous salt–water phase diagrams (A3)

Digitise **H₂O–salt** diagrams from Kirgintsev et al. (1972) with the **same
binary pipeline** as melts (`pd-calibrate` / `pd-extract`). With `curveFit`,
the curve pixels are kept and reduced to anchors and fitted spans
([curve construction](../../algorithms/phase-diagrams/CURVE_CONSTRUCTION.md)).
Review in the **source-extractor** UI. Approximations stay in
`candidates/<system>.json` → `systems/<system>.json` (not SPE point tables from plots).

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
start is the crossing where the curve leaves the temperature axis. Hand Seed
stores the clicked points and a quadratic or cubic fit on each clicked span.

In the source-extractor Diagrams UI, **Seed** on Water–salt is **Freezing | Boiling**
(minerals stay Boundary | Isotherm). Freezing asks for the solid phase; boiling
writes `phase: "boiling"`. **Delete** removes the selected liquidus branch
(`POST …/liquidus/delete`; guest drafts apply the same removal locally).
The diagram opens fitted to the canvas, so every invariant and anchor is on
screen. Click a liquidus handle to select that anchor. The selected point id is drawn on the canvas and shown in the side panel (`L0.0` is liquidus branch 0, anchor 0). Click the curve body,
then Delete or click the curve again, to remove the branch. A rectangle selection
deletes every selected invariant and liquidus vertex in one step. Admin deletes
are saved on the water–salt review session, so reopening the system keeps the
remaining anchors.

Example (MgCl₂ Fig. 47): ice 0–20.6% → 12H₂O → α-8H₂O → 6H₂O → 4H₂O → 2H₂O;
boiling is one stroke: solid from the left axis, then dashed toward the high-c
end. Place the boiling `seedPixel` and `waypoints` on that stroke, including
the solid stretch and the dashes. The freezing waypoints stay on the solid
freezing stroke. On this scan the solid boiling line meets the left axis near
96 °C and the dashed continuation reads 160 °C at 54 wt%. Record ranges in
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
| Handbook DjVu (248 pp) | `tmp/sources/quenching/Растворимость_неорг_веществ.djvu` |
| MgCl₂ Fig. 47 crop | `tmp/sources/quenching/MgCl2.png` |
| CaCl₂ Figs. 48–50 crop | `tmp/sources/quenching/CaCl2.png` |
| OCR jobs | `a3-mgcl2-diagram`, `a3-cacl2-diagram`, `a3-solubility-handbook` |
| Binary dataset | `shared/processed/aqueous-phase-diagrams/` |

RefKey: `RussianPhaseEquilibriaHandbook` —
Киргинцев А. Н., Трушникова Л. Н., Лаврентьева В. Г., *Химия*, Л., 1972.

## Salts of interest

Chlorides, nitrates and nitrites of **Na, K, Ca, Mg**; carbonates of **Na, K**
(registry formulas without NaOH for this handbook pass):

NaCl, KCl, CaCl₂, MgCl₂, NaNO₃, KNO₃, Ca(NO₃)₂, Mg(NO₃)₂, NaNO₂, KNO₂,
Ca(NO₂)₂, Mg(NO₂)₂, Na₂CO₃, K₂CO₃.

Pool crops first: **MgCl₂**, **CaCl₂**. Formula index (OCR pp. 236–238) → printed
pages for the rest; crop from the DjVu then add `configs/<system>.config.json`.

| Salt | Printed page (index) | Notes |
|---|---|---|
| NaCl | 20 | Fig. 37 + boiling |
| KCl | 20 | Fig. 39 + boiling |
| MgCl₂ | 25 | Fig. 47 — candidate extracted |
| CaCl₂ | 26 | Figs. 48–50 — pool PNG |
| NaNO₂ | 142 | |
| KNO₂ | 143 | |
| Mg(NO₂)₂ | 144 | |
| NaNO₃ | 148 | |
| KNO₃ | ~148 | index OCR may say KNO₂ |
| Mg(NO₃)₂ | ~152 | index OCR may say Mg(NO₂)₂ |
| Na₂CO₃ | ~186 | OCR as Na₄CO₃ |
| K₂CO₃ | ~187–188 | near KHCO₃ |
| Ca(NO₃)₂ / Ca(NO₂)₂ | TBD | Ca index block incomplete in OCR |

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
make apd-calibrate SYSTEM=h2o-mgcl2
make apd-extract   SYSTEM=h2o-mgcl2
# → tmp/reports/python/heat-treatment/aqueous-diagrams/candidates/h2o-mgcl2.json
#    overlays + review/ — liquidus[].points are the anchors; liquidus[].fits are the spans

make apd-se-review   # restart SE; both adapters registered
# In Diagrams UI: toggle **Water–salt** (minerals stay under **Minerals**).
# Open a system → background scan + curves. **Analyze** needs admin login (/admin).
# The job log shows each traced and fitted branch while extract runs, then the draft reloads.
# Analyze starts a fresh interpreter, so extract uses the curve construction currently on disk.
make apd-promote SYSTEM=h2o-mgcl2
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
