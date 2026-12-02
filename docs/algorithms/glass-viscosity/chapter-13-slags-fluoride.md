# Chapter 13: Slag and Fluoride Melt Viscosity

**Part III: Extended Systems**

---

## Scope

This chapter covers viscosity calculation for **molten slags and fluoride-bearing melts** above the liquidus temperature. These systems are fundamentally different from silicate glasses:

- No glass transition — they are fully liquid above liquidus
- No VTF curve — there are no softening, annealing or strain points
- No fixed-point concept applies
- Physical state must be verified (above liquidus) before viscosity is meaningful
- Safety limits and "out of range" handling differ from the glass pipeline entirely

---

## Model Selection Logic (implementation notes)

The implemented service applies a conservative ordering to model selection so that compositions that are fluoride-dominant are rejected before any slag model is attempted. The rationale and routing are:

1. If the composition is `total fluorides > 20 wt%` AND `SiO₂ < 30 wt%` the composition is **fluoride-dominant** (ZBLAN-like), and **no published regression applicable** — return `NOT_SUPPORTED`.
2. Otherwise check for slag signatures (high CaO/low SiO₂, high FeO, or CaO+Al₂O₃ high with low SiO₂). If a slag is detected, choose between Iida and Nakamoto according to CaF₂ mole fraction.

```
Input composition
        │
        ▼
Total fluorides > 20 wt% AND SiO₂ < 30 wt%?
  └─ YES ──► NOT_SUPPORTED (fluoride-dominant; no reliable regression)
  └─ NO  ──► Slag detection? (CaO > 20 & SiO₂ < 50) OR (FeO > 10) OR (CaO+Al₂O₃ > 60 & SiO₂ < 45)
             ├─ YES ──► Compute CaF₂ (mole%) and route:
             │          • CaF₂ > 8 mol% → NAKAMOTO_2007 (preferred for high-fluoride slags)
             │          • CaF₂ ≥ 5 mol% → IIDA primary + NAKAMOTO_2007 available as secondary
             │          • CaF₂ < 5 mol% → IIDA primary (Nakamoto not applicable)
             └─ NO  ──► Not a slag — follow silicate glass path (Fluegel/Lakatos)
```

### Rationale and numeric thresholds

- `IIDA` (Iida & Guthrie 1988) is targeted at industrial CaO–SiO₂–Al₂O₃ slags. In our implementation we treat CaF₂ up to **8 mol%** (IIDA_MODEL.CaF2_max_mol = 0.08) as within Iida range.
- `NAKAMOTO_2007` is a fluoride-specialised slag model. Nakamoto is most appropriate when CaF₂ is substantial: we only consider Nakamoto as available when CaF₂ ≥ **5 mol%** (NAKAMOTO_2007.CaF2_min_mol = 0.05). When CaF₂ exceeds Iida's upper bound (≈8 mol%) Nakamoto is preferred.
- The `pure-fluoride` test is intentionally executed before slag detection so that fluoride-dominant melts (no SiO₂ backbone) are rejected regardless of the presence of CaO.

### Liquidus and safety

Before any slag viscosity calculation the liquidus temperature must be estimated (Mills/NPL). If the requested temperature is below the liquidus the result is `UNDEFINED — BELOW_LIQUIDUS` and no viscosity is returned. See the `MILLS_LIQUIDUS` coefficients and the implementation in `viscosity-parameters.ts` for details.

---

## Implementation notes (where to look in code)

- Slag detection & routing: `backend/src/modules/refractory/services/composition/glass-viscosity.service.ts`
- Iida implementation: `backend/src/modules/refractory/utils/glass-viscosity-iida.ts` (`GlassViscosityIida`)
- Nakamoto implementation: `backend/src/modules/refractory/data/viscosity-parameters.data.ts` (`NAKAMOTO_2007` α tables) and `utils/glass-viscosity-nakamoto.ts` (`GlassViscosityNakamoto`)
- Liquidus estimation (Mills): `MILLS_LIQUIDUS` in `viscosity-parameters.data.ts`

---

## Known limitations

- Nakamoto and Iida cover slags above the liquidus only; they are not designed for glassy states.
- Fluoride volatilisation at T > ~1700°C can change composition in real furnaces; apply caution when using high-T predictions.

---

Return to: [Index](./INDEX.md)

---

## Liquidus Temperature Estimation (Mills / NPL)

Before any viscosity calculation the liquidus temperature **must** be estimated. If the slag is below its liquidus, viscosity is undefined (or at best "apparent" with solid fraction corrections).

### Formula

```
T_liq [°C] = 1225 + Σ (k_i · W_i)
```

