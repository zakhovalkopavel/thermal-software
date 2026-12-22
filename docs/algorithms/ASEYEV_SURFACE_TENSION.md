# Aseyev surface tension and vapor pressure

Status: `AseyevMethodsDataset` loads coefficients from solution-data
(`models/surface-tension/aseyev-methods.json`,
`models/vapor-pressure/aseyev-methods.json`) via `SolutionDataStore`. Source
OCR still promotes under `shared/processed/solution/aseyev-methods/`; `make solution-data-build`
merges for runtime. The property endpoint does not call these Aseyev
evaluators (Conde σ for LiCl/CaCl₂). See
[`SOLUTION_PROPERTIES.md`](./SOLUTION_PROPERTIES.md).

Source for the formulas and the coefficient tables: G. G. Aseyev,
*Electrolytes: Methods for Calculation of the Physicochemical Parameters of
Multicomponent Systems*, Begell House, 2001, `AseyevMethods2001`.
The experimental surface-tension grids are the properties volume,
`AseyevProperties1999`. Matubayasi Table A.41 is a separate dilute
15–35 °C slope, `Matubayasi2014`.

## Surface tension

Equation (5.4), with σ in N/m:

\[
\sigma = \sigma_w + \mathrm{factor}\,(1 - a_w)
\]

Equation (5.5), \(\tau = (T_c - T) / T_c\):

\[
\sigma_w = B\,\tau^{\mu}\,(1 + b\,\tau)
\]

`B`, `b`, `μ`, `T_c`, and `factor` are the `constants` object in
`shared/processed/solution/aseyev-methods/surface-tension-coefficients.json`.
`AseyevSurfaceTension` returns no value when \(T\) is outside \((0, T_c)\),
when \(a_w\) is outside \([0, 1]\), or when the result is not positive.

Water activity is equation (2.32), \(a_w = P / P_w\). The solution pressure
is equation (3.1):

\[
P = P_w \cdot 10^{\sum_i m_i P^*_i}
\]

\(P^*\) is equation (3.2). \(t\) is °C, \(m\) is mol/kg water, and the six
`w` values are one Table 3.1 row, with a printed `E-n` already applied:

\[
P^* = w_0 + w_1 t + w_2 m + w_3 t^2 + w_4 m t + w_5 m t^2
\]

`AseyevVaporPressure` takes \(P_w\) as an argument. The pure-water equations
(2.33)–(2.38) are not evaluated until their coefficients are in the dataset.
A negative molality is refused.

## What is stored

Coefficient files, measurement files, and `checkpoints.json` stay separate.
A calculated column is not a measurement. A checkpoint needs two printed
temperatures for one composition; one worked example is not stored, and the
coefficient is not edited to match a printed result.

CaCl₂ keeps the Conde surface-tension correlation as well. The two results
are not averaged. Matubayasi's linear model, when its file exists, is a
third description and does not replace either. Its slope is valid only inside
the printed concentration and temperature window.

## Register

Equation ids `5.4`, `5.5`, `3.1`, `3.2`, and `2.32` are in
`backend/test/unit/heat-treatment/data/aseyev-checkpoint-register.data.ts`.
Table 3.1 formulas are added to that register in the same change as the
coefficient file. A formula in the file with no register row fails the spec.
