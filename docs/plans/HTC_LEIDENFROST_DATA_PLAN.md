# Plan: Leidenfrost data and the film-collapse gate

Status: ✅ implemented · Uses the boiling OCR reports in
`tmp/reports/htc/boiling-triage-2026/` and the gate already written in
[`HTC_01_LEIDENFROST_GATE.md`](../algorithms/heat-transfer-coefficient/HTC_01_LEIDENFROST_GATE.md).
L1 review is recorded in §2.

## 1. Goal

Store the printed film-collapse, oil, and boiling-curve numbers that the OCR
pass confirmed. Then implement the gate that returns \(T_{\text{Leidenfrost}}\)
for a named liquid, or says that no value is available.

The HTC regime hint now calls the gate. The Incropera marker
\(\Delta T_{e,D} \approx 120\,\text{K}\) stays a water film-boiling warning.

## Gate now

`LeidenfrostGateService` takes the first row whose fluid and printed boundary
contain the case. A case outside that boundary continues. Missing inputs of
the selected row return no value. A request `method` skips the row order.
Row limits are in [`HTC_01_LEIDENFROST_GATE.md`](../algorithms/heat-transfer-coefficient/HTC_01_LEIDENFROST_GATE.md) §3.

```mermaid
flowchart TD
  start([Leidenfrost request]) --> forced{"method set?"}
  forced -->|Yes| one["Evaluate that method. Warn if outside the printed boundary"]
  forced -->|No| curve{"Cooling curve named?"}
  curve -->|Yes| measured["Read film collapse from the curve"]
  curve -->|No| mix{"Oil, polymer or mixture?"}
  mix -->|Yes| noMix["No value: measured curve required"]
  mix -->|No| salt{"Salt solution?"}
  salt -->|Yes| noSalt["No value: no salt model"]
  salt -->|No| drop{"Water droplet?"}
  drop -->|Yes| droplet["440 K"]
  drop -->|No| pipe{"Cryogen pipe flow and G > 0?"}
  pipe -->|Yes| held["No value: De Salve-Panella held"]
  pipe -->|No| cryo{"Cryogen?"}
  cryo -->|Yes| kalinin["Kalinin 1975"]
  cryo -->|No| tsat{"Tsat known?"}
  tsat -->|No| baum0["Baumeister-Simon"]
  tsat -->|Yes| iloeje{"Water tube, within 2% of 1000 psia, G in 40000-100000 lb/hr ft2?"}
  iloeje -->|Yes| iloejeM["Iloeje eq. (6)"]
  iloeje -->|No| peterson{"Water vertical cylinder, 0.101-3.0 MPa, subcooling 0-34 K?"}
  peterson -->|Yes| petersonM["Peterson-Bajorek"]
  peterson -->|No| gro{"Water, P > 0.4 MPa and P < Pc?"}
  gro -->|Yes| groM["Groeneveld-Stewart"]
  gro -->|No| carbajo{"Subcooled water immersion, P < 1.5 MPa, subcooling within the wall bound?"}
  carbajo -->|Yes| carbajoM["Carbajo eq. (55)"]
  carbajo -->|No| henry{"Water, pentane, ethanol or Freon-11, pressure limit, wall k rho cp known?"}
  henry -->|Yes| henryM["Henry"]
  henry -->|No| berenson{"Saturated pool within the Berenson pressure limits?"}
  berenson -->|Yes| berensonM["Berenson eq. (40)"]
  berenson -->|No| baum["Baumeister-Simon"]
```

Carbajo subcooling stops at 50 K on stainless steel and 80 K on copper. A wall
without a printed Carbajo bound uses 50 K. Henry and Berenson stay at or below
0.4 MPa for water and 0.2 MPa for ethanol. Ahmad 2024, Spiegler, Lienhard 1976
and Dhir stay off this order and run when `method` names them.

## 2. Decisions this plan keeps

