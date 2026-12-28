# Python Components

Python-based utilities for thermal engineering data processing, OCR table extraction, and analysis.

## Structure

```
python/
├── pyproject.toml        # Poetry dependencies and project config
├── poetry.lock           # Locked dependencies (copied from container)
├── README.md             # This file
├── src/                  # Source code
│   ├── ocr/              # OCR table extraction package
│   │   ├── config.py
│   │   ├── extractor.py
│   │   ├── ocr.py
│   │   ├── pdf.py
│   │   ├── file_manager.py
│   │   ├── image_processing.py
│   │   └── README.md     # Package documentation
│   ├── nasa_thermo/      # NASA thermodynamic database parser package
│   │   ├── __init__.py       # Public API re-exports
│   │   ├── nasa7_coeffs.py   # Nasa7Coeffs dataclass
│   │   ├── nasa7_equation.py # Nasa7Equation dataclass
│   │   ├── nasa7_species.py  # Nasa7Species dataclass
│   │   ├── nasa9_coeffs.py   # Nasa9Coeffs dataclass
│   │   ├── nasa9_range.py    # Nasa9Range dataclass
│   │   ├── nasa9_equation.py # Nasa9Equation dataclass
│   │   ├── nasa9_species.py  # Nasa9Species dataclass
│   │   ├── utils.py          # parse_e / parse_d / slice_e15
│   │   ├── writers.py        # write_nasa7_json / write_nasa9_json
│   │   └── parsers/
│   │       ├── nasa7.py      # NASA-7 (SP-273/1971) parser
│   │       └── nasa9.py      # NASA-9 (RP-1311/1996 + Burcat) parser
│   ├── janaf/            # NIST-JANAF table parser package (py-janaf copy)
│   │   ├── __init__.py          # Public API re-exports
│   │   ├── janaf_row.py         # JanafRow dataclass
│   │   ├── janaf_transition.py  # JanafTransition dataclass
│   │   ├── janaf_table.py       # JanafTable dataclass
│   │   ├── janaf_source.py      # JanafSource dataclass (py-janaf repo, commit, links)
│   │   ├── janaf_index.py       # load_janaf_index (janaf.json)
│   │   ├── janaf_formula.py     # janaf_counts / janaf_charge (JANAF formula → element counts, ion charge)
│   │   ├── janaf_classes.py     # JanafClasses (class and family of carbon compounds from the compound-data index)
│   │   ├── janaf_file.py        # JanafFile dataclass (one compound file)
│   │   ├── janaf_files.py       # janaf_files (tables → inorganic/<Element>/, organic/<family>/ files)
│   │   ├── writers.py           # compound files, index.json, units.json, sources.json
│   │   ├── constants/           # JANAF_UNITS
│   │   └── parsers/
│   │       ├── janaf_table.py   # table file parser
│   │       └── provenance.py    # PROVENANCE.txt reader
│   ├── chemical_formula/ # formula parsing, Hill and IUPAC formulas, main element, inorganic/organic class (formula and RDKit bond rules), RDKit families
│   ├── dataset_layout/   # compound file names, collision handling, output folder clearing (compound-data + JANAF)
│   ├── chemicals_tables/ # CalebBell/chemicals tables → source entries (one export per file)
│   │   ├── *.py                 # models (SourceLink, PropertyValue, EquationValue, TransportValue, SourceEntry, Identifier, ...)
│   │   ├── source_entries.py    # parse_source_entries (all parsers + identity overrides)
│   │   ├── equation_eval.py     # evaluate_equation (backend calculate, all equation types)
│   │   ├── constants/           # tables, coefficient layouts, equation types, identity overrides
│   │   └── parsers/             # one parser per table family + provenance, identifiers
│   ├── pubchem/          # polite PubChem lookups (CAS, formula, name searches) + resumable per-class files
│   ├── compound_data/    # source entries → compound JSON (one export per file)
│   │   ├── __init__.py          # Public API re-exports
│   │   ├── merger.py            # merge_compounds (by CAS, formula resolution, detach)
│   │   ├── builder.py           # build_compound_data (parsers → merge → checks → JANAF ids → interaction ids)
│   │   ├── pubchem_identifiers.py  # PubChem records → identifiers
│   │   ├── pubchem_formula_links.py  # PubChem formula searches → cas of records without CAS
│   │   ├── janaf_links.py       # attach_janaf (JANAF table ids by CAS, then Hill formula)
│   │   ├── compound_files.py    # compound_files (records → one file per inorganic formula / organic compound)
│   │   ├── compound_units.py    # compound_units (units.json content)
│   │   ├── writers.py           # compound files, unresolved.json, index.json, units.json, sources.json, interactions.json, missing-cas.txt
│   │   ├── constants/           # formula overrides, class overrides, source priority, PubChem table, transport tables, units
│   │   └── parsers/             # JANAF CAS index, transport-parameters.json
│   ├── yaws1999/         # Yaws Chemical Properties Handbook (1999) DjVu → one JSON per table
│   ├── htc_figure_reads/ # HTC adapter for marker-plot reading in source-extractor
│   ├── phase_diagrams/   # Slag Atlas / NSRDS-NBS 61 phase-diagram extraction (one export per file)
│   │   ├── __init__.py       # Public API re-exports
│   │   ├── constants/  models/  config/      # constants, dataclasses, configs + source registry
│   │   ├── rendering/  detection/  tracing/  # page images, frame/ticks/lines/junctions, curves
│   │   ├── figures/  nbs/                    # caption + label OCR, NSRDS-NBS 61 matching
│   │   └── builders/  output/  validation/   # system build, JSON + review writers, dataset rules
│   └── scripts/          # Production scripts
│       ├── parse_nasa_thermo.py  # NASA thermo CLI (thin wrapper)
│       ├── parse_janaf.py        # NIST-JANAF CLI (thin wrapper)
│       ├── build_compound_data.py  # Compound data CLI (thin wrapper)
│       ├── fetch_pubchem_identifiers.py  # Compound data step 2: missing CAS + records without CAS → PubChem files (network)
│       ├── pubchem_search.py     # On-demand PubChem search by formula, name or CAS (network)
│       ├── extract_phase_diagram.py  # Phase-diagram CLI (thin wrapper)
│       ├── extract_tables.py
│       └── README.md     # Scripts documentation
└── tests/                # Test files
    ├── nasa_thermo/      # NASA parser unit tests
    │   ├── test_utils.py
    │   ├── test_models.py
    │   ├── test_nasa7_parser.py
    │   ├── test_nasa9_parser.py
    │   └── test_writers.py
    ├── janaf/            # JANAF parser, placement and writer tests
    ├── chemical_formula/ # Formula, main element, class and family tests
    ├── dataset_layout/   # File name, collision and clearing tests
    ├── chemicals_tables/ # Chemicals table parser tests (fixtures from real chemicals rows, shared)
    ├── pubchem/          # PubChem client (throttling, pauses), results, searches, class file tests
    ├── compound_data/    # Merge, writers, JANAF links, PubChem identifiers and formula links, transport parameters tests
    ├── htc_figure_reads/ # HTC figure-read adapter tests
    ├── phase_diagrams/   # Phase-diagram extraction tests (synthetic images, golden files)
    └── ocr/              # OCR module tests
        ├── test_coordinate_parsing.py
        ├── test_document_extraction.py
        ├── test_scientific_comprehensive.py
        ├── test_opencv.py
        └── ...
```

