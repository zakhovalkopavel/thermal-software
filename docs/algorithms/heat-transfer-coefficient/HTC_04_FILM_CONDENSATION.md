# Film condensation Nusselt number

**Status:** Implemented (hybrid water auto + overrides)  
**Sources:** Incropera §10.7–10.9 (`RefKey.Incropera`); Nusselt (1916); Kutateladze; Labuntsov

## Geometry

| `FlowGeometry` | Characteristic length | Auto correlation |
|---|---|---|
| `condensation_vertical_plate` | height `b` | by \(\mathrm{Re}_\delta\) (below) |
| `condensation_horizontal_tube` | diameter \(D = 2a\) | Nusselt tube |

### Vertical-plate auto (Incropera §10.8)

| \(\mathrm{Re}_\delta\) | Correlation | API name |
|---|---|---|
| \(\le 30\) | Nusselt laminar (§10.7) | `nusselt_condensation` |
| \(30 < \mathrm{Re}_\delta \le 1800\) | Kutateladze wavy | `kutateladze_condensation` |
| \(> 1800\), \(\mathrm{Pr}_l \ge 1\) | Labuntsov turbulent | `labuntsov_condensation` |

Optional: `nusselt_condensation_wave_free` — §10.8 rewrite \(\mathrm{Nu}^*=1.47\,\mathrm{Re}_\delta^{-1/3}\).

Retired: `chen_condensation` (invalid migration stub; not listed).

## Film properties

Hybrid resolution (`CondensationFilmService`):

1. Start from optional nested `condensation` overrides on `DimensionlessInputDto`.
2. Fill missing fields for water (`phase: liquid` + catalogue `water`, or `fluid` water/`H2O`):
   - Film temperature \(T_f = (T_\mathrm{sat}+T_w)/2\)
   - Liquid \(\rho_l,\mu_l,\lambda_l,C_{p,l}\) via liquid catalogue + `CompoundPropertyResolver`
   - Vapour \(\rho_v\) via gas `H2O` density at \((T_\mathrm{sat}, P)\)
   - \(h_{fg}(T_\mathrm{sat})\) via water PPDS-12 (`RefKey.VDI2010`) → mass-specific J/kg
3. Incomplete props → `BadRequest` (no silent Nu = 0)

\(T_\mathrm{sat}\) defaults to `T_fluid_K`; wall is `T_surface_K`; require \(T_\mathrm{sat} > T_w\).

## Formulas

Modified latent heat:

\[
h_{fg}' = h_{fg} + 0.68\,C_{p,l}\,\Delta T,\quad \Delta T = T_\mathrm{sat}-T_w
\]

### Classic Nusselt (§10.7 plate / §10.9 tube) — \(\mathrm{Nu}_L = hL/k\)

\[
\overline{\mathrm{Nu}}_L = 0.943\left[\frac{\rho_l(\rho_l-\rho_v)g\,h_{fg}'\,L^3}{\mu_l\,\lambda_l\,\Delta T}\right]^{1/4}
\]

Horizontal tube: coefficient \(0.725\) and \(D^3\).

### Modified film Nu* (§10.8) — \(\mathrm{Nu}^*=h(\nu_l^2/g)^{1/3}/k_l\)

\[
\mathrm{Re}_\delta = \frac{4\,\Gamma}{\mu_l}
\approx \frac{4\,\mathrm{Nu}_L\,\lambda_l\,\Delta T}{\mu_l\,h_{fg}'}
\quad\text{(bootstrap from laminar Nu)}
\]

| Regime | Formula |
|---|---|
| Wave-free | \(\mathrm{Nu}^*=1.47\,\mathrm{Re}_\delta^{-1/3}\) |
| Wavy (Kutateladze) | \(\mathrm{Nu}^*=\mathrm{Re}_\delta/(1.08\,\mathrm{Re}_\delta^{1.22}-5.2)\) |
| Turbulent (Labuntsov) | \(\mathrm{Nu}^*=\mathrm{Re}_\delta/\bigl[8750+58\,\mathrm{Pr}_l^{-1/2}(\mathrm{Re}_\delta^{0.75}-253)\bigr]\) |

API response uses length-based Nu so HTC stays \(\alpha=\mathrm{Nu}\,\lambda_l/L\):

\[
\mathrm{Nu}_L=\mathrm{Nu}^*\cdot\frac{L}{(\nu_l^2/g)^{1/3}}
\]
