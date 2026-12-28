# Heat-treatment data — formats and catalog API

Status: core + first promoted OCR tables · Plan:
[`HEAT_TREATMENT_DATA.md`](../plans/HEAT_TREATMENT_DATA.md)

## Goal

Versioned dataset shapes for quenching and heat treatment, with a mandatory confidence
and basis on every stored value. A new table groups a shared citation, page, and
composition above the point:
[`DATASET_ORGANIZATION.md`](../DATASET_ORGANIZATION.md).

## Confidence model

| `confidence` | Meaning |
|---|---|
| `measured` | printed number or table |
| `digitised` | read from a calibrated plot |
| `fitted` | correlation to measured/digitised values |
| `inferred` | derived under a stated assumption |

There is **no** `legacy` level. A value without a traced basis is not stored.

## Dataset kinds (format ids)

Registered in the source-extract `FormatRegistry` and in
`HEAT_TREATMENT_FORMAT_VERSIONS` (all currently version **1**):

| Format id | Record type | Key fields |
|---|---|---|
| `heat-treatment-index` | catalog | `kinds.<formatId>.entries` |
| `quench-cooling-curve` | `QuenchCoolingCurve` | quenchant, bath, agitation, probe, `series[{t,T}]`, calibrationError, confidence, ref |
| `quench-htc-profile` | `QuenchHtcProfile` | conditions, `series[{TSurface,h}]`, fitResidual, sourceCurveId, confidence |
| `water-salt-solution` | `WaterSaltSolution` | salt file: `T`/`confidence`/`basis`/`units`; `rows[{concentration, density, viscosity, …}]` |
| `cct-diagram` | `CctDiagram` | steel, composition, austenitising, phases, Ms/Mf, hardnessLabels |
| `solution-phase-equilibrium` | `SolutionPhaseEquilibrium` | solute, branch, pressure?, series, validRange, model |
| `quenchant-model-parameter` | `QuenchantModelParameter` | one file per parameter: `basis`/`units` + `rows[{…}]`; boiling constants also carry `equations[{id, latex}]` from OCR; digitised plots may carry `calibrationError` |
| `quench-cooling-time-table` | `QuenchCoolingTimeTable` | one file per quenchant; single-source `basis.page(s)`; mixed sources keep `ref`/`page` on rows |
| `solution-property-correlation` | `SolutionPropertyCorrelation` | one property inside a compound file: `solute`, `property`, `equation`, `coefficients`, `validRange`, `basis` |
| `solution-compound` | `SolutionCompound` | one compound: `source`, `correlations[]` of the rows above |
| `solution-density-dataset` | `SolutionDensityDataset` | one solute: measurements, `c0`–`c4`, fit statistics, `basis.ref` |
| `solution-conductivity-model` | `SolutionConductivityModel` | one source: coefficient tables, or measured rows, with `basis.ref` |
| `solution-surface-tension-model` | `SolutionSurfaceTensionModel` | one source: Γ∞/K coefficient table, with `basis.ref` |
| `laliberte-aqueous-dataset` | Laliberté 2009 workbook | one solute or mixture: density, viscosity, heat capacity |
| `laliberte-water-properties` | Laliberté 2009 water | density polynomial, viscosity quotient, heat-capacity table |
| `laliberte-reference-list` | Laliberté 2009 bibliography | numbered citation list |

JSON field names are **camelCase**, matching other `shared/processed/` datasets. Every
file carries `format: { id, version }`.

## Store layout

