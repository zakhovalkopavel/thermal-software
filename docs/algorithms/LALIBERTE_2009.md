# Laliberté aqueous solutions (2009)

Status: evaluated via solution-data model `laliberte-2009` on the density /
viscosity / heat-capacity endpoints (and the bundle transport fields). Pure-water
polynomials live in heat-treatment constants/data — runtime does not read
`solution/laliberte2009/`. Source: Laliberté, *J. Chem. Eng. Data* 2009, 54,
1725–1733 (`RefKey.Laliberte2009`). The workbook set is the supporting dataset on
figshare (article 2850472, file 4548211).

`make heat-treatment-laliberte-figshare` writes one file per solute or mixture
under `shared/processed/solution/laliberte2009/`, plus `water.json` and
`references.json`. These coefficients are the 2009 update. They are not a
replacement for `shared/processed/solution/density/` (`LaliberteCooper2004`).

## What a solute file holds

| Field | Role |
|---|---|
| `properties.density` | `c0`…`c4`, temperature and mass-fraction window, fit statistics, measured rows |
| `properties.viscosity` | `v1`…`v6`, the same kind of window, statistics, and rows |
| `properties.heatCapacity` | `a1`…`a6`, the same kind of window, statistics, and rows |
| `checks` | the workbook’s calculated values at two points (\(w = 0.1\) at \(25^\circ\mathrm{C}\) and \(w = 0.2\) at \(100^\circ\mathrm{C}\)) |
| `references` | the numbered bibliography entries cited on that workbook |
| `heatOfFormation` | the Perry / Lange / NIST figures printed on the Hf sheet, when that sheet has them |
| `molarMassGMol` | molar mass from the Hf sheet. `parameterMolarMassGMol` is added when the Salts sheet, which `GetMW` reads, prints a different value |

`rows[].usedInFit` is false when the sheet marked the row in an inconsistent
column, or when the row is only in the block under “Inconsistent data not
used”. Calculated columns (calc, residual, residual square, pure-water
property, guess columns) are omitted. A blank cell is omitted. Other printed
columns stay on `printed`.

A mixture file (`BaCl2-MgCl2.json`, `CaCl2-KCl-MgCl2-NaCl.json`, and the other
hyphenated names) has measured rows and no coefficients. Each solute’s
apparent property uses that solute’s own coefficients.

\(t\) is °C. \(w_i\) are the individual solute mass fractions and
\(w_{\mathrm{w}}\) is the water mass fraction. The argument of every apparent
property is \(w\): that solute’s own mass fraction when the solution has one
solute, and the total solute mass fraction when it has several.

\[
w_{\mathrm{w}} = 1 - \sum_i w_i, \qquad w = 1 - w_{\mathrm{w}}.
\]

`water.json` holds the pure-water pieces the workbook functions use: the
`DensityWater` polynomial, the `ViscosityWater` quotient, and the heat-capacity
table from \(-15^\circ\mathrm{C}\) to \(140^\circ\mathrm{C}\).

## Apparent density

\(\rho_{\mathrm{app}}\) is kg/m³. Apparent specific volume is
\(1/\rho_{\mathrm{app}}\). This is the same model as the 2004 apparent-volume
formula, with the 2009 coefficients. Workbook function `Density`:

\[
\rho_{\mathrm{app}}(w, t)
  = \frac{c_0 w + c_1}{w + c_2 + c_3 t}
    \exp\bigl(10^{-6}(t + c_4)^2\bigr).
\]

\(\rho_{\mathrm{w}}\) comes from `water.json`. Workbook function `DensityWater`:

\[
\rho_{\mathrm{w}}(t)
  = \frac{\bigl(\bigl(\bigl((b_5 t + b_4)\,t + b_3\bigr)t + b_2\bigr)t + b_1\bigr)t + b_0}{1 + d_1 t}.
\]

Solution density, workbook function `DensitySolution`:

\[
\rho
  = \left(
      \frac{w_{\mathrm{w}}}{\rho_{\mathrm{w}}(t)}
      + \sum_i \frac{w_i}{\rho_{\mathrm{app},i}(w, t)}
    \right)^{-1}.
\]

