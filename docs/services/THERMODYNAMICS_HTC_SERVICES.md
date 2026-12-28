# Thermodynamics HTC calculator services

Split from [`THERMODYNAMICS_SERVICES.md`](THERMODYNAMICS_SERVICES.md) because that
file is near the 500-line docs limit. API fields:
[`THERMODYNAMICS_API_SPEC.md`](../api/THERMODYNAMICS_API_SPEC.md). Plan:
[`HTC_IMPROVEMENTS.md`](../plans/HTC_IMPROVEMENTS.md).

`POST /thermodynamics/dimensionless` is orchestrated by `HtcSectionService`.
Tiny `htc()` stays convection-only for process callers.

## HtcSectionService

**File:** `services/htc-section.service.ts`

1. Reject a `transferSide` that disagrees with the geometry (400).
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
- Liquid water near 1 atm uses \(\Delta T_{e,D} \approx 120\,\mathrm{K}\) from
  [`HTC_01_CRITICAL_FLUX.md`](../algorithms/heat-transfer-coefficient/HTC_01_CRITICAL_FLUX.md).
- Other liquids with \(T_s > T_\mathrm{sat}\) leave the regime unnamed when Leidenfrost
  is unsourced.
- CHF uses `ChfService` (large plate, or the horizontal-cylinder path).
- Pool and film boiling take \(T_\mathrm{sat}\) from the override, else the
  boiling point at \(P\). The bath `T_fluid_K` may stay subcooled.
- Solution `/htc` reports convection or nucleate from the solution boiling point
  and states that the salt film-suppression threshold is unknown.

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
