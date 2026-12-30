# Plan: transition-boiling HTC from the source recommendations

Status: 🔵 planned · **§11 replaces parts of §4, approved 30 December 2026**; build order in [`HTC_BOILING_CURVE_BUILD_PLAN.md`](HTC_BOILING_CURVE_BUILD_PLAN.md) · Uses the boiling OCR reports in
`tmp/reports/htc/boiling-triage-2026/` and the Kalinin 1987 page images.
Leidenfrost stays [`HTC_LEIDENFROST_DATA_PLAN.md`](HTC_LEIDENFROST_DATA_PLAN.md).
The live hint windows stay [`HTC_SECTION.md`](HTC_SECTION.md).
A trial curve compared with measured HTC is in
[`HTC_TRANSITION_BOILING_APPROACH.md`](HTC_TRANSITION_BOILING_APPROACH.md).

## 1. Goal

Return a transition-boiling heat-transfer coefficient
\(\alpha = q_{\mathrm{tr}} / \Delta T_w\) for a pure liquid when the wall sits
between the CHF wall and Leidenfrost. Use the calculation path that the local
sources recommend. Leave a missing input as no value.

The HTC calculator now lists that window and leaves the probable regime
unnamed past CHF. A `pool_boiling` pack still returns Rohsenow \(h\) and sets
`rangeValid` false.

## 2. What the sources recommend

Kalinin, Berlin and Kostiouk 1987 is the review that recommends a calculation
method. Page images of printed pp. 314–319 override the OCR dumps.

### 2.1 Recommended a priori path

Printed p. 316: formulas are required for an a priori calculation. The review
then recommends:

| Quantity | Recommendation | Printed page |
|---|---|---|
| Film flux | \(q_f = a_2 + b_2 \Delta T_w\), eq. (56). Methods cited as Kalinin et al. [54a, 70] | 314, 316 |
| CHF | Kutateladze form with orientation and subcooling, eq. (60) | 316 |
| Minimum flux | \(q_{\mathrm{cr2}} \approx a_2 + 2 b_2 \Delta T_{\mathrm{cr2}}\), eq. (61) | 316 |
| Film-crisis superheat | Eq. (62), from \(T_{\mathrm{crit}}\), liquid temperature, thermal activities, inclination \(\gamma\), wetting angle \(\theta\) | 316 |
| CHF superheat | \(\Delta T_{\mathrm{cr1}} \approx 0.6\,\Delta T_{\mathrm{cr2}}\), eq. (63) | 317 |
| DNB | \(\Delta T_{\mathrm{DNB}}/\Delta T_{\mathrm{cr1}} = 0.78\) and \(q_{\mathrm{DNB}}/q_{\mathrm{cr1}} = 0.86\), eq. (64), within \(\pm 15\%\) | 319 |
| Transition flux | Algorithm (57)–(59) | 314–315 |
| Transition HTC | \(\alpha = q_{\mathrm{tr}} / \Delta T_w\) | nomenclature, p. 319 |

Eq. (57), printed p. 314:

\[
Q_{\mathrm{tr}} = \frac{B_2\vartheta + A_2 + E\vartheta^{-1} + B_1\vartheta^{-4} + A_1\vartheta^{-5}}{1 + G\vartheta^{-3} + H\vartheta^{-5}}
\]

with \(Q_{\mathrm{tr}} = q_{\mathrm{tr}}/q_{\mathrm{cr1}}\) and
\(\vartheta = \Delta T_w/\Delta T_{\mathrm{cr1}}\). The five unknown
coefficients come from the curve passing through DNB, CHF and the film
crisis, with extrema at the two crises, eq. (58). That gives the linear
system \(\mathbf{Ax}=\mathbf{b}\), eq. (59), printed p. 315. Solve it with
the approved `luSolve` wrapper.

With measured crisis points the review reports heat-flux divergence within
\(\pm 20\%\). With the recommended estimates the error rises to 30 %.

The page image of eq. (60) prints

\[
q_{\mathrm{cr1}} = 0.137\sqrt{\rho_v}\sqrt[4]{(\rho_L-\rho_v)g\sigma}\sqrt{1-\gamma/190^\circ}
\times\bigl(1+0.065(\rho_L/\rho_v)^{0.8} C_{pL}\Delta T_{\mathrm{sub}}/r\bigr).
\]

The first factor, as printed, has no latent heat. `Kutateladze1979` eq.
(22.2.5) includes \(r\). Implementation checks the page against Kutateladze
before coding (60). A flux that is not a heat flux is not coded.

