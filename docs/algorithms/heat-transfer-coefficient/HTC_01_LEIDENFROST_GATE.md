# Leidenfrost Temperature: Tested Fluids and Model Gate

> **Role:** Chooses the model for \(T_{\text{Leidenfrost}}\) from the liquid, its flow, and its subcooling. Parent: [HTC_01_CRITICAL_FLUX.md §4](HTC_01_CRITICAL_FLUX.md).
>
> **Status:** `LeidenfrostGateService` applies the rows below. The HTC regime hint calls that service. `POST /thermodynamics/leidenfrost` returns the gate value, or one forced method when `method` is set. Film-boiling \(\Delta T\) below \(120\,\text{K}\) still attaches the Incropera water warning.
>
> **Author:** Pavlo Zakhovalko, 28 December 2026. © 2026

## 1. Sources

The sources below are registered in `references.json`.

| Short name | Source |
|---|---|
| Darr review | Darr, Dong, Glikin, Hartwig, Chung, *Rewet Temperature Correlations for Liquid-Nitrogen Boiling Pipe Flows*, undated manuscript |
| Bernardin 1999 | Bernardin, Mudawar, *J. Heat Transfer* 121, 894–903 (1999) |
| Cai 2020 | Cai, Mudawar, Liu, *Int. J. Heat Mass Transfer* 156, 119854 (2020) |
| Ahmad 2024 | Ahmad, Meyer, Hartwig, Mudawar, *Int. J. Heat Mass Transfer* 234, 126099 (2024) |
| Carbajo 1985 | Carbajo, *Nuclear Engineering and Design* 84, 21–52 (1985). Original available |
| Pron'ko 1978 | Pron'ko, Bulanova, *J. Engineering Physics* 34(5), 534–538 (1978) |
| Iloeje 1972, 1975 | Iloeje, Plummer, Rohsenow, Griffith. N₂ tube report (1972). Water journal paper, *J. Heat Transfer* 97, 166–172 (1975) |
| Peterson–Bajorek 2002 | Peterson, Bajorek, ICONE10-22520. Water vertical cylinders |
| Groeneveld–Stewart 1982 | Groeneveld, Stewart, 7th Int. Heat Transfer Conf. Equation from Carbajo 1985, p. 41 |
| Simencio Otero 2018 | Simencio Otero, Viscaino, Xu, Gu, Totten, Canale, *Materials Performance and Characterization* (2018). Vegetable and petroleum oils |
| Simêncio 2016 | Simêncio, Simencio Otero, Canale, Totten, *La Metallurgia Italiana* 3 (2016). Soybean, palm and petroleum oils |
| Kanamori 2020 | Kanamori, Ju, *Materials Transactions* 61(5), 884–892 (2020). Steel disk in quenching oil |
| Ma 2003 | Ma et al., *Proc. 4th Int. Conf. on Quenching and the Control of Distortion*, Beijing (2003). Mineral oil |

**Errors are not comparable between sources.** Darr divides by the measured superheat \(\Delta T\). Cai and Ahmad divide by an absolute temperature, so their percentages look much smaller. At 450 K, 8 % is 36 K.

## 2. Fluids each model was tested on

Models listed in the Darr review, plus the Ahmad 2024 cryogen correlations.

