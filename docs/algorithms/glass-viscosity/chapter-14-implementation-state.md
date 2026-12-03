# Chapter 14: Implementation State

**Part V: Reference**

---

## Overview

This chapter documents the current implementation state of every component described in this spec, mapping each conceptual piece to the actual source file and noting what is complete, partial, or pending.

Last updated: 2026-03-07

---

## Directory Layout

```
backend/src/modules/refractory/
├── constants/
│   └── viscosity-model-names.constants.ts ← VISCOSITY_MODEL_NAMES display labels
├── data/
│   └── viscosity-parameters.data.ts     ← LAKATOS_1976_DIRECT_VTF_COEFFICIENTS [Table 6, production]
│                                            LAKATOS_1976_COEFFICIENTS            [Table 7, illustration]
│                                            Fluegel, Hetherington, Iida, Nakamoto constants
├── enums/
│   ├── viscosity-model.enum.ts          ← ViscosityModel
│   ├── viscosity-model-type.enum.ts     ← ViscosityModelType
│   ├── confidence-level.enum.ts         ← ConfidenceLevel
│   └── extrapolation-risk.enum.ts       ← ExtrapolationRisk
├── types/                                 ← Phase 6.3: one `*.type.ts` per shape
│   ├── vtf-point / vtf-parameters / lakatos-isokoms / fluegel-isokoms
│   ├── slag-viscosity-result / model-selection-result
│   └── glass-viscosity-result / fixed-points / validation-status / model-info …
├── utils/
│   ├── glass-composition.ts             ← GlassComposition
│   │                                        normalizeComposition, wtPctToMolPct, molPctToWtPct
│   ├── invalid-composition-error.ts     ← InvalidCompositionError
│   ├── glass-viscosity-lakatos.ts       ← GlassViscosityLakatos
│   │                                        predictVtfDirectLakatos [PRODUCTION: Table 6]
│   │                                        checkLakatosValidity
│   ├── glass-viscosity-lakatos-isokoms.ts ← GlassViscosityLakatosIsokoms
│   │                                        predictIsokomsLakatos [ILLUSTRATION: Table 7]
│   ├── glass-viscosity-fluegel.ts       ← GlassViscosityFluegel.predictIsokomsFluegel
│   ├── glass-viscosity-vtf.ts           ← GlassViscosityVtf
│   │                                        buildVtf, fitVtfThreePoints, evalVtf,
│   │                                        temperatureAtLogViscosity,
│   │                                        calculateFixedPointsFromVtf
│   ├── glass-viscosity-arrhenius.ts     ← GlassViscosityArrhenius (Hetherington)
│   └── glass-viscosity-iida.ts          ← GlassViscosityIida (+ Mills liquidus)
├── services/
│   └── glass-viscosity.service.ts       ← GlassViscosityService (NestJS @Injectable)
│                                            selectModel, resolveModel,
│                                            calculateViscosity,
│                                            calculateViscosityProfile,
│                                            getTemperatureAtViscosity,
│                                            convertComposition
├── controllers/
│   └── refractory.controller.ts         ← REST endpoints (see below)
├── dto/
│   └── glass-viscosity.dto.ts           ← GlassViscosityDto, GlassViscosityProfileDto,
│                                            GlassTemperatureAtViscosityDto,
│                                            GlassCompositionConvertDto
└── data/
    └── glass-viscosity-validation.data.ts ← LAKATOS_VALIDATION_GLASSES,
                                              FLUEGEL_VALIDATION_GLASSES,
                                              HETHERINGTON_VALIDATION_GLASSES
```

---

## Constants (`data/viscosity-parameters.data.ts`)