| Topic | Decision |
|---|---|
| Gate rows | Keep the seven rows in the gate document. Oils and polymers use a measured curve. A salt solution with no curve returns no value |
| Immersion versus droplet | Gate row 6 is immersion in subcooled water. A droplet temperature does not enter that row |
| Oil published temperatures | Store \(T_{A\text{-}B}\) as a probe-centre temperature. It is not the surface Leidenfrost temperature |
| Oil curves already stored | Read film collapse from the 24 Brito curves with the rule in the gate document. If the curve has no minimum between the first peak and the nucleate peak, report no film stage |
| Dhir against Carbajo | Keep both. At zero subcooling on stainless steel they give 100 K and 130 K. Carbajo stays the gate row. Dhir is a check |
| Formulas not chosen as gate rows | Mikheev eq. (4-15), Kalinin 1987 eq. (62), Sakurai eqs. (1)–(2), Olek \(T\approx\sqrt{T_s T_c}\), and Groeneveld–Stewart stay checks or later decisions |
| Minimum heat flux | Keep the Berenson form already in the CHF endpoint. Store the printed flux ratios. Do not replace \(q_{\min}\) in this plan |
| Film HTC | Keep Bromley, Berenson, Isachenko, and Hsu–Westwater. Mikheev eq. (4-13) is a page check of the printed denominator |
| Transition boiling | Out of this plan. Hesse and Ramilison curves may be stored for a later model |
| Figure reads | A plot is stored only with `confidence: figure-read`. Chandra tables invented from a plot are not stored |
| Missing inputs | No value, and no fall-through to another model |

Review decisions (2026-12-28):

- Pressurised water does not get a Groeneveld–Stewart gate row. The seven rows stay. The original 1983 paper is not in the source pool. The reprint ignores the wall, prints 289 °C at 0.101 MPa and \(x=0\), and Carbajo says that value may be high because of flow. Quality \(x\) is not an HTC input. Saturated water stays Baumeister–Simon, with a warning above \(p/p_c=0.16\). Subcooled immersion stays Carbajo, with a warning at 1.5 MPa or more. Groeneveld–Stewart stays a later check.
- Baumeister–Simon uses \(A_t\) only for a pure element, or for a caller-supplied atomic weight. No alloy rule is invented. An alloy without a supplied \(A_t\) returns no value. Carbajo eq. (55) does not need \(A_t\).
- Mikheev Fig. 4-21 and Tolubinsky Fig. 126 stay undigitised. Water has no Mikheev table value. Digitising those plots is a later figure-read set.

## 3. What can be stored as data

Printed means the page text and the page image agree. Values go to
`shared/processed/` only after a cell-by-cell check. Citation, page, and units
sit on the table, not on every point.