| Model | Tested fluids and conditions | Result | Gate use |
|---|---|---|---|
| Baumeister–Simon 1973 | Liquid metals, cryogens, hydrocarbons, water (original abstract). Acetone, benzene, water, FC-72 droplets on polished aluminium (Bernardin 1999, Table 6) | Within 4, 4, 14 and 12 K. Cryogens at rest, clean surface: 25 % (Ahmad 2024) | Last row for a pure liquid that left the rows above |
| Kalinin 1975 | He, H₂, N₂, Ar at rest (Ahmad 2024) | Best earlier model on clean surfaces: 14 %. Poor on coated or oxidized surfaces: 61 % | **Cryogens at rest** |
| Ahmad 2024 eqs. (3)–(8) | Saturated pool boiling of He, H₂, N₂, Ar on flat plates, clean and treated surfaces | \(T_{\min}\) MAE 9.05 % clean, 7.7 % treated. \(q''_{\min}\) MAE 21.5 % clean, 25.22 % treated | **Cryogenic liquids**. Gate row stays Kalinin. A forced call evaluates these formulas |
| De Salve–Panella 1982 | Water reflooding a 10 mm tube (original); N₂ in pipe flow (Darr review) | N₂: 19 % of \(\Delta T\), best earlier model over the full flow range | **Cryogens in pipe flow** |
| Carbajo 1985 | Saturated: water, ethanol, acetone, benzene, CCl₄ (Table 4). Subcooled: water on copper, chromium-plated copper, stainless steel and Zircaloy (Figs. 17, 18; Table 7) | Table 4: within 7 K. The general form excludes cryogens and liquid metals (p. 43). No oil data | Subcooled water immersion inside 50 K on stainless steel, 80 K on copper, and below 1.5 MPa |
| Berenson 1961 | *n*-Pentane, CCl₄, horizontal plate, 1 atm. Property model for other pure liquids | Normal fluids 14 %; N₂ 41 %; He 698 % (Cai 2020). Too high above 0.4 MPa for water and 0.2 MPa for ethanol (Carbajo 1985, p. 35) | Saturated pool at or below those pressures, when Henry wall properties are missing |
| Henry 1974 | Water, *n*-pentane, ethanol, Freon-11, sodium, potassium; saturated and subcooled (Darr review, p. 9) | Normal fluids 20 %; cryogens 208 % (Cai 2020). Too high at high pressure; weak subcooling effect (Carbajo 1985, pp. 35–39) | Pool boiling of those fluids at or below the Berenson pressure limits, when wall \(k\), \(\rho\), \(c_p\) are known |
| Spiegler 1963 | Water, alcohols, refrigerants, hydrocarbons, CCl₄, FC-72, N₂, He at rest (Cai 2020) | Normal fluids 8 %; N₂ 7 %; He 23 %. Ignores pressure and wall | Cross-check only |
| Lienhard 1976 | Same data as Spiegler | Normal fluids 13 %; cryogens 14 % | Cross-check only |
| Iloeje 1975 | Water, 1000 psia, vertical Inconel tube, quality 0.3–1.0. Fit at \(40\,000\)–\(50\,000\) and \(100\,000\,\mathrm{lbm}/(\mathrm{hr}\cdot\mathrm{ft}^2)\) | Scale on the tube raised the measured values. N₂ pipe: 345 % | Water forced vertical flow inside that pressure and mass-flux range |
| Groeneveld–Stewart 1982 | Water. Carbajo recommends eqs. (46)–(47) for water | At 1 atm and \(x=0\) the printed value is \(289^\circ\mathrm{C}\), high against other data (Carbajo 1985, p. 41) | Water above 0.4 MPa and below \(P_c\) |
| Peterson–Bajorek 2002 | Water vertical cylinders, 0.101–3.0 MPa, subcooling to \(34^\circ\mathrm{C}\). 316 stainless steel, 1018 carbon steel, Zircaloy-4 | Bias 1.1 K with roughness, −0.5 K without | Water vertical cylinder inside that pressure and subcooling range |
| Dhir 1979 | Water, spheres, subcooling | Check only | None |
| Simon–Simoneau 1968 | N₂, vertical flow in a heated tube. Followed the heating path, not quenching | N₂ pipe: 53 % | None |
| Bernardin–Mudawar 2002 | Water on aluminium, nickel, silver; FC-72 on aluminium | Within a few degrees; acetone 42 K low. Needs surface cavity data | None |
| Schroeder-Richter–Bartsch 1990 | Benzene, water, FC-72 droplets on aluminium | 5, 51 and 26 K high. N₂ pipe: 25 % | None |
| Blander–Katz 1975; Lienhard 1982 | N₂ pipe only (Darr review) | 51 %; 40 % | None |
| Darr eqs. (27), (28) | N₂, upward and downward pipe flow | 6–9 %; 7.5 %. Fitted to the same data; (28) is misprinted | None |

## 3. Gate

Apply the first row whose fluid and printed boundary contain the case. A case outside that boundary continues to the next row. Missing inputs of the selected row give no value and do not fall through. CMS page `/info/processes/htc/details/leidenfrost` holds this diagram and the rows.

