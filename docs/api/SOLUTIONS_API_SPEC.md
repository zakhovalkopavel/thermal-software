# Solutions API Specification

**Base path:** `/api/v1/solutions`  
**Controller:** `SolutionsController` (`backend/src/modules/solutions/`)  
**Swagger UI:** `http://localhost/api/docs`  
**Tag:** `solutions`

Aqueous electrolyte properties are a separate API from heat-treatment catalog / gaps
(`/api/v1/heat-treatment/...`). Algorithms:
[`SOLUTION_PROPERTIES.md`](../algorithms/SOLUTION_PROPERTIES.md).

---

## Endpoints Overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/salts` | Salts covered by a method, a measured property, or a confirmed diagram |
| POST | `/properties` | Bundle: a_w, γ±, boiling, saturation, transport |
| POST | `/properties/mixture` | Two or more salts: measurements, else Laliberté ρ/η/cp and Magomedov/Mohamad λ |
| POST | `/properties/density` | ρ; optional `model`; ranked default |
| POST | `/properties/viscosity` | η; optional `model` |
| POST | `/properties/thermal-conductivity` | λ; optional `model` |
| POST | `/properties/heat-capacity` | \(c_p\); optional `model` |
| POST | `/properties/surface-tension` | σ; optional `model` |
| POST | `/properties/water-activity` | \(a_w\); optional `model` |
| POST | `/properties/mean-ionic-activity-coefficient` | γ± |
| POST | `/properties/report` | Coverage table under `tmp/reports/solutions/` |
| POST | `/properties/sweep` | Single-salt property grid versus temperature or mass fraction |
| POST | `/htc` | Natural-convection HTC for one solution; optional comparison |
| POST | `/htc/sweep` | Solution HTC grid versus bath temperature, mass fraction, or wall temperature |

---

## Request body

Bundle and per-property calls share:

| Field | Meaning |
|---|---|
| `solute` | Conventional formula (`NaCl`, `CaCl2`, …) |
| `massFraction` | Salt mass fraction \(0 \le \xi < 1\) |
| `temperatureK` | Temperature [K]. The Solutions page accepts °C or K and converts to kelvin before the call. |
| `pressurePa` | Absolute pressure [Pa] |
| `model` | Optional. Per-property calls only. Force a model id (`laliberte-2009`, `conde-2014`, …). Unavailable → **HTTP 400**. Omitted → ranked default in `SOLUTION_PROPERTY_MODELS`. |

Every property field is always an object. A refused property has `flag: refused`
and `value: null`. There is no guessed value outside a registered range.
When `model` is omitted and a stored measurement matches the requested
temperature and mass fraction, that measured SI value is returned instead of
the correlation (`confidence: measured`). When the main `value` is not that
measurement, the object also carries `measuredNearby`: the single closest
stored measurement as `{ temperatureK, massFraction, value, unit, source }`,
or `null` when none exist. `measuredNearby` is omitted when `value` is
already measured.

---

## Bundle response

`POST /properties` returns `SolutionPropertyResultDto`: `waterActivity`,
`meanIonicActivityCoefficient`, `boilingTemperature`,
`freezeOutConcentration`, `saturationConcentration`, `boilingSaturation`,
`density`, `viscosity`, `thermalConductivity`, `heatCapacity`,
`surfaceTension`, `liquidTmin_K`, and `liquidTmax_K`. The last two are the
homogeneous-liquid temperature span at the stated salt, mass fraction and
pressure. Transport fields use the same ranked multi-model evaluation
as the per-property routes. Activity and transport are evaluated only inside
the homogeneous liquid window. `freezeOutConcentration` is the ice-limb limit;
`saturationConcentration` is salt solubility. MgCl₂ freeze-out stays refused
until the confirmed ice limb is repaired. Above the ice axis, γ± and transport
still use the salt-saturation window. The page shows the state temperature,
boiling temperature, and temperature-axis plot in the unit selected on the
form.

---

## Per-property response

`SolutionSinglePropertyResultDto`: echo of the state, `property`, selected
`model`, `availableModels`, and `result` (`PropertyPredictionDto`).
`result.value` is a number or `null`. When `result.value` is not measured,
`result.measuredNearby` is one closest measurement object, or `null`.

---

## Salt catalogue

`GET /salts` returns `SolutionSaltSummaryDto[]`: `formula`, `name`,
`hasMeasured`, `models`, `properties`. A salt is listed only when
solution-data has a method coefficient set or a measured property for that
formula, or a confirmed calculation-ready aqueous-phase diagram. The full
compound catalogue is not the picker source. Mixtures, acids, and non-salt
solutes are omitted.

---

## Mixture request

`POST /properties/mixture` body: `components` (`[{ solute, massFraction }]`,
at least two distinct catalogue salts), `temperatureK`, `pressurePa`. Salt
mass fractions must sum to less than 1. A stored mixture measurement is
returned when every component mass percent and the temperature match.
Otherwise density, viscosity, and heat capacity use the Laliberté 2009
mixture rules when every salt has coefficients. Thermal conductivity uses
Magomedov 1998, or Mohamad 2022 when Magomedov does not cover every salt.
Activity, boiling, saturation, and surface tension are refused unless a
matching measurement exists.

