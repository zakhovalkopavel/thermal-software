# Aqueous solution properties (A1–A6)

Status: implemented for registered Conde models · Plan:
[`SOLUTION_PROPERTY_ALGORITHM.md`](../plans/SOLUTION_PROPERTY_ALGORITHM.md)

## Chain

`POST /api/v1/heat-treatment/solution-properties` takes a solute, mass fraction
\(\xi\), temperature and pressure. Each field of the result is `in_range` or
`refused`. There is no guessed value outside a registered range.

1. **Activity.** Conde relative vapour pressure \(\pi(\xi, T/T_c)\) for LiCl
   and CaCl₂. \(T_c\) and the pure-water saturation pressure come from the
   catalogue water vapour-pressure equation
   (`CompoundPropertyResolver.vaporPressure`).
2. **Boiling point.** `brentq` on
   \(\pi(\xi, T)\,P_{\mathrm{sat}}(T) - P\) inside the published water
   temperature window.
3. **Saturation.** Invert the upper envelope of the Conde crystallization
   polynomials (the solid reached first on cooling), starting where that
   envelope meets the ice line. A temperature with no root is refused.
4. **Saturation at boiling.** `brentq` on
   \(w_{\mathrm{sat}}(T_b(w, P)) - w\). No root is reported as crystallisation
   before boiling.
5. **Transport.** Conde density and surface tension. Viscosity, thermal
   conductivity and heat capacity stay refused: the pure-water factor is an
   IAPWS appendix or a figure, and those coefficients are not in the correlation.

NaCl, KCl, MgCl₂, nitrates, nitrites, carbonates and NaOH have no Conde model,
so the property endpoint refuses every property for those salts. Laliberté 2004
density coefficients for 59 solutes, including those salts, are
`solution-density-dataset` files (`make heat-treatment-laliberte-dataset`,
`LaliberteCooper2004`). `LaliberteDensity` evaluates that fit. The endpoint
still calls Conde.

## Laliberté density

The procedure, the sheet check, and the code map are in
[`LALIBERTE_DENSITY.md`](./LALIBERTE_DENSITY.md). Apparent specific volume, with
\(t\) in °C and \(w\) the mass fraction:

\[
v_{\mathrm{app}}
  = \frac{w + c_2 + c_3 t}{(c_0 w + c_1)\,\exp\bigl(10^{-6}(t + c_4)^2\bigr)}.
\]

Solution density. Pure-water density is an argument; the dataset does not store
the sheet's water-density column:

\[
\rho = \left( \frac{1 - w}{\rho_{\mathrm{w}}} + w\, v_{\mathrm{app}} \right)^{-1}.
\]

`LaliberteDensity.densityForSolute` loads `shared/processed/solution/density/<formula>.json`.
The arithmetic does not clip to `validRange`. `withinFit` reports whether the
point lies in the published window.

## Laliberté 2009 workbook

The figshare workbook behind Laliberté 2009 stores updated density
coefficients, viscosity coefficients, and heat-capacity coefficients, with the
measurements those fits used. `make heat-treatment-laliberte-figshare` writes
`shared/processed/solution/laliberte2009/<formula>.json` (`Laliberte2009`).
The procedure and the NaCl check are in [`LALIBERTE_2009.md`](./LALIBERTE_2009.md).
The property endpoint does not read those files yet.

## Wang–Anderko thermal conductivity

Wang and Anderko, *Int. J. Thermophys.* 2012, 33, 235–258, give thermal
conductivity of aqueous Na⁺, K⁺, Mg²⁺, Ca²⁺, Cl⁻, SO₄²⁻, HCO₃⁻, CO₃²⁻, and
Br⁻, including seawater. The procedure and the printed coefficients are in
[`WANG_ANDERKO_THERMAL_CONDUCTIVITY.md`](./WANG_ANDERKO_THERMAL_CONDUCTIVITY.md).
The coefficients are `shared/processed/solution/wang2012/thermal-conductivity.json`.
The property endpoint does not call that model.

## Magomedov and Mohamad–Jawad

Магомедов, *Теплофизика высоких температур* 1998, том 36, № 1, с. 48–54, gives
thermal conductivity of binary and multicomponent aqueous salts, with measured
columns for the chloride and sulfate mixtures. Mohamad, Jawad, and coauthors,
*FDMP* 2022, 18, 851–866, give an ion formula, a high-pressure system formula,
and a viscosity pressure correction. The procedures are in
[`MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md`](./MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md)
and
[`MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md`](./MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md).
The files are `shared/processed/solution/magomedov1998/` and
`shared/processed/solution/mohamad2022/conductivity-viscosity.json`.
The property endpoint does not call either model. Formula (2) of Magomedov
is evaluated from the stored coefficients and checked against ten printed
Table 3 cells. The rule, and the register of every coefficient group that
has no closed printed result, is
[`AUTHOR_CHECKPOINT_TESTS.md`](../AUTHOR_CHECKPOINT_TESTS.md).

## Li & Lu surface tension

Li and Lu, *Chem. Eng. Sci.* 2001, 56, 2879–2888, give Langmuir adsorption
surface tension with Pitzer activities for 45 single electrolytes and two
mixture models. The procedure is in
[`LI_LU_2001_SURFACE_TENSION.md`](./LI_LU_2001_SURFACE_TENSION.md).
Coefficients are `shared/processed/solution/lilu2001/coefficients.json`
(`solution-surface-tension-model`, `LiLu2001`). The property endpoint does not
call that model. `LiLuSurfaceTension` evaluates equations (14), (25), and (29)
when σ_w and electrolyte activities are supplied.

## Coverage table

`POST /api/v1/heat-treatment/solution-properties/report` writes
`tmp/reports/heat-treatment/solution-property-coverage.md`
(property × salt × concentration range × stated uncertainty × evaluator).
Conde does not print a numeric uncertainty for these fits, so the column is
“not stated”. Verification examples are step D11 and are not used to change
coefficients.

## Code

| Piece | Path |
|---|---|
| Orchestration | `backend/src/modules/heat-treatment/services/solution-property.service.ts` |
| Water Psat | `services/water-saturation-pressure.service.ts` |
| Formulas | `utils/conde-relative-pressure.ts`, `conde-solubility.ts`, `conde-transport.ts`, `laliberte-density.ts`, `li-lu-surface-tension.ts` |
| 2009 workbook | `python/src/heat_treatment_data/parse_laliberte_figshare.py` |
| OCR promotion | `python/src/heat_treatment_data/parse_conde_equilibrium.py` |
| Zemaitis page map | `make heat-treatment-zemaitis-pages` → `tmp/reports/python/heat-treatment/zemaitis-1986/page-map.md` |
| Zemaitis Surya | `make heat-treatment-zemaitis-ocr` → `zemaitis-1986/ocr/page-NNNN.txt` (`PAGE=204` for one page) |
| Zemaitis parameters | `make heat-treatment-zemaitis-datasets` → `formulas.md` and `shared/processed/solution/zemaitis1986/<compound>.json` |
| Conde compounds | `shared/processed/solution/conde2014/LiCl.json`, `CaCl2.json` |

The Zemaitis map is pdftotext orientation: which pages hold numbered formulas and which pages hold the tables those formulas use. `make heat-treatment-zemaitis-datasets` stores the Surya parameter tables and the formula list. The single-salt steps that use those tables — Pitzer, Bromley, Meissner, Chen, water activity, and a solubility product fixed at a known saturation molality — are written up in [`zemaitis/README.md`](./zemaitis/README.md). The evaluator does not apply them yet. Density polynomials and partial molal enthalpy from the same book are not on this chain.
