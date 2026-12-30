# Scripts Documentation

This directory contains documentation for Python processing scripts.

Literature working copies, OCR dumps, and filename rules:
[`SOURCE_POOL_ORGANIZATION.md`](../SOURCE_POOL_ORGANIZATION.md).

---

## 🔬 NASA Thermodynamic Parser

### [NASA_THERMO_PARSER_SPEC.md](NASA_THERMO_PARSER_SPEC.md)
**Specification for the NASA thermodynamic database parser**
- Converts NASA-7 (SP-273/1971) and NASA-9 (RP-1311/1996, Burcat ANL-05/20) to JSON
- Each species carries its element counts (`elements`) from the formula slots; NASA-9 `Hf298` from line 2
- Package: `python/src/nasa_thermo/` — parsers, models, writers
- CLI: `python/src/scripts/parse_nasa_thermo.py`
- Make commands: `make nasa-parse`, `make nasa-test`
- Source files: `tmp/sources/physical-properties/NASA/`
- Output: `shared/processed/nasa7.json`, `shared/processed/nasa9.json`

---

## 🔬 JANAF Parser

### [JANAF_PARSER_SPEC.md](JANAF_PARSER_SPEC.md)
**Specification for the NIST-JANAF table parser**
- Converts the NIST-JANAF tables (py-janaf copy) to JSON, one file per compound, in the compound-data layout (class and organic family from the compound-data record, inorganic by main element)
- Package: `python/src/janaf/` — parsers, models, file layout, writers (shares `dataset_layout/` with compound data)
- CLI: `python/src/scripts/parse_janaf.py`
- Make commands: `make janaf-parse` (after `make compound-data-build`; clears the output folder first), `make janaf-test`
- Source files: `shared/sources/compound-data/nist-janaf/`
- Output: `shared/processed/JANAF/inorganic/<Element>/<IUPAC formula>-<name>.json`, `organic/<family>/<Hill>-<name>.json` + `index.json` + `units.json` + `sources.json` (refs `[RefKey, line, tableId]` resolve through `sources.json`)

---

## 🔬 Compound Data (CalebBell/chemicals)