```mermaid
flowchart TB
  start(["Leidenfrost request"]) --> forced{"method set?"}
  forced -->|Yes| named["Evaluate that method"]
  forced -->|No| first["First matching row"]
  first --> r1["1 Curve: film collapse"]
  first --> r9["9 Water > 0.4 MPa: Groeneveld-Stewart"]
  r1 --> r2["2 Oil, polymer, mixture: no value"] --> r3["3 Salt solution: no value"] --> r4["4 Water droplet: 440 K"] --> r5["5 Cryogen pipe flow: held"] --> r6["6 Cryogen at rest: Kalinin"] --> r7["7 Iloeje window: Iloeje"] --> r8["8 Peterson window: Peterson-Bajorek"]
  r9 --> r10["10 Water immersion: Carbajo"] --> r11["11 Other liquid, p/pc <= 0.16: Baumeister-Simon"] --> r12["12 Other liquid, known wall: Carbajo"] --> r13["13 Water, known wall: Henry"] --> r14["14 Saturated pool: Berenson"] --> r15["15 Other pure liquid: Baumeister-Simon"]
```

| # | Fluid and boundary | Model | Outside the boundary |
|---|---|---|---|
| 1 | A measured cooling curve exists for this liquid | Read film collapse from the curve | — |
| 2 | Oil, polymer or other mixture, no curve | **No value**, message "measured curve required". Vegetable oils degrade instead of boiling (Simencio Otero 2018), so they have no \(T_{\text{sat}}\) for the formulas | — |
| 3 | Salt solution, no curve | **No value**; no model above was tested on one. Additives raise the temperature (Carbajo 1985, p. 35) | — |
| 4 | Water droplet | Printed spheroid temperature \(440\,\mathrm{K}\). Subcooling does not change a single-droplet Leidenfrost temperature | Immersion rows do not apply |
| 5 | Cryogen in pipe flow, \(G > 0\) | De Salve–Panella is held; the row returns no value | The formula is coded for the later Figure 5 check |
| 6 | Cryogen at rest | Kalinin 1975 | Warn for all except He, H₂, N₂, Ar, and for coated or oxidized walls. Ahmad 2024 is the recommended saturated-pool cryogen model after the wall check in §4 |
| 7 | Water, forced vertical tube flow, \(X_E \ge 0\), pressure within 2 % of the 1000 psia data, \(40\,000 \le G \le 100\,000\,\mathrm{lbm}/(\mathrm{hr}\cdot\mathrm{ft}^2)\) | Iloeje 1975 eq. (6) | Leave this row. Pool flow at rest is outside the mass-flux range |
| 8 | Water, vertical cylinder, \(0.101\)–\(3.0\,\mathrm{MPa}\), subcooling \(0\)–\(34\,\mathrm{K}\) | Peterson–Bajorek eqs. (6) or (8) | Leave this row |
| 9 | Water, \(P > 0.4\,\mathrm{MPa}\) and \(P < P_c\) | Groeneveld–Stewart, Carbajo eqs. (46)–(47). Positive quality is taken as zero. Omitted quality uses \(x = -c_p\Delta T_{\mathrm{sub}}/h_{fg}\) | Leave this row. At 1 atm the printed \(289^\circ\mathrm{C}\) is high against other data |
| 10 | Water immersion, \(P < 1.5\,\mathrm{MPa}\), known wall. Stainless and carbon steel: every subcooling. Copper: saturation to \(80\,\mathrm{K}\). Other walls: subcooled, to \(50\,\mathrm{K}\) | Steel: the larger of Carbajo eq. (55) and Kalinin 1987 eq. (62). Other walls: Carbajo eq. (55) | Steel above \(50\,\mathrm{K}\) keeps the value and warns, since Carbajo printed no data there. Other walls leave this row |
| 11 | Other pure liquid, wall \(k\), \(\rho\), \(c_p\) and atomic weight known, \(p/p_c \le 0.16\) | Baumeister–Simon | Row 12 |
| 12 | Other pure liquid, known wall, \(p/p_c > 0.16\) or no atomic weight | Carbajo general form, without the bath term | Warns: scatter about ×1.4, and the value is for a boiling bath |
| 13 | Water at or below \(0.4\,\mathrm{MPa}\) that left row 10, wall known | Henry | Leave this row above that pressure |
| 14 | Saturated pool of a pure liquid, wall properties missing. Water at or below \(0.4\,\mathrm{MPa}\). Ethanol at or below \(0.2\,\mathrm{MPa}\) | Berenson eq. (40) | Leave this row above those two pressure limits |
| 15 | Any other pure liquid | Baumeister–Simon | Warn unless water, acetone, benzene or FC-72. An alloy without a supplied atomic weight returns no value |

