# Implementation Status

**Last Updated:** December 2026
**Overall Progress:** ~55%

> ⚠️ **Maintenance rule:** This file must be updated in the **same commit** as any change
> to a service, test file, or documentation entry. A PR that changes code without updating
> this file is considered incomplete. See [docs/CONVENTIONS.md — Definition of Done](../CONVENTIONS.md).

---

## Summary

| Module | Progress | Notes |
|--------|----------|-------|
| **Refractory** | ~85% | All 11 services + RefractoryThermalService + material catalogue (read-only) + mix composition; tests partially complete |
| **Thermodynamics** | ~55% | All 8 services + 3 controllers implemented; tests partial |
| **Common thermal library** | ~70% | 16 gas compounds, composition, numeric utils; PubChem Td explicit-cue parse + phase-floor hard-cap; liquid `capable=false` when Tb≤Tm (CO₂ at 1 atm) |
| **Frontend** | ~60% | Materials + processes calc UI; in-page SectionIntro (more/less) + overflow info pages; admin TipTap editor; SSR meta bootstrap |
| **Furnace** | — | Superseded — see Combustion (bed mode) + Thermodynamics; do not create `modules/furnace/` |
| **Recuperator** | 100% | Implemented — 4 modules: combustion, metals, thermal-exchange, recuperator |
| **Combustion** | 100% | `backend/src/modules/combustion/` — 4 modes (solid direct, two-step, fluid, kinetic bed) on one enthalpy/equilibrium core; hydrocarbon gases + MAP-gas preset |
| **Metals** | 100% | `backend/src/modules/metals/` — poly λ/ε (`aisi_304`, `mild_steel`) + synthesized ASM dataset (`shared/processed/metal-data`, spline λ/Cp/CTE/ρ); optional `lambdaModel=kCT56` Chebyshev F(C,T) carbon-steel alternative; `GET /metals/list`; `GET /metals/thermal-properties/range-average`; Abu-Eishah pure-metal λ joined into compound-data; spec [`METAL_DATA_SPEC.md`](../scripts/METAL_DATA_SPEC.md), algorithm [`KCT56_CARBON_STEEL_CONDUCTIVITY.md`](../algorithms/metals/KCT56_CARBON_STEEL_CONDUCTIVITY.md) |
| **Thermal Exchange** | 100% | `backend/src/modules/thermal-exchange/` — MultilayerWallService + RecuperatorHtcService |
| **Thermal Distribution** | 100% | Fully implemented; material helper: select T, list materials with λ at T + ρ/Cp (carbon/low-alloy may use shared ρ=7850 kg/m³ when ASM omits density); Use applies λ and calculated a; picker = steels/alloys → pure metals → other solids |
| **Thermophysical** | 0% | Not started |
| **Database migrations** | ~40% | CMS schema + seed (`make db-install`); scientific datasets still file-based |
| **E2E tests** | 0% | Not started |
| **Project roadmap (docs)** | In progress | [`docs/PROJECT_ROADMAP.md`](../PROJECT_ROADMAP.md) — human roadmap; technical plans in [`docs/plans/`](../plans/README.md) |
| **Heat-treatment data (plan, phase 3)** | Property algorithm on Conde models | A2 + B6/B8 + B7 `q_cr1` + B8 `ms_carbon` + B10/B11 + Brito 2018 oil cooling curves + Conde ρ/σ/η/k/cp, SLE and VLE + boiling constants (G6, G7 closed). Li–Lu 2001 σ coefficients stored (`LiLu2001`); endpoint still Conde. Spec [`HEAT_TREATMENT_DATA_SPEC.md`](../api/HEAT_TREATMENT_DATA_SPEC.md). HTC improvements [`HTC_IMPROVEMENTS.md`](../plans/HTC_IMPROVEMENTS.md) implemented, with form regime preselect, ranked compare rows, auto velocity plots, and K/°C–Pa/bar switching with integer temperatures on a K↔°C switch. Pool and film boiling take \(T_\mathrm{sat}\) from pressure, so a 20 °C water bath is not treated as the boiling point. Switching the HTC form from a gas or mixture to a liquid drops the gas temperatures; liquid and solution \(T\) stay when they already sit in the liquid window and otherwise take a window preset. A user \((T,P)\) outside that window is an error. Pool and film boiling plot \(h\) versus medium temperature. A nucleate pack whose flux exceeds CHF keeps \(h\) and sets `rangeValid` false. The hint lists convection, developed nucleate, transition and film windows, with nucleate from Kobasko \(T_\mathrm{II}\). Celsius fields accept temperatures below 0 °C. Quench plan [`QUENCH_ENGINE.md`](../plans/QUENCH_ENGINE.md) covers stitch, piecewise \(h\), BC I start, Kirchhoff \(\lambda(T)\) and BC I polynomial gates in [`HEAT_CONDUCTION_17_BC1_POLYNOMIAL_RECONSTRUCTION.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_17_BC1_POLYNOMIAL_RECONSTRUCTION.md); heating plan [`BODY_HEATING.md`](../plans/BODY_HEATING.md) written. Lozano 2015 AISI 304 cooling curves noted as pick-list B21 for later digitisation. Next: remaining digitised curves, heating plan review, D11 verification. Transition-boiling HTC plan [`HTC_TRANSITION_BOILING_PLAN.md`](../plans/HTC_TRANSITION_BOILING_PLAN.md). Quenching-handbook extraction plan [`QUENCH_HANDBOOKS_EXTRACTION_PLAN.md`](../plans/QUENCH_HANDBOOKS_EXTRACTION_PLAN.md) written: pages surveyed, OCR not run |
| **Source-extractor (SE)** | ~88% | Phases 0–5 + review port; §12 cutover still open — [`SOURCE_EXTRACTOR_MIGRATION.md`](../plans/SOURCE_EXTRACTOR_MIGRATION.md). Next: page segmentation and universal graphic digitization, plan only — [`PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md`](../plans/PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md) |

---

## Refractory Module — ~80%

**Base path:** `backend/src/modules/refractory/`

### Structure
- [x] `refractory.module.ts`
- [x] Refractory calculation controllers (`RefractoryCompositionController`, `RefractoryPackingController`, `RefractoryThermalController`; + `POST /mix/composition`)
- [x] `material-catalog.controller.ts` — read-only catalogue, tag `materials` ([API §16](../api/REFRACTORY_API_SPEC.md))

### Material catalogue and mix composition (September 2026)

| Service | Tests | Notes |
|---------|-------|-------|
| `material-catalog.service.ts` | ✅ `material-catalog.service.spec.ts` | 102 unique active materials; groups, categories by primary group |
| `mix-component-catalog.service.ts` | ✅ `mix-component-catalog.service.spec.ts` | 60 mix components (binder, oxide, silicate, clay, carbide, nitride); `paper_clay` excluded |
| `particle-size-catalog.service.ts` | ✅ `particle-size-catalog.service.spec.ts` | six size tables |
| `mix-composition.service.ts` | ✅ `mix-composition.service.spec.ts` | fired basis; algorithm in [`MIX_COMPOSITION_ALGORITHM.md`](../algorithms/mix/MIX_COMPOSITION_ALGORITHM.md) |
| `refractory-thermal.service.ts` — `listProducts`, `getProperties` | ✅ extended spec | 19 products; ε clamped |

- DTOs and enums (one per file): listed in [`INTERFACES_IMPLEMENTATION_INDEX.md`](../INTERFACES_IMPLEMENTATION_INDEX.md)
- DTO specs: `test/unit/refractory/dto/` (refractory-product-query, material-list-query, material-group-route-param, material-id-param, mix-composition-input), `test/unit/metals/dto/metal-thermal-query.dto.spec.ts`
- HTTP routing spec: `test/unit/refractory/controllers/material-catalog.controller.spec.ts` (static routes not captured by `/:groupRoute`)

### Services (11 / 11 implemented)

| Service | Lines | Tests | Notes |
|---------|-------|-------|-------|
| `blend-optimizer.service.ts` | 115 | ✅ Full (`blend-optimizer.service.spec.ts` + demo) | + evaluate/expand; ranking unit spec |
| `glass-viscosity.service.ts` | 283 | ✅ Full (206 + 88 + utils specs) | Model selection / result meta → static utils |
| `phase-equilibrium.service.ts` | 135 | ✅ Rewritten (orchestrator) | old CAS cubic model moved to `phase-equilibrium-legacy-eutectic.service.ts` (its spec renamed `…legacy-eutectic.service.spec.ts`) |
| Full phase equilibrium — scaffolding (input side) | — | ✅ `test/unit/refractory/utils/grain-reaction.spec.ts` | enums (`AlgorithmMode`, `LegacyVariant`, `PhaseEquilibriumMethod`, `UnreactedPhaseState`, `PhasePartSource`), `GRAIN_REACTION_CONSTANTS`, extended `PHASE_EQUILIBRIUM_CONSTANTS`, `utils/grain-reaction.ts` (`GrainReaction`), `dto/phase-equilibrium/phase-equilibrium-{fraction-,}input.dto.ts`; service and response DTOs not yet changed — [plan](../algorithms/phase-equilibrium/FULL_PHASE_EQUILIBRIUM.md) |
| Full phase equilibrium — engines v1 | — | ✅ `phase-equilibrium{,-calphad,-legacy-eutectic}.service.spec.ts`, `utils/{eutectic-index,legacy-engine-adapter,calphad-gibbs-minimizer,amorphous-remainder,cas-liquid-excess}.spec.ts`, `data/mineralogy-consistency.spec.ts` | Orchestrator + Gibbs with CAS liquid excess ladder (Abdul associates → Mao P–Q → oxide RK), eutectic/Tm fallback, XRD mineralogy for all mix components, glass points + Swagger DTOs; `legacyDiagram` + refractoriness L(T)+η still open — [plan](../algorithms/phase-equilibrium/FULL_PHASE_EQUILIBRIUM.md) |
| `packing.service.ts` | ~110 | ✅ Good | CPM = Stovall linear packing; micro-filler β₀ bonus + composition φ_max by default; blend optimiser no longer mis-wires scenario K; Furnas/fractions/resolve utils |
| `refractoriness.service.ts` | 291 | ✅ Expanded | ISO/ASTM/GOST standards, duty class, component buckets |
| `shrinkage.service.ts` | 153 | ✅ Expanded | complete + fromProfile; MSC defaults; validation |
| `psd-calculator.service.ts` | 116 | ✅ Good (47 lines) | |
| `mineral-phase.service.ts` | 235 | ✅ Expanded | alumina/silica/CAS/Mg/Fe/Cr/Zr/alkali + fallback |
| `thermal-performance.service.ts` | 123 | ✅ Expanded | porosity, T-dependence, composition breakdown |
| `water-demand.service.ts` | 148 | ✅ Full (376 lines) | |
| `participation.service.ts` | 57 | ✅ Expanded | 1/√d model, size/mass sensitivity, edge cases |

### DTOs (one class per file under `dto/`)
- [x] blend-optimization / blend-optimization-options
- [x] common: oxide-composition, fraction-input
- [x] glass-viscosity (+ profile / convert DTOs)
- [x] mineral-phase
- [x] packing: packing-cpm, packing-furnas, packing-calculation, …
- [x] participation / participation-fraction
- [x] phase-equilibrium: phase-calculation, phase-calculation-response
- [x] psd: andreasen-psd, funk-dinger-psd, psd-fraction
- [x] refractoriness, shrinkage-prediction, thermal-conductivity, water-demand

### Interfaces (11 / 11)
- [x] `blend-optimizer` shapes → `types/` + `utils/blend-optimizer-type-guards.ts` (`BlendOptimizerTypeGuards`) — Phase 6.3
- [x] `component-property.type.ts` (was `interfaces/component-property.interface.ts`)
- [x] `glass-viscosity` shapes → `types/` + `utils/glass-viscosity-type-guards.ts` (`GlassViscosityTypeGuards`) — Phase 6.3
- [x] `mineral-phase` shapes → `types/` + `utils/mineral-phase-type-guards.ts` (`MineralPhaseTypeGuards`) — Phase 6.3
- [x] `packing-calculator` shapes → `types/` + `utils/packing-type-guards.ts` (`PackingTypeGuards`) — Phase 6.3
- [x] `phase-equilibrium` shapes → `types/` + `utils/phase-equilibrium-type-guards.ts` (`PhaseEquilibriumTypeGuards`) — Phase 6.3
- [x] `psd-calculator` shapes → `types/psd-*.type.ts` + `utils/psd-type-guards.ts` (`PsdTypeGuards`) — Phase 6.3
- [x] `refractoriness` shapes → `types/` + `utils/refractoriness-type-guards.ts` (`RefractorinessTypeGuards`) — Phase 6.3
- [x] `shrinkage-calculator` shapes → `types/` + `utils/shrinkage-type-guards.ts` (`ShrinkageTypeGuards`) — Phase 6.3
- [x] `thermal-performance` shapes → `types/` + `utils/thermal-performance-type-guards.ts` (`ThermalPerformanceTypeGuards`) — Phase 6.3
- [x] `viscosity-parameters` shapes → `types/` (Vtf*/Lakatos/Fluegel/Slag/ModelSelection) — Phase 6.3

### Data interfaces (2 / 2, under `data/interfaces/`)
- [x] `glass-viscosity-validation.interface.ts`
- [x] `material.interface.ts`

### Entities (3 / 3)
- [x] `eutectic-data.entity.ts`
- [x] `material.entity.ts`
- [x] `mix-preset.entity.ts`

### Utility tests (5 spec files)
- [x] `glass-composition.spec.ts` (`GlassComposition` + `InvalidCompositionError`)
- [x] `glass-viscosity-isokom.spec.ts` (170 lines)
- [x] `glass-viscosity-lakatos-comparison.spec.ts` (101 lines)
- [x] `glass-viscosity-vtf.spec.ts` (GlassViscosityVtf / LakatosIsokoms static classes)
- [x] `particle-size-classifier.util.spec.ts` (75 lines)

---

## Thermodynamics Module — ~55%

Module tables, HTC calculator services, and docs:
[`IMPLEMENTATION_STATUS_THERMODYNAMICS.md`](IMPLEMENTATION_STATUS_THERMODYNAMICS.md).
Transport log: [`IMPLEMENTATION_STATUS_THERMO_LOG.md`](IMPLEMENTATION_STATUS_THERMO_LOG.md).
G1 Auto key is `gnielinski_turbulent` (alias `vdi_g1_transitional`); formula remains G1 (29)–(37).
Laminar trapezoidal and scalene Auto use Hausen on \(D_h=4A/P\). Six refused HTC forms stay hidden for revision.

---

## Common Thermal Library — ~70%

**Base path:** `backend/src/common/thermal/`

### Gas compounds (16 species) — ✅ Complete
`air`, `ar`, `ch4`, `co2`, `co`, `h2o`, `h2`, `n2`, `nh3`, `no2`, `no`, `o2`, `so2`, `so3` + registry + index

### Composition — Partial
- [x] `air.composition.ts`
- [ ] Other gas mixtures

### Numeric utils — ✅ Complete
- [x] `gauss-legendre.util.ts`
- [x] `numeric-format.util.ts`
- [x] `numeric.util.ts`

### Tests
- [x] `gas-compounds.spec.ts` (188 lines)

### Documentation
- [x] `docs/services/COMMON_THERMAL_LIBRARY.md` — compound registry, interfaces, resolver, constants ← **new May 2026**

---

## Frontend — ~55%

**Base path:** `frontend/src/`  
Stack: React 19, Vite 7, MUI 7, React Query 5, React Router 7  
Architecture: [`docs/frontend/architecture_refactor/ARCHITECTURE.md`](../frontend/architecture_refactor/ARCHITECTURE.md)

- [x] App shell, router, materials + processes hubs; on a narrow screen the menu button sits on the right of the AppBar
- [x] Materials sections: gases (pure + mixture), metals, refractories, glasses, raw materials, mineral compositions, aqueous solutions
- [x] Thermal-distribution material helper — any solid with λ (steels/alloys → pure metals → other solids → refractories); λ̄ over T₀–T_c; fills a when ρ/Cp exist
- [x] Phase equilibrium + blend optimizer UI (`mineral-compositions/` — chemistry + blend APIs)
- [x] Shared calc forms, result tables/cards, Highcharts wrappers, units/settings
- [x] In-page section info (`SectionIntro` + property-token tooltips; hub About-icon / resume banner removed); CMS seed filled for materials + processes info/detail pages, including Aqueous solutions and the updated HTC tabs (CHF/MHF, boiling, condensation, solution, fluidized bed, Nusselt, gas radiation); HTC intro links to regimes, boiling curve, Leidenfrost gate, transition boiling, nucleate boiling, film boiling and the other HTC detail pages; regimes links the Leidenfrost page, which holds the one-screen gate diagram, the rows and every gate formula; Mermaid diagrams keep native SVG size so flowchart labels stay readable; boiling-curve page shows HTC and heat-flux images; transition page states the two-point approach from the measured boiling-curve analysis, the formulas, the fitted shape constants and comparative images; Leidenfrost and transition pages state why the method is needed, then give the selected gate conditions and the proposed transition curve; Metals λ section and Further reading open the kCT56 article, which shows why the surface was fitted, which ASM points were kept, and the λ(C,T) figures; numbered `[n]` citations sit after the full algorithm name and jump to full Sources; back link on overflow pages
- [x] Property-token scroll accounts for sticky AppBar (`StickyAnchorScroll` + `scroll-margin-top` on `prop-*` headings)
- [x] Pure-gas compound constants table — `CompoundGasConstants` + `GET /compounds/:id/gas-constants`; Pure gas results second table (Tm, Tb, LJ, critical, formation); CMS pure-gas info updated; `FULL_INFO_PLAIN_CHARS` = 5000
- [x] CMS section + algorithm info rewrite (one page at a time with review) — complete through materials + processes: Glasses, Mineral compositions, Combustion, Multilayer wall, HTC (Nu families incl. full pipe/duct family formulas and special-geometry condensation with hybrid water auto + overrides, gas radiation, body geometry formulas on the Body tab only — detail page removed; Re/Pr/Gr/Ra/Nu sense + anchors + indented secondary notes), Recuperator section + algorithm detail, and Thermal distribution section + criteria/regimes + geometries/BCs details approved in seed; resume ≤300 / body ≤5000 plain chars; CMS tables center-aligned with Fluegel group dividers / wider nowrap Boundaries Model column; KaTeX display avoids vertical scroll
- [ ] Remaining process calculators (combustion/bed UI exists; other processes TBD)
- [ ] Full contract coverage vs Swagger
- [x] Gas charts: plot any present property; T axis follows form °C/K (live unit sync)
- [x] Other materials shows every published property of the selected state and one constants table for all states, with abbreviation and short name (`Tₘ (melting point)`, `Cₚ°298 (heat capacity)`, …); Properties versus T headers use subscripts (`Cₚ`, `Pₛₐₜ`): `CompoundPhasePropertiesService`, `GET /compounds/:id/phase-constants`, `POST /compounds/:id/phase-properties` ([spec §5](../api/SOLID_PROPERTIES_API_SPEC.md)); tests `compound-phase-properties.service.spec.ts`, `compounds-phase.controller.spec.ts`, `compound-solid-density.spec.ts`, `compound-gas-data.spec.ts`, `OtherMaterialResults.test.tsx`
- [x] Application-wide °C/K and Pa/bar/atm setting (`src/shared/settings`, `src/shared/units`; default °C and bar), used by Other materials
- [ ] Same unit setting on the other Materials and Processes pages
- [x] Linear chart y-axes pad at least 20 % below the smallest value and 20 % above the largest, so a nearly constant series (argon Cp) is a flat line
- [x] HTC convection \(h\) versus velocity plot, medium field, and sweep heading use Flow velocity for gas, mixture, and liquid
- [x] HTC Fluidized bed tab shows \(U_{mf}\), \(U_t\) and the allowed flow-velocity range before Calculate, and charts \(h\) with bed void fraction against velocity, and \(h\) against bath temperature; Molerus \(L\) follows the printed root
- [x] HTC autoselected temperatures are integers in the selected K or °C unit
- [x] HTC regime windows are a table; ranked correlations collapse after Auto or the selected comparison keys; \(T_\mathrm{sat}\) uses a subscript
- [x] HTC regime hint, windows, CHF and MHF sit in one results table after Calculate, not on the form
- [x] HTC form shows Compare all applicable correlations; individual compare keys stay collapsed until opened
- [x] HTC results hint table has no fill, a merged header with the info icon on the right, and a coloured semibold predicted-regime row
- [x] HTC shows correlation literature names, opens remaining lists with … more and closes them with less, lets solutions compare correlations, and omits Nucleate α from the liquid/solution results table
- [x] HTC results hint table lists probable regime, \(T_\mathrm{sat}\) and Leidenfrost as rows
- [x] Phase 2: SectionIntro bodies from seeds (not hardcoded calculator `description`); RefKey-style refs without `[N]` prefixes; glass per-model pages with coefficient excerpts
- [x] CMS HTML math + diagrams: KaTeX `$...$` / `$$...$$` and Mermaid `<div class="cms-mermaid">` in `HtmlContent` (atomic layout effect); SPA removes raw `#ssr-content` on boot; TeX `<` is escaped before mount; KaTeX struts and wide display formulas stay inside the info column
- [x] `/about` CV tabs (Experience / Education & languages / Competencies) from `tmp/CV/index.html` via seed markup + `CmsHtmlTabs` in `HtmlContent`
- [x] Human `/overview` (app structure image) + separate `/roadmap` from `docs/PROJECT_ROADMAP.md` (phases / target images under `/brand/docs/`)

---

## Furnace Module — superseded

**Do not implement** `backend/src/modules/furnace/`. Legacy `furnaceCombustion` landed in:

- **Thermodynamics** — transport, diffusion, aerodynamics (Ergun), Gunn Nu
- **Combustion** — solid / fluid / **bed** (`POST /combustion/bed` = packed-bed layer model)
- **Frontend** — `frontend/src/modules/processes/sections/combustion/`

Historical plan: [`STEP_02_FURNACE_MODULE.md`](STEP_02_FURNACE_MODULE.md) (banner: superseded).

---

## Recuperator Module — 100% ✅

**Implemented:** July 2026  
**Architecture:** 4 separate modules following SRP

### `combustion/` — 100%
**Path:** `backend/src/modules/combustion/`
- [x] `combustion.module.ts` — imports `ThermodynamicsModule`, `ThermalExchangeModule`
- [x] `services/combustion.service.ts` — facade; `flueGas()` runs the mode selected by the recuperator (`CombustionModeInputDto`); the carbon-equivalent `calculate()` and `POST /combustion/calculate` are removed (September 2026)
- [x] Shared core: enthalpy, WGS + NASA Kp dissociation (`OH`,`H`,`O`), brentq flame `T`
- [x] Mode 1/2 `solid-combustion.service.ts` (direct; two-step with computed T_step1, generator and furnace losses)
- [x] Mode 3 `fluid-combustion.service.ts` (gaseous by species, liquid by elemental analysis)
- [x] Mode 4 `bed-combustion.service.ts` + `chemical-kinetics.service.ts` (layer march, legacy kinetics, Gunn/Ergun, `MultilayerWallService` wall losses, steam injection, burnout)
- [x] `data/fuels/` — `charcoal-briquette`, `charcoal-oak` (verbatim `FuelDatabase.js`), `map-pro`
- [x] DTOs: `combustion-mode-input` (recuperator mode selection), `solid-direct`, `solid-two-step`, `fluid-fuel`, `bed-combustion`, `condensed-fuel`, `combustion-step-result`
- [x] `constants/combustion.constants.ts` — verified legacy values + `BED_KINETICS` (legacy E/A/ΔH)
- [x] `controllers/combustion.controller.ts` → `POST /combustion/solid/direct`, `/solid/two-step`, `/fluid`, `/bed`, `GET /combustion/fuels`
- [x] `GasPropertiesService.absoluteEnthalpy/absoluteEnthalpyMixture`, NASA-7 `entropy`/`gibbsEnergy`; SO2/SO3 NASA-7 low/high sets fixed
- [x] Gases C2H6, C3H8, C4H10, iC4H10, C2H2, C3H4, aC3H4, C3H6 + MAP-gas preset `map-pro` (composition to be confirmed)
- Algorithms: [`docs/algorithms/combustion/`](../algorithms/combustion/README.md)

### `refractory/` extension — 100%
- [x] `enums/refractory-thermal-material.enum.ts` — 19 refractory materials
- [x] `data/interfaces/refractory-thermal.interface.ts` — `RefractoryThermalEntry`, λ/ε coefficient types
- [x] `data/materials/refractory-thermal.data.ts` — `REFRACTORY_THERMAL_MATERIALS[]` + O(1) `REFRACTORY_THERMAL_MAP`
- [x] `services/refractory-thermal.service.ts` — pure computation (no hardcoded values)

### `metals/` — 100%
**Path:** `backend/src/modules/metals/`
- [x] `metals.module.ts`
- [x] `enums/metal-material.enum.ts` — AISI_304, MILD_STEEL (poly λ/ε overrides)
- [x] `types/metal-thermal-entry.type.ts`, `metal-lambda-coefficients.type.ts`, `metal-emissivity-coefficients.type.ts`, `metal-alloy-record.type.ts`, `metal-property-series.type.ts`, `metal-dataset-index.type.ts`
- [x] `data/materials/metal-thermal.data.ts` — poly `METAL_THERMAL_MATERIALS[]` + `METAL_THERMAL_MAP`
- [x] `utils/metal-dataset.ts` — loads `shared/processed/metal-data`
- [x] `services/metal-thermal.service.ts` — poly λ/ε + table cubic-spline λ/Cp/CTE/ρ + optional `lambdaKct56`
- [x] `dto/metal-thermal-query.dto.ts`, `metal-thermal-result.dto.ts`, `metal-summary.dto.ts`
- [x] `enums/metal-lambda-model.enum.ts` — `table` \| `kCT56`
- [x] `utils/kct56-conductivity.ts` + `data/kct56-conductivity.data.ts` — Chebyshev F(C,T) carbon-steel λ
- [x] `controllers/metals.controller.ts` → `GET /metals/list`, `GET /metals/thermal-properties?lambdaModel=`
- [x] Algorithm doc [`docs/algorithms/metals/KCT56_CARBON_STEEL_CONDUCTIVITY.md`](../algorithms/metals/KCT56_CARBON_STEEL_CONDUCTIVITY.md) lists all 42 shipped \(a_{ij}\), rounded to 4 decimal places, shows the surface and λ(T) figures, and records rejected fit variants with reasons; fit scripts `tmp/scripts/t_conductivity*.py`
- [x] Dataset synthesis: `make metal-data-build` → `shared/processed/metal-data/`; pure-metal Abu-Eishah join into compound-data; spec [`METAL_DATA_SPEC.md`](../scripts/METAL_DATA_SPEC.md)
- [x] Steel composition gap fill (raw tables): ASM chem-composition PDF → tesseract inventory + Surya OCR → `tool_steel_composition.json`, `stainless_heat_resistant_composition.json`, `former_sae_steel_composition.json` (+ obsolete tool); coverage report `tmp/reports/python/metal-data/composition-gap-fill.json`
- [x] Alloy `materialId` / filenames prefer SAE/AISI (`sae-*` / `aisi-*`); UNS only when no grade is known (kept in `aliases.uns`)
- [x] Steel Andrews Ac1/Ac3 (`Andrews1965`) on alloy `criticalTemperatures`; property `approximation` by physics: λ and ρₑ = Ac3 `low`/`high` split (free linear above, then anchored quadratic; if continuous join fails gate, move `Tswitch` to a nearby measured knot via `switchMovedFromAc3_K`); Cp = `indenCp` @ Tc; α/density = single quadratic; donor **link + scale** under `provenance.donors`; ElMD donor ranking (`Hargreaves2020ElMD`); RefKeys `Andrews1965`, `Inden1981`, `HillertJarl1978`, `Hargreaves2020ElMD`

### `thermal-exchange/` — 100%
**Path:** `backend/src/modules/thermal-exchange/`
- [x] `thermal-exchange.module.ts`
- [x] `enums/wall-geometry.enum.ts` — FLAT, CYLINDER, SPHERE
- [x] `services/multilayer-wall.service.ts` — inner surface temperature via `brentq` on Q_inner − Q_outer (September 2026, replaced binary search; `endFactor` input removed), FD traverse with λ(T), returns `temperatureProfile`, outer cooling
- [x] `services/recuperator-htc.service.ts` — overall HTC; air-side supports mixed compositions (air+steam, air+smoke); radiation via `gasRadiationHTC` when H₂O/CO₂ present
- [x] `dto/layer.dto.ts`, `multilayer-wall-input.dto.ts`, `multilayer-wall-result.dto.ts`, `wall-temperature-point.dto.ts`
- [x] `dto/recuperator-htc-input.dto.ts` — optional `airComposition` (defaults to pure air)
- [x] `controllers/thermal-exchange.controller.ts` → `POST /thermal-exchange/multilayer-wall`

### `recuperator/` (thin) — 100%
**Path:** `backend/src/modules/recuperator/`
- [x] `recuperator.module.ts`
- [x] `enums/hole-form.enum.ts` — SQUARE, CIRCLE, TRIANGLE, CIRCLE_IN_RING
- [x] `services/recuperator-geometry.service.ts` — areas, perimeters, dEq, ray lengths
- [x] `services/recuperator.service.ts` — 8-neighbour grid-search optimizer; optional `wallMaterial` → λ(T)/ε(T) via `MultilayerWallService`, returns `wallPropertyProfile`
- [x] `dto/recuperator-input.dto.ts`, `recuperator-result.dto.ts`, `wall-property-point.dto.ts`
- [x] `controllers/recuperator.controller.ts` → `POST /recuperator/calculate`

### Common utilities
- [x] `common/utils/math.util.ts` — `logMean(x1, x2)` (moved from `MultilayerWallService`, used across thermal-exchange + recuperator)

**Algorithm docs:** [`docs/algorithms/recuperator/`](../algorithms/recuperator/) (9 spec files)

---

## Thermal Distribution Module — 0%

**Target path:** `backend/src/modules/thermal-distribution/`

- [ ] Module structure (not yet started)
- [ ] Volume-average temperature
- [ ] API design

Algorithm spec: [`docs/algorithms/thermal-distribution/`](../algorithms/thermal-distribution/) (12 spec files covering geometries, methods, API, calibration, validation, examples)

- Root finding standardised (September 2026): hollow-cylinder BC III eigenvalues via `brentq` (grid-scan brackets), J₀ zeros (`besselJ0Roots`) via `newtonPolish`. Profile formulas unchanged.
- Simpson's rule moved to `common/utils/simpson.util.ts` (`simpson`, re-exported from `quadrature.util.ts`); the two local copies in the former series util files removed. Results unchanged.
- Conventions Phase 5: series/eigenvalue helpers are static classes (`SeriesBc1`, `SeriesBc3Plate`/`Cylinder`/`Sphere`, `SeriesHollowBc3`, `EigenvaluesBc*`, `CharacteristicLength`); orchestration helpers `ThermalSeriesTemp` / `ThermalSeriesMean`; controller DTO adapter is `ThermalDistributionService.toProfileOptions`.

---

## Thermophysical Module — 0%

**Target path:** `backend/src/modules/thermophysical/` + `python/src/thermophysical/`

- [ ] Module structure
- [ ] Material database service
- [ ] Property calculator
- [ ] CSV/DB data migration
- [ ] PubChem integration

Spec: [`STEP_03_THERMOPHYSICAL_MODULE.md`](STEP_03_THERMOPHYSICAL_MODULE.md), [`thermophysical-library/`](thermophysical-library/)

---

## Database — ~40% (CMS)

- [x] TypeORM wired (`DatabaseModule`)
- [x] CMS migrations (`admin_user`, `page`, `site_setting`)
- [x] CMS seed JSON (`shared/seed/cms/`) + `make db-install` (16 in-page + 48 overflow info pages; Aqueous solutions + HTC rewrite; Leidenfrost gate as its own overflow page, transition boiling and kCT56 articles with the conductivity surface; retires `/info/materials/gases` and `/info/processes/htc/details/pool-boiling`)
- [x] Single-admin JWT auth + password change (`admin_user.singleton` unique; boot deletes duplicate rows; tests `auth.service.spec.ts` + `admin-bootstrap.service.spec.ts`)
- [x] Admin access + refresh token pair (`POST /admin/auth/login` + `POST /admin/auth/refresh`; SPA + SE UI refresh on a 60s tick near expiry and on `401`; `JWT_REFRESH_SECRET` / `JWT_REFRESH_EXPIRES_IN`)
- [x] Public/admin page + site-settings APIs
- [x] Nest SSR HTML shell + nginx document routing
- [x] SSR `#ssr-content` wrapped in `<noscript>` so info pages do not flash raw TeX/HTML before SPA boot
- [x] SPA client updates `<title>` / meta description on navigation (`DocumentMeta` + `useCmsDocumentMeta`)
- [ ] Scientific dataset migrations (still planned; see [`DATABASE_AND_VERSIONING.md`](../plans/DATABASE_AND_VERSIONING.md))

CMS API: [`docs/api/CMS_API_SPEC.md`](../api/CMS_API_SPEC.md)  
Spec (legacy tables): [`STEP_05_DATABASE_MIGRATION.md`](STEP_05_DATABASE_MIGRATION.md)

---

## Testing — ~30%

### Backend unit tests

| Area | Spec files | Lines | Status |
|------|-----------|-------|--------|
| Refractory services | 12+ | expanded | ✅ Expanded; blend-optimizer has mocked unit spec (+ demo) |
| Refractory data / utils | several | — | ✅ Component properties + eutectic systems specs |
| Thermodynamics services | 9 | — | ✅ Aerodynamics, diffusion, dimensionless, gas-props, radiation, transport, … |
| Thermodynamics controllers | 1+ | — | ✅ Fluid controller covered |
| Common thermal | 1+ | — | ✅ Gas compounds + related |
| Conventions (file length + structure) | 4 | — | ✅ Baselines empty; ratchet green (host or Docker) |

### Missing
- [ ] Backend integration tests (0)
- [ ] Frontend tests (0)
- [ ] E2E tests (0)

Full test spec: [`docs/TEST_SPECIFICATION.md`](../TEST_SPECIFICATION.md)  
Per-service checklist: [`docs/SERVICE_TEST_CHECKLIST.md`](../SERVICE_TEST_CHECKLIST.md)

---

## Next Actions

### Highest priority

1. ~~**Expand thin refractory test files**~~ — done
2. ~~**Add thermodynamics service tests**~~ — done
3. ~~**Frontend: Phase Equilibrium + Blend Optimizer**~~ — already in `mineral-compositions/`; gas charts now sync T unit + plot present keys
4. ~~**Phase 8.2 coverage report**~~ — done: 98 suites / 1385 passed; 87.17 % stmts / 88.32 % lines (`test:cov` 2026-11-24)
5. **Frontend verify** — restore full `frontend/node_modules` (vitest/highcharts) and run `npm test` / `npm run typecheck`
6. ~~**Furnace module**~~ — superseded by Combustion + Thermodynamics (see section above)
7. ~~**Blend-optimizer unit tests**~~ — `blend-optimizer.service.spec.ts` (mocked evaluate/expand) + `blend-optimizer-ranking.spec.ts`; demo retained

### Conventions refactoring (complete on `refactoring`)

Plan: [`CONVENTIONS_REFACTORING_PLAN.md`](CONVENTIONS_REFACTORING_PLAN.md).  
- [x] **Phase 0** — suite baseline (1137 tests), conventions + structure ratchet, Swagger snapshot, D2 equation-type exception in `CONVENTIONS.md`.  
- [x] **Phase 1** — `metals` pilot: split metal thermal shapes into `types/*.type.ts`.  
- [x] **Phase 2** — `thermodynamics`: known-fluid split; `CompoundFluidPropsService` (V7=0); helpers → `utils/` (V6=0); controller split by resource; structure baselines shrunk.
- [x] **Phase 3** — `common/`: V5→0; one-construct splits; `EquationValidity` static class; 40 data-shape interfaces → `types/*.type.ts` (kept `Equation` / `NasaThermo` / `NasaMethod`); docs updated.
- [x] **Phase 4** — combustion types + `BedMarchService`; `WallMaterialKey` split; recuperator smoke/balance extract (V9 −2, V2 −1).
- [x] **Phase 5** — `thermal-distribution`: CP5.0 bit-identical goldens; eigenvalue/series/characteristic-length → static classes; BC3 series split by geometry; `toProfileOptions` on service; `ThermalSeriesTemp`/`ThermalSeriesMean` extract (service ≤300); structure + file-length baselines shrunk.
- [x] **Phase 6.1** — refractory constants: `*.constants.ts` renames; `CALCULATION_CONSTANTS` / `BLEND_OPTIMIZER_CONSTANTS` single exports; `BlendOptimizerScenarios`; viscosity coefficients → `data/viscosity-parameters.data.ts`.
- [x] **Phase 6.2** — viscosity enums split (`ViscosityModel` / `ViscosityModelType` / `ConfidenceLevel` / `ExtrapolationRisk` + `VISCOSITY_MODEL_NAMES`); `GlassViscosityModelDto` / `ConversionDirectionDto` → `enums/`; water-demand DTO uses `WorkabilityType`.
- [x] **Phase 6.3** — refractory `interfaces/` multi-exports → `types/*.type.ts` + `*TypeGuards` static classes; structure baselines cleared for those files.
- [x] **Phase 6.4** — refractory utils: VTF split; `ViableRangeFormatter`; `GlassComposition` + `InvalidCompositionError`; `CompositionCharacteristics` → `types/`; `GlassViscosityArrhenius`; `GlassViscosityIida`; **Nakamoto** structural α (`GlassViscosityNakamoto`, F→CaF₂ remap, 1100–2100 °C bounds, RefKeys `Nakamoto2007`/`2009`, Ch. 13). Refractory `exportedFreeFunctions` baseline empty.
- [x] **Iida literature form** — Modal Surya OCR of Kekkonen/Liu/Kalicka; Ch. 13 rewrite to A(T)/E(T)+Bi* + Table 9 η₀ᵢ/αᵢ (Cr₂O₃); RefKeys `Iida2000`/`Kekkonen2012`/`Liu2019`/`Kalicka2009`; CMS `/info/.../iida` updated after code. Inventory: `tmp/reports/slag-viscosity-models/`.
- [x] **Nakamoto CMS info** — `/info/materials/glasses/details/nakamoto-2009` (2009 extends 2007 structural α; α table, F remap; RefKeys `Nakamoto2009`/`Nakamoto2007`); old `…/nakamoto-2007` path retired; display name / warnings say Nakamoto 2009 (API enum remains `NAKAMOTO_2007`).
- [ ] **Slag models + Slag Atlas melt examples** — roadmap step **2** [`SLAG_VISCOSITY_MODELS.md`](../plans/SLAG_VISCOSITY_MODELS.md); OCR/inventory in `tmp/reports/slag-viscosity-models/`; Iida + Nakamoto 2009 done. Slag Atlas pages: 353–354 (Riboud/Urbain methods), viscosity tables 358, 361, 375–380, 382–387, 389, 391–393, 395–396, performance 397. Remaining models:
  - [ ] Classic Urbain (Kekkonen §3.1 Tables 3–4)
  - [ ] Modified Urbain / Kondratiev (Kekkonen Table 5)
  - [ ] Riboud (eqs 18–19)
  - [ ] NPL Mills–Sridhar (eqs 21–23 + optical basicity)
  - [ ] Ray–Pal (eqs 24–26)
  - [ ] KTH / THERMOSLAG subset (Table 10; CaO–FenO–MgO–MnO–SiO₂; partial)
  - [ ] Optional: Kalicka family Iida (a(T), b(T), Bcorr) — narrow family
  - [ ] Optional: Liu stainless α\* pack (Table 7; 1600 °C only)
- [x] **Phase 6.5** — refractory services/controller under 300: packing (`CPMCalibration` type + Furnas/resolve utils); mix-thermal private round helpers; shrinkage models/stages + constants; glass-viscosity model-selection/result-meta; blend-optimizer evaluate/expand/ranking; controller split into composition/packing/thermal (routes identical). File-length + packing structure baselines cleared.
- [x] **Phase 7** — split all 15 docs over 500 lines into topic files + parent indexes; file-length baseline empty; stale heat-conduction/compound-data links fixed; `make doc-links` green.
- [x] **Phase 8** — structure baseline cleared; `codemod-*.mjs` removed; Jest ratchets only; **8.2** `test:cov` 87.17 % stmts / 88.32 % lines (98 suites / 1385 passed, 2026-11-24).
- Detailed transport / compound-data / liquid-HTC changelog: [`IMPLEMENTATION_STATUS_THERMO_LOG.md`](IMPLEMENTATION_STATUS_THERMO_LOG.md). CH07/HTC docs: Mikheev (3-38), Isachenko (8.16)–(8.20); VDI chapter cites now carry printed pages; code `mikheev` uses \(0.021\). Carbajo immersion Leidenfrost uses eq. (55). Minimum-film checks and the boundary Leidenfrost gate, including `POST /thermodynamics/leidenfrost` and the plan diagram: thermo log. Water CHF without the 2.5 subcooling limit: thermo log.
- [x] **Boiling curve and measured data** — `BoilingCurveService`, `htc-data` dataset, `HtcBoilingCurvePanel`; details in the thermo log. The chart marks developed nucleate boiling, and \(q_1\), \(T_1\), \(q_2\), \(T_2\) name their algorithms. Boiling-water copper uses Kalinin (60) for \(q_1\); cold-bath steel uses full wetting and the flatter shape. Above \(p/p_c = 0.16\) the Leidenfrost gate stays on the Carbajo general form. The HTC surface field is a searchable list of 21 walls: the measured liquid walls, mild steel, aluminum, phosphor gear bronze, chamotte, mullite, silica, corundum and silicon carbide. It refuses a surface that is not solid at \(T_s\). The HTC over T chart opens on the form values and recalculates when the fluid temperature or the pressure changes. The results table lists self-regulated nucleate boiling with calculated Kobasko \(T_\mathrm{I}\) and \(T_\mathrm{II}\) limits. Omitted \(T_\mathrm{o}\), \(\lambda\) and \(R\) take the HTC_03 defaults. Open: figure audit, [`HTC_BOILING_CURVE_BUILD_PLAN.md`](../plans/HTC_BOILING_CURVE_BUILD_PLAN.md)
- [x] **Dhir & Purohit 1978 dataset** — Tables 1 and 2 stored; details in [`IMPLEMENTATION_STATUS_THERMO_LOG.md`](IMPLEMENTATION_STATUS_THERMO_LOG.md)
- [x] **Transition-boiling figure reads** — Bui–Dhir, Peterson–Bajorek, Kalinin Fig. 47 and Zakharchenko datasets; details in the thermo log
- [x] **Condensation / pool / film boiling HTC** — condensation hybrid film; `pool_boiling` Auto Rohsenow plus Tolubinsky / Cooper / Stephan / Gorenflo; film-boiling Bromley / Isachenko / Berenson / Hsu–Westwater; CHF endpoint; sphere / in-tube condensation; flow boiling; fluidized Molerus. Docs: `HTC_01`–`HTC_04`, `HTC_06`. Rectangle laminar Nu table check and finned-tube η_f: thermo log. Leidenfrost gate implemented: printed tables stored, Brito curves read, hint calls the gate. Algorithm docs for the Leidenfrost gate, the transition-boiling curve and kCT56 carry the author line `Pavlo Zakhovalko, date. © 2026`. Plan: [`HTC_LEIDENFROST_DATA_PLAN.md`](../plans/HTC_LEIDENFROST_DATA_PLAN.md). Fluidized-bed calculation implemented: limits, voidage, M5 wall and particle \(h\), liquid bed. The HTC form opens it on a Fluidized bed tab after Solution, defaults to air and a fluidizing velocity, and takes particle properties from a solid catalogue pick. Canonical lowercase NASA condensed keys keep other solids such as lime usable. The form shows particle diameter in µm, one Particles section after the gas, and bulk dense surface walls. Geometry stays the object shape after internal or external, with form names and an SVG dimension sketch per form; nucleate calculation uses `pool_boiling`. Velocity sweeps on a vertical cylinder, horizontal plate, or inclined plate follow \(\mathrm{Re}\). Plan: [`HTC_FLUIDIZED_BED_PLAN.md`](../plans/HTC_FLUIDIZED_BED_PLAN.md). Changelog: thermo log.

### Medium priority

4. ~~**Transport / aerodynamics services**~~ — aerodynamics + transport covered by unit tests; Ergun ΔP implemented
5. ~~**Recuperator / combustion modules**~~ — already at 100% in this status file
6. ~~**Furnace module**~~ — superseded (combustion bed + thermodynamics)
7. **Database migrations** — required before any persistent data features
8. ~~**Refresh [`ROADMAP.md`](ROADMAP.md)**~~ — module-map statuses updated

### USGS Bulletin 2131 staging OCR (November 2026)

- [x] PDF at `shared/sources/compound-data/USGS Bulletin 2131 Thermodynamic properties of minerals (Robie Hemingway 1995).pdf`
- [x] RefKey `RobieHemingway1995` in `shared/references/references.json`
- [x] OCR CLI `python/src/scripts/usgs2131_ocr.py` + package `python/src/usgs_bulletin_2131/` (core 298/Cp tables PDF 10–76 + Priority-1 high-T + index; Modal/local via page-ocr)
- [x] Make: `usgs2131-ocr`, `usgs2131-ocr-smoke`, `usgs2131-build`, `usgs2131-verify`, `usgs2131-test` ([`scripts/make.d/15-usgs-bulletin-2131.mk`](../../scripts/make.d/15-usgs-bulletin-2131.mk)); spec [`USGS_BULLETIN_2131_SPEC.md`](../scripts/USGS_BULLETIN_2131_SPEC.md)
- [x] Robie staging = per-phase `robie-hemingway-1995/<phaseId>.json` at staging root (no compact `phases.json`; texts stay in tmp)
- [x] Generic mineral header + formula-next-line parser (`parse_tables.py` + `mineral_aliases.py`)
- [x] High-T table parse (`parse_high_t.py`) + complete `<phaseId>.json` at staging root
- [x] `make usgs2131-list-missing` / `usgs2131-ocr-missing` (skip pages that already have OCR)
- [x] `robieHemingway` equation type (backend method + compound-data overlay for `status: ok`)
- [x] Robie dataset build uses OCR `page-NNNN.txt` only; clears staging root/`compounds/` before rewrite; page-053.txt two-line Cp; single-A1 Cp (Gibbsite) accepted
- [ ] Cross-source gates / remaining Robie join cleanup beyond OCR-only

### Thermochemical staging from free Tier-1/2 sources (November 2026)

- [x] Sources under `shared/sources/minerals-thermodynamic/` with working copies in `tmp/sources/<topic>/<group>/` (Abdul thesis, hp633ver.dat, Mao, Pankratz 672, Koroleva, Jung, Malan, Watanabe, Yazhenskikh, Nagai; USGS PDF + OCR)
- [x] Processed root `shared/processed/minerals-thermodynamic/` (renamed from `thermodynamic-staging/`) holds **`index.json` only** at root + per-source subfolders
- [x] **Universal contract:** every extracted source → `phases.json` only (calculable numbers + `ref` + `convention` + per-phase `status`); texts/OCR/raw in tmp — [`THERMOCHEMICAL_STAGING_SPEC.md`](../scripts/THERMOCHEMICAL_STAGING_SPEC.md)
- [x] Extractor `make thermodynamic-staging-extract` → HP633, Abdul, Robie, Koroleva, Malan, Watanabe, Jung Table 1, Nagai, Pankratz oxides, Mao scope
- [x] `hp633_parse.py` ingests **all** `EoS=` endmembers from `hp633ver.dat` (276), not a selected subset; `ENDMEMBER_MAP` only enriches known phase ids
- [x] Modal Surya OCR helpers: `thermodynamic-staging-ocr-jung` / `-pankratz` / `-mao` ([`16-thermodynamic-staging.mk`](../../scripts/make.d/16-thermodynamic-staging.mk))
- [x] Melt OCR catalog + runner: `ocr_jobs.py` + `thermodynamic_staging_ocr_run.py`; `make thermodynamic-staging-ocr-melt` / `-ocr-job` / `-ocr-yazhenskikh` / `-ocr-malan` / `-ocr-mao-papers` (skip existing dumps; Mao Papers I–V from `shared/sources/minerals-thermodynamic/mao-papers/`)
- [x] RefKeys `HollandPowell2011` … `Nagai2009`
- [x] Mao 2006 CAS paper + RefKey `Mao2006` + `mao_2006_cas_parse.py` → processed `mao-2006/phases.json` (Tables I/III **ok**; OCR under `tmp/sources/melts/oxide-melt-assessments/OCR/mao-2006-cas/`). Pool layout and names: [`SOURCE_POOL_ORGANIZATION.md`](../SOURCE_POOL_ORGANIZATION.md)
- [x] `mao-2005/` removed from processed (kappa thesis has no usable coeffs); only `mao-2006/` staged
- [x] Melt OCR batch complete (`yazhenskikh-2007/08/09`, `jung-2009`, `malan-2019`, `mao-2006-cas`, `abdul-2023-ccr` under `tmp/sources/melts/oxide-melt-assessments/OCR/<source>/`)
- [x] Jung 2009 Table 1 MQM cleanup: parse full page-ocr (8 pages); Δg°/q0i match ISIJ Table 1 exactly (`jung_parse.py` + tests)
- [x] Koroleva 2017 Modal Surya OCR (10 pp) + `koroleva_parse.py` → silicate/borate Tables 1–2 + regression eqs (6)(7)(10)(11) in `koroleva-2017/phases.json`
- [x] OCR policy locked: [`OCR_POLICY.md`](../scripts/OCR_POLICY.md) — pdftotext/Tesseract = fast understanding (+ Tesseract for deep segmentation); `page-ocr` AI engines = final dataset OCR (Surya default; **Chandra preferred for Russian**; MinerU / Qwen optional) — linked from CONVENTIONS / AGENTS / staging specs
- [x] page-ocr Modal engines as **separate** apps: Surya `PageOcr`, MinerU `MinerUOcr` (`pipeline` + `lang=ru`→`east_slavic`), Chandra `ChandraOcr` (HF **BF16** / **A10G**; best on Mikheev RU bake-off), Qwen3.5-9B `QwenOcr` (llama.cpp **Q8_0** / **T4** default) — [`PAGE_OCR_MODAL.md`](../scripts/PAGE_OCR_MODAL.md); `make page-ocr-deploy-{surya,mineru,chandra,qwen,all}` in `scripts/make.d/21-page-ocr.mk`
- [x] Shared batch dump `page_ocr.dump_pages` (`page_dump.py`); domain OCR CLIs are thin path/selection wrappers (HT, staging, NSRDS21, Stern, USGS2131)
- [x] Malan Table 3 from page-ocr → staging (quasichemical Δg Fe³⁺–Ti⁴⁺ + hematite/rutile/FPB SS); Yazhenskikh 07/08/09 OCR inventories → `partial` staging; RefKeys `Yazhenskikh2007`…`2009`
- [x] Abdul CCR Modal OCR complete (16 pp) + `abdul_ccr_parse.py` → tmp cross-check only (`phases.cross-check.json` under tmp); processed keeps sole `abdul-2023/` thesis TDB
- [ ] Drop remaining Mao Papers I–V into `mao-papers/` if needed
- [x] Minerals-thermodynamic → compound-data is part of `make compound-data-build` (no separate overlay target; `NO_MINERALS=1` to skip)
- [x] Phase-equilibrium **plan** updated: CALPHAD-estimate default on compound-data + eutectics + molten salts + glass; incomplete ionic liquid → documented fallbacks; digitized diagrams deferred; legacy eutectic/diagram kept for `compare` — [`FULL_PHASE_EQUILIBRIUM.md`](../algorithms/phase-equilibrium/FULL_PHASE_EQUILIBRIUM.md), legacy detail [`LEGACY_DIAGRAM_PHASE_EQUILIBRIUM.md`](../algorithms/phase-equilibrium/LEGACY_DIAGRAM_PHASE_EQUILIBRIUM.md)
- [x] Engine C v1 (CALPHAD estimate rungs 3–5) + `legacyEutectic` extracted; `POST /refractory/phase-equilibrium` takes `PhaseEquilibriumInputDto` (`algorithmMode` calphad/legacy/compare)
- [x] Abdul liquid `functions` map exported into `shared/processed/minerals-thermodynamic/abdul-2023/phases.json` (parser fix for `$ … FUNCTIONS` comments / `SIO2L0`); backend `AbdulExpression` + `AbdulLiquid` + CAS probe on Engine C (`calphad_partial_excess` when evaluable); frontend Chemical tab fractions + mode/compare
- [x] Engine C Gibbs minimisation: `CalphadGibbsMinimizer` (`nelderMead` + mass-balance penalty), `CALPHAD_CANDIDATE_SOLIDS` / liquid NASA end-members, `CompoundLiquidValue`, Mao `oxideG` probe (`MaoLiquid`); amounts from Gibbs when G data allow, else eutectic/Tm lever
- [x] CAS liquid excess ladder in Gibbs: Abdul associate speciation → Mao ionic P–Q → oxide Redlich–Kister (`CasLiquidExcess` / `AbdulAssociateSpeciation` / `MaoIonicSpeciation`)
- [x] Library XRD `mineralogy` for all mix components (`MATERIAL_MINERALOGY` + inline overrides, `PHASE_CATALOG`, `AmorphousRemainder`; consistency test)
- [x] Glass points wired through `MeltPropertyBundle` / response parts; Chemical tab shows unreacted-core and quenched-matrix glass points
- [x] Swagger response DTOs: `PhaseEquilibriumResultDto` (+ nested block/part/crystal/unreacted/matrix/metadata)
- [x] Chemical tab: refractoriness card / `/refractoriness` call removed (old oxide-effect + RUL scaling unreliable vs liquid % at T); use phase-equilibrium liquid sweep + η until L\*/viscosity cone estimate is wired
- [ ] Enable `legacyDiagram` after diagram validation; refractoriness from CALPHAD L(T)+η (see `REFRACTORINESS_ALGORITHM.md`)

### Source-extractor migration (November 2026)

- [x] SE FastAPI `/api/v1` + `/docs` + CLI `python -m source_extract.cli`
- [x] `SourceAdapter` registry (`SE_ADAPTER_MODULES` + entry points); host `phase_diagrams.adapter` / `yaws1999.adapter`
- [x] CommandSpec/ParamSpec; job runner; make `pd-*` → SE CLI; `extract_phase_diagram.py` shim
- [x] LLM client factory (Google/OpenAI/Anthropic/compatible) + call recorder; OCR region + assist tools
- [x] Dataset current/history + file `RunRecorder` + history commands; promote archives previous
- [x] Review spine + React GUI screens; nginx `/source-extractor/`; main-frontend nav link; marker reader drops an open centre whose rays miss the outline
- [x] Full port of diagram-review domain into `source_extract/review/` (split ≤300-line modules; adapter roots via `review_paths` / `SE_WORK_ROOT`)
- [x] Review REST: sessions, geometry edits, Analyze→JobRunner, confirm, guidance heuristics
- [x] React Review editor: systems+sessions rail, canvas engine (`view` pixels), tool modes, Analyze/Confirm/Undo (binary + ternary); Figures screen edits marks, seeds curves, pans with Alt-drag, draws series signs in non-black colours, highlights one series, Confirm writes figure-reads.json and keeps the page image and config in `<source-id>/pages/` (`test_figure_page_store.py`), and Dataset shows that file
- [x] Unit tests: barycentric/retrace, draft resolve prefers rich candidate, binary axes, move/undo
- [x] Guest vs admin review: Nest JWT gates SE mutating APIs; public `GET /review/drafts/{id}`; guest edits in `sessionStorage` only; Analyze/Confirm/jobs/OCR/scripts admin-only; Confirm writes the reviewed system and its liquidus fits to `systems/<system>.json`
- [ ] §12 cutover gate remaining: Analyze+reload in GUI end-to-end, NBS-backed extract, OCR zone re-query, LLM proposal apply, history diff
- [ ] Delete host `phase_diagrams/cli` handlers and local diagram-review after cutover

Plan: binary liquidus uses stroke anchors and fitted spans by default, one fit per configured segment; ternary polylines stay until [`OPEN_ITEMS.md`](../../shared/processed/phase-diagrams/OPEN_ITEMS.md) §5. [`docs/plans/SOURCE_EXTRACTOR_MIGRATION.md`](../plans/SOURCE_EXTRACTOR_MIGRATION.md).

### Heat-treatment data (December 2026)

Store `shared/processed/heat-treatment/` · Spec [`HEAT_TREATMENT_DATA_SPEC.md`](../api/HEAT_TREATMENT_DATA_SPEC.md).
- ✅ Formats, registry, validator, catalog/gaps, SE format ids; OCR under `tmp/sources/<topic>/<group>/OCR/<source-id>/` + `make heat-treatment-build` (RefKeys 86–90)
- ✅ Promoted A2 as `water-salt-solution`; model params + cooling times as table rows/`units`; Brito 2018 vegetable-oil logger curves as `quench-cooling-curve`
- ❌ CCT; inverse HTC; original high-T Pitzer papers (U1)
- ✅ A1 Conde ρ/σ plus SLE/VLE for LiCl/CaCl₂; Zemaitis γ± + 1–1 a_w/boiling via compound-data → solution-data (D10)
- ✅ Solutions API: Conde SLE for LiCl/CaCl₂, diagram boiling/freeze-out/saturation, window refusals, MgCl₂ freeze-out refused until the ice limb is repaired while γ± still runs above the ice axis, °C/K form unit with matching result and plot temperatures, property sweeps (calculated grid + measured points with ref tooltip), solution HTC (β from density, `STANDARD_GRAVITY_M_S2`), Tolubinsky α, Jamialahmadi 2004 electrolyte α, Rohsenow fallback outside that printed window, solution nucleate CHF ceiling, and Kobasko duration — [`SOLUTIONS_API_SPEC.md`](../api/SOLUTIONS_API_SPEC.md), [`SOLUTION_PROPERTIES.md`](../algorithms/SOLUTION_PROPERTIES.md), [`HTC_03_ELECTROLYTE_POOL_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_03_ELECTROLYTE_POOL_BOILING.md)
- ✅ Solution HTC charts: after Calculate the calculator plots \(h\) versus concentration and \(h\) versus bath temperature. Solution HTC over T is left for a later update — [`HTC_08_SOLUTION_HTC_CHARTS.md`](../algorithms/heat-transfer-coefficient/HTC_08_SOLUTION_HTC_CHARTS.md), [`SOLUTIONS_API_SPEC.md`](../api/SOLUTIONS_API_SPEC.md)
- ✅ B1/B2 boiling-window constants → `quenchant-model-parameter` (nucleate exponent + water (4-11), CHF `k` + water `q_cr1`, film β/Bromley/radiation-cessation, Labuntsov `β_*`); G6/D7 closed; U9 originals still open
- ✅ B7 Fig.1 → `q_cr1_concentration`; B8 Table V → `ms_carbon`; G7/D8 closed. HTC docs recover Tolubinsky–Kobasko α from Nu; duration τ_nb is `HTC_05_TRANSIENT_NUCLEATE_DURATION.md`; name and sources sit before each formula, first-source index after
- ✅ Zemaitis OCR/datasets + runtime via compound-data → `solution-data/`; γ± and a_w/boiling when Conde absent ([`zemaitis/`](../algorithms/zemaitis/README.md), [`SOLUTION_DATA.md`](../scripts/SOLUTION_DATA.md))
- ✅ A3 MgCl₂/CaCl₂ special points + saturated boiling ends → `solution-phase-equilibrium`; compound-centric `solution-data/` via `make solution-data-build` (experimental + model links; `solutionData` on compound-data, skip valid links) — [`SOLUTION_DATA.md`](../scripts/SOLUTION_DATA.md)
- ✅ A3 handbook figure index and analysis of the approved water–salt systems and the remaining handbook systems; CaCl₂ plates are Figs. 49–51, Fig. 48 is the MgCl₂ closed-volume diagram, and the MgCl₂ 6H₂O–4H₂O point is 116.7 °C; `make apd-crop` writes plate crops, configs, and Water–salt review drafts named as the system, such as `NaCl-H2O`; a saved crop is cut again when its caption is another figure, its printed salt is another formula, or a top or bottom frame line is missing; overlapping split ink pieces of one plate (e.g. KNO₂ Fig. 376) are merged into one crop box and again in `detect_frame` so extract can fit all four edges; a caption-matched atmospheric plate is kept even when a same-salt closed-volume sibling scores higher on OCR (e.g. KNO₃ Fig. 390 vs Fig. 391); a band OCR misread of CaCl₂ Fig. 51 as "54" is replaced by the BaCl₂-named frame on p. 27; a rewritten crop refreshes the Analyze render cache and replaces a size-mismatched overlay; opening a crop draft shows the diagram crop before axes exist; Analyze keeps the crop and rebuilds axes, frame, and curve seeds from it before extract, clearing prior draft curves; a flat ice liquidus still seeds when horizontal travel is long enough (Na₂CO₃); freezing and boiling seeds end where those strokes meet; a pointer contact is a seed junction only when the stroke turns there
- ✅ A3 aqueous binaries: `make apd-extract` keeps curve pixels, stores critical anchors and lowest-degree spans (`curveFit`, average-line peaks filtered, degree 2 preferred within one printed-line thickness, degree 3 or 4 after several turns, split when the curve stays more than two line thicknesses outside the printed edge); a trace mark within 16 px of the stroke is snapped onto it; MgCl₂ boiling stays on the dashed stroke and continues to the drawn 4H₂O–2H₂O junction; mgcl2-6-4 sits on the drawn curve at 110 °C; the upper freezing anchors stay on the solid stroke; curve ends stay on the drawn stroke and a freezing start is the axis crossing; when that edge is 100% H2O the freezing start is 0 °C on the axis and the boiling start is 100 °C on the axis, and a composition offset keeps the digitized end; temporary files stay in project `./tmp`, never `/tmp`; `make apd-se-review`; MgCl₂ candidate; SE Seed stores clicked anchors with quadratic/cubic spans; the review canvas fits the scan, a handle click selects that anchor, the side panel shows that id with temperature and composition, and the diagram pointer and the selected point show scale temperature and composition, and on a ternary the temperature is estimated from isotherms; Delete saves remaining anchors; moving an invariant or liquidus handle uses the binary axes and refits each changed span on the printed stroke; Analyze, Seed, move, add, and delete verify segments and save the new working version; open reads the active session or the last saved edit and draws those stored fits; Add point inserts between the two nearest anchors or continues the curve past the nearer end and refits each new span on the printed stroke; deleting a liquidus anchor refits the joined span on the printed stroke; a freezing-curve click selects the connected sections and near section ends share one point; a named junction and its invariant are one point, deleting a junction end refits that section, and a move onto another point merges them and a section left with one anchor is removed before Confirm; plot temperatures stay at 0.1 °C; Confirm writes the stable verified system and its liquidus anchors and fits to `systems/<system>.json`; the working session stays editable; calculations use only the confirmed file; View confirmed, Rollback to confirmed, and Clear history keep the primary config and confirmed version; Analyze starts a fresh interpreter, rebuilds config and seeds from the crop, streams each traced and fitted branch, and reloads the draft; the water–salt scale merges both side ticks, drops a short false tick, and keeps a signed −20 label; axis OCR strips a glued curly quote on a tick (e.g. ‘100) and drops a duplicate misread of a full-width isotherm (e.g. −20 → 0 on KBr) so the temperature labels still form a scale; when the bottom x-edge has no tick ink, composition uses bottom labels or the top edge; off-grid OCR (e.g. 65 on a 20-step scale) is dropped so Ca(NO₂)₂ still builds a linear x-scale, a mass-% reading outside 0–100 is dropped, a clipped digit keeps the longer value, and a point past that axis is stored on 0% or 100% at the same temperature; figure-index `boilingMentioned`/`kind` gate boiling seeds (no false boiling on solubility-only plates such as (NH4)2CO3); `apd-crop` also writes closed-volume siblings as `Salt-H2O-fN` and drops a sibling whose crop is the same raster as the atmospheric plate (KNO₃ Fig. 391); SE lists one salt with plate switch buttons; review draws a ruler on the printed temperature interval inside the plot frame and Correct tick shifts both scales so the click is the typed °C and axis wt% (0% salt is 100% H2O; another wt% for a partial plot) along the frame lean; 0 °C also moves L0.0 there and 100 °C pins the boiling end on that axis
### Ops / Nginx SSL (November 2026)
- [x] SSL + nginx HTTPS; Docker-first ops; frontend/SE host wiring — [`nginx-ssl-workflow-and-ops.md`](../nginx-ssl-workflow-and-ops.md); agent rule: backend build/`tsc` only via Docker — [`AGENTS.md`](../../AGENTS.md) §7; SSL install/renew + cron; `SSR_ASSET_MODE=static`; scanner blocks + `make nginx-access-report`
---
*Update this file as progress is made.*
