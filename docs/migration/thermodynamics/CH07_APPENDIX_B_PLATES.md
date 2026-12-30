# CH07 Appendix B — Plate and Vertical Surface Correlations

**Back:** [CH07_DIMENSIONLESS_NUMBERS.md](CH07_DIMENSIONLESS_NUMBERS.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Whitaker1972`, `IsachenkoHeatTransfer`, `RohsenowHartnettCho1998`

Optional Raithby–Hollands plate keys are in [CH07_APPENDIX_NATURAL_ROHSENOW.md](CH07_APPENDIX_NATURAL_ROHSENOW.md). Auto stays Churchill–Chu and McAdams.

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

Covers `FlowGeometry` values: `FLAT_PLATE`, `FLAT_PLATE_ROUGH`, `VERTICAL_PLATE`,
`VERTICAL_CYLINDER`, `HORIZONTAL_PLATE_HOT_UP`, `HORIZONTAL_PLATE_HOT_DOWN`, `INCLINED_PLATE`.

---

## FLAT_PLATE — forced convection

\(L\) = plate length in flow direction. Properties at film temperature.

### Film temperature
*[Incropera2011, p. 436, eq. 7.2]*

$$T_f = \frac{T_\infty + T_s}{2}$$

| Correlation | Validity | Source |
|---|---|---|
| `flat_plate_laminar` | Re_L ≤ 5×10⁵, Pr ≥ 0.6 (avg over L) | `Incropera2011` (7.30) |
| `flat_plate_turbulent` | Re_L > 5×10⁵, Pr ≥ 0.6 (avg over L) | `Incropera2011` (7.38) with A = 0 |
| `flat_plate_mixed` | Re_L > 5×10⁵, mixed BL, Pr ≥ 0.6 | `Incropera2011` (7.38)–(7.39) at Re<sub>x,c</sub> = 5×10⁵ |
| `churchill_ozoe` | any Re_L, any Pr | Churchill–Ozoe, `Incropera2011` (7.33) |
| `whitaker_flat_plate` | plate boundary layer | `Whitaker1972` (23)–(29) |

### Laminar flat-plate Nusselt number
*[Incropera2011, p. 442, eq. 7.30]*

$$\mathrm{Nu}_L = 0.664\,\mathrm{Re}_L^{0.5}\,\mathrm{Pr}^{1/3}$$

### Fully turbulent flat-plate Nusselt number
*[Incropera2011, p. 444, eq. 7.38, A = 0]*

$$\mathrm{Nu}_L = 0.037\,\mathrm{Re}_L^{0.8}\,\mathrm{Pr}^{1/3}$$

### Mixed-boundary-layer flat-plate Nusselt number
*[Incropera2011, p. 444, eq. 7.38]*

$$\mathrm{Nu}_L = (0.037\,\mathrm{Re}_L^{0.8}-871)\,\mathrm{Pr}^{1/3}$$

### Mixed-boundary-layer constant A
*[Incropera2011, p. 444, eq. 7.39]*

$$A = 0.037\,\mathrm{Re}_{x,c}^{4/5} - 0.664\,\mathrm{Re}_{x,c}^{1/2}$$

**Default selection:**
- Re_L ≤ 5×10⁵ → `flat_plate_laminar`
- Re_L > 5×10⁵ → `flat_plate_mixed`
- Pr < 0.05 or Pr > 50 → prefer `churchill_ozoe`

---

## FLAT_PLATE_ROUGH

VDI 2010 F2, printed pp. 667–672, is free convection. Forced-plate chapter G4, printed pp. 713–715, prints smooth-plate Nu only. No plate-roughness Nusselt formula is printed in those dumps. Code evaluates the smooth-plate Nu and returns a warning. Documented rough-pipe Nu is Gomelauri `IsachenkoHeatTransfer` (8.20) in [Appendix A](CH07_APPENDIX_A_INTERNAL_FLOW.md), with printed inputs \(s\), \(\delta\), and \(s/\delta\). Code `isachenko_roughness` evaluates that form.

---

## VERTICAL_PLATE / VERTICAL_CYLINDER — natural convection

| Correlation | Validity | Source |
|---|---|---|
| `churchill_chu_laminar` | Ra ≤ 10⁹, all Pr | Churchill–Chu, `Incropera2011` (9.27) |
| `churchill_chu_all_ra` | 10⁻¹ ≤ Ra ≤ 10¹², all Pr | Churchill–Chu, `Incropera2011` (9.26) |
| `churchill_chu` *(auto)* | all Ra | Ra < 10⁹ → `_laminar`; Ra ≥ 10⁹ → `_all_ra` |

### Churchill–Chu laminar vertical-plate Nusselt number — Churchill, Chu
*[Incropera2011, p. 605, eq. 9.27]*

$$\mathrm{Nu} = 0.68 + \frac{0.670\,\mathrm{Ra}_L^{1/4}}{\left[1+(0.492/\mathrm{Pr})^{9/16}\right]^{4/9}}$$

### Churchill–Chu all-Ra vertical-plate Nusselt number — Churchill, Chu
*[Incropera2011, p. 605, eq. 9.26]*

$$\mathrm{Nu} = \left(0.825 + \frac{0.387\,\mathrm{Ra}_L^{1/6}}{\left[1+(0.492/\mathrm{Pr})^{9/16}\right]^{8/27}}\right)^{2}$$

### Vertical-cylinder criterion
*[Incropera2011, p. 606, eq. text after 9.28]*

$$\frac{D}{L} \ge \frac{35}{\mathrm{Gr}_L^{1/4}}$$

---

## HORIZONTAL_PLATE_HOT_UP / HOT_DOWN — natural convection

### Characteristic length
*[Incropera2011, p. 609, eq. 9.29]*

$$L_c = \frac{A_s}{P}$$

| Correlation | Validity | Source |
|---|---|---|
| `mcadams_hot_up` | 10⁴ ≤ Ra ≤ 10⁷, Pr ≥ 0.7 | `Incropera2011` (9.30) |
| `mcadams_hot_up` | 10⁷ ≤ Ra ≤ 10¹¹, all Pr | `Incropera2011` (9.31) |
| `mcadams_hot_down` | 10⁴ ≤ Ra ≤ 10⁹, Pr ≥ 0.7 | `Incropera2011` (9.32) |

### Hot-up Nusselt number, laminar
*[Incropera2011, p. 610, eq. 9.30]*

$$\mathrm{Nu} = 0.54\,\mathrm{Ra}^{1/4}$$

### Hot-up Nusselt number, turbulent
*[Incropera2011, p. 610, eq. 9.31]*

$$\mathrm{Nu} = 0.15\,\mathrm{Ra}^{1/3}$$

### Hot-down Nusselt number
*[Incropera2011, p. 610, eq. 9.32]*

$$\mathrm{Nu} = 0.52\,\mathrm{Ra}^{1/5}$$

Hot-up is the upper surface of a hot plate or the lower surface of a cold plate.
Hot-down is the lower surface of a hot plate or the upper surface of a cold plate.

---

## INCLINED_PLATE — natural convection

Apply (9.26) or (9.27) with \(g \to g\cos\theta\) for \(0 \le \theta \le 60^\circ\). \(\theta\) is the angle from vertical.

### Effective gravity — Churchill
*[Incropera2011, p. 617, eq. Table 9.2]*

$$g_{\mathrm{eff}} = g\cos\theta$$

### Recommended immersed-geometry correlations
*[Incropera2011, p. 617–618, eq. Table 9.2]*

| Geometry | Recommended correlation | Restrictions |
|---|---|---|
| Vertical plate | (9.26) | none |
| Inclined plate, cold surface up or hot surface down | (9.26) with \(g \to g\cos\theta\) | \(0 \le \theta \le 60^\circ\) |
| Horizontal plate, hot surface up or cold surface down | (9.30), (9.31) | Ra and Pr ranges of those equations |
| Horizontal plate, cold surface up or hot surface down | (9.32) | \(10^4 \lesssim \mathrm{Ra}_L \lesssim 10^9\), \(\mathrm{Pr} \gtrsim 0.7\) |
| Horizontal cylinder | (9.34) | \(\mathrm{Ra}_D \lesssim 10^{12}\) |
| Sphere | (9.35) | \(\mathrm{Ra}_D \lesssim 10^{11}\), \(\mathrm{Pr} \gtrsim 0.7\) |

**`CorrelationName`:** `'churchill_inclined'`

---

## §A3 — Churchill & Ozoe flat plate, all Re and Pr

### Uniform wall temperature, local — Churchill, Ozoe
*[Incropera2011, p. 443, eq. 7.33]*

$$\mathrm{Nu}_x = \frac{0.3387\,\mathrm{Re}_x^{1/2}\,\mathrm{Pr}^{1/3}}{\left[1+(0.0468/\mathrm{Pr})^{2/3}\right]^{1/4}}$$

Average over length \(L\): \(\overline{\mathrm{Nu}}_x = 2\,\mathrm{Nu}_x\).

### Uniform wall temperature, average — Churchill, Ozoe
*[Incropera2011, p. 443, eq. text after 7.33]*

$$\mathrm{Nu}_L = \frac{0.6774\,\mathrm{Re}_L^{1/2}\,\mathrm{Pr}^{1/3}}{\left[1+(0.0468/\mathrm{Pr})^{2/3}\right]^{1/4}}$$

**`CorrelationName`:** `'churchill_ozoe'`  **`FlowGeometry`:** `FLAT_PLATE`

---

## §A5 — Churchill & Chu vertical plate / cylinder, natural convection

Same equations as (9.27) and (9.26) above. For uniform heat flux, Incropera keeps those isothermal correlations and evaluates \(\bar{Nu}_L\) and \(Ra_L\) at the plate midpoint ([Incropera2011, p. 605]).

### Midpoint temperature difference
*[Incropera2011, p. 605]*

$$\Delta T_{L/2} = T_s(L/2) - T_\infty$$

---

## §W2 — Whitaker flat plate, external forced flow

Source for this block: `Whitaker1972`, p. 364.

### Laminar local Nusselt number — Whitaker
*[Whitaker1972, p. 364, eq. 23]*

$$N_{\mathrm{Nu},x} = 0.332\,N_{\mathrm{Re},x}^{1/2}\,N_{\mathrm{Pr}}^{1/3}$$

### Turbulent local Nusselt number — Whitaker
*[Whitaker1972, p. 364, eq. 24]*

$$N_{\mathrm{Nu},x} = 0.029\,N_{\mathrm{Re},x}^{0.8}\,N_{\mathrm{Pr}}^{0.43}$$

### Average Nusselt number with transition at \(2\times 10^5\) — Whitaker
*[Whitaker1972, p. 364, eq. 25]*

$$N_{\mathrm{Nu}} = 0.036\,(N_{\mathrm{Re},L}^{0.8}\,N_{\mathrm{Pr}}^{0.43}-17{,}400)+297\,N_{\mathrm{Pr}}^{1/3}$$

### Prandtl approximation near unity — Whitaker
*[Whitaker1972, p. 364, eq. 26]*

$$297\,N_{\mathrm{Pr}}^{1/3} \approx 297\,N_{\mathrm{Pr}}^{0.43}$$

### Simplified average Nusselt number — Whitaker
*[Whitaker1972, p. 364, eq. 27]*

$$N_{\mathrm{Nu}} = 0.036\,N_{\mathrm{Pr}}^{0.43}\,(N_{\mathrm{Re},L}^{0.8}-9{,}200)$$

### Viscosity-corrected average Nusselt number — Whitaker
*[Whitaker1972, p. 364, eq. 28]*

$$N_{\mathrm{Nu}} = 0.036\,N_{\mathrm{Pr}}^{0.43}\,(N_{\mathrm{Re},L}^{0.8}-9{,}200)\,(\mu_x/\mu_0)^{1/4}$$

### High-Reynolds simplified form — Whitaker
*[Whitaker1972, p. 364, eq. 29]*

$$N_{\mathrm{Nu}} = 0.036\,N_{\mathrm{Pr}}^{0.43}\,N_{\mathrm{Re},L}^{0.8}\,(\mu_x/\mu_0)^{1/4}$$

**`CorrelationName`:** `'whitaker_flat_plate'`  **`FlowGeometry`:** `FLAT_PLATE`