Kalinin \(\gamma\) is the inclination from the horizontal. Carbajo \(\gamma\)
already on the HTC form is a surface factor. The two symbols stay distinct.

### 2.2 Other methods the same review ranks

| Method | What the review says | Plan use |
|---|---|---|
| Physical model (25)–(29) with constants (41) | Pool boiling on a horizontal high-conductivity wall. Maximum divergence about 30 % near the film crisis. Constants have limited applicability | Later check for that case only |
| Contact-fraction models (48)–(54) | Most promising, and rather difficult | Later |
| \(q = A\Delta T^{-m}\), eq. (42) | Middle of the branch only. Approximate calculations | Not Auto |
| Berenson log–log line between the two crises | Convenient for approximate calculations; less exact in the middle | Not Auto |
| Klimenko eqs. (45)–(47) | Up to 60 % flux error even with exact crisis points | Not Auto |

Constants (41), page image of printed p. 289:

\(K_1 = 1.96\times 10^3\),
\(K_2 = 5.36\times 10^6(1+\cos\theta)^2\),
\(K_3 = 21\times 10^6 \mu_v a_v/(\rho_L g l_0^3)\),
\(K_s = 0.025\,\mathrm{Ja}\),
\(K'_s = 0.025\),
\(K''_s = 0.04\).

The physical model also needs \(\alpha_f\), \(d_n\), and the contact angle.
Those stay out of Auto until a later check.

### 2.3 What the other local sources give

| Source | Transition HTC |
|---|---|
| Incropera 2011, §10.4.3 | No correlation. The regime is of little practical interest unless the surface temperature is controlled |
| Rohsenow, Hartnett, Cho 1998, eq. (15.145) | \(q'' = F q_\ell + (1-F) q_v\). No closed recommended \(F(\Delta T)\) |
| Ramilison and Lienhard 1987, eq. (13a) | Film-transition flux after \(T_A\) is known. The whole descending branch is outside that paper |
| Hesse 1973, Tables 1–3 | Measured \(q\)–\(\Delta T\) curves for R114, R12 and R113. No recommended formula |
| Bui and Dhir 1985 | Vertical saturated water. Transient peak flux up to 60 % below the steady peak. Heating and cooling curves differ. No a priori HTC formula |
| Bernardin and Mudawar 2007 | Spray and droplet transition. Use only if spray quenching is planned |
| Kao, Rahrooh, Weisman 1980; Weisman and Kao 1986 | Flow transition in reflooding. Out of the pool-boiling calculator |
| Mikheev 1977, Kutateladze 1979, Tolubinsky 1980 | CHF, film HTC and film-collapse notes. No recommended transition-HTC algorithm in the pages already read |

## 3. Current calculator

| Item | Live now |
|---|---|
| Hint windows | Convection at or below \(T_{\mathrm{sat}}\); developed nucleate from \(T_{\mathrm{sat}}\) to the Auto Rohsenow CHF wall; transition from that wall to Leidenfrost; film above Leidenfrost |
| Probable regime past CHF | Unnamed. `HtcHintRegime` has no transition value |
| Calculate in that window | User can still pick `pool_boiling`. Rohsenow \(h\) is returned with `rangeValid` false |
| Leidenfrost | Gate already implemented. Kalinin 1987 eq. (62) stayed a later check |
| CHF and \(q_{\min}\) | `ChfService`: Lienhard–Dhir, Ivey–Morris, Berenson |
| Film HTC | Bromley, Berenson, Isachenko, Hsu–Westwater |
| Kalinin 1987 | Not a `RefKey` |
| Film-flux papers [54a] and [70] | Not in the source pool. [54a] is Kalinin et al., *Methods of Calculation of Adjoint Problems of Heat Transfer*, 1983. [70] is Kalinin, Berlin, Kostiouk, *Adv. Heat Transfer* 11, 1975 |
| Eq. (62) inputs | \(T_{\mathrm{crit}}\) can come from the compound. Wall thermal activity needs \(\rho\), \(c_p\), \(\lambda\). Inclination and contact angle are not HTC inputs. Fig. 6 is a two-layer nomogram |

Kalinin starts the recommended curve at DNB, before CHF. The calculator
starts the transition window at the CHF wall. The algorithm still needs the
DNB point even when the hint window starts later.

## 4. Decisions for review

These bind the source path to the live calculator. Change them in writing
before code.

| Topic | Proposed decision |
|---|---|
| Auto method | Kalinin algorithm (57)–(59). Return \(\alpha = q_{\mathrm{tr}}/\Delta T_w\) |
| CHF flux | Keep `ChfService` for the hint and the CHF tab. Use eq. (60) inside the transition algorithm only after the latent-heat check |
| Film-crisis temperature | Keep the Leidenfrost gate for the hint window and for \(\Delta T_{\mathrm{cr2}}\) in (57). Report eq. (62) as a check. The Leidenfrost plan already left (62) off the gate |
| CHF superheat | Use eq. (63) from that \(\Delta T_{\mathrm{cr2}}\) inside the algorithm. Keep showing the Rohsenow CHF wall on the hint |
| DNB | Eq. (64) |
| Minimum flux | Eq. (61), with \(a_2\) and \(b_2\) from the film line. Keep Berenson \(q_{\min}\) on the CHF tab |
| Film line (56) | Until [54a] or [70] is in the pool, fit \(a_2\) and \(b_2\) to the film-boiling formula already used for that geometry, at Leidenfrost and at one higher wall temperature. Record the substitution |
| Hint window | Keep transition from the CHF wall to Leidenfrost. Evaluate (57) on that interval |
| Probable regime | Name transition in that window and preselect a transition geometry |
| Missing inputs | No value. Do not invent a contact angle, a film line, or a Leidenfrost temperature |
| Inclination | Take \(\gamma = 0^\circ\) for a horizontal pool or plate, \(90^\circ\) for a vertical wall, from the chosen geometry. A caller value overrides that |
| Contact angle | Required by eq. (62) and by the later physical-model check. The first implementation uses the gate Leidenfrost, so Auto does not wait on \(\theta\). The eq. (62) check returns no value without \(\theta\) |
| Two-layer wall | Fig. 6 stays a figure. A coated wall uses the substrate thermal activity and a warning, or returns no eq. (62) check |
| Liquids | Pure liquids with a gate Leidenfrost temperature. Salt solutions, oils, polymers and mixtures stay without a transition HTC |
| Flow, spray, quench history | Pool and immersion only. Spray stays Bernardin 2007. Flow stays the Kao–Weisman papers. Bui–Dhir transient correction stays a note |
| Approximate fits | Eq. (42), the Berenson line, and Klimenko stay documented checks |
| Out of this plan | Quench stitching, piecewise \(h(T_s)\), spray, tube reflooding, replacing Bromley or Berenson |

## 5. What to collect first

Printed means the page text and the page image agree. Dataset rules stay
[`DATASET_ORGANIZATION.md`](../DATASET_ORGANIZATION.md).

| Item | Source | Use |
|---|---|---|
| Register `KalininBerlinKostiouk1987` | The 1987 review already in `tmp/sources/thermal-exchange/boiling/` | Cite every formula |
| Surya OCR of the remaining Kalinin pages | PDF has 83 pages. The dump has the formula pages already used | Fig. 6, remaining model pages, any printed worked example |
| Locate [54a] and [70] | Bibliography pp. 322–323 | Replace the film-line substitution if the papers enter the pool |
| Hesse Tables 1–3 | Already OCR’d | Validation curves. The paper prints \(\Delta T\), not \(T_{\mathrm{sat}}\) |
| Ramilison Table 1 | Already OCR’d | Film-transition check. Use the right-hand \(T_A\) column |
| Author checkpoints | Printed eqs. (57)–(64) | The review prints the algorithm and the closures. It does not print a numerical worked example on the pages read. A checkpoint needs a printed numerical result; otherwise the test uses the printed algebraic conditions in (58) |

Do not store figure-read tables from Kalinin Figs. 46–48 as measurements.

## 6. What to implement

| Piece | Behaviour |
|---|---|
| `TransitionBoilingService` | Build the crisis inputs, fit or receive the film line, solve (59), evaluate (57), return \(q_{\mathrm{tr}}\) and \(\alpha\). Missing Leidenfrost, CHF, or film line returns no value |
| Film-line fit | Two evaluations of the existing film formula. One exported formula file per pure step; the service orchestrates |
| Eq. (59) | Build \(\mathbf{A}\) and \(\mathbf{b}\) from the page image. Call `luSolve`. A singular system returns no value |
| Hint | Name transition between the CHF wall and Leidenfrost. Keep the window rows |
| Calculate | A transition request returns the Kalinin \(\alpha\). `pool_boiling` past CHF keeps the present warning and does not become the transition method |
| Form | Preselect transition in that window. Show inclination only when the geometry does not fix it |
| Solution `/htc` | Still refuses film boiling and still returns no salt transition HTC |

New services stay under 300 lines. Controllers stay one service call.
Properties come from the existing resolvers. `HtcRegimeHintService` is
already near its current size and must stay within 300 lines; new naming
logic goes in a new helper or service.

## 7. Checks the implementation must pass

| Check | Result |
|---|---|
| Eq. (58) | The solved curve meets DNB, CHF and the film crisis, and has zero slope at the two crises, within a stated numerical tolerance |
| Eq. (57) limits | At \(\vartheta = 1\), \(Q_{\mathrm{tr}} = 1\). At \(\vartheta_{\mathrm{cr2}}\), \(Q_{\mathrm{tr}} = Q_{\mathrm{cr2}}\) |
| Eq. (60) | Latent-heat check recorded. Orientation factor is 1 at \(\gamma = 0^\circ\) |
| Eq. (63) and (64) | \(\Delta T_{\mathrm{cr1}} = 0.6\,\Delta T_{\mathrm{cr2}}\); DNB ratios 0.78 and 0.86 |
| Water, wall between CHF and Leidenfrost | Hint names transition. Calculate returns Kalinin \(\alpha\), not Rohsenow |
| Missing Leidenfrost | No transition HTC |
| Salt solution | No transition HTC |
| Hesse or Ramilison point | Compared with the calculated curve and reported as a validation residual, not as a checkpoint |

Register `KalininBerlinKostiouk1987` in `references.json` before any formula
cites it. Run `make references-generate` and `make references-check`.
`Hesse1973`, `RamilisonLienhard1987`, `BuiDhir1985`, `Incropera2011`,
`RohsenowHartnettCho1998`, `Kutateladze1979` and `Berenson1961` are already
registered.

## 8. Docs and tests

Same change as the code:

- New algorithm note `docs/algorithms/heat-transfer-coefficient/HTC_07_TRANSITION_BOILING.md`
- `HTC_00_REGIMES_OVERVIEW.md`: add the transition handler to the index
- `HTC_01_CRITICAL_FLUX.md` and `HTC_03_NUCLEATE_BOILING.md`: past CHF the calculator uses the transition method when that regime is selected
- `docs/api/THERMODYNAMICS_API_SPEC.md` and `docs/services/THERMODYNAMICS_HTC_SERVICES.md`
- `docs/INTERFACES_IMPLEMENTATION_INDEX.md` if a DTO is added
- `docs/migration/IMPLEMENTATION_STATUS.md` and the thermo log
- Unit tests in Docker, at least 80 % coverage on the new service

## 9. Risks

| Risk | Handling |
|---|---|
| Eq. (60) as printed may omit \(r\) | Check the page against Kutateladze before coding. Keep `ChfService` until that check passes |
| Gate Leidenfrost and eq. (62) differ | Hint and curve use the gate. Report (62) beside it |
| Film papers absent | Document the two-point film fit. Replace it when [54a] or [70] is available |
| Heating and cooling curves differ | Return the quasi-steady Kalinin curve and say that a quench path can differ |
| DNB lies below the CHF wall | Algorithm still uses DNB. The hint window stays at the CHF wall |
| File length | New logic stays in new files under 300 lines |

## 10. Work breakdown

| Step | Content | Done when |
|---|---|---|
| T1 | This plan reviewed | §4 decisions kept or changed in writing |
| T2 | Register the 1987 review. OCR remaining pages. Check eq. (60) | `make references-check` passes. The latent-heat finding is written down |
| T3 | Store Hesse and Ramilison validation tables if they are still unstored | Each stored cell matches the page image |
| T4 | Implement (56) substitution, (59), (57) and \(\alpha\) | Unit tests cover the algebraic conditions and each refusal |
| T5 | Hint names transition; Calculate returns the new \(\alpha\) | Water past CHF has a test. Salt and a missing Leidenfrost refuse |
| T6 | Docs and status files | Docker tests and typecheck pass |

T3 can start after T1. T4 does not start before T1 and T2.

## 11. Revision after the comparison with measurements

Date: 30 December 2026. Approved the same day. Where a row below differs from §4, it replaces that
row. Evidence: [`HTC_TRANSITION_BOILING_APPROACH.md`](HTC_TRANSITION_BOILING_APPROACH.md)
and live calls of `POST /thermodynamics/leidenfrost` on the measured cases.

### 11.1 What the live gate returns

Superheat of the minimum above \(T_{\mathrm{sat}}\), K. Carbajo in the gate uses \(\gamma = 1\).

| Case | Measured | Gate now | Method | Better candidate |
|---|---|---|---|---|
| Water, copper, saturated | 76–97 | 246 | Henry | Baumeister–Simon 85; Carbajo 63 |
| Water, copper, bath 0.1 K colder | — | 64 | Carbajo | The gate jumps by 180 K at saturation |
| Water, AISI 304, 20 °C | curve still falls at 687–783 | 429 | Henry | Carbajo 632; 673 with \(\gamma = 7.34\) |
| Water, AISI 316 cylinder, saturated | 274 | 425 | Peterson–Bajorek | \(\Delta T_K\) 276 |
| Water, AISI 316 cylinder, 5–31 K cold | 381–500 | 434–478 | Peterson–Bajorek | None better |
| Acetone, copper, saturated | 82–84, Teflon 136 | 139 | Berenson | Baumeister–Simon 85 |
| Benzene, Teflon-coated copper | 101 | 137 | Berenson | Baumeister–Simon 102 |
| R114, nickel, 3 bar | 84 | 165 | Berenson | Carbajo general 103 |
| R12, nickel, 7 bar | 84 | 266 | Berenson | Carbajo general 124 |
| Nitrogen, copper | 31 | 22 | Kalinin 1975 | Baumeister–Simon 30 |

R113 and n-pentane returned no value in this test because the wrong catalogue ids were used. The ids
`1,1,2-trichlorotrifluoroethane` and `Pentane` resolve every property.

Typical error of \(\Delta T_2\) over the stored minima of organic liquids:

| Set | Points | Baumeister–Simon | Carbajo general |
|---|---|---|---|
| \(p/p_c \le 0.16\) | 21 | ×1.24 | ×1.42 |
| \(p/p_c > 0.16\), nickel tube | 8 | fails, below saturation | ×1.37 |

### 11.2 Leidenfrost gate

| # | Change | Reason |
|---|---|---|
| G1 | Water on copper: the Carbajo row starts at saturation, not above it | Removes the 180 K jump and the Henry value |
| G2 | Water on stainless and carbon steel: larger of Carbajo and Kalinin (62). Above the printed 50 K subcooling, keep that value and warn instead of moving to Henry | Henry gives 429 K while the measured curves still fall beyond 687 K |
| G3 | \(\gamma\) comes from Carbajo Table 6 for the surfaces he cites. Other surfaces keep 1 with a warning | The present default is 1 for every wall |
| G4 | Keep Peterson–Bajorek for water on vertical cylinders. Warn near saturation | Best on subcooled 316, ×1.18 over all seven points; it was fitted on these data |
| G5 | Other pure liquids at \(p/p_c \le 0.16\): Baumeister–Simon before Henry and Berenson | Berenson is 1.4–2.0 times too high at 1–3 bar |
| G6 | Other pure liquids above that ratio, or an alloy without atomic weight: Carbajo general form, with a warning | Baumeister–Simon falls below saturation |
| G7 | Cryogens keep Kalinin 1975 | Only one usable copper minimum is stored |

### 11.3 Nucleate boiling, transition and film

| # | Change | Reason |
|---|---|---|
| N1 | Fill boiling properties for every catalogue liquid that has them. Now only water is automatic | Without this the other changes do nothing for other liquids |
| N2 | Point 1 of a steel wall uses \(0.6\,\Delta T_K\), not the Rohsenow CHF wall | Rohsenow puts it at 20 K for every wall; the approach gives 165 K for 316 |
| N3 | Water on copper keeps Rohsenow. Other liquids on smooth walls use the two-point curve | Mirror copper HTC within ×1.2–1.6 |
| N4 | A caller value of \(\Delta T_1\) or \(C_{sf}\) overrides N2 and N3. Rough walls warn when it is missing | Rough copper is ×3.0–5.4 |
| T1 | Transition uses the log–log cubic of the approach. Kalinin (57)–(59) becomes a check | It is the curve compared with measured HTC. (57)–(59) has not been compared yet |
| F1 | Film boiling at and beyond point 2 uses Dhir–Purohit (35) for a subcooled bath and for the boiling curve. Bromley, Berenson and Isachenko stay selectable | (35) adds bath convection. In a saturated bath Berenson is equally good on plates |

Salt solutions, oils and polymers stay refused.

### 11.4 Order of work

| Step | Content | Done when |
|---|---|---|
| R1 | Gate changes G1–G7 | Each case in 11.1 is a regression test |
| R2 | Properties of other liquids, N1 | Acetone, benzene, n-pentane, R113, R114 and R12 resolve or name the missing property |
| R3 | Point 1, point 2 and the curve as one injectable service, N2–N4, T1, F1 | Curve meets both points with zero slope; approach table values are reproduced |
| R4 | Hint names transition; Calculate returns its HTC | Water past CHF has a test; salt still refuses |
| R5 | §8 docs, status files, HTC plot in the form | Docker tests and typecheck pass |

R1 changes values that users see now. It ships first and alone, so a change in results can be
traced to the gate.
