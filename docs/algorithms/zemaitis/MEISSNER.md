# Meissner reduced activity for one salt

**Source:** `Zemaitis1986`, PDF pages 92–93, 110, and 118 (summary). Parameters:
`property` `meissnerQ`.

`MeissnerActivity` evaluates Γ° / γ± from (4.46) and q(t) from (4.96).
Bromley’s temperature step uses (4.94) via `shiftReducedActivity`.
`meanActivityForSolute` stays refused while `concentrationMax` is 0.
The Gibbs–Duhem a_w integral has no closed form and is not evaluated.
Coefficients load from compound-data → solution-data; γ± feeds the property
endpoint when earlier models (Pitzer/Bromley) are unavailable.

## Coefficients

The stored number is `q`. The following letter (`a`, `b`, `c`, `d`, `u`) is
`auxiliaries.maximumIKey`. The mapped pages title that column “maximum I” and
do not print the molality each letter stands for. The letter is not converted
to a concentration. `validRange.concentrationMax` is 0, so a call is refused
until a molality bound is taken from a page that prints it.

Nitrites and the carbonates have no Meissner row.

`log` in this chapter is the common logarithm.

## Reduced activity at 25 °C

PDF page 118, equations (4.46)–(4.46c):

\[
\Gamma^\circ = \bigl\{1 + B (1 + 0.1 I)^q - B\bigr\} \Gamma^*
\]

\[
B = 0.75 - 0.065 q
\]

\[
\log \Gamma^* = -0.5107 \frac{\sqrt{I}}{1 + C \sqrt{I}}
\]

\[
C = 1 + 0.055 q \exp(-0.023 I^3)
\]

Equation (4.45):

\[
\Gamma^\circ = \gamma_\pm^{1/|z_+ z_-|}.
\]

\(I = \tfrac12 \sum_i m_i z_i^2\). These equations trace the isothermal curves of the book’s
Figure 4.6. They are for a pure electrolyte.

## Temperature

PDF page 110 presents equation (4.96) as the later improvement, and PDF page
118 repeats it as the way to move `q` off 25 °C. It applies at any ionic
strength:

\[
q(t) = q(25^\circ\mathrm{C})
  \left[1 - \frac{0.0027\,(t - 25)}{|z_+ z_-|}\right].
\]

\(t\) is in °C. Rebuild \(\Gamma\) from (4.46) with \(q(t)\).

Equation (4.94) is the other temperature relation, used when what is known is
`Γ` at 25 °C rather than a shift of `q`. PDF pages 110 and 118:

\[
\begin{aligned}
\log \Gamma(t)
  &= (1.125 - 0.005\, t)\, \log \Gamma(25^\circ\mathrm{C}) \\
  &\quad - (0.125 - 0.005\, t)\, \log \Gamma_{\mathrm{ref}}.
\end{aligned}
\]

\[
\log \Gamma_{\mathrm{ref}}
  = -0.41 \frac{\sqrt{I}}{1 + \sqrt{I}} + 0.039\, I^{0.92}.
\]

\(\Gamma_{\mathrm{ref}}\) is the reduced activity at 25 °C for \(q = 1.7\). Equation (4.93) is
only for ionic strength 10 and is not the general rule. The older slope
(4.95) is superseded by (4.96) on the same page.

The Surya line of (4.94a) on the comparison page 155 writes `I^(−0.92)`.
Pages 110, 116 and 118 write the positive power. The positive power is the
one used here.

## Water activity

PDF page 93 defines

\[
a_w^\circ
  = \frac{\text{vapour pressure of water over the solution}}
         {\text{vapour pressure of pure water}}
  \qquad (4.47)
\]

and gives the Gibbs–Duhem integral. The working form is equation (5.52)
on PDF page 265, which starts the integral at 1 (the reduced activity at
infinite dilution):

\[
-55.51 \log a_w^\circ
  = \frac{2 I}{|z_+ z_-|}
  + 2 \int_1^{\Gamma^\circ} I \,\mathrm{d}(\ln \Gamma^\circ).
\]

Equation (4.48) on PDF page 93 is the same relation. Its Surya line writes the
lower limit as 0. No closed form is printed. The integral is the Meissner
route to `a_w`.
Equation (4.50) is the direct route once an osmotic coefficient is known:

\[
\begin{aligned}
\log a_w^\circ
  &= - \frac{\phi \sum_i \nu_i m_i}{55.51 \times 2.303} \\
  &= - \frac{\phi I}{55.51 \times 2.303\, |z_+ z_-|}.
\end{aligned}
\]

The constant 55.51 belongs to these two equations. The density chapter uses
55.508 in a different derivation and is not substituted here.

Equation (4.49) estimates a higher-charge water activity from the 1–1 family
of curves on Figure 4.6. It is a graphical estimate. The integral (4.48) is
the equation the calculation uses.
