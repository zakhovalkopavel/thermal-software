# Plan: full HTC and heat-flux chart in the HTC section

Date: 30 December 2026 · Status: 🔵 planned

Needs steps B4 of [`HTC_BOILING_CURVE_BUILD_PLAN.md`](HTC_BOILING_CURVE_BUILD_PLAN.md) and D4 of
[`HTC_DATA_DATASET_PLAN.md`](HTC_DATA_DATASET_PLAN.md).

## 1. Chart

| Item | Rule |
|---|---|
| Quantity | Switch: HTC or heat flux. HTC first |
| Horizontal axis | Wall temperature in the unit chosen on the form, from the bath to past film boiling |
| Vertical axis | Logarithmic |
| Calculated | One line: convection below boiling, then nucleate, transition and film, with the regimes shaded |
| Points 1 and 2 | Diamonds |
| Current case | Marker at the entered wall temperature |
| Measured | Points from `htc-data`, one series per source, with wall, pressure and bath in the tooltip |
| Typical error | Shown only when measured points match the calculated conditions |

## 2. Which measured points are shown

Points taken at other conditions would make the formula look wrong. The default shows sets that
match the form: same pressure within 5 %, bath subcooling within 5 K, same wall material. A switch
shows the other sets in a pale colour with their conditions. A liquid without data says so.

## 3. Liquid list

| Part | Content |
|---|---|
| Quick list | Liquids in `htc-data` that have measured points, with the number of sets |
| Search | Every catalogue liquid, as today |

A liquid outside the quick list still calculates, with the note that nothing measured supports it.

## 4. Steps

| Step | Content | Done when |
|---|---|---|
| V1 | Types, API calls and hooks | Mapper tests pass |
| V2 | `HtcBoilingCurveChart` with the HTC and flux switch | Water and acetone match the figures of the approach |
| V3 | Condition matching and typical error | Unit tests for match and mismatch |
| V4 | Liquid list | Both parts tested |
| V5 | Browser check, light and dark theme, narrow screen | Screenshots reviewed |

`HtcCalculator.tsx` already has 304 lines. The chart goes into its own panel component.
