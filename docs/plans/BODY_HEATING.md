# Plan: Body heating

Status: 🔵 planned · Heating-process plan ·
Depends on the existing `thermal-distribution` module,
[`HTC_SECTION.md`](HTC_SECTION.md) and
[`QUENCH_ENGINE.md`](QUENCH_ENGINE.md) ·
Feeds [`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md)

This is the plan named in [`HTC_SECTION.md`](HTC_SECTION.md) §6 and §8, and in
[`QUENCH_ENGINE.md`](QUENCH_ENGINE.md) §3.11. Quench may later consume the
end field of a heating stage. Furnace construction, wall heat loss, and the
coupled furnace–recuperator system stay in
[`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md) phase 8.
Do not create `backend/src/modules/furnace/`.

Literature for series and radiation is cited by author, title, year, section
and printed page. A `RefKey` is added only if a coefficient or formula enters
code. Primary conduction source: Luikov, *Analytical Heat Diffusion Theory*
(1968), already `Luikov1968`. Gas radiation stays on the existing Mikheev 1977
model (`Mikheev1977`).

## 1. Goal

A heating calculator on top of the thermal-distribution solver: given a part
and one of the four surface modes below, return \(T(\xi,t)\), the surface,
centre and mean histories, and the time to a target temperature.

The solver keeps the exact series as the source of truth. Stages stitch by
carrying \(T(\xi)\) forward. Conductivity follows temperature. Radiation that
depends on \(T_s\) is linearised onto a Robin coefficient, as already specified
in [`HEAT_CONDUCTION_01_MATERIAL_PROPERTIES.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_01_MATERIAL_PROPERTIES.md).

## 2. Scope

| In scope | Out of scope here |
|---|---|
| \(T(\xi,t)\) under constant ambient temperature | HTC calculator contract ([`HTC_SECTION.md`](HTC_SECTION.md)) |
| Constant surface heat flux | Quench stitch, piecewise quenchant \(h\), Kobasko \(\tau_{nb}\) ([`QUENCH_ENGINE.md`](QUENCH_ENGINE.md)) |
| Furnace heating with \(T_\mathrm{gas}\neq T_\mathrm{wall}\), wall re-radiation, gas radiation | Furnace wall heat loss and coupled furnace system (phase 8; live `POST /recuperator/furnace`) |
| Open-space gas heating, including ambient radiation | 3D geometry and FEM |
| Canonical thermal-distribution shapes | Laser / induction scan paths; time-varying flux \(q(\tau)\) |
| Kirchhoff \(\bar\lambda(T)\), \(\bar c(T)\); cascade of \(T(\xi)\) | Unsourced profile-correction coefficients |
| Time to a target centre or mean temperature | Phase composition and properties |

## 3. Physics blocks

```mermaid
flowchart TB
  Mode[Heating mode] --> BC[BC II or BC III]
  Med["Medium, gas, wall, flux"] --> Htc["h_conv, h_rad, q"]
  Htc --> BC
  P["Part: shape, size, λ(T), cp(T)"] --> TD[Thermal-distribution solver]
  BC --> TD
  TD --> Hist["T(ξ, t) heating history"]
  Hist --> Stitch["Carry T(ξ) into the next stage"]
  Stitch --> TD
  Hist --> Inv["Time to a target temperature"]
  Inv --> Out[Results]
```

### 3.1 Four surface modes

| Mode | Boundary | Driving inputs |
|---|---|---|
| Constant ambient temperature | BC III, one \(T_c\) | \(T_c\), \(h\) from the HTC section or a supplied scalar |
| Constant heat flux | BC II, \(-\lambda\partial T/\partial n=q\) | constant \(q\) on the heated surface |
| Furnace | BC III with \(T_c=T_\mathrm{gas}\) | \(T_\mathrm{gas}\), \(T_\mathrm{wall}\), convection \(h\), gas radiation, wall re-radiation |
| Open-space gas | BC III with \(T_c=T_\mathrm{gas}\) | \(T_\mathrm{gas}\), surroundings \(T_\mathrm{surr}\), convection \(h\), ambient and gas radiation |

Constant ambient temperature is the live BC III case with \(T_0\) below or
above \(T_c\). The series do not distinguish heating from cooling.

### 3.2 Live solver versus the required heating path

| Topic | Live now | Required |
|---|---|---|
| BC I / BC III | Uniform start; BC III also parabolic or arbitrary start | Unchanged series; heating uses BC III and adds BC II |
| BC II | Named in [`HEAT_CONDUCTION_14_TIME_STEPPING.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_14_TIME_STEPPING.md) and [`HEAT_CONDUCTION_15_BC_SELECTION_KONDRATIEV.md`](../algorithms/heat-conduction/HEAT_CONDUCTION_15_BC_SELECTION_KONDRATIEV.md); no solver | Sourced series for plate, cylinder, sphere |
| Furnace example | BC III with a user-supplied scalar \(\alpha\) and one \(T_c\) | Build \(\alpha_\mathrm{eff}(T_s)\) from convection, gas radiation and wall radiation; allow \(T_\mathrm{gas}\neq T_\mathrm{wall}\) |
| Open space | Same scalar \(\alpha\) | Ambient radiation to \(T_\mathrm{surr}\); gas radiation only when species and \(L\) exist |
| Time stepping | `runTimeSteppingLoop` restarts from the original \(T_0\) each step | Cascade \(T(\xi)\); recompute \(h(T_s)\) |
| Properties | Caller supplies scalar \(\lambda\) and \(a\) | Kirchhoff means, same order as quench §3.10 |
| Frontend | Thermal-distribution form: BC I or BC III, scalar \(\alpha\) | Heating process section with the four modes |