```
shared/processed/heat-treatment/
  index.json
  cooling-curves/                 # Brito 2018 vegetable-oil logger curves
  htc-profiles/
  water-salt-solutions/           # A2 handbook rows
  cct-diagrams/
  solution-phase-equilibrium/ # A3 special points (+ digitised curves later)
  quenchant-model-parameters/     # B6/B8 tables + B7 q_cr1 + B1/B2 boiling (G6)
  cooling-time-tables/            # B10 / B11 / B6 Table 2

shared/processed/solution/
  conde2014/LiCl.json             # A1: one file, every Conde correlation
  conde2014/CaCl2.json
  zemaitis1986/NaCl.json          # A10: one file per compound
  density/                        # Laliberté, one formula per file

shared/processed/solution-data/   # derived catalog (make solution-data-build)
  compounds/<formula>.json        # experimental + approximation links
  models/<property>/<model>.json  # all coefficients for that model
```

`index.json` kind `solution-compound` records those compound files with a path
relative to `heat-treatment/`, for example `../solution/conde2014/LiCl.json`.
The compound-centric rebuild is documented in
[`SOLUTION_DATA.md`](../scripts/SOLUTION_DATA.md).

Rebuild from Surya dumps: `make heat-treatment-build`
(`python/src/heat_treatment_data/`, OCR under `tmp/sources/<topic>/<group>/OCR/<source-id>/`).

**Draft OCR location (host):** `tmp/sources/<topic>/<group>/OCR/<source-id>/`
(`page-NNNN.txt`, `page-NNNN.ocr.json`, optional `page-NNNN.pdftotext.txt`).
Container mount: `/app/tmp/sources/<topic>/<group>/OCR/<source-id>/`.

**Source formula index** (all `<math>` blocks in current draft OCR):
`make heat-treatment-formula-report` →
`tmp/reports/python/heat-treatment/source-formulas.md` (+ `.json`).

**Zemaitis page map** (pdftotext orientation, not a dataset):
`make heat-treatment-zemaitis-pages` →
`tmp/reports/python/heat-treatment/zemaitis-1986/page-map.md`.
`make heat-treatment-zemaitis-ocr` runs Surya on that `ocrPages` list
(`PAGE=204` checks one page). Dumps: `tmp/sources/solutions/electrolyte-thermodynamics/OCR/zemaitis-1986/page-NNNN.txt`.
`make heat-treatment-zemaitis-datasets` writes `zemaitis-1986/formulas.md`
and one file per compound at `shared/processed/solution/zemaitis1986/<compound>.json`.
`make solution-data-build` merges coefficients into `solution-data/models/…`
and sets compound-data `solutionData`. Conde stays at
`shared/processed/solution/conde2014/LiCl.json` and `CaCl2.json` for VLE/SLE
and transport. Runtime Zemaitis γ± / a_w load via compound-data →
solution-data only ([`zemaitis/README.md`](../algorithms/zemaitis/README.md),
[`SOLUTION_DATA.md`](../scripts/SOLUTION_DATA.md)).
Spec: [`ZEMAITIS_PAGE_MAP.md`](../scripts/heat-treatment/ZEMAITIS_PAGE_MAP.md).

**Aseyev and Matubayasi page map** (Tesseract orientation, not a dataset):
`make heat-treatment-solution-pages` →
`tmp/reports/python/heat-treatment/solution-ocr/page-map.md`.
`make heat-treatment-solution-ocr STEP=coefficients` (then
`surface-tension`, `thermal-conductivity`, `equilibria`) runs Surya on that
step only. Methods is the coefficient copy. Properties Section I, Equilibria
Part I, and the whole interparticle volume are not scanned.
`make heat-treatment-solution-datasets STEP=…` reads `page-NNNN.txt` and
stops when a mapped page is missing. Coefficient, measurement, and checkpoint
files stay separate. Coefficient files keep `basis.pages` once (no `page` on
groups or tables). Measurements are one file per compound
(`aseyev-properties/NaCl.json`, `aseyev-equilibria/BaBr2.json`,
`matubayasi2013/NaCl.json`). `basis.pages` lists the compound once; groups are
by concentration (`massPercent` and/or `molality`); temperature rows under a
group share surface tension and thermal conductivity (or vapor pressure,
water activity, and osmotic coefficient) when the state matches. Printed
formula results need two temperatures for one composition. The surface-tension
and vapor-pressure evaluators are
[`ASEYEV_SURFACE_TENSION.md`](../algorithms/ASEYEV_SURFACE_TENSION.md).
Aseyev σ / vapour-pressure evaluators are not on the property endpoint.

