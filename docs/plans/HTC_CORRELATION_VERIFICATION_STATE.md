# HTC correlation verification state

Date: 2026-12-27. Inventory used by
[`HTC_CODE_GAP_BUILD_PLAN.md`](HTC_CODE_GAP_BUILD_PLAN.md).
Companion: [`HTC_SOURCE_AND_META_INVENTORY.md`](HTC_SOURCE_AND_META_INVENTORY.md).
Figure work stays on [`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](HTC_HEAT_FLUX_FIGURE_CHECKLIST.md).

Code and current session docs override the 2026-12-23 reports under
`tmp/reports/htc/`. Those reports still say boiling and Nu code were unchanged,
and they still list Mikheev, Petukhov, Gunn, Labuntsov nucleate, and Isachenko
vertical film as removed from docs. Later passes restored those docs, and code
`mikheev` now uses the printed \(0.021\).

`docs/migration/thermodynamics/CHECKLIST.md` PHASE 6 boxes mark code presence
after the 2026-12-26 code-gap build. Tube condensation code uses \(C=0.729\).
Rotating Auto, ellipse Auto, and cone Auto stay refused. `FLUIDIZED_BED` Auto is Molerus.

## 1. What counts as verified

| Kind | Meaning | Where it lives |
|---|---|---|
| Formula proof | Page image or page-ocr of a local original prints the equation and coefficients | Session docs `HTC_00`–`HTC_05`, CH07 Appendices A–E |
| Printed checkpoint | Number the source prints as its own calculated result, at printed inputs | `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json` |
| Figure read | Marker or curve read, `confidence: figure-read` | `shared/processed/heat-transfer/tolubinsky1980/figure-reads.json` (Figs. 56, 57, 58, 59, 63, 64) |
| Dataset number | Stored coefficient or \(k\), \(n\), \(\beta\) taken from a printed source | `shared/processed/heat-treatment/quenchant-model-parameters/` |
| Code match | Implemented form equals the current documented form | `CorrelationName` and the Nu / boiling files |

A formula proof is not a checkpoint. A figure read is not a printed checkpoint.
A calculator match to a printed checkpoint is the code check. The recorded
Rohsenow and Gorenflo deviations below are calculator-minus-printed differences.

Chandra graph tables and unverified automatic mark lists are not dataset numbers.

## 2. Surfaces that exist today

| Surface | What it evaluates |
|---|---|
| `POST /api/v1/thermodynamics/dimensionless` | Named `CorrelationName` on a `FlowGeometry` |
| Calculator regime switch | Convection, nucleate `pool_boiling`, film `film_boiling_*`, condensation `condensation_*` |
| Solution `/htc` | Convection, Tolubinsky nucleate, Jamialahmadi 2004 eq. (41) for NaCl, Na\(_2\)SO\(_4\), KNO\(_3\) |
| HTC_00 regime orchestrator | Documented. CHF and Leidenfrost stay caller inputs on the orchestrator path. `POST /thermodynamics/chf` evaluates pool CHF / MHF |
| HTC_01 CHF / MHF | Documented. `POST /thermodynamics/chf` evaluates Lienhard–Dhir, Ivey–Morris and Berenson \(q_{\min}\). Dataset \(k=0.14\) stays |
| HTC_05 \(\tau_{nb}\) | Documented. Solution path already evaluates Kobasko duration |
| Labuntsov nucleate Nu (13.14) | Documented in HTC_03. No `CorrelationName` |
| Hamilton micro-fin eq. (6) | Documented in HTC_03. No backend thermodynamics method |
| VDI G9 packed-bed default | Documented. Code Auto is `vdi_g9_packed_bed` |
| VDI G3 coil default | Documented. Code Auto is `vdi_g3_coil` |
| `FLUIDIZED_BED` | Gas Auto is `molerus_fluidized`. Liquid Auto is `vdi_m5_liquid_fluidized` |

`CorrelationName` has 93 members, including retired `chen_condensation`, the G1 / G3 / G9 keys, and the Rohsenow chapter 4–6 keys.

## 3. Printed nucleate HTC checkpoints

Specs read the shared JSON. Calculator registers stay in the backend:

- `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json`
- `shared/processed/heat-transfer/tolubinsky1980/figure-reads.json`
- `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-checkpoint-register.data.ts`
- `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-figure-read-register.data.ts`

| Source | Printed result | Register |
|---|---|---|
| `Mikheev1977` Example 4-1, p. 137, eq. (4-11) | water, \(q=1.5\times 10^6\): \(\alpha=7.05\times 10^4\) at 10 bar, \(1.86\times 10^5\) at 100 bar | `deviation`. Auto Rohsenow at the printed \(\Delta t\). \(\Delta\alpha\) \(257807\) and \(95397\,\mathrm{W/(m^2 K)}\) |
| `VDI2010` Example 1, p. 776 | water, 100 bar: \(\alpha_1=15.77\), \(\alpha_2=70.0\,\mathrm{kW/m^2 K}\) | `deviation`. Gorenflo. \(\Delta\alpha\) \(125.47\) and \(559.08\,\mathrm{W/(m^2 K)}\) |
| `VDI2010` Table 1, p. 768 | water \(\alpha_{0,\mathrm{calc}}=4.13\,\mathrm{kW/m^2 K}\) from printed \(P_f=1.268\) | `checked` for eq. (8). Calculator uses Table 1 \(\alpha_{0,\mathrm{exp}}=5.60\) |
| `VDI2010` Example 2, p. 777 | R22 calculated \(\alpha\) steps | `input-not-printed`. Other-fluid Gorenflo \(n\) and \(F(p^*)\) evaluate; R22 auto properties are not filled |
| `KobaskoHtFundamentals` Table 7, p. 12 | water salt solution; table label “water solution”; Tolubinsky 152248 / 193929 / 224989 / 271273 | `input-not-printed`. Salt, concentration, \(T_s\), \(W''\), and properties are not printed |

Incropera Example 10.1 prints Rohsenow \(q''_s=836\,\mathrm{kW/m^2}\), not \(h\).
Jamialahmadi 2004 prints figures, not a calculated \(\alpha\) table.

Tolubinsky Fig. 57 is a helium figure read of \(q\) versus wall superheat.
Tolubinsky Figs. 58–59 are figure reads of subcooled circulating boiling.
They stay out of the checkpoint register.

Tolubinsky and Stephan saturation state was repaired after
`tmp/reports/htc/tolubinsky-stephan-implementation-verification.md`: Helmholtz
vapour root, Stephan \(X_3\) / \(X_4\) in the 1980 kJ units. Live values after
that repair are in `tmp/reports/htc/tolubinsky-stephan-saturation-update.md`.

## 4. Phase-change methods

| Method | Docs | Code | Verification |
|---|---|---|---|
| Rohsenow `Incropera2011` (10.5), Table 10.1 water \(C_{s,f}=0.0128\), \(n=1\) | HTC_03 | `rohsenow`, Auto of `pool_boiling` | Formula proven. Mikheev Example 4-1 is a different printed correlation; recorded deviation |
| Tolubinsky–Kobasko \(Nu=75 K^{0.7}Pr^{-0.2}\) | HTC_03 | `tolubinsky_kobasko` | Formula proven on `Tolubinsky1980` p. 148. Kobasko Table 7 stored; calculator comparison blocked by missing inputs |
| Cooper (8) | HTC_03 | `cooper` | Formula proven on `Cooper1984` p. 790. No printed calculated-\(\alpha\) checkpoint stored |
| Stephan–Abdelsalam (6)–(10) | HTC_03 | `stephan_abdelsalam` dispatches by `stephanClass` | Formula proven. Water Auto stays (6) |
| Gorenflo VDI H2 (5)–(9c) | HTC_03 | `gorenflo_pool`, water and other-fluid \(n\) / \(F(p^*)\), \(F_W\) (9c) | Formula proven. Example 1 recorded deviation. Example 2 `input-not-printed` |
| Hamilton micro-fin (6) | HTC_03 | absent | Formula proven on the paper p. 10. Not on `pool_boiling` |
| Jamialahmadi (41) | HTC_03 electrolyte | solution `/htc` | Formula proven. Paper prints figures, not a calculated-\(\alpha\) table. Specs cover the solution path |
| Labuntsov (13.13)–(13.14) | HTC_03 | absent | Coefficients proven on Isachenko p. 266. \(l_*\) / \(w_*\) expansions still open |
| Kutateladze \(\alpha\sim q^{2/3}\) | HTC_03 | slope only; no Nu method | Proven as a mass-calculation slope |
| Bromley cylinder \(0.62\), sphere \(0.67\) | HTC_02 | `bromley_film_*` | Formula proven. Radiation uses (10.10) when \(h_{\mathrm{rad}}<h_{\mathrm{conv}}\); (10.9) is documented and not the live branch |
| Isachenko vertical film (13.26), \(c=0.943\) | HTC_02 | `isachenko_film_vertical` | Page image prints \(r\) under the radical. Code includes \(r\) |
| CHF \(k=0.14\), Zuber \(\pi/24\), \(q_{\min}\) \(C=0.09\), water \(\Delta T_{e,D}\approx 120^\circ\mathrm{C}\) | HTC_01 | `POST /thermodynamics/chf` uses Lienhard–Dhir \(0.149\); JSON \(k=0.14\) stays | Dataset numbers proven against local OCR |
| Berenson plate \(0.425\); Hsu–Westwater (15.161) | HTC_02 | `berenson_film_plate`, `hsu_westwater_film_vertical` | Page images of PDF 1049–1050 |
| Sphere condensation \(0.826\) / Rohsenow \(0.815\) | HTC_04 | Auto \(0.826\); optional Rohsenow key | Both printed |
| Shah / Jaster–Kosky | HTC_04 | in-tube Auto by \(j_g^*\) | Page images of PDF 947–951 |
| Gungor–Winterton / Kandlikar | HTC_06 | flow-boiling Auto / preferred | Table 17.26 Froude and \(c_5\) |
| Molerus (13.3.3) | HTC_06 | `molerus_fluidized` | Page image of PDF 890 |
| Nusselt plate \(0.943\); wavy Kutateladze (10.39); Labuntsov condensation (10.40); wave-free (10.38) | HTC_04 | implemented | 2026-12-23 OCR KEEP |
| Nusselt tube | HTC_04 and CHECKLIST \(C=0.729\) | `CONDENSATION.nusseltTubeCoeff = 0.729` | Docs proven. Code matches |
| Nusselt sphere \(C=0.826\) | HTC_04 | `condensation_sphere` Auto | Docs and code |
| VDI J1 p. 907 (16)–(19) | HTC_04 optional | absent | Documented restatement |
| `chen_condensation` | retired | throws | Keep retired |

Stephan simplified \(\alpha=c\dot{q}^n\) eqs. (11)–(14) stay unadopted: they need plotted \(c_i(p)\).

## 5. Code gaps against current docs

Re-read on 2026-12-26. Auto means the selector default for that geometry.

### 5.1 Documented form and live code after the 2026-12-26 build

| Item | Docs now | Code now | Auto? |
|---|---|---|---|
| `sphere_ranz_marshall` | \(2+0.6\,\mathrm{Re}^{1/2}\mathrm{Pr}^{1/3}\) | prefactor \(0.6\) | yes, `SPHERE_FORCED` unless `isDiffusion` |
| `mills` | Hausen (8.57): \(0.0668\) / \(0.04\) | matches | yes, laminar pipe |
| `whitaker_pipe` | Eq. (22), \(\mathrm{Pr}^{0.42}\) | matches | no |
| `whitaker_flat_plate` | plate Eqs. (23)–(29) | matches | no |
| `whitaker_tube_bank` | staggered (58)/(59); inline refuses | matches | no |
| `whitaker_packed_bed` | (54); packed \(\mathrm{Re}\) from (51) | matches | no |
| `zukauskas` | (7.58)–(7.59), Tables 7.5–7.6, \(\mathrm{Pr}/\mathrm{Pr}_s\) | matches; missing \(\mathrm{Pr}_s\) refuses | yes, tube banks |
| `nusselt_condensation` tube | \(C=0.729\) | matches | yes, horizontal tube |
| `mcadams_hot_down` | (9.32) \(0.52\,\mathrm{Ra}^{1/5}\) | matches | yes, hot-down plate |
| `petukhov` | (48) with \(K_1,K_2\); (49) \(\xi=(1.82\log_{10}\mathrm{Re}-1.64)^{-2}\) | matches | no |
| `gnielinski_v2` | Churchill Darcy with roughness | matches | no |
| `gnielinski` | (8.21) \(f=(0.790\ln\mathrm{Re}-1.64)^{-2}\) | matches | yes, turbulent pipe |
| `isachenko_roughness` | Gomelauri (8.20) | matches; missing \(s/\delta\) refuses | no |
| `martin_jet_single` | VDI G10 (6), \(F(\mathrm{Re})\) | matches; reads `d_jet` | yes, single jet |
| `martin_jet_array` | VDI G10 (8), \(\mathrm{Re}^{2/3}\) | matches; reads `d_jet` | yes, jet array |
| `elliptical_cylinder_owen` | Incropera (7.52) and Table 7.3 | Owen stub remains; Auto refuses | Auto refused |
| `seban_mclaughlin` | preferred coil key | unchanged | no |
| `vdi_g3_coil` | VDI G3 | matches; missing \(T_\mathrm{surface}\) refuses | yes, `HELICAL_COIL` |
| packed-bed default | VDI G9 | `vdi_g9_packed_bed`; missing \(\varepsilon\) refuses | yes |
| `dorfman_disk` | omitted; Problem 6.16 is \(h=C\) | Dorfman remains; Auto refuses | Auto refused |
| `bjorklund_kays` | omitted; Problem 9.62 is \(0.133\,\mathrm{Re}_D^{2/3}\mathrm{Pr}^{1/3}\) | Bjorklund remains; Auto refuses | Auto refused |

Zukauskas now uses Tables 7.5–7.6, \(C_2\) from Table 7.6, \(\mathrm{Re}_{\max}\),
and \((\mathrm{Pr}/\mathrm{Pr}_s)^{1/4}\) with exponent \(0.36\) for water heating.

### 5.2 Live code whose documented formula was left omitted

| Key | Code form | Why it is still a gap |
|---|---|---|
| `transitional` | G1 interpolation on the preferred key; the unsourced \(0.008\,\mathrm{Re}^{0.9}\,\mathrm{Pr}^{0.43}\) body stays unused | Preferred key evaluates G1 |
| `sphere_diffusion` | \(2+0.17\,\mathrm{Re}^{2/3}\) | \(\mathrm{Pr}=0.7\) special case. Preferred key still evaluates |
| `webb_eckert_goldstein` | Blasius + Colburn, \(1.77 e/D\) | Named original not in the local pool. Preferred key |
| `cone_yuge` | \(0.58\,\mathrm{Re}^{0.5}\mathrm{Pr}^{1/3}\) | Cone Nu still unsourced. Preferred key |

### 5.3 Documented and implemented, coefficient match already recorded

These were OCR KEEP on 2026-12-23, or restored later. The 2026-12-26 build
re-read the methods it patched:

`fully_developed_uniform_T`, `fully_developed_uniform_q`, `dittus_boelter`,
`sieder_tate_laminar`, `sieder_tate_turbulent`, `mikheev` (\(0.021\), \(\varepsilon_l\)
from Table 3-1), `flat_plate_laminar`, `flat_plate_turbulent`, `flat_plate_mixed`,
`churchill_ozoe`, `churchill_bernstein`, `hilpert`, `whitaker_cylinder`,
`whitaker_sphere`, `churchill_chu`, `churchill_chu_laminar`, `churchill_chu_all_ra`,
`morgan`, `churchill_chu_horizontal`, `mcadams_hot_up` (formula; citation §9.6.2),
`churchill_inclined`, `churchill_sphere_natural`, `hollands` as the \(\tau=0\) limit,
`globe_dropkin`, `gunn` (4.2) coefficients, `wakao_funazkri`, plate condensation
family, `rohsenow`, `tolubinsky_kobasko`, `cooper`, Stephan (6)–(10),
water and other-fluid Gorenflo, Bromley, Isachenko vertical film.

Wiring after the build:

- `raithby_hollands_cylinders` / `_spheres`: \(L_c\) / \(L_s\) of (9.60) / (9.63) built from radii.
- `macgregor_emery`: live API \(H/L=b/a\).
- `mixed_power_sum`: \(\mathrm{Nu}_F\) from Auto pipe/plate; `opposingFlow` selects the minus branch.
- G10 reads `d_jet`.
- Gorenflo other fluids use the `other*` constants.

### 5.4 Documented, still outside this build

| Item | State |
|---|---|
| Leidenfrost temperature | CHF endpoint returns \(q_{\min}\). Model gate implemented in `LeidenfrostGateService`; the hint calls that gate |
| Labuntsov nucleate Nu | Need printed \(l_*\) / \(w_*\) before a method |
| Hamilton micro-fin | Separate flow-boiling geometry |
| Sandall (6) | Preferred second method |
| Isachenko annulus (8.16) and coil zones | Docs only |
| Incropera Table 7.3, Problems 6.16 / 6.17 / 9.62 | Auto refuses ellipse and rotating geometries |
| VDI J1 condensation | Optional second method |
| Bundle and finned condensation | Implemented. (14.61)–(14.62) and Beatty–Katz (14.86)–(14.87). Omitted `eta_f` is Incropera (3.96) from `lambda_f` |

## 6. Still unproven, and not in current docs

These stay out of session docs until a local original prints them. Code for the
named `CorrelationName` keys is listed in §5.2 or §5.1.

| Item | Lead source | Local original |
|---|---|---|
| Kandlikar CHF | `Kandlikar2001` | absent |
| Henry \(q_{\mathrm{crit,2}}\) | `Henry1973` | absent |
| Klimenko film Nu | `Klimenko1981` | absent |
| Leidenfrost \(0.127\) | `Berenson1961` | present, p. 356 eq. (40). Not implemented and not a chosen model. Film \(0.425\) is printed in RohsenowHartnettCho1998 (15.162) |
| Leidenfrost, default | Baumeister, Simon 1973 | original absent. SI form printed in Bernardin, Mudawar 1999, p. 894 eq. (1) |
| Leidenfrost, cryogens at rest | Kalinin 1975 | original absent. Printed in Ahmad et al. 2024, p. 4 Table 1 |
| Cryogen MHF point, saturated pool boiling | Ahmad 2024 eqs. (3)–(8) | present. Usable for He, H₂, N₂, Ar. Gate row stays Kalinin until coded |
| Leidenfrost, cryogens in pipe flow | De Salve, Panella 1982 | original absent. Reprinted in the Darr et al. review; check against its data still open |
| Leidenfrost, subcooled water quench | Carbajo 1985 | present, pp. 42–45 eqs. (55)–(66). Surface factor is not predictable; no oil data |
| Kutateladze \(7\cdot 10^{-4}\) | `Kutateladze1952` | absent |
| Borishanskii \(K(N)\) | `Borishanskii1959` | absent. 1958 handbook is a different work |
| Wen–Yu \(\mathrm{Re}_{\mathrm{mf}}\) \(33.7\) / \(0.0408\) | `WenYu1966` | absent. VDI M5 prints (2a) |
| Yang–Maas; Kovalev Marangoni | 1994 / 2001 papers | absent |
| Dorfman 1963; Bjorklund–Kays 1959 | named originals | absent |
| Owen 1952; Yuge 1960; Webb 1971 | named originals | absent |

## 7. Stale files a build plan must not treat as current

| File | Stale claim |
|---|---|
| `tmp/reports/htc/htc-formula-ocr-progress.md` | Code unchanged; `mikheev`, `petukhov`, `gunn` removed from docs |
| `tmp/reports/htc/htc-formula-ocr-verification.md` | Same; Labuntsov and Isachenko film listed as removed |
| `tmp/reports/htc/htc-ch07-unverified-removed.md` | Same removal list |
| `tmp/reports/htc/htc-still-unproven-correlations.md` | Opening paragraph still says code unchanged |
| `tmp/reports/htc/tolubinsky-stephan-implementation-verification.md` | Pre-fix vapour density |
| `docs/migration/thermodynamics/CHECKLIST.md` PHASE 6 | Boxes are code-presence marks after the 2026-12-26 build |

## 8. Code-gap build plan

The build plan is [`HTC_CODE_GAP_BUILD_PLAN.md`](HTC_CODE_GAP_BUILD_PLAN.md).
Nucleate-boiling specs already read the shared JSON. Figure reads stay out of
the checkpoint register. Figure digitization stays on the figure checklist.