## Sweep

`POST /properties/sweep` body: `solute`, `pressurePa`, `axis` (`temperature` or
`massFraction`), the fixed coordinate, `from`, `to`, `pointCount` (2–100).
Each `points[]` entry uses the single-state correlation path, even when a
stored measurement matches that state. Points outside the homogeneous window
are refused. `measured` carries the stored measurements that match the fixed
coordinate and lie on the requested axis range, grouped by property. The
response also carries boiling, freeze-out, saturation, and boiling-saturation
limits.

## Solution HTC

`POST /htc` takes one salt, mass fraction, bath temperature, pressure, surface
temperature, geometry, and dimensions. Optional `surface`, `T_initial_K` and
`partRadius_m` feed Kobasko \(T_\mathrm{I}\). Velocity is 0. Gravity defaults to
`PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2`. β comes from a central difference of
density. Optional `comparison` overlays a second solution.
Optional `preferredCorrelation`, `compareAll` and `compareKeys` select and
compare natural-convection Nusselt correlations the same way as
`POST /thermodynamics/dimensionless`. The pack returns ranked `correlations[]`
and, when a comparison was requested, `allCorrelations`.
When the wall is above saturation and a printed Tolubinsky bubble row exists,
the response also carries nucleate α from \(Nu = 75 K^{0.7} Pr^{-0.2}\).
`endTemperatureK` on `SolutionNucleateBoilingService` then forms Kobasko
\(T_\mathrm{II}\) from that row, saturation properties and convective \(h\).
Liquid and vapour properties are taken on the saturation line at the solution
boiling temperature and the requested pressure.
When no bubble row matches and the salt is NaCl, \(\mathrm{Na}_2\mathrm{SO}_4\), or \(\mathrm{KNO}_3\)
inside the Jamialahmadi 2004 Table 1 concentration window, nucleate α is eq. (41), p. 741.
The implied heat flux from the wall superheat must also sit in \(10\)–\(350\,\mathrm{kW/m}^2\).
When that printed salt method does not apply, default pool boiling is Rohsenow
with solution saturation \(\rho_l\), \(\mu_l\), \(\lambda_l\), \(c_p\) and \(\sigma\),
water vapour density and latent heat, and water–copper polished \(C_{sf}=0.0128\).
Optional `regime`: `convection` reports natural-convection \(h\) only; `nucleate`
reports nucleate \(\alpha\) as \(h\). Film boiling and condensation are not offered
for solutions. The response includes `regimeHint`. When a printed Tolubinsky
bubble row exists, developed nucleate starts at Kobasko \(T_\mathrm{II}\);
otherwise the hint still uses the solution boiling point. The ceiling is
Kobasko \(T_\mathrm{I}\). Developed nucleate boiling uses that floor and
ceiling, cooler wall first. Self-regulated nucleate boiling uses the same
two walls. When \(T_\mathrm{II}\) is unnamed the lower limit is the solution
boiling point. The HTC solution form sends `surface`, `T_initial_K` and
`partRadius_m`. Omitted values take the HTC_03 defaults: \(850^\circ\mathrm{C}\),
stainless-steel \(\lambda\), and \(R=0.009\,\mathrm{m}\) unless a cylinder or
sphere supplies geometry \(a\). The CHF wall is not a self-regulated limit.
`regimeHint` then carries `nucleateMaximumTemperature_K` as \(T_\mathrm{I}\),
`criticalTemperature_K` as the Auto Rohsenow CHF wall, `q_crit_W_m2` and
`q_min_W_m2`. The salt film-suppression
threshold is unknown until a registered salt-specific source exists. Optional
`part` remains on the API for later quench use; the HTC calculator does not
send it and does not show Kobasko duration. The calculator results table does
not list nucleate \(\alpha\) as its own row.
`POST /htc/sweep` accepts `surface`, `T_initial_K` and `partRadius_m` with
the same meaning as `POST /htc`. `axis` is `temperature`, `massFraction` or
`surfaceTemperature`. The bath-temperature and mass-fraction axes keep the
property-sweep contract; those two axes require a fixed `T_surface_K`.
`surfaceTemperature` holds `massFraction` and `temperatureK` and takes the
wall from `from` and `to`. On that axis each point uses convection at or
below the solution boiling point and nucleate \(\alpha\) above it. A wall
above Kobasko \(T_\mathrm{I}\) is refused; film boiling is not offered.
When \(T_\mathrm{I}\) is unnamed the ceiling is the Auto Rohsenow CHF wall.
Each point carries `T_surface_K`. A refused comparison point does not drop
the primary series. After Calculate the HTC calculator plots \(h\) versus
concentration and \(h\) versus bath temperature, and redraws the temperature
axis when the form switches K or °C, with integer °C on that axis. Solution
HTC over T is left for a later update. The charts:
[`HTC_08_SOLUTION_HTC_CHARTS.md`](../algorithms/heat-transfer-coefficient/HTC_08_SOLUTION_HTC_CHARTS.md).
