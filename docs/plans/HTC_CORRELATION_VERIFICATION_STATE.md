# HTC correlation verification state

Date: 2026-12-26. Inventory for a later build plan that closes code gaps.
Companion: [`HTC_SOURCE_AND_META_INVENTORY.md`](HTC_SOURCE_AND_META_INVENTORY.md).
Figure work stays on [`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](HTC_HEAT_FLUX_FIGURE_CHECKLIST.md).

Code and current session docs override the 2026-12-23 reports under
`tmp/reports/htc/`. Those reports still say boiling and Nu code were unchanged,
and they still list Mikheev, Petukhov, Gunn, Labuntsov nucleate, and Isachenko
vertical film as removed from docs. Later passes restored those docs, and code
`mikheev` now uses the printed \(0.021\).

`docs/migration/thermodynamics/CHECKLIST.md` PHASE 6 boxes are stale: most
geometry rows stay unchecked while the API already implements them.
`CONDENSATION_HORIZONTAL_TUBE` is checked as \(C=0.729\) while code still uses
\(0.725\). `POOL_BOILING` stays unchecked.

## 1. What counts as verified

| Kind | Meaning | Where it lives |
|---|---|---|
| Formula proof | Page image or page-ocr of a local original prints the equation and coefficients | Session docs `HTC_00`–`HTC_05`, CH07 Appendices A–E |
| Printed checkpoint | Number the source prints as its own calculated result, at printed inputs | `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json` |
| Figure read | Marker or curve read, `confidence: figure-read` | `shared/processed/heat-transfer/tolubinsky1980/figure-reads.json` |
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
| HTC_00 regime orchestrator | Documented. CHF and Leidenfrost stay caller inputs. No CHF calculator in thermodynamics |
| HTC_01 CHF / MHF | Documented. Coefficients also sit in quenchant-model-parameter JSON. No thermodynamics endpoint |
| HTC_05 \(\tau_{nb}\) | Documented. Solution path already evaluates Kobasko duration |
| Labuntsov nucleate Nu (13.14) | Documented in HTC_03. No `CorrelationName` |
| Hamilton micro-fin eq. (6) | Documented in HTC_03. No backend thermodynamics method |
| VDI G9 packed-bed default | Documented. Code Auto is `gunn` / `wakao_funazkri` |
| VDI G3 coil default | Documented. Code Auto is `seban_mclaughlin` |
| `FLUIDIZED_BED` | Geometry enum exists. Selector has no case; default falls through to Gnielinski |

`CorrelationName` has 65 members, including retired `chen_condensation`.

## 3. Printed nucleate HTC checkpoints

Shared file and the backend copy both hold the printed cells. Specs still read
the backend copy:

- `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-checkpoints.data.ts`
- `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-checkpoint-register.data.ts`
- `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-figure-reads.data.ts`
- `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-figure-read-register.data.ts`

| Source | Printed result | Register |
|---|---|---|
| `Mikheev1977` Example 4-1, p. 137, eq. (4-11) | water, \(q=1.5\times 10^6\): \(\alpha=7.05\times 10^4\) at 10 bar, \(1.86\times 10^5\) at 100 bar | `deviation`. Auto Rohsenow at the printed \(\Delta t\). \(\Delta\alpha\) \(257807\) and \(95397\,\mathrm{W/(m^2 K)}\) |
| `VDI2010` Example 1, p. 776 | water, 100 bar: \(\alpha_1=15.77\), \(\alpha_2=70.0\,\mathrm{kW/m^2 K}\) | `deviation`. Gorenflo. \(\Delta\alpha\) \(125.47\) and \(559.08\,\mathrm{W/(m^2 K)}\) |
| `VDI2010` Table 1, p. 768 | water \(\alpha_{0,\mathrm{calc}}=4.13\,\mathrm{kW/m^2 K}\) from printed \(P_f=1.268\) | `checked` for eq. (8). Calculator uses Table 1 \(\alpha_{0,\mathrm{exp}}=5.60\) |
| `VDI2010` Example 2, p. 777 | R22 calculated \(\alpha\) steps | `input-not-printed`. Current Gorenflo uses water exponents; R22 auto properties are not filled |
| `KobaskoHtFundamentals` Table 7, p. 12 | water salt solution; table label “water solution”; Tolubinsky 152248 / 193929 / 224989 / 271273 | `input-not-printed`. Salt, concentration, \(T_s\), \(W''\), and properties are not printed |

Incropera Example 10.1 prints Rohsenow \(q''_s=836\,\mathrm{kW/m^2}\), not \(h\).
Jamialahmadi 2004 prints figures, not a calculated \(\alpha\) table.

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
| Stephan–Abdelsalam water (6); docs also print (7)–(10) | HTC_03 | `stephan_abdelsalam` evaluates water (6) only | Water form proven. Other fluid classes are documented and not implemented |
| Gorenflo VDI H2 (5)–(9c) | HTC_03 | `gorenflo_pool`, water exponents, water \(\alpha_0\) default \(5600\) | Formula proven. Example 1 recorded deviation. Example 2 `input-not-printed` |
| Hamilton micro-fin (6) | HTC_03 | absent | Formula proven on the paper p. 10. Not on `pool_boiling` |
| Jamialahmadi (41) | HTC_03 electrolyte | solution `/htc` | Formula proven. Paper prints figures, not a calculated-\(\alpha\) table. Specs cover the solution path |
| Labuntsov (13.13)–(13.14) | HTC_03 | absent | Coefficients proven on Isachenko p. 266. \(l_*\) / \(w_*\) expansions still open |
| Kutateladze \(\alpha\sim q^{2/3}\) | HTC_03 | slope only; no Nu method | Proven as a mass-calculation slope |
| Bromley cylinder \(0.62\), sphere \(0.67\) | HTC_02 | `bromley_film_*` | Formula proven. Radiation uses (10.10) when \(h_{\mathrm{rad}}<h_{\mathrm{conv}}\); (10.9) is documented and not the live branch |
| Isachenko vertical film (13.26), \(c=0.943\) | HTC_02 | `isachenko_film_vertical` | Coefficient proven. Printed radical has no \(r\) |
| CHF \(k=0.14\), Zuber \(\pi/24\), \(q_{\min}\) \(C=0.09\), water \(\Delta T_{e,D}\approx 120^\circ\mathrm{C}\) | HTC_01 | no thermodynamics calculator; JSON datasets exist | Dataset numbers proven against local OCR |
| Nusselt plate \(0.943\); wavy Kutateladze (10.39); Labuntsov condensation (10.40); wave-free (10.38) | HTC_04 | implemented | 2026-12-23 OCR KEEP |
| Nusselt tube | HTC_04 and CHECKLIST \(C=0.729\) | `CONDENSATION.nusseltTubeCoeff = 0.725` | Docs proven. Code open |
| Nusselt sphere \(C=0.826\) | HTC_04 | no sphere condensation geometry | Docs only |
| VDI J1 p. 907 (16)–(19) | HTC_04 optional | absent | Documented restatement |
| `chen_condensation` | retired | throws | Keep retired |

Stephan simplified \(\alpha=c\dot{q}^n\) eqs. (11)–(14) stay unadopted: they need plotted \(c_i(p)\).

## 5. Code gaps against current docs

Re-read on 2026-12-26. Auto means the selector default for that geometry.

### 5.1 Documented form differs from code

| Item | Docs now | Code now | Auto? |
|---|---|---|---|
| `sphere_ranz_marshall` | \(2+0.6\,\mathrm{Re}^{1/2}\mathrm{Pr}^{1/3}\) | prefactor \(0.4\) | yes, `SPHERE_FORCED` unless `isDiffusion` |
| `mills` | Hausen `Incropera2011` (8.57): \(0.0668\) / \(0.04\) | \(0.065\) / \(0.4\) | yes, laminar pipe |
| `whitaker_pipe` | Eq. (22), \(\mathrm{Pr}^{0.42}\) | \(\mathrm{Pr}^{1/3}\), comment still Eq. (1) | no |
| `whitaker_flat_plate` | plate Eqs. (23)–(29) | cylinder coefficients, comment Eq. (5) | no |
| `whitaker_tube_bank` | staggered (58)/(59); inline fails | Zukauskas-like power law, comment Eq. (12) | no |
| `whitaker_packed_bed` | (54) with no viscosity term; \(\mathrm{Re}\) from (51) | viscosity \(0.25\), comment Eq. (17) | no |
| `zukauskas` | (7.58)–(7.59), Tables 7.5–7.6, \(\mathrm{Pr}/\mathrm{Pr}_s\) | no \(C_2\), no \(\mathrm{Pr}/\mathrm{Pr}_s\); mid-band \(C_1,m\) differ | yes, tube banks |
| `nusselt_condensation` tube | \(C=0.729\) | \(C=0.725\) | yes, horizontal tube |
| `mcadams_hot_down` | (9.32) \(0.52\,\mathrm{Ra}^{1/5}\) | \(0.27\,\mathrm{Ra}^{1/4}\) | yes, hot-down plate |
| `petukhov` | preferred (48) with \(K_1,K_2\); (49) \(\xi=(1.82\log\mathrm{Re}-1.64)^{-2}\); (50) simplified | (50) form; friction \(0.79\ln\mathrm{Re}\) | no |
| `gnielinski_v2` | Churchill (18) with \(0.27\varepsilon/D\) | smooth-pipe Churchill A-term; \(\mathrm{Re}<3000\) returns \(3.66\) | no |
| `gnielinski` | Incropera (8.21) \(f=(0.790\ln\mathrm{Re}-1.64)^{-2}\) | \(0.79\) | yes, turbulent pipe |
| `isachenko_roughness` | Gomelauri (8.20) is the documented rough-pipe Nu | \(0.023\mathrm{Re}^{0.8}\mathrm{Pr}^{0.4}(1+1.77 e/D)\) | no |
| `martin_jet_single` | VDI G10 (6), printed p. 746 | Martin 1977 \(\mathrm{Re}^{0.5}\) form; comment VDI G8 | yes, single jet |
| `martin_jet_array` | VDI G10 (8), \(\mathrm{Re}^{2/3}\) | Martin 1977 \(\mathrm{Re}^{0.5}\) form; comment VDI G8 | yes, jet array |
| `elliptical_cylinder_owen` | Incropera (7.52) and Table 7.3 | Owen stub \(0.228\,\mathrm{Re}^{0.731}\) | yes, ellipse |
| `seban_mclaughlin` | VDI G3 is the coil default; Seban stays the live key | Seban–McLaughlin | yes, `HELICAL_COIL` |
| packed-bed default | VDI G9 | Auto `gunn` inside Gunn’s \(\mathrm{Re}\) and \(\varepsilon\) window, else `wakao_funazkri` | yes |
| `dorfman_disk` | omitted; Incropera Problem 6.16 is \(h=C\) | Dorfman \(0.36\) / \(0.0195\) | yes, rotating disk |
| `bjorklund_kays` | omitted; Incropera Problem 9.62 is \(0.133\,\mathrm{Re}_D^{2/3}\mathrm{Pr}^{1/3}\) | Bjorklund \(0.386(\mathrm{Ta}\,\mathrm{Pr})^{0.5}\) | yes, rotating cylinder |

Zukauskas mid-band details from the 2026-12-23 audit, still matching current
`NuCoefficients.zukauskasCoeffs`:

- \(100\le\mathrm{Re}<1000\): code uses \(0.27\) / \(0.35(S_T/S_L)^{0.2}\). Incropera says approximate as a single cylinder.
- Aligned \(10^3\)–\(2\cdot 10^5\): code \(C_1=0.21\), \(m=0.70\). Incropera \(0.27\), \(0.63\) for \(S_T/S_L>0.7\).
- Staggered \(10^3\)–\(2\cdot 10^5\): code always \(C_1=0.40\). Incropera \(0.35(S_T/S_L)^{1/5}\) if \(S_T/S_L<2\), else \(0.40\), and \(m=0.60\).

### 5.2 Live code whose documented formula was left omitted

| Key | Code form | Why it is still a gap |
|---|---|---|
| `transitional` | \(0.008\,\mathrm{Re}^{0.9}\,\mathrm{Pr}^{0.43}\) | No local source. Selector uses it for \(2300\le\mathrm{Re}<3000\) |
| `sphere_diffusion` | \(2+0.17\,\mathrm{Re}^{2/3}\) | \(\mathrm{Pr}=0.7\) special case. `isDiffusion` makes it the sphere Auto |
| `webb_eckert_goldstein` | Blasius + Colburn, \(1.77 e/D\) | Named original not in the local pool. Auto of corrugated / ribbed |
| `cone_yuge` | \(0.58\,\mathrm{Re}^{0.5}\mathrm{Pr}^{1/3}\) | Cone Nu still unsourced. Auto of `CONE_CROSSFLOW` |
| `isachenko_roughness` | see §5.1 | Key remains; documented replacement is Gomelauri (8.20) |

### 5.3 Documented and implemented, coefficient match already recorded

These were OCR KEEP on 2026-12-23, or restored later, and this inventory did not
find a later coefficient change. A build plan still re-reads the current method
before patching:

`fully_developed_uniform_T`, `fully_developed_uniform_q`, `dittus_boelter`,
`sieder_tate_laminar`, `sieder_tate_turbulent`, `mikheev` (\(0.021\), \(\varepsilon_l\)
from Table 3-1), `flat_plate_laminar`, `flat_plate_turbulent`, `flat_plate_mixed`,
`churchill_ozoe`, `churchill_bernstein`, `hilpert`, `whitaker_cylinder`,
`whitaker_sphere`, `churchill_chu`, `churchill_chu_laminar`, `churchill_chu_all_ra`,
`morgan`, `churchill_chu_horizontal`, `mcadams_hot_up` (formula; citation §9.6.2),
`churchill_inclined`, `churchill_sphere_natural`, `hollands` as the \(\tau=0\) limit,
`globe_dropkin`, `gunn` (4.2) coefficients, `wakao_funazkri`, plate condensation
family, `rohsenow`, `tolubinsky_kobasko`, `cooper`, water Stephan (6), water
Gorenflo, Bromley, Isachenko vertical film.

Open wiring notes that are not coefficient mismatches:

- `raithby_hollands_cylinders` / `_spheres`: kernel matches; \(L_c\) / \(L_s\) of (9.60) / (9.63) not built from radii.
- `macgregor_emery`: coefficients match; prior audit flagged \(H/L=b/a\) versus docs \(b/c\).
- `mixed_power_sum`: blending \(n=3\) matches (9.64); code uses Dittus–Boelter for \(\mathrm{Nu}_F\) and omits the opposing-flow minus branch.
- Martin methods take caller \(D\) and do not read a `d_jet` dimension.
- Code comments still carry older Incropera section labels (§9.7 / §9.9 / §7.4 / §7.5). Docs already use the 7th-edition map.
- Gorenflo constants include `otherN0` / `otherNSlope` / `otherNPExponent`; `gorenflo()` uses the water set.

### 5.4 Documented, no `CorrelationName` or no calculator

| Item | Next-plan question |
|---|---|
| CHF / MHF / Leidenfrost | Implement HTC_01, or keep the documented calculator switch |
| Labuntsov nucleate Nu | Need printed \(l_*\) / \(w_*\) before a method |
| Hamilton micro-fin | Separate flow-boiling geometry |
| Stephan (7)–(10) | Fluid-class dispatch |
| Gorenflo non-water | Uses the `other*` constants and a printed \(\alpha_0\) |
| VDI G9, G3, G1 interpolation, Sandall (6), Gomelauri (8.20), Isachenko annulus (8.16) and coil zones | Docs restored; code Auto still the older keys |
| Incropera Table 7.3, Problems 6.16 / 6.17 / 9.62 | Replace Owen, Dorfman, Bjorklund defaults |
| VDI J1 condensation | Optional second method |
| `FLUIDIZED_BED` | Selector case and M5 / Molerus–Wirth |

## 6. Still unproven, and not in current docs

These stay out of session docs until a local original prints them. Code for the
named `CorrelationName` keys is listed in §5.2 or §5.1.

| Item | Lead source | Local original |
|---|---|---|
| Kandlikar CHF | `Kandlikar2001` | absent |
| Henry \(q_{\mathrm{crit,2}}\) | `Henry1973` | absent |
| Klimenko film Nu | `Klimenko1981` | absent |
| Leidenfrost \(0.127\); film \(0.425\) | Berenson 1961 | absent |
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
| `docs/migration/thermodynamics/CHECKLIST.md` PHASE 6 | Unchecked implemented geometries; tube condensation checked at a code value that is still \(0.725\) |

## 8. Inputs for the later code-gap build plan

Write the plan from this file plus the source inventory. Suggested order:

1. Point nucleate-boiling specs at the shared JSON. Keep figure reads out of the checkpoint register.
2. Patch Auto-path coefficient mismatches: Ranz–Marshall \(0.6\), Hausen, McAdams-down (9.32), Zukauskas tables / \(C_2\) / \(\mathrm{Pr}_s\), tube condensation \(0.729\).
3. Decide each Auto default that still uses an omitted or older form: transitional, sphere diffusion, Webb, Owen, Yuge, Seban, Gunn-versus-G9, Dorfman, Bjorklund, Martin-versus-G10.
4. Patch remaining optional keys: Whitaker family, `gnielinski_v2` roughness, Petukhov (48), Gomelauri, `0.79` versus `0.790`.
5. Decide documented-but-absent calculators: CHF, Labuntsov nucleate, Hamilton, Stephan classes, Gorenflo non-water, fluidized bed.
6. Record Gorenflo Example 1 and Mikheev Example 4-1 deviations as calculator comparisons, after the formula patches.
7. Add missing `RefKey`s before new citations: Borishansky 1958, Nakoryakov 1984, Gogonin 2023, Gelperin 1981.
8. Keep figure digitization on the figure checklist. Do not store Chandra graph tables.

Tests, build, and typecheck stay inside Docker. Do not grow
`IMPLEMENTATION_STATUS.md` or `INTERFACES_IMPLEMENTATION_INDEX.md`; both are
already 500 lines. The HTC changelog line belongs in
`docs/migration/IMPLEMENTATION_STATUS_THERMO_LOG.md`.