## Quick Start

### From Host

```bash
# Start Python container
docker-compose up -d python

# Generate test data
make ocr-test

# Run extraction
make ocr-extract

# Enter container
make python-bash
```

### Inside Container

```bash
# Run extraction script
python /app/src/scripts/extract_tables.py --file test_sample_table.png

# Run tests
python /app/tests/test_coordinate_parsing.py

# View outputs
ls -la /app/shared/processed/
```

## Components

### NASA Thermodynamic Parser (`src/nasa_thermo/`)

Modular parser for NASA-7 (SP-273/1971) and NASA-9 (RP-1311/1996 + Burcat ANL-05/20) thermodynamic databases.

**Spec**: [docs/scripts/NASA_THERMO_PARSER_SPEC.md](../docs/scripts/NASA_THERMO_PARSER_SPEC.md)

**Source files**: `tmp/sources/physical-properties/NASA/`

**Output**: `shared/processed/nasa7.json`, `shared/processed/nasa9.json`

**Make commands**:
```bash
make nasa-parse          # parse both databases
make nasa-parse-nasa7    # NASA-7 only
make nasa-parse-nasa9    # NASA-9 only
make nasa-test           # run unit tests
```

### JANAF Parser (`src/janaf/`)

Converts the NIST-JANAF thermochemical tables (4th ed., py-janaf copy) into JSON, one file per compound (all phases of one Hill formula), in the compound-data layout: inorganic compounds under their main element and named with the IUPAC formula (TiO₂ → `inorganic/Ti/TiO2-titanium-oxide.json`, NH₃ → `inorganic/N/NH3-ammonia.json`), organic ones under the RDKit family of their compound-data record (`organic/aldehydes/CH2O-formaldehyde.json`). Carbon compounds take their class from the compound-data record, so HCN and CO₂ are inorganic and CCl₄ organic in both datasets. Each table carries its rows, phase transitions and `ref: [RefKey, line, tableId]`; `sources.json` holds the py-janaf repository, commit and license and the URL templates that turn a ref into a link to the py-janaf file at the downloaded commit (or the NIST page). Units are in `units.json`; the JSON format is described by the backend interfaces in `backend/src/common/thermal/utils/janaf/`.

