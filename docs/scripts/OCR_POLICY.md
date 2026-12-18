# OCR policy (mandatory)

**Status:** Mandatory for all PDF / scanned-source extraction.  
**Related:** [`page-ocr`](../SHARED_LIBRARIES_SUBMODULES.md), staging specs under `docs/scripts/`.

Batch dumps for host domain scripts go through **`page_ocr.dump_pages`**
(`vendor/page-ocr/src/page_ocr/page_dump.py`): write `ocr/page-NNNN.txt` +
`.ocr.json` (+ optional `.pdftotext.txt`) under a report dir, skip existing unless
`--force`. Thin CLIs (`heat_treatment_page_ocr`, `thermodynamic_staging_ocr`,
`nsrds21_ocr`, `stern_nsrds_ocr`, `usgs2131_ocr`) only resolve paths, selections,
and `summary_extra`.

## Roles

| Tool | Role | Use for |
|------|------|---------|
| **pdftotext** (Poppler) | Fast orientation | Skim layout, find table/equation pages, draft regexes, debug |
| **Tesseract** | Fast orientation **or** deep segmentation | Same skim role as pdftotext; **also** complicated layouts that need region/line/box segmentation (same reason we use it on diagrams) |
| **AI OCR via `page-ocr` (Modal or local)** | **Final text for datasets** | Any numbers/strings that land in `shared/processed/`, compound-data, or staging parsers |

### AI OCR engines (`PAGE_OCR_ENGINE`)

Each Modal engine is a **separate** `modal.App` / container (never share the Surya llama.cpp image with MinerU or Chandra).

| Engine | When to use | Modal deploy | Notes |
|--------|-------------|--------------|-------|
| **`surya`** (default) | General / Latin scientific pages | `make page-ocr-deploy-surya` | Dual quant `q8`/`bf16` |
| **`mineru`** | **Russian / Cyrillic** literature | `make page-ocr-deploy-mineru` | `backend=pipeline`, `PAGE_OCR_LANG=ru` → MinerU `east_slavic` (DocLayout-YOLO + UniMERNet + PP-OCR) |
| **`chandra`** | Multilingual / hard layouts (Chandra OCR 2) | `make page-ocr-deploy-chandra` | HF method on Modal; 90+ languages |
| **`qwen`** | Side-by-side comparison (Qwen3.5-9B) | `make page-ocr-deploy-qwen` | llama.cpp **Q8_0** on **T4** by default; Markdown OCR, thinking off |

Deploy all four: `make page-ocr-deploy-all`. See [`PAGE_OCR_MODAL.md`](PAGE_OCR_MODAL.md).

## Rules

1. **Final extract text comes from AI OCR** (through `vendor/page-ocr`). Prefer Modal for batch pages; local when appropriate. Do not ship `pdftotext` / raw Tesseract text as the authoritative dump for calculable JSON.
2. **Russian sources → MinerU** (`PAGE_OCR_ENGINE=mineru`, `PAGE_OCR_LANG=ru`) unless a domain spec explicitly picks Chandra. Do not rely on Surya alone for dense Cyrillic tables when MinerU is deployed.
3. **pdftotext and Tesseract are for understanding the document quickly** — page maps, “where is Table 2?”, rough formulas. Keep their dumps under `tmp/reports/` (e.g. `*.pdftotext.txt`) for analysis/debug only.
4. **Complicated layout → Tesseract for segmentation.** When the page needs deep region/line/cell structure (dense multipanel figures, diagram axes/labels, heavily nested tables), use Tesseract (or CV+Tesseract pipelines as for phase diagrams) to **segment**; still prefer page-ocr AI OCR for the **final recognition string** when feeding staging/processed parsers, unless the segmentation pipeline’s Tesseract output is the established product path for that domain (diagrams).
5. **Parsers that build datasets must read `page-NNNN.txt`** (or the documented page-ocr product), not `*.pdftotext.txt`, unless the source has a trustworthy born-digital text layer **and** the domain spec explicitly allows it (rare). Documented exception: the Laliberté–Cooper 2004 density supporting information (`make heat-treatment-laliberte-density`). Surya drops the short residual-statistic rows; the JSON stays under `tmp/reports/` and is not promoted. See [`HEAT_TREATMENT_DATA_SPEC.md`](../api/HEAT_TREATMENT_DATA_SPEC.md).
6. When AI OCR is missing for a required job, extract should report `missing_ocr` (or equivalent) and point at the matching Modal make target — do not silently fall back to pdftotext for production datasets.

## Anti-patterns

- Building Robie / Koroleva / Jung / Mao / etc. phases from pdftotext because “it was faster”
- Treating Poppler text-layer gaps (empty pages, broken equations) as missing literature
- Mixing `*.pdftotext.txt` into the same parse path as `page-NNNN.txt` without an explicit, documented exception
- Pointing `PAGE_OCR_ENGINE=mineru` / `chandra` / `qwen` at the Surya Modal app name (each engine has its own `PAGE_OCR_*_MODAL_APP`)
