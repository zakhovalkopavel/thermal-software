# Plan: HTC section contract

Status: 🔵 planned · Formalizes the Processes **HTC** calculator from the
2026-12-27 request. Implementation steps are in
[`HTC_IMPROVEMENTS.md`](HTC_IMPROVEMENTS.md). Quench, heating of a body, and
Kobasko nucleate-boiling duration stay outside this section. The hint uses
Kobasko \(T_\mathrm{I}\) and \(T_\mathrm{II}\) for the nucleate window. Algorithm formulas
stay in [`../algorithms/heat-transfer-coefficient/`](../algorithms/heat-transfer-coefficient/HTC_00_REGIMES_OVERVIEW.md).
Live endpoints stay in [`../api/THERMODYNAMICS_API_SPEC.md`](../api/THERMODYNAMICS_API_SPEC.md)
and [`../api/SOLUTIONS_API_SPEC.md`](../api/SOLUTIONS_API_SPEC.md).

## 1. Goal

The HTC section returns a heat-transfer coefficient for a chosen cooling or
heating medium and a chosen geometry. The calculator also states the probable
heat-transfer regime, ranks applicable correlations, and, for radiating gases,
splits convective, radiative, and combined coefficients.

The HTC section does **not** compute Kobasko nucleate-boiling duration, body
temperature history, or quench stitching of boundary conditions.

## 2. Current calculator versus this contract

| Topic | Live now | Required |
|---|---|---|
| Medium and geometry | Fluid mode, then an explicit regime switch, then geometry | Medium first, then geometry, then dimensions |
| Geometry | Dimensions from `geometry/list`; duct wall condition; annulus heated wall | Dimensions, internal or external transfer, surface material, roughness |
| Medium state | `T_fluid`, `T_surface`, velocity | Medium temperature and flow velocity; surface temperature remains an analysis input |
| Regime | User picks convection / nucleate / film / condensation | Hint of the probable regime from medium, concentration, and surface state |
| Solutions | Convection or nucleate only; film and condensation refused | Same film-suppression rule when a sourced concentration threshold exists; otherwise hint, do not invent a cutoff |
| CHF | Separate tab | Used inside the regime hint for pure liquids and low-concentration solutions |
| Correlations | Auto, preferred key, compare all | Rank by suitability; pick preferred; compare a chosen set |
| Kobasko duration | Checkbox on the solution HTC form | Move to Quenching |
| Gas radiation | `RadiationService` exists; HTC calculator returns convection `h` only | Add gas radiative `h`, combined `h`, and the share of each |
| Mean beam length | Body-geometry tab; Hottel \(3.6 V/S\) plus sphere / cylinder / cube | Same sources; expose \(L\) on the gas HTC path |

## 3. Input order

1. **Medium.** Named gas, gas mixture, liquid, or aqueous solution. Then medium
   temperature and flow velocity. A solution also takes salt and mass fraction.
   A radiating gas takes mole fractions of \(\mathrm{H_2O}\) and \(\mathrm{CO_2}\).
2. **Geometry.** Object shape from `geometry/list` after internal or external,
   then dimensions. Internal / external selects the correlation family; it is
   not a second geometry name. The list names the object only: a vertical plate
   is a vertical plate, and a vertical cylinder is a vertical cylinder.
   Natural, forced, and mixed convection follow flow velocity and the
   surface-temperature gates, including \(\mathrm{Gr}/\mathrm{Re}^2\).
   Each form shows an isometric dimension sketch whose letters match the
   dimension fields. Each letter uses the same colour as its face, radius, or
   length. Rectangular faces are filled in that colour. Particle diameter is
   drawn across one particle. An angle is drawn between concentric inner and
   outer radii. The sketches are SVG files in
   `frontend/src/modules/processes/sections/htc/assets/geometry-sketches/`,
   one per form, named after the geometry key in kebab-case. Each marked
   dimension is a group `dim-<field>`; a unit test compares these groups with
   the form fields. Pipe roughness \(e\) and row count \(N_L\) have no mark.
   Tube-bank \(a\) is the tube diameter.
   Pool, film, condensation, and flow-boiling keys stay off the form list.
   Nucleate calculation uses `pool_boiling`.
   Corrugated pipe, ribbed channel, cone, elliptical cylinder, rotating disk
   and rotating cylinder stay off the form list until a later revision
   ([`HTC_HIDDEN_FORMS_REVISION.md`](HTC_HIDDEN_FORMS_REVISION.md)).