| Constant | Status | Notes |
|----------|--------|-------|
| `LAKATOS_1976_COEFFICIENTS` | ✅ Complete | Sourced from `shared/sources/lakatos_ocr/page_001_table_007.csv` |
| `FLUEGEL_2007_T1_5` | ✅ Complete | Sourced from `shared/sources/fluegel_2007/Fluegel_table4.csv` |
| `FLUEGEL_2007_T6_6` | ✅ Complete | Sourced from `shared/sources/fluegel_2007/Fluegel_table5.csv` |
| `FLUEGEL_2007_T12` | ✅ Complete | Sourced from `shared/sources/fluegel_2007/Fluegel_table6.csv` |
| `FLUEGEL_2007_BOUNDS` | ✅ Complete | Sourced from `shared/sources/fluegel_2007/Fluegel_table3.csv` (three-level bounds per viscosity) |
| `HETHERINGTON_1964` | ✅ Complete | A = −3.905, B = 31 400 K |
| `MOLAR_MASSES` | ✅ Complete | Expanded: includes ~35 oxides and elemental entries used by Fluegel (Ag2O, As2O3, etc.) |
| `IIDA_MODEL` | ✅ Complete | Literature A(T)/E(T)+Bi*; Table 9 η₀ᵢ/αᵢ (incl. Cr₂O₃); α*_Al₂O₃ CMAS polynomials |
| `NAKAMOTO_2007` | ✅ Complete | Structural α tables (A, E, αᵢ, α_(j in Al), CaF₂) from ISIJ 47(10)/49(3) — see Ch. 13 |
| `MILLS_LIQUIDUS` | ✅ Complete | Liquidus regression coefficients |

---

## Enums (`enums/viscosity-model*.enum.ts` and related)

| Enum value (`ViscosityModel`) | Status | Notes |
|------------|--------|-------|
| `LAKATOS_1976` | ✅ Active | VTF model for soda-lime-silica |
| `FLUEGEL_2007` | ✅ Active | VFT model for broad silicate space |
| `HETHERINGTON_1964` | ✅ Active | Arrhenius for pure fused silica |
| `IIDA` | ✅ Active | Industrial mixed-slag model (Iida 2000 / Kekkonen 2012 A(T)/E(T)+Bi*) — CaO–SiO₂–Al₂O₃ ± Cr₂O₃, CaF₂ ≤ 8 mol% |
| `NAKAMOTO_2007` | ✅ Active | Structural α model (2007 + 2009 CaF₂); API key unchanged |
| `NOT_SUPPORTED` | ✅ Active | Returned when no model matches |

Display names live in `constants/viscosity-model-names.constants.ts` (`VISCOSITY_MODEL_NAMES`).
`ViscosityModelType`, `ConfidenceLevel`, and `ExtrapolationRisk` each have their own `enums/*.enum.ts` file.

---

## Utils

### `GlassComposition` (`glass-composition.ts`)

| Method | Status | Spec Chapter |
|----------|--------|--------------|
| `normalizeComposition` | ✅ Complete | Ch. 6 |
| `wtPctToMolPct` | ✅ Complete | Ch. 6 |
| `molPctToWtPct` | ✅ Complete | Ch. 6 |

### Static VTF / isokom classes (Phase 6.4)

| Class / method | Status | Spec Chapter |
|----------|--------|--------------|
| `GlassViscosityLakatos.checkLakatosValidity` | ✅ Complete | Ch. 3, 4 |
| `GlassViscosityLakatos.predictVtfDirectLakatos` | ✅ Complete | Ch. 4 |
| `GlassViscosityLakatosIsokoms.predictIsokomsLakatos` | ✅ Complete | Ch. 4 |
| `GlassViscosityFluegel.predictIsokomsFluegel` | ✅ Complete | Ch. 5 |
| `GlassViscosityVtf.buildVtf` | ✅ Complete | Ch. 7 — fits VTF from isokom output |
| `GlassViscosityVtf.fitVtfThreePoints` | ✅ Complete | Ch. 7 — analytical 3-point solve |
| `GlassViscosityVtf.evalVtf` | ✅ Complete | Ch. 7 |
| `GlassViscosityVtf.temperatureAtLogViscosity` | ✅ Complete | Ch. 7 |
| `GlassViscosityVtf.calculateFixedPointsFromVtf` | ✅ Complete | Ch. 8 — thin VTF adapter over `calculateFixedPoints` |
| `calculateFixedPoints` | ✅ Complete | Shared ASTM fixed points; log η in `ASTM_FIXED_POINT_LOG_ETA` |

