# kCT56 — Carbon-steel thermal conductivity F(C, T)

**Status:** Alternative λ model in `MetalThermalService`  
**ID:** `kCT56`  
**Form:** Chebyshev product \(F(C,T)=\sum_{i=0}^{5}\sum_{j=0}^{6} a_{ij}\,T_i(C_n)\,T_j(T_n)\)  
**Code:** `backend/src/modules/metals/utils/kct56-conductivity.ts`  
**Coefficients:** `backend/src/modules/metals/data/kct56-conductivity.data.ts`  
**Fit scripts:** `tmp/scripts/t_conductivity.py`, `t_conductivity_fit.py`,
`t_conductivity_asm_fit.py`, `t_conductivity_asm_fit_cmn.py`,
`t_conductivity_measured_ls.py`  
**Author:** Pavlo Zakhovalko, 20 November 2026. © 2026

---

## Why

The Metals calculator interpolates a stored \(\lambda(T)\) curve of each grade.
Donor fill copies a neighbour curve onto a sparse grade, so steels with different
carbon contents can share one curve. The requested result was one closed form
\(F(C,T)\) over the carbon-steel field. In a 3D plot of \(\lambda\), \(T\) and
\(C\) that result had to be a surface without peaks.

The first fit used a small \(C\times T\) table (\(C\) 0.1–0.6 %, \(T\) 0–800 °C)
and stayed under 1 % relative error on those 45 points. kCT56 is the later ASM
fit: one continuous surface over the shipped domain of the measured carbon-steel
set.

---

## Domain

| Variable | Symbol | Range | Unit |
|----------|--------|-------|------|
| Carbon | \(C\) | 0.05 – 1.10 | wt% |
| Temperature | \(T\) | 0 – 815 | °C |

Inputs outside the domain are rejected (no extrapolation).

Normalization to Chebyshev argument \(x\in[-1,1]\):

\[
x = 2\frac{v-v_{\min}}{v_{\max}-v_{\min}}-1
\]

---

## Formula

\[
F(C,T)=\sum_{i=0}^{5}\sum_{j=0}^{6} a_{ij}\,T_i(C_n)\,T_j(T_n)
\]

Chebyshev polynomials of the first kind:

\[
T_0(x)=1,\qquad T_1(x)=x,\qquad T_n(x)=2x\,T_{n-1}(x)-T_{n-2}(x)
\]

---

## Coefficients

\(a_{ij}\) multiplies \(T_i(C_n)\,T_j(T_n)\). The table lists all 42
coefficients, rounded to 4 decimal places. The runtime uses the full stored
values in `backend/src/modules/metals/data/kct56-conductivity.data.ts`
(`coef[i·7 + j]`). Rows are \(i=0\ldots5\); columns are \(j=0\ldots6\).

| \(i\backslash j\) | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 40.0039 | -14.0234 | -0.8101 | -0.1551 | -0.1981 | 0.0688 | 0.0462 |
| 1 | -2.9537 | 1.0372 | 0.9640 | -0.7100 | 0.1690 | 0.1173 | -0.0120 |
| 2 | 1.2534 | -0.7896 | 0.7984 | -0.3996 | 0.0841 | 0.0754 | -0.0471 |
| 3 | -0.3494 | 0.3768 | -0.4306 | -0.1244 | 0.0786 | -0.1162 | 0.0494 |
| 4 | 0.4506 | -0.7454 | 0.3331 | 0.1434 | 0.0049 | 0.0280 | -0.0310 |
| 5 | -0.2532 | 0.5164 | -0.3937 | 0.1830 | -0.1031 | -0.0133 | 0.0296 |

---

## How the shipped set was chosen

The shipped model is \(F(C,T)\) on the recommended A+B measured set.
W1 is the only full high-carbon curve to 815 °C. Its points enter the fit
with weight \(\times 3\).

## Rejected variants

| Variant | Reason |
|---------|--------|
| Wyczółkowski paper polynomial in \(C\) and \(T\) | Relative error on the published table was too large for the requested closed form. |
| Table-1 Chebyshev fit on \(C\) 0.1–0.6 %, \(T\) 0–800 °C | The 45-point table is too small. It overfits and is not the measured ASM set. Table 1 also rises from 0.5 to 0.6 %C. |
| Processed alloy curves, including donor fills | Donor fill copies one \(\lambda(T)\) onto several carbon contents. Grades such as 1080 and 1095 then share the 1078 curve. |
| Unrestricted \(F(C,\mathrm{Mn},T)\) | Changing Mn remade the \(\lambda(T)\) shape. That surface is unphysical. |
| Restricted Mn×T (level and tilt only) | The shape stayed stable, but Mn was still a free input. |
| Mn as a model input | Matched \((C,T)\) cells of the measured 10xx set showed Mn SNR \(\ll 1\). The Mn correction is about 1 % and is not identifiable. |
| CT-only fit on every measured 10xx point | Maximum relative error was about 12.6 %, mostly from sparse 1010 at 100 °C. Past 1078 the high-\(C\) high-\(T\) curve rose above the austenite band. |
| Synthetic \(C=0.95\) anchors | Same-\(T\) extrapolation in \(C\) brought \(\lambda(0.95,800)\) near 24 W/(m·K), but the points were not measured. |
| Synthetic 1010 curve | A filled 1010 series is not a measured curve. |
| NIST Shelton S1, 0.83 %C | Five points from 100 to 500 °C. The series sits outside the recommended A+B set. |
| Lienhard textbook 1.0 and 1.5 %C | \(\lambda(800)\approx 29\) W/(m·K), while ASM and W1 sit near 24. |
| Honda–Simidu 1917 | The numeric table was not recovered. |
| Mid-carbon 10xx with 1–3 points; 15xx; 11xx; alloy and alloyed tool steels | Sparse points, high Mn, free-cutting, or alloy steels. They do not describe the plain carbon-steel surface. |
| Temperatures above 815 °C | ASM curves rise again after the phase change. The shipped domain ends at 815 °C. |