## Apparent viscosity

\(\eta_{\mathrm{app}}\) is mPa·s, the unit of the workbook function
`Viscosity` (cP):

\[
\eta_{\mathrm{app}}(w, t)
  = \frac{
      \exp\left(\dfrac{v_1 w^{v_2} + v_3}{v_4 t + 1}\right)
    }{
      v_5 w^{v_6} + 1
    }.
\]

Workbook function `ViscosityWater`:

\[
\eta_{\mathrm{w}}(t) = \frac{t + n_0}{(n_2 t + n_1)\,t + n_3}.
\]

Solution viscosity, workbook function `ViscositySolution`:

\[
\eta = \eta_{\mathrm{w}}(t)^{w_{\mathrm{w}}}
  \prod_i \eta_{\mathrm{app},i}(w, t)^{w_i}.
\]

## Apparent heat capacity

\(c_{p,\mathrm{app}}\) is kJ/kg/K. Workbook function `AppCp`:

\[
c_{p,\mathrm{app}}(w, t)
  = a_1 \exp\bigl(a_2 t + a_3 \exp(0.01\, t) + a_4 w\bigr)
    + a_5 w^{a_6}.
\]

Solution heat capacity, workbook function `CpSolution`:

\[
c_p = c_{p,\mathrm{w}}(t)\, w_{\mathrm{w}}
  + \sum_i c_{p,\mathrm{app},i}(w, t)\, w_i.
\]

Some Cp sheets print a different grouping of the same symbols. The expressions
above are the workbook functions. For NaCl they reproduce the stored checks:
density \(1068.9098101601217\,\mathrm{kg\,m^{-3}}\) and
\(1.0634950276859507\,\mathrm{mPa\,s}\) at \(w = 0.1\) and
\(25^\circ\mathrm{C}\), and heat capacity
\(3.7326963330126284\,\mathrm{kJ\,kg^{-1}\,K^{-1}}\) at the same point.
Water heat capacity at that point is \(4.1819\,\mathrm{kJ\,kg^{-1}\,K^{-1}}\)
from the table.

On a listed temperature, \(c_{p,\mathrm{w}}\) is the table entry. Between
listed temperatures, workbook function `CpWater` uses a three-point quadratic
(Bevington, 1969) on a constant temperature step. With the window
\((T_1, c_{p,1})\), \((T_2, c_{p,2})\), \((T_3, c_{p,3})\) shifted so it stays
inside the table:

\[
\delta = \frac{t - T_1}{T_2 - T_1},
\qquad
c_2 = \tfrac{1}{2} c_{p,3} - c_{p,2} + \tfrac{1}{2} c_{p,1},
\]

\[
c_{p,\mathrm{w}}(t)
  = c_{p,1} + \bigl(c_{p,2} - c_{p,1} - c_2\bigr)\,\delta + c_2\,\delta^2.
\]

## Statistics copied as printed

Fit statistics are the workbook’s own cells, including `sumChiSquare` from the
cell to the left of “Sum Chi sqr” or “Sum of sqr”.

“Average exp Cp” is stored as `averageExperimentalHeatCapacityKjKgK`. On NaCl,
MgCl₂, MgSO₄, Na₂SO₄, and SrCl₂ that cell is about 0.05–0.09, while the mean of
the solution heat-capacity column is near 4 kJ/kg/K. The measurements are the
solution values. The average cell is kept as printed.

## Code

| Piece | Path |
|---|---|
| Parser and writer | `python/src/heat_treatment_data/parse_laliberte_figshare.py` |
| Command | `python/src/scripts/extract_laliberte_figshare.py` |
| Make | `make heat-treatment-laliberte-figshare` |
| Files | `shared/processed/solution/laliberte2009/` |
| Single-salt evaluator | `backend/src/modules/heat-treatment/utils/laliberte-2009.ts` |
| Mixture evaluator | `backend/src/modules/heat-treatment/utils/laliberte-2009-mixture.ts` |
| Mixture route | `POST /api/v1/solutions/properties/mixture` |