3. **Surface.** One searchable list, the same kind of control as the liquid
   field: type to filter, then pick. The list holds 21 walls. Measured liquid
   walls: Copper, Nickel, Silver, Platinum, Lead, Graphite (`Carbon_1`),
   Stainless steel (`aisi_304`), AISI 316, SAE 1018, High carbon steel
   (`sae-1078`, the ungraded steel wall), Brass, Bronze and Nichrome. Further
   walls: Mild steel, Aluminum, Phosphor gear bronze, Chamotte, Mullite,
   Silica, Corundum and Silicon carbide. The refractory rows use the dense
   catalogue ids `chamotte_solid`, `mullite_2300`, `quartz_2000`,
   `alumina_2500` and `silicon_carbide`. The form shows the names above. A gas
   still needs emissivity or a scalar override for radiation; a metal without
   \(\varepsilon\) stays selectable and radiation is skipped until an override
   is entered.
   Surface temperature must stay below the melting point of a pure metal or
   the solidus of an alloy when that temperature is published. An alloy
   without a published solidus stays selectable. Roughness \(R_a\) or
   sand-grain \(e\) when the chosen correlation uses it (Gorenflo, Cooper,
   rough ducts). Omit unused surface fields.
4. **Surface temperature.** Required for natural convection, boiling,
   condensation, and gas radiation. The regime hint uses this value. The form
   refuses a surface that is not solid at this temperature.

Pressure stays an optional medium field, default `STANDARD_CONDITIONS`.
Switching from a named gas or a gas mixture to a liquid drops the gas
temperatures. After a liquid or a solution is chosen, the medium temperature
is kept when it already lies inside that medium’s liquid window at the stated
pressure. Otherwise the form writes a preset: \(20\,^\circ\mathrm{C}\)
(\(293\,\mathrm{K}\) when the form is in kelvin) when that point lies inside
the window, otherwise the window midpoint for convection. Every autoselected
temperature is an integer in the selected K or °C unit, and a window-edge
preset stays inside the liquid range. Pool and film boiling clamp a bath
above \(T_b(P)\) to the liquid ceiling.
Changing the selected liquid, salt, or regime repeats that check. After the
user edits \(T\) or \(P\), a state outside the liquid window is an error and is
not auto-corrected.

## 4. Regime hint

The form preselects the predicted regime and keeps the object geometry.
Nucleate calculation uses `pool_boiling`. The user may still change the
regime. The hint never invents a missing boiling point, CHF, or concentration
threshold.
The hint table appears in the results after Calculate, not on the form.

### 4.1 Condensation

Condensation is possible when the surface is colder than the vapour and colder
than the boiling point of that vapour at the stated pressure. The hint then
names condensation. Film-condensation correlations stay on the condensation
geometries already in the calculator.

### 4.2 Single-phase convection

If the surface is below the boiling onset for that medium, or the fluid cannot
boil under the stated conditions, the hint names convection. Velocity \(0\) is
natural convection; otherwise forced or mixed from flow velocity, surface
temperature, and \(\mathrm{Gr}/\mathrm{Re}^2\).

### 4.3 Boiling window for pure liquids and low-concentration solutions

Analyse CHF / MHF from [`HTC_01_CRITICAL_FLUX.md`](../algorithms/heat-transfer-coefficient/HTC_01_CRITICAL_FLUX.md)
before naming a boiling regime.

On the boiling curve, with \(T_\mathrm{sat}\) the boiling point at the stated
pressure:

| Surface state | Regime |
|---|---|
| \(T_s\) at or below Kobasko \(T_\mathrm{II}\) | convection |
| from \(T_\mathrm{II}\) while Auto nucleate flux stays at or below CHF, and at or below \(T_\mathrm{I}\) when that start is known | nucleate boiling |
| above the nucleate ceiling and \(T_s\) at or below Leidenfrost | unnamed; transition toward Leidenfrost |
| above Leidenfrost | film boiling |

