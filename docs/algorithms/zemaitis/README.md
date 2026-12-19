# Single-salt activity from Zemaitis 1986

Status: coefficients in `solution-data/models/…` (linked from compound-data).
`SolutionDataStore` loads them; `ZemaitisSolutionActivityService` feeds
`SolutionPropertyService` (γ± always when in range; a_w/boiling when Conde
is absent). Conde remains primary a_w for LiCl/CaCl₂.

Source: Zemaitis, Clark, Rafal, and Scrivner, *Handbook of Aqueous Electrolyte
Thermodynamics* (AIChE/DIPPR, 1986), `RefKey.Zemaitis1986`. Equation numbers
below are the Surya formula list
`tmp/reports/python/heat-treatment/zemaitis-1986/formulas.md`
(`make heat-treatment-zemaitis-datasets`). Promoted OCR files are
`shared/processed/solution/zemaitis1986/<compound>.json`. Runtime coefficients
are the merged copies under
`shared/processed/solution-data/models/{pitzer-beta,bromley-b,meissner-q,chen-tau,pitzer-beta-derivative}/zemaitis-1986.json`,
reached only through compound-data `solutionData`.

Chapter 8 density polynomials and the partial-molal enthalpy block are in that
formula list and have no promoted coefficient files. Solution density for the
2004 supporting information is
[`LALIBERTE_DENSITY.md`](../LALIBERTE_DENSITY.md).

## Where a number comes from

| `property` | Appendix | Feeds |
|---|---|---|
| `bromleyB` | 4.2 | salt B in (4.44), 25 °C, with a numeric ionic-strength limit when the OCR heading had one |
| `bromleyIon` | 4.2 | ion B and δ in (4.45) |
| `meissnerQ` | 4.3 | q in (4.46). `auxiliaries.maximumIKey` is the printed maximum-I letter. `validRange.concentrationMax` of 0 means the page did not print a molality |
| `pitzerBeta` | 4.4 | β0, β1, and Cφ, plus β2 when the header is a 2–2 row. Values are as printed |
| `pitzerBetaDerivative` | 4.5 | (∂β0/∂T), (∂β1/∂T), (∂Cφ/∂T) as printed. `auxiliaries.printedTimes10To` is the power in the column header, so the physical slope is the stored number times 10 to the minus that power. NaCl stores 7.159 under ×10⁴, which is 7.159×10⁻⁴ |
| `chenTau` | 4.6 | τ(m,ca) and τ(ca,m) at 298.15 K |

A Pitzer or derivative column that carries `printedTimes10To` is still the
printed digits. Divide by 10 to that power before substituting into (4.63) or
(4.66). Guggenheim’s β table, Criss–Cobble, and Appendix B equilibrium-constant
rows are mapped and are not in these files.

## Quantities shared by the four methods

For one salt of molality \(m\), with \(\nu_+\) cations of charge \(z_+\) and
\(\nu_-\) anions of charge \(z_-\):

\[
I = \tfrac{1}{2} m \bigl(\nu_+ z_+^2 + \nu_- z_-^2\bigr).
\]

The mean activity coefficient \(\gamma_\pm\) is the output of Bromley, Meissner,
Pitzer, or Chen. Water activity and a solubility product are computed from that
\(\gamma_\pm\) and from the companion osmotic relation of the same method. Two
methods that both have coefficients for the salt are both kept; their difference
is reported rather than averaged.

The Debye–Hückel constant is not a column in these files.

- Bromley’s \(\log_{10}\) form uses \(A\) from (8.44), pdf 596:

\[
A = 0.49192 + 0.71445\times 10^{-3}\, t + 0.21063\times 10^{-5}\, t^2
  + 0.11776\times 10^{-7}\, t^3.
\]

- Pitzer’s \(A_\phi\) is (4.64), which needs the solvent dielectric constant
  \(D\) and the pure-water density \(d_0\). (4.98), (4.99a), and (4.99b) are
  dielectric fits on pdf 113 and 120. Their \(U\) and \(e_{ij}\) coefficients
  are not in the promoted files, so \(A_\phi\) is an extra input.

## Bromley

Use (4.44) as printed on pdf 116. The same equation number on pdf 90 omits the
minus on the first term:

\[
\begin{aligned}
\log \gamma_\pm
  &= - A |z_+ z_-| \frac{\sqrt{I}}{1 + \sqrt{I}} \\
  &\quad + (0.06 + 0.6 B) |z_+ z_-|
    \frac{I}{\bigl(1 + 1.5 I / |z_+ z_-|\bigr)^2}
    + B I.
\end{aligned}
\]

