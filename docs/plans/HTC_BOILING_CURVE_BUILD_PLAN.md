# Plan: build the boiling curve into the HTC calculator

Date: 30 December 2026 · Status: 🟡 in progress

Formulas: [`HTC_TRANSITION_BOILING_APPROACH.md`](HTC_TRANSITION_BOILING_APPROACH.md).
Decisions: [`HTC_TRANSITION_BOILING_PLAN.md`](HTC_TRANSITION_BOILING_PLAN.md) §11, approved on
30 December 2026. This page is the order of work.

## 1. Result

For a pure liquid the calculator returns one curve from the boiling point to film boiling:
nucleate, transition, minimum and film. The transition branch between points 1 and 2 is part of
it. Kobasko's *transient* nucleate duration is a different calculation and stays in
[`QUENCH_ENGINE.md`](QUENCH_ENGINE.md).

## 2. Steps

| Step | Content | Done when | State |
|---|---|---|---|
| B1 | Leidenfrost gate, G1–G7 | Every case of §11.1 is a regression test | done, 30 December 2026 |
| B2 | Boiling properties for every catalogue liquid that has them, N1 | Acetone, benzene, n-pentane, R113, R114, R12 and nitrogen resolve or name the missing property | done; methanol lacks vapour data. Film-boiling form autofill still water only |
| B3 | Point 1, point 2 and the curve, N2–N4, T1, F1 | Table values of the approach are reproduced; the curve meets both points with zero slope | done |
| B4 | `POST /thermodynamics/boiling-curve` | Returns the curve, both points, methods and warnings; salt, oil and polymer are refused | done |
| B5 | The hint names transition; Calculate returns its HTC | Water past the peak has a test | done: the hint carries the curve HTC |
| B6 | Algorithm note `HTC_07_BOILING_CURVE.md`, API and service docs, status files | Docker tests, typecheck and `conventions` pass | done |
| D | `htc-data`: every measured table grouped by liquid, [`HTC_DATA.md`](../scripts/HTC_DATA.md) | The build accounts for every stored point | done |
| V | Curve panel in the HTC form with measured points; measured liquids first in the list | Checked in the browser for all ten liquids | done |
| C | Convection below the start of boiling; wall-temperature axis; saturation and switch lines | Measured points below saturation are drawn; no jump at the switch | done |
| A | Audit: reads not yet stored, and a Figures page for every figure read | Test fails when a figure read has no page | done for every extracted read; corrections to Tolubinsky 56, 57, 59 and the draft of Elkassabgi Figs. 3–6 wait for confirmation. Unread figures stay in the checklist |

B1 ships alone, because it changes values that users see now.

## 3. Code

| Piece | Form | Responsibility |
|---|---|---|
| `BoilingCurveService` | service | Resolves properties, forms the two points, samples the curve |
| `BoilingPropsService` | service | Saturation, liquid, vapour and film properties of any catalogue liquid |
| `BoilingCurveShape` | static class | Cubic between the points and the branch below point 1 |
| `DhirPurohitFilm` | static class | Eqs. (35)–(37) as heat flux |
| `KalininWallSuperheat` | static class | Eqs. (62) and (63) |
| `BOILING_CURVE` | constants | \(p, n, r\), limits, Carbajo \(\gamma\) by surface |

Properties go through `CompoundPropertyResolver`. No service is passed as an argument.

## 4. Inputs the form must offer

| Input | Default | When it matters |
|---|---|---|
| Wall material and state (clean, oxidized, rough) | clean | \(\gamma\), contact angle, shape constants |
| Contact angle | Water: 54° clean, 0° oxidized. Other liquids: none, with a warning | \(\Delta T_1\), \(\Delta T_2\) |
| Measured \(\Delta T_1\) | empty | Rough walls, where the formula is 2–3 times too high |

## 5. Risks

| Risk | Handling |
|---|---|
| Catalogue lacks surface tension or vapour data for a liquid | No value and the name of the missing property |
| Curve leaves the range of its tests | Warning with the tested range, not a refusal |
| Existing users see new Leidenfrost values | B1 is one separate commit with before and after values |
