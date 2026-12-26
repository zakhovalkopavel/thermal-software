# Shared libraries as separate repos (plan)

Status: **wired**. `yaws1999` tables/writers/progress delegate to `source_extract.tables` (DjVu quirks + column schemas stay in the adapter). Generic diagram CV lives in `source_extract.diagrams`; Atlas/NBS adapters under `python/src/phase_diagrams/` import it directly (CLI, NBS, compounds, host builders/output). NBS Table I OCR uses `page-ocr` VLM (tesseract remains as a legacy engine option).

Two **separate git repositories**, registered as submodules under `vendor/`:

| # | Repo → submodule path | Responsibility |
| --- | --- | --- |
| 1 | **`page-ocr`** → `vendor/page-ocr` | Page image → text/blocks; local/Modal; engines: Surya (default), Chandra (preferred RU), MinerU / Qwen optional |
| 2 | **`source-extract`** → `vendor/source-extract` | **Source file in → structured result out**: tables, diagrams, and mixed papers |

**thermal-software** = thin **source adapters** only (paths, catalogs, quirks, CLI). Adapters import **`source_extract.tables`** / **`source_extract.diagrams`** (and may use `pipeline` later). That library uses **`page-ocr`** for recognition.

```mermaid
flowchart TB
  subgraph adapters [thermal-software adapters]
    Yaws[yaws1999]
    Atlas[phase_diagrams Atlas NBS]
    Htc[htc_figure_reads]
    PapersAd[future paper adapters]
  end
  subgraph extract [source-extract]
    Pipeline[pipeline extract_and_save]
    Tables[tables]
    Diagrams[diagrams]
    Papers[papers]
    Pipeline --> Tables
    Pipeline --> Diagrams
    Pipeline --> Papers
  end
  OCR[page-ocr]
  Yaws --> Tables
  Atlas --> Diagrams
  Htc --> Diagrams
  PapersAd --> Papers
  extract --> OCR
```

## 1 — `page-ocr`

- `ocr_page(image_bytes) → {blocks, …}`
- `dump_pages(...)` — shared batch dump to `report_dir/<ocr_dirname>/page-NNNN.*` (default `ocr`; domain CLIs write `OCR/` beside the source; host CLIs stay thin)
- `PAGE_OCR_BACKEND=local|modal`, `PAGE_OCR_ENGINE=surya|mineru|chandra|qwen`, …
- Modal apps are **separate**: Surya `PageOcr(quant=…)`, MinerU `MinerUOcr(lang=…)`, Chandra `ChandraOcr`, Qwen `QwenOcr`
- No handbook/diagram product logic

## 2 — `source-extract`

One package with extract libraries **and** the single entry point (CLI / FastAPI / React GUI):

| Subpackage | Role |
| --- | --- |
| `source_extract.tables` | Column schema, dataset/debug shape, export, verify, progress |
| `source_extract.diagrams` | Figure/diagram CV (detect, trace, calibrate, overlay, marker plots) |
| `source_extract.papers` | Mixed papers (scaffold) |
| `source_extract.pipeline` | `extract_and_save(ExtractRequest)` — high-level write path |
| `source_extract.adapters` | `SourceAdapter` protocol + registry (entry points / `SE_ADAPTER_MODULES`) |
| `source_extract.commands` / `params` / `jobs` | CommandSpec + ParamSpec + async job runner |
| `source_extract.models` / `assist` / `review` / `versioning` | LLM/OCR, assist tools, review spine, current/history store |
| `source_extract.api` / `cli` | FastAPI `/api/v1` (+ `/docs`) and `python -m source_extract.cli` |

OCR stays in `page-ocr`; only `source-extract` depends on it. Host compose runs `source-extractor` + `source-extractor-ui` behind nginx `/source-extractor/`.

## Adapters in this repo

| Adapter | Uses |
| --- | --- |
| `yaws1999/` (+ `adapter.py`) | `source_extract.tables`; SE registry stub for tables |
| `phase_diagrams/` (+ `adapter.py`) | `source_extract.diagrams` for CV; Atlas/NBS/CLI/compounds stay host-side; SE commands delegate here |
| `htc_figure_reads/` | `source_extract.diagrams.markers`; RefKey, HTC paths, and store refusal stay host-side |
| future paper package | `source_extract.papers` / optionally `pipeline` |

Production and image builds copy `vendor/*/src` into `/app/vendor/*/src` and set `PYTHONPATH` accordingly (`docker/python/Dockerfile`, `compose.production.yml`). Dev Compose still bind-mounts the vendor trees for live edits.

## Layout

```text
thermal-software/
  vendor/page-ocr/          # git submodule → page-ocr remote
  vendor/source-extract/    # git submodule → source-extract remote
  python/src/yaws1999/      # adapter
  python/src/phase_diagrams/
```

## Local vendor trees

| Path | Contents |
| --- | --- |
| `vendor/page-ocr/` | OCR client + Modal app + Surya engine + PDF render |
| `vendor/source-extract/` | tables + diagrams + papers + CLI/API/GUI entry point (depends on page-ocr) |

Tracked via `.gitmodules`.

| Make target | Purpose |
| --- | --- |
| `make init-submodules` | Clone / checkout the SHAs pinned by this repo (`git submodule update --init --recursive`). Also the first step of `make setup`. |
| `make update-submodules` | Fetch latest remote tips for `vendor/*` (`git submodule update --init --remote --recursive`). Commit the new pointers in the parent when you want to pin them. |

## Install (host project)

Also summarized in [SETUP.md](../SETUP.md):

```bash
git clone <thermal-software> && cd thermal-software
make setup                                 # init-submodules + .env + sync-vendor-env
make setup-secrets
make up
# later, pull newer vendor libs:
#   make update-submodules
# page-ocr code is always mounted; install.sh only to provision/refresh llama + GGUFs:
#   cd vendor/page-ocr && ./install.sh --all
# Modal cloud OCR (separate apps per engine):
#   make page-ocr-deploy-surya          # Surya
#   make page-ocr-deploy-chandra  # Chandra OCR 2 (preferred for Russian)
#   make page-ocr-deploy-mineru   # MinerU Russian pipeline (optional)
#   make page-ocr-deploy-qwen     # Qwen3.5-9B
#   make page-ocr-deploy-all
```

`make sync-vendor-env` copies `PAGE_OCR_*` / `MODAL_TOKEN_*` from the main `.env`
into each `vendor/*/.env` that has a `.env.example`. `page-ocr install` / `deploy`
do the same when they detect a parent host `.env`. Details: [`docs/scripts/PAGE_OCR_MODAL.md`](./scripts/PAGE_OCR_MODAL.md).
