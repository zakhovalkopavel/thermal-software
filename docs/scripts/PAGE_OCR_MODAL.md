# page-ocr on Modal

Four **separate** Modal apps (separate containers and model caches):

| Engine | App (default) | Class | Make target | GPU note |
|--------|---------------|-------|-------------|----------|
| Surya | `page-ocr` | `PageOcr` | `make page-ocr-deploy-surya` | T4 OK (`q8`/`bf16`) |
| MinerU pipeline | `page-ocr-mineru` | `MinerUOcr` | `make page-ocr-deploy-mineru` | T4 OK |
| Chandra OCR 2 | `page-ocr-chandra` | `ChandraOcr` | `make page-ocr-deploy-chandra` | **A10G**, **BF16 only** (~18+ GB; T4 OOMs). **Preferred for Russian.** |
| Qwen3.5-9B | `page-ocr-qwen` | `QwenOcr` | `make page-ocr-deploy-qwen` | **T4** + **Q8_0** GGUF (default); `bf16` needs A10G |

**Russian / Cyrillic:** use **Chandra** (`PAGE_OCR_ENGINE=chandra`). Mikheev bake-off ranked Chandra best for formulas + layout vs Surya / MinerU / Qwen — see [`OCR_POLICY.md`](OCR_POLICY.md).

Make targets live in `scripts/make.d/21-page-ocr.mk` (not Yaws-specific).

```bash
make sync-vendor-env
make page-ocr-deploy-surya          # Surya (bf16 + q8) — Latin default
make page-ocr-deploy-chandra  # Chandra OCR 2 (HF BF16 / A10G) — Russian preferred
make page-ocr-deploy-mineru   # MinerU pipeline (optional RU comparison)
make page-ocr-deploy-qwen     # Qwen3.5-9B (comparison)
# or:
make page-ocr-deploy-all
```

`.env` must include `MODAL_TOKEN_ID` / `MODAL_TOKEN_SECRET` and the `PAGE_OCR_*` /
`PAGE_OCR_MINERU_*` / `PAGE_OCR_CHANDRA_*` / `PAGE_OCR_QWEN_*` names from `.env.example`.

## Calling

```bash
# Surya (default — Latin / general)
PAGE_OCR_BACKEND=modal PAGE_OCR_ENGINE=surya PAGE_OCR_QUANT=q8 …

# Russian / Cyrillic — Chandra (preferred)
PAGE_OCR_BACKEND=modal PAGE_OCR_ENGINE=chandra …

# Optional: MinerU RU pipeline (lang=ru → east_slavic)
PAGE_OCR_BACKEND=modal PAGE_OCR_ENGINE=mineru PAGE_OCR_LANG=ru …

# Qwen3.5-9B (default Q8_0 / T4; optional bf16)
PAGE_OCR_BACKEND=modal PAGE_OCR_ENGINE=qwen PAGE_OCR_QWEN_QUANT=q8 …
PAGE_OCR_BACKEND=modal PAGE_OCR_ENGINE=qwen PAGE_OCR_QWEN_QUANT=bf16 PAGE_OCR_QWEN_MODAL_GPU=A10G …
```

Yaws smoke (Surya):

```bash
make yaws1999-ocr-smoke BACKEND=modal
```

See also: `vendor/page-ocr/README.md`, [`OCR_POLICY.md`](OCR_POLICY.md),
[`YAWS1999_MODAL.md`](YAWS1999_MODAL.md).
