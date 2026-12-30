# Boiling curve from two points: trial approach

Date: 30 December 2026

Status: 🟡 trial, not in the calculator. Companion to
[`HTC_TRANSITION_BOILING_PLAN.md`](HTC_TRANSITION_BOILING_PLAN.md), whose §4 still proposes
Kalinin's algorithm (57)–(59) for the branch between the two points. This page
uses a log–log cubic there. Choose one before coding.

Scope: pure water at 1 atm, immersion, vertical wall. Full references are in section 8.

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

**Superheat, steel.** `KalininBerlinKostiouk1987` (62) and (63):

\[
\Delta T_K = (T_{crit} - T_{bath})\left[0.16 + 2.5\sqrt{e} + e^2\right]\frac{1+\cos\theta}{2},
\qquad e = \sqrt{\frac{(k\rho c_p)_l}{(k\rho c_p)_w}},
\qquad \Delta T_1 = 0.6\,\Delta T_K
\]

Eq. (62) also has the factor \(1 + 0.13\cos\gamma\) for the wall inclination. It is 1 for a
vertical wall. Contact angle \(\theta\): 54° clean, 0° oxidized (assumed).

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

**Flux at and beyond point 2.**

\[
q(\Delta T) = h_{conv}\Delta T_{sub} + h_f(\Delta T)\,\Delta T + q_{rad}(\Delta T)
 + h_f(\Delta T_2)\,\frac{\Delta T_2^2}{\Delta T}, \qquad q_2 = q(\Delta T_2)
\]

- \(h_f\): laminar film boiling on a 0.1 m vertical wall, `IsachenkoHeatTransfer` (13.26).
- Last term: at \(\Delta T_2\) it doubles the film term, following Kalinin (61),
  \(q_2 \approx a_2 + 2b_2\Delta T_2\). Its \(1/\Delta T\) fade is our reading of the
  \(E\vartheta^{-1}\) term of (57). It keeps the curve nearly flat at point 2.
- \(h_{conv} = 1256\) W/(m²·K): one trial constant from the calculator's natural convection
  on a vertical plate. Recalculate it for the real wall and bath before coding.

**Radiation.** `Incropera2011` (10.10), (10.11), temperatures in kelvin:

\[
q_{rad} = 0.75\,\varepsilon\,\sigma\left(T_{wall}^4 - T_{sat}^4\right)
\]

| Surface, Table A.11, p. 1008 | \(\varepsilon\) 600 K | 800 K | 1000 K |
|---|---|---|---|
| Stainless, cleaned | 0.24 | 0.28 | 0.35 |
| Stainless, lightly oxidized | 0.33 (800 K value) | 0.33 | 0.40 |
| AISI 347, stably oxidized | 0.87 | 0.88 | 0.89 |
| Copper, highly polished | 0.04 | 0.04 | 0.04 |
| Copper, stably oxidized | 0.50 | 0.58 | 0.80 |

The end values are held outside 600–1000 K. Carbon steel is not in the table. It
borrows cleaned stainless when clean and AISI 347 when oxidized.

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
| Steel | 2.92 | 1.58 | 0.40 | Fitted on `PetersonBajorek2002` Fig. 5, AISI 316 |
| Copper | 1 | 3 | 0.86 | \(p\) set to 1, \(n\) from Rohsenow, \(r\) fitted on `BuiDhir1985` |

## 5. Comparison with measured HTC

![Steel: calculated and measured HTC](../images/htc-boiling-curve-steel.png)

![Copper: calculated and measured HTC](../images/htc-boiling-curve-copper.png)

Typical error is \(\exp(\overline{|\ln(h_{calc}/h_{meas})|})\). "High" and "low" describe the
calculated value.

| Surface, water | \(q_1\), MW/m² | \(\Delta T_1\), K | \(q_2\), kW/m² | \(\Delta T_2\), K | All | Below 1 | 1 to 2 | Beyond 2 |
|---|---|---|---|---|---|---|---|---|
| AISI 304 clean, 20 °C | 6.09 | 225 | 332 | 673 | ×2.6 | ×2.6 high | ×2.4 low | ×4.7 low |
| AISI 304 lightly oxidized, 20 °C | 6.09 | 284 | 353 | 720 | ×1.5 | ×1.6 high | ×1.3 high | ×2.3 low |
| AISI 316 clean, 100 °C | 1.26 | 165 | 94 | 276 | ×1.3 | ×1.3 high | ×2.3 high | ×1.2 high |
| SAE 1078 clean, 20 °C | 6.09 | 176 | 307 | 607 | ×2.5 | ×2.9 high | ×1.9 mixed | ×4.8 low |
| SAE 1078 oxidized, 20 °C | 6.09 | 222 | 335 | 623 | ×4.1 | ×5.3 high | ×3.1 high | ×4.0 low |
| Copper clean, 100 °C | 1.26 | 20.3 | 29 | 67 | ×1.9 | ×2.2 high | ×2.5 high | ×1.1 high |
| Copper oxidized, 100 °C | 1.26 | 20.3 | 40 | 100 | ×2.0 | ×2.5 high | ×2.0 high | ×1.3 high |