### 3.3 Constant ambient temperature

Use the live BC III series. Product bodies keep the existing product rule.
\(h\) comes from the HTC section at the current \(T_s\), or from a supplied
scalar. If \(h\) depends on \(T_s\), use the piecewise mean in §3.8.

Radiation is off unless the user asks for it. A radiating-gas split in the
HTC section remains a coefficient; this plan turns that coefficient into a
heating history.

### 3.4 Constant heat flux

Route to BC II when an explicit surface flux \(q\) is given
([`HEAT_CONDUCTION_15`](../algorithms/heat-conduction/HEAT_CONDUCTION_15_BC_SELECTION_KONDRATIEV.md) A.3).

First cut: infinite plate, infinite cylinder, solid sphere. Write the series
into new heat-conduction notes from Luikov 1968 before any code. Check the
printed pages in that book; do not copy unsourced textbook charts.

Do not apply the BC I / BC III product rule to BC II. A uniform flux on every
face of a finite cylinder or parallelepiped is not a product of 1D
dimensionless fields. Those shapes refuse BC II until a sourced combination
rule is written.

Energy check: the rise of mean temperature follows
\(\rho\bar c V\,\mathrm{d}\bar T/\mathrm{d}t=qA\) while \(q\) is constant and
properties stay inside the Kirchhoff window.

Kondratiev regular-regime cooling does not apply to constant-flux heating.

### 3.5 Furnace heating

The part sees gas and walls. Gas temperature and wall temperature are
independent inputs.

Heat flux at the surface:

\[
q=h_\mathrm{conv}(T_s-T_\mathrm{gas})+q_\mathrm{gas}+q_\mathrm{wall}
\]

| Term | Source |
|---|---|
| \(h_\mathrm{conv}\) | HTC section at \(T_\mathrm{gas}\), \(T_s\), velocity, geometry |
| \(q_\mathrm{gas}\) | `RadiationService.gasRadiationHTC`; \(\mathrm{H_2O}\) and \(\mathrm{CO_2}\); \(L\) from the gas enclosure |
| \(q_\mathrm{wall}\) | Wall re-radiation. Linearise as in HC-01 §4.2, with \(T_\mathrm{surr}=T_\mathrm{wall}\) |

Part emissivity comes from the metals catalogue when the grade stores
\(\varepsilon(T)\), or from a scalar override. Wall emissivity comes from the
refractory catalogue or a scalar override. Missing \(\varepsilon\) or \(L\)
skips that radiation term and reports the reason; convection still runs.

Luikov BC III needs one ambient temperature. Set \(T_c=T_\mathrm{gas}\) and
fold every term into

\[
\alpha_\mathrm{eff}(T_s)=\frac{q}{T_s-T_\mathrm{gas}}
\]

when \(\lvert T_s-T_\mathrm{gas}\rvert\) is above the existing radiation
\(\Delta T\) floor. Inside that floor, return a zero radiative coefficient,
as `RadiationService` already does.

`solidRadiationHTC` is a two-grey-surface coefficient. Furnace re-radiation
uses the HC-01 enclosure form, not that helper, unless a later sourced note
shows they are the same for the stated view.

Furnace wall heat loss (`MultilayerWallService`) may later supply
\(T_\mathrm{wall}\). This plan takes \(T_\mathrm{wall}\) as an input.

### 3.6 Open-space gas heating

