# Plan: `htc-data`, one measured-HTC file per fluid

Date: 30 December 2026 · Status: 🔵 planned

## 1. Goal

`shared/processed/heat-transfer/` is grouped by paper. The calculator needs the same data grouped
by fluid, as `compound-data` groups properties by compound. `htc-data` is that view.

The source files stay the only place where a value is edited. `htc-data` is generated and never
edited by hand, so a correction on the Figures screen reaches it with one build.

## 2. Layout

```text
shared/processed/htc-data/
  index.json                 fluids, compoundId, kinds of data, set and point counts
  fluids/<compoundId>.json   every measured set of one fluid
  unresolved.json            source tables left out, each with the reason
```

A fluid file follows [`DATASET_ORGANIZATION.md`](../DATASET_ORGANIZATION.md): file, set, point.

| Level | Fields |
|---|---|
| file | `format`, `compoundId`, `name`, `units` |
| set | `id`, `kind`, `ref`, `pages`, `figure`, `confidence`, `origin` (file, table, series), `conditions` |
| point | `wallSuperheatK`, `heatFlux_W_m2`, `alpha_W_m2K`; for limits only the measured quantity |

`conditions`: pressure, bath subcooling, wall material, finish, oxide, geometry, size, and steady,
heating or cooling. A condition the source does not print is left out, not guessed.

| `kind` | Content |
|---|---|
| `boiling-curve` | Flux or HTC against wall temperature |
| `nucleate` | HTC against flux |
| `critical-flux` | Peak flux |
| `minimum-film` | Leidenfrost temperature or minimum flux |
| `film` | Film boiling only |
| `convection` | Single-phase HTC |

Flux and HTC convert into each other through the wall-to-bath difference. A converted value is
marked `derived`. Tables in dimensionless groups cannot be plotted against wall temperature. They
go to `unresolved.json` until pressure and properties allow the conversion.

## 3. Steps

| Step | Content | Done when |
|---|---|---|
| D1 | `python/src/htc_data/`: one reader per source shape, one fluid-name map to `compoundId` | Unit tests cover each reader |
| D2 | `make htc-data-build` and `make htc-data-check` | Check fails when the output is older than its sources |
| D3 | Reconcile counts | Every point in `heat-transfer/` is in a fluid file or in `unresolved.json` |
| D4 | Backend loader and `GET /thermodynamics/htc-data`, `GET /thermodynamics/htc-data/:compoundId` | Used by the chart and the liquid list |
| D5 | Docs: `docs/scripts/HTC_DATA.md`, conventions index | — |

## 4. Fluids expected

Water, acetone, benzene, n-pentane, R11, R12, R22, R113, R114, nitrogen, helium, ethanol, methanol and
butanol. Those with only dimensionless data (for example R11, R22 and butanol) are listed but have
no curve. Oils stay in `heat-treatment/cooling-curves` and are linked, not copied.
