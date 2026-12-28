# NSRDS-NBS 21 (Benson & O’Neal) — local/Modal page-ocr + full kinetic dataset
# Source PDF: tmp/sources/chemical-kinetics/gas-phase-reactions/Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf
# (or shared/sources/nsrds21/nbsnsrds21.pdf)
# OCR dumps: tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21/
# Processed: shared/processed/nsrds21/dataset/{chapters,reactions}/ + nsrds21-arrhenius.json
# Spec: docs/scripts/NSRDS21_SPEC.md
# Refs: NSRDS21

NSRDS21_PDF_TMP := tmp/sources/chemical-kinetics/gas-phase-reactions/Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf
NSRDS21_PDF_SHARED := shared/sources/nsrds21/nbsnsrds21.pdf
NSRDS21_REPORT := tmp/reports/python/nsrds21
NSRDS21_PROCESSED := shared/processed/nsrds21

.PHONY: nsrds21-ocr nsrds21-ocr-smoke nsrds21-ocr-missing nsrds21-list-missing \
	nsrds21-build nsrds21-test

# Resolve PDF path for the container (prefer shared copy, else bind-mount tmp).
NSRDS21_PDF_HOST := $(if $(wildcard $(NSRDS21_PDF_SHARED)),$(NSRDS21_PDF_SHARED),$(NSRDS21_PDF_TMP))
NSRDS21_PDF_MOUNT := $(if $(wildcard $(NSRDS21_PDF_SHARED)),,\
	-v "$(CURDIR)/tmp/sources:/app/tmp/sources")
NSRDS21_PDF_IN_CONTAINER := $(if $(wildcard $(NSRDS21_PDF_SHARED)),\
	/app/$(NSRDS21_PDF_SHARED),"/app/$(NSRDS21_PDF_TMP)")

# PAGE_OCR_* defaults match .env.example when not set in the host environment.
PAGE_OCR_BACKEND_DEFAULT := local
PAGE_OCR_ENGINE_DEFAULT := surya
PAGE_OCR_MODEL_DEFAULT := datalab-to/surya-ocr-2.5-gguf
PAGE_OCR_QUANT_DEFAULT := q8
PAGE_OCR_MODAL_APP_DEFAULT := page-ocr
PAGE_OCR_MODAL_CLASS_DEFAULT := PageOcr
PAGE_OCR_MODAL_GPU_DEFAULT := T4

# BACKEND=local|modal (default local). PAGE=85 or PAGE="85 86". FORCE=1 re-OCR.
# Modal also needs MODAL_TOKEN_ID / MODAL_TOKEN_SECRET in .env (compose env_file).
nsrds21-ocr: ## OCR NSRDS-21 pages via Surya [BACKEND=local|modal] [PAGE=] [QUANT=] [DPI=300] [FORCE=1]
	@test -f "$(NSRDS21_PDF_HOST)" || { echo "❌ PDF missing: $(NSRDS21_PDF_HOST)"; exit 1; }
	@BACKEND_EFF="$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))"; \
	if [ "$$BACKEND_EFF" = "modal" ]; then \
		if ! grep -qE '^MODAL_TOKEN_ID=.+' .env 2>/dev/null \
			|| ! grep -qE '^MODAL_TOKEN_SECRET=.+' .env 2>/dev/null; then \
			echo "❌ BACKEND=modal needs MODAL_TOKEN_ID and MODAL_TOKEN_SECRET in .env (https://modal.com/settings). Deploy once with: make page-ocr-deploy-surya" >&2; \
			exit 1; \
		fi; \
	fi
	@echo "🧪 NSRDS-21 OCR (PAGE_OCR_BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT)))…"
	@docker compose run --rm \
		-e PAGE_OCR_BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT)) \
		-e PAGE_OCR_ENGINE=$(or $(ENGINE),$(PAGE_OCR_ENGINE),$(PAGE_OCR_ENGINE_DEFAULT)) \
		-e PAGE_OCR_MODEL=$(or $(MODEL),$(PAGE_OCR_MODEL),$(PAGE_OCR_MODEL_DEFAULT)) \
		-e PAGE_OCR_QUANT=$(or $(QUANT),$(PAGE_OCR_QUANT),$(PAGE_OCR_QUANT_DEFAULT)) \
		-e PAGE_OCR_MODAL_APP=$(or $(PAGE_OCR_MODAL_APP),$(PAGE_OCR_MODAL_APP_DEFAULT)) \
		-e PAGE_OCR_MODAL_CLASS=$(or $(PAGE_OCR_MODAL_CLASS),$(PAGE_OCR_MODAL_CLASS_DEFAULT)) \
		-e PAGE_OCR_MODAL_GPU=$(or $(PAGE_OCR_MODAL_GPU),$(PAGE_OCR_MODAL_GPU_DEFAULT)) \
		$(NSRDS21_PDF_MOUNT) \
		python python src/scripts/nsrds21_ocr.py \
		--pdf "$(NSRDS21_PDF_IN_CONTAINER)" \
		--report-dir /app/tmp/sources/chemical-kinetics/gas-phase-reactions \
		$(if $(PAGE),$(foreach p,$(PAGE),--page $(p))) \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FORCE),--force)
	@echo "✅ → tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21/"

nsrds21-ocr-smoke: ## Smoke one NSRDS-21 data-sheet page (default PDF 85 = printed 65)
	@$(MAKE) nsrds21-ocr BACKEND=$(or $(BACKEND),local) PAGE=$(or $(PAGE),85) QUANT=$(QUANT) FORCE=$(FORCE)

nsrds21-list-missing: ## Print PDF pages not yet OCR'd (space-separated)
	@docker compose run --rm python python src/scripts/nsrds21_list_missing_ocr.py --write-selections

nsrds21-ocr-missing: ## OCR only pages lacking page-NNNN.txt [BACKEND=local]
	@echo "🧪 NSRDS-21 OCR missing pages only…"
	@MISSING=$$(docker compose run --rm python python src/scripts/nsrds21_list_missing_ocr.py --write-selections); \
	if [ -z "$$MISSING" ]; then echo "✅ nothing missing"; exit 0; fi; \
	echo "missing count: $$(echo $$MISSING | wc -w)"; \
	$(MAKE) nsrds21-ocr BACKEND=$(or $(BACKEND),local) PAGE="$$MISSING"

nsrds21-build: ## Build full dataset from Surya OCR → processed/nsrds21/
	@echo "🧪 NSRDS-21 dataset build…"
	@docker compose run --rm python python src/scripts/nsrds21_build.py \
		--report-dir /app/reports/nsrds21 \
		--processed-dir /app/$(NSRDS21_PROCESSED)
	@echo "✅ → $(NSRDS21_PROCESSED)/dataset/{chapters,reactions}/ + nsrds21-arrhenius.json"

nsrds21-test: ## Unit tests for NSRDS-21 OCR selections + data-sheet parser
	@docker compose run --rm python python -m pytest /app/tests/nsrds21/ -q
