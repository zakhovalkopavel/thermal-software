# Plan: Quench and heat-treatment engine (Roadmap phase 4)

Status: 🔵 planned · Part of [`PROJECT_ROADMAP.md`](../PROJECT_ROADMAP.md) ·
Depends on [`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md), the existing `thermal-distribution`
module, [`HTC_SECTION.md`](HTC_SECTION.md) and [`DATABASE_AND_VERSIONING.md`](DATABASE_AND_VERSIONING.md) ·
Feeds [`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md)

Theory and tables for boiling, convection and Kondratiev sizing also come from the local pool
`tmp/sources/thermal-exchange/` (register by author/title/year only; no original file names in
plans or `RefKey`s). Experiment-facing quench sources stay under `tmp/sources/quenching/` — see
[`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md).

BC I / BC III stitching uses *Technical thermodynamics and heat transfer*
(Kudinov, Kartashov, Stefanyuk 2021), chapter 6, together with
[`HEAT_CONDUCTION_14_TIME_STEPPING.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_14_TIME_STEPPING.md).
Body heating is a separate process plan and is out of this file.

## 1. Goal

A quench calculator on top of the thermal-distribution solver: given a part, a quenchant and process
conditions, return the cooling history and the answers the legacy hardening page gave (time to a target
core temperature, required cooling intensity), plus the new process options (austempering,
martempering, interrupted and intensive quenching in water-based media instead of toxic hot-salt baths).

The solver keeps the exact BC I and BC III series as the source of truth. A compact profile may
reconstruct that field. Stages stitch by carrying \(T(\xi)\) forward. Conductivity follows temperature.

## 2. Scope

| In scope | Out of scope here |
|---|---|
| Boiling window of salt solutions; transition to convection | 3D geometry and FEM ([`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md)) |
| HTC models per quenchant class, validated against digitised curves | phase composition and properties (same plan) |
| Kondratiev-based sizing and inverse problems for canonical shapes | furnace system models (phase 8) |
| Process sequences: interruption, transfer, isothermal hold | data collection ([`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md)) |
| BC I ↔ BC III stitching; piecewise mean \(h(T_s)\) | body heating under constant \(T\), constant flux, furnace, or open space |
| Kobasko \(\tau_{nb}\) on the quench path | HTC calculator duration (removed from HTC; [`HTC_IMPROVEMENTS.md`](HTC_IMPROVEMENTS.md)) |
| Kirchhoff \(\bar\lambda(T)\), \(\bar c(T)\) on each solver step | unsourced profile-correction coefficients |

## 3. Physics blocks

```mermaid
flowchart TB
  Q[Quenchant + conditions] --> HTC["HTC model h(T_surface, T_medium, agitation)"]
  Dt[Data profiles with confidence] --> HTC
  Th["Theory: boiling window, convection"] --> HTC
  HTC --> BC[BC I or BC III stage]
  P["Part: shape, size, λ(T), cp(T)"] --> TD[Thermal-distribution solver]
  BC --> TD
  TD --> Hist["T(ξ, t) cooling history"]
  Hist --> Stitch["Carry T(ξ) into the next stage"]
  Stitch --> TD
  Hist --> Inv["Inverse problems: time, cooling rate, h"]
  Hist --> Proc["Process sequence: interrupt, transfer, hold"]
  Inv --> Out[Results + lowest confidence used]
  Proc --> Out
```

### 3.1 HTC models per quenchant class

