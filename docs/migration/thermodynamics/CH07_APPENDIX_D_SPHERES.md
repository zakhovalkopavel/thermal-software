# CH07 Appendix D — Sphere Correlations

**Back:** [CH07_DIMENSIONLESS_NUMBERS.md](CH07_DIMENSIONLESS_NUMBERS.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Whitaker1972`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

Covers `FlowGeometry` values: `SPHERE_FORCED`, `SPHERE_NATURAL`, `CONCENTRIC_SPHERES`.

---

## SPHERE_FORCED — forced convection

| Correlation | Validity | Source |
|---|---|---|
| `sphere_ranz_marshall` *(default)* | falling drop; any Re, any Pr | Ranz–Marshall, `Incropera2011` (7.57) |
| `whitaker_sphere` | 3.5 ≤ Re ≤ 7.6×10⁴, 0.71 ≤ Pr ≤ 380 | Whitaker, `Incropera2011` (7.56); `Whitaker1972` (33) |

### Ranz–Marshall Nusselt number
*[Incropera2011, p. 465, eq. 7.57]*

$$\mathrm{Nu} = 2 + 0.6\,\mathrm{Re}^{0.5}\,\mathrm{Pr}^{1/3}$$

### Whitaker sphere Nusselt number
*[Whitaker1972, p. 365, eq. 33], [Incropera2011, p. 465, eq. 7.56]*

$$\mathrm{Nu} = 2 + (0.4\,\mathrm{Re}^{0.5} + 0.06\,\mathrm{Re}^{2/3})\,\mathrm{Pr}^{0.4}\left(\frac{\mu}{\mu_s}\right)^{0.25}$$

`whitaker_sphere` is the named alternative via `preferredCorrelation`.

---

## SPHERE_NATURAL — natural convection

| Correlation | Validity | Source |
|---|---|---|
| `churchill_sphere_natural` *(only option)* | Ra ≤ 10¹¹, Pr ≥ 0.7 | Churchill, `Incropera2011` (9.35) |

### Churchill sphere Nusselt number
*[Incropera2011, p. 617, eq. 9.35]*

$$\mathrm{Nu} = 2 + \frac{0.589\,\mathrm{Ra}_D^{1/4}}{\left[1+(0.469/\mathrm{Pr})^{9/16}\right]^{4/9}}$$

The "2" is the pure-conduction limit (Nu → 2 as Ra → 0). The Pr-group constant 0.469 is distinct from 0.492 (vertical plate) and 0.559 (horizontal cylinder).

**`CorrelationName`:** `'churchill_sphere_natural'`  **`FlowGeometry`:** `SPHERE_NATURAL`

---

## CONCENTRIC_SPHERES — natural convection

### Heat rate — Raithby, Hollands
*[Incropera2011, p. 625, eq. 9.61]*

$$q = \frac{4\pi k_{\mathrm{eff}}\Delta T}{1/r_i - 1/r_o}$$

### Effective conductivity — Raithby, Hollands
*[Incropera2011, p. 625, eq. 9.62]*

$$\frac{k_{\mathrm{eff}}}{k} = 0.74\left(\frac{\mathrm{Pr}}{0.861+\mathrm{Pr}}\right)^{1/4}\mathrm{Ra}_s^{1/4}$$

### Characteristic length — Raithby, Hollands
*[Incropera2011, p. 626, eq. 9.63]*

$$L_s = \frac{(1/r_i - 1/r_o)^{4/3}}{2^{1/3}(r_i^{-7/5}+r_o^{-7/5})^{5/3}}$$

### Rayleigh number
*[Incropera2011, p. 605, eq. 9.25]*

$$\mathrm{Ra}_s = \frac{g\beta\Delta T\,L_s^{3}}{\nu\alpha}$$

Properties at \(T_m = (T_i + T_o)/2\). Validity: \(0.7 \lesssim \mathrm{Pr} \lesssim 4000\), \(\mathrm{Ra}_s \lesssim 10^4\).
If (9.62) predicts \(k_{\mathrm{eff}}/k < 1\), use \(k_{\mathrm{eff}} = k\).

**`CorrelationName`:** `'raithby_hollands_spheres'`

---

## §W4 — Whitaker single sphere, external forced flow

### Whitaker sphere excess Nusselt number
*[Whitaker1972, p. 365, eq. 33], [Incropera2011, p. 465, eq. 7.56]*

$$(N_{\mathrm{Nu}} - 2) = (0.4\,N_{\mathrm{Re}}^{1/2} + 0.06\,N_{\mathrm{Re}}^{2/3})\,N_{\mathrm{Pr}}^{0.4}\,(\mu_b/\mu_0)^{1/4}$$

**Validity:** 3.5 ≤ Re_D ≤ 7.6×10⁴, 0.71 ≤ Pr ≤ 380, 1.0 ≤ (μ/μ_s) ≤ 3.2.

**`CorrelationName`:** `'whitaker_sphere'`  **`FlowGeometry`:** `SPHERE_FORCED`
