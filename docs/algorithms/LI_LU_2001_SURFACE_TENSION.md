# Li & Lu aqueous surface tension (2001)

Status: coefficients are
`shared/processed/solution/lilu2001/coefficients.json`
(`solution-surface-tension-model`, `LiLu2001`).
Model `lilu-2001` is available on the surface-tension property endpoint (needs
Zemaitis γ± → \(a_{\mathrm{MX}}\) and water σ).

Source: Z. Li and B. C.-Y. Lu, *Chem. Eng. Sci.* **56**, 2879–2888 (2001),
DOI 10.1016/S0009-2509(00)00525-X. Local file:
`tmp/sources/solutions/transport-models/Surface tension of aqueous electrolyte solutions (Li, Lu 2001).pdf`.
Received 27 April 2000; published 2001. `LiLu2001` is the reference key.
Numbers were read from the born-digital text layer and checked against the
page image for Table 1. The PDF is born-digital, so this file is not a Surya
transcription.

## What the model covers

Forty-five aqueous single electrolytes fitted at one temperature each
(Table 1), including NaCl, KCl, LiCl, CaCl₂, MgCl₂, NaOH, KOH, nitrates,
sulfates, and several acids. Correlation molality goes up to 36 mol/kg
(KNO₂). Overall Table 1 AAPD is 0.47. Twenty-three inorganic systems are
extrapolated in temperature with the same Γ∞ and K (Table 2 overall AAPD
0.91). Mixed electrolytes use Model 1 or Model 2 with no extra parameters
(Tables 3–5).

Of the quench registry, Table 1 includes NaCl, KCl, LiCl, CaCl₂, MgCl₂,
NaOH, NaNO₃, KNO₃, and Na₂CO₃ is absent. Carbonates are not in the table.

## Surface tension

Gibbs dividing surface with Γ_w = 0, Langmuir adsorption of electrolyte MX,
and electrolyte activity from the Pitzer equation. Pure-water surface tension
σ_w is an argument; this paper does not print a water equation. σ is stored
and returned in N/m (the paper prints mN/m).

Single electrolyte, equation (14):

\[
\sigma = \sigma_{\mathrm{w}} + R T\,\Gamma_{\mathrm{MX}}^{\infty}
  \ln\frac{1}{1 + K_{\mathrm{MX}} a_{\mathrm{MX}}}
\]

\(R\) is the gas constant, \(T\) in K, \(\Gamma^{\infty}\) in mol/m²,
\(K\) dimensionless, \(a_{\mathrm{MX}}\) the electrolyte activity. A negative
\(\Gamma^{\infty}\) raises σ with concentration; a positive value lowers it.

Activity for a single salt, equation (15):

\[
a_{\mathrm{MX}} = (\nu_{+})^{\nu_{+}}(\nu_{-})^{\nu_{-}}(\gamma_{\pm} m)^{\nu}
\]

with \(\nu = \nu_{+} + \nu_{-}\) and \(\gamma_{\pm}\) from the Pitzer equation
as written in (16)–(22). The authors use the modified Pitzer parameters of
Kim and Frederick (1988) at 25 °C. Those parameters are not printed in this
paper and are not stored in the coefficient file. `LiLuSurfaceTension` takes
\(a_{\mathrm{MX}}\) as an argument.

## Mixed electrolytes

Model 1, equation (25), independent adsorption:

\[
\sigma = \sigma_{\mathrm{w}} + R T \sum_i \Gamma_{i}^{\infty}
  \ln\frac{1}{1 + K_{i} a_{i}}
\]

Model 2, equation (29), competing adsorption:

\[
\sigma = \sigma_{\mathrm{w}} + R T \sum_i \Gamma_{i}^{\infty}
  \ln\left(1 - \frac{K_{i} a_{i}}{1 + \sum_{j} K_{j} a_{j}}\right)
\]

For one electrolyte both models reduce to (14). Table 3 mixed-salt overall
AAPD is 1.69 (Model 1) and 2.71 (Model 2). For HNO₃–KNO₃, which move σ in
opposite directions, Model 2 is preferred (Table 4 overall AAPD 1.87).
Mixture activities use the simplified Pitzer form (30)–(38); those
parameters are also not stored here.

## What is stored

Table 1 only: for each salt, the fit temperature, \(\Gamma^{\infty}\), \(K\),
AAPD, point count, and \(m_{\max}\). No measurement table. Figures 1–3 and
Tables 2–5 AAPD summaries stay in the paper. Table 5 prints calculated σ for
HNO₃–KNO₃, but the activities those rows need are not printed, so those
cells are not checkpoints.

## Register

Every salt group is `no-printed-result`. Equations (14), (25), and (29) are
`input-not-printed` because every printed calculated σ needs an activity that
is not printed. The lists are in
`backend/test/unit/heat-treatment/data/author-checkpoint-register.data.ts`.

## Code

| Piece | Path |
|---|---|
| Coefficients | `shared/processed/solution/lilu2001/coefficients.json` |
| Writer | `python/src/heat_treatment_data/write_li_lu_surface_tension.py` |
| Evaluator | `backend/src/modules/heat-treatment/utils/li-lu-surface-tension.ts` |
| Format | `solution-surface-tension-model` |
