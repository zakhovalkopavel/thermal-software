# Heat Transfer Coefficient: Nucleate Boiling Regime

> **Activation condition:** see the display inequalities below and [HTC_00_REGIMES_OVERVIEW.md §2.3](HTC_00_REGIMES_OVERVIEW.md).

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Tolubinsky1980`, `KobaskoHtFundamentals`, `Kobasko2020Accuracy`, `Kutateladze1979`, `Cooper1984`, `StephanAbdelsalam1980`, `HamiltonKedzierskiKaul2005`, `AgmaYildiz2024`, `VDI2010`, `IsachenkoHeatTransfer`, `JamialahmadiHelalizadehMullerSteinhagen2004`, `Mikheev1977`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

$$T_s \le T_{\text{Leidenfrost}}$$

$$q > q_{\text{CHF2}}$$

The HTC calculator names nucleate boiling only while the Auto Rohsenow flux
\(q=\alpha\Delta T_\mathrm{sat}\) stays at or below the critical heat flux.
A water wall at 181 °C in a 20 °C bath is past that CHF point: Rohsenow still
evaluates, and the pack sets `rangeValid` false.

Developed nucleate boiling on the calculator starts at Kobasko
\(T_\mathrm{II}=T_\mathrm{s}+\vartheta_\mathrm{II}\), the wall where nucleate
flux equals convective flux. The ceiling is Kobasko
\(T_\mathrm{I}=T_\mathrm{s}+\vartheta_\mathrm{I}\). \(T_\mathrm{I}\) uses
\(T_\mathrm{o}\), part \(\lambda\) and \(R\). An omitted \(T_\mathrm{o}\) is
\(850^\circ\mathrm{C}\), the Kobasko quench start. An omitted \(R\) is
geometry \(a\) on a cylinder or sphere, otherwise the printed specimen radius
\(0.009\,\mathrm{m}\). An omitted surface uses stainless-steel \(\lambda\).
Self-regulated nucleate boiling is the interval between \(T_\mathrm{I}\) and
\(T_\mathrm{II}\). When \(T_\mathrm{II}\) is unnamed the lower limit is the
boiling point. The results table prints that interval cooler wall first.
The peak-flux wall is not a self-regulated limit. Developed nucleate boiling
uses \(T_\mathrm{I}\) as the ceiling when that start is known, otherwise the
Auto Rohsenow CHF wall, where \(q=q_\mathrm{crit}\). The developed window is
also printed cooler wall first. Rohsenow \(q \propto \Delta T^{3}\) inverts that
CHF ceiling as \(\Delta T_\mathrm{CHF}=\Delta T\,(q_\mathrm{crit}/q)^{1/3}\).
The form keeps the object geometry. When nucleate boiling is named, the
calculation uses `pool_boiling`. Superheat formulas sit in
[HTC_05](HTC_05_TRANSIENT_NUCLEATE_DURATION.md).
Solution `/htc` uses the same \(T_\mathrm{II}\) when a printed Tolubinsky
bubble row supplies \(W''\). The solution form sends the surface,
\(T_\mathrm{o}\) and \(R\), and the same defaults fill omitted values.
When no printed bubble row matches, \(T_\mathrm{I}\) uses water
\(W''=0.155\,\mathrm{m/s}\) with solution saturation properties, and the
lower self-regulated limit is the solution boiling point. The Auto Rohsenow
CHF wall from solution saturation properties stays
`criticalTemperature_K`.

---

## 1. Purpose & Scope

This module defines the sourced pool-boiling models for the nucleate boiling heat transfer coefficient α<sub>nb</sub> [W/(m²·K)]. Duration of transient nucleate boiling is in [HTC_05_TRANSIENT_NUCLEATE_DURATION.md](HTC_05_TRANSIENT_NUCLEATE_DURATION.md).

| # | Model | Best Use Case |
|---|---|---|
| 1 | **Rohsenow** | Surface-fluid interaction; requires C<sub>sf</sub> factor |
| 2 | **Tolubinsky–Kobasko** | Water and printed salt-solution rows; α recovered from Nu |
| 3 | **Cooper** | General reduced-pressure pool boiling |
| 4 | **Stephan–Abdelsalam** | Class eqs. (6)–(9); general eq. (10) |
| 5 | **Hamilton micro-fin** | Refrigerant / mixture flow boiling in a micro-fin tube |
| 6 | **VDI H2 Gorenflo** | Optional second method, printed pp. 757–792; Incropera / Cooper stay the named defaults |
| 7 | **Jamialahmadi electrolyte** | Optional aqueous NaCl, \(\mathrm{Na}_2\mathrm{SO}_4\), \(\mathrm{KNO}_3\); [HTC_03_ELECTROLYTE_POOL_BOILING.md](HTC_03_ELECTROLYTE_POOL_BOILING.md) |

Kutateladze 1979 prints the mass-calculation slope \(\alpha \sim q^{2/3}\) for developed nucleate boiling. Isachenko reprints the Labuntsov Nusselt form (13.14). Both are recorded below. Default pool boiling stays Rohsenow. Geometry `pool_boiling` lists `rohsenow`, `tolubinsky_kobasko`, `cooper`, `stephan_abdelsalam`, and `gorenflo_pool`. Hamilton stays a micro-fin flow-boiling method and is not offered on `pool_boiling`. Electrolyte pool boiling, printed Jamialahmadi 2004 eq. (41), is the optional solution method in the linked file.

---

## 2. Core Input Parameters

### 2.1. Operating & Geometrical Parameters

| Symbol | Description | Units |
|---|---|---|
| q | Heat flux density | W/m² |
| C<sub>sf</sub> | Surface-fluid empirical correction factor (Rohsenow only) | — |
| g | Acceleration due to gravity | m/s² |

$$g = 9.81$$

### 2.2. Fluid Thermophysical Properties at Saturation

Evaluate every nucleate-boiling property at the saturation temperature \(T_s\) of the boiling pressure. Liquid symbols are saturated liquid. \(\rho_v\) is saturated vapour. Wall temperature enters only through \(\Delta T = T_{\text{wall}} - T_s\).

| Symbol | Description | Units |
|---|---|---|
| ρ<sub>l</sub>, ρ<sub>v</sub> | Saturated-liquid and saturated-vapour densities | kg/m³ |
| λ<sub>l</sub> | Thermal conductivity of the saturated liquid | W/(m·K) |
| μ<sub>l</sub>, ν<sub>l</sub> | Dynamic and kinematic viscosity of the saturated liquid | Pa·s, m²/s |
| c<sub>pl</sub> | Specific isobaric heat capacity of the saturated liquid | J/(kg·K) |
| a<sub>l</sub> | Thermal diffusivity of the saturated liquid | m²/s |
| r | Specific latent heat of vaporization | J/kg |
| σ | Surface tension coefficient | N/m |
| T<sub>s</sub> | Saturation temperature | K |

### Liquid thermal diffusivity
*[Incropera2011]*

$$a_{\text{l}} = \frac{\lambda_{\text{l}}}{\rho_{\text{l}} \cdot c_{p\text{l}}}$$

---

## 3. Developed Nucleate Boiling Slope — Labuntsov; Kutateladze

### Heat-transfer slope
*[Kutateladze1979, p. 292, eq. 21.5.1]*

For mass calculations of developed nucleate boiling, Kutateladze adopts the Labuntsov slope

$$\alpha \sim q^{2/3}$$

The heat-transfer coefficient is defined on the difference between the heating-surface temperature and the saturation temperature.

### Labuntsov similarity groups
*[IsachenkoHeatTransfer, p. 265, eq. 13.13]*

$$\mathrm{Nu}_*=\frac{\alpha l_*}{\lambda_{\mathrm{ж}}},\qquad\mathrm{Re}_*=\frac{w_* l_*}{\nu},\qquad\mathrm{Pr}_{\mathrm{ж}}=\frac{\nu_{\mathrm{ж}}}{a_{\mathrm{ж}}}$$

The groups stay as printed in (13.13). The \(l_*\) printed higher on p. 265 belongs to the Kruzhilin model: \(l_*=\tfrac12 R_k\,\mathrm{Ja}\). Kutateladze (21.5.5) prints a capillary \(\mathrm{Nu}_*\) with \(\sqrt{\sigma/[g(\rho'-\rho'')]}\).

### Labuntsov nucleate Nusselt number — Labuntsov
*[IsachenkoHeatTransfer, p. 266, eq. 13.14]*

$$\mathrm{Nu}_*=c\,\mathrm{Re}_*^n\,\mathrm{Pr}_{\mathrm{ж}}^{1/3}$$

| \(\mathrm{Re}_*\) | \(c\) | \(n\) |
|---|---|---|
| \(\le 0.01\) | \(0.0625\) | \(0.5\) |
| \(\ge 0.01\) | \(0.125\) | \(0.65\) |

Page image confirms both coefficients and both exponents. Properties at saturation. Range on the same page: \(\mathrm{Re}_*=10^{-5}\div 10^{4}\), \(\mathrm{Pr}_{\mathrm{ж}}=0.86\div 7.6\), \(w_{\mathrm{ц}}\le 7\) m/s, \(\beta\le 70\%\).

---

## 4. Model 1: Rohsenow Correlation — Rohsenow

### Wall superheat
*[Incropera2011, p. 661]*

$$\Delta T_{\text{sat}} = T_{\text{wall}} - T_s$$

### Rohsenow heat flux — Rohsenow
*[Incropera2011, p. 661, eq. 10.5]*

$$q_s'' = \mu_l h_{fg} \left[ \frac{g(\rho_l - \rho_v)}{\sigma} \right]^{1/2} \left( \frac{c_{p,l} \Delta T_e}{C_{s,f} h_{fg} Pr_l^n} \right)^3$$

### Isolated wall superheat — Rohsenow
*[Incropera2011, p. 661, eq. rearranged 10.5]*

$$\Delta T_{\text{sat}} = \frac{r \cdot C_{\text{sf}}}{c_{p\text{l}}} \cdot \left[\frac{q}{\mu_{\text{l}} \cdot r} \cdot \sqrt{\frac{\sigma}{g \cdot (\rho_{\text{l}} - \rho_{\text{v}})}}\right]^{0.33} \cdot Pr^{m}$$

### Nucleate heat-transfer coefficient
*[Incropera2011, p. 661]*

$$\alpha_{\text{nb, Rohsenow}} = \frac{q}{\Delta T_{\text{sat}}}$$

### Surface-fluid constants — Rohsenow
*[Incropera2011, p. 662, eq. Table 10.1]*

| Surface–fluid combination | C<sub>s,f</sub> | n |
|---|---|---|
| Water–copper, scored | 0.0068 | 1.0 |
| Water–copper, polished | 0.0128 | 1.0 |
| Water–stainless steel, chemically etched | 0.0133 | 1.0 |
| Water–stainless steel, mechanically polished | 0.0132 | 1.0 |
| Water–stainless steel, ground and polished | 0.0080 | 1.0 |
| Water–brass | 0.0060 | 1.0 |
| Water–nickel | 0.006 | 1.0 |
| Water–platinum | 0.0130 | 1.0 |
| n-Pentane–copper, polished | 0.0154 | 1.7 |
| n-Pentane–copper, lapped | 0.0049 | 1.7 |
| Benzene–chromium | 0.0101 | 1.7 |
| Ethyl alcohol–chromium | 0.0027 | 1.7 |

---

## 5. Model 2: Tolubinsky–Kobasko

Tolubinsky gives the calculation equation. Kobasko uses the same equation for the real nucleate-boiling HTC.

### Real nucleate-boiling coefficient
*[KobaskoHtFundamentals]*

$$\alpha = \frac{q}{T_{\text{sf}} - T_{\text{s}}}$$

$$\Delta T_{\text{s}} = T_{\text{sf}} - T_{\text{s}}$$

### Bubble growth rate
*[KobaskoHtFundamentals]*

All fluid properties of the liquid and of the vapour are taken on the saturation line at \(T_s\).

$$W'' = d_0 \cdot f$$

### Inner characteristics of transient nucleate boiling
*[Kobasko2020Accuracy, p. 29, eq. Table IV]*

| Substance | d<sub>0</sub> [mm] | f [Hz] | W'' [m/s] |
|---|---|---|---|
| Water | 2.5 | 62 | 0.155 |
| 25% NaCl | 2.4 | 64.5 | 0.155 |
| 29% Na₂CO₃ | 2.4 | 65 | 0.156 |

A composition without a printed row, or a missing σ, r, ρ<sub>v</sub>, or liquid transport property, refuses this model.

### Capillary length
*[Tolubinsky1980, p. 148]*

$$l_* = \sqrt{\frac{\sigma}{g \cdot (\rho_{\text{l}} - \rho_{\text{v}})}}$$

### Capillary Nusselt number
*[Tolubinsky1980, p. 148]*

$$Nu = \frac{\alpha \cdot l_*}{\lambda_{\text{l}}}$$

### Boiling similarity number K
*[Tolubinsky1980, p. 148, eq. V.23]*

$$K = \frac{q}{r \cdot \rho_{\text{v}} \cdot W''}$$

### Liquid Prandtl number
*[Tolubinsky1980, p. 148]*

$$Pr_{\text{l}} = \frac{\nu_{\text{l}}}{a_{\text{l}}}$$

### Nusselt number
*[Tolubinsky1980, p. 148, eq. V.24]*

$$Nu = 75 \cdot K^{0.7} \cdot Pr_{\text{l}}^{-0.2}$$

### Heat-transfer coefficient from Nu
*[Tolubinsky1980, p. 148]*

$$\boxed{\alpha_{\text{nb}} = \frac{Nu \cdot \lambda_{\text{l}}}{l_*}}$$

### Expanded calculation equation
*[Tolubinsky1980, p. 148, eq. V.25]*

$$\frac{\alpha}{\lambda_{\text{l}}} \sqrt{\frac{\sigma}{g \cdot (\rho_{\text{l}} - \rho_{\text{v}})}} = 75 \cdot \left(\frac{q}{r \cdot \rho_{\text{v}} \cdot W''}\right)^{0.7} \cdot \left(\frac{a_{\text{l}}}{\nu_{\text{l}}}\right)^{0.2}$$

**Given heat-flux density q:** evaluate saturation properties and W'', compute l<sub>*</sub>, K, and Pr<sub>l</sub>, compute the Nusselt number, then α<sub>nb</sub>.

**Given wall superheat ΔT<sub>s</sub>:** K contains q, and q = α<sub>nb</sub> · ΔT<sub>s</sub>. The Nusselt equation is then implicit in α<sub>nb</sub>.

### Closed-form coefficient, given superheat
*[KobaskoHtFundamentals]*

$$\alpha_{\text{nb}} = c^{10/3} \cdot \Delta T_{\text{s}}^{7/3}$$

### Closed-form heat flux, given superheat
*[KobaskoHtFundamentals]*

$$q = c^{10/3} \cdot \Delta T_{\text{s}}^{10/3}$$

### Property prefactor c
*[KobaskoHtFundamentals]*

$$c = 75 \cdot \lambda_{\text{l}} \cdot \left[\frac{g \cdot (\rho_{\text{l}} - \rho_{\text{v}})}{\sigma}\right]^{1/2} \cdot \left(\frac{a_{\text{l}}}{\nu_{\text{l}}}\right)^{0.2} \cdot \left(\frac{1}{r \cdot \rho_{\text{v}} \cdot W''}\right)^{0.7}$$

### Given-q coefficient
*[KobaskoHtFundamentals]*

Saturation water with W'' = 0.155 m/s gives c ≈ 3.41.

$$\alpha = c \cdot q^{0.7}$$

### Effective coefficient referred to bath temperature
*[KobaskoHtFundamentals]*

$$\alpha_{\text{eff}} = \frac{q}{T_{\text{sf}} - T_{\text{bath}}}$$

---

## 6. Model 3: Cooper — Cooper

### Reduced-pressure nucleate coefficient — Cooper
*[Cooper1984, p. 790, eq. 8]*

$$\frac{h}{(q/A)^{0.67}}=55\,p_r^{0.12-0.2\log_{10}R_p}\,(-\log_{10}p_r)^{-0.55}\,M^{-0.5}$$

Units: \(h\) W/m²K, \(q/A\) W/m², \(R_p\) µm. Replace 55 by 95 for horizontal copper cylinders. General over the paper’s multi-fluid set. Default pool boiling stays Rohsenow.

---

## 7. Model 4: Stephan–Abdelsalam

Printed class numbers on p. 82 are (6)–(9). The page text says prefer “(5)–(8)”; use the printed class numbers. Code `stephan_abdelsalam` dispatches by `stephanClass`. Water Auto stays (6). A non-water request without a class uses (10). Cryogen (8) needs wall \(\lambda\rho c\).

### Water Nusselt number — Stephan, Abdelsalam
*[StephanAbdelsalam1980, p. 82, eq. 6]*

$$\mathrm{Nu}=0.246\cdot 10^7\,X_1^{0.673}X_4^{-1.58}X_3^{1.26}X_{13}^{5.22}$$

\(10^{-4}\le p/p_c\le 0.886\), contact angle \(45^\circ\).

### Hydrocarbon Nusselt number — Stephan, Abdelsalam
*[StephanAbdelsalam1980, p. 82, eq. 7]*

$$\mathrm{Nu}=0.0546\,(X_5^{0.5}X_1)^{0.67}X_{13}^{-4.33}X_4^{0.248}$$

\(5.7\cdot 10^{-3}\le p/p_c\le 0.9\), contact angle \(35^\circ\).

### Cryogen Nusselt number — Stephan, Abdelsalam
*[StephanAbdelsalam1980, p. 82, eq. 8]*

$$\mathrm{Nu}=4.82\,X_1^{0.624}X_9^{0.117}X_5^{0.257}X_3^{0.374}X_4^{-0.329}$$

\(4\cdot 10^{-4}\le p/p_c\le 0.97\).

### Refrigerant Nusselt number — Stephan, Abdelsalam
*[StephanAbdelsalam1980, p. 82, eq. 9]*

$$\mathrm{Nu}=207\,X_1^{0.745}X_5^{0.581}X_6^{0.533}$$

\(3\cdot 10^{-3}\le p/p_c\le 0.78\), contact angle \(35^\circ\).

### All-substance Nusselt number — Stephan, Abdelsalam
*[StephanAbdelsalam1980, p. 82, eq. 10]*

$$\mathrm{Nu}=0.23\,X_1^{0.674}X_5^{0.297}X_4^{0.371}X_{13}^{-1.73}X_2^{0.35}$$

Mean absolute error 22.3 %. Prefer the class equation when the fluid class is known.

### Stephan–Abdelsalam groups
*[StephanAbdelsalam1980, p. 82]*

$$X_1=\frac{\dot{q}d}{\lambda'T_s},\; X_2=\frac{a'^2\rho'}{\sigma d},\; X_3=\frac{c_p'T_s d^2}{a'^2},\; X_4=\frac{r d^2}{a'^2},\; X_5=\frac{\rho''}{\rho'},\; X_6=\frac{\nu'}{d'},\; X_9=\frac{(\rho c_p\lambda)_c}{\rho'c_p'\lambda'},\; X_{13}=\frac{\rho'-\rho''}{\rho'}$$

P. 73 nomenclature: \(c_p\) in \(\mathrm{kJ/(kg\cdot K)}\), \(r\) in \(\mathrm{kJ/kg}\), \(a'\) in \(\mathrm{m^2/s}\). \(X_3\) and \(X_4\) use those kJ units. Stored API properties stay SI and are converted only inside those two groups. Superscript \((')\) is saturated liquid and \(('')\) is saturated vapour, both at \(T_s\).

P. 83: \(\alpha\propto R_p^{0.133}\), \(R_p=1\,\mu\mathrm{m}\) assumed, \(0.1\le R_p\le 10\,\mu\mathrm{m}\). Simplified \(\alpha=c\dot{q}^n\) eqs. (11)–(14) use plotted \(c_i(p)\) and are not adopted.

---

## 8. Model 5: Hamilton micro-fin refrigerant — Hamilton, Kedzierski, Kaul

Use for refrigerant and refrigerant-mixture flow boiling in a micro-fin tube.

### Micro-fin refrigerant Nusselt number — Hamilton, Kedzierski, Kaul
*[HamiltonKedzierskiKaul2005, p. 10, eq. 6]*

$$\mathrm{Nu}=482.18\,\mathrm{Re}^{0.3}\,\mathrm{Pr}^{C_1}(P_r/P_c)^{C_2}\,\mathrm{Bo}^{C_3}(-\log_{10}(P_r/P_c))^{C_4}M_w^{C_5}1.1^{C_6}$$

$$C_1=0.51 x_q,\quad C_2=5.57 x_q-5.21 x_q^2,\quad C_3=0.54-1.56 x_q+1.42 x_q^2$$

$$C_4=-0.81+12.56 x_q-11.00 x_q^2,\quad C_5=0.25-0.035 x_q^2$$

$$C_6=\frac{(T_{LV}-T_{MV})\{279.8(x_v-x_l)-4298(T_d-T_b)/T_s\}}{T_s}$$

\(70\le G_r\le 370\,\mathrm{kg\,m^{-2}s^{-1}}\), \(0\le x_q\le 0.7\). \(C_6=0\) for pure refrigerants. Nu and all-liquid Re use hydraulic diameter and the actual inner surface area.

---

## 9. Optional second method: VDI H2 Gorenflo, printed pp. 757–792

Reference state: \(q_0=20\,\mathrm{kW/m}^2\), \(p_0^*=0.1\), copper, \(R_{a0}=0.4\,\mu\mathrm{m}\). Prefer \(\alpha_{0,\mathrm{exp}}\) from H2 Table 1 when the row is reliable. Code `gorenflo_pool` uses water exponents for water and (6a)/(7a) otherwise. Other fluids need a caller \(\alpha_0\). Missing wall material uses the copper ratio \(1\). Copper \(b_{\mathrm{Cu}}=35.35\,\mathrm{kW\,s^{0.5}/m^2K}\) from Table 2.

### Reduced nucleate coefficient — Gorenflo
*[VDI2010, p. 761, eq. 5]*

$$\frac{\alpha}{\alpha_0}=F_q\,F_{p^*}\,F_W$$

### Heat-flux factor — Gorenflo
*[VDI2010, p. 761, eq. 6]*

$$F_q=\left(\frac{q}{q_0}\right)^n$$

### Heat-flux exponent, other fluids — Gorenflo
*[VDI2010, p. 762, eq. 6a]*

$$n(p^*)=0.95-0.3\,p^{*0.3}$$

### Heat-flux exponent, water — Gorenflo
*[VDI2010, p. 762, eq. 6b]*

$$n(p^*)=0.9-0.3\,p^{*0.15}$$

### Reduced-pressure factor, other fluids — Gorenflo
*[VDI2010, p. 762, eq. 7a]*

$$F(p^*)=0.7\,p^{*0.2}+4p^*+\frac{1.4p^*}{1-p^*}$$

### Reduced-pressure factor, water — Gorenflo
*[VDI2010, p. 762, eq. 7b]*

$$F(p^*)=1.73\,p^{*0.27}+6.1\,p^{*2}+\frac{0.68\,p^{*2}}{1-p^{*2}}$$

### Reference coefficient from \(P_f\) — Gorenflo
*[VDI2010, p. 765, eq. 8]*

$$\alpha_{0,\mathrm{calc}}=3.58\,P_f^{0.6},\qquad P_f=\frac{(dp/dT)_{\mathrm{sat}}}{\sigma}$$

\(\alpha_0\) in kW/m²K. \(P_f\) in \(\mu\mathrm{m\,K}^{-1}\). \((dp/dT)_{\mathrm{sat}}\) and \(\sigma\) at \(p_0^*=0.1\).

### Wall factor — Gorenflo
*[VDI2010, p. 770, eq. 9c]*

$$F_W=\left(\frac{R_a}{R_{a0}}\right)^{2/15}\left[\frac{(\lambda\rho c)}{(\lambda\rho c)_{\mathrm{Cu}}}\right]^{0.25}$$

---

## 10. Water, 1 atm — Agma, Yildiz

`AgmaYildiz2024` reports polished-copper water boiling at atmospheric pressure. Table 2 p. 1810 reprints Rohsenow, Forster–Zuber, Pioro, Kutateladze, Kruzhilin, and Cooper with \(C=95\). Those reprints are not a substitute for the Incropera / Cooper originals.

---

## 11. Duration of Transient Nucleate Boiling

Duration τ<sub>nb</sub>, superheats ϑ<sub>I</sub> and ϑ<sub>II</sub>, factor Ω, and form coefficient k<sub>F</sub> are in [HTC_05_TRANSIENT_NUCLEATE_DURATION.md](HTC_05_TRANSIENT_NUCLEATE_DURATION.md).

---

## 12. Comparative Validation Summary

| Model | Key Sensitivity |
|---|---|
| **Rohsenow** | Highly sensitive to the selected C<sub>sf</sub> value. |
| **Tolubinsky–Kobasko** | α follows q<sup>0.7</sup> once W'' and saturation properties are fixed. Duration τ<sub>nb</sub> is in [HTC_05](HTC_05_TRANSIENT_NUCLEATE_DURATION.md). |
| **Cooper** | Reduced pressure, molecular weight, and \(R_p\). |
| **Stephan–Abdelsalam** | Fluid class; general eq. (10) has larger error. |
| **Hamilton** | Refrigerant, quality, and micro-fin geometry. |
| **VDI H2 Gorenflo** | Reduced pressure, heat flux, \(\alpha_0\), and wall roughness / material. Printed pp. 757–792. |
| **Jamialahmadi electrolyte** | Salt, \(C\), heat flux, and heater-specific \(\alpha_0=5\,\mathrm{kW/m^2K}\). Eq. (41), p. 741. |

---

## 13. Printed calculated HTC checkpoints

The test dataset `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json` stores only numbers the source prints as a calculated nucleate-boiling result. The spec reads those cells, evaluates the pool-boiling calculator, and compares. Signed calculator-minus-printed differences live in `nucleate-boiling-htc-checkpoint-register.data.ts`.

| Source | Printed calculated HTC | Calculator comparison |
|---|---|---|
| `Mikheev1977` Example 4-1, p. 137 | water, \(q=1.5\times 10^6\,\mathrm{W/m^2}\): \(7.05\times 10^4\) at 10 bar, \(1.86\times 10^5\) at 100 bar | Auto Rohsenow at the printed \(\Delta t\); recorded deviation |
| `VDI2010` Example 1, p. 776 | water, 100 bar: \(\alpha_1=15.77\), \(\alpha_2=70.0\,\mathrm{kW/m^2K}\) | Gorenflo at the printed \(\Delta T\); recorded deviation |
| `VDI2010` Table 1, p. 768 | water \(\alpha_{0,\mathrm{calc}}=4.13\,\mathrm{kW/m^2K}\) from printed \(P_f=1.268\) | Eq. (8) matches the printed last digit |
| `VDI2010` Example 2, p. 777 | R22 calculated \(\alpha\) steps | stored; other-fluid Gorenflo evaluates; R22 inputs are not closed |
| `KobaskoHtFundamentals` Table 7, p. 12 | water salt solution; table label “water solution”; Tolubinsky 152248 / 193929 / 224989 / 271273 \(\mathrm{W/m^2K}\) | stored; salt, concentration, \(T_s\), \(W''\), and properties are not printed |

Incropera Example 10.1 prints Rohsenow \(q''_s=836\,\mathrm{kW/m^2}\), not \(h\). Jamialahmadi 2004 prints figures, not a calculated \(\alpha\) table.

Figure reads of heat flux and HTC are a separate test dataset under `shared/processed/heat-transfer/`. Tolubinsky 1980 Figs. 56, 57, 58, 59, 63, and 64 are `tolubinsky1980/figure-reads.json`. The continuation list is [`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](../../plans/HTC_HEAT_FLUX_FIGURE_CHECKLIST.md). Those reads are not printed checkpoints.

---

## 14. References

**Refs** ([REFERENCES](../../REFERENCES.md)):

- [107] `Incropera2011`
- [125] `Tolubinsky1980`
- [89] `KobaskoHtFundamentals`
- [152] `Kobasko2020Accuracy`
- [93] `Kutateladze1979`
- [122] `Cooper1984`
- [121] `StephanAbdelsalam1980`
- [160] `HamiltonKedzierskiKaul2005`
- [161] `AgmaYildiz2024`
- [41] `VDI2010`
- [156] `IsachenkoHeatTransfer`
- [170] `JamialahmadiHelalizadehMullerSteinhagen2004`
- [21] `Mikheev1977`
