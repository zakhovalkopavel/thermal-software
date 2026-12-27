# CH07 Appendix C — Cylinder Correlations

**Back:** [CH07_DIMENSIONLESS_NUMBERS.md](CH07_DIMENSIONLESS_NUMBERS.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Whitaker1972`, `RohsenowHartnettCho1998`

Optional Raithby–Hollands cylinder keys are in [CH07_APPENDIX_NATURAL_ROHSENOW.md](CH07_APPENDIX_NATURAL_ROHSENOW.md). Horizontal-cylinder Auto stays Morgan.

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

Covers `FlowGeometry` values: `CYLINDER_CROSSFLOW`, `ELLIPTICAL_CYLINDER`,
`HORIZONTAL_CYLINDER`, `CONCENTRIC_CYLINDERS`.

---

## CYLINDER_CROSSFLOW — forced convection

\(D\) = outer diameter. Properties at film temperature.

### Film temperature
*[Incropera2011, p. 436, eq. 7.2]*

$$T_f = \frac{T_\infty + T_s}{2}$$

| Correlation | Validity | Source |
|---|---|---|
| `churchill_bernstein` *(default)* | all Re, Re·Pr ≥ 0.2 | Churchill–Bernstein, `Incropera2011` (7.54) |
| `hilpert` | 0.4 ≤ Re ≤ 4×10⁵, Pr ≥ 0.7 | Hilpert, `Incropera2011` (7.52), Table 7.2 |
| `whitaker_cylinder` | 1 ≤ Re ≤ 1×10⁵ | `Whitaker1972` (34) |

**Default:** `churchill_bernstein`.

### Hilpert Nusselt number — Hilpert
*[Incropera2011, p. 458, eq. 7.52]*

$$\mathrm{Nu} = C\,\mathrm{Re}_D^{m}\,\mathrm{Pr}^{1/3}$$

### Hilpert constants
*[Incropera2011, p. 458, eq. Table 7.2]*

| Re_D | C | m |
|---|---|---|
| 0.4–4 | 0.989 | 0.330 |
| 4–40 | 0.911 | 0.385 |
| 40–4000 | 0.683 | 0.466 |
| 4000–40000 | 0.193 | 0.618 |
| 40000–400000 | 0.027 | 0.805 |

### Churchill–Bernstein Nusselt number — Churchill, Bernstein
*[Incropera2011, p. 458, eq. 7.54]*

$$\mathrm{Nu}_D = 0.3 + \frac{0.62\,\mathrm{Re}_D^{1/2}\,\mathrm{Pr}^{1/3}}{\left[1+(0.4/\mathrm{Pr})^{2/3}\right]^{1/4}}\left[1+\left(\frac{\mathrm{Re}_D}{282000}\right)^{5/8}\right]^{4/5}$$

---

## ELLIPTICAL_CYLINDER — forced convection

Same form as (7.52), with \(C\) and \(m\) from Table 7.3. Characteristic length is the dimension named in that table.

### Noncircular-cylinder Nusselt number — Hilpert form
*[Incropera2011, p. 458, eq. 7.52]*

$$\mathrm{Nu} = C\,\mathrm{Re}_a^{m}\,\mathrm{Pr}^{1/3}$$

### Noncircular-cylinder constants
*[Incropera2011, p. 459, eq. Table 7.3]*

| Geometry | Re_D | C | m |
|---|---|---|---|
| Square, face-on | 6000–60000 | 0.304 | 0.59 |
| Square, diamond | 5000–60000 | 0.158 | 0.66 |
| Hexagon | 5200–20400 | 0.164 | 0.638 |
| Hexagon | 20400–105000 | 0.039 | 0.78 |
| Hexagon, alternate orientation | 4500–90700 | 0.150 | 0.638 |
| Thin plate, front | 10000–50000 | 0.667 | — |
| Thin plate, back | 7000–80000 | 0.191 | — |

---

## HORIZONTAL_CYLINDER — natural convection

\(D\) = diameter.

| Correlation | Validity | Source |
|---|---|---|
| `morgan` *(default)* | 10⁻¹⁰ ≤ Ra ≤ 10¹² | Morgan, `Incropera2011` (9.33), Table 9.1 |
| `churchill_chu_horizontal` | 10⁻⁵ ≤ Ra ≤ 10¹², all Pr | Churchill–Chu, `Incropera2011` (9.34) |

### Morgan Nusselt number — Morgan
*[Incropera2011, p. 613, eq. 9.33]*

$$\mathrm{Nu} = C\,\mathrm{Ra}_D^{n}$$

### Morgan range table
*[Incropera2011, p. 613, eq. Table 9.1]*

| Ra_D | C | n |
|---|---|---|
| 10⁻¹⁰–10⁻² | 0.675 | 0.058 |
| 10⁻²–10² | 1.02 | 0.148 |
| 10²–10⁴ | 0.850 | 0.188 |
| 10⁴–10⁷ | 0.480 | 0.250 |
| 10⁷–10¹² | 0.125 | 0.333 |

### Churchill–Chu horizontal-cylinder Nusselt number — Churchill, Chu
*[Incropera2011, p. 613, eq. 9.34]*

$$\mathrm{Nu}_D = \left[0.60 + \frac{0.387\,\mathrm{Ra}_D^{1/6}}{\left[1+(0.559/\mathrm{Pr})^{9/16}\right]^{8/27}}\right]^{2}$$

| Coefficient | Vertical plate (9.26) | Horizontal cylinder (9.34) |
|---|---|---|
| Outer bracket constant | 0.825 | 0.60 |
| Pr-group constant | 0.492 | 0.559 |

---

## CONCENTRIC_CYLINDERS — natural convection

Source for this block: Raithby–Hollands, `Incropera2011`, p. 625.

### Heat rate — Raithby, Hollands
*[Incropera2011, p. 625, eq. 9.58]*

$$q = \frac{2\pi L k_{\mathrm{eff}}(T_i-T_o)}{\ln(r_o/r_i)}$$

### Effective conductivity — Raithby, Hollands
*[Incropera2011, p. 625, eq. 9.59]*

$$\frac{k_{\mathrm{eff}}}{k} = 0.386\left(\frac{\mathrm{Pr}}{0.861+\mathrm{Pr}}\right)^{1/4}\mathrm{Ra}_c^{1/4}$$

### Characteristic length — Raithby, Hollands
*[Incropera2011, p. 625, eq. 9.60]*

$$L_c = \frac{2[\ln(r_o/r_i)]^{4/3}}{(r_i^{-3/5}+r_o^{-3/5})^{5/3}}$$

### Rayleigh number
*[Incropera2011, p. 605, eq. 9.25 with \(L=L_c\)]*

$$\mathrm{Ra}_c = \frac{g\beta\Delta T\,L_c^{3}}{\nu\alpha}$$

Properties at \(T_m = (T_i + T_o)/2\). Validity: \(0.7 \le \mathrm{Pr} \le 6000\), \(\mathrm{Ra}_c \le 10^7\).
If (9.59) predicts \(k_{\mathrm{eff}}/k < 1\), use \(k_{\mathrm{eff}} = k\).

**`CorrelationName`:** `'raithby_hollands_cylinders'`

---

## §W3 — Whitaker cylinder in crossflow

### Whitaker cylinder Nusselt number — Whitaker
*[Whitaker1972, p. 365, eq. 34]*

$$N_{\mathrm{Nu}} = (0.4\,N_{\mathrm{Re}}^{1/2} + 0.06\,N_{\mathrm{Re}}^{2/3})\,N_{\mathrm{Pr}}^{0.4}\,(\mu_b/\mu_0)^{1/4}$$

**`CorrelationName`:** `'whitaker_cylinder'`  **`FlowGeometry`:** `CYLINDER_CROSSFLOW`

---

## CONE_CROSSFLOW

VDI 2010 F ends at F5, printed pp. 685–690, heating appliances. Profiled cylinders are G6, printed pp. 723–724. Cone Nu stays unsourced. Code still implements `cone_yuge`.
