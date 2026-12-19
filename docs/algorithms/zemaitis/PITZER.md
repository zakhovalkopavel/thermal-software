# Pitzer activity for one salt

**Source:** `Zemaitis1986`, PDF pages 99–100 and 119 (summary), 113 (temperature),
266 (osmotic coefficient). Parameters: `property` `pitzerBeta` and
`pitzerBetaDerivative`.

`PitzerActivity` evaluates γ± from (4.67) and 1–1 φ / a_w from (5.53)/(2.30).
A_φ is a caller input (Chen (4.100) at the request temperature in the
property service). Appendix 4.5 slopes shift β and C^φ off 25 °C.
Osmotic coefficient for 2–1 (and higher) stays refused until the scaled-column
check is done. Coefficients load from compound-data → solution-data.
LiCl/CaCl₂ keep Conde as primary a_w. Pitzer supplies γ± on
`meanIonicActivityCoefficient`. For salts without Conde, Pitzer a_w is the
water-activity method behind `waterActivity`.

## Coefficients

Use the printed column values. PDF page 100 says the Appendix 4.4 columns
already include the stoichiometric coefficients: unity for a 1–1 salt, and
4/3 on β for a 2–1 salt. Do not divide a stored β or Cφ by 4/3. The column
header is `auxiliaries.columnHeader`.

Missing cells were omitted. A quality letter is `auxiliaries.sigmaQuality`,
not a coefficient. `validRange.concentrationMax` is the printed maximum
molality, in mol/kg. Above it the value is refused. PDF page 100 says the
error grows past that maximum.

\(b = 1.2\) for every solute. For 1–1, 2–1, 1–2, 3–1, 4–1 and 5–1 salts,
\(\alpha = 2.0\). For a 2–2 salt, \(\alpha_1 = 1.4\) and \(\alpha_2 = 12\), and the second virial
term uses `β₂` when that coefficient is present (equation (4.66), PDF page 99).

## Activity at the table temperature

Ionic strength of one strong electrolyte:

\[
I = \tfrac{1}{2} \sum_i m_i z_i^2.
\]

PDF page 119 writes the working activity coefficient as equation (4.67):

\[
\ln \gamma_\pm = |z_+ z_-| f^\gamma + m B^\gamma_\pm + m^2 C^\gamma_\pm.
\]

with equation (4.62):

\[
f^\gamma = -A_\phi \left[
  \frac{\sqrt{I}}{1 + b \sqrt{I}} + \frac{2}{b} \ln(1 + b \sqrt{I})
\right].
\]

and equation (4.63):

\[
B^\gamma_\pm = 2 \beta_0
  + \frac{2 \beta_1}{\alpha^2 I}
  \Bigl\{1 - \bigl(1 + \alpha \sqrt{I} - \tfrac{1}{2} \alpha^2 I\bigr)
  \exp(-\alpha \sqrt{I})\Bigr\}.
\]

Equation (4.65): \(C^\gamma_\pm = \tfrac{3}{2} C^\phi\). The stored coefficient is \(C^\phi\). The 3/2 is
this relation. It is not the 4/3 already baked into a 2–1 column.

`Aφ` is equation (4.64) on PDF page 99. The summary card on PDF page 119 drops
the square root on `DkT`. The form to use is the page 99 expression, which
PDF page 122 repeats:

\[
A_\phi = \frac{1}{3} \left(\frac{e}{\sqrt{DkT}}\right)^3
  \sqrt{\frac{2\pi d_0 N_A}{1000}}.
\]

`log` in the Bromley and Meissner chapters is the common logarithm. This
chapter uses `ln`.

## Temperature

PDF page 113: the Appendix 4.4 parameters are the 25 °C values. Appendix 4.5
was built for molal enthalpies. Pitzer also allows those derivatives to move
β₀, β₁, β₂ and Cφ off 25 °C when the temperature change is not too great.
For a 1–1 salt the derivatives are of order 10⁻³, so ten or twenty degrees
move β very little. The page gives no sharper cutoff.

The stored derivative is the printed column entry. `auxiliaries.printedTimes10To`
is the power of ten in that column’s header. Divide by that power, then

\[
\beta(T) = \beta(25^\circ\mathrm{C}) + \frac{\mathrm{d}\beta}{\mathrm{d}T}\,(T - 298.15\,\mathrm{K}).
\]

and the same for Cφ. Refuse the shift outside the derivative row’s own
maximum molality. For CaCl₂ and MgCl₂ that maximum is 0.1 mol/kg. Do not use
this shift in place of Conde for those two salts.

Equation (4.97), cited for NaCl on PDF page 120, is not in the Surya dumps.
Equation (4.99) is printed there with constants U₁…U₉, and the same page says
the earlier dielectric remains the one for Appendices 4.4 and 4.5.

## Osmotic coefficient

PDF page 266, equation (5.53), for one salt:

\[
\phi - 1
  = |z_c z_a| f^\phi
  + m \frac{2 \nu_c \nu_a}{\nu} B^\phi
  + m^2 \frac{2 (\nu_c \nu_a)^{3/2}}{\nu} C^\phi.
\]

\[
f^\phi = -A_\phi \frac{\sqrt{I}}{1 + 1.2 \sqrt{I}},
\qquad
B^\phi = \beta_0 + \beta_1 \exp(-\alpha_1 \sqrt{I}) + \beta_2 \exp(-\alpha_2 \sqrt{I}).
\]

\(\alpha_2 = 0\) when the salt is not 2–2. Water activity from this \(\phi\) is
[WATER_ACTIVITY.md](./WATER_ACTIVITY.md).

For a 1–1 salt the factor `2 ν_c ν_a / ν` is 1, which matches PDF page 100.
For a 2–1 salt the activity equation (4.67) already uses the scaled printed
β, with no further 4/3. Equation (5.53) still shows that factor in front of
`Bφ`. Putting the printed β into (5.53) and multiplying by 4/3 applies the
factor twice. The 1–1 osmotic coefficient is the pair to implement. A 2–1
Pitzer water activity waits until one printed water activity has been
compared with both choices.