The results show one table. The first rows are the probable regime,
\(T_\mathrm{sat}\) and Leidenfrost, with the info icon on the probable-regime
row. Later rows list notes, the surface-temperature windows, \(q_1\), \(T_1\),
\(q_2\) and \(T_2\). Each of those four names the algorithm that gave it.
The probable-regime row and the predicted window row
are coloured and semibold.
For a liquid or a solution the table lists self-regulated nucleate boiling
with the calculated lower and upper limits. The lower limit is the cooler of
\(T_\mathrm{I}\) and \(T_\mathrm{II}\), or the boiling point when
\(T_\mathrm{II}\) is unnamed. The upper limit is the hotter of those walls.
\(T_\mathrm{I}\) is the start of self-regulated nucleate boiling. It uses
the initial temperature, part conductivity and radius; omitted values take
the defaults in HTC_03. \(T_\mathrm{II}\) is the wall where nucleate flux
equals convective flux. The peak-flux wall and the Auto Rohsenow CHF wall
are not self-regulated limits. Developed nucleate boiling starts at
\(T_\mathrm{II}\), or at the boiling point when \(T_\mathrm{II}\) is unnamed.
Its ceiling is \(T_\mathrm{I}\) when that start is known, otherwise the wall
where Auto Rohsenow flux equals CHF, or the peak-flux wall when a boiling
curve is formed. The table prints that developed window cooler wall first.
The solution form shows the surface, \(T_\mathrm{o}\) and \(R\).
Transition runs from the developed-nucleate ceiling to Leidenfrost. Film
boiling starts above Leidenfrost. Visible \(T_\mathrm{sat}\) uses a subscript.

Leidenfrost is the film-collapse / MHF temperature, not the CHF temperature.
CHF is the peak-flux point of the nucleate branch. The hint compares Auto
Rohsenow \(q=\alpha\Delta T_\mathrm{sat}\) with `ChfService` at the same
pressure and subcooling. A 181 °C wall in a 20 °C water bath is past that
CHF point, so the hint does not name nucleate. If the user still selects
`pool_boiling`, the pack keeps the nucleate numbers and sets `rangeValid`
false with a CHF warning. If CHF or Leidenfrost cannot be
evaluated, the hint says so and does not guess a regime from temperature alone.

### 4.4 Salt solutions and film-boiling suppression

Above a salt-specific concentration, film boiling is suppressed. The remaining
regimes are convection and nucleate boiling. That is the Kobasko intensive-quench
window already noted in [`QUENCH_ENGINE.md`](QUENCH_ENGINE.md) §3.2.

**Concentration threshold.** There is no single cutoff for every salt. The
project stores verification examples with no film boiling (8 % and 12 %
\(\mathrm{CaCl_2}\), 6 % \(\mathrm{Na_2CO_3}\), 12 % \(\mathrm{NaCl}\), all at
20 °C) in [`SOLUTION_VERIFICATION_EXAMPLES.md`](SOLUTION_VERIFICATION_EXAMPLES.md)
§3.5. Those rows are case reports, not a general threshold. Until a registered
source prints a salt-specific suppression concentration, the hint must say that
the threshold is unknown and must not treat the example mass percents as a
universal limit.

When a sourced threshold exists and the bath is at or above it, the hint omits
film boiling. Solution `/htc` already refuses film boiling; the hint must still
explain why. The solution results table lists \(h\), Nu, Pr, Gr, Ra and \(\beta\).
Nucleate \(\alpha\) stays on the nucleate pack when that regime is selected; it
is not a separate row.

## 5. Correlation choice

When several algorithms apply to the same shape and conditions:

| Control | Behaviour |
|---|---|
| Ranked list | Form-selected key or Auto first, then keys inside the printed Re / Pr / Ra range with the best fluid match first, then keys outside that range. The list shows Auto or the selected key first; keys selected to compare stay visible; the rest open with **… more**, as in the info block, and close with **less** under the expanded list. Visible labels use the correlation literature name, not the API key |
| Preferred | User picks one key; Auto uses the top-ranked valid key |
| Compare | **Compare all applicable correlations** stays visible for gases, mixtures, liquids and solutions; individual keys open with **… more** and close with **less** under the expanded list. Labels use the literature name. User selects several keys, or all applicable keys; results show \(h\) side by side |

Auto keeps the documented switches in the thermodynamics spec. An unsourced Auto
geometry still refuses. A preferred unsourced key still evaluates, as now.

## 6. Gas convection plus radiation

For a gas or gas mixture the result has three coefficients:

| Symbol | Meaning |
|---|---|
| \(h_\mathrm{conv}\) | existing convection HTC |
| \(h_\mathrm{rad}\) | gas radiative HTC from `RadiationService.gasRadiationHTC` |
| \(h\) | \(h_\mathrm{conv}+h_\mathrm{rad}\) |

