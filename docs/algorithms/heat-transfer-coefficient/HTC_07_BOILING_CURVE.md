# Boiling curve of a pure liquid

> **Role:** heat flux and HTC from convection at the bath temperature to film boiling, for immersion. Code:
> `BoilingCurveService`, `BoilingCurveModelService`, `BoilingConvectionService`, `BoilingPropsService`, `BoilingCurveShape`,
> `DhirPurohitFilm`, `KalininWallSuperheat`, `KalininPeakFlux`. Endpoint: `POST /thermodynamics/boiling-curve`.
>
> Formulas, tests against measured data and references:
> [`HTC_TRANSITION_BOILING_APPROACH.md`](../../plans/HTC_TRANSITION_BOILING_APPROACH.md).
>
> **Author:** Pavlo Zakhovalko, 29 December 2026. © 2026

## Method

The curve passes through two points. \(\Delta T = T_{wall} - T_{sat}\).

| Quantity | Method |
|---|---|
| Peak flux \(q_1\) | Lienhard–Dhir with the Ivey–Morris subcooling factor, limited to 2.5 except for pure water. A vertical copper plate in boiling water uses Kalinin 1987 (60) with \(\gamma = 90^\circ\). The English print omits \(r\); the calculator restores it. AISI 316 and steel in a cold bath keep Lienhard–Dhir |
| Peak superheat \(\Delta T_1\) | First that applies: caller value; Rohsenow crossing of the saturated \(q_1\) for a caller \(C_{sf}\) or for water on copper; otherwise \(0.6\,\Delta T_K\), Kalinin 1987 (62), (63). Steel in water at least 2.5 K below boiling uses full wetting for this superheat |
| Minimum superheat \(\Delta T_2\) | [`HTC_01_LEIDENFROST_GATE.md`](HTC_01_LEIDENFROST_GATE.md) |
| Flux at and beyond point 2 | Dhir & Purohit (35): vapour film, bath convection and radiation |
| Between the points | Log–log cubic with zero slope at both |
| Below point 1 | Straight log–log line that bends into the peak |
| Start of boiling | Wall temperature where the nucleate flux overtakes natural convection to the bath |
| Below the start of boiling | Natural convection in a still bath: `mcAdamsHotUp` for a plate, `churchillChuHorizontal` for a cylinder; liquid at the mean of wall and bath, at most 1 K below saturation |

\(h = q/(T_{wall} - T_{bath})\).

Shape constants: steel in a boiling bath \(p, n, r\) = 2.92, 1.58, 0.40; steel in a bath at least
2.5 K below boiling 2.92, 1.15, 0.86; copper 1, 3, 0.86. Any other wall uses the copper
values with a warning.

## Start of boiling

The rule is the one of Kobasko's \(T_{II}\) in the regime hint: the two fluxes are equal. The hint keeps its own
\(T_{II}\), which uses the Kobasko nucleate formula and the convection of the form, so the two values can differ.

| Case | Boiling starts above saturation by |
|---|---|
| Water at 20 °C, AISI 304 plate | 11.3 K |
| Boiling water, copper plate | 2.1 K |
| Boiling water, AISI 304 plate | 0.02 K |
| Boiling n-pentane, acetone, benzene, copper plate | 5–7 K |

The value for steel in a boiling bath is too low: the steel shape was fitted on quenching at high superheat and
overestimates boiling near saturation. When the crossing is below 0.01 K, `onset` is absent and boiling starts at
saturation. In 20 °C water the convection branch is within a factor of two of `PriceFletcher1980` Fig. 10a.

## Inputs that change the result

| Input | Default |
|---|---|
| `contactAngle_deg` | Water 54° clean, 0° oxidized. Acetone 42.5°, n-pentane 40°, benzene 40°, R113 45° (`RamilisonLienhard1987`). Cryogens 0°. Any other liquid 42° with a warning |
| `diameter_m` | None: a large plate, and 25.4 mm in the film formula |
| `peakSuperheat_K`, `rohsenowCsf` | None |
| `wallRough` | `false`. When set without a measured peak superheat, the result warns that \(\Delta T_1\) is 2–3 times too large |

## Wall properties

| Wall | Data used |
|---|---|
| Mild steel, SAE 1018 | SAE 1018 |
| Steel without a printed grade | SAE 1078 |
| AISI 316 | AISI 316 |
| Copper, nickel, silver, platinum, graphite | Compound-data of that solid |
| Brass, bronze, nichrome | `Incropera2011` Table A.1: cartridge brass, commercial bronze, nichrome |

Outside its table a property keeps the value of the nearest table end. The carbon steels use 7850 kg/m³.

## No curve

The endpoint returns `reason` and no points when: the liquid is an oil, polymer, mixture or salt solution;
a property is missing (methanol has no usable vapour equation of state; helium lacks a liquid property); or point 2 is not hotter than point 1.
A salt solution uses the charts of
[`HTC_08_SOLUTION_HTC_CHARTS.md`](HTC_08_SOLUTION_HTC_CHARTS.md).

## Use in the HTC calculator

The regime hint names `transition` between the two points and returns the curve state at the wall as
`boilingCurve`. `criticalTemperature_K` is then the wall temperature of point 1. Without a curve the hint
keeps the earlier Rohsenow comparison. A nucleate correlation can still exceed \(q_1\) below point 1 on
steel; that correlation keeps its critical-flux warning.

The panel under the results ("HTC over T") draws HTC or heat flux against wall temperature. The scale opens linear; a switch gives the logarithmic one. A dotted vertical line
marks saturation; dashed lines mark the start of boiling, the peak flux and the start of film boiling.
When the chart shows the form values, dashed lines also mark Kobasko \(T_\mathrm{II}\) and \(T_\mathrm{I}\). \(T_\mathrm{I}\) uses the HTC_03 defaults when \(T_\mathrm{o}\), \(\lambda\) or \(R\) is omitted.
The band between those boundaries is developed nucleate boiling, the self-regulated interval. The band keeps that name even when the window is too narrow for a horizontal label. The caption then also names the lower and upper limits of that interval, cooler wall first.
The caption names \(q_1\), \(T_1\), \(q_2\) and \(T_2\) with the algorithm of each. It shows the measured points of
[`HTC_DATA.md`](../../scripts/HTC_DATA.md) at the same pressure (±5 %) and bath subcooling (±5 K). The
chart opens on the form values and recalculates when the fluid temperature or the pressure changes. Its
Conditions list holds the form values and every measured test; tests with a known wall come first. Picking
a test draws that test until the fluid temperature or the pressure changes, which returns the list to the
form values. A test without a known wall uses the wall from the form, and the panel says so.
