# htc-data: measured heat-transfer data by liquid

Every measured boiling point in `shared/processed/heat-transfer/`, grouped into one file per liquid.
The idea is the same as `compound-data`: one place to look, with the source of every value.

| Item | Path |
|---|---|
| Sources | `shared/processed/heat-transfer/<source>/{printed,figure-reads}.json` |
| Reviewed map | `shared/sources/htc-data-map.json` |
| Output | `shared/processed/htc-data/index.json`, `fluids/<liquid>.json`, `unresolved.json` |
| Code | `python/src/htc_data/` |
| Reader | `HtcDataService`, `GET /thermodynamics/htc-data` |

Never edit the output by hand.

## Commands

| Command | Action |
|---|---|
| `make htc-data-build` | Build the output |
| `make htc-data-check` | Fail when the output differs from its sources |
| `make htc-data-test` | Unit tests |

## Adding a source

1. Store the source table in `shared/processed/heat-transfer/`.
2. Add `<source>/<file>#<table>` to `tables` in the map, with the conditions the source prints.
3. Run `make htc-data-build`.

The build fails on a table that is not in the map, and on a map entry without a table. A stored point is
therefore either in a liquid file or in `unresolved.json` with a reason.

## Map entry

| Field | Meaning |
|---|---|
| `kind` | `boiling-curve`, `nucleate`, `minimum-film` or `critical-flux` |
| `fluid` | Liquid, when the table does not name it |
| `conditions` | Pressure, bath, wall, geometry. Values in the table replace them |
| `columns` | Source column names, when they differ from the standard ones |
| `groupBy` | Condition that splits one series into several sets |
| `keepWhere` | Rows to keep, for tables that mix measured and calculated rows |
| `finishFrom` | Column that holds the surface finish |
| `pending` | The figure is on the Figures screen but not confirmed yet; the build accepts the missing table |
| `excludeSeries`, `exclude` | Reason for leaving out a series or the whole table |

`compoundIds` and `wallCompoundIds` translate printed names to catalogue ids. Steel without a printed grade
uses SAE 1078; the HTC form shows that wall as High carbon steel. Brass maps to cartridge brass, bronze to commercial bronze, nichrome to nichrome,
and graphite to `Carbon_1`. The sources do not print the alloy grade; those three alloy ids are
the Incropera Table A.1 compositions.

## Values

| Field | Meaning |
|---|---|
| `wallSuperheatK` | \(T_{wall} - T_{sat}\) |
| `heatFlux_W_m2` | \(q\) |
| `alpha_W_m2K` | \(q/(T_{wall} - T_{bath})\) |
| `derived` | Fields calculated from the other two, not printed or read |
| `pressureAssumed`, `subcoolingAssumed` | The source does not state the value |

A `critical-flux` set holds the peak flux without a wall temperature. It is not drawn, and a liquid with
only such sets is not listed under "Measured data available". When a source gives flux and HTC, the superheat
is derived from them.

HTC printed per degree above boiling is converted to the definition above. Some film-minimum sources give
only the wall temperature; those points have no flux and are not drawn on the boiling curve.