### [COMPOUND_DATA_SPEC.md](COMPOUND_DATA_SPEC.md)
**Specification for the merged compound dataset**
- Merges the CRC, Perry, Poling, Yaws, TRC, Zabransky, WebBook Shomate and VDI PPDS tables from CalebBell/chemicals by CAS
- Coefficients are stored as ready-to-use backend `EquationValue` entries (all types are implemented in `EquationTypeDto`)
- Inorganic compounds are grouped by main element (metal, else least electronegative; Al₂O₃ → Al, TiO₂ → Ti, NH₃ → N), one file per formula, named with the IUPAC formula (TiF4, ZnB4O9; `hill` stays the lookup key); organic compounds by RDKit family, one file per compound
- A carbon compound is organic when it has a C–H or C–halogen bond (RDKit; without a metal also C–C, C–NH or a carbon ring), with a few CAS overrides (HCN inorganic) and a formula fallback; organic compounds without a SMILES get the family their formula fixes (halocarbons, alkanes)
- Values cite their source row as `ref: [RefKey, line, fileKey]`; units are in `units.json`, the JSON format in the backend interfaces (`backend/src/common/thermal/utils/compound-data/`)
- NIST-JANAF table ids are attached per record (by CAS from the chemicals JANAF index, else by Hill formula)
- NASA-7 / NASA-9 species keys are attached per record (Hill formula, name suffix, ΔfH°(298.15) check); Lennard-Jones σ and ε/k from the Poling and Magalhães tables
- Packages: `python/src/chemical_formula/`, `chemicals_tables/` (table parsers), `pubchem/` (PubChem client and per-class files), `dataset_layout/` (file names, output clearing), `compound_data/` (merge and output)
- CLI: `python/src/scripts/build_compound_data.py`, `python/src/scripts/fetch_pubchem_identifiers.py`
- Make commands: `make compound-data-build` (step 1, offline, also writes `missing-cas.txt`), `make compound-data-pubchem` (step 2: PubChem identifiers of the missing CAS numbers and CAS of the records without one, slow and resumable), `make compound-data-test`
- Source files: `shared/sources/compound-data/chemicals/` (https://github.com/CalebBell/chemicals, pinned commit), `shared/sources/compound-data/nist-janaf/`, `tmp/sources/physical-properties/NASA/` (NASA-7 / NASA-9 keys, checked by ΔfH°), the PubChem files `tmp/sources/physical-properties/pubchem/pubchem-{inorganic,organic,unclassified}.jsonl` and `shared/sources/transport-parameters.json` (White, NASA TN D-481, Mamedov 2014, Svehla 1995)
- Output: `shared/processed/compound-data/inorganic/<Element>/<IUPAC formula>-<name>.json`, `organic/<family>/<Hill>-<name>.json`, `unresolved.json`, `index.json`, `units.json`, `sources.json` + `interactions.json` (cleared before writing)
- Report: `tmp/reports/python/compound-data/report.json`

### [PUBCHEM_SPEC.md](PUBCHEM_SPEC.md)
**Specification for the PubChem fetch (compound data step 2) and on-demand PubChem searches**
- Looks up in PubChem the CAS numbers the chemicals identifier files miss and searches the compound-data records without a CAS by formula: the PUG REST `PUBCHEM_PROPERTIES` fields, the PUG View "Experimental Properties" of every CID (melting / boiling point, density, solubility …) and, for a formula search, the CAS of the found compound
- On demand: `make pubchem-search Q="CaAl2O4"` (formula, name or CAS; `PubchemSearcher` from Python), `make pd-new … PUBCHEM=1` for the components of a new phase diagram, `make pubchem-search QUERY_FILE=shared/sources/pubchem-queries.txt` for the 551 formulas without a compound-data record
- Polite and resumable: spacing by the `X-Throttling-Control` status, pauses when PubChem is busy or overloaded, stops when it blocks the client; every query is appended as soon as it is done
- Package: `python/src/pubchem/`; CLI: `python/src/scripts/fetch_pubchem_identifiers.py` (`--class`, `--all-cas`, `--no-formulas`, `--retry`, `--no-experimental`, pacing options), `python/src/scripts/pubchem_search.py`
- Make commands: `make compound-data-pubchem PUBCHEM_ARGS="…"`, `make pubchem-search Q="…"`, `make pubchem-decomposition-check PUBCHEM_ARGS="--limit 20"` / `--retry-failed`
- Output: `tmp/sources/physical-properties/pubchem/pubchem-{inorganic,organic,unclassified}.jsonl`, one JSON line per query (CAS, `formula:<Hill>`, `name:<name>`) with the full answers
- Decomposition scan outputs (same folder as class files): `tmp/sources/physical-properties/pubchem/processed-compounds.json`, `decomposition-temperatures.json` / `.csv`, `failed.log`

---

## 📈 Phase-Diagram Extraction

### [phase-diagrams/](phase-diagrams/README.md)
**Specification for extracting phase-diagram data from the Slag Atlas and NSRDS-NBS 61**
- Split by topic: [overview](phase-diagrams/README.md), [layout](phase-diagrams/LAYOUT.md), [workflow](phase-diagrams/WORKFLOW.md), [config](phase-diagrams/CONFIG.md), [algorithms](phase-diagrams/ALGORITHMS.md), [fully automatic extraction](phase-diagrams/AUTOMATIC.md), [NSRDS-NBS 61](phase-diagrams/NBS.md), [output and validation](phase-diagrams/OUTPUT.md), [CLI, make and tests](phase-diagrams/CLI.md)
- Per-diagram config is the source of truth; binary system files regenerated, ternary curves filled in place
- Package: `python/src/phase_diagrams/` — calibration, tracing, NBS matching, validation
- CLI: `python/src/scripts/extract_phase_diagram.py`
- Make commands: `make pd-extract SYSTEM=...`, `make pd-validate`, `make pd-test`
- Source files: `shared/sources/` (atlas and NBS PDFs)
- Output: `shared/processed/phase-diagrams/`; working files in `tmp/reports/python/phase-diagrams/`

---

## 🖼️ Images of the processed datasets

### [PROCESSED_IMAGES.md](PROCESSED_IMAGES.md)
**Scans and overlays shown by the app; not in git**
- `make images-pack` writes one archive to `tmp/processed-images/`
- `make images-restore` puts the images back from the newest archive under `tmp/`

---

## 📈 HTC figure reads

### [HTC_FIGURE_READS.md](HTC_FIGURE_READS.md)
**HTC adapter for boiling marker plots; generic reading is in source-extractor**
- Reader: `source_extract.diagrams.markers` detects legend-shaped markers, scores isolation, and writes a review sheet
- Adapter: `python/src/htc_figure_reads/` checks `RefKey` and keeps working files under the HTC report folder
- Auto-keep is not overlay acceptance; a point is stored only after the mark sits on the drawn series
- CLI: `python -m htc_figure_reads`
- Output: working files in `tmp/reports/python/htc/figure-pipeline/`; never `shared/processed/heat-transfer/`

### [HTC_DATA.md](HTC_DATA.md)
**Measured boiling data grouped by liquid**
- `make htc-data-build` / `make htc-data-check`; map in `shared/sources/htc-data-map.json`
- Output: `shared/processed/htc-data/`

---

## 🔬 Yaws 1999 Handbook

### [YAWS1999_PARSER_SPEC.md](YAWS1999_PARSER_SPEC.md)
**Parse Chemical Properties Handbook (Yaws 1999) DjVu → one JSON file per table**
- Full-page OCR via **page-ocr** (`PAGE_OCR_BACKEND=local|modal`, `PAGE_OCR_MODEL`, …)
- Modal: [PAGE_OCR_MODAL.md](PAGE_OCR_MODAL.md) (Surya / MinerU / Chandra); Yaws notes [YAWS1999_MODAL.md](YAWS1999_MODAL.md)
- Dataset JSON: slug name e.g. `Critical_…_(table_1-1).json`; debug under `…/debug/`
- Rebuild from dumps: `make yaws1999-rebuild` / `TABLE=1-1`
- Package: `python/src/yaws1999/` (thin adapter; no engine choice in Yaws)
- Make: `yaws1999-parse`, `yaws1999-rebuild`, `yaws1999-ocr-smoke`, `yaws1999-test` (Modal deploy: `page-ocr-deploy-*` in `scripts/make.d/21-page-ocr.mk`)
- Source: `tmp/sources/physical-properties/yaws/Chemical properties handbook (Yaws 1999).djvu`

---

## 🔬 NSRDS-NBS 21 (Benson & O’Neal)

### [NSRDS21_SPEC.md](NSRDS21_SPEC.md)
**Full-monograph Surya OCR → complete kinetic dataset (not Arrhenius-only)**
- OCR every PDF page via **page-ocr** (default `BACKEND=local`)
- Dataset: Contents `chapters/` + `reactions/` sheets (species thermo, experimental rows, citations, preferred A/E, notes, raw text); no `dataset/pages/`
- Arrhenius subset for Td: `shared/processed/nsrds21/nsrds21-arrhenius.json`
- Make: `nsrds21-ocr-smoke`, `nsrds21-ocr`, `nsrds21-ocr-missing`, `nsrds21-build`, `nsrds21-test`
- Source: `tmp/sources/chemical-kinetics/gas-phase-reactions/Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf`

---

## 🔬 Stern NSRDS-NBS 7 / 30 (inorganic salts)

### [STERN_NSRDS_SPEC.md](STERN_NSRDS_SPEC.md)
**Surya OCR → full salt sections + equilibrium Td subset (Algorithm 3)**
- Sources: `tmp/sources/chemical-kinetics/salt-decomposition/High temperature properties of inorganic salts sulfates (Stern, Weise 1966).pdf`, `tmp/sources/chemical-kinetics/salt-decomposition/High temperature properties of inorganic salts carbonates (Stern, Weise 1969).pdf`
- Equilibrium subset at \(P^*=10^{-3}\) atm: `shared/processed/stern-nsrds{7,30}/stern-equilibrium.json`
- Make: `stern-nsrds-ocr-smoke`, `stern-nsrds-ocr`, `stern-nsrds-build`, `stern-nsrds-test` (`SOURCE=7|30|all`)

---

## Quench / salt-solution sources

### [SOLUTION_DATA.md](SOLUTION_DATA.md)
**Compound-centric solution-data catalog**
- Inputs: `shared/processed/solution/` + heat-treatment A2/A3
- Output: `shared/processed/solution-data/{compounds,models}/`
- Make: `solution-data-build`, `solution-data-test`; links `solutionData` on compound-data

### [heat-treatment/ZEMAITIS_PAGE_MAP.md](heat-treatment/ZEMAITIS_PAGE_MAP.md)
**Zemaitis 1986: which pages hold formulas, which hold the tables**
- parameter tables are stored; the single-salt steps are `docs/algorithms/zemaitis/`
- `make heat-treatment-zemaitis-pages` → `tmp/reports/python/heat-treatment/zemaitis-1986/page-map.md`
- `make heat-treatment-zemaitis-ocr` runs Surya on `ocrPages` (`PAGE=204` for one page) → `tmp/sources/solutions/electrolyte-thermodynamics/OCR/zemaitis-1986/page-NNNN.txt`
- `make heat-treatment-zemaitis-datasets` → `formulas.md` and `shared/processed/solution/zemaitis1986/<compound>.json`
- runtime: `make solution-data-build` → compound-data `solutionData` → `solution-data/models/…` (not the source tree)
- Aqueous phase diagrams: [heat-treatment/AQUEOUS_PHASE_DIAGRAMS.md](heat-treatment/AQUEOUS_PHASE_DIAGRAMS.md)

---

## 📚 OCR Extraction

### [OCR_SCRIPTS_GUIDE.md](OCR_SCRIPTS_GUIDE.md)
**Complete guide to OCR extraction scripts**
- Interactive vs Auto modes
- Usage examples
- Output format
- Troubleshooting

**Start here for:** How to use the scripts

---

### [OCR_COMMANDS_CLEAN.md](OCR_COMMANDS_CLEAN.md)
**Clean command reference**
- Main commands (only 2!)
- Comparison table
- Quick start guide

**Start here for:** Quick command reference

---

### [OCR_QUICK_REFERENCE.md](OCR_QUICK_REFERENCE.md)
**Quick reference card**
- Keyboard shortcuts
- Mouse controls  
- Button functions
- Common workflows

**Start here for:** Interactive mode controls

---

## 🔬 Technical Documentation

### [OCR_SCIENTIFIC_NOTATION_SUPPORT.md](OCR_SCIENTIFIC_NOTATION_SUPPORT.md)
**Scientific notation processing**
- Chemical formulas (Na₂O, Al₂O₃)
- Greek letters (η, σ, Δ)
- Special characters (°C, ±)
- How it works

**Start here for:** Understanding scientific text processing

---

### [OCR_TEST_GUIDE.md](OCR_TEST_GUIDE.md)
**Testing and validation**
- Available tests
- How to run tests
- What to check
- Troubleshooting

**Start here for:** Running tests

---

### [OCR_AI_MODELS_FOR_LAYOUT.md](OCR_AI_MODELS_FOR_LAYOUT.md)
**Future: AI-based layout detection**
- Possible AI models
- Pros/cons
- Implementation ideas

**Start here for:** Future improvements

---

## 🗂️ File Organization

```
docs/scripts/
├── OCR_SCRIPTS_GUIDE.md              # Main guide (start here!)
├── OCR_COMMANDS_CLEAN.md             # Command reference
├── OCR_QUICK_REFERENCE.md            # Controls cheat sheet
├── OCR_SCIENTIFIC_NOTATION_SUPPORT.md # Technical: notation processing
├── OCR_TEST_GUIDE.md                 # Technical: testing
├── OCR_AI_MODELS_FOR_LAYOUT.md       # Future: AI models
└── README.md                         # This file
```

**Historical documentation:** `tmp/reports/python/historical_docs/`
- Implementation details
- Fix summaries
- Old specs

---

## 🚀 Quick Start

**1. Interactive extraction (recommended):**
```bash
make ocr-extract-interactive
```

**2. Automatic extraction:**
```bash
make ocr-extract-auto FILE="document.pdf"
```

**3. See guides for details:**
- [OCR_SCRIPTS_GUIDE.md](OCR_SCRIPTS_GUIDE.md) - Complete usage guide
- [OCR_QUICK_REFERENCE.md](OCR_QUICK_REFERENCE.md) - Controls reference

---

## 📊 Document Status

**Active (Keep Updated):**
- ✅ OCR_SCRIPTS_GUIDE.md
- ✅ OCR_COMMANDS_CLEAN.md
- ✅ OCR_QUICK_REFERENCE.md
- ✅ OCR_SCIENTIFIC_NOTATION_SUPPORT.md
- ✅ OCR_TEST_GUIDE.md
- ✅ OCR_AI_MODELS_FOR_LAYOUT.md

**Historical (Reference Only):**
- 📁 tmp/reports/python/historical_docs/
  - Implementation specs (now implemented)
  - Fix summaries (now complete)
  - Detailed change logs

---

## 🔗 Related Documentation

**Python OCR Modules:**
- `python/src/ocr/README.md` - Core module documentation

**Algorithm Details:**
- `docs/algorithms/` - Detailed algorithm specifications

**Project Documentation:**
- `README.md` - Main project README
- `QUICKSTART.md` - Quick start guide

