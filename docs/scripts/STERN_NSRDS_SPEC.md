# Stern NSRDS-NBS 7 / 30 staging (inorganic salt decomposition)

**Purpose:** OCR Stern’s sulfate (NSRDS-7) and carbonate (NSRDS-30) monographs with
Surya (`page-ocr`), then build a **complete** salt-section dataset plus an equilibrium
subset used for Algorithm 3 decomposition-temperature estimates.

**RefKeys:** `SternNSRDS7`, `SternNSRDS30`  
**OCR policy:** [`OCR_POLICY.md`](./OCR_POLICY.md)  
**Algorithm:** [`DECOMPOSITION_TEMPERATURE_ESTIMATION.md`](../algorithms/DECOMPOSITION_TEMPERATURE_ESTIMATION.md)

## Layout

| Role | Path |
|------|------|
| Source PDFs | `tmp/sources/chemical-kinetics/salt-decomposition/High temperature properties of inorganic salts sulfates (Stern, Weise 1966).pdf` (52 pp), `tmp/sources/chemical-kinetics/salt-decomposition/High temperature properties of inorganic salts carbonates (Stern, Weise 1969).pdf` (44 pp) |
| OCR dumps | `tmp/sources/chemical-kinetics/salt-decomposition/OCR/nsrds-{7,30}/page-NNNN.{txt,ocr.json,pdftotext.txt}` |
| Full dataset | `shared/processed/stern-nsrds{7,30}/dataset/` (`manifest.json`, `chapters/`, `compounds/`) |
| Equilibrium subset (Td) | `shared/processed/stern-nsrds{7,30}/stern-equilibrium.json` |
| Scripts | `stern_nsrds_ocr.py`, `stern_nsrds_list_missing_ocr.py`, `stern_nsrds_build.py` |
| Make | `stern-nsrds-ocr`, `stern-nsrds-ocr-smoke`, `stern-nsrds-ocr-missing`, `stern-nsrds-build`, `stern-nsrds-test` |

Printed Arabic → PDF offset (IA scans): **NSRDS-7 = +10**, **NSRDS-30 = +8**.

## Page layout (how we parse)

| Source | Layout | Parser consequence |
|---|---|---|
| **NSRDS-7** | Mostly **two columns** (left: reaction / free-energy; right: equilibrium pressures or next element). Subheads like ``B. Equilibrium constants`` / ``C. Equilibrium pressures`` stay inside the parent salt — they are not polymorph variants. | Prefer Surya ``page-NNNN.ocr.json`` HTML ``<table>`` blocks; Poppler scoped fallback for Total-P |
| **NSRDS-30** | Often a **full-width** decomposition heading + wide K(T) table on the upper page, then a **two-column** band with other compounds (both column titles may appear before either body). Polymorphs ``A. Calcite`` / ``B. Aragonite`` are separate sections. Unit rows under 298.15 K shift printed T by ~+100 K — repaired when detected. | ``.ocr.json`` block order binds the wide table to that salt; two-column bodies are routed by formula/element hints. Do **not** rely on linearized ``page-NNNN.txt`` alone (tables can appear after the two-column text) |

Authoritative digits for Td: HTML tables in ``.ocr.json`` (`table_source: ocr-json-html`).

## What is saved

### OCR (every page)

- `page-NNNN.txt` — Surya line text (**authoritative**)
- `page-NNNN.ocr.json` — raw engine dump
- `page-NNNN.pdftotext.txt` — Poppler (**debug only**)

### Dataset build

| Artifact | Contents |
|---|---|
| `dataset/chapters/<id>.json` | Narrative / end-matter **chapters** from the printed Contents (not compound data). Each object has `printed_pages`, TOC `subsections`, full chapter `text`, and `equations[]` with **`latex`** (TeX), plain `expression`, `formulas` (species), and `boundaries` when detectable. **References chapter:** `references[]` is an array with **one object per citation** (`{id, text}` for `[n]` / `[na]`); inline cross-cites are not new items; GPO/announcement backmatter is dropped (`chapter_references.py`). **NSRDS-7 Appendix** also carries structured `tables[]` from HTML ``<table>`` blocks on printed pp. 35–36 (relative thermal stability at 1000 K / 298.15 K, Arrhenius \(E_a\), melting points, boiling points; `table_source: ocr-json-html`). Index: `dataset/chapters.json` (`equation_count`, `table_count`, `reference_count`). |
| `dataset/compounds/<id>.json` | **Complete** compound section (metal salts **and** gas blocks such as `CO2, CO, and O2` / `SO3, SO2, and O2`) with **header-aware** tables: `density` (phase `c`/`l`), `transitions`, `thermodynamic_data`, `decomposition` (Stern’s **7** free-energy columns). Page refs use **`printed_pages` only** (nested blocks/equations use `printed_page`). For carbonates `K = P_gas` — **do not invent `P_atm`**. Density-side `equations` classify **liquid_density_fit** vs **thermal_expansion_system**. Export key: `compound_id`. |
| `dataset/equations.json` | All density-side equations in **PDF page order** with `kind` / `sense` / intervals / branches. |
| `stern-equilibrium.json` | Td at \(P^*=10^{-3}\) atm (Stern “noticeable” scale) + optional \(T\) at 1 atm |

OCR page dumps remain under `tmp/sources/chemical-kinetics/salt-decomposition/OCR/nsrds-{7,30}/` — **not** copied into `shared/processed/.../dataset/pages/`.

**Chapter lists (Contents):**

| Source | Chapters |
|---|---|
| **NSRDS-30** | A. Introduction; B. Kinetics of thermal decomposition; C. Suggestions for experimental work; Units, symbols, and abbreviations; References |
| **NSRDS-7** | A. Introduction; B. Phase transitions; C. Density; D. Decomposition equilibria; E. Kinetics of thermal decomposition; Units, symbols, and abbreviations; **Appendix** (relative thermal stability, Arrhenius activation energies, melting points, boiling points on printed pp. 35–36); References |

Parsers **must not invent** K/P rows when the OCR table is missing or unreadable.

**Principal formula:** when several metal–anion tokens appear in a section, prefer the formula
named in ``Decomposition of …``, else the most frequent token (e.g. Copper NSRDS-7 mentions
``Cu2SO4`` once then documents ``CuSO4`` throughout — export ``CuSO4``).

## Pressure criterion

\(P^* = 10^{-3}\) atm — Stern’s “decomposition becomes noticeable” discussion
(e.g. Cs₂CO₃ near 880 K at \(2.6\times10^{-3}\) atm in NSRDS-30). Stored on every
equilibrium entry. 1 atm Td is filled only when the same Stern table brackets \(P=1\).

## Commands

```bash
# smoke CaCO₃ calcite table page (PDF 23 on NSRDS-30)
make stern-nsrds-ocr-smoke SOURCE=30 BACKEND=local

# full monograph
make stern-nsrds-ocr SOURCE=30 BACKEND=modal
make stern-nsrds-ocr SOURCE=7 BACKEND=modal

make stern-nsrds-build SOURCE=all
make compound-data-decomposition-estimate DECOMP_ARGS="--dry-run"
```

## Package

`python/src/stern_nsrds/` — paths, page selections, salt-section parser, equilibrium
interpolation, dataset builder.
