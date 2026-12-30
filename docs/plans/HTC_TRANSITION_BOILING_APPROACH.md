# Boiling curve from two points

**Author:** Pavlo Zakhovalko, 29 December 2026. © 2026

Status: 🟢 in the calculator, see
[`HTC_07_BOILING_CURVE.md`](../algorithms/heat-transfer-coefficient/HTC_07_BOILING_CURVE.md). Companion to
[`HTC_TRANSITION_BOILING_PLAN.md`](HTC_TRANSITION_BOILING_PLAN.md), whose §4 still proposes
Kalinin's algorithm (57)–(59) for the branch between the two points. This page
uses a log–log cubic there. §11 of that plan proposes which one to code and how the
Leidenfrost gate, nucleate boiling and film boiling change.

Scope: pure water at 1 atm, immersion, vertical wall. Section 6 tests the same formulas on
other liquids. Full references are in section 9.

## 1. Notation

| Symbol | Meaning |
|---|---|
| \(\Delta T\) | \(T_{wall} - T_{sat}\) |
| \(\Delta T_{sub}\) | \(T_{sat} - T_{bath}\) |
| Point 1: \(q_1, \Delta T_1\) | Highest heat flux (CHF) |
| Point 2: \(q_2, \Delta T_2\) | Start of stable film boiling (Leidenfrost) |
| \(h\) | \(q/(T_{wall} - T_{bath})\) |

The highest \(h\) is not at point 1, because \(h\) divides by the wall-to-bath difference.

## 2. Point 1

**Flux.** Lienhard–Dhir for a large plate, times the Ivey–Morris subcooling factor
(`RohsenowHartnettCho1998` (15.122), `Lienhard1988` (23)):

\[
q_1 = q_{1,sat}\left[1 + 0.102\left(\frac{\rho_l}{\rho_v}\right)^{0.75}\frac{c_{p,l}\,\Delta T_{sub}}{r}\right]
\]

\(q_{1,sat} = 1.2566\) MW/m². A 20 °C bath gives 6.09 MW/m². The factor was fitted on
horizontal wires of 1.22–2.67 mm, up to 72 K subcooling.

On a vertical copper wall in boiling water the peak flux is instead
`KalininBerlinKostiouk1987` (60), with \(\gamma = 90^\circ\):

\[
q_1 = 0.137\, r\, \rho_v^{1/2}\bigl[(\rho_l-\rho_v)g\sigma\bigr]^{1/4}\sqrt{1-\gamma/190^\circ}
\left[1 + 0.065\left(\frac{\rho_l}{\rho_v}\right)^{0.8}\frac{c_{p,l}\,\Delta T_{sub}}{r}\right]
\]

The English print of (60) omits the latent heat \(r\). Without it the expression is not a
heat flux, so \(r\) is restored from Kutateladze's formula that the page cites. A boiling
bath makes the subcooling factor 1. The vertical factor is \(\sqrt{1-90/190} \approx 0.725\),
and \(q_1\) is about 0.84 MW/m². AISI 316 in boiling water keeps Lienhard–Dhir: lowering
\(q_1\) alone would worsen HTC, because the present high \(q_1\) and high \(\Delta T_1\)
cancel. Steel in a cold bath also keeps Lienhard–Dhir. A cylinder keeps the
Lienhard–Dhir cylinder value. `POST /thermodynamics/chf` stays Lienhard–Dhir.

**Superheat, steel.** `KalininBerlinKostiouk1987` (62) and (63):

\[
\Delta T_K = (T_{crit} - T_{bath})\left[0.16 + 2.5\sqrt{e} + e^2\right]\frac{1+\cos\theta}{2},
\qquad e = \sqrt{\frac{(k\rho c_p)_l}{(k\rho c_p)_w}},
\qquad \Delta T_1 = 0.6\,\Delta T_K
\]

