# Heat Transfer Coefficient: Electrolyte Pool Boiling

**Back:** [HTC_03_NUCLEATE_BOILING.md](HTC_03_NUCLEATE_BOILING.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `JamialahmadiHelalizadehMullerSteinhagen2004`, `PeyghambarzadehHatamiEbrahimi2014`, `GuLyuLiuWangWu2020`, `HoangSongChuEuh2017`, `RiniChenChow2001`, `FengLiGuoLeiZhao2019`, `VDI2010`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

Default pool boiling stays Rohsenow. This file records the optional Jamialahmadi electrolyte method and the boiling papers that supply no closed α.

---

## 1. Optional method: Jamialahmadi electrolyte pool boiling

Pool boiling on a horizontal stainless cylinder. Salts: NaCl, \(\mathrm{Na}_2\mathrm{SO}_4\), \(\mathrm{KNO}_3\). Heat flux \(10\)–\(350\,\mathrm{kW/m}^2\). Absolute mean error of eq. (41) against their data: \(<8\,\%\). Heater-specific \(\alpha_0=5\,\mathrm{kW/m^2K}\).

Solution `/htc` uses this method when the wall is above saturation, no printed Tolubinsky bubble row matches, and the salt and concentration sit in Table 1. Given wall-to-bulk \(\Delta T\), the implied heat flux \(q=\alpha\Delta T\) must also sit in the Table 1 window \(10\)–\(350\,\mathrm{kW/m}^2\). Outside that printed window, default pool boiling stays Rohsenow with solution saturation properties.

### Boiling temperature fit — Jamialahmadi, Helalizadeh, Müller-Steinhagen
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 733, eq. 4]*

$$T_b=a_0+a_1 C^{a_2}$$

\(C\) in \(\mathrm{kg/m}^3\). Eq. (41) uses \(a_1\) and \(a_2\) only.

| Solution | \(a_0\) (K) as printed | \(a_1\) (\(\mathrm{K\,m^3/kg}\)) | \(a_2\) | Table 1 \(C\) |
|---|---|---|---|---|
| NaCl | 273.29 | 0.00589 | 1.223 | \(1\)–\(80\,\mathrm{kg/m}^3\) |
| \(\mathrm{Na}_2\mathrm{SO}_4\) | 373.17 | 0.01293 | 0.906 | \(1\)–\(150\,\mathrm{kg/m}^3\) |
| \(\mathrm{KNO}_3\) | 373.17 | 0.0154 | 0.886 | \(1\)–\(100\,\mathrm{kg/m}^3\) |

The page image of Table 2 prints NaCl \(a_0=273.29\). Fig. 4 on the same page starts near \(373\,\mathrm{K}\). Boiling temperature for `/htc` stays the solution SLE / activity value.

Another salt needs its own \(T_b(C)\) fit. This paper prints coefficients only for the three salts above.

### Gorenflo evaluation used for \(\alpha_{Go}\)
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 734, eqs. 5–9]*

$$\alpha_w=\alpha_0\cdot F_q\cdot F_p\cdot F_{\mathrm{WR}}\cdot F_{\mathrm{WM}}$$

$$F_q=\Bigl(\frac{q}{q_0}\Bigr)^n,\qquad n=0.9-0.3p_r^{0.3}$$

$$F_p=1.2p_r^{0.27}+2.5p_r+\frac{p_r}{1-p_r}$$

$$F_{\mathrm{WM}}=\Biggl(\frac{\lambda\rho c}{\lambda_0\rho_0 c_0}\Biggr)^{0.25}$$

They neglected roughness, so \(F_{\mathrm{WR}}=1\). Electrolyte \(\alpha_{Go}\) uses \(\alpha_0=5\,\mathrm{kW/m^2K}\) at \(q_0=20\,\mathrm{kW/m}^2\). These factors differ from VDI 2010 H2 printed pp. 761–762. Keep VDI as the optional pure-fluid Gorenflo source.

### Mixture driving difference
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 737, eq. 15]*

$$\frac{1}{\alpha}=\frac{1}{\alpha_i}+\frac{\Delta T_i}{\dot{q}}$$

### Mass-transfer parameter
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 738, eq. 23]*

$$\theta=\frac{B_0\dot{q}}{r_w\rho\beta\Delta h_v}$$

For these electrolytes \(n_s=0\), so \(r_w=1\). They take \(\beta=2\times 10^{-4}\,\mathrm{m/s}\) and \(B_0=1\).

### Ideal coefficient
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 740, eq. 38]*

$$\alpha_i=\alpha_{Go}+\frac{0.42}{1+e^{-0.15(q-220)}}\,\alpha_{Go}$$

The \(220\) is \(\mathrm{kW/m}^2\).

### Temperature shift
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 740, eq. 40]*

$$\Delta T_i=a_1[C_s^b]^{a_2}[\exp(a_2\theta)-1]$$

### Closed electrolyte coefficient — Jamialahmadi, Helalizadeh, Müller-Steinhagen
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 741, eq. 41]*

$$\frac{1}{\alpha}=\frac{1+\exp(33-0.15q)}{\alpha_{Go}\bigl(1.42+\exp(33-0.15q)\bigr)}+\frac{a_1(C_s^b)^{a_2}}{\dot{q}}\bigl[\exp(a_2\theta)-1\bigr]$$

The sigmoid uses \(q\) in \(\mathrm{kW/m}^2\). The mass-transfer term uses \(\dot{q}\) in \(\mathrm{W/m}^2\). Given wall-to-bulk \(\Delta T\), \(\alpha\) is recovered from \(q=\alpha\Delta T\).

### Mean departure diameter — Jamialahmadi, Helalizadeh, Müller-Steinhagen
*[JamialahmadiHelalizadehMullerSteinhagen2004, p. 735, eq. 10]*

$$\frac{1}{d_b}=96.75+\frac{0.01425\,q}{\ln q}$$

\(q\) in \(\mathrm{W/m}^2\), \(d_b\) in m. Recorded. Eq. (41) does not use \(d_b\).

---

## 2. Existence notes — no closed α adopted

| Source | What the paper supplies |
|---|---|
| Peyghambarzadeh, Hatami, Ebrahimi 2014 | Departure-diameter photos on the same \(10.67\,\mathrm{mm}\) cylinder. Electrolyte diameter falls as heat flux rises. Fritz reprint eq. (1), p. 144, is not a new default |
| Gu, Lyu, Liu, Wang, Wu 2020 | RPI partition for water, \(1\,\%\) NaCl, and \(3\,\%\) NaCl. Needs measured \(D_w,f,N_w,t_w,t_g\). Not shown for another concentration |
| Hoang, Song, Chu, Euh 2017 | Mechanistic flow-boiling partition \(q_w=q_{\mathrm{lat}}+q_{\mathrm{tc}}+q_{\mathrm{fc}}\). Needs nucleation sub-models |
| Rini, Chen, Chow 2001 | FC-72 pool-boiling visualization. Specific fluid |
| Feng, Li, Guo, Lei, Zhao 2019 | Lattice EHD pool boiling. CHF-ratio reprint eq. (28), p. 894. Saturated CHF stays Zuber / Kutateladze |

---

## 3. References

**Refs** ([REFERENCES](../../REFERENCES.md)):

- [170] `JamialahmadiHelalizadehMullerSteinhagen2004`
- [175] `PeyghambarzadehHatamiEbrahimi2014`
- [171] `GuLyuLiuWangWu2020`
- [172] `HoangSongChuEuh2017`
- [173] `RiniChenChow2001`
- [174] `FengLiGuoLeiZhao2019`
- [41] `VDI2010`