**Spec**: [docs/scripts/JANAF_PARSER_SPEC.md](../docs/scripts/JANAF_PARSER_SPEC.md)

**Source files**: `shared/sources/compound-data/nist-janaf/` (`py-janaf/data/`, `py-janaf/janaf.json`, `PROVENANCE.txt`)

**Output**: `shared/processed/JANAF/` (`inorganic/<Element>/`, `organic/<family>/`, `index.json` with every table, its file and lookups by formula, element and family, `units.json`, `sources.json`); the folder is cleared before writing

**Make commands**:
```bash
make compound-data-build          # first: carbon compound classes and organic families come from its index.json
make janaf-parse                  # all tables (clears shared/processed/JANAF first)
make janaf-test                   # run unit tests (janaf + dataset_layout)
```

### Compound Data (`src/chemical_formula/`, `src/chemicals_tables/`, `src/pubchem/`, `src/dataset_layout/`, `src/compound_data/`)

Merges the CRC, Perry, Poling, Yaws, TRC, Zabransky, NIST WebBook Shomate and VDI PPDS tables from CalebBell/chemicals into one record per CAS. Inorganic compounds go to `inorganic/<main element>/`, one file per formula holding all its CAS entries (Al₂O₃ → `inorganic/Al/Al2O3-electrocorundum.json`, TiO₂ → `inorganic/Ti/TiO2-titanium-dioxide.json`, NH₃ → `inorganic/N/NH3-ammonia.json`); the main element is the metal, else the least electronegative element, ignoring O and H. Inorganic files are named with the IUPAC formula (`displayFormula`: TiF4, ZnB4O9, HNO3); `hill` stays the lookup key. Organic compounds go to `organic/<family>/`, one file per compound (`organic/alcohols/C2H6O-ethanol.json`), by RDKit SMARTS family. A carbon compound is organic when its structure has a C–H or C–halogen bond (or, without a metal, a C–C bond, a C–NH bond or a carbon ring), with a few CAS overrides (HCN inorganic) and a formula fallback for compounds without SMILES; those also get the family their formula alone fixes (halocarbons → `halogenated`, CnH2n+2 → `alkanes`). Every coefficient row is a backend `EquationValue` (`{type, ref, vars, min, max, k}`); types the backend does not implement yet are marked `planned` in `index.json` and never become `def`. Every value cites its source row as `ref: [RefKey, line, fileKey]`; `sources.json` maps the file keys to the files at the pinned chemicals commit. The build also parses the NIST-JANAF copy (`janaf` package) and lists the matching JANAF table ids in each record (`janaf`). It also parses the NASA-7 / NASA-9 sources (`nasa_thermo` package) and lists the matching species keys (`nasa7`, `nasa9`, all phases), matched by Hill formula and name suffix and checked by ΔfH°(298.15) against the record, so a key that names another species (NASA-9 `CO2`, `O2`, `C6H6`) stays off. Lennard-Jones σ and ε/k come from the Poling and Magalhães tables (`collisionDiameter` in m, `epsilonToKb` in K, tagged `potential`). The hand-transcribed `shared/sources/transport-parameters.json` adds White's power-law and Sutherland fits of gas viscosity and conductivity (planned types `powerLaw`, `sutherland`), Lennard-Jones and Stockmayer parameters (White A-7, NASA TN D-481, Mamedov 2014), and Svehla 1995's transport methods: pure species as a `transport` block on the record, species pairs in `interactions.json`. The build is offline and writes the CAS numbers that the chemicals identifier files miss (`missing-cas.txt`); a separate, slow second step (`make compound-data-pubchem`, `pubchem` package) looks them up in PubChem into a local cache, pacing itself by PubChem's throttling header and stopping when PubChem refuses, then rebuilds. Units are in `units.json`; the JSON format is described by the backend interfaces in `backend/src/common/thermal/utils/compound-data/`.

