# CH07 Appendix A — Internal Flow Correlations

**Back:** [CH07_DIMENSIONLESS_NUMBERS.md](CH07_DIMENSIONLESS_NUMBERS.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Whitaker1972`, `VDI2010`, `Petukhov1970`, `Churchill1977Friction`, `Schmidt1967`, `SandallHanna1979`, `MusschengaHamersmaFortuin1992`, `WasanJonesVonBehren1971`, `HarriottHamilton1965`, `Hughmark1971`, `IbrahimWalker1980`, `YakhotOrszagYakhot1987`, `Hunziker1958`, `KangYang2017`, `NaChiou1979`, `Mikheev1977`, `IsachenkoHeatTransfer`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

Covers `FlowGeometry` values: `PIPE_CIRCULAR`, `PIPE_ANNULUS`, `DUCT_*`, `PARALLEL_PLATES`,
`HELICAL_COIL`, `CORRUGATED_PIPE`, `RIBBED_CHANNEL`.

All duct variants compute hydraulic diameter \(D_h\) and pass that length to every duct correlation.
Laminar Auto for square, rectangular, equilateral/isosceles triangular, annulus and parallel-plate ducts is `duct_laminar_developed`. Circular-pipe laminar Auto stays Hausen.
Laminar trapezoidal and scalene Auto use Hausen on the equivalent diameter \(D_h=4A/P\).
Rohsenow optional keys and the duct-shape tables are in [CH07_APPENDIX_A_ROHSENOW.md](CH07_APPENDIX_A_ROHSENOW.md).
Coil keys read `dimensions.D` for the tube and `D_c` for the coil centreline.
Hydraulic diameter formulas by geometry → [CH08_GEOMETRY.md](CH08_GEOMETRY.md).

### Hydraulic diameter
*[Incropera2011, p. 552, eq. 8.66]*

$$D_h = \frac{4A}{P}$$

---

## PIPE_CIRCULAR — laminar (Re < 2300)

| Correlation | Validity | Source |
|---|---|---|
| `mills` *(default)* | laminar thermal entry, requires D and L | Hausen, `Incropera2011` (8.57) |
| `sieder_tate_laminar` | Re < 2300, requires μ_s, D, L | Sieder–Tate, `Whitaker1972` (20) |
| `fully_developed_uniform_T` | Re < 2300, L/D → ∞, UWT | `Incropera2011` (8.55) |
| `fully_developed_uniform_q` | Re < 2300, L/D → ∞, UHF | `Incropera2011` (8.53) |

### Hausen thermal-entry Nusselt number — Hausen
*[Incropera2011, p. 543, eq. 8.57]*

$$\mathrm{Nu} = 3.66 + \frac{0.0668\,\mathrm{Gz}_D}{1 + 0.04\,\mathrm{Gz}_D^{2/3}}$$

### Graetz number
*[Incropera2011, p. 543, eq. 8.56]*

$$\mathrm{Gz}_D \equiv \frac{D}{x}\,\mathrm{Re}\,\mathrm{Pr}$$

### Sieder–Tate laminar Nusselt number — Sieder, Tate
*[Whitaker1972, p. 363, eq. 20]*

$$\mathrm{Nu} = 1.86\left(\mathrm{Re}\,\mathrm{Pr}\,\frac{D}{L}\right)^{1/3}\left(\frac{\mu}{\mu_s}\right)^{0.14}$$

### Fully developed laminar Nusselt number, uniform wall temperature
*[Incropera2011, p. 539, eq. 8.55]*

$$\mathrm{Nu} = 3.66$$

### Fully developed laminar Nusselt number, uniform heat flux
*[Incropera2011, p. 538, eq. 8.53]*

$$\mathrm{Nu} = 4.36$$

### Laminar viscosity correction
*[Incropera2011, p. 544, eq. 8.59]*

$$\frac{\mathrm{Nu}_{D,c}}{\mathrm{Nu}_D} = \left(\frac{\mu}{\mu_s}\right)^{0.14}$$

---

## PIPE_CIRCULAR — transitional (2300 ≤ Re ≤ 10000)

`Incropera2011` has no numbered transitional correlation. Auto for \(2300\le\mathrm{Re}<3000\) is VDI G1 interpolation, printed p. 696 (29)–(37). Gnielinski (8.62) is valid from Re = 3000. The unrestored \(0.008\,\mathrm{Re}^{0.9}\,\mathrm{Pr}^{0.43}\) form stays omitted. Preferred `transitional` and `gnielinski_turbulent` evaluate G1 (29)–(37).

### Transition interpolation — Gnielinski
*[VDI2010, p. 696, eq. 29]*

$$\mathrm{Nu} = (1-\gamma)\,\mathrm{Nu}_{\mathrm{lam},2300} + \gamma\,\mathrm{Nu}_{\mathrm{turb},10^4}$$

### Transition intermittency factor — Gnielinski
*[VDI2010, p. 696, eq. 30]*

$$\gamma = \frac{\mathrm{Re}-2300}{10^4-2300},\qquad 0\le\gamma\le 1$$

### Laminar Nusselt number at Re = 2300, uniform wall temperature — Gnielinski
*[VDI2010, p. 696, eqs. 31–33]*

$$\mathrm{Nu}_{m,T,2300}=\left\{49.371+(\mathrm{Nu}_{m,T,2,2300}-0.7)^3+\mathrm{Nu}_{m,T,3,2300}^3\right\}^{1/3}$$

$$\mathrm{Nu}_{m,T,2,2300}=1.615\,(2300\,\mathrm{Pr}\,d_i/l)^{1/3}$$

$$\mathrm{Nu}_{m,T,3,2300}=\left(\frac{2}{1+22\,\mathrm{Pr}}\right)^{1/6}(2300\,\mathrm{Pr}\,d_i/l)^{1/2}$$

### Laminar Nusselt number at Re = 2300, uniform heat flux — Gnielinski
*[VDI2010, p. 696, eqs. 34–36]*

$$\mathrm{Nu}_{m,q,2300}=\left\{83.326+(\mathrm{Nu}_{m,q,2,2300}-0.6)^3+\mathrm{Nu}_{m,q,3,2300}^3\right\}^{1/3}$$

$$\mathrm{Nu}_{m,q,2,2300}=1.953\,(2300\,\mathrm{Pr}\,d_i/l)^{1/3}$$

$$\mathrm{Nu}_{m,q,3,2300}=0.924\,\mathrm{Pr}^{1/3}\,(2300\,d_i/l)^{1/2}$$

### Turbulent Nusselt number at Re = 10⁴ — Gnielinski
*[VDI2010, p. 696, eq. 37]*

$$\mathrm{Nu}_{m,10^4}=\frac{(0.0308/8)\,10^4\,\mathrm{Pr}}{1+12.7\sqrt{0.0308/8}\,(\mathrm{Pr}^{2/3}-1)}\left[1+(d_i/l)^{2/3}\right]$$

Range: \(2300\le\mathrm{Re}\le 10^4\), \(0.6\le\mathrm{Pr}\le 1000\), \(d_i/l\le 1\).

---

## PIPE_CIRCULAR — turbulent (Re > 10000)

| Correlation | Validity | Source |
|---|---|---|
| `gnielinski` *(default)* | 3000 ≤ Re ≤ 5×10⁶, 0.5 ≤ Pr ≤ 2000 | Gnielinski, `Incropera2011` (8.62); friction (8.21) |
| `dittus_boelter` | Re ≥ 10⁴, 0.6 ≤ Pr ≤ 160, L/D ≥ 10 | Dittus–Boelter, `Incropera2011` (8.60) |
| `sieder_tate_turbulent` | Re ≥ 10⁴, 0.7 ≤ Pr ≤ 16700, L/D ≥ 10 | Sieder–Tate, `Incropera2011` (8.61) |
| `whitaker_pipe` | turbulent pipe | `Whitaker1972` (22) |
| `petukhov` | 10⁴ ≤ Re ≤ 5×10⁶, 0.5 ≤ Pr ≤ 2000 | `Petukhov1970` (48)–(50) |
| `mikheev` | \(\mathrm{Re}_{d\mathrm{ж}}=1\cdot 10^4\div 5\cdot 10^6\), \(\mathrm{Pr}_{\mathrm{ж}}=0.6\div 2500\) | Mikheev, `Mikheev1977` (3-38); reprint `IsachenkoHeatTransfer` (8.11) |
| `gnielinski_v2` | all Re, with \(\varepsilon/D\) | `Churchill1977Friction` (18) in the Gnielinski form |
| Sandall large-Pr | fully developed, large Pr | `SandallHanna1979` (6) |
| Gomelauri rough pipe | \(s/\delta\ge 8\), \(1\le\mathrm{Pr}\le 80\) | `IsachenkoHeatTransfer` (8.20) |

VDI G1 p. 696 (26)–(27) remains an optional Gnielinski second method. Default stays `Incropera2011` (8.62).

### VDI Gnielinski Nusselt number — Gnielinski
*[VDI2010, p. 696, eq. 26]*

$$\mathrm{Nu}_m=\frac{(\xi/8)\,\mathrm{Re}\,\mathrm{Pr}}{1+12.7\sqrt{\xi/8}\,(\mathrm{Pr}^{2/3}-1)}\left[1+(d_i/l)^{2/3}\right]$$

### VDI Konakov friction factor — Konakov
*[VDI2010, p. 696, eq. 27]*

$$\xi=(1.8\log_{10}\mathrm{Re}-1.5)^{-2}$$

G1 range: \(10^4\le\mathrm{Re}\le 10^6\), \(0.1\le\mathrm{Pr}\le 1000\), \(d_i/l\le 1\). Properties at \(T_m=(T_i+T_o)/2\).

### Gnielinski Nusselt number — Gnielinski
*[Incropera2011, p. 545, eq. 8.62]*

$$\mathrm{Nu} = \frac{(f/8)(\mathrm{Re}-1000)\,\mathrm{Pr}}{1 + 12.7\sqrt{f/8}\,(\mathrm{Pr}^{2/3}-1)}$$

### Petukhov friction factor — Petukhov
*[Incropera2011, p. 522, eq. 8.21]*

$$f = (0.790\ln\mathrm{Re}-1.64)^{-2}$$

### Dittus–Boelter Nusselt number — Dittus, Boelter
*[Incropera2011, p. 544, eq. 8.60]*

\(n = 0.4\) for heating and \(n = 0.3\) for cooling:

$$\mathrm{Nu} = 0.023\,\mathrm{Re}^{0.8}\,\mathrm{Pr}^{n}$$

### Sieder–Tate turbulent Nusselt number — Sieder, Tate
*[Incropera2011, p. 545, eq. 8.61]*

$$\mathrm{Nu} = 0.027\,\mathrm{Re}^{4/5}\,\mathrm{Pr}^{1/3}\left(\frac{\mu}{\mu_s}\right)^{0.14}$$

### Petukhov Nusselt number — Petukhov
*[Petukhov1970, p. 523, eq. 48]*

$$\mathrm{Nu} = \frac{(\xi/8)\,\mathrm{Re}\,\mathrm{Pr}}{K_1(\xi)+K_2(\mathrm{Pr})(\xi/8)^{1/2}(\mathrm{Pr}^{2/3}-1)}$$

$$K_1(\xi)=1+3.4\xi,\qquad K_2(\mathrm{Pr})=11.7+1.8\,\mathrm{Pr}^{-1/3}$$

### Petukhov friction factor — Petukhov
*[Petukhov1970, p. 523, eq. 49]*

$$\xi = (1.82\log\mathrm{Re}-1.64)^{-2}$$

### Petukhov simplified Nusselt number — Petukhov
*[Petukhov1970, p. 523, eq. 50]*

$$\mathrm{Nu} = \frac{(\xi/8)\,\mathrm{Re}\,\mathrm{Pr}}{1.07+12.7(\xi/8)^{1/2}(\mathrm{Pr}^{2/3}-1)}$$

Eq. (48) is the preferred full form. Eq. (50) is the constant-\(K\) form.

### Churchill all-regime friction factor — Churchill
*[Churchill1977Friction, p. 95, eq. 18]*

$$f = \left[\left(\frac{8}{\mathrm{Re}}\right)^{12}+\frac{1}{(A+B)^{3/2}}\right]^{1/12}$$

$$A=\left[2.457\ln\frac{1}{(7/\mathrm{Re})^{0.9}+0.27\varepsilon/D}\right]^{16},\qquad B=\left(\frac{37530}{\mathrm{Re}}\right)^{16}$$

Churchill \(f=\tau_w/(\rho u^2)\). The Darcy factor in Gnielinski is \(8f\).

### Sandall large-Pr Stanton number — Sandall, Hanna
*[SandallHanna1979, p. 191, eq. 6]*

$$\frac{\mathrm{St}}{\sqrt{f/2}}=\{16.96\,\mathrm{Pr}^{2/3}-25.43\,\mathrm{Pr}^{1/3}\}^{-1}$$

Printed for mass transfer at \(693\le\mathrm{Sc}\le 37200\). Heat use is the same form with \(\mathrm{Pr}\) for \(\mathrm{Sc}\), large Pr only. \(\mathrm{Nu}=\mathrm{St}\,\mathrm{Re}\,\mathrm{Pr}\).

### Mikheev turbulent-pipe Nusselt number — Mikheev
*[Mikheev1977, p. 89, eq. 3-38]*

$$\overline{\mathrm{Nu}}_{d\mathrm{ж}}=0.021\,\mathrm{Re}_{d\mathrm{ж}}^{0.80}\,\mathrm{Pr}_{\mathrm{ж}}^{0.43}(\mathrm{Pr}_{\mathrm{ж}}/\mathrm{Pr}_{\mathrm{c}})^{0.25}\,\varepsilon_l$$

Determining temperature is the mean fluid temperature \(\bar{t}_{\mathrm{ж}}\). Determining size is the equivalent diameter \(d_{\mathrm{эк}}=4f/u\). For \(l/d>50\), \(\varepsilon_l=1\). Page image confirms \(0.021\), \(0.80\), \(0.43\), and \(0.25\).

### Mikheev thermal-entry factor — Mikheev
*[Mikheev1977, p. 90, eq. Table 3-1]*

| \(\mathrm{Re}_{d\mathrm{ж}}\) | \(l/d=1\) | 2 | 5 | 10 | 15 | 20 | 30 | 40 | 50 |
|---|---|---|---|---|---|---|---|---|---|
| \(1\cdot 10^4\) | 1.65 | 1.50 | 1.34 | 1.23 | 1.17 | 1.13 | 1.07 | 1.03 | 1 |
| \(2\cdot 10^4\) | 1.51 | 1.40 | 1.27 | 1.18 | 1.13 | 1.10 | 1.05 | 1.02 | 1 |
| \(5\cdot 10^4\) | 1.34 | 1.27 | 1.18 | 1.13 | 1.10 | 1.08 | 1.04 | 1.02 | 1 |
| \(1\cdot 10^5\) | 1.28 | 1.22 | 1.15 | 1.10 | 1.08 | 1.06 | 1.03 | 1.02 | 1 |
| \(1\cdot 10^6\) | 1.14 | 1.11 | 1.08 | 1.05 | 1.04 | 1.03 | 1.02 | 1.01 | 1 |

Range on the same page: \(\mathrm{Re}_{d\mathrm{ж}}=1\cdot 10^4\div 5\cdot 10^6\), \(\mathrm{Pr}_{\mathrm{ж}}=0.6\div 2500\). Channels: circular, square, rectangular \(a/b=1\div 40\), annular \(d_2/d_1=1\div 5.6\).

### Mikheev reprint — Isachenko
*[IsachenkoHeatTransfer, p. 186, eq. 8.11]*

$$\overline{\mathrm{Nu}}_{jd}=0.021\,\mathrm{Re}_{jd}^{0.8}\,\mathrm{Pr}_j^{0.43}(\mathrm{Pr}_j/\mathrm{Pr}_c)^{0.25}$$

Straight smooth tubes, \(l/d>50\). Same \(0.021\). Default stays Gnielinski `Incropera2011` (8.62). Code `mikheev` uses the printed \(0.021\) prefactor. Code \(\varepsilon_l\) is the Table 3-1 closed fit in [MIKHEEV_EPSILON_L.md](../../algorithms/heat-transfer-coefficient/MIKHEEV_EPSILON_L.md).

### Gomelauri rough-pipe Nusselt number — Gomelauri
*[IsachenkoHeatTransfer, p. 192, eq. 8.20]*

$$\overline{\mathrm{Nu}}_{\mathrm{ж}\,d_{\mathrm{экв}}}=0.022\,\mathrm{Re}_{\mathrm{ж}\,d_{\mathrm{экв}}}^{0.8}\,\mathrm{Pr}_{\mathrm{ж}}^{0.47}(\mathrm{Pr}_{\mathrm{ж}}/\mathrm{Pr}_{\mathrm{c}})^{0.25}\,\varepsilon_{\mathrm{ш}}$$

$$\varepsilon_{\mathrm{ш}}=\exp\left[0.85\frac{(s/\delta)_{\mathrm{опт}}}{s/\delta}\right]\quad(s/\delta>(s/\delta)_{\mathrm{опт}})$$

$$\varepsilon_{\mathrm{ш}}=\exp\left[0.85\frac{s/\delta}{(s/\delta)_{\mathrm{опт}}}\right]\quad(s/\delta<(s/\delta)_{\mathrm{опт}})$$

Printed for \(s/\delta\ge 8\). \(\delta\) is the roughness-bump height and \(s\) is the streamwise pitch. The same page recommends \((s/\delta)_{\mathrm{опт}}=12\div 14\) and takes \((s/\delta)_{\mathrm{опт}}=13\) for \(\mathrm{Pr}=1\)–\(80\). Determining temperature and size follow (8.16): mean fluid temperature and \(d_{\mathrm{экв}}\). Page image confirms \(0.022\) and \(0.47\). The §8.4.3 text is turbulent flow in rough pipes; experimental roughness was made by machining (накатка, нарезка). The fit also used tubes and annular slots. Documented rough-pipe Nu is this Gomelauri form. The printed inputs are \(s\), \(\delta\), and \(s/\delta\).

The API key `isachenko_roughness` evaluates Gomelauri (8.20). \(\delta\) maps to `e` and \(s\) maps to `p`. Missing \(s/\delta\) refuses the key. The \(1.77\,e/D\) form is not printed on Isachenko pp. 185–200. Mikheev (3-40) p. 92 prints the coil factor \(1+1.77\,d/R\).

### ERSR pipe restatements — Musschenga, Hamersma, Fortuin
*[MusschengaHamersmaFortuin1992, p. 4379, eq. 48; p. 4380, eq. 60]*

$$\mathrm{Nu}=0.021\,\mathrm{Re}^{0.80}\,\mathrm{Pr}^{1/3}\qquad(\mathrm{Pr}>1)$$

$$\mathrm{Nu}=0.023\,\mathrm{Re}^{0.80}\,\mathrm{Pr}^{1/2}\qquad(\mathrm{Pr}<1)$$

These restatements do not replace Incropera Dittus–Boelter or Sieder–Tate. Eq. (60) is not valid for liquid metals. Also printed: \(C=0.9026\) (40); \(\mathrm{Nu}=C(f/2)\mathrm{Re}\,\mathrm{Pr}^{1/3}\) (46); Colburn (49); Sieder–Tate (50).

### Default selection

- Natural convection when forced flow is absent, or when the natural Nu exceeds the forced Nu
- Laminar → Hausen (`mills` API name), `Incropera2011` (8.57)
- \(2300\le\mathrm{Re}<3000\) → VDI G1 interpolation (`gnielinski_turbulent`), printed p. 696 (29)–(37). Missing `L` refuses Auto. Former key `vdi_g1_transitional` remains an alias
- Re ≥ 3000 → Gnielinski, `Incropera2011` (8.62)
- Natural Nu → Churchill–Chu (Appendix B)

---

## PIPE_ANNULUS

Current path still uses \(D_h=D_o-D_i\) and the pipe correlations. Printed annulus Nu from Isachenko is recorded here.

### Annular inner-wall Nusselt number — Isachenko
*[IsachenkoHeatTransfer, p. 189, eq. 8.16]*
*[IsachenkoHeatTransfer, p. 190]*

$$\overline{\mathrm{Nu}}_{\mathrm{ж}\,d_{\mathrm{экв}}}=0.017\,\mathrm{Re}_{\mathrm{ж}\,d_{\mathrm{экв}}}^{0.8}\,\mathrm{Pr}_{\mathrm{ж}}^{0.4}(\mathrm{Pr}_{\mathrm{ж}}/\mathrm{Pr}_{\mathrm{c}})^{0.25}(d_2/d_1)^{0.18}$$

Inner-wall average. Determining temperature is the mean fluid temperature, except \(\mathrm{Pr}_{\mathrm{c}}\). Determining size is \(d_{\mathrm{экв}}=d_2-d_1\). Range: \(d_2/d_1=1.2\div 14\), \(l/d=50\div 460\), \(\mathrm{Pr}_{\mathrm{ж}}=0.7\div 100\). Page image confirms \(0.017\), \(0.8\), \(0.4\), \(0.25\), and \(0.18\).

---

## HELICAL_COIL

\(d\) = inner tube diameter, \(D\) = coil curvature diameter. Relative curvature is \(d/D\).

| Regime | Source |
|---|---|
| Laminar, Re ≤ Re_crit | `VDI2010` p. 710, G3 (12) |
| Transition | `VDI2010` p. 711, G3 (15)–(16) |
| Turbulent, Re > 2.2×10⁴ | `VDI2010` p. 710, G3 (13)–(14) |

### Coil critical Reynolds number — Schmidt
*[VDI2010, p. 709, eq. 4]*
*[Schmidt1967]*

$$\mathrm{Re}_{\mathrm{crit}}=2300\left[1+8.6\left(\frac{d}{D}\right)^{0.45}\right]$$

### Laminar coil Nusselt number — Gnielinski
*[VDI2010, p. 710, eq. 12]*

$$\mathrm{Nu}=3.66+0.08\left[1+0.8\left(\frac{d}{D}\right)^{0.9}\right]\mathrm{Re}^{m}\,\mathrm{Pr}^{1/3}\left(\frac{\mathrm{Pr}}{\mathrm{Pr}_w}\right)^{0.14}$$

$$m=0.5+0.2903\left(\frac{d}{D}\right)^{0.194}$$

### Turbulent coil Nusselt number — Gnielinski
*[VDI2010, p. 710, eq. 13]*

$$\mathrm{Nu}=\frac{(\xi/8)\,\mathrm{Re}\,\mathrm{Pr}}{1+12.7\sqrt{\xi/8}\,(\mathrm{Pr}^{2/3}-1)}\left(\frac{\mathrm{Pr}}{\mathrm{Pr}_w}\right)^{0.14}$$

### Coil turbulent friction factor — Mishra, Gupta
*[VDI2010, p. 710, eq. 14]*

$$\xi=\left[\frac{0.3164}{\mathrm{Re}^{0.25}}+0.03\left(\frac{d}{D}\right)^{0.5}\right]\left(\frac{\eta_w}{\eta}\right)^{0.27}$$

### Coil transition Nusselt number — Gnielinski
*[VDI2010, p. 711, eq. 15]*

$$\mathrm{Nu}=\gamma\,\mathrm{Nu}_l(\mathrm{Re}_{\mathrm{crit}})+(1-\gamma)\,\mathrm{Nu}_t(\mathrm{Re}=2.2\times 10^4)$$

### Coil transition weight — Gnielinski
*[VDI2010, p. 711, eq. 16]*

$$\gamma=\frac{2.2\cdot 10^4-\mathrm{Re}}{2.2\cdot 10^4-\mathrm{Re}_{\mathrm{crit}}}$$

Auto coil Nu is `vdi_g3_coil`. `seban_mclaughlin` stays a preferred key. VDI 2010 heat transfer in coils is G3, printed pp. 709–711, not L1.3. L1.2 §1.4 is coil friction. Printed Isachenko coil method, with \(R\) the coil radius of curvature:

### First coil critical Reynolds number — Isachenko
*[IsachenkoHeatTransfer, p. 190, eq. 8.17]*

$$\mathrm{Re}'_{\mathrm{кр}}=\frac{16.4}{\sqrt{d/R}}$$

Printed for \(d/R\ge 8\cdot 10^{-4}\). Secondary circulation starts above this value.

### Second coil critical Reynolds number — Isachenko
*[IsachenkoHeatTransfer, p. 190, eq. 8.18]*

$$\mathrm{Re}''_{\mathrm{кр}}=18500\,(d/2R)^{0.28}$$

Zone I: \(\mathrm{Re}<\mathrm{Re}'_{\mathrm{кр}}\), laminar without secondary circulation; pp. 189–191 print no Nu formula for this zone. Zone II: \(\mathrm{Re}'_{\mathrm{кр}}<\mathrm{Re}<\mathrm{Re}''_{\mathrm{кр}}\), use (8.11). Zone III: \(\mathrm{Re}>\mathrm{Re}''_{\mathrm{кр}}\), use (8.11) multiplied by (8.19).

### Coil curvature factor — Isachenko
*[IsachenkoHeatTransfer, p. 190, eq. 8.19]*

$$\varepsilon_{\mathrm{изг}}=1+1.8\,\frac{d}{R}$$

Page image confirms \(1.8\).

---

## Printed pipe methods recorded, not adopted

These dumps print closed or class-limited pipe results. They stay out of the default selector.

- `WasanJonesVonBehren1971` p. 303 eq. (25): entry-region \(N'_{\mathrm{St\,ave}}=0.24\,\mathrm{Re}^{-0.4}\,\mathrm{Sc}^{-2/3}(z/D)^{-0.3}\). Heat analogue \(\mathrm{Nu}=0.24\,\mathrm{Re}^{0.6}\,\mathrm{Pr}^{1/3}(z/D)^{-0.3}\).
- `HarriottHamilton1965` p. 1073: \(\mathrm{Sh}=0.0096\,\mathrm{Re}^{0.913}\,\mathrm{Sc}^{0.346}\), solid–liquid dissolving.
- `Hughmark1971` pp. 905–907: wall/core model. Eq. (16) is pressure drop. High-Pr wall \(k=0.078\,u^* N_{\mathrm{Sc}}^{-2/3}\); eq. (19) for \(0.02\le\mathrm{Pr}\le 3\); core (22). Resistance algebra is not printed.
- `IbrahimWalker1980` p. 125 eqs. (7)–(9): variable-property \(c_p\) and \(k\) ratios. Eq. (7) coefficients only at Re = 10⁵, Pr = 0.7.
- `YakhotOrszagYakhot1987` eqs. (28)–(29); low-Pe \(\mathrm{Nu}\approx 6.74\).
- `Hunziker1958` p. 220: Seban–Shimazaki \(\mathrm{Nu}=5+0.025\,\mathrm{Pe}^{0.8}\).
- `NaChiou1979`: uniform heat generation; no closed Nu adopted.
- `KangYang2017`: ribbed-pipe LES; no closed Nu adopted.
- `PIPE_ANNULUS`: current path still uses \(D_h\). Printed inner-wall Nu is Isachenko (8.16). VDI G2, printed pp. 701–708, prints a distinct annulus Nu.
- `PARALLEL_PLATES`: current path still uses \(D_h\). VDI G2, printed pp. 701–708, prints distinct plate Nu.
- `CORRUGATED_PIPE` / `RIBBED_CHANNEL`: VDI 2010 G8, printed p. 731, is baffled shell-and-tube, not ribbed-tube Nu.

---

## §W1 — Whitaker internal pipe flow

### Whitaker pipe Nusselt number — Whitaker
*[Whitaker1972, p. 364, eq. 22]*

$$N_{\mathrm{Nu}} = 0.015\,N_{\mathrm{Re}}^{0.83}\,N_{\mathrm{Pr}}^{0.42}(\mu_b/\mu_0)^{0.14}$$

### Whitaker process ranges
*[Whitaker1972, p. 363, eq. Table 1]*

| Process | N_Re range | N_Pr range | μ_b/μ_0 range |
|---|---|---|---|
| Laminar flow in a pipe | 13–2030 | 0.48–16700 | 0.0044–9.75 |
| Turbulent flow in a pipe | from 2.3×10³ | 0.48–592 | 0.44–2.5 |
| Flow past a flat plate | from 1×10⁵ | 0.70–380 | 0.26–3.5 |
| Flow past a single sphere | 3.5–7.6×10⁴ | 0.71–380 | 1.0–3.2 |
| Flow past a single cylinder | 1.0–1×10⁵ | 0.67–300 | 0.25–5.2 |
| Flow in packed beds | 22–8×10³ | 0.7 | 1 |
| Flow in staggered tube bundles | 1.0–10⁵ | 0.7–760 | 0.18–4.3 |

**`CorrelationName`:** `'whitaker_pipe'`  **`FlowGeometry`:** `PIPE_CIRCULAR` and D_h ducts.
