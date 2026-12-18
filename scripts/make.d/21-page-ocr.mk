# page-ocr Modal deploy (vendor/page-ocr) — shared by Yaws, NSRDS, heat-treatment, etc.
# Spec: docs/scripts/PAGE_OCR_MODAL.md · docs/scripts/OCR_POLICY.md

.PHONY: page-ocr-deploy-surya page-ocr-deploy-mineru page-ocr-deploy-chandra \
	page-ocr-deploy-qwen page-ocr-deploy-all

page-ocr-deploy-surya: sync-vendor-env ## Deploy Surya page-ocr Modal app (PAGE_OCR_* + MODAL_TOKEN_* in .env)
	@docker compose run --rm python sh -c '\
		if [ -z "$$MODAL_TOKEN_ID" ] || [ -z "$$MODAL_TOKEN_SECRET" ]; then \
			echo "Set MODAL_TOKEN_ID and MODAL_TOKEN_SECRET in .env (https://modal.com/settings), then retry." >&2; \
			exit 1; \
		fi; \
		echo "Deploying Modal app=$$PAGE_OCR_MODAL_APP class=$$PAGE_OCR_MODAL_CLASS gpu=$$PAGE_OCR_MODAL_GPU (quants=bf16|q8 via PageOcr(quant=…))"; \
		python -c "import modal; assert modal.__version__.split(\".\")[0] >= \"1\"" 2>/dev/null \
			|| pip install --no-cache-dir "modal>=1.6,<2"; \
		cd /app/vendor/page-ocr && python -m page_ocr deploy --engine surya'

page-ocr-deploy-mineru: sync-vendor-env ## Deploy MinerU pipeline Modal app (Russian / separate from Surya)
	@docker compose run --rm python sh -c '\
		if [ -z "$$MODAL_TOKEN_ID" ] || [ -z "$$MODAL_TOKEN_SECRET" ]; then \
			echo "Set MODAL_TOKEN_ID and MODAL_TOKEN_SECRET in .env (https://modal.com/settings), then retry." >&2; \
			exit 1; \
		fi; \
		echo "Deploying MinerU Modal app=$$PAGE_OCR_MINERU_MODAL_APP class=$$PAGE_OCR_MINERU_MODAL_CLASS gpu=$${PAGE_OCR_MINERU_MODAL_GPU:-$$PAGE_OCR_MODAL_GPU} lang=$${PAGE_OCR_LANG:-ru}"; \
		python -c "import modal; assert modal.__version__.split(\".\")[0] >= \"1\"" 2>/dev/null \
			|| pip install --no-cache-dir "modal>=1.6,<2"; \
		cd /app/vendor/page-ocr && python -m page_ocr deploy --engine mineru'

page-ocr-deploy-chandra: sync-vendor-env ## Deploy Chandra OCR 2 Modal app (separate from Surya / MinerU)
	@docker compose run --rm python sh -c '\
		if [ -z "$$MODAL_TOKEN_ID" ] || [ -z "$$MODAL_TOKEN_SECRET" ]; then \
			echo "Set MODAL_TOKEN_ID and MODAL_TOKEN_SECRET in .env (https://modal.com/settings), then retry." >&2; \
			exit 1; \
		fi; \
		echo "Deploying Chandra Modal app=$$PAGE_OCR_CHANDRA_MODAL_APP class=$$PAGE_OCR_CHANDRA_MODAL_CLASS gpu=$${PAGE_OCR_CHANDRA_MODAL_GPU:-$$PAGE_OCR_MODAL_GPU} model=$${PAGE_OCR_CHANDRA_MODEL:-datalab-to/chandra-ocr-2}"; \
		python -c "import modal; assert modal.__version__.split(\".\")[0] >= \"1\"" 2>/dev/null \
			|| pip install --no-cache-dir "modal>=1.6,<2"; \
		cd /app/vendor/page-ocr && python -m page_ocr deploy --engine chandra'

page-ocr-deploy-qwen: sync-vendor-env ## Deploy Qwen3.5-9B Modal app (llama.cpp Q8_0 / T4)
	@docker compose run --rm python sh -c '\
		if [ -z "$$MODAL_TOKEN_ID" ] || [ -z "$$MODAL_TOKEN_SECRET" ]; then \
			echo "Set MODAL_TOKEN_ID and MODAL_TOKEN_SECRET in .env (https://modal.com/settings), then retry." >&2; \
			exit 1; \
		fi; \
		echo "Deploying Qwen Modal app=$$PAGE_OCR_QWEN_MODAL_APP class=$${PAGE_OCR_QWEN_MODAL_CLASS:-QwenOcr} gpu=$${PAGE_OCR_QWEN_MODAL_GPU:-T4} quant=$${PAGE_OCR_QWEN_QUANT:-q8} model=$${PAGE_OCR_QWEN_MODEL:-prithivMLmods/Qwen3.5-9B-f32-GGUF}"; \
		python -c "import modal; assert modal.__version__.split(\".\")[0] >= \"1\"" 2>/dev/null \
			|| pip install --no-cache-dir "modal>=1.6,<2"; \
		cd /app/vendor/page-ocr && python -m page_ocr deploy --engine qwen'

page-ocr-deploy-all: page-ocr-deploy-surya page-ocr-deploy-mineru page-ocr-deploy-chandra page-ocr-deploy-qwen ## Deploy Surya + MinerU + Chandra + Qwen Modal apps