Eq. (62) also has the factor \(1 + 0.13\cos\gamma\) for the wall inclination. It is 1 for a
vertical wall. In a boiling bath, contact angle \(\theta\): 54° clean, 0° oxidized (assumed).
Steel in a bath at least 2.5 K below boiling uses full wetting, \(\theta = 0^\circ\), unless
the caller supplies an angle. \(\Delta T_2\) still uses the boiling-bath angle.

**Superheat, copper.** The wall superheat at which the calculator's Rohsenow line reaches
\(q_{1,sat}\): 20.3 K.

## 3. Point 2

**Superheat.** `Carbajo1985` (55), as in
[`HTC_01_LEIDENFROST_GATE.md`](../algorithms/heat-transfer-coefficient/HTC_01_LEIDENFROST_GATE.md),
with \(\gamma\) only for the surfaces in his Table 6. For steel:

\[
\Delta T_2 = \max\left(\Delta T_{Carbajo},\ \Delta T_K\right)
\]

The larger value is needed for AISI 316 at 100 °C, where Carbajo alone puts point 2 (135 K)
below point 1 (165 K). Copper uses Carbajo alone.

| Surface | \(\gamma\) |
|---|---|
| Stainless, clean | 7.34 |
| Stainless, oxidized | mean \(\Delta T\) of 9.54 and 14.68 |
| Carbon steel, clean / oxidized | 2.89 / 5.06 (assumed split: Table 6 does not name the surface state) |
| Copper, clean | mean \(\Delta T\) of 1.00 and 3.70 |
| Copper, oxidized | 14.81 |

**Flux at and beyond point 2.** `DhirPurohit1978` (35)–(37), p. 61, written as heat flux:

\[
q(\Delta T) = h_0\,\Delta T + h_{nc}\,\Delta T_{sub} + \sigma\left(T_{wall}^4 - T_{sat}^4\right),
\qquad q_2 = q(\Delta T_2)
\]