When the salt has no `bromleyB` row, build \(B\) from the ion files (4.45):

\[
B = B_+ + B_- + \delta_+ \delta_-.
\]

`bromleyB` rows are at 298.15 K. A row whose OCR line had no ionic-strength
heading has `concentrationMax` 0 and no stored limit.

## Meissner

q is `meissnerQ.coefficients.q`. On pdf 265:

\[
B = 0.75 - 0.065 q \qquad (4.46\mathrm{a})
\]

\[
\log \Gamma^* = -0.5107 \frac{\sqrt{I}}{1 + C \sqrt{I}} \qquad (4.46\mathrm{b})
\]

\[
C = 1 + 0.055 q \exp(-0.023 I^3) \qquad (4.46\mathrm{c})
\]

\[
\Gamma^\circ = \bigl\{1 + B (1 + 0.1 I)^q - B\bigr\} \Gamma^* \qquad (4.46)
\]

\[
\Gamma^\circ = \gamma_\pm^{1/|z_+ z_-|} \qquad (4.45,\ \mathrm{pdf\ 116})
\]

Reduced activity is \(\Gamma^\circ\). Raise it to \(|z_+ z_-|\) to recover
\(\gamma_\pm\).

Water activity of the 1–1 reference solution is the integral (4.48). For any
other charge type the book scales that 1–1 value (4.49):

\[
\log (a_w^\circ)_{z_+ z_-}
  = 0.0156\, I \bigl(1 - 1/|z_+ z_-|\bigr) + \log (a_w^\circ)_{1\text{–}1}.
\]

(4.50) is the same water activity written with the osmotic coefficient φ.
The integral in (4.48) has no closed form in the formula list.

The letter in `maximumIKey` is the table’s maximum-I mark. It is not a
molality, so the fit window is that printed mark.

## Pitzer

For a 1–1 row, pdf 119:

\[
f^\gamma = -A_\phi \left[
  \frac{\sqrt{I}}{1 + b \sqrt{I}} + \frac{2}{b} \ln(1 + b \sqrt{I})
\right] \qquad (4.62)
\]

with \(b = 1.2\) printed in (4.62) on pdf 99.

\[
B_\pm^\gamma = 2 \beta_0
  + \frac{2 \beta_1}{\alpha_1^2 I}
  \Bigl\{1 - \bigl(1 + \alpha_1 \sqrt{I} - \tfrac{1}{2} \alpha_1^2 I\bigr)
  \exp(-\alpha_1 \sqrt{I})\Bigr\}
  \qquad (4.63)
\]

A 2–2 header adds the β2 term with α2 (4.66). α1 and α2 appear as symbols in
those equations and are not columns in `pitzerBeta`.

\[
C_\pm^\gamma = \tfrac{3}{2} C_\pm^\phi \qquad (4.65)
\]

\[
\begin{aligned}
\ln \gamma_\pm
  &= |z_+ z_-| f^\gamma + m \frac{2 \nu_+ \nu_-}{\nu} B_\pm^\gamma \\
  &\quad + m^2 \frac{2 (\nu_+ \nu_-)^{3/2}}{\nu} C_\pm^\gamma
  \qquad (4.61)
\end{aligned}
\]

\(\nu = \nu_+ + \nu_-\). (4.67) is the shorter writing of the same mean
coefficient. \(\beta_0\), \(\beta_1\), \(\beta_2\), and \(C^\phi\) are the
scaled coefficients from `pitzerBeta`.

Appendix 4.5 stores the temperature slopes. The numbered blocks do not write
the β(T) expression those slopes enter; use the relation printed beside
Appendix 4.5, after undoing `printedTimes10To`.

## Chen

τ(m,ca) is `tauMca` and τ(ca,m) is `tauCam`, both at 298.15 K. The local
compositions use pdf 121, which is the clean printing. Pdf 106’s (4.84) and
(4.85) are a damaged reading of the same numbers.

\[
F_{\mathrm{cm}} = F_{\mathrm{am}} = \exp(-\alpha \tau_{\mathrm{ca},m}),
\qquad
F_{\mathrm{ma}} = F_{\mathrm{mc}} = \exp(-\alpha \tau_{m,\mathrm{ca}}).
\]

\(\alpha\) is the non-randomness factor in (4.70b). It is not a column in
`chenTau`.

On pdf 121 the cation and anion local-composition terms are (4.84) and (4.85).
The cation subscript in the Surya reading of (4.84) is printed f±; the anion
line is f−:

