# Heat Transfer Coefficient: Duration of Transient Nucleate Boiling

**Back:** [HTC_03_NUCLEATE_BOILING.md](HTC_03_NUCLEATE_BOILING.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `KobaskoHtFundamentals`, `Kobasko2020Accuracy`, `Kobasko2022Contemporary`, `Kobasko2022Powder`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

This duration applies when film boiling is absent. During the self-regulated interval the surface temperature stays near the saturation temperature. The duration is fixed by part size, part shape, material diffusivity, and the convective Biot number, for fixed initial and bath temperatures.

The HTC calculator uses the same \(T_\mathrm{I}\) and \(T_\mathrm{II}\) as the nucleate window. \(T_\mathrm{II}\) is the wall where the nucleate flux at the end of boiling equals the convective flux at the start of convection. \(\alpha_\mathrm{conv}\) is the convection coefficient of the object geometry. \(T_\mathrm{I}\) needs \(T_\mathrm{o}\), part \(\lambda\) and \(R\).

---

## 1. Superheat at the start and end of nucleate boiling

Source for this block: `KobaskoHtFundamentals`, p. 10.

### Surface temperature at the start of nucleate boiling
*[KobaskoHtFundamentals, p. 10, eq. 8]*

$$T_{\text{I}} = T_{\text{s}} + \vartheta_{\text{I}}$$

### Superheat at the start of nucleate boiling
*[KobaskoHtFundamentals, p. 10, eq. 9]*

$$\vartheta_{\text{I}} = 0.293 \cdot \left[\frac{2\lambda \cdot (\vartheta_{\text{o}} - \vartheta_{\text{I}})}{R}\right]^{0.3}$$

### Surface temperature at the end of nucleate boiling
*[KobaskoHtFundamentals, p. 10, eq. 10]*

$$T_{\text{II}} = T_{\text{s}} + \vartheta_{\text{II}}$$

### Superheat at the end of nucleate boiling
*[KobaskoHtFundamentals, p. 10, eq. 11]*

$$\vartheta_{\text{II}} = 0.293 \cdot \left[\alpha_{\text{conv}} \cdot (\vartheta_{\text{II}} + \vartheta_{\text{uh}})\right]^{0.3}$$

### Initial superheat
*[KobaskoHtFundamentals, p. 10]*

$$\vartheta_{\text{o}} = T_{\text{o}} - T_{\text{s}}$$

### Bath underheat
*[KobaskoHtFundamentals, p. 10]*

$$\vartheta_{\text{uh}} = T_{\text{s}} - T_{\text{bath}}$$

λ and R are the thermal conductivity and radius of the part, and α<sub>conv</sub> is the convective HTC after boiling ends. Both superheat equations are implicit and are solved for ϑ<sub>I</sub> and ϑ<sub>II</sub>.

### Mean surface temperature
*[KobaskoHtFundamentals, p. 10, eq. text after 11]*

$$\bar{T}_{\text{sf}} = \frac{T_{\text{I}} + T_{\text{II}}}{2}$$

`Kobasko2020Accuracy` writes the same superheat equations with 1/β in place of 0.293. For saturation water:

### Water prefactor
*[Kobasko2020Accuracy, p. 27]*

$$\frac{1}{3.41} \approx 0.293$$

---

## 2. Duration

### Duration of transient nucleate boiling
*[KobaskoHtFundamentals, p. 10, eq. 12], [Kobasko2020Accuracy, p. 27], [Kobasko2022Contemporary, p. 2]*

$$\boxed{\tau_{\text{nb}} = \Omega \cdot k_F \cdot \frac{D^2}{a}}$$

| Symbol | Meaning | Units |
|---|---|---|
| τ<sub>nb</sub> | Duration of transient nucleate boiling | s |
| Ω | Dimensionless factor from the convective Biot number | — |
| k<sub>F</sub> | Form coefficient | — |
| D | Thickness of the part | m |
| a | Thermal diffusivity of the part | m²/s |

For a cylinder, D is the diameter. The same duration is (1) in `Kobasko2020Accuracy` and (3) in `Kobasko2022Contemporary`.

---

## 3. Factor Ω

At normal pressure and fixed initial and bath temperatures, Ω is read from Table 2. Intermediate Bi values use linear interpolation on that table.

### Initial temperature
*[Kobasko2022Contemporary, p. 2]*

$$T_{\text{o}} = 850^\circ\text{C}$$

### Bath temperature
*[Kobasko2022Contemporary, p. 2]*

$$T_{\text{bath}} = 20^\circ\text{C}$$

### Ω versus convective Biot number
*[Kobasko2022Contemporary, p. 2, eq. Table 2]*

| Bi | Ω | Bi | Ω |
|---|---|---|---|
| 0.1 | 5.40 | 2 | 2.41 |
| 0.2 | 4.72 | 3 | 1.98 |
| 0.3 | 4.32 | 4 | 1.69 |
| 0.4 | 4.02 | 5 | 1.46 |
| 0.5 | 3.79 | 6 | 1.27 |
| 0.6 | 3.63 | 7 | 1.12 |
| 0.7 | 3.47 | 8 | 0.98 |
| 0.8 | 3.33 | 9 | 0.86 |
| 0.9 | 3.21 | 10 | 0.75 |
| 1.0 | 3.11 | 12 | 0.56 |

### Convective Biot number
*[Kobasko2022Contemporary, p. 2]*

$$Bi = \frac{\alpha_{\text{conv}} \cdot R}{\lambda}$$

### Pressurized-water Ω
*[Kobasko2022Contemporary, p. 2, eq. 4]*

$$\Omega = 0.48 + 3.21 \cdot \ln\left(\frac{\vartheta_{\text{I}}}{\vartheta_{\text{II}}}\right)$$

### 2020 Ω form
*[Kobasko2020Accuracy, p. 28, eq. 7]*

`Kobasko2020Accuracy` prints the form below and does not define k on that page. The duration calculation uses the printed 2022 coefficient 0.48.

$$\Omega = 0.24\,k + 3.21 \cdot \ln\left(\frac{\vartheta_{\text{I}}}{\vartheta_{\text{II}}}\right)$$

---

## 4. Form coefficient k<sub>F</sub>

### Form coefficients
*[KobaskoHtFundamentals, p. 11, eq. Table 6]*

| Form | k<sub>F</sub> |
|---|---|
| Slab | 0.1013 |
| Cylinder | 0.0432 |
| Sphere | 0.0253 |
| Cylinder, Z = D | 0.0303 |
| Cube | 0.0338 |

Further printed shapes are in `Kobasko2020Accuracy`, Table II, p. 29.

Source for the algebraic forms: `Kobasko2022Contemporary`, p. 2.

### Finite-cylinder form coefficient
*[Kobasko2022Contemporary, p. 2, eq. 5]*

$$k_F = \frac{n^2}{23.132\,n^2 + 9.87}$$

### Aspect ratio
*[Kobasko2022Contemporary, p. 2]*

$$Z = nD$$

### Square-plate form coefficient
*[Kobasko2022Contemporary, p. 2, eq. 6]*

$$k_F = \frac{n^2 m^2}{9.87 \cdot (n^2 m^2 + n^2 + m^2)}$$

---

## 5. Worked duration example

`Kobasko2022Powder`: cylinder 18 mm diameter, and the example uses Ω = 4.

### Diffusivity used in the example
*[Kobasko2022Powder]*

$$a = 4 \times 10^{-6}\,\text{m}^2/\text{s}$$

### Cylinder form coefficient
*[KobaskoHtFundamentals, p. 11, eq. Table 6]*

$$k_F = 0.0432$$

### Example Ω
*[Kobasko2022Powder]*

$$\Omega = 4$$

### Example duration
*[Kobasko2022Powder]*

$$\tau_{\text{nb}} = 4 \cdot 0.0432 \cdot \frac{(0.018)^2}{4 \times 10^{-6}} \approx 14\,\text{s}$$

The printed substitution writes (0.009)² and still reports 14 s. The 14 s result is the diameter substitution D = 0.018 m. The radius substitution gives about 3.5 s.

### Example diameter
*[Kobasko2022Powder]*

$$D = 0.018\,\text{m}$$

---

## 6. References

**Refs** ([REFERENCES](../../REFERENCES.md)):

- [89] `KobaskoHtFundamentals`
- [152] `Kobasko2020Accuracy`
- [90] `Kobasko2022Contemporary`
- [95] `Kobasko2022Powder`