Where `W_i` is the mass percentage of component i.

### Coefficients

| Component | k_i (°C / wt%) |
|-----------|---------------|
| SiO₂      | +1.85 |
| Al₂O₃     | +0.55 |
| TiO₂      | −1.10 |
| ZrO₂      | +2.40 |
| CaO       | −1.15 |
| MgO       | −2.20 |
| FeO       | −1.40 |
| MnO       | −1.25 |
| Na₂O      | −7.50 |
| K₂O       | −6.80 |
| Li₂O      | −12.40 |
| CaF₂      | −4.85 |
| B₂O₃      | −3.50 |

**Source:** Mills, K. C. (2011). *Estimating the Physical Properties of Slags.* SAIMM.

### Validity

- Optimised for CaO-SiO₂ based slags with Al₂O₃ ≤ 20% and CaF₂ ≤ 15%
- Typical error: ±50°C vs FactSage thermodynamic equilibrium
- If CaO/SiO₂ basicity ratio > 1.5, apply the dicalcium silicate correction:
  `T_liq += 0.1 · (B_ratio − 1.5) · 100`  where `B_ratio = W_CaO / W_SiO₂`
- Above 1600°C accuracy drops due to fluoride volatilisation

### Safety Zones

| Zone | Condition | Action |
|------|-----------|--------|
| Safe | T > T_liq + 50 K | Return model viscosity |
| Near-liquidus | T_liq < T ≤ T_liq + 50 K | Return viscosity with `NEAR_LIQUIDUS` warning |
| Below liquidus | T ≤ T_liq | Return `UNDEFINED — BELOW_LIQUIDUS`; do not calculate |

---

## Model A: Iida Viscosity Model

### Source

- Iida, T., & Guthrie, R. I. L. (1988). *The Physical Properties of Liquid Metals.* Oxford University Press.
- Mills, K. C. (2011). *Estimating the Physical Properties of Slags.* SAIMM.
- Allibert, M. & VDEh (1995). *Slag Atlas* (2nd Ed.). Verlag Stahleisen GmbH.

### Valid Range

- Temperature: 1300–1800°C
- Composition: industrial mixed slags (BF, BOF, LF), mould fluxes with CaF₂ ≤ 8% molar
- Not suitable for CaF₂ > 8 mol% — use Nakamoto in that case

### Formula

```
η = A · η₀ · exp(E / B_i*)
```

Where:
- `A = 1.031 × 10⁻³`  (converts to Pa·s)
- `η₀` = ideal (additive) viscosity of the mixture
- `B_i*` = Modified Basicity Index
- `E` = activation energy term (function of `B_i*`)

### Ideal Viscosity η₀

```
η₀ = Σ (η₀ᵢ · Xᵢ)
```

Where `Xᵢ` is the mole fraction and:

```
η₀ᵢ = 1.8×10⁻⁷ · √(Mᵢ · Tmᵢ) / Vmᵢ^(2/3) · exp(Hᵢ / RT)
```

**Pure component constants (verified from Slag Atlas / Iida & Guthrie 1988):**

| Oxide | Mᵢ (g/mol) | Tmᵢ (K) | Vmᵢ (×10⁻⁶ m³/mol) | Hᵢ (J/mol) |
|-------|-----------|---------|---------------------|------------|
| SiO₂  | 60.08  | 1996 | 27.2 | 51100 |
| Al₂O₃ | 101.96 | 2327 | 28.3 | 47800 |
| CaO   | 56.08  | 2886 | 16.5 | 33900 |
| MgO   | 40.30  | 3105 | 11.5 | 32200 |
| FeO   | 71.85  | 1644 | 14.5 | 24300 |
| MnO   | 70.94  | 2115 | 15.6 | 30500 |
| CaF₂  | 78.08  | 1691 | 24.5 | 29700 |
| Na₂O  | 61.98  | 1405 | 27.3 | 19500 |
| Li₂O  | 29.88  | 1711 | 13.9 | 25000 |

### Basicity Index B_i* (Modified)

**Step 1 — Simple Basicity Index:**
```
B_i = Σ(α_basic · W_i) / Σ(α_acid · W_j)
```

**Step 2 — Dynamic Al₂O₃ coefficient:**
```
α_Al₂O₃ = 0.13 · B_i² − 0.38 · B_i + 0.53
```

**Step 3 — Modified Basicity Index:**
```
B_i* = Σ(α_basic · W_i) / [Σ(α_acid · W_j) + α_Al₂O₃ · W_Al₂O₃]
```

**Interaction coefficients α:**