Rules for every row:

- Return the model name and any warning with the value. Every formula result is an estimate: roughness and contamination alone moved water on aluminium from 171 to 280 °C (Bernardin 1999, Table 4).
- Warn above \(p/p_c = 0.16\). Except for helium, Ahmad 2024 found no cryogen data above it, and the critical-temperature models hold only well below \(p_c\) (Cai 2020).
- Cryogens are a named list (He, H₂, Ne, N₂, Ar, O₂, CH₄), not a temperature threshold.
- A wall without a printed Carbajo subcooling bound uses the stainless-steel bound of \(50\,\mathrm{K}\).
- Water-only rows 7–10 return no value for another liquid. They do not run outside their fluid.

Row 1 follows the oil rule in [QUENCH_ENGINE.md](../../plans/QUENCH_ENGINE.md). 24 curves for mineral, soybean and sunflower oil are stored in `shared/processed/heat-treatment/cooling-curves/`. Each curve now has a film-collapse temperature or a recorded absence of a film minimum in `quenchant-model-parameters/brito_film_collapse.json`. A peak below \(1\,\mathrm{K/s}\) is treated as logger noise. A peak below half the main peak is not taken as the film-stage peak.

### Oils: published film-collapse temperatures

Still bath at 60 °C, quenched from 850 °C, Inconel 600 probe, **centre** thermocouple.

| Oil | 15 mm probe (Simencio Otero 2018, Table 3) | 12.5 mm probe (Simêncio 2016, Table 5) |
|---|---|---|
| Petroleum, slow (H100) | 678 °C | — |
| Petroleum, conventional (HG) | — | 715 °C |
| Petroleum, fast (HKM) | 737 °C | 770 °C |
| Palm | 729 °C | 683 °C |
| Soybean | 787 °C | 790 °C |
| Coconut, corn, sunflower, canola, peanut, cottonseed | 720, 765, 776, 778, 786, 795 °C | — |

Except for palm oil, the vegetable oils showed minimal film boiling (Simencio Otero 2018), so their values mark a weak transition, not the end of a stable film.

**One oil does not have one temperature:**

- **Orientation:** on a horizontal stainless-steel disk the film collapsed at 816 °C on the top face and 525 °C on the bottom face, in the same quench (Kanamori 2020, pp. 888–889).
- **Position:** on the HKM probe the surface left film boiling at about 780, 725 and 675 °C at 2, 15 and 30 mm from the lower end (read from Simencio Otero 2018, Fig. 12). The wetting front moves upward.
- **Probe material:** a silver probe reads 80–100 °C lower than steel (Kanamori 2020, p. 884).
- **Probe size:** the two columns above differ by 33 °C for HKM and 46 °C for palm oil.

**Reading it from a curve:** take the temperature where the cooling rate, or the heat transfer coefficient, has its minimum between the first peak and the main nucleate-boiling peak. Ma 2003 (p. 3, Fig. 6) reads about 650 °C this way for mineral oil T-7-A on a stainless-steel probe. Store the probe material, size, thermocouple position and face with the value. If there is no such minimum, report no film stage.

## 4. Formulas confirmed on page images

### Baumeister–Simon, SI units
*[Bernardin 1999, p. 894, eq. (1)]*

$$T_L = T_f + \frac{0.844\,T_c\left\{1-\exp\left(-0.016\left[\dfrac{(\rho_s/A_t)^{1.33}}{\sigma_f}\right]^{0.5}\right)\right\} - T_f}{\exp(3.066\cdot10^6\beta)\,\operatorname{erfc}(1758\sqrt{\beta})}, \qquad \beta = \frac{1}{(k\rho c_p)_s}$$

