# Decomposition temperature estimation

**Status:** Offline Algorithms 2 + 3 shipped (NSRDS-21 Arrhenius + Stern equilibrium tables).  
**Refs:** `NSRDS21`, `ICTAC2011`, `ICTAC2022`, `SternNSRDS7`, `SternNSRDS30`, `SternNitrates1972`, `NISTJANAF`.

Offline job writes `properties.estimatedDecompositionTemperature` into compound-data. The backend
**never** recomputes Td on request; it only reads published fields. Experimental
`properties.decompositionTemperature` remains the **hard** `Tmax` cap. Estimated Td is a **soft**
advisory and is stored even when experimental Td exists (for comparison).

**Catalogue matching:** Hill-normalize formulas (conventional ↔ Hill, OCR `Al2SO43` → `Al2(SO4)3`);
NSRDS-21 titles split on parenthetical aliases; Stern metal headings expand to
`"{Metal} carbonate"` / `"{Metal} sulfate"` from the monograph RefKey. Elemental metal names
alone do not match salt sections. Written value shape::

```json
{
  "value": 464,
  "method": "nsrds21Arrhenius",
  "reaction": "Nitritoethane (ethyl nitrite)",
  "ref": ["NSRDS21", 466]
}
```

`value` is kelvin rounded to an integer; `reaction` is the NSRDS-21 sheet title or Stern
stoichiometry; `ref` is `[RefKey, printedPage]` only.

---

## Four native algorithms

### 1. Experimental / handbook \(T_d\)

Published measured value → `decompositionTemperature` → hard `capTmax` when Td is above the phase
floor (`CompoundDecomposition.applyPhaseCap`). Td at or below the phase lower bound stays advisory
so a bad ambient parse (or Td ≈ Tm) cannot lock gas/liquid to a single point.

PubChem scan (`make pubchem-decomposition-check` → `decomposition-temperatures.json`) is applied
offline by `make compound-data-pubchem-decomposition-apply`: Td [K] plus source `texts` as
`citation` (`ref: "pubchemDecomposition"`). Handbook rows from other refs are kept alongside.
The parser keeps only temperatures next to explicit decomposition cues.

### 2. Arrhenius isokinetic \(T\) (organics)

\[
k = A\,e^{-E_a/(RT)}
\qquad\Rightarrow\qquad
T = \frac{E_a}{R\,\ln(A/k)}
\]

- Preferred \(\log_{10} A\) [s⁻¹] and \(E\) [kcal/mol] from **NSRDS-NBS 21** sheets only
  (`shared/processed/nsrds21/nsrds21-arrhenius.json` after Surya OCR + dataset build —
  see [`NSRDS21_SPEC.md`](../scripts/NSRDS21_SPEC.md); full sheets under `dataset/reactions/`).
- Application policy \(k^* = 10^{-3}\,\mathrm{s}^{-1}\) (`DECOMPOSITION_ESTIMATION.ISOKINETIC_RATE_S` /
  Python `ISOKINETIC_RATE_S`) — ICTAC “conditions of interest,” not a material coefficient.
- Competing sourced channels → lowest \(T\).
- No sourced row → no estimate (do not invent family Ea/A).

### 3. Equilibrium decomposition \(T\) (inorganic salts)

Stern NSRDS-7 / 30 tabulated \(K(T)\) or \(P(T)\) → interpolate \(T\) at sourced \(P^*\).

- Digitize full monographs via Surya (`make stern-nsrds-ocr` / `stern-nsrds-build`) —
  see [`STERN_NSRDS_SPEC.md`](../scripts/STERN_NSRDS_SPEC.md).
- \(P^* = 10^{-3}\) atm (Stern “noticeable” scale; e.g. Cs₂CO₃ near 880 K at
  \(2.6\times10^{-3}\) atm in NSRDS-30). Optional \(T\) at 1 atm when the same table brackets it.
- No extrapolation outside tabulated range; no invented K/P rows.
- JANAF/NASA \(\Delta G^\circ(T)\) root-finder is **deferred** (Stern tables are primary; JANAF
  lacks several key salts such as CaCO₃ / CaSO₄).
- Nitrates/nitrites (`SternNitrates1972`) out of this slice.

### 4. Group contribution / QSPR for \(T_d\)

Class-specific published coefficient models. **Out of scope** until a model + table is adopted.

---

## Not native \(T_d\)

| Method | Role |
|---|---|
| ASTM CHETAH | Heat of decomposition / hazard — no Td |
| Benson thermo-only | Feeds equilibrium / TST — not Td |
| RMG-Py kinetics alone | Supplies \(A,n,E\) for reactions — still Algorithm 2 after \(k(T)=k^*\) |

---

## Product fields

| Property | Use |
|---|---|
| `decompositionTemperature` | Experimental — hard cap |
| `estimatedDecompositionTemperature` | Sourced estimate — soft message + UI **Td (est.)** |

Soft message (backend): properties above estimated Td are unreliable; limit is estimated, not measured.

## Commands

```bash
make pubchem-decomposition-check
make compound-data-pubchem-decomposition-apply
make compound-data-pubchem-decomposition-apply PUBCHEM_TD_ARGS="--dry-run"
make stern-nsrds-ocr-smoke SOURCE=30
make stern-nsrds-ocr SOURCE=30 BACKEND=modal
make stern-nsrds-ocr SOURCE=7 BACKEND=modal
make stern-nsrds-build SOURCE=all
make compound-data-decomposition-estimate
make compound-data-decomposition-estimate DECOMP_ARGS="--dry-run"
```

Reports: `tmp/reports/python/compound-data/pubchem-decomposition-apply-report.json`,
`tmp/reports/python/compound-data/decomposition-estimate-report.json`.
