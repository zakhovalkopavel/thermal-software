# Solution-data dataset

**Status:** Derived catalog.  
**Make:** `make solution-data-build` · `make solution-data-test`  
**Output:** `shared/processed/solution-data/`  
**Inputs (unchanged):** `shared/processed/solution/`, aqueous A2/A3 under
`shared/processed/heat-treatment/` (`water-salt-solutions/`,
`solution-phase-equilibrium/`).

Rebuilds a compound-centric view of aqueous solution measurements and model
coefficients. Runtime loaders (`SolutionDataStore`) resolve **all** solution
coefficients through **compound-data** (`solutionData` →
`solution-data/compounds/…` → `models/…`), including Conde, Zemaitis,
Laliberté–Cooper 2004, and Aseyev Methods. They do **not** read
`shared/processed/solution/<source>/` trees.

## Layout

```text
shared/processed/solution-data/
  index.json
  compounds/<formula>.json
  models/<property>/<model-name>.json
```

Laliberté pure-water ρ/η/\(c_p\) is merged onto the water entry in
`compound-data/inorganic/O/H2O-water.json` as `laliberte2009` (not under
`models/_aux`). The workbook bibliography stays in
`shared/processed/solution/laliberte2009/references.json`.

Property folders use kebab-case (`thermal-conductivity`, `heat-capacity`,
`surface-tension`, …). Model files are named by model
(`laliberte-cooper-2004`, `aseyev-methods`, `wang-anderko-2012`, …) and hold
**all** solutes (or ions) for that model.

### Compound file

`format.id` = `solution-data-compound`.

`experimental` is an **object keyed by property**. Under each property, source
blocks hold **`groups` by concentration** (mass %, molality, mixture components).
Multi-property measurement tables are split so each property keeps only its own
points.

**Model coefficients are not stored in compound files.** They live only under
`models/<property>/<model>.json` (all solutes for that model). A compound file
is written only when there are measurements; `approximations` then holds
discovery links `{ model, path }` into those model files. Model-only solutes
(e.g. Zemaitis `(HOC2H4)4NBr`, Aseyev `AgClO4` with no measured series) appear
in `models/` only — no empty compound stub.

| Field | Content |
|---|---|
| `experimental.<property>[]` | Measured series (Aseyev, Matubayasi, Laliberté rows, Magomedov mixtures, A2, A3), groups by concentration; citation is `basis.ref` (RefKey) only — workbook-internal `ref` numbers are dropped |
| `approximations.<property>[]` | `{ model, path }` links into `models/…` when this solute also has coefficients there |

Ion-pair-only models (e.g. Wang–Anderko) stay under `models/` with no salt
compound files. OCR captions such as `(Continued)` are dropped and never
become a compound or model solute.

### Model file

`format.id` = `solution-data-model`. Source payload is preserved where practical
(tables/groups, salts, ions, equations, `basis`). Per-compound sources (Conde,
Zemaitis, Laliberté) are merged into one file per property with a `solutes`
map.

## Compound-data link

After writing `solution-data/`, the build walks
`shared/processed/compound-data/{inorganic,organic}/**/*.json`. For each entry,
the match key is `entry.formula`, or the file `displayFormula` when the entry
has no formula (e.g. CaCl₂):

- if `solutionData` already points at an existing
  `solution-data/compounds/<id>.json` → **leave it unchanged**
- otherwise set `solutionData` to that formula id when a compound file exists

`SolutionDataStore` prefers `solutionData` and falls back to the request
formula when `compounds/<formula>.json` exists. Reports:
`tmp/reports/python/solution-data/build-summary.json` and
`compound-data-link.json`.

## Scripts

| Piece | Path |
|---|---|
| Package | `python/src/solution_data/` |
| CLI | `python/src/scripts/build_solution_data.py` |
| Tests | `python/tests/solution_data/` |

```bash
make solution-data-build
make solution-data-test
# skip compound-data patches:
docker compose run --rm --no-deps -v "$PWD/shared:/app/shared" python \
  python src/scripts/build_solution_data.py --no-link-compound-data
```
