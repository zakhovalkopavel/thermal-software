# Heat Transfer Coefficient: Multi-Regime Orchestrator & Entry Point

> **Role:** This document is the **primary entry point** and state machine for computing the instantaneous heat transfer coefficient at each discrete time step. It evaluates the local solid surface state and routes calculations to the correct regime handler.

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

### Instantaneous heat-transfer coefficient

$$\alpha(T_s)$$

### Time-step interval

$$\Delta\tau_k$$

> **Used by:** The nonlinear time-stepping loop in [HEAT_CONDUCTION_14_TIME_STEPPING.md](../heat-conduction/HEAT_CONDUCTION_14_TIME_STEPPING.md), specifically at Step 4 (Non-Linear Coefficient Adaptation).

---

## 1. System Architecture & Regime Routing

At each time step k, the orchestrator evaluates the surface temperature T<sub>s</sub> and the computed heat flux q against pre-calculated physics boundaries:

```mermaid
flowchart TD
  start([Start]) --> eval["Evaluate surface state at step k"]
  eval --> film{"T_s > T_Leidenfrost?"}
  film -->|Yes| filmReg["FILM BOILING REGIME"]
  filmReg --> htc02["Execute HTC_02_FILM_BOILING.md"]
  film -->|No| flux["Evaluate active heat flux q"]
  flux --> nuc{"q > q_CHF2?"}
  nuc -->|Yes| nucReg["NUCLEATE BOILING REGIME"]
  nucReg --> htc03["Execute HTC_03_NUCLEATE_BOILING.md"]
  nuc -->|No| convReg["SINGLE-PHASE CONVECTION REGIME"]
  convReg --> conv["Execute convection_modules/"]
  htc02 --> stop([Stop])
  htc03 --> stop
  conv --> stop
```

---

## 2. Regime Switching Boundaries

The switching boundaries are computed dynamically by [HTC_01_CRITICAL_FLUX.md](HTC_01_CRITICAL_FLUX.md). They must be evaluated **before** entering the regime coefficient calculation loop.

The HTC calculator reports a probable regime from medium, surface
temperature, CHF and Leidenfrost, then preselects convection, nucleate
boiling, film boiling, or condensation. The form keeps the object geometry.
Nucleate calculation uses `pool_boiling`. Film and condensation map the
object onto `film_boiling_*` or `condensation_*`. The user can still change
the regime. Solution `/htc` offers convection and nucleate only.

The hint also lists the surface-temperature windows: convection at or below
Kobasko \(T_\mathrm{II}\), where nucleate and convective heat fluxes are equal.
Self-regulated nucleate boiling runs from the cooler of \(T_\mathrm{I}\) and
\(T_\mathrm{II}\) to the hotter of those two walls. When \(T_\mathrm{II}\) is
unnamed the lower limit is the boiling point. \(T_\mathrm{I}\) uses
\(T_\mathrm{o}\), part \(\lambda\) and \(R\); omitted values take the
defaults in HTC_03. Developed nucleate boiling starts at \(T_\mathrm{II}\),
or at the boiling point when \(T_\mathrm{II}\) is unnamed. Its ceiling is
\(T_\mathrm{I}\) when that start is known, otherwise the wall where Auto
Rohsenow flux equals CHF, or the peak-flux wall when a boiling curve is
formed. Transition runs from the developed-nucleate ceiling to Leidenfrost;
film boiling is above Leidenfrost. The results table prints the calculated
self-regulated limits. The HTC over T chart marks the same self-regulated
window when the chart shows the form values.
The results table and the chart caption name the algorithm of \(q_1\),
\(T_1\), \(q_2\) and \(T_2\).

### 2.1. Critical Threshold Definitions

| Boundary | Symbol | Source | Description |
|---|---|---|---|
| Leidenfrost Temperature | T<sub>Leidenfrost</sub> | [HTC_01_CRITICAL_FLUX.md §4](HTC_01_CRITICAL_FLUX.md) | Stable film collapse minimum. T<sub>s</sub> above this means stable vapor blanket. |
| Second Critical Heat Flux | q<sub>CHF2</sub> | [HTC_01_CRITICAL_FLUX.md §4](HTC_01_CRITICAL_FLUX.md) | Boundary layer collapse from bubble generation into pure liquid convection. |

