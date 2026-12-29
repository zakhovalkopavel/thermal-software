# CH07 Appendix E — Special Geometries

**Back:** [CH07_DIMENSIONLESS_NUMBERS.md](CH07_DIMENSIONLESS_NUMBERS.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Whitaker1972`, `VDI2010`, `WakaoFunazkri1978`, `Gunn1978`, `MolerusWirth1997`, `GunnAhmadSabri1987`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

Rohsenow enclosure and inclined-cavity keys: [CH07_APPENDIX_NATURAL_ROHSENOW.md](CH07_APPENDIX_NATURAL_ROHSENOW.md).

Covers `FlowGeometry` values: `TUBE_BANK_*`, `HORIZONTAL_CAVITY`, `VERTICAL_CAVITY`, `INCLINED_CAVITY`,
`MIXED_PIPE_VERTICAL`, `MIXED_PLATE_VERTICAL`, `PACKED_BED*`, `FLUIDIZED_BED`,
`CONDENSATION_*`, `POOL_BOILING`, `ROTATING_DISK`, `ROTATING_CYLINDER`,
`IMPINGING_JET_*`.

---

## TUBE_BANK_INLINE / TUBE_BANK_STAGGERED — forced convection

### Maximum Reynolds number
*[Incropera2011, p. 471, eq. text after 7.59]*

$$\mathrm{Re}_{D,\max} = \frac{V_{\max} D}{\nu}$$

### Inline maximum velocity
*[Incropera2011, p. 471, eq. 7.60]*

$$V_{\max} = V\frac{S_T}{S_T-D}$$

### Staggered diagonal pitch
*[Incropera2011, p. 471, eq. text before 7.61]*

$$S_D = \sqrt{S_L^{2}+(S_T/2)^{2}}$$

### Staggered maximum velocity
*[Incropera2011, p. 471, eq. 7.61]*

$$V_{\max} = V\frac{S_T}{2(S_D-D)}$$

Use (7.61) when \(S_D < (S_T+D)/2\). Otherwise the staggered bank uses (7.60).

### Zukauskas Nusselt number — Zukauskas
*[Incropera2011, p. 469, eq. 7.58]*

$$\mathrm{Nu} = C_1\,\mathrm{Re}_{D,\max}^{m}\,\mathrm{Pr}^{0.36}\left(\frac{\mathrm{Pr}}{\mathrm{Pr}_s}\right)^{1/4}$$

### Few-row correction — Zukauskas
*[Incropera2011, p. 471, eq. 7.59]*

$$\overline{\mathrm{Nu}}_D|_{(N_L<20)} = C_2\,\overline{\mathrm{Nu}}_D|_{(N_L\ge 20)}$$

### Zukauskas constants
*[Incropera2011, p. 470, eq. Table 7.5]*

| Arrangement | Re_D,max | C₁ | m |
|---|---|---|---|
| Aligned | 10–10² | 0.80 | 0.40 |
| Staggered | 10–10² | 0.90 | 0.40 |
| Aligned / staggered | 10²–10³ | approximate as a single isolated cylinder | — |
| Aligned (`S_T/S_L > 0.7`) | 10³–2×10⁵ | 0.27 | 0.63 |
| Staggered (`S_T/S_L < 2`) | 10³–2×10⁵ | `0.35·(S_T/S_L)^(1/5)` | 0.60 |
| Staggered (`S_T/S_L > 2`) | 10³–2×10⁵ | 0.40 | 0.60 |
| Aligned | 2×10⁵–2×10⁶ | 0.021 | 0.84 |
| Staggered | 2×10⁵–2×10⁶ | 0.022 | 0.84 |

For `S_T/S_L < 0.7`, aligned banks should not be used.

### Few-row correction C₂
*[Incropera2011, p. 471, eq. Table 7.6]*

| N_L | 1 | 2 | 3 | 4 | 5 | 7 | 10 | 13 | 16 |
|---|---|---|---|---|---|---|---|---|---|
| Aligned C₂ | 0.70 | 0.80 | 0.86 | 0.90 | 0.92 | 0.95 | 0.97 | 0.98 | 0.99 |
| Staggered C₂ | 0.64 | 0.76 | 0.84 | 0.89 | 0.92 | 0.95 | 0.97 | 0.98 | 0.99 |

**Validity:** 10 ≤ Re_D,max ≤ 2×10⁶, 0.7 ≤ Pr ≤ 500, N_L ≥ 20 for (7.58) without C₂. Requires Pr_s. Properties except Pr_s at the arithmetic mean of inlet and outlet temperatures.

**`CorrelationName`:** `'zukauskas'`

### Whitaker tube bank — see §W5

**`CorrelationName`:** `'whitaker_tube_bank'`

---

## HORIZONTAL_CAVITY — natural convection, heated from below

| Correlation | Validity | Source |
|---|---|---|
| `globe_dropkin` | 3×10⁵ ≲ Ra ≤ 7×10⁹ | Globe–Dropkin, `Incropera2011` (9.49) |
| `hollands` | 1708 ≤ Ra ≤ 10⁸ | Hollands, `Incropera2011` (9.54) at τ = 0 |

### Cavity heat flux
*[Incropera2011, p. 622, eq. 9.48]*

$$q = h A \Delta T$$

### Globe–Dropkin Nusselt number — Globe, Dropkin
*[Incropera2011, p. 622, eq. 9.49]*

$$\mathrm{Nu} = 0.069\,\mathrm{Ra}^{1/3}\,\mathrm{Pr}^{0.074}$$

### Hollands Nusselt number at τ = 0 — Hollands
*[Incropera2011, p. 624, eq. 9.54 at τ = 0]*

$$\mathrm{Nu} = 1 + 1.44\left[1-\frac{1708}{\mathrm{Ra}}\right]^{+} + \left[\left(\frac{\mathrm{Ra}}{5830}\right)^{1/3}-1\right]^{+}$$

\([\cdot]^{+} = \max(\cdot, 0)\). Ra < 1708: pure conduction (Nu = 1).
(9.54) is the tilted-cavity form for \(H/L \ge 12\) and \(0 < \tau \le \tau^*\); the horizontal row is that equation at \(\tau = 0\).

---

## VERTICAL_CAVITY — natural convection

Source for this block: MacGregor–Emery, `Incropera2011`, p. 623.

| H/L | Ra / Pr | Index |
|---|---|---|
| 1–2 | \(10^{3} \lesssim \mathrm{Ra}\,\mathrm{Pr}/(0.2+\mathrm{Pr})\), \(10^{-3} \lesssim \mathrm{Pr} \lesssim 10^{5}\) | (9.51) |
| 2–10 | \(10^{3} \lesssim \mathrm{Ra} \lesssim 10^{10}\), \(\mathrm{Pr} \lesssim 10^{5}\) | (9.50) |
| 10–40 | \(10^{4} \lesssim \mathrm{Ra} \lesssim 10^{7}\), \(1 \lesssim \mathrm{Pr} \lesssim 2\times 10^{4}\) | (9.52) |
| 1–40 | \(10^{6} \lesssim \mathrm{Ra} \lesssim 10^{9}\), \(1 \lesssim \mathrm{Pr} \lesssim 20\) | (9.53) |

### MacGregor–Emery Nusselt number, 2 ≤ H/L ≤ 10 — MacGregor, Emery
*[Incropera2011, p. 623, eq. 9.50]*

$$\mathrm{Nu} = 0.22\left(\frac{\mathrm{Pr}}{0.2+\mathrm{Pr}}\,\mathrm{Ra}\right)^{0.28}\left(\frac{H}{L}\right)^{-1/4}$$

### MacGregor–Emery Nusselt number, 1 ≤ H/L ≤ 2 — MacGregor, Emery
*[Incropera2011, p. 623, eq. 9.51]*

$$\mathrm{Nu} = 0.18\left(\frac{\mathrm{Pr}}{0.2+\mathrm{Pr}}\,\mathrm{Ra}\right)^{0.29}$$

### Vertical-cavity Nusselt number, 10 ≤ H/L ≤ 40
*[Incropera2011, p. 623, eq. 9.52]*

$$\mathrm{Nu} = 0.42\,\mathrm{Ra}^{1/4}\,\mathrm{Pr}^{0.012}\left(\frac{H}{L}\right)^{-0.3}$$

### Vertical-cavity Nusselt number, turbulent
*[Incropera2011, p. 623, eq. 9.53]*

$$\mathrm{Nu} = 0.046\,\mathrm{Ra}^{1/3}$$

`H/L` from `dims.b / dims.c` (height / gap width).

**`CorrelationName`:** `'macgregor_emery'`

---

## MIXED_PIPE_VERTICAL / MIXED_PLATE_VERTICAL — mixed convection

### Power-sum blending — Churchill
*[Incropera2011, p. 628, eq. 9.64, plus sign]*

Aiding or transverse flow:

$$\mathrm{Nu}^{n} = \mathrm{Nu}_F^{n} + \mathrm{Nu}_N^{n}$$

Opposing flow:

$$\mathrm{Nu}^{n} = \mathrm{Nu}_F^{n} - \mathrm{Nu}_N^{n}$$

$$n = 3$$

Incropera notes that 7/2 and 4 may fit transverse flow over plates and cylinders/spheres. Use n=3 as the first approximation.

When to apply: `Gr/Re² ≪ 0.1` → forced; `Gr/Re² ≫ 10` → natural; `0.1 ≤ Gr/Re² ≤ 10` → (9.64).

**`CorrelationName`:** `'mixed_power_sum'`

---

## PACKED_BED — forced convection

| Correlation | Validity | Source |
|---|---|---|
| G9 form factor *(default)* | spheres \(10^{-1}<\mathrm{Re}_\psi<10^4\), \(0.6\le\mathrm{Pr}\le 1000\) | `VDI2010` pp. 743–744, G9 (1)–(14) |
| `gunn` | \(0.35\le e\le 1.0\), \(\mathrm{Re}\) up to \(10^5\) | `Gunn1978` (4.2) |
| `wakao_funazkri` | packed beds | `WakaoFunazkri1978` |
| `whitaker_packed_bed` | packed beds | `Whitaker1972` (54) |

### Packed-bed form-factor Nusselt number — Gnielinski
*[VDI2010, p. 743, eq. 1]*

$$\mathrm{Nu}=f_a\,\mathrm{Nu}_{\mathrm{sphere}}$$

### Single-sphere Nusselt number — Gnielinski
*[VDI2010, p. 743, eqs. 2–4]*

$$\mathrm{Nu}_{\mathrm{sphere}}=2+\sqrt{\mathrm{Nu}_{\mathrm{lam}}^2+\mathrm{Nu}_{\mathrm{turb}}^2}$$

$$\mathrm{Nu}_{\mathrm{lam}}=0.664\sqrt{\mathrm{Re}_\psi}\,\mathrm{Pr}^{1/3}$$

$$\mathrm{Nu}_{\mathrm{turb}}=\frac{0.037\,\mathrm{Re}_\psi^{0.8}\,\mathrm{Pr}}{1+2.443\,\mathrm{Re}_\psi^{-0.1}(\mathrm{Pr}^{2/3}-1)}$$

### Packed-bed definitions — Gnielinski
*[VDI2010, p. 743, eqs. 5–10]*

$$\mathrm{Nu}=\frac{\alpha d_s}{\lambda},\quad\mathrm{Re}_\psi=\frac{w_{\mathrm{free}}d_s}{\nu\psi},\quad\mathrm{Pr}=\frac{\nu}{a},\quad d_s=\sqrt{\frac{A_p}{\pi}},\quad\psi=\frac{V-V_F}{V}$$

Spheres of equal size: \(f_a=1+1.5(1-\psi)\).

### Packed-bed form factors — Gnielinski
*[VDI2010, p. 744, eqs. 11–14]*

| Packing | \(f_a\) | Eq. |
|---|---|---|
| Cylinders, \(0.24<l/d<1.2\) | 1.6 | (11) |
| Cubes | 1.6 | (12) |
| Raschig rings | 2.1 | (13) |
| Berl saddles | 2.3 | (14) |

Validity also: cylinders and cubes \(10^2<\mathrm{Re}_\psi<10^4\). Properties at \(T_m=(T_{\mathrm{in}}+T_{\mathrm{out}})/2\). Default: G9. Whitaker stays in §W6. VDI 2010 particle Nu is G9, printed pp. 743–744.

### Packed-bed definitions — Gunn
*[Gunn1978, p. 467]*

$$\mathrm{Nu}=hd/\lambda,\qquad\mathrm{Re}=dU\rho/\mu$$

\(d\) = particle diameter. \(U\) = superficial velocity. \(e\) = bed porosity.

### Particle Nusselt number — Gunn
*[Gunn1978, p. 473, eq. 4.2]*

$$\mathrm{Nu}=(7-10e+5e^2)\bigl(1+0.7\,\mathrm{Re}^{0.2}\,\mathrm{Pr}^{1/3}\bigr)+(1.33-2.4e+1.2e^2)\,\mathrm{Re}^{0.7}\,\mathrm{Pr}^{1/3}$$

**Validity:** \(0.35\le e\le 1.0\); gas and liquid transfer groups correlated up to \(\mathrm{Re}=10^5\).

**`CorrelationName`:** `'gunn'`  **`FlowGeometry`:** `PACKED_BED`

### Particle Nusselt / Sherwood number — Gunn
*[Gunn1978, p. 475, eq. 4.7]*

$$N_T=(7-10e+5e^2)\bigl(1+0.7\,\mathrm{Re}^{0.2}\,M_T^{1/3}\bigr)+(1.33-2.4e+1.2e^2)\,\mathrm{Re}^{0.7}\,M_T^{1/3}$$

\(M_T=\mathrm{Pr}\) when \(N_T=\mathrm{Nu}\); \(M_T=\mathrm{Sc}\) when \(N_T=\mathrm{Sh}\). The same equation is printed for fixed beds, fluidised beds, and single particles.

### Wakao–Funazkri Nusselt number — Wakao, Funazkri
*[WakaoFunazkri1978]*

$$\mathrm{Nu} = 2 + 1.1\,\mathrm{Re}_p^{0.6}\,\mathrm{Pr}^{1/3}$$

### Particle diameter — Whitaker
*[Whitaker1972, p. 363, eq. Table 1 note]*

Whitaker prints this diameter for tube bundles:

$$D_p = \frac{6V_p}{A_p} = \frac{3}{2} D$$

### Packed-bed wall Sherwood number — Gunn, Ahmad, Sabri
*[GunnAhmadSabri1987, p. 2169, eq. 15]*

$$\mathrm{Sh}=0.8\,\mathrm{Sc}^{1/3}\,\mathrm{Re}^{0.6}$$

Heat analogue on Fig. 4: \(\mathrm{Nu}=0.8\,\mathrm{Pr}^{1/3}\,\mathrm{Re}^{0.6}\). This is **wall** transfer, not particle Nu. \(\mathrm{Re}=dU\rho/\mu\).

---

## FLUIDIZED_BED

VDI 2010 fluidized-bed heat transfer is M5, printed pp. 1301–1310, not L3.4. The Molerus–Wirth mix is not printed in M5. The formula stays cited to the original book.

### Molerus–Wirth immersed-surface Nusselt number — Molerus, Wirth
*[MolerusWirth1997]*

$$\mathrm{Nu} = (1-\varepsilon)\,\mathrm{Nu}_{\mathrm{slow}} + \varepsilon\,\mathrm{Nu}_{\mathrm{fast}}$$

---

## CONDENSATION_VERTICAL_PLATE — phase change

Implemented — see [`HTC_04_FILM_CONDENSATION.md`](../../algorithms/heat-transfer-coefficient/HTC_04_FILM_CONDENSATION.md).

### Nusselt laminar film — Nusselt
*[Incropera2011, p. 678, eq. 10.32]*

$$\mathrm{Nu}_L = 0.943\left[\frac{\rho_l(\rho_l-\rho_v)g\,h_{fg}'\,L^{3}}{\mu_l\,k_l\,\Delta T}\right]^{1/4}$$

### Modified latent heat — Rohsenow
*[Incropera2011, p. 678, eq. text above 10.27]*

$$h_{fg}' = h_{fg} + 0.68\,C_{p,l}\,\Delta T$$

### Jakob form — Rohsenow
*[Incropera2011, p. 678, eq. 10.27]*

$$h_{fg}' = h_{fg}(1+0.68\,\mathrm{Ja})$$

### Film Reynolds number
*[Incropera2011, p. 679, eq. 10.35]*

$$\mathrm{Re}_\delta = \frac{4\Gamma}{\mu_l}$$

**`CorrelationName`:** `'nusselt_condensation'`

### Wave-free film
*[Incropera2011, p. 680, eq. 10.38]*

$$\mathrm{Nu}^* = 1.47\,\mathrm{Re}_\delta^{-1/3}$$

**`CorrelationName`:** `'nusselt_condensation_wave_free'`

### Wavy film — Kutateladze
*[Incropera2011, p. 680, eq. 10.39]*

$$\mathrm{Nu}^* = \frac{\mathrm{Re}_\delta}{1.08\,\mathrm{Re}_\delta^{1.22}-5.2}$$

**`CorrelationName`:** `'kutateladze_condensation'`

### Turbulent film — Labuntsov
*[Incropera2011, p. 680, eq. 10.40]*

$$\mathrm{Nu}^* = \frac{\mathrm{Re}_\delta}{8750+58\,\mathrm{Pr}_l^{-1/2}(\mathrm{Re}_\delta^{0.75}-253)}$$

API converts Nu* to a length-based Nu so α = Nu·λ/L. See [`HTC_04_FILM_CONDENSATION.md`](../../algorithms/heat-transfer-coefficient/HTC_04_FILM_CONDENSATION.md).

**`CorrelationName`:** `'labuntsov_condensation'`

---

## CONDENSATION_HORIZONTAL_TUBE — phase change

### Nusselt tube or sphere — Nusselt
*[Incropera2011, p. 684, eq. 10.46]*

$$\mathrm{Nu}_D = C\left[\frac{\rho_l(\rho_l-\rho_v)g\,h_{fg}'\,D^{3}}{\mu_l\,k_l\,\Delta T}\right]^{1/4}$$

$$C = 0.729$$

horizontal tube. Sphere uses \(C = 0.826\).

**`CorrelationName`:** `'nusselt_condensation'`

---

## POOL_BOILING — phase change

Rohsenow nucleate boiling is `Incropera2011` (10.5). Cooper (8), Stephan–Abdelsalam (6)–(10), and refrigerant micro-fin Hamilton (6) are in [`HTC_03_NUCLEATE_BOILING.md`](../../algorithms/heat-transfer-coefficient/HTC_03_NUCLEATE_BOILING.md). VDI H2 Gorenflo, printed pp. 757–792, stays an optional second method. Jamialahmadi 2004 eq. (41) is the optional electrolyte method in [`HTC_03_ELECTROLYTE_POOL_BOILING.md`](../../algorithms/heat-transfer-coefficient/HTC_03_ELECTROLYTE_POOL_BOILING.md).

---

## ROTATING_DISK / ROTATING_CYLINDER

VDI 2010 chapter H is boiling: H1 p. 755, H2 p. 757, H3 pp. 793–904. The dump has no rotating-disk or rotating-cylinder chapter. Incropera 7th chapter 6 ends at §6.8; the numbers 6.10, 6.14, 6.16 and 6.17 are end-of-chapter problems.

Problem 6.10 is crossflow on a rectangular bar. Problem 6.14 is uniform flow normal to a heated stationary circular disk:

### Stagnation Nusselt number, flow normal to a disk
*[Incropera2011, p. 421, eq. Problem 6.14]*

$$\mathrm{Nu}_o=\frac{h(r=0)D}{k}=0.814\,\mathrm{Re}_D^{1/2}\,\mathrm{Pr}^{0.36}$$

Problem 6.16 is a laminar rotating disk in stagnant air. It states that the local coefficient is a constant \(h=C\), independent of radius. The value \(C=20\,\mathrm{W/m^2\cdot K}\) is the problem datum, not a Nusselt correlation. Dorfman \(0.36\) / \(0.0195\) stays omitted.

Problem 6.17 adds a stationary plate a gap \(g\) from that rotating disk:

### Rotor–stator radial Nusselt number
*[Incropera2011, p. 421, eq. Problem 6.17; \(\mathrm{Re}_r\) p. 422]*

$$\mathrm{Nu}_r=\frac{h(r)r}{k}=70(1+e^{-140G})\,\mathrm{Re}_{r_o}^{-0.456}\,\mathrm{Re}_r^{0.478}$$

$$G=g/r_o,\qquad\mathrm{Re}_r=\Omega r^2/\nu$$

Laminar flow and small \(G\). Citation on p. 422: Pelle and Harmand, *Exp. Thermal Fluid Sci.* 31, 165 (2007). Page image confirms \(70\), \(140\), \(-0.456\), and \(0.478\).

### Rotating-cylinder Nusselt number
*[Incropera2011, p. 641, eq. Problem 9.62]*

$$\overline{\mathrm{Nu}}_D=0.133\,\mathrm{Re}_D^{2/3}\,\mathrm{Pr}^{1/3}$$

$$\mathrm{Re}_D\equiv\Omega D^2/\nu$$

Printed for a shaft rotating in ambient air: \(\mathrm{Re}_D<4.3\times 10^5\), \(0.7<\mathrm{Pr}<670\). Page image confirms \(0.133\), \(2/3\), and \(1/3\). The API geometry `ROTATING_CYLINDER` is concentric (`a = r_inner`, `b = r_outer`). Bjorklund–Kays \(0.386\,(\mathrm{Ta}\,\mathrm{Pr})^{0.5}\) is not printed on these pages and stays omitted.

Code still implements `dorfman_disk` and `bjorklund_kays`.

---

## IMPINGING_JET_SINGLE

\(r^*=r/D\), \(h^*=H/D\). Properties at \(T_m=(T_N+T_S)/2\).

### Single round-nozzle Nusselt number — Schlünder, Gnielinski
*[VDI2010, p. 746, eq. 6]*

$$\mathrm{Nu}_{\mathrm{SRN}}=\frac{1-1.1/r^*}{r^*+0.1(h^*-6)}\,F(\mathrm{Re})\,\mathrm{Pr}^{0.42}$$

$$F(\mathrm{Re})=2\left[\mathrm{Re}(1+0.005\,\mathrm{Re}^{0.55})\right]^{0.5}$$

**Validity:** \(2.5\le r^*\le 7.5\), \(2.0\le h^*\le 12\), \(2000\le\mathrm{Re}\le 400000\).

**`CorrelationName`:** `'martin_jet_single'`

---

## IMPINGING_JET_ARRAY

\(d^*=\sqrt{f}\), \(f\) = nozzle exit area / product surface area.

### Array of round nozzles — Martin
*[VDI2010, p. 746, eq. 8]*

$$\mathrm{Nu}_{\mathrm{ARN}}=G\,\mathrm{Re}^{2/3}\,\mathrm{Pr}^{0.42}$$

$$G=\frac{d^*(1-2.2 d^*)}{1+0.2(h^*-6)d^*}\left[1+\left(\frac{10 h^* d^*}{6}\right)^6\right]^{-0.05}$$

Surya wrote \(\mathrm{Re}^{3/2}\) on p. 746. The example on p. 750 prints \(\mathrm{Nu}_{\mathrm{ARN}}=G\cdot\mathrm{Re}^{2/3}\cdot\mathrm{Pr}^{0.42}=52.53\). Use \(2/3\).

**Validity:** \(0.004\le f\le 0.04\), \(2\le h^*\le 12\), \(2000\le\mathrm{Re}\le 100000\).

**`CorrelationName`:** `'martin_jet_array'`

---

## §W5 — Whitaker tube banks

Whitaker states that the staggered correlation fails for in-line bundles, and that \(S_l\) and \(S_t\) must enter any in-line correlation (p. 369).

### Staggered tube-bank Nusselt number — Whitaker
*[Whitaker1972, p. 368, eq. 58]*

$$N_{\mathrm{Nu}} = (0.5\,N_{\mathrm{Re}}^{1/2} + 0.2\,N_{\mathrm{Re}}^{2/3})\,N_{\mathrm{Pr}}^{1/3}\,(\mu_b/\mu_0)^{0.14}$$

### Low-Reynolds staggered form — Whitaker
*[Whitaker1972, p. 368, eq. 59]*

$$N_{\mathrm{Nu}} = 2\,N_{\mathrm{Re}}^{1/3}\,N_{\mathrm{Pr}}^{1/3}\,(\mu_b/\mu_0)^{0.14}$$

**`CorrelationName`:** `'whitaker_tube_bank'`

---

## §W6 — Whitaker packed beds

### Packed-bed Nusselt number — Whitaker
*[Whitaker1972, p. 367, eq. 54]*

$$N_{\mathrm{Nu}} = (0.5\,N_{\mathrm{Re}}^{1/2} + 0.2\,N_{\mathrm{Re}}^{2/3})\,N_{\mathrm{Pr}}^{1/3}$$

### Packed-bed Reynolds number — Whitaker
*[Whitaker1972, p. 367, eq. 51]*

$$N_{\mathrm{Re}} = \frac{D_p G}{\mu(1-\varepsilon)}$$

\(G\) = superficial mass velocity, \(D_p = 6V_p/A_p\).

**`CorrelationName`:** `'whitaker_packed_bed'`  **`FlowGeometry`:** `PACKED_BED`

---

## FLUIDIZED_BED

Auto is `molerus_fluidized` (`RohsenowHartnettCho1998` Table 13.3 eq. 13.3.3). Particle diameter is `dimensions.a`. Particle \(\rho\), \(C_p\) and optional \(\lambda\) come from `particleCompoundId` or numeric overrides. Missing particle density or \(\alpha_{mf}\) refuse.

Liquid natural-convection Grashof uses \(\beta\) from the density model. Concentric \(h\) refers to the inner surface.