**Spec**: [docs/scripts/COMPOUND_DATA_SPEC.md](../docs/scripts/COMPOUND_DATA_SPEC.md)

**Source files**: `shared/sources/compound-data/chemicals/` (`chemicals/<repo path>`, `dev/data/janaf/janaf_tables_index.csv`, `PROVENANCE.txt`), `shared/sources/compound-data/nist-janaf/` (optional; `--no-janaf` skips it), `tmp/sources/physical-properties/pubchem/pubchem-{inorganic,organic,unclassified}.jsonl` (optional; `--no-pubchem` skips them) and `shared/sources/transport-parameters.json` (optional; `--no-transport` skips it)

**Output**: `shared/processed/compound-data/` (`inorganic/`, `organic/`, `unresolved.json`, `index.json`, `units.json`, `sources.json`, `interactions.json`; cleared before writing); report `tmp/reports/python/compound-data/report.json`

**Make commands**:
```bash
make compound-data-build   # step 1: build all files + report + missing-cas.txt (offline)
make compound-data-pubchem # step 2: missing CAS + records without CAS → PubChem → one file per class (slow, resumable)
make pubchem-search Q="CaAl2O4"  # on demand: formula, name or CAS → PubChem (printed, kept in the class files)
make pubchem-search QUERY_FILE=shared/sources/pubchem-queries.txt  # the 551 formulas without a compound-data record
make compound-data-test    # run unit tests of the five packages (needs rdkit in the python_packages volume)
```

### HTC figure reads (`src/htc_figure_reads/`)

HTC adapter for boiling marker plots. Generic marker-plot reading lives in
`source_extract.diagrams.markers`. The adapter checks `RefKey`, writes
candidates, an overlay, and a review sheet under
`tmp/reports/python/htc/figure-pipeline/`, and never writes
`shared/processed/heat-transfer/`. Auto-keep is not overlay acceptance.

**Spec**: [docs/scripts/HTC_FIGURE_READS.md](../docs/scripts/HTC_FIGURE_READS.md)

```bash
docker compose exec -T python python -m htc_figure_reads --config <figure.config.json> --out <working-dir>
docker compose exec -T python pytest /app/tests/htc_figure_reads -q
```

### Phase-Diagram Extraction (`src/phase_diagrams/`)

Turns Slag Atlas figures into the phase-diagram dataset: calibrates the axes, traces the
liquidus curves, checks invariants against NSRDS-NBS 61 and validates the dataset. Printed
labels stay authoritative; digitized values are only checks.

**Spec**: [docs/scripts/phase-diagrams/](../docs/scripts/phase-diagrams/README.md)

**Source files**: `shared/sources/compound-data/` (atlas, NSRDS-NBS 61 and JANAF PDFs, listed in `sources.json`)

**Input / output**: `shared/processed/phase-diagrams/configs/*.config.json` → candidates,
renders, tiles, overlays and review lists in `tmp/reports/python/phase-diagrams/`; a
candidate reaches `shared/processed/phase-diagrams/systems/` only through `pd-promote`
after user validation. All commands run in the `python` container.

**Make commands**:
```bash
make pd-calibrate SYSTEM=mgo-sio2         # frame, ticks, residuals, calibration overlay
make pd-extract SYSTEM=mgo-sio2           # binary config → candidate + comparison with the dataset file
make pd-new SYSTEM=cao-feox-sio2          # new ternary: figure (FIGURE= if several), triangle, corners → starting file + curves config
make pd-nodes SYSTEM=cao-mgo-sio2         # node map + topology report of a ternary
make pd-curves SYSTEM=cao-mgo-sio2        # ternary boundary curves → candidate with polyline_wt
make pd-compare SYSTEM=mgo-sio2           # candidate vs dataset file (exit 1 on differences)
make pd-promote SYSTEM=mgo-sio2           # candidate → dataset (after validation; refused on errors)
make pd-tile PAGE=108 BOX="x0 y0 x1 y1"   # zoom tile with pixel rulers
make pd-nbs-index                         # dump and parse NSRDS-NBS 61 (once)
make pd-nbs-suggest COMPONENTS="MgO SiO2" # candidate NBS entries
make pd-validate                          # dataset rules PD001–PD018
make pd-test                              # unit + regression tests
```

### OCR Package (`src/ocr/`)

Modular OCR table extraction library with support for:
- PDF direct extraction (Tabula)
- OCR-based extraction (Tesseract with coordinate-based column detection)
- Image preprocessing and table detection
- Multiple output formats (CSV with metadata)