\(A_t\) is the **atomic weight** of the wall material. Temperatures are absolute. This form replaces the inconsistent ones in the Darr review. With approximate properties it gives 127, 162, 143 and 100 °C for acetone, benzene, water and FC-72, against 130, 171, 156 and 102 °C printed in Table 6. Repeat this check with sourced properties as a unit test.

### Kalinin
*[Ahmad 2024, p. 4, Table 1]*

$$T_L = T_{\text{sat}} + (T_c - T_{\text{sat}})\left[0.16 + 2.4\left(\frac{(k\rho c_p)_f}{(k\rho c_p)_w}\right)^{1/4}\right]$$

The Darr review prints a different Kalinin form, from 1969. Ahmad 2024 also prints new cryogen correlations, eqs. (3)–(8) below. Those correlations can be used for cryogenic liquids: saturated pool boiling of He, H₂, N₂ and Ar. The gate row for a cryogen at rest remains Kalinin 1975. A forced `ahmad-2024` call evaluates eqs. (3)–(8).

### Ahmad 2024, cryogenic liquids
*[AhmadMeyerHartwigMudawar2024, pp. 19, 21–22, eqs. (3)–(8)]*

Saturated pool boiling of He, H₂, N₂ and Ar. Properties of the liquid, vapour and wall are taken at \(T_{\mathrm{sat}}\). \(\delta\) is coating thickness in m, \(k_c\) coating conductivity, \(\theta\) inclination in degrees.

$$T_{\min} = T_{\mathrm{sat}} + (T_c - T_{\mathrm{sat}})\left[-9.1 + 12\left(\frac{(k\rho c_p)_f}{(k\rho c_p)_w}\right)^{0.025}\right] S_T$$

Clean surface: \(S_T = 1\). Oxidized surface: \(S_T = 2.3\). Coated surface:

$$S_T = \frac{(\delta - 1.2999\cdot 10^{-6})^{0.042}}{(0.06\,k_c)^{0.247}(\theta + 0.2)^{0.012}}$$

The coated form needs \(\delta > 1.30\,\mu\mathrm{m}\).

$$q''_{\min} = 0.043\left[\frac{c_{p,g} k_g^2}{\mu_g}\rho_g g(\rho_f - \rho_g)\right]^{0.567}\left[-0.107 + 0.38\,(\Delta T_{\min})^{0.39}\right]^{3.094} S_q$$

\(\Delta T_{\min}\) is the clean-surface superheat from the \(T_{\min}\) equation with \(S_T = 1\). Clean surface: \(S_q = 1\). Oxidized surface: \(S_q = 2.18\). Coated surface:

$$S_q = \frac{(\delta - 1.28\cdot 10^{-6})^{0.1}}{(0.132\,k_c)^{0.43}(\theta + 0.05)^{0.07}}$$

The fit is mostly copper and liquid helium. On the default `aisi_304` wall the \(T_{\min}\) form can exceed \(T_c\) for N₂ and H₂. Keep Kalinin as the gate row until that wall check is repeated with sourced properties. No O₂ or CH₄ points were in the fit. Except for helium, the paper found no cryogen data above \(p/p_c = 0.16\).

### De Salve–Panella
*[Darr review, p. 19, Table 1]*

$$T_L = T_{\text{sat}} + \frac{0.29\,(0.844\,T_c - T_{\text{sat}})(1 + 0.279\,G^{0.49})}{\exp(3.06\cdot10^6\beta)\,\operatorname{erfc}(1751.5\sqrt{\beta})}, \qquad G\ \text{in kg/(m²·s)}$$

Carbajo 1985 (p. 39, eq. 29) prints the liquid temperature \(T_f\) where the Darr review prints \(T_{\text{sat}}\). The two agree only for saturated liquid. The flow term comes from Iloeje, whose range is \(G = 54\) to \(136\) kg/(m²·s) (Carbajo 1985, p. 36).

### Kalinin 1987
*[Kalinin, Berlin, Kostiouk 1987, pp. 316–317, eqs. (62), (63)]*

$$\Delta T_K = (T_c - T_{\text{bath}})\left(0.16 + 2.5\sqrt{\beta} + \beta^2\right)\frac{1+\cos\theta}{2}, \qquad \Delta T_1 = 0.6\,\Delta T_K$$