### 2.2. Condition Segment 1 — Film Boiling Domain

**Activation condition:**

$$T_s > T_{\text{Leidenfrost}}$$

**Action:** Terminate all lower-intensity modules. Pass full algorithmic control to **[HTC_02_FILM_BOILING.md](HTC_02_FILM_BOILING.md)**.

### 2.3. Condition Segment 2 — Nucleate Boiling Domain

**Activation condition:**

$$T_s \le T_{\text{Leidenfrost}}$$

$$q > q_{\text{CHF2}}$$

**Action:** Route execution to the bubble generation loops in **[HTC_03_NUCLEATE_BOILING.md](HTC_03_NUCLEATE_BOILING.md)**.

### 2.4. Condition Segment 3 — Single-Phase Convection Domain

**Activation condition:**

$$T_s \le T_{\text{Leidenfrost}}$$

$$q \le q_{\text{CHF2}}$$

**Action:** Route matrix variables to the standalone convection sub-modules under `convection_modules/`.

---

## 3. State Requirements & Data Cascading

1. **Volumetric Matrix Persistence:** The orchestrator must persist the entire 1D/2D/3D internal temperature spatial matrix inside the global runtime state engine. When a boundary condition transitions (e.g., film boiling → nucleate boiling), the final spatial state of step k passes with zero truncation as the initial profile for step k+1.

$$T(\vec{x}, \tau)$$

2. **Language-Agnostic Backend Core:** All solvers must be implemented as pure structural pseudo-code algorithms. No high-level data-analysis library bindings permitted.

3. **English-Only Outputs:** All internal code comments, exception handlers, logging flags, and database variable schema strings produced by downstream solvers must be written in clear, professional English.

---

## 4. Document Index

| File | Contents |
|---|---|
| **[HTC_00_REGIMES_OVERVIEW.md](HTC_00_REGIMES_OVERVIEW.md)** | *(this file)* Orchestrator entry point, regime routing logic |
| [HTC_01_CRITICAL_FLUX.md](HTC_01_CRITICAL_FLUX.md) | Critical Heat Flux (CHF) and Minimum Heat Flux (MHF): Zuber / Kutateladze saturated CHF, Kutateladze subcooling, Berenson q<sub>min</sub>, Ahmad 2024 cryogen q<sub>min</sub>, water Leidenfrost marker |
| [HTC_01_LEIDENFROST_GATE.md](HTC_01_LEIDENFROST_GATE.md) | Leidenfrost temperature: fluids each model was tested on, and the gate that picks the model |
| [HTC_01_MINIMUM_FILM_CHECKS.md](HTC_01_MINIMUM_FILM_CHECKS.md) | Minimum-film checks that the gate does not select |
| [HTC_02_FILM_BOILING.md](HTC_02_FILM_BOILING.md) | Film boiling regime: Bromley conductive film, radiation, Isachenko vertical \(c=0.943\) |
| [HTC_03_NUCLEATE_BOILING.md](HTC_03_NUCLEATE_BOILING.md) | Nucleate boiling regime: Rohsenow and Tolubinsky–Kobasko; Labuntsov–Kutateladze slope \(\alpha \sim q^{2/3}\); Labuntsov \(\mathrm{Nu}_*\) (13.14) |
| [HTC_03_ELECTROLYTE_POOL_BOILING.md](HTC_03_ELECTROLYTE_POOL_BOILING.md) | Optional Jamialahmadi 2004 electrolyte pool-boiling α; existence notes for the other boiling papers |
| [HTC_04_FILM_CONDENSATION.md](HTC_04_FILM_CONDENSATION.md) | Film condensation Nusselt number: vertical plate, horizontal tube, wavy and turbulent film |
| [HTC_05_TRANSIENT_NUCLEATE_DURATION.md](HTC_05_TRANSIENT_NUCLEATE_DURATION.md) | Kobasko duration τ<sub>nb</sub> of transient nucleate boiling |
| [HTC_07_BOILING_CURVE.md](HTC_07_BOILING_CURVE.md) | Whole boiling curve of a pure liquid: peak, transition, minimum and film |

---

## 5. References

**Refs** ([REFERENCES](../../REFERENCES.md)):

- [107] `Incropera2011`