**Documentation**: [src/ocr/README.md](src/ocr/README.md)

**Key Features**:
- Coordinate-based column detection (clusters words by x-position)
- Multiple PSM modes for different document types
- Automatic fallback between extraction methods
- Table validation and auto-repair

### Scripts (`src/scripts/`)

Production scripts for running extraction tasks.

**Main Script**: `extract_tables.py`
- Interactive file selection
- Batch processing support
- Configurable extraction methods

**Documentation**: [src/scripts/README.md](src/scripts/README.md)

### Tests (`tests/`)

Test scripts and utilities:
- **Test Data Generators**: Create sample table images
- **Unit Tests**: Test individual components (coordinate parsing, OCR modes)
- **Integration Tests**: Test full extraction pipeline

**Documentation**: [tests/README.md](tests/README.md)

## Installation

Dependencies are managed with Poetry:

```bash
# Inside container (already installed)
poetry install --no-root

# Add new dependency
poetry add package-name

# Copy updated poetry.lock back to host
docker cp thermal-python:/app/poetry.lock ./python/poetry.lock
```

## Development

### Container Setup

The Python service mounts source code for live editing:

```yaml
volumes:
  - ./python/src:/app/src      # Source code (live reload)
  - ./python/tests:/app/tests  # Test files (live reload)
  - ./shared:/app/shared        # Shared data
```

Changes to Python files take effect immediately without rebuilding.

### Running Commands

```bash
# From host (via docker-compose)
docker-compose exec python python /app/src/scripts/extract_tables.py

# From inside container
docker-compose exec python bash
python /app/src/scripts/extract_tables.py
```

### Testing

```bash
# NASA thermo parser tests
make nasa-test
docker compose run --rm python python -m pytest /app/tests/nasa_thermo/ -v

# JANAF parser tests
make janaf-test

# Compound data tests
make compound-data-test

# Phase-diagram extraction tests
make pd-test
docker compose run --rm python python -m pytest /app/tests/phase_diagrams/ -v

# HTC figure-read adapter tests
docker compose exec -T python pytest /app/tests/htc_figure_reads -q

# OCR tests
docker-compose exec python python /app/tests/ocr/test_coordinate_parsing.py
docker-compose exec python python /app/tests/ocr/test_opencv.py

# Run all tests in a folder
docker-compose exec python bash -c 'cd /app/tests/ocr && for t in test_*.py; do python "$t"; done'
```

## Documentation

- **Package Documentation**: [src/ocr/README.md](src/ocr/README.md) - OCR package architecture and API
- **Scripts Documentation**: [src/scripts/README.md](src/scripts/README.md) - Production scripts usage
- **User Guide**: [../docs/scripts/OCR_TABLE_EXTRACTION.md](../docs/scripts/OCR_TABLE_EXTRACTION.md) - End-user documentation

## Common Tasks

### Extract Tables from PDF/Image

```bash
# Interactive mode
make ocr-extract

# Specific file
docker-compose exec python python /app/src/scripts/extract_tables.py --file document.pdf
```

### Add New Feature

1. Edit source in `python/src/ocr/`
2. Add tests in `python/tests/`
3. Update relevant README
4. Test changes (no rebuild needed, code is mounted)

### Update Dependencies

```bash
# Add dependency
docker-compose exec python poetry add numpy

# Copy updated lock file
docker cp thermal-python:/app/poetry.lock ./python/poetry.lock

# Commit poetry.lock to git
git add python/poetry.lock
git commit -m "Update Python dependencies"
```

## Troubleshooting

### Import Errors

Ensure PYTHONPATH includes `/app/src`:
```bash
export PYTHONPATH=/app/src:$PYTHONPATH
```

This is set automatically in the Dockerfile.

### OCR Not Working

Check Tesseract installation:
```bash
docker-compose exec python tesseract --version
docker-compose exec python python -c "import pytesseract; print('OK')"
```

### Missing Dependencies

Rebuild container:
```bash
docker-compose build --no-cache python
docker-compose up -d python
```

## Environment Variables

Set in `compose.yml` or `.env`:

- `PYTHONUNBUFFERED=1` - Immediate output (no buffering)
- `PYTHONPATH=/app/src` - Python import path
- `TESSDATA_PREFIX` - Tesseract data directory

## Related Documentation

- [Docker Python Container](../docker/python/Dockerfile)
- [Makefile Commands](../Makefile)
- [OCR Extraction Guide](../docs/scripts/OCR_TABLE_EXTRACTION.md)

