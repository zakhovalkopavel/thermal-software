# Leidenfrost Temperature: Tested Fluids and Model Gate

> **Role:** Chooses the model for \(T_{\text{Leidenfrost}}\) from the liquid, its flow, and its subcooling. Parent: [HTC_01_CRITICAL_FLUX.md §4](HTC_01_CRITICAL_FLUX.md).
>
> **Status:** implemented 2026-12-28 in `LeidenfrostGateService`. The HTC regime hint calls that gate. Film-boiling \(\Delta T\) below \(120\,\text{K}\) still attaches the Incropera water warning.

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
| Iloeje 1972, 1973 | Iloeje, Plummer, Rohsenow, Griffith, MIT reports on film-boiling collapse in N₂ (1972) and water (1973) |
| Simencio Otero 2018 | Simencio Otero, Viscaino, Xu, Gu, Totten, Canale, *Materials Performance and Characterization* (2018). Vegetable and petroleum oils |
| Simêncio 2016 | Simêncio, Simencio Otero, Canale, Totten, *La Metallurgia Italiana* 3 (2016). Soybean, palm and petroleum oils |
| Kanamori 2020 | Kanamori, Ju, *Materials Transactions* 61(5), 884–892 (2020). Steel disk in quenching oil |
| Ma 2003 | Ma et al., *Proc. 4th Int. Conf. on Quenching and the Control of Distortion*, Beijing (2003). Mineral oil |

**Errors are not comparable between sources.** Darr divides by the measured superheat \(\Delta T\). Cai and Ahmad divide by an absolute temperature, so their percentages look much smaller. At 450 K, 8 % is 36 K.

## 2. Fluids each model was tested on

All models listed in the Darr review.

| Model | Tested fluids and conditions | Result | Gate use |
|---|---|---|---|
| Baumeister–Simon 1973 | Liquid metals, cryogens, hydrocarbons, water (original abstract). Acetone, benzene, water, FC-72 droplets on polished aluminium (Bernardin 1999, Table 6) | Within 4, 4, 14 and 12 K. Cryogens at rest, clean surface: 25 % (Ahmad 2024) | **Default** |
| Kalinin 1975 | He, H₂, N₂, Ar at rest (Ahmad 2024) | Best earlier model on clean surfaces: 14 %. Poor on coated or oxidized surfaces: 61 % | **Cryogens at rest** |
| De Salve–Panella 1982 | Water reflooding a 10 mm tube (original); N₂ in pipe flow (Darr review) | N₂: 19 % of \(\Delta T\), best earlier model over the full flow range | **Cryogens in pipe flow** |
| Carbajo 1985 | Saturated: water, ethanol, acetone, benzene, CCl₄ (Table 4). Subcooled: water on copper, chromium-plated copper, stainless steel and Zircaloy (Figs. 17, 18; Table 7) | Table 4: within 7 K. The general form excludes cryogens and liquid metals (p. 43). No oil data | **Subcooled water quench** |
| Berenson 1961 | *n*-Pentane, CCl₄, horizontal plate, 1 atm | Normal fluids 14 %; N₂ 41 %; He 698 % (Cai 2020) | Cross-check only |
| Henry 1974 | Water, *n*-pentane, ethanol, Freon-11, sodium, potassium; saturated and subcooled (Darr review, p. 9) | Normal fluids 20 %; cryogens 208 % (Cai 2020) | None |
| Spiegler 1963 | Water, alcohols, refrigerants, hydrocarbons, CCl₄, FC-72, N₂, He at rest (Cai 2020) | Normal fluids 8 %; N₂ 7 %; He 23 %. Ignores pressure and wall | Cross-check only |
| Lienhard 1976 | Same data as Spiegler | Normal fluids 13 %; cryogens 14 % | Cross-check only |
| Iloeje 1975 | Water, high pressure and mass flux, 12.5 mm Inconel tube | N₂ pipe: 345 % | None |
| Simon–Simoneau 1968 | N₂, vertical flow in a heated tube. Followed the heating path, not quenching | N₂ pipe: 53 % | None |
| Bernardin–Mudawar 2002 | Water on aluminium, nickel, silver; FC-72 on aluminium | Within a few degrees; acetone 42 K low. Needs surface cavity data | None |
| Schroeder-Richter–Bartsch 1990 | Benzene, water, FC-72 droplets on aluminium | 5, 51 and 26 K high. N₂ pipe: 25 % | None |
| Blander–Katz 1975; Lienhard 1982 | N₂ pipe only (Darr review) | 51 %; 40 % | None |
| Darr eqs. (27), (28) | N₂, upward and downward pipe flow | 6–9 %; 7.5 %. Fitted to the same data; (28) is misprinted | None |

## 3. Gate

Apply the first row that matches.

| # | Condition | Model | Outside tested fluids |
|---|---|---|---|
| 1 | A measured cooling curve exists for this liquid | Read film collapse from the curve | — |
| 2 | Oil, polymer or other mixture, no curve | **No value**, message "measured curve required". Vegetable oils degrade instead of boiling (Simencio Otero 2018), so they have no \(T_{\text{sat}}\) for the formulas | — |
| 3 | Salt solution, no curve | **No value**; no model above was tested on one. Additives raise the temperature (Carbajo 1985, p. 35) | — |
| 4 | Cryogen in pipe flow, \(G > 0\) | De Salve–Panella is held; the row returns no value | The formula is coded for the later Figure 5 check |
| 5 | Cryogen at rest | Kalinin 1975 | Warn for all except He, H₂, N₂, Ar, and for coated or oxidized walls |
| 6 | Water below \(T_{\text{sat}}\), immersion quench | Carbajo: eq. (65) for stainless steel, eq. (66) for Zircaloy, eq. (55) for other walls when the caller supplies \(\gamma\) | Warn above 50 K subcooling on stainless steel, 80 K on copper, and at 1.5 MPa or more. For copper, warn that the data needed \(\gamma = 15\) to \(26\). Missing \(\gamma\) returns no value |
| 7 | Any other pure liquid, including saturated water | Baumeister–Simon | Warn unless water, acetone, benzene or FC-72 |