| Class | Approach | Notes |
|---|---|---|
| Aqueous salt solutions | boiling window: film boiling → nucleate boiling → convection; nucleate boiling flux from a relation and constants taken from registered sources (boiling chapters of Kutateladze and Mikheev; see [`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md) gap G6) — no unsourced relation; transition temperatures from solution boiling point and properties | theory first; replaced by data profiles where digitised curves exist |
| Polymer solutions (including inverse-solubility polymers) | data-driven `h(T_surface)` profiles by concentration and agitation | cloud-point behaviour stored as a property |
| Oils | data-driven profiles from experimental curves | theory unreliable; gap reported if no data |
| Water under pressure | boiling point shift with pressure; profile from theory plus data | pressure as a process parameter |
| Gas / air | convective correlations from the existing thermodynamics module | reuses Nusselt/HTC services |

Rule: **data profile beats theory.** If a profile exists for the exact conditions, it is used; else the
theory model, with the confidence of its inputs; else the calculation is refused with a clear message.

HTC values used by the solver come from the HTC section or from a stored profile.

### 3.2 Boiling window

- Start and end of nucleate boiling from surface temperature versus solution boiling point and
  critical heat flux; existing algorithm docs: [`HTC_00_REGIMES_OVERVIEW.md`](../algorithms/heat-transfer-coefficient/HTC_00_REGIMES_OVERVIEW.md),
  [`HTC_01_CRITICAL_FLUX.md`](../algorithms/heat-transfer-coefficient/HTC_01_CRITICAL_FLUX.md),
  [`HTC_02_FILM_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_02_FILM_BOILING.md).
- Duration of the nucleate boiling stage from the cooling history; transition to convection after the window.
  Kobasko \(\tau_{nb}\) belongs here, not in the HTC calculator
  ([`HTC_05_TRANSIENT_NUCLEATE_DURATION.md`](../algorithms/heat-transfer-coefficient/HTC_05_TRANSIENT_NUCLEATE_DURATION.md)).
- Output includes the surface-temperature interval and time interval of each regime.
- Film boiling is suppressed above a salt-specific concentration; the remaining
  regimes are convection and nucleate boiling. No universal cutoff is stored;
  see [`HTC_SECTION.md`](HTC_SECTION.md) §4.4.

### 3.3 Inverse problems

| Question | Method |
|---|---|
| Time to reach a target core temperature | root finding on the forward solution with the approved wrapper (`brentq`) |
| Required thermal diffusivity or cooling intensity for a target time | Kondratiev-type relation for canonical shapes (plate, infinite cylinder, sphere, finite cylinders, cube-like; see [`HEAT_CONDUCTION_15_BC_SELECTION_KONDRATIEV.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_15_BC_SELECTION_KONDRATIEV.md)), then refinement with the forward solver |
| `h(T_surface)` from a measured curve | sequential inverse conduction (see [`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md) §4.1) |

Numerical methods use the approved wrappers (`brentq`, `nelderMead`, …) and `numeric-format.util.ts` for
responses; no direct library calls.

### 3.4 Process sequences

| Process | Definition | Output |
|---|---|---|
| Direct quench | one quenchant until target temperature | cooling history |
| Interrupted / intensive quench | quench in a water-based medium until a criterion (for example average cross-section temperature), then transfer | interruption moment, equalisation, second stage |
| Austempering | quench to an isothermal temperature, hold | hold time versus bainite curve (needs CCT/TTT data) |
| Martempering | quench to just above Ms, equalise, cool in air | temperature gradient at the equalisation point |

### 3.5 Quench approaches

| Approach | Content |
|---|---|
| Kobasko | intensive quench: film boiling suppressed, self-regulated nucleate boiling, \(\tau_{nb}\), Kondratiev-type checks |
| BC I and BC III with stitching | Dirichlet surface temperature and Robin convection; the end field of one stage starts the next |
| Piecewise Robin | \(h\) is not constant; take a mean \(h\) on a surface-temperature interval, then recompute \(h\) on the next interval |

### 3.6 Live solver versus the required quench path

| Topic | Live now | Required |
|---|---|---|
| BC I | Uniform \(T_0\), constant \(T_s=T_c\), Luikov series | Same series as truth; also start from \(f(\xi)\); \(T_s\) may vary in time |
| BC III | Uniform, parabolic, or arbitrary start | Unchanged series; receives the carried field |
| Time stepping | `runTimeSteppingLoop` restarts from original \(T_0\) each step; `alphaCurve(T_s)` only | Cascade \(T(\xi)\); switch BC type between stages |
| Properties | Caller supplies scalar \(\lambda\) and \(a\) | Kirchhoff \(\bar\lambda\), \(\bar c\), \(\bar a\) from \(\lambda(T)\), \(c_p(T)\) on each step |
| Profile | Five nodes from the series | Series remains truth; optional even-polynomial reconstruction |

### 3.7 Exact BC I field and compact reconstruction

Keep `SeriesBc1` as the exact field for plate, cylinder, and sphere. Product
bodies keep the existing product rule.

After the series is evaluated on \(\xi\in\{0,0.25,0.50,0.75,1\}\), a compact
read-out may be fitted:

\[
\Theta(\xi)=\Theta_c(1-\xi^2)+c_4(\xi^2-\xi^4)
\]

This matches BC I: zero gradient at the centre, \(\Theta(1)=0\). It is the same
even-power family as the second Kantorovich approximation in Kudinov,
Kartashov, Stefanyuk 2021 §6.1, printed p. 305. Use the polynomial only to
report a continuous \(T(\xi)\) or to hand a smooth restart profile. Accuracy is
measured against the series on the same geometry. Error tables and gates:
[`HEAT_CONDUCTION_17_BC1_POLYNOMIAL_RECONSTRUCTION.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_17_BC1_POLYNOMIAL_RECONSTRUCTION.md).

Approximation boundaries for that read-out:

| Gate | Rule |
|---|---|
| Series | Always the field. Default 100 terms |
| Plate polynomial | \(Fo\ge 0.20\) |
| Cylinder polynomial | \(Fo\ge 0.15\) |
| Sphere polynomial | \(Fo\ge 0.11\) |
| Product body | longest axis \(Fo\ge 0.20\) |
| Early time | \(Fo<0.15\): series or short-time \(\operatorname{erfc}\), not the 4th-degree polynomial |

Do not replace the series with one shared \(\Theta(\xi)\) for plate and cylinder.
\(\mu_1^2\) differs by a factor \(2.34\), and the mean uses different weights.
A parabola is too coarse: cylinder \(\bar\Theta/\Theta_c\) is \(0.500\) for a
parabola and \(0.432\) in the regular regime.

Means of the even 4th-degree profile:

| Body | Mean |
|---|---|
| Plate | \(\frac{2}{3}\Theta_c+\frac{2}{15}c_4\) |
| Cylinder | \(\frac{1}{2}\Theta_c+\frac{1}{6}c_4\) |
| Sphere | \(\frac{2}{5}\Theta_c+\frac{6}{35}c_4\) |

### 3.8 Switching between forms

Three switches stay separate.

| Switch | Rule |
|---|---|
| Geometry | Use the exact series of that body. Do not reuse a plate profile on a cylinder |
| Series ↔ polynomial | Series is the source of truth. Fit the polynomial only inside the gates in §3.7 |
| BC I ↔ BC III | Store \(T(\xi)\) at the end of the stage. That field is \(f(\xi)\) for the next stage |

BC III already accepts an arbitrary start. BC I does not. Stitching therefore
needs BC I from a non-uniform start, by expanding \(f(\xi)\) in the BC I
eigenfunctions, in the same way BC III already expands an arbitrary start.

Time-varying surface temperature on a Dirichlet stage follows Kudinov,
Kartashov, Stefanyuk 2021 §6.6, printed pp. 318–323. Time-varying Robin
exchange follows §6.7 from printed p. 323.

Stage choice:

| Surface state | Stage |
|---|---|
| Nucleate boiling with large \(Bi\), intensive quench | BC I, \(T_s\) prescribed or following the bath / measured subsurface history |
| Film boiling, oil, gas, moderate \(Bi\) | BC III with piecewise mean \(h\) |
| After Leidenfrost collapse or after film suppression | stitch into the next BC |

`HEAT_CONDUCTION_14` already requires the end field of step \(k\) to become
\(f(\xi)\) of step \(k+1\). The live loop does not yet do that.

### 3.9 Piecewise mean \(h\)

On a Robin stage, \(h\) depends on \(T_s\). Split the stage into
surface-temperature intervals. On interval \(k\):

1. Evaluate \(h(T_s)\) from the HTC section or from a stored profile.
2. Take a mean \(h_k\) on that interval.
3. Advance the BC III series with \(Bi_k=h_k R/\bar\lambda\).
4. When \(T_s\) leaves the interval, store \(T(\xi)\) and recompute \(h\) on the
   next interval.

Interval edges follow the boiling window: film, nucleate, convection. Inside
one regime the interval is refined until the change of mean \(h\) stays inside
the stated solver tolerance. Data profile beats theory, as in §3.1.

### 3.10 Changeable thermal conductivity

Live BC I takes scalar \(\lambda\) and \(a\). Required order:

1. **Kirchhoff means** on each step, already specified in
   [`HEAT_CONDUCTION_01_MATERIAL_PROPERTIES.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_01_MATERIAL_PROPERTIES.md):

   \[
   \bar\lambda=\frac{1}{T_c-T_s}\int_{T_s}^{T_c}\lambda(T)\,dT,\qquad
   \bar a=\frac{\bar\lambda}{\rho\bar c}
   \]

   Rebuild \(Fo=\bar a\tau/R^2\) as the centre cools. \(\lambda(T)\) and \(c_p(T)\)
   come from the metal catalogue through the existing resolvers.

2. **Keep the constant-property series** with that \(\bar\lambda\) while
   \(\lambda(T_s)/\lambda(T_c)\) stays close to 1.

3. **Large contrast.** SAE 1025 is the catalogue example: \(\lambda\approx 51.7\,\mathrm{W/(m\cdot K)}\)
   near \(293\,\mathrm{K}\) and \(26.0\,\mathrm{W/(m\cdot K)}\) at \(1073\,\mathrm{K}\).
   Then either keep Kirchhoff and report the contrast, or use a sourced
   nonlinear solve. Kudinov, Kartashov, Stefanyuk 2021 §6.5 treats BC I with
   \(\lambda\) varying in space; §6.9 keeps \(\lambda(T)\) inside the equation.
   An unsourced profile-correction coefficient stays out of the solver.

Latent heat of transformation belongs in \(\bar c_\mathrm{eff}\), not in \(\lambda\).
The SAE 1025 catalogue already stores the \(c_p\) peak at \(998\,\mathrm{K}\).
A cooling-rate shift of that peak needs a registered source before use.

### 3.11 Heating

Body heating under constant ambient temperature, constant heat flux, furnace
heating, and open-space gas heating is
[`BODY_HEATING.md`](BODY_HEATING.md). Quench may later consume that solver.
This plan does not specify furnace-wall radiation.

## 4. Backend module layout

New module `backend/src/modules/quench/`, following the same structure as nearby modules. One construct per file.

| Folder | Content (first cut) |
|---|---|
| `controllers/` | `quench.controller.ts` (thin; one service call per handler) |
| `services/` | `quench-orchestrator.service.ts`, `quenchant-catalog.service.ts`, `htc-profile.service.ts`, `boiling-window.service.ts`, `quench-solver.service.ts`, `kondratiev-inverse.service.ts`, `process-sequence.service.ts` |
| `dto/` | request/response DTOs per endpoint |
| `enums/` | `quenchant-class.enum.ts`, `boiling-regime.enum.ts`, `process-kind.enum.ts`, `confidence.enum.ts` |
| `interfaces/` | behavioural contracts, for example `htc-model.interface.ts` |
| `types/` | data shapes (profile points, regime intervals, stage field) |
| `constants/` | named constants (no magic numbers) |

Solver generalisation that belongs to thermal-distribution stays in that
module: BC I arbitrary start, profile cascade, Kirchhoff properties. Quench
orchestrates stages; it does not duplicate the series.

Property calculations use `CompoundPropertyResolver`; quenchant properties come from repositories
(JSON first, DB after [`DATABASE_AND_VERSIONING.md`](DATABASE_AND_VERSIONING.md) phase B).

`thermal-distribution.service.ts` is already near the 300-line limit. New
cascade and BC I start paths go into new services or static classes, not onto
that file.

### 4.1 API (shape, to be fixed in the API spec)

| Method and path | Purpose |
|---|---|
| `GET /quench/quenchants` | catalog with class, available profiles and confidence |
| `POST /quench/boiling-window` | regimes and intervals for solution + part conditions |
| `POST /quench/simulate` | cooling history for a canonical shape, with stage stitch |
| `POST /quench/inverse` | time / cooling intensity for a target temperature |
| `POST /quench/process` | process sequence (interrupted, austempering, martempering) |

The thermal-distribution time-stepping loop is exposed through the quench
module rather than through new thermal-distribution endpoints.

### 4.2 Frontend

New process section `quench` next to `thermal-distribution` in `frontend/src/modules/processes/`:
quenchant selector with confidence badges, shape and size inputs, boiling-window chart, cooling curves,
inverse-problem form, process-sequence form, stage list with BC type and mean \(h\).
Charts follow the existing process sections.

## 5. Validation

| Check | Method |
|---|---|
| Regression against legacy | reproduce legacy hardening-page results for reference cases (nucleate boiling start/end, durations, HTC table values) |
| Against digitised experiments | forward simulation with the reconstructed profile reproduces the source curve within tolerance; report per quenchant |
| Theory vs data | for salt solutions, predicted regime temperatures versus profile transitions; mismatches reported |
| Solver | existing thermal-distribution tests; Kondratiev inverse against the forward solver |
| BC I reconstruction | polynomial versus series on plate, cylinder, and sphere; report max \(\lvert\Delta T\rvert\) |
| Stitch | BC I then BC III, and the reverse, continuous in \(\bar T\) and in the stored nodes |
| Piecewise \(h\) | two intervals with different mean \(h\) match a fine stepwise reference within tolerance |
| Kirchhoff | SAE 1025 cooling uses \(\lambda(T)\), \(c_p(T)\); contrast \(\lambda(T_s)/\lambda(T_c)\) is reported |

## 6. Work breakdown

Do these steps only after this plan is reviewed.

| Step | Content | Done when |
|---|---|---|
| Q1 Spec + docs | API spec in `docs/api/QUENCH_API_SPEC.md`; algorithm notes in `docs/algorithms/quench/` and BC I start / stitch notes | documents reviewed |
| Q2 Catalog + profiles | quenchant catalog service; data-profile HTC model; confidence propagation | catalog returns the first digitised / registered quenchants with stated confidence |
| Q3 Boiling window | theory model for salt solutions; Kobasko \(\tau_{nb}\); legacy regression | legacy reference cases reproduced |
| Q4 BC I generalisation | Kirchhoff properties; BC I from \(f(\xi)\); optional polynomial read-out | series tests pass; reconstruction error reported |
| Q5 Stitch + piecewise \(h\) | cascade \(T(\xi)\); BC I ↔ BC III; mean \(h\) on \(T_s\) intervals | stitch and piecewise tests in §5 pass |
| Q6 Simulation + inverse | `quench-solver` and `kondratiev-inverse` on canonical shapes | inverse and forward agree on test shapes |
| Q7 Process sequences | interrupted, austempering, martempering | each process has a documented example and test |
| Q8 Frontend section | `quench` process section | works against the API in Docker |
| Q9 Validation report | comparison with digitised curves | report in `tmp/reports/`, summary in docs |

Q4 and Q5 land in `thermal-distribution` before Q6 uses them.

## 7. Docs and tests (Definition of Done)

- Docs: `docs/api/QUENCH_API_SPEC.md`, `docs/algorithms/quench/`, updated
  heat-conduction notes for BC I arbitrary start and stitching, DTO/interface
  entries in `docs/INTERFACES_IMPLEMENTATION_INDEX.md`,
  `docs/migration/IMPLEMENTATION_STATUS.md` update.
- Tests (≥ 80 % coverage) in `backend/test/unit/quench/` and the touched
  thermal-distribution specs, run inside Docker.
- Literature references for every coefficient set (`RefKey`); numerical routines through approved wrappers.
- Kudinov, Kartashov, Stefanyuk 2021 is cited by author, title, year, section,
  and printed page. A `RefKey` is added only if a coefficient or formula from
  that book enters code.

## 8. Risks

| Risk | Handling |
|---|---|
| Theory unreliable for oils and polymers | data-driven profiles; refusal with message when no data |
| Salt-solution properties missing | confidence propagation; report instead of placeholder |
| Scope: canonical shapes only | complex geometry belongs to [`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md) |
| BC I cannot yet start from \(f(\xi)\) | Q4 before any stitch |
| Large \(\lambda(T)\) contrast | Kirchhoff first; nonlinear path only with a sourced method |
| Unsourced surrogate coefficients | keep them out of code until validated against the series |
