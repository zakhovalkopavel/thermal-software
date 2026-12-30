# Project Roadmap

> Human-oriented overview. Details live in the technical plans linked at the bottom.
> Legend: 🟢 done · 🟡 in progress · 🔵 planned · 🟣 research / data risk

## In one page

**Where we are.** The calculation core works: gases and thermodynamics, combustion, recuperator, thermal exchange, metals, heat conduction in simple shapes, and most refractory calculators. Data for them is prepared offline in Python and stored as processed datasets. Phase-diagram digitising works for binary and ternary systems, but it lives in a small side tool and the main project does not use a database yet.

**Where we go.** Heat treatment of metal parts: heating and cooling in the furnace, quenching in water-salt solutions, polymer solutions, oils and pressurised water, and prediction of the final structure and properties of the part. To do this honestly we need a **place to keep data with history**, enough **heat-treatment datasets and a working quench engine**, then a unified **source-extractor** so every later source (and backfill) goes through one door.

**Steps, in order.**

1. **Database with versioned datasets.** The newest dataset and images stay in one folder, older versions in another (removable once we are satisfied). The database keeps the history: versions, a flag for the latest one, prompts, models, parameters, and a log of what changed (corrected formulas, coefficients, new coefficients). Everything goes through migrations; history tables are only extended, never rewritten. Processed datasets stay in the repository as the current state and as seeds for a fresh install; the backend then reads the database only.
2. **Finish the slag viscosity model set + Slag Atlas melt examples (Glasses / refractory).** Iida and Nakamoto 2009 are live. Implement the rest already OCR’d from Kekkonen (classic Urbain, modified Urbain / Kondratiev Table 5, Riboud, NPL, Ray–Pal, KTH subset; optional Kalicka / Liu stainless packs), with docs → code → CMS. Add melt-viscosity composition examples from *Slag Atlas* (method pages, measured η tables, Riboud/Urbain performance). Can run beside phase 1. Plan: [`docs/plans/SLAG_VISCOSITY_MODELS.md`](plans/SLAG_VISCOSITY_MODELS.md). *(Former recuperator `λ(T)` / `ε(T)` legacy gap is done; see [`LEGACY_GAPS_CLOSURE.md`](plans/LEGACY_GAPS_CLOSURE.md).)*
3. **Collect heat-treatment data.** Digitised cooling curves of real quenchants (heat transfer coefficient versus medium temperature, surface temperature, agitation), CCT diagrams of steels and other alloys, boiling points and phase diagrams of water-salt solutions (NaCl, CaCl₂, MgCl₂, NaNO₃, Ca(NO₃)₂, Mg(NO₃)₂ first). Viscosity and conductivity of salt solutions are the open risk: we digitise where sources exist (current Python / OCR stack; later re-run through the source-extractor), infer where they do not, and always mark confidence. Theory is checked against experiment; for oils experiment is the main source.
4. **Quench and heat-treatment engine.** Boiling window of salt solutions, transition to convection, inverse problems (time and cooling rate), Kondratiev sizing, and process options such as austempering, martempering and interrupted intensive quenching in water-based media instead of toxic hot-salt baths.
5. **Source-extractor becomes the one door to every source.** Console, API (with Swagger) and a web GUI in the same stack as our frontend. It runs OCR and LLM models (Gemini first, later OpenAI, Anthropic, local ones), lets us query OCR for a zone with adjustable settings, and gives many parameters to tune how curves, nodes and zones are recognised. The Python folder of this repository turns into *adapters* for specific sources (Slag Atlas, NBS, Yaws and so on); general logic lives in the extractor. The main frontend gets a link to it. Consolidates and backfills the datasets gathered in steps 2–3.
6. **Complex parts and temperature fields.** A new *plan-to-3D* module builds a 3D model and a calculation mesh from a 2D part drawing (Blender driven by AI agents). On top of it: Kondratiev number for real shapes, finite-element solution, visualisation and animation of heating and cooling.
7. **From temperature field to part quality.** Phase composition from CCT data, then hardness, strength, distortion and crack risk; optimisation of medium, interruption moment and tempering.
8. **Furnaces and recuperators as a system.** Efficiency and coupled models.

## Phases

Eight phases, from versioned data and heat treatment to part quality, with the unified
source-extractor after the quench engine. Colours: 🟡 in progress, 🔵 planned, 🟣 new data
that is hard to source.

![Roadmap phases](images/roadmap-phases.png)

## Modules and connections

Datasets and the database feed the backend and frontend; after step 5 the source-extractor is
the one door for new and reprocessed sources. Blender with AI agents is an external module
driven by the backend for plan-to-3D.

![Modules and connections (UML-style)](images/modules-uml.png)

## Target result

The chain ends with a temperature field of the part and its final properties
(illustrative, simplified model, not calculated data):

![Thermal field during quenching and resulting properties](images/quench-fields-properties.png)

## Technical plans

Index: [`docs/plans/README.md`](plans/README.md)

- Database and dataset versioning — [`docs/plans/DATABASE_AND_VERSIONING.md`](plans/DATABASE_AND_VERSIONING.md)
- Slag viscosity models (remaining) — [`docs/plans/SLAG_VISCOSITY_MODELS.md`](plans/SLAG_VISCOSITY_MODELS.md)
- Legacy gaps — [`docs/plans/LEGACY_GAPS_CLOSURE.md`](plans/LEGACY_GAPS_CLOSURE.md) (analysis: `tmp/reports/migrations/legacy-gaps-20261124.md`)
- Heat-treatment data — [`docs/plans/HEAT_TREATMENT_DATA.md`](plans/HEAT_TREATMENT_DATA.md)
- Quench and heat-treatment engine — [`docs/plans/QUENCH_ENGINE.md`](plans/QUENCH_ENGINE.md)
- Body heating — [`docs/plans/BODY_HEATING.md`](plans/BODY_HEATING.md)
- Source-extractor migration — [`docs/plans/SOURCE_EXTRACTOR_MIGRATION.md`](plans/SOURCE_EXTRACTOR_MIGRATION.md)
- Page segmentation and graphic digitization — [`docs/plans/PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md`](plans/PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md)
- Heat-flux and HTC figure digitization — [`docs/plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md)
- HTC correlation verification and source inventory — [`docs/plans/HTC_CORRELATION_VERIFICATION_STATE.md`](plans/HTC_CORRELATION_VERIFICATION_STATE.md), [`docs/plans/HTC_SOURCE_AND_META_INVENTORY.md`](plans/HTC_SOURCE_AND_META_INVENTORY.md)
- Plan to 3D, geometry, fields, properties, furnaces — [`docs/plans/GEOMETRY_FIELDS_PROPERTIES.md`](plans/GEOMETRY_FIELDS_PROPERTIES.md)

Module-level migration status stays in [`docs/migration/ROADMAP.md`](migration/ROADMAP.md).