**Laliberté 2009 workbook** (`laliberte-aqueous-dataset`): one file per formula
or mixture under `shared/processed/solution/laliberte2009/` (`NaCl.json`,
`BaCl2-MgCl2.json`). `make heat-treatment-laliberte-figshare` reads the
figshare `.xls` set. `water.json` (`laliberte-water-properties`) holds the
workbook’s pure-water density polynomial, viscosity quotient, and heat-capacity
table. `references.json` (`laliberte-reference-list`) is the numbered
bibliography. `basis.ref` is `Laliberte2009`. Density coefficients here are the
2009 update, not the 2004 files in `solution/density/`. The property endpoint
does not read this folder. Detail: [`LALIBERTE_2009.md`](../algorithms/LALIBERTE_2009.md).

**Laliberté–Cooper 2004 density** (`solution-density-dataset`): one file per
formula under `shared/processed/solution/density/` (`AlCl3.json`,
`Al2(SO4)3.json`). `make heat-treatment-laliberte-density` writes the text-layer
report; `make heat-treatment-laliberte-dataset` promotes it. Surya drops the
short residual-statistic rows, so this PDF stays the documented
`pdftotext -bbox-layout` exception. `basis.ref` is `LaliberteCooper2004`.
`make heat-treatment-build` does not clear this folder.

Each file keeps the printed measurements, the row `ref`, `usedInFit`, `pages`,
the apparent-volume equation, coefficients `c0`–`c4`, `validRange`, and the fit
statistics (`correlationPointCount`, `inconsistentPointCount`, residual mean and
standard deviation). A blank cell is omitted. These calculated columns are not
stored: `apparentVolumeCalcM3Kg`, `densityCalcKgM3`, `densityResidualKgM3`,
`apparentVolumeResidualM3Kg`, `densityResidualSquare`, `waterDensityKgM3`.
The block under “Inconsistent data not used” often lists more rows than
“No of inconsistent”; every printed row is stored. `LaliberteDensity` evaluates
apparent specific volume and solution density from the stored coefficients and a
caller-supplied pure-water density. The property endpoint density field still
uses Conde when registered (not this Laliberté folder).

**Wang, Magomedov, and Mohamad–Jawad conductivity.** Format
`solution-conductivity-model`. Files:
`shared/processed/solution/wang2012/thermal-conductivity.json` (`WangAnderko2012`),
`shared/processed/solution/magomedov1998/coefficients.json` and
`measurements.json` (`Magomedov1998`), and
`shared/processed/solution/mohamad2022/conductivity-viscosity.json`
(`MohamadJawad2022`). Coefficient files and measurement files are separate.
Wang has no measurement table, and its figures were not digitised. Magomedov
stores the experimental columns as thermal conductivity in W/(m·K): the
printed 586 is `5.86e-1`. Table 1 stores \(A\), so the printed 16500 is
`1.65e-3`. Mohamad Table 3 stores \(A\), so the printed 168 is `1.68e-3`.
Formula (2) cells for Magomedov and Mohamad Table 4 are `checkpoints.json`
beside those sources. Mohamad Table 2 is Riedel's formula (1) conductivity,
not a measurement. The three cited papers are listed once in
`sources`. Each table carries its journal page and one source id, and the
temperatures for one composition stay in one mixture. Mohamad Tables 5–9
stay unstored. `make heat-treatment-build` does not clear these files or their
catalog entries. The procedures are in
[`WANG_ANDERKO_THERMAL_CONDUCTIVITY.md`](../algorithms/WANG_ANDERKO_THERMAL_CONDUCTIVITY.md),
[`MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md`](../algorithms/MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md),
and
[`MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md`](../algorithms/MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md).
The property endpoint does not call them. Wang and Mohamad were read from
born-digital text and checked on the page image. Magomedov’s scan was read
from the page image; none of the three is a Surya transcription.

