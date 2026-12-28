# NSRDS-NBS 21 staging (Benson & O’Neal, 1970)

**Purpose:** OCR the full monograph with Surya (`page-ocr`), then build a **complete**
kinetic dataset (narrative chapters, data sheets, Arrhenius subset) — not only the
preferred Arrhenius rows used for decomposition-temperature estimates.

**RefKey:** `NSRDS21`  
**Refs:** [74] NSRDS21  
**OCR policy:** [`OCR_POLICY.md`](./OCR_POLICY.md)  
**Approach playbook:** [`tmp/reports/python/nsrds21/NSRDS21_APPROACH.md`](../../tmp/reports/python/nsrds21/NSRDS21_APPROACH.md)  
**Stern twin:** [`STERN_NSRDS_SPEC.md`](./STERN_NSRDS_SPEC.md) / [`STERN_NSRDS_7_30_APPROACH.md`](../../tmp/reports/python/stern-nsrds/STERN_NSRDS_7_30_APPROACH.md)

## Layout

| Role | Path |
|------|------|
| Source PDF | `tmp/sources/chemical-kinetics/gas-phase-reactions/Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf` (or `shared/sources/nsrds21/nbsnsrds21.pdf`) |
| Page selections | `tmp/reports/python/nsrds21/page-selections.json` |
| OCR dumps | `tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21/page-NNNN.{txt,ocr.json,pdftotext.txt}` |
| Full dataset | `shared/processed/nsrds21/dataset/` (`manifest.json`, `chapters/`, `reactions/`) |
| Arrhenius subset (Td job) | `shared/processed/nsrds21/nsrds21-arrhenius.json` |
| Scripts | `nsrds21_ocr.py`, `nsrds21_list_missing_ocr.py`, `nsrds21_build.py` |
| Make | `nsrds21-ocr`, `nsrds21-ocr-smoke`, `nsrds21-ocr-missing`, `nsrds21-list-missing`, `nsrds21-build`, `nsrds21-test` |

Printed Arabic page → PDF page: **+20** (PDF 21 = printed 1). Front matter PDF 1–20 has no Arabic page numbers. Selections cover **all 660** PDF pages.

## Page layout (how we parse)

| Region | Layout | Parser consequence |
|---|---|---|
| **Chapters I–VI + App A–D + References** (printed 1–62) | Mostly single-column narrative with numbered eqs (`I-3.0-1`); App A–D and several theory sections carry `TABLE …` HTML | Contents-driven `chapter_toc` → `chapters/`; equations keep `latex` + `expression`; tables from `.ocr.json` HTML (caption from preceding `TABLE` block) |
| **Data sheets** (printed ≥63; first `Reaction:` at 65) | One or more `Reaction:` sheets per page; linear Surya text | Split on `Reaction:`; enrich Preferred / Experimental / citations from `.txt` |

Authoritative text for sheets: Surya `page-NNNN.txt`. OCR JSON remains available under `tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21/` for future table work — **not** mirrored into `dataset/pages/`.

## What is saved

### OCR (every page)

- `page-NNNN.txt` — Surya line text (**authoritative** for parsers)
- `page-NNNN.ocr.json` — raw engine dump
- `page-NNNN.pdftotext.txt` — Poppler text layer (**debug only**)

### Dataset build (`make nsrds21-build`)

| Artifact | Contents |
|---|---|
| `dataset/chapters/<id>.json` | Narrative / appendix / references chapters from the printed Contents. Fields: `printed_pages`, TOC `subsections`, full chapter `text`, `equations[]` with **`latex`**, plain `expression`, and `boundaries` when detectable, plus structured **`tables[]`** when present (`table_source: ocr-json-html` preferred; `chapter-text` fallback). **References chapter:** `references[]` is an array with **one object per citation** (`{id, text}` for `[n]` / `[na]`); inline cross-cites inside a body are not new items; GPO/announcement backmatter is dropped. **Subscript rule (source-wide):** digit subscripts → formula style (`CH3`, `(H)3`, `C2H5`); letter subscripts → Benson centers (`C_B`, `C_d`, `C_t`, `N_A`) — never flattened `CB`/`Cd`. See `benson_indexes.py`.

**Ring-correction images:** Appendix A-2 ring-correction tables inherit the parent A-# label and standard ring/thermo columns. Structure `<img>` cells keep Surya `alt` as provenance only. For the classic oxygen ROP monomer drawings, labels are assigned by **printed image order** (ethylene oxide → oxetane → THF → THP → 1,3-dioxane → 1,4-dioxane → 1,3,5-trioxane) via `ring_image_label.OXYGEN_RING_CORRECTION_SERIES` — not by inventing chemistry from polygon/circle alts. Notation: polygon = ring size; plain vertices = CH₂; circles = O replacing CH₂. Other image-led group cells need a later curated pass. Index: `dataset/chapters.json` (`equation_count`, `table_count`, `reference_count`). |
| `dataset/reactions/<id>.json` | Full data sheet: title, stoichiometry, species thermo block text, ΔS/ΔH/ΔCp when parsed, **all experimental Arrhenius table rows**, literature citations, preferred log A / E + preferred text when present, experimental notes, **full `raw_text`**. Page refs use **`printed_pages` only**. Export key: `reaction_id`. |
| `dataset/manifest.json` | OCR page count, chapter count, sheet counts, printed→PDF offset |
| `nsrds21-arrhenius.json` | Preferred log₁₀ A + E only (for `compound-data-decomposition-estimate`); `page` is printed |

OCR page dumps remain under `tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21/` — **not** copied into `shared/processed/.../dataset/pages/`.

**Chapter list (Contents):**

| Chapter | Printed pages |
|---|---|
| I. Introduction | 1–9 |
| II. Complex fissions — molecular elimination | 10–13 |
| III. Cyclic compound reactions | 14–19 |
| IV. Isomerization reactions | 20–22 |
| V. Simple bond fission reactions | 23–36 |
| VI. Free radical reactions | 37–39 |
| Appendix A–D | 40–60 |
| References (Sections I–VI and Appendices) | 61–62 |

Data sheets (printed ≥63) are **reactions**, not chapters.

Parsers **must not invent** preferred A/E when the Preferred block is missing or unreadable.

## OCR (local Surya by default)

`make nsrds21-ocr*` sets `PAGE_OCR_BACKEND/ENGINE/MODEL/QUANT` and
`PAGE_OCR_MODAL_APP/CLASS/GPU` from the host env or `.env.example` defaults
(`local` / `surya` / `datalab-to/surya-ocr-2.5-gguf` / `q8` / `page-ocr` / `PageOcr` / `T4`).
Modal also requires `MODAL_TOKEN_ID` + `MODAL_TOKEN_SECRET` in `.env`, and a deployed app
(`make page-ocr-deploy-surya`).

```bash
# smoke one data-sheet page (PDF 85 = printed chloroethane sheet)
make nsrds21-ocr-smoke BACKEND=local

# full monograph (resumable — skips existing page-NNNN.txt unless FORCE=1)
make nsrds21-ocr BACKEND=local

# only missing pages
make nsrds21-list-missing
make nsrds21-ocr-missing BACKEND=local

# after enough OCR dumps exist:
make nsrds21-build
make compound-data-decomposition-estimate
```

Optional Modal: `BACKEND=modal` (after `make page-ocr-deploy-surya`).

## Package

`python/src/nsrds21/` — paths, page selections, chapter TOC/parser, data-sheet parser, dataset builder.