No furnace walls. Inputs: gas temperature, velocity, optional surroundings
temperature, optional radiating mole fractions, optional enclosure for \(L\).

Default \(T_\mathrm{surr}=T_\mathrm{gas}\) unless the user supplies another
surroundings temperature. Ambient radiation uses the same HC-01 linearisation
with that \(T_\mathrm{surr}\). Gas radiation runs only when \(\mathrm{H_2O}\)
or \(\mathrm{CO_2}\) and \(L\) are present. External-flow \(L\) uses the
existing body-geometry helper or \(3.6\,V/S\), as in the HTC plan. If \(L\)
is missing, skip gas radiation and say why.

Air with no radiating species is convection plus ambient surface radiation.

### 3.7 Switching and cascade

| Switch | Rule |
|---|---|
| Mode | One mode per stage. A change of mode stores \(T(\xi)\) and starts the next stage from that field |
| Geometry | Use the series of that body. Do not reuse a plate field on a cylinder |
| BC II ↔ BC III | BC III already accepts an arbitrary start. BC II must accept \(f(\xi)\) before a stitch |
| Series | Always the field. Default 100 terms |

`HEAT_CONDUCTION_14` already requires the end field of step \(k\) to become
\(f(\xi)\) of step \(k+1\). The live loop does not yet do that. Heating uses
the same cascade as quench Q5.

A hold at constant ambient temperature is a BC III stage. Transfer from
heating into quench is a later composition of the two plans; this plan only
returns the end field.

### 3.8 Piecewise mean \(h\)

On a Robin stage, \(h_\mathrm{conv}\) and the radiative coefficients depend on
\(T_s\). Split the stage into surface-temperature intervals. On interval \(k\):

1. Evaluate \(h_\mathrm{conv}\), radiation, and \(\alpha_\mathrm{eff}\) at the
   current \(T_s\).
2. Take a mean \(\alpha_k\) on that interval.
3. Advance the BC III series with \(Bi_k=\alpha_k R/\bar\lambda\).
4. When \(T_s\) leaves the interval, store \(T(\xi)\) and recompute.

Inside one mode the interval is refined until the change of mean
\(\alpha_\mathrm{eff}\) stays inside the stated solver tolerance.

### 3.9 Changeable thermal conductivity

Same order as [`QUENCH_ENGINE.md`](QUENCH_ENGINE.md) §3.10: Kirchhoff
\(\bar\lambda\), \(\bar c\), \(\bar a\) on each step from the metal catalogue;
keep the constant-property series while \(\lambda(T_s)/\lambda(T_c)\) stays
close to 1; report a large contrast; no unsourced correction coefficient.
Latent heat of transformation belongs in \(\bar c_\mathrm{eff}\).

### 3.10 Inverse time

Time to a target centre, surface, or mean temperature uses the forward
history and `brentq`. Constant-flux heating has no ambient asymptote; the
target must lie on the computed history, or the call is refused.

## 4. Backend module layout

New module `backend/src/modules/heating/`, one construct per file. Controllers
stay thin: one service call per handler.

| Folder | Content (first cut) |
|---|---|
| `controllers/` | `heating.controller.ts` |
| `services/` | `heating-orchestrator.service.ts`, `heating-boundary.service.ts`, `heating-solver.service.ts` |
| `dto/` | request/response DTOs per endpoint |
| `enums/` | `heating-mode.enum.ts` |
| `interfaces/` | behavioural contracts |
| `types/` | stage field, radiation split |
| `constants/` | named constants |

`heating-boundary.service.ts` injects the HTC path and `RadiationService`.
Do not pass those services as function arguments.

Solver work that belongs to thermal-distribution stays there: BC II series,
BC II arbitrary start, profile cascade, Kirchhoff properties. Heating
orchestrates modes; it does not duplicate the series.

`thermal-distribution.service.ts` is 159 lines. New BC II and cascade paths
go into new services or static classes, not onto a file that would pass 300.

Property calculations use `CompoundPropertyResolver` and the metal catalogue.

### 4.1 API (shape, to be fixed in the API spec)

| Method and path | Purpose |
|---|---|
| `POST /heating/simulate` | \(T(\xi,t)\) for one mode and a canonical shape |
| `POST /heating/history` | stage list with mode, mean \(\alpha_\mathrm{eff}\), radiation split |
| `POST /heating/inverse` | time to a target temperature |

The thermal-distribution endpoints stay as they are. Heating does not add a
furnace-system endpoint.

### 4.2 Frontend

New process section `heating` next to `thermal-distribution`:

1. Mode
2. Part: shape, size, material
3. Mode inputs: \(T_c\) and \(h\); or \(q\); or furnace \(T_\mathrm{gas}\),
   \(T_\mathrm{wall}\), emissivities, gas composition, \(L\); or open-space
   gas, surroundings, optional radiation
4. Target temperature
5. Histories of centre, surface and mean; radiation split when used

Charts follow the existing process sections.

## 5. Validation

| Check | Method |
|---|---|
| Constant ambient | BC III heating of a plate, cylinder and sphere matches the live series for a stated scalar \(h\) |
| Constant flux | BC II mean-temperature rise matches \(qA\tau/(\rho\bar c V)\) inside the Kirchhoff window |
| Furnace | \(T_\mathrm{gas}=T_\mathrm{wall}\) reduces to gas-plus-wall radiation at one temperature; a stated \(T_\mathrm{wall}\neq T_\mathrm{gas}\) changes \(T_s(t)\) |
| Open space | missing \(L\) skips gas radiation and still returns convection; supplied \(T_\mathrm{surr}\) changes the radiative term |
| Radiation floor | \(\lvert T_s-T_\mathrm{gas}\rvert\) below the existing floor does not divide by zero |
| Cascade | two BC III intervals, and BC II then BC III, continuous in \(\bar T\) and in the stored nodes |
| Piecewise \(h\) | two intervals with different mean \(\alpha\) match a fine stepwise reference within tolerance |
| Kirchhoff | SAE 1025 heating uses \(\lambda(T)\), \(c_p(T)\); contrast is reported |
| Inverse | recovered time matches the forward history within tolerance |

## 6. Work breakdown

Do these steps only after this plan is reviewed.

| Step | Content | Done when |
|---|---|---|
| H1 Spec + docs | API spec in `docs/api/HEATING_API_SPEC.md`; BC II notes for plate, cylinder, sphere from Luikov 1968; furnace and open-space radiation notes | documents reviewed |
| H2 BC II solver | series, uniform start, mean temperature, energy check | §5 constant-flux tests pass |
| H3 Boundary builder | convection, gas radiation, wall or ambient radiation, \(\alpha_\mathrm{eff}\) | furnace and open-space cases in §5 pass |
| H4 Cascade + piecewise \(\alpha\) + Kirchhoff | shared thermal-distribution path with quench Q4/Q5 | stitch and Kirchhoff tests pass |
| H5 Simulation + inverse | `heating-solver` on first-cut shapes | inverse and forward agree |
| H6 Frontend section | `heating` process section | works against the API in Docker |
| H7 Validation report | comparison with the live BC III furnace example | report in `tmp/reports/`, summary in docs |

H2 and H4 land in `thermal-distribution` before H5 uses them. If quench Q4/Q5
already landed the cascade and Kirchhoff path, H4 reuses it.

## 7. Docs and tests (Definition of Done)

- Docs: `docs/api/HEATING_API_SPEC.md`, `docs/algorithms/heat-conduction/`
  notes for BC II, updated HC-01 if the furnace linearisation needs a
  calculator-facing sentence, DTO/interface entries in
  `docs/INTERFACES_IMPLEMENTATION_INDEX.md`,
  `docs/migration/IMPLEMENTATION_STATUS.md` update.
- Tests (≥ 80 % coverage) in `backend/test/unit/heating/` and the touched
  thermal-distribution specs, run inside Docker.
- Literature references for every coefficient set (`RefKey`); numerical
  routines through approved wrappers.

## 8. Risks

| Risk | Handling |
|---|---|
| BC II series not yet in the heat-conduction notes | H1 before any BC II code |
| Product-rule misuse on constant flux | refuse finite cylinder and parallelepiped until a sourced combination exists |
| \(T_\mathrm{gas}\neq T_\mathrm{wall}\) is not a one-temperature Robin law | linearise onto \(\alpha_\mathrm{eff}\) about \(T_\mathrm{gas}\); report the split |
| Missing \(\varepsilon\) or \(L\) | skip that radiation term and state why |
| Live time-stepping loop does not cascade \(T(\xi)\) | H4 before a multi-stage history |
| Scope: canonical shapes only | complex geometry belongs to [`GEOMETRY_FIELDS_PROPERTIES.md`](GEOMETRY_FIELDS_PROPERTIES.md) |

## 9. Open items

1. Product-body BC II stays refused until a sourced combination rule is chosen.
2. Open-space \(T_\mathrm{surr}\) defaults to \(T_\mathrm{gas}\) unless review asks for a required surroundings input.
3. Time-varying flux \(q(\tau)\) stays out of the first cut.