---

## Training data (recommended A+B)

Measured ASM points only (no donor fills, no synthetic anchors):

| Priority | Grades | Role |
|----------|--------|------|
| A (full / near-full curves) | 1008, 1025, 1042, 1078, **W1** | Shape vs \(T\) |
| B (high-C sparse) | 1060, 1064, 1070, 1080, 1086, 1095 | Extend \(C\) domain |

W1 composition from `aisi-w1.json` (C=1.10, Mn=0.25); λ from
`tools_steel_thermal_conductivity.json` (ASM HB Vol.1 Table 12).

Mn is **not** a model input. After the filter: 55 recommended 10xx
points with \(T\le 815\) °C + 6 W1 = 61 unique points.

---

## Objective

Penalized absolute LS:

\[
\min_a \;\lVert F-k\rVert_2^2
+ w_{\mathrm{mono}}\sum w_{\mathrm{edge}}(C)\,\max(\partial F/\partial T,0)^2
+ w_{\mathrm{smooth}}\sum w_{\mathrm{edge}}(C)\,(\Delta_T^2 F)^2
+ w_{\mathrm{flatHT}}\sum_{C\ge0.7,\,T\ge650}(\partial F/\partial C)^2
+ w_{\mathrm{ridge}}\lVert a\rVert_2^2
\]

Defaults: \(w_{\mathrm{mono}}=200\), \(w_{\mathrm{smooth}}=1\), \(w_{\mathrm{flatHT}}=50\), \(w_{\mathrm{ridge}}=10^{-3}\).

The mono penalty stops \(\lambda\) from rising with temperature. The high-T
\(C\)-flatness penalty encodes the observation that carbon steels approach a
common austenite \(\lambda \approx 24\)–\(26\) W/(m·K) near 800 °C.

---

## Fit metrics (unique points)

| Metric | Value |
|--------|------:|
| Unique points | 61 |
| max \|rel\| | 5.28 % |
| mean \|rel\| | ~1.0 % |
| Worst point | 1008 annealed @ 20 °C |
| λ(C≥0.78, 800 °C) | ≈ 24.7 W/(m·K) |

Check points of the shipped coefficients:

| \(C\) [wt%] | \(T\) [°C] | \(\lambda\) [W/(m·K)] |
|------------:|-----------:|----------------------:|
| 0.05 | 0 | 62.158 |
| 0.25 | 100 | 50.697 |
| 0.435 | 400 | 41.487 |
| 0.785 | 800 | 24.739 |
| 1.10 | 815 | 24.152 |

---

## Surface

During the fit the correlation was drawn as a 3D surface \(F(C,T)\). Data
points use the same \(\lambda\) colour scale as the surface. Conductivity
falls as temperature rises and as carbon rises, then the grades approach one
austenite band. The surface stays smooth.

![kCT56 surface of carbon-steel thermal conductivity against carbon and temperature, with measured data points](../../images/kct56-carbon-steel-surface.png)

kCT56 surface \(F(C,T)\). Axes: carbon \(C\), temperature \(T\) and conductivity \(\lambda\). Data points use the same \(\lambda\) colour scale.

![kCT56 curves and ASM thermal-conductivity points of carbon steels](../../images/kct56-carbon-steel.png)

kCT56 curves and ASM points for 1008, 1025, 1042, 1078 and W1. Open circles are measured values.

---

## Runtime API

```
GET /api/v1/metals/thermal-properties?material=sae-1025&T_K=373.15&lambdaModel=kCT56
```

Uses alloy `composition.C`. Default `lambdaModel=table` keeps poly / cubic-spline behaviour.

---

## References (data sources)

- ASM Handbook Vol. 1 — carbon & low-alloy steel thermal conductivity tables
- ASM Handbook Vol. 1 Table 12 — tool-steel thermal conductivity (W1)
- Processed compositions: `shared/processed/metal-data/alloys/steel/carbon/`, `…/tool/aisi-w1.json`
