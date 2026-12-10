# Heat-treatment data — formats and catalog API

Status: core scaffold (no promoted property values yet) · Plan:
[`HEAT_TREATMENT_DATA.md`](../plans/HEAT_TREATMENT_DATA.md)

## Goal

Versioned dataset shapes for quenching and heat treatment, with a mandatory confidence
and basis on every stored value. This document describes the **core** shipped before any
sourced numbers are wired.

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
| `quenchant-property` | `QuenchantProperty` | property, T, concentration, value, unit, confidence, basis |
| `cct-diagram` | `CctDiagram` | steel, composition, austenitising, phases, Ms/Mf, hardnessLabels |
| `solution-phase-equilibrium` | `SolutionPhaseEquilibrium` | solute, branch, pressure?, series, validRange, model |
| `quenchant-model-parameter` | `QuenchantModelParameter` | parameter, argument, series, conditions |
| `quench-cooling-time-table` | `QuenchCoolingTimeTable` | probe, rows[{position, targetTemperature, time}] |

JSON field names are **camelCase**, matching other `shared/processed/` datasets. Every
file carries `format: { id, version }`.

## Store layout

```
shared/processed/heat-treatment/
  index.json          # empty entry maps until data is wired
  cooling-curves/
  htc-profiles/
  quenchant-properties/
  cct-diagrams/
  solution-phase-equilibrium/
  quenchant-model-parameters/
  cooling-time-tables/
```

## HTTP API (catalog / gaps only)

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/heat-treatment/catalog` | all promoted entries (currently `total: 0`) |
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
- `quenchant-property` requires `basis` with either `ref` or `runId`.
- The catalog never invents entries; missing data stays missing.
