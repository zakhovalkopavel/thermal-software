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

- `IIDA` (Iida et al. 2000 / Kekkonen 2012 literature form) is targeted at industrial
  CaO–SiO₂–Al₂O₃ (± Cr₂O₃, CaF₂, …) slags. CaF₂ up to **8 mol%**
  (`IIDA_MODEL.CaF2_max_mol = 0.08`) is within Iida range.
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

### Provenance note (important)

An earlier draft in this repo used a **shortcut** form with constant
`A = 1.031×10⁻³`, `E = 10.29/(B_i*+0.31)² + 1.13`, quadratic
`α_Al₂O₃ = 0.13 B_i² − 0.38 B_i + 0.53`, SiO₂ α = 1.00, and **no Cr₂O₃**.
That form is **replaced** by the literature Iida A(T)/E(T) + Bi* model below
(Iida et al. ISIJ Int. 40 (2000); summary in Kekkonen 2012; stainless check in Liu 2019).

Coefficient tables were digitised with **Modal Surya** (`page-ocr`) under
`tmp/reports/python/slag-viscosity-models/` (see `INVENTORY.md` + `coeffs/`).

### Source

- **Iida, T.; Sakai, H.; Kita, Y.; Shigeno, K.** (2000).
  “An Equation for Accurate Prediction of the Viscosities of Blast Furnace Type Slags
  from Chemical Composition.” *ISIJ International*, **40**, S110–S114. (`RefKey.Iida2000`)
- **Kekkonen, M.; Oghbasilasie, H.; Louhenkilpi, S.** (2012).
  *Viscosity models for molten slags.* Aalto University Science + Technology 12/2012.
  (`RefKey.Kekkonen2012`) — survey with Table 9 η₀ᵢ/αᵢ and A(T), E(T), α*_Al₂O₃.
- **Liu, Z.; Dekkers, R.; Blanpain, B.; Guo, M.** (2019).
  “Experimental Study on the Viscosity of Stainless Steelmaking Slags.”
  *ISIJ International*, **59**(3), 404–411. (`RefKey.Liu2019`) — eqs 4–10; stainless α* fit
  at 1600 °C only (optional variant, not the default).
- Cross-check: Kalicka et al. (2009) Archives of Metallurgy and Materials 54(1) — family
  fit for Al₂O₃–Cr₂O₃–CaO–CaF₂ (`RefKey.Kalicka2009`); **not** the general industrial default.
- Liquidus guard still: Mills, K. C. (2011). *Estimating the Physical Properties of Slags.* SAIMM.

### Valid Range

- Temperature: **1300–1800 °C** (above liquidus; Mills/NPL liquidus guard unchanged)
- Composition: industrial mixed oxide slags (BF/BOF/LF/EAF-type) including **Cr₂O₃**
- CaF₂ ≤ **8 mol%** — above that prefer Nakamoto 2007/2009
- Fully liquid only — solid-bearing / Herschel–Bulkley behaviour (Liu §4.2) is **out of scope**
- Not for glasses below liquidus (no ASTM fixed points)

### Formula

```
η [Pa·s] = A(T) · η₀ · exp(E(T) / Bi*)
```

```
A(T) = 1.029 − 2.078×10⁻³ T + 1.050×10⁻⁶ T²
E(T) = 28.46 − 2.0884×10⁻² T + 4.000×10⁻⁶ T²
```

`T` in **kelvin**. E’s linear coefficient is **2.0884×10⁻²** (Iida / Forsbacka / Liu 2019).
Kekkonen 2012 and Mills 2011 print `2.884×10⁻²` — treat as a typo (yields E ≪ 0 at ~1600 °C).

### Ideal viscosity η₀

```
η₀ = Σ (Xᵢ · η₀ᵢ(T))
η₀ᵢ [Pa·s] = 10⁻³ · Cᵢ · exp(Dᵢ / T)     # Table 9 Arrhenius is in mPa·s
```

Primary component pack (Kekkonen Table 9, Modal Surya page-0024; curated):

| Oxide | Role | Cᵢ (mPa·s) | Dᵢ (K) | αᵢ |
|-------|------|------------|--------|-----|
| SiO₂  | acid | 0.13170 | 5613.5 | 1.48 |
| ZrO₂  | acid | 0.21281 | 8943.8 | 0.08 |
| B₂O₃  | acid | 0.10772 | 1654.6 | 1.12 |
| P₂O₅  | acid | 0.11907 | 1995.1 | 1.23 |
| Al₂O₃ | amph. (η₀ only) | 0.14792 | 6679.5 | (see α*) |
| Fe₂O₃ | basic* | 0.17405 | 5069.3 | 0.08 |
| TiO₂  | acid/amph. | 0.17536 | 5975.6 | 0.36 |
| CaO   | basic | 0.13651 | 8664.4 | 1.53 |
| MgO   | basic | 0.14743 | 8393.1 | 1.51 |
| K₂O   | basic | 0.12787 | 2383.4 | 1.94 |
| Na₂O  | basic | 0.13621 | 3017.9 | 1.94 |
| Li₂O  | basic | 0.11400 | 5610.1 | 3.55 |
| MnO   | basic | 0.19612 | 5789.0 | 1.03 |
| FeO   | basic | 0.21163 | 4427.7 | 0.96 |
| Cr₂O₃ | basic* | 0.19708 | 7466.6 | 0.13 |
| CaF₂  | basic | 0.14025 | 4586.8 | 1.53 |
| BaO   | basic | 0.18891 | 6255.6 | 0.87 |
| PbO   | basic | 0.26535 | 2915.0 | 0.43 |