| Component | α | Type |
|-----------|---|------|
| SiO₂  | 1.00 | Acid (reference) |
| TiO₂  | 0.65 | Acid |
| ZrO₂  | 0.40 | Acid |
| CaO   | 1.53 | Basic |
| MgO   | 1.51 | Basic |
| K₂O   | 1.94 | Basic |
| Na₂O  | 1.94 | Basic |
| Li₂O  | 2.15 | Basic |
| FeO   | 1.00 | Basic |
| MnO   | 1.00 | Basic |
| CaF₂  | 1.20 | Basic |
| Al₂O₃ | dynamic | Amphoteric |

### Activation Energy E

```
E = 10.29 / (B_i* + 0.31)² + 1.13
```

---

## Model B: Nakamoto Structural Viscosity Model (2007 / 2009)

### Provenance note (important)

An earlier draft in this repo documented a **different** formula
`η = A·T·exp(Σ eᵢ Xᵢ / RT)` with `ln(A) = −20.5 + 0.025 M_avg` and an additive `eᵢ`
table, citing a **non-existent** ISIJ Int. **47(11):1583–1590** paper. That form does
**not** appear in the real Nakamoto / Tanaka ISIJ papers and must not be used.

The verified sources (PDFs under `tmp/sources/`; Surya OCR under
`tmp/reports/python/nakamoto-2007/ocr/` and `…/nakamoto-2009/ocr/`) are:

### Source

- **Nakamoto, M.; Miyabayashi, Y.; Holappa, L.; Tanaka, T.** (2007).
  “A Model for Estimating Viscosities of Aluminosilicate Melts Containing Alkali Oxides.”
  *ISIJ International*, **47(10), 1409–1415**. (`RefKey.Nakamoto2007`)
  — oxide / alkali structural α model (no CaF₂).
- **Nakamoto, M.; Tanaka, T.; et al.** (2009).
  “A Model for Estimating the Viscosity of Molten Aluminosilicate Containing CaF₂.”
  *ISIJ International*, **49(3), 343–348**. (`RefKey.Nakamoto2009`)
  — same Arrhenius / α framework with O–Ca–F “severance” terms; requires **X(CaO) ≥ X(CaF₂)**.

API key remains `NAKAMOTO_2007` for compatibility; the implemented physics is the
**2007 structural model**, with the **2009 CaF₂ extension** when CaF₂ is present.

### Valid Range

- **Temperature (from 2007 Table 1 fit data):** **1100–2100 °C** (1373–2373 K envelope across
  binary/ternary subsystems). Subsystem fits are narrower (e.g. SiO₂–FeO only to ~1450 °C;
  SiO₂–Al₂O₃ from ~1700 °C). Outside 1100–2100 °C → `OUT_OF_RANGE` warning.
- Best for: aluminosilicate melts with alkalis / alkaline earths; CaF₂-bearing mould fluxes
  when **CaO ≥ CaF₂** (mole) after fluoride remapping
- Components treated after remap: SiO₂, Al₂O₃, CaO, MgO, FeO, K₂O, Na₂O, CaF₂
- Upper caution: above ~1700 °C fluoride volatilisation may change composition in practice
- Not for glasses below liquidus; not for fluoride-dominant melts without a silicate network

### Fluoride remapping (NaF, KF, … → CaF₂ + free oxide)

Nakamoto 2009 is formulated in **CaF₂** and free oxides (O–Ca–F severance). Other fluorides
in the input are rewritten on a molar exchange basis that consumes free CaO:

| Source | Exchange (per 1 mol source) |
|--------|-----------------------------|
| CaF₂ | unchanged |
| NaF | ½ CaO → ½ Na₂O + ½ CaF₂ |
| KF | ½ CaO → ½ K₂O + ½ CaF₂ |
| LiF | ½ CaO → ½ Li₂O + ½ CaF₂ (Li₂O then dropped — not in α table) |
| MgF₂ | 1 CaO → 1 MgO + 1 CaF₂ |
| AlF₃ | 1½ CaO → ½ Al₂O₃ + 1½ CaF₂ |
| F (elemental) | ½ CaO → ½ CaF₂ |

If free CaO is insufficient for the full exchange, convert proportionally and warn about residual
fluoride. Model selection uses the **CaF₂-equivalent** mole fraction (all F counted as CaF₂)
for the Iida / Nakamoto routing thresholds.

### Formula

```
η = A · exp(E_V / R T)          (Pa·s)
E_V = E / (1 + Σ_i α_i · N_(NBO+FO)_i + Σ_j α_(j in Al) · N_(Al-BO)_j)
```

Where:

- `A = 4.80×10⁻⁸` Pa·s (constant; **not** composition-dependent)
- `E = 5.21×10⁵` J — activation energy of pure SiO₂
- `T` in kelvin; `R` = gas constant
- `N_(NBO+FO)_i` — Susa-style fraction of non-bridging + free oxygen associated with oxide `i`
- `N_(Al-BO)_j` — fraction of bridging oxygen in Al tetrahedra charge-compensated by cation `j`
- `α_i`, `α_(j in Al)` — fitted bond-weakness parameters (Table below)

> OCR caveat: Surya sometimes inserts a spurious √ over the α·N sum in Eq. (2)/(4).
> The printed denominator is **linear** in the α-weighted fractions (confirmed against the
> PDF text layer / layout). Do **not** take a square root.

### Model parameters α (Nakamoto 2007 Table 2 = Nakamoto 2009 Table 1)

| (MₓOᵧ)ᵢ | αᵢ | Charge-compensating j | α_(j in Al) |
|---------|-----|------------------------|-------------|
| CaO | 4.00 | Ca²⁺ | 1.46 |
| MgO | 3.43 | Mg²⁺ | 1.56 |
| FeO | 6.05 | Fe²⁺ | 3.15 |
| K₂O | 6.25 | K⁺ | **−0.69** |
| Na₂O | 7.35 | Na⁺ | 0.27 |
| Al₂O₃ | 1.14 | — | — |
| CaF₂ | **10.8** | — (2009 only; α_CaF₂ / α_CaO = 2.7) | — |

Larger α lowers viscosity. Negative α_(K in Al) means K⁺-compensated Al–BO **raises** E_V
relative to the unmodified network (paper discussion of K₂O vs Na₂O quaternary behaviour).

### Oxygen fractions without CaF₂ (Nakamoto 2007)

Mole fractions: `a = X_SiO₂`, `bᵢ = X_(MₓOᵧ)ᵢ`, `c = X_Al₂O₃`, with `a + Σ bᵢ + c = 1`.
Basic oxides `i` ∈ {CaO, MgO, FeO, K₂O, Na₂O}. Denominator oxygen-bond total uses
`n_Total-O / 2 = 2a + Σ bᵢ + 3c` (i.e. fractions below already divide by that).

| Case | Condition | N_(Al-BO) | N_(NBO+FO) |
|------|-----------|-----------|------------|
| Binary SiO₂–basic | `a + bᵢ = 1` | 0 | `bᵢ / (2a + bᵢ)` |
| Binary SiO₂–Al₂O₃ | `a + c = 1` | 0 | `3c / (2a + 3c)` (Al₂O₃ as modifier; α = α_Al₂O₃) |
| Ternary, basic-rich | `bᵢ > c` | `4c / (2a + bᵢ + 3c)` | `(bᵢ − c) / (2a + bᵢ + 3c)` |
| Ternary, Al-rich | `bᵢ < c` | `4bᵢ / (2a + bᵢ + 3c)` | `3(c − bᵢ) / (2a + bᵢ + 3c)` (excess Al as NBO; α = α_Al₂O₃) |
| Multi, basic-rich | `Σ bᵢ > c` | `4c (bⱼ/Σ bᵢ) / (2a + Σ bᵢ + 3c)` per cation j | `{bᵢ − c (bᵢ/Σ bᵢ)} / (2a + Σ bᵢ + 3c)` per basic i |
| Multi, Al-rich | `Σ bᵢ < c` | `4bᵢ / (2a + Σ bᵢ + 3c)` per basic i | `3(c − Σ bᵢ) / (2a + Σ bᵢ + 3c)` (one Al NBO term) |

### Oxygen fractions with CaF₂ (Nakamoto 2009)

Applicable only when **`d ≥ e`** (`d = X_CaO`, `e = X_CaF₂`). Other basics
`bᵢ ∈ {MgO, FeO, K₂O, Na₂O}`; `a + Σ bᵢ + c + d + e = 1`.
Denom = `2a + Σ bᵢ + 3c + d`.

CaF₂ contributes an O–Ca–F severance term and **reduces** effective Ca available for
NBO / Al charge compensation by `e`:

```
N_(NBO+FO)_CaF₂ = e / Denom                         · α_CaF₂
N_(Al-BO)_j     = 4c · (bⱼ / (Σ bᵢ + d)) / Denom     · α_(j in Al)   (j = Mg²⁺, Fe²⁺, K⁺, Na⁺)
N_(Al-BO)_Ca    = 4c · ((d − e) / (Σ bᵢ + d)) / Denom · α_(Ca in Al)
N_(NBO+FO)_i    = {bᵢ − c · (bᵢ / (Σ bᵢ + d))} / Denom · αᵢ          (i = MgO, FeO, K₂O, Na₂O)
N_(NBO+FO)_CaO  = {(d − e) − c · ((d − e) / (Σ bᵢ + d))} / Denom · α_CaO
```

