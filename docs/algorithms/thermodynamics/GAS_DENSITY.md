# Gas density model selection

**Orchestrator:** `GasDensity` (`modules/thermodynamics/utils/density/gas-density.ts`)  
**Switch:** `GasDensitySwitch`  
**Refs:** [CoolProp], [Poling5]

Scope is gas / vapour mass density \(\rho(T,P)\). Liquid density stays on
liquid correlations. Companion transport selection:
[`CHAPMAN_ENSKOG_VISCOSITY.md`](./CHAPMAN_ENSKOG_VISCOSITY.md).

Helmholtz (CoolProp; water is IAPWS-95) is the reference equation of state.
The auto ladder targets \(|\Delta\rho|\) of about 0.5 % versus Helmholtz.

## Reduced state

\[
T_r = T/T_c,\qquad P_r = P/P_c.
\]

Mixtures use Kay rules
\(T_{c,m}=\sum y_i T_{c,i}\), \(P_{c,m}=\sum y_i P_{c,i}\).
Composition fluids such as air go through the mixture switch. A Helmholtz
request with a CoolProp key (`Air`) uses that pure-fluid EOS.

## Auto ladder

Inside the ideal-gas envelope use \(\rho = PM/(RT)\). Else, if the state is
inside the Peng–Robinson envelope and every species has \(T_c,P_c,\omega\),
use Peng–Robinson. Else use Helmholtz when every species has `coolpropKey`.
If Helmholtz is unavailable, Peng–Robinson remains the last equation of state
for non-water fluids. Otherwise throw.

| Step | Condition | Model |
|------|-----------|--------|
| 1 | \(P_r \le P_{r,\mathrm{id}}(T_r)\) | Ideal gas |
| 2 | \(P_r \le P_{r,\mathrm{PR}}(T_r)\), not pure water | Peng–Robinson |
| 3 | CoolProp keys present | Helmholtz |
| — | No EOS data | **Throw** |

Pure water / steam: ideal gas inside the ideal envelope, otherwise IAPWS-95
Helmholtz. Peng–Robinson is never used for pure water.

Saturation vapour always uses Helmholtz. When `vaporPressure` is on the
compound, ideal gas and Peng–Robinson also require
\(T \ge T_{\mathrm{sat}}(P)+20\,\mathrm{K}\). Registry gas compounds omit that
bucket; boiling and condensation callers request Helmholtz at \(T_{\mathrm{sat}}\).

## Ideal-gas envelope \(P_{r,\mathrm{id}}(T_r)\)

Constants: `GAS_DENSITY_SWITCH` (`constants/gas-density-switch.constants.ts`).

| \(T_r\) | Max \(P_r\) |
|---------|-------------|
| \(\ge 1.8\) | 0.10 |
| \(1.3 \le T_r < 1.8\) | 0.03 |
| \(1.0 \le T_r < 1.3\) | 0.015 |
| \(0.80 \le T_r < 1.0\) | 0.006 |
| \(0.75 \le T_r < 0.80\) | 0.005 |
| \(T_r < 0.75\) | 0 (ideal gas refused) |

## Peng–Robinson envelope \(P_{r,\mathrm{PR}}(T_r)\)

| \(T_r\) | Max \(P_r\) |
|---------|-------------|
| \(\ge 1.3\) | 0.15 |
| \(1.0 \le T_r < 1.3\) | 0.08 |
| \(0.80 \le T_r < 1.0\) | 0.03 |
| \(0.70 \le T_r < 0.80\) | 0.01 |
| \(T_r < 0.70\) | 0 (Helmholtz if available) |

## Missing criticals

If \(T_c\) or \(P_c\) is missing, ideal gas is allowed only when
\(P \le 1.5\times 10^5\,\mathrm{Pa}\) and \(T \ge 400\,\mathrm{K}\).

## Override

`densityModel`: `auto` (default) | `ideal` | `pengRobinson` | `helmholtz`.
Forced ideal gas is allowed only inside the ideal-gas envelope (and the
superheat gate when \(P_{\mathrm{sat}}\) is available). Forced Peng–Robinson
is refused for pure water. Forced Helmholtz requires a CoolProp key.

On `POST /thermodynamics/fluid/density` the field lives on `FluidBaseInputDto`.

## Measured error versus Helmholtz

933 pure-fluid points on the process-gas grid: mean \(|\varepsilon|\) 0.068 %,
max 0.416 % (steam 500 K, 1 atm, ideal gas). No point exceeded 0.5 %.
Air and smoke at 1 atm stay within about 0.04 %.

## Peng–Robinson details

Pure and mixture (\(k_{ij}=0\)) **vapor** root of the compressibility cubic
(largest real \(Z\)). Subcritical isotherms can have three real roots; a single
Brent solve can converge to the liquid-like root (seen for high-\(T_c\) salts
such as KCl at 1 atm). The implementation scans segmented brackets and keeps
\(\max Z\).

Needs `criticalTemperature`, `criticalPressure`, `acentricFactor` on
`CompoundValue`. Constants: `peng-robinson.constants.ts`.

`PengRobinson.assertIdealGasAllowed` still uses the older
`IDEAL_GAS_DENSITY_LIMITS` \(P_r\le 0.1\) gate. Auto density uses
`GAS_DENSITY_SWITCH`.

## Helmholtz details

See [`HELMHOLTZ_DENSITY.md`](./HELMHOLTZ_DENSITY.md). Missing CoolProp
**binary pairs** still use Helmholtz with default BIPs. Missing CoolProp
**fluids** never invent \(\alpha^r\). Helmholtz keeps the vapour / gas root
when a subcritical isotherm has several density roots.