\*In Bi*, Fe₂O₃ and Cr₂O₃ sit in the **numerator** (treated as basic / network breakers in
the standard modified Iida model). Default α_Cr₂O₃ = **0.13**; Forsbacka’s 0.71 is a
documented optional stronger-basic alternative, not the default.

### Modified basicity Bi*

```
Bi  = Σ(αᵢ Wᵢ)_basic / Σ(αᵢ Wᵢ)_acid          # Al₂O₃, Fe₂O₃, Cr₂O₃ excluded here
α*_Al₂O₃ = a(T)·Bi + b(T)·W_Al₂O₃ + c(T)
Bi* = (Σ(αᵢ Wᵢ)_basic + α_Fe₂O₃ W_Fe₂O₃ + α_Cr₂O₃ W_Cr₂O₃)
    / (Σ(αᵢ Wᵢ)_acid  + α*_Al₂O₃ W_Al₂O₃)
```

`Wᵢ` = mass %. Continuous CMAS a,b,c (Iida; Kekkonen eqs 36–38), `T` in K:

```
a = 1.20×10⁻⁵ T² − 4.3552×10⁻² T + 41.16
b = 1.40×10⁻⁷ T² − 3.4944×10⁻⁴ T + 0.2062
c = −8.00×10⁻⁶ T² + 2.5568×10⁻² T − 22.16
```

Forsbacka discrete (a,b,c) at 1580–1750 °C and Liu stainless optimised
`(5.871, 1.1171, −13.481)` at **1600 °C only** are **family variants** — documented in
`tmp/reports/slag-viscosity-models/coeffs/`; **not** the production default.

### Survey models not selected this round

Kekkonen also fully specifies classic Urbain, Riboud, NPL, Ray–Pal (and partially KTH).
They remain **inventory-only** — see `tmp/reports/slag-viscosity-models/INVENTORY.md`.
Do not wire them into `ViscosityModel` / CMS until a dedicated plan adopts them.

---

## Model B: Nakamoto Structural Viscosity Model (2007 / 2009)

### Provenance note (important)

An earlier draft in this repo documented a **different** formula
`η = A·T·exp(Σ eᵢ Xᵢ / RT)` with `ln(A) = −20.5 + 0.025 M_avg` and an additive `eᵢ`
table, citing a **non-existent** ISIJ Int. **47(11):1583–1590** paper. That form does
**not** appear in the real Nakamoto / Tanaka ISIJ papers and must not be used.

The verified sources (PDFs and Surya OCR under
`tmp/sources/slag-viscosity/nakamoto/` with OCR under `OCR/nakamoto-2007/` and `OCR/nakamoto-2009/`) are:

### Source

- **Nakamoto, M.; Miyabayashi, Y.; Holappa, L.; Tanaka, T.** (2007).
  “A Model for Estimating Viscosities of Aluminosilicate Melts Containing Alkali Oxides.”
  *ISIJ International*, **47(10), 1409–1415**. (`RefKey.Nakamoto2007`)
  — oxide / alkali structural α model (no CaF₂).
- **Nakamoto, M.; Tanaka, T.; et al.** (2009).
  “A Model for Estimating the Viscosity of Molten Aluminosilicate Containing CaF₂.”
  *ISIJ International*, **49(3), 343–348**. (`RefKey.Nakamoto2009`)
  — same Arrhenius / α framework with O–Ca–F “severance” terms; requires **X(CaO) ≥ X(CaF₂)**.

Product name / CMS: **Nakamoto 2009** (extends 2007). API enum key remains
`NAKAMOTO_2007` for compatibility; physics is the **2009 CaF₂-capable** engine
(2007 oxygen-fraction rules when no CaF₂).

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

| (MₓOᵧ)ᵢ | αᵢ | Charge-compensating j | αⱼ (in Al) |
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
| Pre-factor | `A(T) · η₀(T)` (Table 9 Arrhenius η₀ᵢ) | Fixed `A = 4.80×10⁻⁸` Pa·s |
| CaF₂ treatment | Basic modifier (α = 1.53, Table 9) | O–Ca–F severance (α_CaF₂ = 10.8); needs CaO ≥ CaF₂ |
| Best CaF₂ range | 0–8 mol% | Prefer when CaF₂ ≳ 5–8 mol% and CaO ≥ CaF₂ |
| Al₂O₃ treatment | α*_Al₂O₃ = a Bi + b W + c (T-dependent a,b,c) | Network former when basics suffice; else modifier (α_Al₂O₃ = 1.14) |
| Temperature range | 1300–1800°C | 1100–2100°C (2007 Table 1 envelope) |
| Near-liquidus accuracy | Moderate | Good for fitted aluminosilicate / CaF₂ systems |
| High-temp stability | Excellent | Good (watch fluoride volatilisation) |

---

**Next:** [Chapter 14 — Implementation State](./chapter-14-implementation-state.md)