**Li & Lu 2001 surface tension.** Format `solution-surface-tension-model`.
File: `shared/processed/solution/lilu2001/coefficients.json` (`LiLu2001`).
Table 1 stores Γ∞ (mol/m²) and K for 45 single electrolytes. Activities use
Kim & Frederick (1988) Pitzer parameters, which are not in this paper.
`LiLuSurfaceTension` evaluates equations (14), (25), and (29) from supplied
σ_w and activities. The PDF is born-digital; numbers were checked on the page
image. `make heat-treatment-build` does not clear this file or its catalog
entry. Procedure:
[`LI_LU_2001_SURFACE_TENSION.md`](../algorithms/LI_LU_2001_SURFACE_TENSION.md).
The property endpoint does not call this model.

**Brito vegetable-oil cooling curves.** Format `quench-cooling-curve`. One file
per logger sheet under `cooling-curves/` (`brito-sunflower-oil-1045-25c.json`
and the matching soybean / mineral / AISI 4340 / 40–80 °C ids). Series `t` is
seconds and `T` is kelvin, converted from the 1 Hz workbook columns
`Tempo (s)` and `T ENT PRINCIPAL` / `T PRINCIPAL SAID`. Logger Celsius values
are rounded to 0.1 °C before the kelvin offset, which removes Excel binary
noise. `confidence` is `measured`. `ref` is `BritoRamosResende2018`. Bath
temperatures are the sheet labels 25, 40, 60 and 80 °C. `initialTemperature`
is the furnace setpoint from the 2019 paper: 850 °C for AISI 1045 and 870 °C
for AISI 4340 (`BritoRamosResende2019`). The baths were not agitated
(`agitation`: `none`). The probe is the steel specimen itself, Ø 13 mm by
60 mm hatched body (Figure 2); a 6 mm threaded boss is not included in
`probe.length`. Logger time starts at 1 s as recorded. Tables 2–3 cooling
rates are derived summaries and are not stored as curves.
`make heat-treatment-build` rewrites these files when the workbook is in the
local source pool.

Boiling-window constants (G6 / D7): `nucleate_boiling_exponent`,
`nucleate_boiling_water`, `critical_heat_flux_k`, `critical_heat_flux_water_atm`,
`film_boiling_beta`, `film_boiling_bromley`, `film_boiling_radiation`,
`bubble_growth_beta` — each with `basis.ref` (`Kutateladze1979` or `Mikheev1977`).

Kobasko model parameters (G7 / D8 closed): `omega_bi`, `shape_factor` (`k_F`),
`htc_real_to_effective_ratio`, `htc_bath_temperature`, `q_cr1_concentration`
(B7 Fig.1, digitised NaCl/LiCl vs density), `ms_carbon` (B8 powder Table V).

## Promoted units (`water-salt-solution`)

One JSON file per salt under `water-salt-solutions/` (e.g. `a2-nacl.json`).

| Field | Convention |
|---|---|
| `concentration` | mass fraction `w` in **0–1** (one table row) |
| `T` / `confidence` / `basis` | file level; row may carry `page` if pages differ |
| `units` | map of property → SI unit (`density` kg/m³, `viscosity` Pa·s, …) |
| property columns | numeric values on each row (`density`, `viscosity`, `freezingPointDepression`) |

A2 salts promoted (registry only; LiCl skipped): NaCl, KCl, CaCl₂, MgCl₂, NaNO₃,
KNO₃, Na₂CO₃, K₂CO₃, NaOH. Refractive index is not stored. Incomplete Δ/η cells are omitted.