\[
h_0 = 0.8\,\frac{k_v}{D}\left[\frac{g\,\rho_v(\rho_l-\rho_v)\,r'\,D^3}{\mu_v k_v \Delta T}\right]^{1/4},
\qquad
h_{nc} = 0.9\,\frac{k_l}{D}\left[\frac{g\,\rho_l^2 c_{p,l}\,\beta\,\Delta T_{sub}D^3}{\mu_l k_l}\right]^{1/4}
\]

- Terms in order: conduction through the vapour film, convection to the bath, radiation.
- \(r' = r + 0.68\,c_{p,v}\Delta T\). Vapour properties at the mean film temperature, liquid
  properties at the mean of bath and saturation. Radiation uses kelvin.
- Radiation has no emissivity: the paper uses a coefficient of about 1. Oxide therefore
  changes \(\Delta T_1\) and \(\Delta T_2\) only.
- \(D = 25.4\) mm, the larger sphere of the paper. This is an assumption: the equation is for
  spheres, and a wall has no diameter. \(h_0\) and \(h_{nc}\) vary as \(D^{-1/4}\).
- Eq. (37) is printed with a stray minus sign. It is read as a product, which reproduces the
  paper's Table 1.
- The flux rises from point 2 on, so point 2 is the minimum. The slope is zero just before it
  and positive just after it.

**Contributions at point 2, kW/m².**

| Surface, water | Film | Bath | Radiation | \(q_2\) |
|---|---|---|---|---|
| AISI 304 clean, 20 °C | 127 | 180 | 67 | 374 |
| AISI 316 clean, 100 °C | 54 | 0 | 9 | 63 |

**Test of (35) in film boiling only.** Error is the typical factor defined in section 5.

| Measured data | Bath | \(D\), mm | Points | Calculated / measured | Error |
|---|---|---|---|---|---|
| `PetersonBajorek2002` Fig. 5, AISI 316 | saturated | 25.4 | 28 | 1.02 | ×1.03 |
| `BuiDhir1985` Figs. 3–5, clean copper | saturated | 25.4 | 12 | 1.00 | ×1.17 |
| `BuiDhir1985` Fig. 4, oxidized copper | saturated | 25.4 | 3 | 1.08 | ×1.08 |
| `DhirPurohit1978` Table 1, spheres | saturated | 19, 25.4 | 4 | 1.09 | ×1.09 |
| `DhirPurohit1978` Table 1, spheres | 10–50 K subcooled | 19, 25.4 | 13 | 1.00 | ×1.04 |

The Table 1 rows are the authors' own data, so they are not an independent check. No stored
source tests (35) independently in a subcooled bath.

**Why (34) is not used.** Eq. (34), \(\Delta T_2 = 101 + 8\,\Delta T_{sub}\), is for water on
spheres. `PetersonBajorek2002` Fig. 8 measured the end of film boiling on vertical cylinders at
0–31 K subcooling about 200–240 K hotter than (34) gives. \(\Delta T_2\) therefore stays with
Carbajo and Kalinin.

## 4. Curve through the points

Between points 1 and 2, with zero slope at both:

\[
\ln q = \ln q_1 + (3u^2 - 2u^3)\ln\frac{q_2}{q_1}, \qquad
u = \left[\frac{\ln(\Delta T/\Delta T_1)}{\ln(\Delta T_2/\Delta T_1)}\right]^p
\]

Below point 1, with \(x = \ln(\Delta T/\Delta T_1)\) and \(x_c = \ln r\):

\[
q = \begin{cases}
q_1\exp\left[n(x - x_c)\right], & x < 2x_c \\
q_1\exp\left[n x^2/(4x_c)\right], & 2x_c \le x \le 0
\end{cases}
\]

| Wall | \(p\) | \(n\) | \(r\) | Origin |
|---|---|---|---|---|
| Steel, boiling bath | 2.92 | 1.58 | 0.40 | Fitted on `PetersonBajorek2002` Fig. 5, AISI 316 |
| Steel, bath at least 2.5 K below boiling | 2.92 | 1.15 | 0.86 | \(p\) kept; \(n\) and \(r\) fitted on the 20 °C steel tests |
| Copper | 1 | 3 | 0.86 | \(p\) set to 1, \(n\) from Rohsenow, \(r\) fitted on `BuiDhir1985` |

The cold-bath steel shape is flatter below the peak. It was fitted on the same tests, so
that fit is not an independent check.

## 5. Comparison with measured HTC

![Steel: calculated and measured HTC](../images/htc-boiling-curve-steel.png)

![Copper: calculated and measured HTC](../images/htc-boiling-curve-copper.png)

Typical error is \(\exp(\overline{|\ln(h_{calc}/h_{meas})|})\). "High" and "low" describe the
calculated value.

| Surface, water | \(q_1\), MW/m² | \(\Delta T_1\), K | \(q_2\), kW/m² | \(\Delta T_2\), K | All | Below 1 | 1 to 2 | Beyond 2 |
|---|---|---|---|---|---|---|---|---|
| AISI 304 clean, 20 °C | 6.09 | 290 | 411 | 721 | ×1.6 mixed | ×1.5 high | ×1.6 low | ×2.5 low |
| AISI 304 lightly oxidized, 20 °C | 6.09 | 290 | 445 | 783 | ×1.5 high | ×1.4 mixed | ×1.7 high | — |
| AISI 316 clean, 100 °C | 1.26 | 173 | 69 | 288 | ×1.3 high | ×1.2 mixed | ×2.1 high | ×1.1 high |
| SAE 1078 clean, 20 °C | 6.09 | 222 | 361 | 616 | ×2.0 low | ×1.7 high | ×2.1 low | ×2.0 low |
| SAE 1078 oxidized, 20 °C | 6.09 | 222 | 368 | 632 | ×3.5 high | ×3.8 high | ×3.3 high | ×3.5 low |
| Copper clean, 100 °C | 0.84 | 20.3 | 18 | 67 | ×1.7 high | ×1.8 high | ×1.9 high | ×1.2 mixed |
| Copper oxidized, 100 °C | 0.84 | 20.3 | 26 | 100 | ×1.4 high | ×1.7 high | ×1.4 high | ×1.1 high |

Data: `PriceFletcher1980` Fig. 10 (304), `PetersonBajorek2002`
Fig. 5 (316), `Zakharchenko2014` Fig. 1.3 (compared with SAE 1078; the source does not state
the steel grade), `BuiDhir1985` Figs. 3–5 (copper; runs with dirt deposits left out).

This is not a blind test. The 316 and copper data supplied fitted values, and the formulas
were chosen after seeing the 304 data.

## 6. Other liquids

Same formulas with the properties of each liquid. The shape constants \(p, n, r\) keep the
water values, so this tests the shape on data it was not fitted to.

| Quantity | Choice for other liquids |
|---|---|
| \(q_{1,sat}\) | \(K\,r\,\rho_v^{1/2}[\sigma g(\rho_l-\rho_v)]^{1/4}\), \(K\) = 0.149 plate, 0.118 large cylinder |
| Subcooling factor | The section 2 factor, limited to 2.5 (`ElkassabgiLienhard1988`) |
| \(\Delta T_1\) | \(0.6\,\Delta T_K\) with the measured contact angle |
| \(\Delta T_2\) | Larger of \(\Delta T_K\) and the general form of Carbajo (55). \(\Delta T_K\) alone for nitrogen and above 1.5 MPa |
| Film boiling | (35), \(D\) = 25.4 mm for plates, 14 mm for the tube |

Contact angles are the advancing angles of `RamilisonLienhard1987` Table 2. The R113 angle is
assumed for the nickel tube and 0° for nitrogen.

### 6.1 Boiling bath

![Other liquids in a boiling bath: calculated and measured HTC](../images/htc-boiling-curve-liquids-saturated.png)

| Liquid and wall | \(q_1\), kW/m² | \(\Delta T_1\), K | \(q_2\), kW/m² | \(\Delta T_2\), K | Typical HTC error |
|---|---|---|---|---|---|
| Acetone, copper plate | 386 | 42 | 16.7 | 91 | mirror ×1.2, rough ×3.8 |
| n-Pentane, copper plate | 279 | 36 | 23.0 | 113 | mirror ×1.6, rough ×5.4 |
| R113, copper plate | 225 | 33 | 12.9 | 80 | mirror ×1.2, rough ×3.0 |
| Benzene, Teflon-coated copper | 353 | 48 | 16.4 | 80 | ×1.1 |
| R113, nickel tube, 1 bar | 177 | 41 | 14.7 | 79 | ×3.0 |
| R114, nickel tube, 3 bar | 232 | 27 | 23.6 | 103 | ×3.5 |
| R114, nickel tube, 20 bar | 218 | 6.8 | 6.0 | 11 | ×2.8 |
| R12, nickel tube, 7 bar | 325 | 20 | 30.1 | 124 | ×2.7 |
| R12, nickel tube, 30 bar | 219 | 4.2 | 4.7 | 6.9 | ×2.0 |
| Nitrogen, copper | 184 | 14 | 3.3 | 23 | ×5.7 |
| Nitrogen, stainless steel | 184 | 31 | 6.5 | 51 | Fig. 47a ×2.3, Fig. 47b ×3.4 |

Data: `RamilisonLienhard1987` Table 1, `Hesse1973` Tables 1–3, `KalininBerlinKostiouk1987`
Fig. 47a and 47b. The nitrogen pressure is not printed; 1 atm is assumed.

- Smooth copper plates: the approach works.
- Rough copper: the measured peak is at a much cooler wall, so \(\Delta T_1\) is 2–3 times too
  large. Use a measured \(\Delta T_1\).
- Nickel tube: \(\Delta T_1\) is mostly too large and film boiling is 1.4–2.7 times too low.
- Above about 15 bar \(\Delta T_K\) falls to 7–11 K, against measured minima at 32–49 K. It must
  not be used alone there.
- Above \(p/p_c = 0.16\) the gate keeps the Carbajo general form. A fitted cap of
  \(1.5(T_c - T_{sat})\) is not used. On the eight Hesse minima above that ratio the typical
  \(\Delta T_2\) error is ×1.37 for Carbajo general, ×3.54 for Kalinin (62), ×2.64 for the
  Lienhard 1976 superheat limit, ×3.42 for Henry and ×3.33 for Berenson. Baumeister–Simon
  and Spiegler fall below saturation. R12 at 30 bar remains the worst Carbajo case, 75 K
  against 32 K.

### 6.2 Cold bath

![Other liquids in a cold bath: calculated HTC and measured peak flux](../images/htc-boiling-curve-liquids-subcooled.png)

No local source gives a full boiling curve of another liquid below its boiling point. The top
row is calculation only. The bottom row compares the rise of \(q_1\) with
`ElkassabgiLienhard1988` Figs. 4–6, wires of 0.8–1.5 mm.

| Liquid | Below the 2.5 limit (bath at least 5 K cold) | At the limit | Limit reached at |
|---|---|---|---|
| Acetone | ×1.06 | 6 % high | 43 K |
| R113 | ×1.08 | 11 % high | 42 K |
| Methanol | ×1.11 | 13 % high | 47 K |

The limit comes from the same paper, so only the first column is an independent check. The
readings are automatic drafts and have not been confirmed.

## 7. Known limits

| Limit | Next step |
|---|---|
| In 20 °C water the curve beyond \(\Delta T_2\) is 2–4 times below the measurements. Most measured clean curves are still falling at their hottest point, so film boiling was not reached and \(\Delta T_2\) is probably too low there | Measured \(\Delta T_2\) in water more than 31 K below boiling |
| (35) is extrapolated in 20 °C water: 80 K subcooling, the paper covers 0–50 K | Film-boiling flux measured at 50–80 K subcooling |
| (35) is for a still bath | Eq. (39) of the same paper for flow of 2–45 cm/s |
| \(q_1\) is still Lienhard–Dhir on saturated 316 and on the Zakharchenko steel. Copper in boiling water uses Kalinin (60) | \(\Delta T_1\) of 316 must move with \(q_1\) if that wall changes; cooling instead of steady heating |
| Oxide changes only wetting; the thermal resistance of scale is missing | Add scale thickness over its conductivity |
| \(\gamma\) for carbon steel, \(\theta\) and \(D\) are assumed | Measured surface data |
| \(\Delta T_1\) does not describe rough walls or the nickel tube (section 6.1) | Caller-supplied \(\Delta T_1\) or surface constant |
| AISI 316 in water 5–20 K below boiling: \(\Delta T_2\) is about 100–200 K lower than `PetersonBajorek2002` Fig. 8 | Keep the Peterson–Bajorek correlation for that case |
| No measured HTC of other liquids in a cold bath | Subcooled boiling curves of organic liquids |

## 8. Files

- Plots: `docs/images/htc-boiling-curve-steel.png` and `htc-boiling-curve-copper.png`.
- Other liquids: `docs/images/htc-boiling-curve-liquids-saturated.png` and
  `htc-boiling-curve-liquids-subcooled.png`, from the git-ignored
  `tmp/reports/python/htc/film-other-liquids/liquids_curves.py`.
- Plots above were redrawn from `POST /thermodynamics/boiling-curve` on 30 December 2026,
  after the copper peak flux and the cold-bath steel changes. The redraw script is the
  git-ignored `tmp/reports/python/htc/transition-adjusted/redraw_approach.py`.

## 9. References

The number is the entry in [`REFERENCES.md`](../REFERENCES.md).

**Formulas and constants**

- [205] `KalininBerlinKostiouk1987`. Kalinin, E.K.; Berlin, I.I.; Kostiouk, V.V. Transition
  Boiling Heat Transfer. *Advances in Heat Transfer* 18, 241–323. Academic Press, 1987.
  <https://doi.org/10.1016/S0065-2717(08)70120-5>. Used: eqs. (60), (62), (63).
- [183] `Carbajo1985`. Carbajo, J.J. A study on the rewetting temperature. *Nuclear
  Engineering and Design* 84(1), 21–52, 1985.
  <https://doi.org/10.1016/0029-5493(85)90310-3>. Used: eq. (55), Table 6.
- [211] `DhirPurohit1978`. Dhir, V.K.; Purohit, G.P. Subcooled film-boiling heat transfer
  from spheres. *Nuclear Engineering and Design* 47(1), 49–66, 1978.
  <https://doi.org/10.1016/0029-5493(78)90004-3>. Used: eqs. (35)–(37), p. 61; Table 1,
  p. 59. Discussed: eqs. (34), (39).
- [210] `Lienhard1988`. Lienhard, J.H. Burnout on Cylinders. *Journal of Heat Transfer*
  110(4b), 1271–1286, 1988. <https://doi.org/10.1115/1.3250626>. Used: eq. (23), p. 1279,
  the Ivey–Morris factor and its range.
- [180] `RohsenowHartnettCho1998`. Rohsenow, W.M.; Hartnett, J.P.; Cho, Y.I. (eds.).
  *Handbook of Heat Transfer*, 3rd ed. McGraw-Hill, 1998. ISBN 0-07-053555-8. Used:
  eq. (15.122).
- [111] `Rohsenow1952`. Rohsenow, W.M. A Method of Correlating Heat-Transfer Data for
  Surface Boiling of Liquids. *Transactions of the ASME* 74, 969–975, 1952. Used: nucleate
  boiling line for copper.

**Measured data**

- [207] `PriceFletcher1980`. Price, R.F.; Fletcher, A.J. Determination of surface
  heat-transfer coefficients during quenching of steel plates. *Metals Technology* 7(5),
  203–211, 1980. <https://doi.org/10.1179/030716980803286739>. Used: Fig. 10.
- [202] `PetersonBajorek2002`. Peterson, L.J.; Bajorek, S.M. Experimental Investigation of
  Minimum Film Boiling Temperature for Vertical Cylinders at Elevated Pressure.
  ICONE10-22520, *10th International Conference on Nuclear Engineering*, Arlington, VA,
  14–18 April 2002, 883–892. <https://doi.org/10.1115/ICONE10-22520>. Used: Figs. 5 and 8.
- [198] `BuiDhir1985`. Bui, T.D.; Dhir, V.K. Transition Boiling Heat Transfer on a Vertical
  Surface. *Journal of Heat Transfer* 107(4), 756–763, 1985.
  <https://doi.org/10.1115/1.3247501>. Used: Figs. 3–5.
- [206] `Zakharchenko2014`. Захарченко М.В. *Разработка и внедрение устройства и технологии
  ускоренного охлаждения для обеспечения механических свойств металла рельсовых накладок*
  (Accelerated cooling of rail joint bars). Дис. канд. техн. наук 05.16.02. ВНИИМТ / УрФУ,
  Екатеринбург, 2014. Used: Fig. 1.3, p. 27, which the thesis takes from: Luty, W. Cooling
  media and their properties. In: Liščić, B.; Tensi, H.M.; Canale, L.C.F.; Totten, G.E.
  (eds.), *Quenching Theory and Technology*, 2nd ed., ch. 12. CRC Press, 2010.
  <https://doi.org/10.1201/9781420009163>.
- `RamilisonLienhard1987`, `Hesse1973` and `ElkassabgiLienhard1988` (section 6): full entries
  in [`REFERENCES.md`](../REFERENCES.md).

**Wall properties.** SAE 1078: \(\lambda\) 41.4 W/(m·K) and \(c_p\) 577 J/(kg·K) near 300 °C
from `shared/processed/metal-data/`. That dataset does not record the original source of
these two values. Density 7850 kg/m³ is a nominal value.
