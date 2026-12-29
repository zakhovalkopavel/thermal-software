# Thermodynamics HTC calculator services

Split from [`THERMODYNAMICS_SERVICES.md`](THERMODYNAMICS_SERVICES.md) because that
file is near the 500-line docs limit. API fields:
[`THERMODYNAMICS_API_SPEC.md`](../api/THERMODYNAMICS_API_SPEC.md). Plan:
[`HTC_IMPROVEMENTS.md`](../plans/HTC_IMPROVEMENTS.md).

`POST /thermodynamics/dimensionless` is orchestrated by `HtcSectionService`.
Tiny `htc()` stays convection-only for process callers.

## HtcSectionService

**File:** `services/htc-section.service.ts`

1. Reject a `transferSide` that disagrees with the geometry (400). A liquid
   `(T_fluid_K, P_Pa)` outside the compound liquid window is also 400, except
   on condensation geometries.
2. Map an object form onto a convection key with `ObjectFormGeometry`: velocity
   \(0\) keeps the natural family; otherwise the mixed family when one exists,
   then \(\mathrm{Gr}/\mathrm{Re}^2\) selects natural (\(\ge 10\)), mixed, or
   forced (\(\le 0.1\)). Run `nusselt` or `nusseltCompare` (`compareAll` or a
   non-empty `compareKeys`).
3. Rank applicable keys: the form-selected key or range-valid Auto first, then
   in-range keys whose printed Pr window contains the fluid, then the remaining
   in-range keys, then out-of-range keys. Ties keep catalogue order. Auto
   remains `CorrelationAuto.best`.
4. Attach `regimeHint` from `HtcRegimeHintService`.
5. For a gas, add the radiation split from `HtcGasRadiationService`.

## HtcRegimeHintService

**File:** `services/htc-regime-hint.service.ts`

The calculator preselects the predicted regime and keeps the object geometry.
Nucleate calculation sends `pool_boiling`. The user can still change the
regime. The hint never invents a missing boiling point, CHF, or Leidenfrost
temperature.

- Condensation when the surface is colder than the vapour and colder than \(T_\mathrm{sat}\).
- Non-liquid media otherwise name convection.
- Leidenfrost comes from `LeidenfrostGateService`. Optional `surface` fields
  name the cooling curve, contact, liquid kind, wall class, wall compound,
  atomic weight, coating, Carbajo \(\gamma\), mass flux, quality, roughness,
  and an optional forced `leidenfrostMethod`. Wall \(k\), \(\rho\)
  and \(c_p\) may also come from `poolBoiling` or from a solid or metal catalogue
  id. The default `aisi_304` surface supplies poly \(\lambda\) and table \(\rho\),
  \(c_p\) from `aisi-304`. The calculator defaults Carbajo
  \(\gamma\) to 1 and, when mass flux is omitted, sets \(G = \rho_f w\).
- Water convection ends at Kobasko \(T_\mathrm{II}\), where nucleate flux
  equals convective flux. Between \(T_\mathrm{II}\) and Leidenfrost the hint
  names nucleate only while Auto Rohsenow flux stays at or below CHF and,
  when \(T_\mathrm{I}\) is known, while \(T_s \le T_\mathrm{I}\). Past that
  ceiling the regime stays unnamed.
- `nucleateMinimumTemperature_K` is \(T_\mathrm{II}\).
  `nucleateMaximumTemperature_K` is \(T_\mathrm{I}\) when \(T_\mathrm{o}\),
  part \(\lambda\) and \(R\) are present. `criticalTemperature_K` remains the
  Auto Rohsenow CHF wall. Nested `kobasko` carries \(T_\mathrm{o}\), \(R\),
  and the object geometry used for \(\alpha_\mathrm{conv}\) when the
  calculation geometry is `pool_boiling`.
- Other liquids with \(T_s > T_\mathrm{sat}\) leave the regime unnamed when Leidenfrost
  is unsourced.
- CHF uses `ChfService` (large plate, or the horizontal-cylinder path).
- `PoolBoilingRangeService` marks pool-boiling `rangeValid` false when
  \(q=\alpha\Delta T_\mathrm{sat}\) exceeds that CHF.
- Pool and film boiling take \(T_\mathrm{sat}\) from the override, else the
  boiling point at \(P\). The bath `T_fluid_K` may stay subcooled.