\[
\begin{aligned}
\ln f_\pm^{\mathrm{lc}}
  &= \frac{x_m^2 \tau_{\mathrm{ca},m} F_{\mathrm{cm}}}
          {(x_c F_{\mathrm{cm}} + x_a F_{\mathrm{am}} + x_m)^2} \\
  &\quad - \frac{z_- x_a \tau_{m,\mathrm{ca}} x_m F_{\mathrm{ma}}}
          {(x_c + x_m F_{\mathrm{ma}})^2} \\
  &\quad + \frac{z_- x_m \tau_{m,\mathrm{ca}} F_{\mathrm{mc}}}
          {x_a + x_m F_{\mathrm{mc}}}
    - z_- \tau_{m,\mathrm{ca}} - F_{\mathrm{cm}} \tau_{\mathrm{ca},m}
\end{aligned}
\]

\[
\begin{aligned}
\ln f_-^{\mathrm{lc}}
  &= \frac{x_m^2 \tau_{\mathrm{ca},m} F_{\mathrm{am}}}
          {(x_c F_{\mathrm{cm}} + x_a F_{\mathrm{am}} + x_m)^2} \\
  &\quad - \frac{z_- x_c \tau_{m,\mathrm{ca}} x_m F_{\mathrm{mc}}}
          {(x_a + x_m F_{\mathrm{mc}})^2} \\
  &\quad + \frac{z_- x_m \tau_{m,\mathrm{ca}} F_{\mathrm{ma}}}
          {x_c + x_m F_{\mathrm{ma}}}
    - z_- \tau_{m,\mathrm{ca}} - F_{\mathrm{am}} \tau_{\mathrm{ca},m}
\end{aligned}
\]

The mean is (4.88) on pdf 122:

\[
\ln f_\pm^{\mathrm{lc}}
  = \frac{1}{\nu} \bigl(\nu_+ \ln f_+^{\mathrm{lc}} + \nu_- \ln f_-^{\mathrm{lc}}\bigr).
\]

The long-range piece on a mole-fraction ionic strength \(I_x\) is (4.87). The
sum is (4.69):

\[
\ln f_\pm = \ln f_\pm^{P} + \ln f_\pm^{\mathrm{lc}}.
\]

Molal mean activity follows (4.89), with \(M_s\) the molar mass of the solvent
in g/mol:

\[
\ln \gamma_\pm = \ln f_\pm - \ln(1 + 0.001 M_s \nu m).
\]

## Water activity and a solubility product

For one salt, Meissner water activity is (4.48)–(4.50) above. The mixture
rule (5.31),

\[
\log (a_w)_{\mathrm{mix}}
  = \sum_i \sum_j W_{ij} \log (a_w^\circ)_{ij} + r
\]

is the several-salt extension. A single salt keeps that salt’s term. r is
the remainder printed with (5.31).

Once γ± and a_w are known, the solubility product at a known saturation
molality is (3.13) and, when the solid brings hydration water, (5.55):

\[
K_{\mathrm{sp}}
  = a_c^{\nu_c} a_a^{\nu_a} a_w^{\nu_w}
  = (\gamma_c m_c)^{\nu_c} (\gamma_a m_a)^{\nu_a} a_w^{\nu_w}.
\]

(5.56) packs the same product as
\(K_{\mathrm{sp}} = (Q \gamma_\pm m)^\nu a_w^h\). \(Q\) and \(h\) are the
stoichiometric factors in that equation. (3.15) is the same \(K_{\mathrm{sp}}\)
from \(\Delta G^\circ_{K_{\mathrm{sp}}}\) when that Gibbs energy is known. The
saturation molality itself is not in the parameter files; it comes from a
solubility source. With \(m_{\mathrm{sat}}(T)\) known, \(K_{\mathrm{sp}}(T)\)
follows from the activity model, and the boiling relation already used for
Conde is \(P = a_w(T, m)\, P_{\mathrm{sat,water}}(T)\).

## Code

| Piece | Path |
|---|---|
| Formula list | `python/src/heat_treatment_ocr/zemaitis_formula_list.py` |
| Parameter tables | `python/src/heat_treatment_data/zemaitis_parameter_tables.py` |
| Page map | [`ZEMAITIS_PAGE_MAP.md`](../../scripts/heat-treatment/ZEMAITIS_PAGE_MAP.md) |
| Property chain | [`SOLUTION_PROPERTIES.md`](../SOLUTION_PROPERTIES.md) |
