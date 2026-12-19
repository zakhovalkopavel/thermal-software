# Bromley activity for one salt

**Source:** `Zemaitis1986`, PDF pages 89–90, 116–117 (summary), 155 (the
temperature comparison the book actually ran), 625 (osmotic coefficient).
Parameters: `property` `bromleyB` and `bromleyIon`.

`BromleyActivity` evaluates γ± (4.44), φ (5.51), and a_w via (2.30).
Temperature off 25 °C uses Meissner (4.94). Coefficients load from
compound-data → solution-data (`SolutionDataStore`). The property endpoint
exposes γ± and uses this a_w when Conde is absent.

## Coefficients

`B` and `σ` are the salt-table values, valid at 25 °C (the table caption on
PDF page 195). `log` in this chapter is the common logarithm.

Use a row only when `validRange.concentrationMax` is a real ionic-strength
limit. A one-salt OCR line with no column heading is stored with maximum 0
and `auxiliaries.ionicStrengthLimit` set to the refusal note. Those rows are
not evaluated. CaCl₂, MgCl₂, the carbonates and Ca(NO₃)₂ are in that set.
NaCl and KCl are not: their line carries both columns, and the limit is
6 mol/kg.

There is no Bromley row for the nitrite salts.

## Activity at 25 °C

PDF page 116, equation (4.44). This is the summary card. It keeps the minus
on the Debye–Hückel term that equation (4.41) has on PDF page 89. The Surya
line of (4.44) on PDF page 90 drops that minus.

\[
\begin{aligned}
\log \gamma_\pm
  &= - A |z_+ z_-| \frac{\sqrt{I}}{1 + \sqrt{I}} \\
  &\quad + (0.06 + 0.6 B) |z_+ z_-|
    \frac{I}{\bigl(1 + 1.5\, I / |z_+ z_-|\bigr)^2}
    + B I.
\end{aligned}
\]

\[
I = \tfrac{1}{2} \sum_i m_i z_i^2 \qquad (4.27)
\]

\[
a = 1.5 / |z_+ z_-| \qquad (4.42)
\]

`C` in the longer expression (4.41) is set to 0. PDF page 90: equation (4.44)
is sound for strong electrolytes up to ionic strength 6, and the error grows
if it is pushed past the fitted limit. The stored maximum is the limit that
is enforced, including when it is lower than 6.

Equation (4.31) on PDF page 116 writes

\[
A = \frac{1}{2.303} \left(\frac{e}{\sqrt{kT}}\right)^3
  \sqrt{\frac{2\pi d_0 N_A}{1000}}.
\]

The dielectric constant is not in that OCR line. Pitzer’s (4.64) does contain
it. Confirm (4.31) on the page image before coding `A`.

## Ion sum

Equation (4.45), PDF page 90:

\[
B = B_+ + B_- + \delta_+ \delta_-.
\]

`B` and `δ` are the `bromleyIon` rows. PDF page 90 limits this sum to strong
electrolytes that dissociate completely. It is a poor description of sulfuric
acid, bivalent metal sulfates, and the zinc and cadmium halides, and it is
uneven for nitrates. Prefer the salt-table `B` when that row exists. The ion
sum is only the fallback for a strong 1–1 salt with no salt row.

## Temperature

Equations (4.90) and (4.91) need further coefficients. Those coefficients are
not stored, so those regressions are not used.

The comparison on PDF page 155 moves a 25 °C Bromley activity with Meissner’s
equation (4.94):

1. `γ±` at 25 °C from (4.44) at the ionic strength of interest.
2. \(\Gamma(25^\circ\mathrm{C}) = \gamma_\pm^{1/|z_+ z_-|}\), equation (4.45) in the Meissner chapter.
3. `Γ(t)` from (4.94) and (4.94a). The form is
   [MEISSNER.md](./MEISSNER.md). Pages 110, 116 and 118 agree. The comparison
   page 155 writes the exponent of the reference term as `−0.92`; that
   transcription is not the one used here.
4. \(\log \gamma(t) = |z_+ z_-| \log \Gamma(t)\).

## Osmotic coefficient

PDF page 625, equation (5.51), gives `φ` for one electrolyte from the same `B`:

\[
\begin{aligned}
\phi = 1 - 2.303 \Bigg[
  &\frac{A |z_i z_j|}{I}
    \left(1 + \sqrt{I} - \frac{1}{1+\sqrt{I}} - 2\ln(1+\sqrt{I})\right) \\
  &- \frac{(0.06 + 0.6 B)\,|z_i z_j|}{a}
    \left(
      \frac{1 + 2 a I}{(1 + a I)^2}
      - \frac{\ln(1 + a I)}{a I}
    \right)
  - \tfrac{1}{2} B I
\Bigg].
\end{aligned}
\]

\(a = 1.5 / |z_i z_j|\). Water activity from this \(\phi\) is
[WATER_ACTIVITY.md](./WATER_ACTIVITY.md). The surrounding page is a mixed
HCl / HClO example; the `φᵢⱼ` expression itself is for one salt.
