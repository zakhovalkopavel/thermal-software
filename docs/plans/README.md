# Technical plans

Technical plans behind [`../PROJECT_ROADMAP.md`](../PROJECT_ROADMAP.md). Each plan is self-contained
(goal, design, work breakdown with acceptance, docs/tests obligations, risks).

| # | Roadmap phase | Plan | Status |
|---|---|---|---|
| 1 | Database with versioned datasets | [`DATABASE_AND_VERSIONING.md`](DATABASE_AND_VERSIONING.md) | 🔵 planned |
| 2 | Slag viscosity models + Slag Atlas melt examples | [`SLAG_VISCOSITY_MODELS.md`](SLAG_VISCOSITY_MODELS.md) | 🔵 planned |
| — | ~~Remaining legacy gap (recuperator `λ(T)`)~~ | [`LEGACY_GAPS_CLOSURE.md`](LEGACY_GAPS_CLOSURE.md) | ✅ done |
| 3 | Heat-treatment data | [`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md) | 🟡 core scaffold · 🟣 data risk |
| 3a | Quench source analysis and pick list | [`QUENCH_SOURCE_PICKLIST.md`](QUENCH_SOURCE_PICKLIST.md) | 🟣 research |
| 3a.1 | Boiling, heat flux, cooling curves and temperature fields from the quenching handbooks | [`QUENCH_HANDBOOKS_EXTRACTION_PLAN.md`](QUENCH_HANDBOOKS_EXTRACTION_PLAN.md) | 🔵 planned · pages surveyed |
| 3b | Algorithm for predicting salt-solution properties | [`SOLUTION_PROPERTY_ALGORITHM.md`](SOLUTION_PROPERTY_ALGORITHM.md) | 🟣 research |
| 3c | Verification examples taken from sources | [`SOLUTION_VERIFICATION_EXAMPLES.md`](SOLUTION_VERIFICATION_EXAMPLES.md) | 🟣 research |
| 4 | Quench and heat-treatment engine | [`QUENCH_ENGINE.md`](QUENCH_ENGINE.md) | 🔵 planned · stitch, piecewise \(h\), BC I generalisation |
| 4a | Body heating | [`BODY_HEATING.md`](BODY_HEATING.md) | 🔵 planned · constant \(T\), constant flux, furnace, open space |
| 5 | Source-extractor as the one door to every source | [`SOURCE_EXTRACTOR_MIGRATION.md`](SOURCE_EXTRACTOR_MIGRATION.md) | 🟡 design accepted |
| 5a | Page segmentation and universal graphic digitization | [`PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md`](PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md) | 🔵 planned |
| 5b | Heat-flux and HTC figure digitization | [`HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md) | 🟡 in progress |
| 5c | HTC correlation verification state | [`HTC_CORRELATION_VERIFICATION_STATE.md`](HTC_CORRELATION_VERIFICATION_STATE.md) | 🟡 inventory |
| 5d | HTC sources and meta files | [`HTC_SOURCE_AND_META_INVENTORY.md`](HTC_SOURCE_AND_META_INVENTORY.md) | 🟡 inventory |
| 5e | HTC code-gap build | [`HTC_CODE_GAP_BUILD_PLAN.md`](HTC_CODE_GAP_BUILD_PLAN.md) | ✅ done |
| 5f | HTC methods from Rohsenow 1998 | [`HTC_ROHSENOW_METHODS_PLAN.md`](HTC_ROHSENOW_METHODS_PLAN.md) | ✅ done |
| 5g | HTC section contract (medium, geometry, regime hint, ranking, gas radiation) | [`HTC_SECTION.md`](HTC_SECTION.md) | 🔵 planned |
| 5h | HTC section improvements | [`HTC_IMPROVEMENTS.md`](HTC_IMPROVEMENTS.md) | ✅ implemented |
| 5i | Leidenfrost data and film-collapse gate | [`HTC_LEIDENFROST_DATA_PLAN.md`](HTC_LEIDENFROST_DATA_PLAN.md) | ✅ implemented |
| 5j | Fluidized-bed calculation | [`HTC_FLUIDIZED_BED_PLAN.md`](HTC_FLUIDIZED_BED_PLAN.md) | ✅ implemented |
| 5k | Transition-boiling HTC from the source recommendations | [`HTC_TRANSITION_BOILING_PLAN.md`](HTC_TRANSITION_BOILING_PLAN.md) | 🔵 planned |
| 5l | Boiling curve from two points: trial approach and comparison with data | [`HTC_TRANSITION_BOILING_APPROACH.md`](HTC_TRANSITION_BOILING_APPROACH.md) | 🟡 trial |
| 5m | Boiling curve in the calculator: gate, properties, curve, endpoint | [`HTC_BOILING_CURVE_BUILD_PLAN.md`](HTC_BOILING_CURVE_BUILD_PLAN.md) | 🟡 in progress |
| 5n | `htc-data`: measured HTC grouped by fluid | [`HTC_DATA_DATASET_PLAN.md`](HTC_DATA_DATASET_PLAN.md) | 🔵 planned |
| 5o | Full HTC and heat-flux chart, liquids with data | [`HTC_CURVE_CHART_PLAN.md`](HTC_CURVE_CHART_PLAN.md) | 🔵 planned |
| 5p | Audit of extracted data and figure pages | [`HTC_DATA_AUDIT_PLAN.md`](HTC_DATA_AUDIT_PLAN.md) | 🟡 in progress |
| 6–8 | Plan to 3D, geometry, fields, properties, furnaces | [`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md) | 🔵 planned |

Dependencies: 1 → 3 → 4 → 5 → 6 → 7 → 8; phase 2 (slag viscosity) can run beside 1;
phase 3 may start with the current OCR / Python stack and later re-ingest via phase 5;
dataset persistence needs phase 1 (database module).