**Implementation note on charge-share denominator:** the 2009 Al–BO equations clearly use
`(Σ bᵢ + d)`. Some OCR lines of the NBO equations omit `+ d` inside the `c·(…)` share.
This project uses **`(Σ bᵢ + d)`** for both Al–BO and NBO shares so that the Ca / other-basic
partition is consistent with Eqs. (4)–(5). If `Σ bᵢ + (d − e) < c` (Al-rich with fluoride),
fall back to the 2007 Al-rich branching with denom extended by `+ d` and keep the CaF₂ NBO term.

If `X_CaF₂ > X_CaO`, the 2009 model is **out of range** — warn and do not extrapolate;
prefer Iida only when CaF₂ is still within its own limit, otherwise `NOT_SUPPORTED` / warning.

---

## Operational Constraints and Safety Limits for Slags

**These constraints are fundamentally different from the glass pipeline.**

### Temperature Boundaries

| Limit | Condition | Result |
|-------|-----------|--------|
| Below liquidus | T ≤ T_liq | `UNDEFINED` — do not calculate |
| Near liquidus | T_liq < T ≤ T_liq + 50 K | Calculate + `NEAR_LIQUIDUS` warning |
| Iida max | T > 1800°C | `OUT_OF_RANGE` warning (Iida) |
| Nakamoto max | T > 2100°C | `OUT_OF_RANGE` warning (Nakamoto; 2007 Table 1 envelope) |
| Fluoride volatilisation | T > 1700°C with CaF₂ present | `FLUORIDE_VOLATILISATION` warning |

### Inverse Calculation (Temperature from Target Viscosity)

For slags there is **no closed-form inverse**. Numerical bisection is used on [T_liq + 50, T_max].

- If target viscosity > η(T_liq + 50 K): result is `UNDEFINED` — slag would be too viscous (near solidification)
- If target viscosity < η(T_max): result is `UNDEFINED` — outside model physics
- In both cases do NOT extrapolate; return an explicit out-of-range error

### No Extrapolation Policy

> Viscosity calculations for slags must not be performed outside the temperature and composition ranges stated above. Linear or polynomial approximation beyond these bounds is prohibited.

---

## Output Structure for Slag Calculations

```typescript
interface SlagViscosityResult {
  viscosity_Pas: number;
  logViscosity_Pas: number;
  temperature_C: number;
  liquidusTemperature_C: number;
  thermalState: 'ABOVE_LIQUIDUS' | 'NEAR_LIQUIDUS' | 'BELOW_LIQUIDUS';
  model: 'IIDA' | 'NAKAMOTO_2007';
  modelRef: string;
  warnings: string[];
  // Iida-specific
  B_i_simple?: number;
  B_i_star?: number;
  E_activation?: number;
  // Nakamoto-specific (structural α model)
  E_V_J_mol?: number;       // activation energy E_V
  alphaWeightedSum?: number; // Σ α_i N_(NBO+FO)_i + Σ α_j N_(Al-BO)_j
  A?: number;               // 4.80e-8 Pa·s
}
```

Legacy fields `E_total_J_mol` / `lnA` / `M_avg` belonged to the discarded additive-`eᵢ`
draft and must not be reintroduced.

---

## Comparison: Iida vs Nakamoto

| Feature | Iida Model | Nakamoto 2007 / 2009 |
|---------|-----------|----------------------|
| Primary logic | Modified Basicity Index (B_i*) | Structural α / NBO–FO / Al–BO activation energy |
| Pre-factor | `A · η₀` with composition-dependent η₀ | Fixed `A = 4.80×10⁻⁸` Pa·s |
| CaF₂ treatment | Strong basic modifier (α = 1.20) | O–Ca–F severance (α_CaF₂ = 10.8); needs CaO ≥ CaF₂ |
| Best CaF₂ range | 0–8 mol% | Prefer when CaF₂ ≳ 5–8 mol% and CaO ≥ CaF₂ |
| Al₂O₃ treatment | Dynamic α based on basicity | Network former when basics suffice; else modifier (α_Al₂O₃ = 1.14) |
| Temperature range | 1300–1800°C | 1100–2100°C (2007 Table 1 envelope) |
| Near-liquidus accuracy | Moderate | Good for fitted aluminosilicate / CaF₂ systems |
| High-temp stability | Excellent | Good (watch fluoride volatilisation) |

---

**Next:** [Chapter 14 — Implementation State](./chapter-14-implementation-state.md)

