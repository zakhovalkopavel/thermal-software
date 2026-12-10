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
| 3b | Algorithm for predicting salt-solution properties | [`SOLUTION_PROPERTY_ALGORITHM.md`](SOLUTION_PROPERTY_ALGORITHM.md) | 🟣 research |
| 3c | Verification examples taken from sources | [`SOLUTION_VERIFICATION_EXAMPLES.md`](SOLUTION_VERIFICATION_EXAMPLES.md) | 🟣 research |
| 4 | Quench and heat-treatment engine | [`QUENCH_ENGINE.md`](QUENCH_ENGINE.md) | 🔵 planned |
| 5 | Source-extractor as the one door to every source | [`SOURCE_EXTRACTOR_MIGRATION.md`](SOURCE_EXTRACTOR_MIGRATION.md) | 🟡 design accepted |
| 6–8 | Plan to 3D, geometry, fields, properties, furnaces | [`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md) | 🔵 planned |

Dependencies: 1 → 3 → 4 → 5 → 6 → 7 → 8; phase 2 (slag viscosity) can run beside 1;
phase 3 may start with the current OCR / Python stack and later re-ingest via phase 5;
dataset persistence needs phase 1 (database module).