Rules for every row:

- Return the model name and any warning with the value. Every formula result is an estimate: roughness and contamination alone moved water on aluminium from 171 to 280 °C (Bernardin 1999, Table 4).
- Warn above \(p/p_c = 0.16\). Except for helium, Ahmad 2024 found no cryogen data above it, and the critical-temperature models hold only well below \(p_c\) (Cai 2020).
- Cryogens are a named list (He, H₂, Ne, N₂, Ar, O₂, CH₄), not a temperature threshold.
- Missing inputs give no value. Do not fall through to another model.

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

The Darr review prints a different Kalinin form, from 1969. Ahmad 2024 (p. 19, Table 7) refits the 1975 form to 9 % on the same data. It is not chosen: most of that data is on copper, and it rises steeply for stainless steel.

### De Salve–Panella
*[Darr review, p. 19, Table 1]*

$$T_L = T_{\text{sat}} + \frac{0.29\,(0.844\,T_c - T_{\text{sat}})(1 + 0.279\,G^{0.49})}{\exp(3.06\cdot10^6\beta)\,\operatorname{erfc}(1751.5\sqrt{\beta})}, \qquad G\ \text{in kg/(m²·s)}$$

Carbajo 1985 (p. 39, eq. 29) prints the liquid temperature \(T_f\) where the Darr review prints \(T_{\text{sat}}\). The two agree only for saturated liquid. The flow term comes from Iloeje, whose range is \(G = 54\) to \(136\) kg/(m²·s) (Carbajo 1985, p. 36).

### Carbajo
*[Carbajo 1985, pp. 42–45, eqs. (55), (57), (59), (63)–(66)]*

$$\Delta T_{\text{MFB}} = \Delta T_{\text{iso}}(1+\beta\gamma)(1+0.1\,G^{0.4}) + a\,\Delta T_{\text{sub}}, \qquad \beta = \sqrt{\frac{(k\rho c_p)_f}{(k\rho c_p)_w}}$$

$$\Delta T_{\text{iso}} = \frac{T_c - T_{\text{sat}}}{271.4\sqrt{\mu_f}}\ \text{(water)}, \qquad \Delta T_{\text{iso}} = \frac{1.372\cdot10^6}{T_c^{2.3}}\left(\frac{T_c - T_{\text{sat}}}{\sqrt{\mu_f}}\right)^{1/2}\ \text{(general)}$$

$$a = \frac{4180}{c_{p,f}}\,\frac{h_{fg}}{h_f}\left\{\beta\,\frac{h_{fg}}{c_{p,w}\,\Delta T_{\text{iso}}}\right\}^{0.1}$$

Shortcuts for water below 1.5 MPa:

$$\Delta T_{\text{MFB}} = 6.8\,\Delta T_{\text{sub}} + 130\ \text{(stainless steel)}, \qquad \Delta T_{\text{MFB}} = 7.5\,\Delta T_{\text{sub}} + 140\ \text{(Zircaloy)}$$

- \(\gamma\) is the surface factor: 1 for smooth, fully wetted walls, 1–10 recommended, more for rough walls. It cannot be predicted. Fitted values run from 1 to 52 (Table 6).
- Use \(G = 0\) up to 2 kg/(m²·s), and \(G = 400\) above 400.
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
| Iloeje | Fitted to water at 6.9 MPa on a tube with scale, which the authors say raised the values | Iloeje 1973 |
| Spiegler | Too high near 1 atm. Falls below saturation above 11 MPa for water | Carbajo 1985, p. 37 |
| Lienhard | Higher than Spiegler; also too high for water near 1 atm | Carbajo 1985, p. 37 |
| Groeneveld–Stewart 1982 | Recommended for water under pressure. Not in the Darr review and not in the gate | Carbajo 1985, p. 41 |
| Subcooling | No effect on single water droplets at 10, 40 and 80 K subcooling. The strong effect in Carbajo applies to immersion only, so gate row 6 must not be used for droplets | Bernardin 1999; Carbajo 1985, p. 35 |

## 6. Decisions and remaining checks

- **Pressurised water:** no Groeneveld–Stewart gate row. Saturated water stays Baumeister–Simon, with a warning above \(p/p_c=0.16\). Subcooled immersion stays Carbajo, with a warning at 1.5 MPa or more.
- **Alloy atomic weight:** Baumeister–Simon uses \(A_t\) for a pure element or a caller-supplied value. An alloy without a supplied \(A_t\) returns no value.
- **Mikheev Fig. 4-21 and Tolubinsky Fig. 126:** not digitised. Water has no Mikheev table value.
- **De Salve–Panella:** still held until Figure 5 is reproduced. Gate row 4 returns no value.
- **Carbajo:** a cold bath lies outside the stainless-steel data. The shortcut still returns a value and warns above 50 K subcooling.
- **Oils:** the 24 curves have been read. A short film stage at 1 Hz can be missed, and those curves report no film stage.
- **FC-72:** `perfluorohexane` has no sourced liquid surface tension, so Baumeister–Simon returns no value for that liquid.