\(\beta\) is the ratio defined under Carbajo below. The angle \(\theta\) for water is assumed: 54° on a clean wall, 0° on an oxidized one. Another liquid needs `contactAngle_deg`.

### Carbajo
*[Carbajo 1985, pp. 42–45, eqs. (55), (57), (59), (63)–(66)]*

$$\Delta T_{\text{MFB}} = \Delta T_{\text{iso}}(1+\beta\gamma)(1+0.1\,G^{0.4}) + a\,\Delta T_{\text{sub}}, \qquad \beta = \sqrt{\frac{(k\rho c_p)_f}{(k\rho c_p)_w}}$$

$$\Delta T_{\text{iso}} = \frac{T_c - T_{\text{sat}}}{271.4\sqrt{\mu_f}}\ \text{(water)}, \qquad \Delta T_{\text{iso}} = \frac{1.372\cdot10^6}{T_c^{2.3}}\left(\frac{T_c - T_{\text{sat}}}{\sqrt{\mu_f}}\right)^{1/2}\ \text{(general)}$$

$$a = \frac{4180}{c_{p,f}}\,\frac{h_{fg}}{h_f}\left\{\beta\,\frac{h_{fg}}{c_{p,w}\,\Delta T_{\text{iso}}}\right\}^{0.1}$$

Printed shortcuts for water below 1.5 MPa, kept as checks and not used by the gate:

$$\Delta T_{\text{MFB}} = 6.8\,\Delta T_{\text{sub}} + 130\ \text{(stainless steel)}, \qquad \Delta T_{\text{MFB}} = 7.5\,\Delta T_{\text{sub}} + 140\ \text{(Zircaloy)}$$

- The gate evaluates eq. (55) for stainless steel and Zircaloy as well. Eqs. (65) and (66) stay printed checks.
- \(\gamma\) is the surface factor: 1 for smooth, fully wetted walls. When the caller omits it, the gate takes Table 6 (p. 44) for the wall metal: stainless steel 7.34 clean and 12.11 oxidized, carbon steel 2.89 and 5.06, copper 2.35 and 14.81. Two printed values for one surface are averaged. The clean and oxidized labels for carbon steel are assumed. Other walls use 1 with a warning.
- Use \(G = 0\) up to 2 kg/(m²·s), and \(G = 400\) above 400. When the caller omits \(G\), the HTC path uses \(G = \rho_f w\) from the bath density and the flow velocity.
- Valid for flat or large-diameter bodies. The result is the **surface** temperature.
- \(h_f\) depends on the enthalpy zero point, so \(a\) is safe only for water with the usual 0 °C reference.
- Check: \(\Delta T_{\text{iso}}\) for water, ethanol and benzene comes out at 60, 70 and 71 K, against 60, 69.7 and 70 K printed. For N₂ the general form gives over 1000 K, which confirms the exclusion.

Carbajo's reprint of Baumeister–Simon (p. 37, eq. 23) has the exponent \(1/3\) in the wetting term. For water on aluminium that gives 77 °C, below boiling. Keep the Bernardin 1999 form above.

## 5. What else the sources say

