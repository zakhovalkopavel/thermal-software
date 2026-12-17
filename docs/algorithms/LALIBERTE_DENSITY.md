# Laliberté–Cooper density (2004)

Status: coefficients stored and evaluated by `LaliberteDensity`. The
`POST /solution-properties` endpoint still evaluates Conde density.
Source: Laliberté and Cooper, *J. Chem. Eng. Data* 2004, 49, 1141–1151,
Supporting Information Part 1 (`RefKey.LaliberteCooper2004`).

One file per formula lives in `shared/processed/solution/density/`.
The file name is the printed formula (`AlCl3.json`, `Al2(SO4)3.json`,
`(NH4)2SO4.json`). `make heat-treatment-laliberte-dataset` writes them.
The text-layer report that feeds those files is `make heat-treatment-laliberte-density`.

## What a solute file holds

The file keeps the printed measurements and the published fit:

| Field | Role |
|---|---|
| `rows[]` | temperature °C, mass fraction, measured density kg/m³, literature `ref`, `usedInFit` |
| extra row fields | molality, molarity, experimental apparent volume, relative density, and the other printed columns when the sheet has them |
| `coefficients` | `c0`…`c4` of the last fit block on that solute |
| `validRange` | temperature and mass-fraction window of that fit |
| `statistics` | residual mean, standard deviation, ±4 standard deviations, chi-square sum, `correlationPointCount`, `inconsistentPointCount` |
| `basis.ref` | `LaliberteCooper2004` |

`usedInFit` is false on a row the sheet marked with `!`. Those rows stay in the
file. The block under “Inconsistent data not used” often lists more rows than
`inconsistentPointCount`; every printed row is stored.

The sheet’s calculated apparent volume, calculated density, residuals, residual
square, and pure-water density are omitted. Pure-water density is an argument
of the formula below.

## Apparent specific volume

t is °C and w is the solute mass fraction (0–1):

v_app = (w + c2 + c3·t) / ((c0·w + c1) · exp(10⁻⁶ · (t + c4)²))

v_app is m³/kg. This is the curve printed on each solute sheet:

`App vol = (w+c2+c3*t °C) / ((c0*w + c1) * e^(0.000001*(t °C+c4)^2))`

## Solution density

ρ_water is the pure-water density at the same temperature, in kg/m³. The
dataset does not store it. The caller supplies it (the sheet’s own water
density, or a water-density model at that temperature):

ρ = 1 / ((1 − w) / ρ_water + w · v_app)

At w = 0 the expression returns ρ_water. A mass fraction of 1, a non-positive
water density, or a zero (c0·w + c1) has no density.

`LaliberteDensity.apparentSpecificVolume` and `LaliberteDensity.density`
implement these two expressions.
`LaliberteDensity.densityForSolute` loads `shared/processed/solution/density/<formula>.json`.

The arithmetic does not clip to `validRange`. `LaliberteDensity.withinFit`
reports whether (w, t) lies in the published window. Outside that window the
result is an extrapolation and the property endpoint must still refuse it
until a range check is wired in front of the formula.

## Check against the sheet

For AlCl₃, c0 = 221.6811, c1 = 160.896, c2 = 0.151254, c3 = 0.0025, c4 = 1500,
w = 0.0023, t = 25 °C, and ρ_water = 997.0449 kg/m³, the formula returns
999.043 kg/m³. The sheet prints 999.04 kg/m³. The measured density on that row
is 999.5 kg/m³ and stays in `rows`, separate from the fit.

NaCl’s stored window is 0–140 °C and mass fraction 0.0001–0.2603, with
c0 = −0.004329. That window is the fit range, not a guarantee that every
quenchant concentration is inside it.

## Code

| Piece | Path |
|---|---|
| Formula | `backend/src/modules/heat-treatment/utils/laliberte-density.ts` |
| Record type | `types/solution-density-dataset.type.ts` |
| Promotion | `python/src/heat_treatment_data/promote_laliberte_density.py` |
