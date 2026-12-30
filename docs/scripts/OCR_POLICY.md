# OCR policy (mandatory)

**Status:** Mandatory for all PDF / scanned-source extraction.  
**Related:** [`page-ocr`](../SHARED_LIBRARIES_SUBMODULES.md), [`SOURCE_POOL_ORGANIZATION.md`](../SOURCE_POOL_ORGANIZATION.md), staging specs under `docs/scripts/`.

Batch dumps for host domain scripts go through **`page_ocr.dump_pages`**
(`vendor/page-ocr/src/page_ocr/page_dump.py`): write `OCR/<source-id>/page-NNNN.txt` +
`.ocr.json` (+ optional `.pdftotext.txt`) beside the original sources under
`tmp/sources/<topic>/<group>/`, skip existing unless `--force`. Thin CLIs
(`heat_treatment_page_ocr`, `thermodynamic_staging_ocr`, `nsrds21_ocr`,
`stern_nsrds_ocr`, `usgs2131_ocr`) only resolve paths, selections, and
`summary_extra`.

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
| **`chandra`** | **Russian / Cyrillic** (preferred) and hard multilingual layouts | `make page-ocr-deploy-chandra` | HF **BF16** on **A10G**; best formula/layout quality on Mikheev-class RU pages |
| **`mineru`** | Optional Russian pipeline comparison | `make page-ocr-deploy-mineru` | `backend=pipeline`, `PAGE_OCR_LANG=ru` → `east_slavic`; weaker on dense math/tables than Chandra |
| **`qwen`** | Side-by-side comparison (Qwen3.5-9B) | `make page-ocr-deploy-qwen` | llama.cpp **Q8_0** on **T4** by default; can match Chandra on formulas, unreliable on tables |

Deploy all four: `make page-ocr-deploy-all`. See [`PAGE_OCR_MODAL.md`](PAGE_OCR_MODAL.md).

Bake-off note (Mikheev 1977 sample pages): for **Russian** scientific OCR, prefer **`chandra`** over Surya / MinerU / Qwen when quality matters (equations + structured layout). Surya remains the fast Latin default.

## Rules

1. **Final extract text comes from AI OCR** (through `vendor/page-ocr`). Prefer Modal for batch pages; local when appropriate. Do not ship `pdftotext` / raw Tesseract text as the authoritative dump for calculable JSON.
2. **Russian sources → Chandra** (`PAGE_OCR_ENGINE=chandra`, Modal A10G BF16). Do not rely on Surya alone for dense Cyrillic equations/tables. MinerU / Qwen are optional comparisons, not the RU default.
3. **pdftotext and Tesseract are for understanding the document quickly** — page maps, “where is Table 2?”, rough formulas. Keep Tesseract orientation drafts beside the sources as `OCR-tesseract/<source-id>/`; pdftotext sidecars stay with the OCR dump (`*.pdftotext.txt`) for analysis/debug only.
4. **Complicated layout → Tesseract for segmentation.** When the page needs deep region/line/cell structure (dense multipanel figures, diagram axes/labels, heavily nested tables), use Tesseract (or CV+Tesseract pipelines as for phase diagrams) to **segment**; still prefer page-ocr AI OCR for the **final recognition string** when feeding staging/processed parsers, unless the segmentation pipeline’s Tesseract output is the established product path for that domain (diagrams).
5. **Parsers that build datasets must read `page-NNNN.txt`** (or the documented page-ocr product), not `*.pdftotext.txt`, unless the source has a trustworthy born-digital text layer **and** the domain spec explicitly allows it (rare). Documented exception: the Laliberté–Cooper 2004 density supporting information (`make heat-treatment-laliberte-density`). Surya drops the short residual-statistic rows; the JSON stays under `tmp/reports/` and is not promoted. See [`HEAT_TREATMENT_DATA_SPEC.md`](../api/HEAT_TREATMENT_DATA_SPEC.md).
6. When AI OCR is missing for a required job, extract should report `missing_ocr` (or equivalent) and point at the matching Modal make target — do not silently fall back to pdftotext for production datasets.

## Batch of selected boiling papers (local Surya)

`make boiling-ocr` reads the papers selected for the film-collapse and boiling
work. The catalog (papers, order, page lists) is
`python/src/heat_treatment_ocr/boiling_ocr_jobs.py`; `make boiling-ocr-list`
shows pages read and left.

- The backend is always local Surya, whatever `.env` says.
- One page at a time on the CPU: 176 s per page on average (494 pages, q8, 300 dpi).
- Stop with Ctrl+C and run the same command again: finished pages are skipped.
- A failed paper is reported at the end and does not stop the others; the exit code is then 1.
- A page outside the catalog list: `make heat-treatment-ocr-job JOB=jordan-1969 PAGE=45 BACKEND=local`.

## Anti-patterns

- Building Robie / Koroleva / Jung / Mao / etc. phases from pdftotext because “it was faster”
- Treating Poppler text-layer gaps (empty pages, broken equations) as missing literature
- Mixing `*.pdftotext.txt` into the same parse path as `page-NNNN.txt` without an explicit, documented exception
- Pointing `PAGE_OCR_ENGINE=mineru` / `chandra` / `qwen` at the Surya Modal app name (each engine has its own `PAGE_OCR_*_MODAL_APP`)