| Dataset | Printed content | Source | Use |
|---|---|---|---|
| Film-collapse points | Carbajo Tables 2, 4, 6, 7; Dhir eq. (1) range; Pron'ko Table 1 for nitrogen; Ramilison right-hand \(T_A\); Bui–Dhir clean-copper \(\Delta T_{\min}=80\) K; Kanamori top 816.0 °C and bottom 525 °C; Ma about 650 °C | Surya dumps | Test the gate. Store wall, finish, pressure, subcooling, and the temperature definition |
| Olek Table 1 | 17 liquids, calculated and measured \(T_{\text{MFB}}\) | Olek 1991, page 2. Boyd holds the same table | First estimate only. Cite Olek for Freon-114 361.1 K, and record that Hesse does not print that temperature |
| Oil cooling parameters | \(T_{A\text{-}B}\), times, cooling rates, peak flux | Simencio Otero 2018 Tables 3–4; Simêncio 2016 Table 5; Kobasko 2010 Table 3 | Oil choice. Centre temperature, named as such |
| Oil viscosity | \(\nu\) at the printed temperatures | The same three papers, plus Kanamori Table 2 | Input for a later oil HTC. Do not use Kanamori's specific-heat column: the printed unit is wrong |
| Oil HTC at two temperatures | \(h\) at 700 °C and 450 °C | Kobasko 2010 Table 3 | Store with the oil cooling parameters. Two printed points are not a `quench-htc-profile` (that format needs a series, fit residual, and source curve) |
| Salt CHF | 12 % NaCl 12, 12 % NaOH 16.5, 12 % CaCl₂ 16 MW/m² | Kobasko, Aronov, Powell Table 4 | New file `q_cr1_printed_mass_percent`. Do not mix with the digitised density rows in `q_cr1_concentration`. The paper prints no measurement method and no year |
| Limiting superheat | Mikheev Table 4-3, eight organic liquids, 1 atm | `Mikheev1977` p. 136 | Check of \(\Delta t_{\text{кр2}}=c\Delta t_{\text{п}}\). These are \(t_{\text{п}}\), not collapse temperatures |
| Water droplet temperatures | \(\approx 440\) K and \(\approx 500\) K, volume \(0.0465\) cm³ | `KutateladzeNakoryakov1984` printed pp. 279–280 | Droplet check only |
| Inception superheat | \(\Delta T_{\text{кр3}}\) for benzene, potassium, caesium, ethanol | `Kutateladze1979` Table 22.3 and `KutateladzeNakoryakov1984` Table 15.1 | Separate limit. Not the immersion rewet temperature |
| Salt bubble departure | 25 % NaCl and 29 % Na₂CO₃, \(d_0\), \(f\), \(w''\) | `Tolubinsky1980` Table 4, p. 99 | Nucleate boiling. Not film collapse |
| Full boiling curves | Hesse Tables 1–3; Ramilison Table 1 | Surya dumps | Later validation of nucleate, transition, and film formulas. Hesse prints \(\Delta T\), not \(T_{\text{sat}}\) |
| Minimum heat flux | Yao Table 3 at 1 atm: water 2.9 W/cm², ethanol 1.7 W/cm² | Yao 1978 | Check of \(q_{\min}\). The temperatures are figures |
| Minimum film boiling on spheres | Dhir & Purohit Tables 1 and 2 (p. 59), water at 1 atm, 0–50 K subcooling, natural and forced flow | `dhirPurohit1978/printed.json` | Check of \(\Delta T_{\min}\), \(h_{\min}\) and \(q_{\min}\) in subcooled water |
| Plummer Table 1 | \(\Delta T_{\min}\) and \(q_{\min}\) near 6.9 MPa | Plummer 1973 | Pressurised tube. Not an immersion quench |

Do not store:

- Oil \(T_{A\text{-}B}\) labelled as surface Leidenfrost temperature
- A salt-solution Leidenfrost temperature. No source in this pass prints one
- Chandra figure tables for Kutateladze Fig. 21.24, Nakoryakov Figs. 16.1–16.2, and Tolubinsky Fig. 127
- The water value 300 °C read from Mikheev Fig. 4-21, unless the curve is digitised and cited as a figure read
- Kobasko, Aronov, Powell Tables 1 and 2. Those rows are calculated
- Lozano surface temperatures. The paper prints curves, not a collapse temperature

Digitising, if done later, stays a separate figure-read set: Yao Figs. 3–5, Sakurai \(T_{\min}\) plots, Lozano curves, Kanamori and Ma curves, and the Brito curves already stored.

## 4. What to implement

| Piece | Behaviour |
|---|---|
| `LeidenfrostGateService` | Apply the first matching gate row. Return the temperature, the model name, and any warning. Missing wall properties, contact data required by the chosen row, or a curve give no value |
| Baumeister–Simon | Bernardin 1999 eq. (1). Unit test: acetone, benzene, water, FC-72 against Table 6, with sourced properties |
| Carbajo | Eq. (55) for immersion in subcooled water, including stainless steel and Zircaloy. Eqs. (65) and (66) stay printed checks. Warn outside the printed subcooling and pressure limits |
| Kalinin 1975 | Cryogens at rest. Warn for a wall outside He, H₂, N₂, Ar and for a coated wall |
| De Salve–Panella | Cryogens in pipe flow. Do not use it until the Darr Figure 5 check is repeated. Hold \(G\) at the Iloeje limit only if that check shows the cause |
| Curve reader | For a named oil curve, return the surface or stored temperature at the cooling-rate minimum, with probe, bath, and position |
| Regime hint | Call the gate. Water near 1 atm no longer uses only the 120 K marker. Oil, polymer, and salt solution with no curve keep the regime unnamed and say why |
| Solution `/htc` | Still refuses film boiling. The hint may say that the salt Leidenfrost temperature is unknown |

