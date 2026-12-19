# Solubility product from a known saturation molality

**Source:** `Zemaitis1986`, PDF pages 267 and 270–271. The activity coefficient
and, for a hydrate, the water activity come from the single-salt models in
this directory (runtime: compound-data → solution-data).

This is the handbook’s saturation step for a salt that has no Conde
solubility polynomial. It is **not** wired into `SolutionPropertyService` yet
(Conde SLE branches remain the saturation field). It does not read Appendix B.
The Gibbs-energy route, equations (3.9) and (3.15), needs that table, and the
table was not promoted.

## Fix `K_sp` at one known point

PDF page 270, for precipitate \(\mathrm{ca}\cdot h\,\mathrm{H_2O}\):

\[
\begin{aligned}
K_{\mathrm{sp}}
  &= a_c^{\nu_c} a_a^{\nu_a} a_w^{\nu_w} \\
  &= (\gamma_c m_c)^{\nu_c} (\gamma_a m_a)^{\nu_a} a_w^{\nu_w}
  \qquad (5.55)
\end{aligned}
\]

PDF page 271 rewrites that with the mean activity coefficient:

\[
K_{\mathrm{sp}} = (Q \gamma_\pm m)^\nu a_w^h \qquad (5.56)
\]

\[
m_i = \nu_i m.
\]

The algebraic line for \(Q\) on that page is not clean enough to copy. The same
paragraph states the values to use: \(Q = 1\) for a 1–1 salt and for a 2–2
salt, and \(Q = 4^{1/3}\) for a 1–2 or 2–1 salt. For an anhydrous solid the
water term is omitted.

The known input is a saturation molality at a temperature where the chosen
activity model is inside its stored range. Evaluate `γ±` and, if the solid is
a hydrate, `a_w` at that point, and store `K_sp`. The saturation molality is
data (a phase-diagram anchor or a stated experimental molality). It is not
fitted from a verification example.

## Solve at another temperature

Hold that \(K_{\mathrm{sp}}\) and solve (5.56) for \(m\) at the new
temperature, with \(\gamma_\pm(T, m)\) and \(a_w(T, m)\) from the same model.
The book uses Newton’s method. This project finds the same root with `brentq`.
No root inside the model’s concentration range is a refusal, not a guess.

A hydrate keeps \(a_w^h\), so the model must be one that supplies water activity
([WATER_ACTIVITY.md](./WATER_ACTIVITY.md)). Chen supplies `γ±` only, and can
close (5.56) for an anhydrous solid.

The mixed-salt program on PDF pages 270–271 (NaCl with Na₂SO₄, invariant
points, two solids) is not this step. One salt, one precipitate.
