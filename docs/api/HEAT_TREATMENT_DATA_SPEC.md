# Heat-treatment data — formats and catalog API

Status: core + first promoted OCR tables · Plan:
[`HEAT_TREATMENT_DATA.md`](../plans/HEAT_TREATMENT_DATA.md)

## Goal

Versioned dataset shapes for quenching and heat treatment, with a mandatory confidence
and basis on every stored value.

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
| `solution-property-correlation` | `SolutionPropertyCorrelation` | fitted formula: `solute`, `property`, `equation`, `coefficients`, `validRange`, `basis` |

JSON field names are **camelCase**, matching other `shared/processed/` datasets. Every
file carries `format: { id, version }`.

## Store layout

```
shared/processed/heat-treatment/
  index.json
  cooling-curves/                 # empty until digitised
  htc-profiles/
  water-salt-solutions/           # A2 handbook rows
  cct-diagrams/
  solution-phase-equilibrium/ # A3 special points (+ digitised curves later)
  solution-property-correlations/ # A1 Conde ρ/σ/η/k/cp (LiCl, CaCl₂)

  quenchant-model-parameters/     # B6/B8 tables + B7 q_cr1 + B1/B2 boiling (G6)
  cooling-time-tables/            # B10 / B11 / B6 Table 2
```

Rebuild from Surya dumps: `make heat-treatment-build`
(`python/src/heat_treatment_data/`, OCR under `tmp/reports/python/heat-treatment/`).

**Draft OCR location (host):** `tmp/reports/python/heat-treatment/<job-id>/ocr/`
(`page-NNNN.txt`, `page-NNNN.ocr.json`, optional `page-NNNN.pdftotext.txt`).
Container mount: `/app/reports/heat-treatment/<job-id>/ocr/`.

**Source formula index** (all `<math>` blocks in current draft OCR):
`make heat-treatment-formula-report` →
`tmp/reports/python/heat-treatment/source-formulas.md` (+ `.json`).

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

Property prediction and quench simulation belong to later steps
([`SOLUTION_PROPERTY_ALGORITHM.md`](../plans/SOLUTION_PROPERTY_ALGORITHM.md),
[`QUENCH_ENGINE.md`](../plans/QUENCH_ENGINE.md)).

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
| Nest module | `backend/src/modules/heat-treatment/` (`enums/`, `types/`, `dto/`, `data/`, `services/`, `utils/`) |
| Python build | `python/src/heat_treatment_data/` (`parse_a2`, `parse_french_hamill`, `parse_grabov`, `parse_kobasko_params`, `parse_b7_qcr1`, `parse_b8_ms_carbon`, `parse_boiling_constants`, `parse_conde`, `build`) |
| OCR catalog | `python/src/heat_treatment_ocr/` |
| Make | `heat-treatment-build`, `heat-treatment-test`, `heat-treatment-ocr-*` |