- The liquid-window refusal applies to the bath. A wall above boiling still
  returns the pack so the hint can name the boiling window.
- Solution `/htc` uses Kobasko \(T_\mathrm{II}\) when a printed Tolubinsky
  bubble row exists. Without that row the floor stays the solution boiling
  point. The ceiling is the Auto Rohsenow CHF wall from solution saturation
  properties. The salt film-suppression threshold is unknown.

## KobaskoNucleateWindowService

**File:** `services/kobasko-nucleate-window.service.ts`

`forFluid` returns water \(T_\mathrm{II}\) from convective HTC of the object
geometry and \(T_\mathrm{I}\) when \(T_\mathrm{o}\), part \(\lambda\) and \(R\)
are known. `fromPrefactor` is the same \(T_\mathrm{II}\) solve for a supplied
\(1/\beta\). Missing convective HTC leaves water \(T_\mathrm{II}\) unnamed.

## SolutionNucleateBoilingService

**File:** `solutions/services/solution-nucleate-boiling.service.ts`

Besides Tolubinsky \(\alpha\) and optional duration, `endTemperatureK` returns
Kobasko \(T_\mathrm{II}\) from the printed bubble row, saturation properties
and convective \(h\). When no printed bubble row matches and Jamialahmadi
eq. (41) is outside its Table 1 window, nucleate \(\alpha\) is Auto Rohsenow
with solution saturation properties.

## SolutionNucleateWindowService

**File:** `solutions/services/solution-nucleate-window.service.ts`

Returns the solution Auto Rohsenow CHF wall, \(q_\mathrm{crit}\) and
\(q_\mathrm{min}\) from solution saturation properties. That wall is
`nucleateMaximumTemperature_K` on the solution hint.

## LeidenfrostGateService

**File:** `services/leidenfrost-gate.service.ts`

`evaluate` applies the first gate row whose fluid and printed boundary contain
the case. A case outside that boundary leaves the row. Missing inputs of the
selected row return no value and do not fall through. A request `method`
skips the row order and evaluates that method. Oil, polymer, mixture, and
salt without a curve return no value. Cryogen pipe flow stays held. A cryogen
at rest uses Kalinin. Water uses Iloeje, Peterson–Bajorek, Groeneveld–Stewart,
Carbajo, Henry or Berenson only inside the printed boundary. Other cases use
Baumeister–Simon. `LeidenfrostPropsService` resolves liquid and wall properties.

## LeidenfrostService

**File:** `services/leidenfrost.service.ts`

`POST /thermodynamics/leidenfrost` maps `LeidenfrostInputDto` and calls the
gate. Omit `method` for the gate. Set `method` to force one implemented
model, including Ahmad 2024, Spiegler, Lienhard 1976, Dhir and
De Salve–Panella.

## MinimumFilmCheckService

**File:** `services/minimum-film-check.service.ts`

`evaluate` returns Berenson, Henry, Iloeje, Groeneveld–Stewart and
Peterson–Bajorek temperatures. The gate and a forced method call this
service. Iloeje, Groeneveld–Stewart and Peterson–Bajorek return no value
unless the liquid is water. Formulas: `HTC_01_MINIMUM_FILM_CHECKS.md`.

## HtcCorrelationRankService

**File:** `services/htc-correlation-rank.service.ts`

Returns `{ name, rank, rangeValid, auto }` for every applicable key.
Printed Re / Pr / Ra bounds come from `CORRELATION_VALIDITY`. Comparison rows
in the calculator follow this rank: selected or Auto, then in-range keys best
for the fluid first, then keys outside the printed range.

## HtcGasRadiationService

**File:** `services/htc-gas-radiation.service.ts`

Uses `RadiationService.gasRadiationHTC` / `totalGasHTC` (Hottel–Mikheev,
\(\mathrm{H_2O}\) and \(\mathrm{CO_2}\)). Surface \(\varepsilon\) comes from the
scalar override or from metals / refractory catalogues at \(T_s\). The HTC form
lists metals that publish \(\varepsilon\) and bulk dense refractories.
Internal \(L\) is the duct mean beam length. External \(L\) is \(3.6 V/S\) or
the body-geometry formula. Missing \(\varepsilon\) or \(L\) returns convection
\(h\) and `radiationSkippedReason`.