## HTTP API (catalog / gaps)

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/heat-treatment/catalog` | all promoted entries |
| `GET` | `/heat-treatment/catalog/:kind` | entries for one format id |
| `GET` | `/heat-treatment/gaps` | seeded gaps G1–G10 |
| `POST` | `/heat-treatment/gaps/report` | write `tmp/reports/heat-treatment/gaps.md` |

Solution property calculation is a separate API:
[`SOLUTIONS_API_SPEC.md`](./SOLUTIONS_API_SPEC.md)
(`POST /api/v1/solutions/properties/...`).
The prediction chain is [`SOLUTION_PROPERTIES.md`](../algorithms/SOLUTION_PROPERTIES.md).
Quench simulation remains [`QUENCH_ENGINE.md`](../plans/QUENCH_ENGINE.md).

## Solution registry

`SolutionSoluteId` members are **metal/cation-first** (not Hill alphabetical);
values are conventional formulas (`MgN2O4 = 'Mg(NO2)2'`, `NaNO3 = 'NaNO3'`).
`SOLUTION_REGISTRY` is keyed by those values.

| Family | Enum member = value |
|---|---|
| Chlorides | `NaCl`, `KCl`, `CaCl2`, `MgCl2` |
| Nitrates | `NaNO3`, `KNO3`, `CaN2O6='Ca(NO3)2'`, `MgN2O6='Mg(NO3)2'` |
| Nitrites | `NaNO2`, `KNO2`, `CaN2O4='Ca(NO2)2'`, `MgN2O4='Mg(NO2)2'` |
| Carbonates | `Na2CO3`, `K2CO3` |
| Hydroxides | `NaOH` |

**LiCl** remains an open plan question (gap G10) and is not in the registry.

## Validation rules (core)

- Format id/version must match the kind.
- Record kinds require non-empty `confidence` from the allowed set.
- Curves, profiles, phase series and cooling-time tables require a **non-empty** series/rows array.
- `water-salt-solution` requires non-empty `rows` and file-level `basis` (`ref` or `runId`).
- The catalog never invents entries; missing data stays missing.

## Code map

| Area | Path |
|---|---|
| Nest modules | `heat-treatment/` (catalog / gaps) and `solutions/` (`/api/v1/solutions`, [`SOLUTIONS_API_SPEC.md`](./SOLUTIONS_API_SPEC.md)) |
| Python build | `python/src/heat_treatment_data/` (`parse_a2`, `parse_french_hamill`, `parse_grabov`, `parse_kobasko_params`, `parse_b7_qcr1`, `parse_b8_ms_carbon`, `parse_boiling_constants`, `parse_conde`, `parse_conde_equilibrium`, `promote_laliberte_density`, `parse_laliberte_figshare`, `brito_cooling_curves`, `build`) |
| Density formula | `backend/src/modules/heat-treatment/utils/laliberte-density.ts` (`LaliberteDensity`) |
| Solution runtime | `SolutionDataStore` / `SolutionSinglePropertyService` (compound-data → solution-data) for Conde, Zemaitis, Laliberté, Magomedov, Mohamad, Wang, LiLu, Matubayasi, Aseyev — not `solution/<source>/` at runtime |
| Zemaitis activity | utils + `ZemaitisSolutionActivityService`; γ± and a_w/boiling when Conde absent ([`zemaitis/`](../algorithms/zemaitis/README.md)) |
| Model ranking | `constants/solution-property-models.constants.ts` |
| OCR catalog | `python/src/heat_treatment_ocr/` |
| Make | `heat-treatment-build`, `heat-treatment-laliberte-dataset`, `heat-treatment-test`, `heat-treatment-ocr-*`, `heat-treatment-solution-pages`, `heat-treatment-solution-ocr`, `heat-treatment-solution-datasets`, `solution-data-build`, `solution-data-test` |
| Compound-centric catalog | `make solution-data-build` → `shared/processed/solution-data/` ([`SOLUTION_DATA.md`](../scripts/SOLUTION_DATA.md)); sources under `solution/` and A2/A3 stay; links `solutionData` on matching compound-data entries |
