# Mikheev thermal-entry factor \(\varepsilon_l\)

**Back:** [HTC_00_REGIMES_OVERVIEW.md](HTC_00_REGIMES_OVERVIEW.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `Mikheev1977`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. The closed form below is a fit of the printed table, not a printed Mikheev equation.

Code: `mikheevEpsilonL` in `backend/src/modules/thermodynamics/utils/mikheev-epsilon-l.util.ts`. `pipeDuctNu.calculateEpsilon` calls the same function. Coefficients: `MIKHEEV_EPSILON_L`.

### Mikheev thermal-entry factor — Mikheev
*[Mikheev1977, p. 90, eq. Table 3-1]*

| \(\mathrm{Re}_{d\mathrm{ж}}\) | \(l/d=1\) | 2 | 5 | 10 | 15 | 20 | 30 | 40 | 50 |
|---|---|---|---|---|---|---|---|---|---|
| \(1\cdot 10^4\) | 1.65 | 1.50 | 1.34 | 1.23 | 1.17 | 1.13 | 1.07 | 1.03 | 1 |
| \(2\cdot 10^4\) | 1.51 | 1.40 | 1.27 | 1.18 | 1.13 | 1.10 | 1.05 | 1.02 | 1 |
| \(5\cdot 10^4\) | 1.34 | 1.27 | 1.18 | 1.13 | 1.10 | 1.08 | 1.04 | 1.02 | 1 |
| \(1\cdot 10^5\) | 1.28 | 1.22 | 1.15 | 1.10 | 1.08 | 1.06 | 1.03 | 1.02 | 1 |
| \(1\cdot 10^6\) | 1.14 | 1.11 | 1.08 | 1.05 | 1.04 | 1.03 | 1.02 | 1.01 | 1 |

If \(l/d>50\), the same page prints \(\varepsilon_l=1\).

### Closed fit of Table 3-1

\[
\varepsilon_l=1+17.2\,\mathrm{Re}^{-0.354}\,(l/d)^{-0.337}\left(1-\frac{l/d}{50}\right)^{1.19}
\]

for \(1\le l/d<50\). For \(l/d\ge 50\), \(\varepsilon_l=1\). For \(0<l/d<1\), the fit uses \(l/d=1\). For non-positive \(\mathrm{Re}\) or \(l/d\), \(\varepsilon_l=1\).

Fit window: \(\mathrm{Re}=10^4\div 10^6\), the printed Table 3-1 rows. Against the 45 printed cells, max \(\lvert\Delta\rvert=0.025\). The fit returns exactly \(1\) at \(l/d=50\).

This approximation is used by `pipeDuctNu.mikheev`. Default pipe Nu stays Gnielinski.
