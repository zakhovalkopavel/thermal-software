# Algorithms Documentation Index

**Last Updated:** May 2026
**Version:** 1.1

---

## Overview

Complete algorithmic documentation for the thermal-software calculation system.
Covers both the **Refractory module** (oxide composition calculations) and the
**Thermodynamics module** (gas-phase transport, heat transfer, radiation).

---

## 🔬 Thermodynamics Algorithms

These algorithms are implemented in `backend/src/modules/thermodynamics/` and
`backend/src/common/thermal/`. Full service method reference:
**[docs/services/THERMODYNAMICS_SERVICES.md](../services/THERMODYNAMICS_SERVICES.md)**  
Common library reference:
**[docs/services/COMMON_THERMAL_LIBRARY.md](../services/COMMON_THERMAL_LIBRARY.md)**

### Gas Thermophysical Properties

| Algorithm | Service | Formula / Model |
|-----------|---------|-----------------|
| **NASA-7 polynomial** | `GasPropertiesService` | \(C_p/R = a_1 + a_2 T + a_3 T^2 + a_4 T^3 + a_5 T^4\); two ranges at `Tswitch` |
| **NASA-9 polynomial** | `GasPropertiesService` | 9-coefficient, variable T ranges; preferred format |
| **DIPPR 107 (Aly–Lee)** | `GasPropertiesService` | \(c_1 + c_2[(c_3/T)/\sinh(c_3/T)]^2 + c_4[(c_5/T)/\cosh(c_5/T)]^2\) |
| **Viscosity (CoolProp / CE / Chung)** | `TransportService` | CoolProp η(T,ρ), dilute def/CE, mix Wilke/Chung — [COOLPROP_CHUNG_VISCOSITY.md](./thermodynamics/COOLPROP_CHUNG_VISCOSITY.md), [CHAPMAN_ENSKOG_VISCOSITY.md](./thermodynamics/CHAPMAN_ENSKOG_VISCOSITY.md) |
| **Eucken / mixture λ** | `TransportService` | Dilute Eucken after μ; mix HE/Chung — [MIXTURE_THERMAL_CONDUCTIVITY.md](./thermodynamics/MIXTURE_THERMAL_CONDUCTIVITY.md) |
| **Gas density** | `GasDensity` | Ideal gas → Peng–Robinson → Helmholtz from \(T_r,P_r\) — [GAS_DENSITY.md](./thermodynamics/GAS_DENSITY.md), [HELMHOLTZ_DENSITY.md](./thermodynamics/HELMHOLTZ_DENSITY.md) |
| **Decomposition Td (est.)** | Offline compound-data job + `CompoundDecomposition` | Experimental hard cap; Arrhenius/Stern/GC natives — [DECOMPOSITION_TEMPERATURE_ESTIMATION.md](./DECOMPOSITION_TEMPERATURE_ESTIMATION.md) |
| **Chapman–Enskog D** | `DiffusionService` | Poling `1.858e-3` atm form — [CHAPMAN_ENSKOG_VISCOSITY.md](./thermodynamics/CHAPMAN_ENSKOG_VISCOSITY.md) |
| **Mixture Cp** | `GasPropertiesService` | \(C_{p,\mathrm{mix}} = \sum_i x_i C_{p,i}(T)\) (mole fractions) |

### Dimensionless Numbers

| Number | Formula | Notes |
|--------|---------|-------|
| **Reynolds** | \(Re = \rho w L/\mu\) or \(w L/\nu\) | `DimensionlessNumbersService` |
| **Prandtl** | \(Pr = \mu C_p/\lambda\) | Fluid-only — no geometry |
| **Grashof** | \(Gr = g\beta\Delta T L^3/\nu^2\); \(\beta = 2/(T_h+T_c)\) | Ideal gas approximation |
| **Rayleigh** | \(Ra = Gr \cdot Pr\) | Natural convection driver |

### Nusselt Correlations

| Geometry | Regime | Correlation |
|----------|--------|-------------|
| Pipe (internal) | Forced, laminar (Re < 2300) | Sieder-Tate |
| Pipe (internal) | Forced, turbulent (Re > 10 000) | Dittus-Boelter |
| Pipe (internal) | Natural | Churchill-Chu (1975) |
| Flat plate | Forced | Average flat-plate |
| Sphere | Forced | Whitaker (1972) |
| Cylinder (external) | Forced | Churchill-Bernstein (1977) |
| Annulus | Forced | Dittus-Boelter with hydraulic diameter |

### Radiation

| Algorithm | Service | Source |
|-----------|---------|--------|
| **Gas emissivity (CO₂+H₂O)** | `RadiationService` | Hottel-Mikheev; [21] Mikheev 1977 |
| **Radiation HTC** | `RadiationService` | \(\alpha = \varepsilon\sigma(T_g^4 - T_w^4)/(T_g - T_w)\) |
| **Stefan-Boltzmann** | `RadiationService` | \(q = \varepsilon\sigma(T_h^4 - T_c^4)\) |
| **Linearised α_rad** | `RadiationService` | \(\alpha_{\mathrm{lin}} = \varepsilon\sigma(T_h^2 + T_c^2)(T_h + T_c)\) |

---

## Topic index

| Doc | Contents |
|-----|----------|
| [algorithms-refractory-and-thermal.md](./algorithms-refractory-and-thermal.md) | Refractory, thermal-distribution, HTC, recuperator/combustion index notes |
| [algorithms-component-effects-and-viscosity.md](./algorithms-component-effects-and-viscosity.md) | Component effects, mineral phases, refractoriness, glass viscosity |
| [algorithms-foundations-and-organization.md](./algorithms-foundations-and-organization.md) | Data structures, theory, validation, architecture, file tree, status |
| [SOLUTION_PROPERTIES.md](./SOLUTION_PROPERTIES.md) | Aqueous salt activity, boiling, saturation, transport |
| [AUTHOR_CHECKPOINT_TESTS.md](../AUTHOR_CHECKPOINT_TESTS.md) | Printed author results used to check stored coefficients |
| [LALIBERTE_DENSITY.md](./LALIBERTE_DENSITY.md) | Laliberté–Cooper 2004 apparent volume and solution density |
| [LALIBERTE_2009.md](./LALIBERTE_2009.md) | Laliberté 2009 density, viscosity, and heat capacity |
| [WANG_ANDERKO_THERMAL_CONDUCTIVITY.md](./WANG_ANDERKO_THERMAL_CONDUCTIVITY.md) | Wang–Anderko 2012 electrolyte and seawater thermal conductivity |
| [MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md](./MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md) | Magomedov 1998 binary and multicomponent aqueous thermal conductivity |
| [MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md](./MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md) | Mohamad–Jawad 2022 mineralized-water conductivity and viscosity |
| [LI_LU_2001_SURFACE_TENSION.md](./LI_LU_2001_SURFACE_TENSION.md) | Li & Lu 2001 aqueous electrolyte surface tension |
| [zemaitis/README.md](./zemaitis/README.md) | Zemaitis 1986 single-salt activity, water activity, solubility product |
| [heat-transfer-coefficient/MIKHEEV_EPSILON_L.md](./heat-transfer-coefficient/MIKHEEV_EPSILON_L.md) | Closed fit of Mikheev Table 3-1 thermal-entry factor \(\varepsilon_l\) |