### `GlassViscosityArrhenius` / `GlassViscosityIida`

| Method | Status | Spec Chapter |
|----------|--------|--------------|
| `GlassViscosityArrhenius.calcHetheringtonLogEta` | ✅ Complete | Ch. 1 (Hetherington model) |
| `GlassViscosityArrhenius.hetheringtonTemperatureAtLogEta` | ✅ Complete | Ch. 1 |
| `GlassViscosityArrhenius.buildHetheringtonResult` | ✅ Complete | — internal builder |
| `GlassViscosityIida.estimateLiquidusMills` | ✅ Complete | Ch. 13 |
| `GlassViscosityIida.calcIidaViscosity` | ✅ Complete | Ch. 13 |

### Slag utils

| File / method | Status | Spec Chapter |
|----------------|--------|--------------|
| `GlassViscosityIida.estimateLiquidusMills` | ✅ Complete | Ch. 13 — liquidus safety guard |
| `GlassViscosityIida.calcIidaViscosity` | ✅ Complete | Ch. 13 |
| `GlassViscosityNakamoto.calcNakamotoViscosity` | ✅ Complete | Ch. 13 — structural α (2007 + 2009); F→CaF₂ remap; T 1100–2100 °C |
| `NakamotoFluorideRemap` | ✅ Complete | Ch. 13 — NaF/KF/…/F → CaF₂ + free oxide |

---

## Service (`glass-viscosity.service.ts`)

### Model Selection (`selectModel`)

| Case | Status | Notes |
|------|--------|-------|
| SiO₂ > 99% → HETHERINGTON | ✅ Complete | |
| Slag detection → IIDA / NAKAMOTO | ⚠️ Partial | Iida via `GlassViscosityIida`; Nakamoto via `calcNakamotoViscosity`. Full slag endpoints and integration tests are pending. |
| Lakatos validity check | ✅ Complete | |
| Lakatos → LAKATOS_1976 | ✅ Complete | |
| Fallback → FLUEGEL_2007 | ✅ Complete | |
| Pure fluoride → NOT_SUPPORTED | ✅ Complete | |

### Public Methods

| Method | Status | API Endpoint | Notes |
|--------|--------|-------------|-------|
| `calculateViscosity` | ✅ Complete | `POST /refractory/glass-viscosity` | Single temperature |
| `calculateViscosityProfile` | ✅ Complete | `POST /refractory/glass-viscosity/profile` | Array of temperatures |
| `getTemperatureAtViscosity` | ✅ Complete | `POST /refractory/glass-viscosity/temperature-at-viscosity` | Inverse VTF |
| `convertComposition` | ✅ Complete | `POST /refractory/utils/convert-composition` | wt%↔mol% |
| `selectModel` | ✅ Complete | — (internal + public for tests) | |
| Slag single point | ❌ Pending | `POST /refractory/slag-viscosity` | Ch. 13 |
| Slag profile | ❌ Pending | `POST /refractory/slag-viscosity/profile` | Ch. 13 |

---

## REST API Endpoints (Current)