Show the share of each contribution. Radiating species in this step are
\(\mathrm{H_2O}\) and \(\mathrm{CO_2}\), alone or together. The model is the
existing Hottel–Mikheev emissivity in `RadiationService`, with Mikheev 1977 as
the registered source.

Mean beam length \(L\):

- default: bounding gas volume and surface, \(L = 3.6 V/S\);
- sphere, cylinder, and cube: the shape formulae already in
  `BodyGeometryHelper.meanBeamLength`.

Surface emissivity comes from the chosen material at surface temperature, or
from a scalar override. If emissivity or \(L\) is missing, return \(h_\mathrm{conv}\)
and state that radiation was skipped.

Furnace-wall re-radiation, wall temperature different from gas temperature, and
open-space ambient radiation belong to [`BODY_HEATING.md`](BODY_HEATING.md),
not to this HTC coefficient split.

## 7. Outputs

- Primary \(h\) (and \(h_\mathrm{conv}\), \(h_\mathrm{rad}\) for radiating gas)
- Regime hint and the boundaries used, as one results table, with
  \(T_\mathrm{sat}\) subscripted. The form does not show this table
- Geometry, internal/external, characteristic length
- Ranked correlation list: Auto or the selected key visible, keys selected to
  compare visible, remaining ranks collapsed; the key used, validity warnings
- Comparison table when requested
- Fluidized-bed flow velocity and its chart interval: sliders over the fluidized range
- Fluidized-bed charts: \(h\) and bed void fraction versus flow velocity; \(h\) versus bath temperature
- Convection charts: \(h\) versus flow velocity, \(\mathrm{Nu}\) versus \(\mathrm{Re}\). The \(h\) axis is labelled Flow velocity for gas, mixture, and liquid
- "HTC over T": HTC or heat flux of the chosen liquid from convection to film boiling, with lines at saturation, the regime switches and the developed-nucleate window, with measured points when the liquid has them. The chart opens on the form values and recalculates when the fluid temperature or the pressure changes. The caption names the algorithm of \(q_1\), \(T_1\), \(q_2\) and \(T_2\):
  [`HTC_07_BOILING_CURVE.md`](../algorithms/heat-transfer-coefficient/HTC_07_BOILING_CURVE.md)
- Solution charts after Calculate: \(h\) versus concentration and \(h\) versus
  bath temperature. Solution "HTC over T" is left for a later update:
  [`HTC_08_SOLUTION_HTC_CHARTS.md`](../algorithms/heat-transfer-coefficient/HTC_08_SOLUTION_HTC_CHARTS.md)
- Pool and film boiling charts: \(h\) versus medium temperature. Velocity
  sweeps and \(\mathrm{Nu}\) versus \(\mathrm{Re}\) stay off those regimes
- Form, result, and plot temperatures follow the selected K or °C unit. A K↔°C
  switch rounds form temperatures to integers in the target unit; °C results and
  plots also show integer °C. Autoselected form temperatures are integers in
  the selected unit
- Pool and film boiling evaluate saturation properties at the pressure boiling
  point unless \(T_\mathrm{sat}\) is overridden. The bath temperature may stay
  below that boiling point

## 8. Out of this section

| Item | Where it goes |
|---|---|
| Kobasko nucleate-boiling duration \(\tau_{nb}\) | Quenching; [`HTC_05_TRANSIENT_NUCLEATE_DURATION.md`](../algorithms/heat-transfer-coefficient/HTC_05_TRANSIENT_NUCLEATE_DURATION.md) remains the algorithm note |
| Body heating and \(T(\mathbf{x},t)\) | [`BODY_HEATING.md`](BODY_HEATING.md) |
| Dirichlet / Robin stitching with piecewise \(h(T_s)\) | Quenching |
| Inverse HTC from a cooling curve | [`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md), quench engine |

## 9. Work breakdown

Implementation steps I1–I7 are in [`HTC_IMPROVEMENTS.md`](HTC_IMPROVEMENTS.md).
Review that plan before any HTC code change. Do not start quench or heating
work from this contract.

## 10. Open items

1. Salt-specific film-suppression concentrations need registered sources. Until
   then the hint reports “threshold unknown”.
2. Whether solution film boiling is ever offered below the threshold is a quench
   data question; the HTC section may keep refusing film boiling for solutions
   until a sourced model exists.
3. Ranking order is the form-selected key or Auto, then in-range keys best for
   the fluid, then out-of-range keys.