| Model | Finding | Source |
|---|---|---|
| Kalinin | N₂ at rest, calculated against measured: stainless steel 122 / 115 K, copper 99 / 110 K, fluoroplastic coating 203 / 180 K | Own check with approximate properties, against Pron'ko 1978, Table 1 |
| Baumeister–Simon | Same data: 118, 107 and 298 K. Slightly better on metals, unusable on the coating | Same check |
| Berenson | Too high above 0.4 MPa for water and 0.2 MPa for ethanol | Carbajo 1985, p. 35 |
| Berenson | N₂ in an Inconel tube: within 6 % of the measured superheat, which did not depend on mass flux. This contradicts the Darr review | Iloeje 1972 |
| Henry | Too high at high pressure; far too weak a subcooling effect | Carbajo 1985, pp. 35–39 |
| Iloeje | Fitted to water at 6.9 MPa on a tube with scale, which the authors say raised the values | Iloeje 1975, eqs. (5)–(6) |
| Spiegler | Too high near 1 atm. Falls below saturation above 11 MPa for water | Carbajo 1985, p. 37 |
| Lienhard | Higher than Spiegler; also too high for water near 1 atm | Carbajo 1985, p. 37 |
| Groeneveld–Stewart 1982 | Recommended for water under pressure. Gate row 9 above 0.4 MPa | Carbajo 1985, p. 41 |
| Peterson–Bajorek 2002 | Water vertical-cylinder correlation. Gate row 8 inside 0.101–3.0 MPa and 34 K subcooling | ICONE10-22520, p. 7 |
| Berenson and Henry | Pool models inside the Carbajo pressure limits. Gate rows 14 and 13 | Berenson 1961; Carbajo 1985, p. 35 |
| Subcooling | No effect on single water droplets at 10, 40 and 80 K subcooling. The strong effect in Carbajo applies to immersion only, so gate row 10 must not be used for droplets | Bernardin 1999; Carbajo 1985, p. 35 |

## 6. Decisions and remaining checks

- **Gate rows:** §3 is the rule. A case outside a method’s fluid or printed boundary leaves that row. `POST /thermodynamics/leidenfrost` with `method` evaluates that method even outside the gate order and warns.
- **Pressurised water:** Groeneveld–Stewart is gate row 9 above 0.4 MPa. Formulas: [HTC_01_MINIMUM_FILM_CHECKS.md](HTC_01_MINIMUM_FILM_CHECKS.md).
- **Carbajo subcooling:** steel stays in row 10 above 50 K and warns. Copper leaves row 10 above 80 K. The next matching row is then used. The default HTC wall `aisi_304` takes poly \(\lambda\) and table \(\rho\), \(c_p\) from `aisi-304`. A one-point density stays constant. A table temperature outside the knot range clamps to that range.
- **Alloy atomic weight:** Baumeister–Simon uses \(A_t\) for a pure element or a caller-supplied value. Without it, another liquid on a known wall uses row 12.
- **Values before and after 30 December 2026**, superheat in K:

| Case | Measured | Before | Now |
|---|---|---|---|
| Water, copper, saturated | 76–97 | 246 | 63 with \(\gamma = 1\) |
| Water, AISI 304, 20 °C bath | still falling at 687–783 | 429 | 632 with \(\gamma = 1\) |
| Water, AISI 316 cylinder, saturated | 274 | 425 | 425, with a warning |
| Acetone, copper | 82–84 | 139 | 85 |
| Benzene, Teflon-coated copper | 101 | 137 | 102 |
| R12, nickel, 7 bar | 84 | 266 | 125 |
| R114, nickel, 3 bar | 84 | 165 | 45 |

- **R114 at 3 bar** is now too low instead of too high. It is inside \(p/p_c \le 0.16\), where Baumeister–Simon is the better method over 21 stored points (×1.24), but not for this one. Row 12 would give 103 K.
- **Mikheev Fig. 4-21 and Tolubinsky Fig. 126:** not digitised. Water has no Mikheev table value.
- **De Salve–Panella:** still held until Figure 5 is reproduced. Gate row 5 returns no value.
- **Oils:** the 24 curves have been read. A short film stage at 1 Hz can be missed, and those curves report no film stage.
- **FC-72:** `perfluorohexane` has no sourced liquid surface tension. A saturated pool case selects Berenson, which also needs that surface tension, so the row returns no value.
- **Ahmad 2024:** eqs. (3)–(8) are coded. The gate still returns Kalinin for a cryogen at rest. A forced `ahmad-2024` call returns \(T_{\min}\) and \(q''_{\min}\) for He, H₂, N₂ and Ar.
- **Cross-checks:** Spiegler, Lienhard 1976 and Dhir stay off the gate. A forced call evaluates them.
- **Other liquids above \(p/p_c = 0.16\):** row 12 stays the Carbajo general form. On the eight Hesse nickel-tube minima of R114 and R12 the typical \(\Delta T_2\) error is ×1.37. Kalinin 1987 (62), Lienhard 1976, Henry and Berenson are worse, and Baumeister–Simon falls below saturation. A fitted cap of \(1.5(T_c - T_{sat})\) is not a gate method.