Data: `PriceFletcher1980` Fig. 10 (304; readings not yet confirmed), `PetersonBajorek2002`
Fig. 5 (316), `Zakharchenko2014` Fig. 1.3 (compared with SAE 1078; the source does not state
the steel grade), `BuiDhir1985` Figs. 3–5 (copper; runs with dirt deposits left out).

This is not a blind test. The 316 and copper data supplied fitted values, and the formulas
were chosen after seeing the 304 data.

## 6. Known limits

| Limit | Next step |
|---|---|
| Film boiling in 20 °C water is 2–5 times too low. Most measured clean curves are still falling at their hottest point, so their minimum was not reached | A film-boiling formula for strongly subcooled water, for example Dhir and Purohit (`DhirPurohit1978`, now in the source pool; not used in this version) |
| \(q_1\) is too high for copper, saturated 316 and the Zakharchenko steel | Correction for the wall and for cooling instead of steady heating |
| Oxide changes only wetting and emissivity; the thermal resistance of scale is missing | Add scale thickness over its conductivity |
| \(\gamma\), \(\theta\) and the carbon-steel emissivity are assumed | Measured surface data |

## 7. Files

- Plots: `docs/images/htc-boiling-curve-steel.png` and `htc-boiling-curve-copper.png`.
- Trial script, git-ignored: `tmp/reports/python/htc/transition-adjusted/boiling_curve_approach.py`.
  It writes `approach-steel.png` and `approach-copper.png` beside itself. Copy them over the
  two plots above after a change.

## 8. References

The number is the entry in [`REFERENCES.md`](../REFERENCES.md).

**Formulas and constants**

- [205] `KalininBerlinKostiouk1987`. Kalinin, E.K.; Berlin, I.I.; Kostiouk, V.V. Transition
  Boiling Heat Transfer. *Advances in Heat Transfer* 18, 241–323. Academic Press, 1987.
  <https://doi.org/10.1016/S0065-2717(08)70120-5>. Used: eqs. (57), (61)–(63).
- [183] `Carbajo1985`. Carbajo, J.J. A study on the rewetting temperature. *Nuclear
  Engineering and Design* 84(1), 21–52, 1985.
  <https://doi.org/10.1016/0029-5493(85)90310-3>. Used: eq. (55), Table 6.
- [210] `Lienhard1988`. Lienhard, J.H. Burnout on Cylinders. *Journal of Heat Transfer*
  110(4b), 1271–1286, 1988. <https://doi.org/10.1115/1.3250626>. Used: eq. (23), p. 1279,
  the Ivey–Morris factor and its range.
- [180] `RohsenowHartnettCho1998`. Rohsenow, W.M.; Hartnett, J.P.; Cho, Y.I. (eds.).
  *Handbook of Heat Transfer*, 3rd ed. McGraw-Hill, 1998. ISBN 0-07-053555-8. Used:
  eq. (15.122).
- [111] `Rohsenow1952`. Rohsenow, W.M. A Method of Correlating Heat-Transfer Data for
  Surface Boiling of Liquids. *Transactions of the ASME* 74, 969–975, 1952. Used: nucleate
  boiling line for copper.
- [156] `IsachenkoHeatTransfer`. Isachenko, V.P.; Osipova, V.A.; Sukomel, A.S. *Heat
  Transfer* (Теплопередача). Energia / Mir, several editions. Used: eq. (13.26), p. 274.
- [107] `Incropera2011`. Bergman, T.L.; Lavine, A.S.; Incropera, F.P.; DeWitt, D.P.
  *Fundamentals of Heat and Mass Transfer*, 7th ed. Wiley, 2011. ISBN 978-0-470-50197-9.
  Used: eqs. (10.10), (10.11), p. 664; Table A.11, p. 1008.

**Measured data**

- [207] `PriceFletcher1980`. Price, R.F.; Fletcher, A.J. Determination of surface
  heat-transfer coefficients during quenching of steel plates. *Metals Technology* 7(5),
  203–211, 1980. <https://doi.org/10.1179/030716980803286739>. Used: Fig. 10.
- [202] `PetersonBajorek2002`. Peterson, L.J.; Bajorek, S.M. Experimental Investigation of
  Minimum Film Boiling Temperature for Vertical Cylinders at Elevated Pressure.
  ICONE10-22520, *10th International Conference on Nuclear Engineering*, Arlington, VA,
  14–18 April 2002, 883–892. <https://doi.org/10.1115/ICONE10-22520>. Used: Fig. 5.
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

**Wall properties.** SAE 1078: \(\lambda\) 41.4 W/(m·K) and \(c_p\) 577 J/(kg·K) near 300 °C
from `shared/processed/metal-data/`. That dataset does not record the original source of
these two values. Density 7850 kg/m³ is a nominal value.

**Mentioned, not used**

- Dhir, V.K.; Purohit, G.P. Subcooled film-boiling heat transfer from spheres. *Nuclear
  Engineering and Design* 47(1), 49–66, 1978. <https://doi.org/10.1016/0029-5493(78)90004-3>.
