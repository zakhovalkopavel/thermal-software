# Laliberté–Cooper density (2004)

Status: coefficients evaluated by `LaliberteDensity` from compound-data →
solution-data (`laliberte-cooper-2004`). The property endpoint density field
still uses Conde when registered.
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

\(t\) is °C and \(w\) is the solute mass fraction (\(0\)–\(1\)):

\[
v_{\mathrm{app}}
  = \frac{w + c_2 + c_3 t}{(c_0 w + c_1)\,\exp\bigl(10^{-6}(t + c_4)^2\bigr)}.
\]

\(v_{\mathrm{app}}\) is m³/kg. This is the curve printed on each solute sheet:

`App vol = (w+c2+c3*t °C) / ((c0*w + c1) * e^(0.000001*(t °C+c4)^2))`

## Solution density

\(\rho_{\mathrm{w}}\) is the pure-water density at the same temperature, in
kg/m³. The dataset does not store it. The caller supplies it (the sheet’s own
water density, or a water-density model at that temperature):

\[
\rho = \left( \frac{1 - w}{\rho_{\mathrm{w}}} + w\, v_{\mathrm{app}} \right)^{-1}.
\]

At \(w = 0\) the expression returns \(\rho_{\mathrm{w}}\). A mass fraction of
1, a non-positive water density, or a zero \((c_0 w + c_1)\) has no density.

`LaliberteDensity.apparentSpecificVolume` and `LaliberteDensity.density`
implement these two expressions.
`LaliberteDensity.densityForSolute` / `loadDataset` read
`solution-data/models/density/laliberte-cooper-2004.json` via
`SolutionDataStore` (not `solution/density/`).

The arithmetic does not clip to `validRange`. `LaliberteDensity.withinFit`
reports whether \((w, t)\) lies in the published window. Outside that window the
result is an extrapolation and the property endpoint must still refuse it
until a range check is wired in front of the formula.

## Check against the sheet

For AlCl₃, \(c_0 = 221.6811\), \(c_1 = 160.896\), \(c_2 = 0.151254\),
\(c_3 = 0.0025\), \(c_4 = 1500\), \(w = 0.0023\), \(t = 25^\circ\mathrm{C}\),
and \(\rho_{\mathrm{w}} = 997.0449\,\mathrm{kg\,m^{-3}}\), the formula returns
\(999.043\,\mathrm{kg\,m^{-3}}\). The sheet prints \(999.04\,\mathrm{kg\,m^{-3}}\).
The measured density on that row is \(999.5\,\mathrm{kg\,m^{-3}}\) and stays
in `rows`, separate from the fit.

NaCl’s stored window is \(0\)–\(140^\circ\mathrm{C}\) and mass fraction
\(0.0001\)–\(0.2603\), with \(c_0 = -0.004329\). That window is the fit range,
not a guarantee that every quenchant concentration is inside it.

## Code

| Piece | Path |
|---|---|
| Formula | `backend/src/modules/heat-treatment/utils/laliberte-density.ts` |
| Record type | `types/solution-density-dataset.type.ts` |
| Promotion | `python/src/heat_treatment_data/promote_laliberte_density.py` |