Base path: `/api/v1/refractory`

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/glass-viscosity` | Viscosity + fixed-point curve at one temperature |
| `POST` | `/glass-viscosity/profile` | Viscosity at multiple temperatures |
| `POST` | `/glass-viscosity/temperature-at-viscosity` | Inverse: T at target log η |
| `POST` | `/utils/convert-composition` | wt% ↔ mol% conversion |

Swagger UI: `GET /api/docs`

---

## Test Files

| File | Status | Covers |
|------|--------|--------|
| `test/unit/refractory/utils/glass-composition.spec.ts` | ✅ Complete | `GlassComposition` normalize / wt%↔mol% |
| `test/unit/refractory/utils/glass-viscosity-vtf.spec.ts` | ✅ Complete | `GlassViscosityVtf.fitVtfThreePoints`, `evalVtf`, `temperatureAtLogViscosity` |
| `test/unit/refractory/utils/glass-viscosity-isokom.spec.ts` | ✅ Complete | Lakatos direct VTF, Fluegel isokoms, Hetherington self-check |
| `test/unit/refractory/services/composition/glass-viscosity-model-selection.spec.ts` | ✅ Complete | `selectModel` — all routing cases (Fluegel default, Lakatos reserve, slag/fluoride logic verified) |
| `test/unit/refractory/services/composition/glass-viscosity.service.spec.ts` | ✅ Complete | `calculateViscosity` integration — explicit-preference flow covered |

### Validation Data (split)

For clarity and maintainability the validation dataset was split into three files:

```
backend/src/modules/refractory/data/
  ├─ lakatos-validation.data.ts
  ├─ fluegel-validation.data.ts
  └─ hetherington-validation.data.ts
```

`glass-viscosity-validation.data.ts` is now a small barrel that re-exports the three datasets.

---

## Developer convenience: syncing container node_modules to host

To ease editor-based development the repository includes a small utility script that copies `node_modules` from the running container into the host workspace (useful when Docker builds install deps inside the image while `.dockerignore` excludes `node_modules` from the build context):

- `scripts/sync-node-modules.sh` — streams `/app/node_modules` from the running container and extracts it into the host `backend/node_modules` (best-effort ownership fix applied). The script is intentionally left untracked by default in working trees; add it to your local git if you wish to keep it.

---

## Known Issues and TODOs

| ID | Priority | Description |
|----|----------|-------------|
| IMPL-01 | High | Implement and integrate Nakamoto viscosity calculation (`calcNakamotoViscosity`) and add slag endpoints; ensure liquidus safety guard is used for all slag calculations (see IMPL-02/03). |
| IMPL-02 | High | Implement `calcLiquidusMills` — required as safety guard before any slag calculation |
| IMPL-03 | High | Implement `calcIidaViscosity` and complete `calcNakamotoViscosity` in `glass-viscosity-slag.util.ts` (Iida present; Nakamoto pending) |
| IMPL-04 | High | Add `POST /refractory/slag-viscosity` and `/slag-viscosity/profile` endpoints |
| IMPL-05 | Medium | Add slag validation dataset to `glass-viscosity-validation.data.ts` |
| IMPL-06 | Medium | Add slag model tests to `glass-viscosity-isokom.spec.ts` or new `slag-viscosity.spec.ts` |
| IMPL-07 | Low | Fluegel isokom tolerance for some reference glasses is 5°C not 2°C; investigate coefficient rounding |
| IMPL-08 | Low | D6 (BaO-bearing Lakatos glass) fails 2°C tolerance; check BaO coefficient sign in source CSV |
| IMPL-09 | High | Fluorides are missing from `MOLAR_MASSES`, so `wtPctToMolPct` skips them: `selectModel` always sees CaF2 = 0 mol% (Nakamoto never chosen, Iida CaF2 limit warning never fires). Add `CaF2`, `NaF`, `KF`, `MgF2`, `AlF3`, `LiF` from `COMPOUND_LIBRARY` ([phase equilibrium, Step 6](../phase-equilibrium/FULL_PHASE_EQUILIBRIUM.md)) |
| IMPL-10 | High | Fluegel 2007 has an `F` term but receives `CaF2`, `NaF`, …, which it drops silently. Convert MFₓ → cation oxide + `F` per the paper's composition convention (verified in phase-diagram data step 2) in `utils/fluoride-to-fluegel.util.ts`; no Lakatos reserve when fluorides are present; Iida warns about fluorides other than CaF2 |

---

**Previous:** [Chapter 13 — Slag and Fluoride Melt Viscosity](./chapter-13-slags-fluoride.md)

Return to: [Index](./INDEX.md)