New services stay under 300 lines. `HtcRegimeHintService` is 149 lines and must not grow past 300. Controllers stay one service call. Property values come from the existing resolvers.

Out of this implementation:

- A transition-boiling heat-flux model
- Spray quenching
- Polymer models
- Replacing Bromley or Berenson
- Digitising every plot in the triage

## 5. Checks the implementation must pass

| Check | Printed or stored result |
|---|---|
| Baumeister–Simon, Bernardin Table 6 | 130, 171, 156, 102 °C measured; the gate document records 127, 162, 143, 100 °C with approximate properties |
| Carbajo water \(\Delta T_{\text{iso}}\) | 60, 69.7 and 70 K printed for water, ethanol, benzene; the gate records 60, 70, 71 K |
| Carbajo nitrogen | General form above 1000 K, so the exclusion holds |
| Dhir at \(\Delta T_{\text{sub}}=0\) | 473 K. The test records the 30 K gap to Carbajo eq. (65) and does not average them |
| Pron'ko nitrogen | Copper 110 K, stainless steel 115 K, fluoroplastic 180 K |
| Mikheev Table 4-3 | The eight \(t_{\text{п}}\) values. A collapse estimate uses \(c\) from 0.8 to 1.0 and reports the range |
| Water droplet | 440 K and 500 K returned only when the request is a droplet. An immersion request does not use them |
| Oil row | A curve with a film minimum returns a temperature. A curve with no minimum returns no film stage. A request with no curve returns no value |
| Salt row | No Leidenfrost temperature |

Register every new source in `references.json` before a dataset or a formula cites it. Run `make references-generate` and `make references-check`. Gate sources not yet registered include Carbajo, Dhir, Bernardin 1999, and the oil papers. `Mikheev1977`, `Kutateladze1979`, `KutateladzeNakoryakov1984`, `Tolubinsky1980`, `Berenson1961`, and `Incropera2011` are already registered.

## 6. Docs and tests

Same change as the code:

- Gate document: mark the implemented rows. Leave the open decisions until they are taken
- `HTC_01_CRITICAL_FLUX.md`: the hint no longer depends on the water marker alone
- `docs/api/THERMODYNAMICS_API_SPEC.md` and `docs/services/THERMODYNAMICS_SERVICES.md`, split if a file would pass 500 lines
- `docs/INTERFACES_IMPLEMENTATION_INDEX.md` if a DTO is added
- `docs/migration/IMPLEMENTATION_STATUS.md`
- Unit tests in Docker, at least 80 % coverage on the new services

## 7. Risks

| Risk | Handling |
|---|---|
| One liquid does not have one collapse temperature | Store wall, finish, subcooling, and whether the value is surface, centre, or droplet |
| Carbajo at a cold bath | Eq. (65) at 20 °C is outside the stainless data, which stop at 50 K subcooling. Warn and keep the limit |
| De Salve–Panella flow term | Reproduce the review figure before the pipe-flow row returns a value |
| Brito curves at 1 Hz | A short film stage may be missed. Report no film stage rather than a guessed temperature |
| Alloy atomic weight | Baumeister–Simon returns no value for an alloy unless the caller supplies \(A_t\) |
| File length | New gate logic goes in a new service |

## 8. Work breakdown

| Step | Content | Done when |
|---|---|---|
| L1 | This plan reviewed | §2 decisions kept or changed in writing |
| L2 | Register the missing sources | `make references-check` passes |
| L3 | Store the printed datasets in §3 | Each stored cell matches the page image. Figure reads are marked |
| L4 | Read film collapse from the 24 Brito curves | Each curve has a temperature or a recorded absence of a film minimum |
| L5 | Implement the gate and the formula rows that passed §5 | Unit tests cover each gate row and each refusal |
| L6 | Regime hint calls the gate | Water, oil, salt, and a pure organic each have a test |
| L7 | Docs and `IMPLEMENTATION_STATUS.md` | Docker tests and typecheck pass |

L3 can start after L2. L5 does not start before L1 and L2. L4 can run beside L3.
