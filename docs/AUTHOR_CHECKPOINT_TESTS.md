# Author checkpoint tests

Status: the rule for a property method whose coefficients are already stored.
The first register is the three solution-conductivity models. Later methods
(Conde, Laliberté, Zemaitis, and the rest) use the same register when their
evaluators are brought under this rule. Laliberté 2009 `checks` stay in that
dataset until then.

## What is checked

A checkpoint is a number **the source prints as the result of its own formula**,
at inputs the same source prints. It is not a measurement, not a point read off
a figure, and not a value produced by our code and then stored as the expectation.

Two questions are answered together:

1. The stored coefficient for that species is the one the formula was printed with.
2. The code evaluates that formula.

A match does not show that the model agrees with experiment. The source's
stated percent band is that second question. It is not the tolerance of a checkpoint.

## One group, one equation

A **coefficient group** is the set of numbers the dataset stores for one species
in one role: one salt's \(A\), one ion's \(a_i\) or \(\alpha\), one pair's
\(\beta\), one system's \(A_i\), one standard state, one interaction row.

An **equation** is one numbered formula in the dataset.

A checkpoint names the equation it evaluates and every group whose stored
numbers enter that evaluation. At least **two** printed points are required for
each such case. A case is one composition (or one species, when the formula is
for a single species) at different stated temperatures or pressures. The rest
of a calculated table is not copied.

## When a printed number is not a checkpoint

| Register value | Meaning |
|---|---|
| `checked` | Two or more closed printed results use this group or equation. Each result either matches the last printed digit or is a recorded deviation. |
| `input-not-printed` | The source prints a calculated number, but an input the formula needs is not printed (water conductivity, density, viscosity, or the pressure). The number is not used. The missing input is not invented and is not read off a figure. |
| `no-printed-result` | The source stores the coefficient and prints no calculated number that uses it. |

Every group and every equation id in the dataset is one of those three. A new
group with no register row fails the test. A calculated column is not written
into `measurements`.

## Tolerance and deviations

The tolerance is half of the last unit the source printed. Magomedov prints
\(\lambda \times 10^{3}\) as an integer, so the half-unit is 0.5 in that scale.

The tolerance is not widened to the 1.6 % or 1.8 % band the paper quotes
against experiments. If the printed formula and the stored coefficients miss
the printed column by more than half a unit, the row is `deviation`: the
signed difference stays in the register, the coefficient is not edited, and
the row is not dropped. A later change that moves that difference fails the test.

## Where the test points are kept

The printed results, the signed deviations, and the register of every
coefficient group and equation are test data. Each method keeps them in its
own file under `backend/test/unit/`. The spec that runs the comparison is a
second file. Neither file is part of the model.

The coefficient JSON and the measurement JSON stay the model. The printed
calculated cells are a third dataset, `content: checkpoints`, beside that
source. Laliberté 2009 still carries its `checks` inside that dataset; when
that method joins this rule, those points move into their own checkpoint file.

The three conductivity models share one register because they were registered
together. A later method adds a new data file beside it, named for that
method, and a spec that imports that file.

| Piece | Path |
|---|---|
| Rule | this file |
| Rounding check | `backend/src/modules/heat-treatment/utils/author-checkpoint.ts` |
| Formula (2) | `backend/src/modules/heat-treatment/utils/magomedov-conductivity.ts` |
| Magomedov formula (2) cells | `shared/processed/solution/magomedov1998/checkpoints.json` |
| Mohamad formula (5) Table 4 | `shared/processed/solution/mohamad2022/checkpoints.json` |
| Group register | `backend/test/unit/heat-treatment/data/author-checkpoint-register.data.ts` |
| Conductivity test | `backend/test/unit/heat-treatment/utils/author-checkpoint.spec.ts` |
| Nucleate-boiling HTC cells | `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-checkpoints.data.ts` |
| Nucleate-boiling HTC register | `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-checkpoint-register.data.ts` |
| Nucleate-boiling HTC test | `backend/test/unit/thermodynamics/utils/nucleate-boiling-htc-checkpoint.spec.ts` |

The Magomedov file holds the ten Table 3 cells and their deviations. The
Mohamad file holds Table 4. The `checked`, `input-not-printed`, and
`no-printed-result` lists stay in the register file.

The coefficient files under `shared/processed/solution/` stay the datasets.
They are not rebuilt from OCR. The comparison with Surya and pdftotext is
`tmp/reports/python/heat-treatment/conductivity-ocr-disagreements.json`.

## First register

Magomedov formula (2) is closed: the water term is the printed polynomial, and
Table 3 states the pressure. Ten cells are used, two for each of the five
mixtures (2 % + 1 %, 5 % + 5 %, 3 % + 2 %, 10 % + 5 %, 10 % + 10 % MgCl₂ and
MgSO₄). One cell, 5 % + 5 % at 293.15 K and 40 MPa, falls inside half a unit
of 597. The other nine miss the printed integer by about 1 to 3.5 on the
\(\lambda \times 10^{3}\) scale. Those nine are deviations. MgCl₂ and MgSO₄
are the groups those cells exercise.

The same paper's other calculated columns are not closed checks. Tables 2, 6,
and 7 use formula (1) or (4) and need the water table or a density that is
not printed. Tables 4 and 5 are near saturation and do not print the pressure
that formula (2) still requires. Salts that appear only in Table 1 have no
calculated column. Formulas (1), (3), and (4) are `input-not-printed`.

Wang and Anderko print average deviations and figures, not \(\lambda\) at a
stated composition. Every Wang group is `no-printed-result`. Mohamad Table 4
is stored as the formula (5) checkpoint file. Formula (5) still needs
\(\lambda^{W}(P, T)\), which is not printed, so the comparison is not closed
and every Mohamad group stays `input-not-printed`. Table 2 is Riedel's
formula (1) conductivity at 293 K, not a measurement.

Li and Lu print Table 1 Γ∞ and K, and Table 5 calculated σ for HNO₃–KNO₃.
Every Table 5 row needs electrolyte activities that are not printed, so
equations (14), (25), and (29) are `input-not-printed`. Every salt group is
`no-printed-result`. Detail:
[`algorithms/LI_LU_2001_SURFACE_TENSION.md`](algorithms/LI_LU_2001_SURFACE_TENSION.md).

## Aseyev

`AseyevSurfaceTension` and `AseyevVaporPressure` evaluate equations (5.4),
(5.5), (3.2), (3.1), and (2.32) from coefficients the caller supplies.
The coefficient files under `shared/processed/solution/aseyev-methods/` are
written only from Surya pages. Until those files exist, the register lists
the equation ids and no salt groups. A later file must list every Table 3.1
formula in `aseyev-checkpoint-register.data.ts`. One printed temperature is
not a checkpoint. The property endpoint stays on Conde.
Detail: [`algorithms/ASEYEV_SURFACE_TENSION.md`](algorithms/ASEYEV_SURFACE_TENSION.md).

## Adding a later method

1. Add the evaluator, reading coefficients from the stored dataset.
2. Add `checkpoints.json` beside that source. Put two or more closed printed
   results for each case in it, or a register row that says why none exist.
   Leave the coefficient and measurement files unchanged.
3. In the register file, list every coefficient group and every equation id.
4. Leave a deviation in the register when the printed formula misses the
   printed result. Do not change the coefficient to close the gap.
5. Add or extend a spec that imports only that file and the evaluator.
