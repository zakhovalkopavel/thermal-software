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
2. Run `nusselt` or `nusseltCompare` (`compareAll` or a non-empty `compareKeys`).
3. Rank applicable keys: the form-selected key or range-valid Auto first, then
   in-range keys whose printed Pr window contains the fluid, then the remaining
   in-range keys, then out-of-range keys. Ties keep catalogue order. Auto
   remains `CorrelationAuto.best`.
4. Attach `regimeHint` from `HtcRegimeHintService`.
5. For a gas, add the radiation split from `HtcGasRadiationService`.

## HtcRegimeHintService

**File:** `services/htc-regime-hint.service.ts`

The calculator preselects the predicted regime and matching geometry. The user
can still change the regime. The hint never invents a missing boiling point,
CHF, or Leidenfrost temperature.

- Condensation when the surface is colder than the vapour and colder than \(T_\mathrm{sat}\).
- Non-liquid media otherwise name convection.
- Leidenfrost comes from `LeidenfrostGateService`. Optional `surface` fields
  name the cooling curve, contact, liquid kind, wall class, wall compound,
  atomic weight, coating, Carbajo \(\gamma\), and mass flux. Wall \(k\), \(\rho\)
  and \(c_p\) may also come from `poolBoiling` or from a solid catalogue id.
  The default `aisi_304` surface supplies conductivity only, so saturated-water
  Baumeister–Simon still needs caller wall \(\rho\) and \(c_p\), and an alloy \(A_t\).
- Between onset and Leidenfrost the hint names nucleate only while Auto
  Rohsenow flux stays at or below CHF. Past CHF the regime stays unnamed.
- `criticalTemperature_K` is the wall temperature where Auto Rohsenow
  \(q=\alpha\Delta T_\mathrm{sat}\) equals CHF. Developed nucleate boiling
  occupies \(T_\mathrm{sat}\) to that wall temperature. The calculator lists
  convection, developed nucleate, transition, and film windows from
  \(T_\mathrm{sat}\), `criticalTemperature_K`, and Leidenfrost, together with
  \(q_\mathrm{crit}\) and \(q_\mathrm{min}\).
- Other liquids with \(T_s > T_\mathrm{sat}\) leave the regime unnamed when Leidenfrost
  is unsourced.
- CHF uses `ChfService` (large plate, or the horizontal-cylinder path).
- `PoolBoilingRangeService` marks pool-boiling `rangeValid` false when
  \(q=\alpha\Delta T_\mathrm{sat}\) exceeds that CHF.
- Pool and film boiling take \(T_\mathrm{sat}\) from the override, else the
  boiling point at \(P\). The bath `T_fluid_K` may stay subcooled.
- The liquid-window refusal applies to the bath. A wall above boiling still
  returns the pack so the hint can name the boiling window.
- Solution `/htc` reports convection or nucleate from the solution boiling point
  and states that the salt film-suppression threshold is unknown.

## LeidenfrostGateService

**File:** `services/leidenfrost-gate.service.ts`

`evaluate` applies the first matching gate row and returns the temperature,
model name, and warnings. A measured cooling curve is read first. Oil,
polymer, mixture, and salt without a curve return no value. A water droplet
returns the printed spheroid temperature. Cryogen pipe flow is held. A cryogen
at rest uses Kalinin. Subcooled water immersion uses Carbajo. Other pure
liquids, including saturated water, use Baumeister–Simon. Missing wall
properties, Carbajo \(\gamma\), or an alloy atomic weight return no value.
`LeidenfrostPropsService` resolves liquid and wall properties.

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
scalar override or from metals / refractory catalogues at \(T_s\).
Internal \(L\) is the duct mean beam length. External \(L\) is \(3.6 V/S\) or
the body-geometry formula. Missing \(\varepsilon\) or \(L\) returns convection
\(h\) and `radiationSkippedReason`.
