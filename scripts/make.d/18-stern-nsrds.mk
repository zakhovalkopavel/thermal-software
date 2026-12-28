# Stern NSRDS-NBS 7 (sulfates) / 30 (carbonates) — page-ocr + equilibrium dataset
# PDFs: tmp/sources/chemical-kinetics/salt-decomposition/High temperature properties of inorganic salts {sulfates,carbonates}
# OCR: tmp/sources/chemical-kinetics/salt-decomposition/OCR/nsrds-{7,30}/
# Processed: shared/processed/stern-nsrds{7,30}/
# Spec: docs/scripts/STERN_NSRDS_SPEC.md
# Refs: SternNSRDS7, SternNSRDS30

STERN_SOURCE ?= 30
STERN_PDF_TMP_7 := tmp/sources/chemical-kinetics/salt-decomposition/High temperature properties of inorganic salts sulfates (Stern, Weise 1966).pdf
STERN_PDF_TMP_30 := tmp/sources/chemical-kinetics/salt-decomposition/High temperature properties of inorganic salts carbonates (Stern, Weise 1969).pdf
STERN_PDF_SHARED_7 := shared/sources/stern-nsrds7/nbsnsrds7.pdf
STERN_PDF_SHARED_30 := shared/sources/stern-nsrds30/nbsnsrds30.pdf

PAGE_OCR_BACKEND_DEFAULT := local
PAGE_OCR_ENGINE_DEFAULT := surya
PAGE_OCR_MODEL_DEFAULT := datalab-to/surya-ocr-2.5-gguf
PAGE_OCR_QUANT_DEFAULT := q8
PAGE_OCR_MODAL_APP_DEFAULT := page-ocr
PAGE_OCR_MODAL_CLASS_DEFAULT := PageOcr
PAGE_OCR_MODAL_GPU_DEFAULT := T4

.PHONY: stern-nsrds-ocr stern-nsrds-ocr-smoke stern-nsrds-ocr-missing \
	stern-nsrds-list-missing stern-nsrds-build stern-nsrds-test

# Resolve host PDF + container mount for SOURCE=7|30
define STERN_PDF_VARS
STERN_PDF_HOST := $$(if $$(wildcard $$(STERN_PDF_SHARED_$(1))),$$(STERN_PDF_SHARED_$(1)),$$(STERN_PDF_TMP_$(1)))
STERN_PDF_MOUNT := $$(if $$(wildcard $$(STERN_PDF_SHARED_$(1))),,\
	-v "$$(CURDIR)/tmp/sources:/app/tmp/sources")
STERN_PDF_IN_CONTAINER := $$(if $$(wildcard $$(STERN_PDF_SHARED_$(1))),\
	/app/$$(STERN_PDF_SHARED_$(1)),"/app/$$(STERN_PDF_TMP_$(1))")
endef

# BACKEND=local|modal. SOURCE=7|30 (default 30). PAGE= / FORCE=1 / QUANT=
stern-nsrds-ocr: ## OCR Stern NSRDS pages [SOURCE=30] [BACKEND=local|modal] [PAGE=] [FORCE=1]
	@SRC="$(or $(SOURCE),$(STERN_SOURCE))"; \
	case "$$SRC" in 7|30) ;; *) echo "SOURCE must be 7 or 30"; exit 1;; esac; \
	PDF_SHARED="shared/sources/stern-nsrds$$SRC/nbsnsrds$$SRC.pdf"; \
	if [ "$$SRC" = "7" ]; then PDF_TMP="$(STERN_PDF_TMP_7)"; else PDF_TMP="$(STERN_PDF_TMP_30)"; fi; \
	if [ -f "$$PDF_SHARED" ]; then PDF_HOST="$$PDF_SHARED"; PDF_CTR="/app/$$PDF_SHARED"; MOUNT=""; \
	else PDF_HOST="$$PDF_TMP"; PDF_CTR="/app/$$PDF_TMP"; \
		MOUNT="-v $(CURDIR)/tmp/sources:/app/tmp/sources"; fi; \
	test -f "$$PDF_HOST" || { echo "❌ PDF missing: $$PDF_HOST"; exit 1; }; \
	BACKEND_EFF="$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))"; \
	if [ "$$BACKEND_EFF" = "modal" ]; then \
		if ! grep -qE '^MODAL_TOKEN_ID=.+' .env 2>/dev/null \
			|| ! grep -qE '^MODAL_TOKEN_SECRET=.+' .env 2>/dev/null; then \
			echo "❌ BACKEND=modal needs MODAL_TOKEN_ID and MODAL_TOKEN_SECRET in .env" >&2; \
			exit 1; \
		fi; \
	fi; \
	echo "🧪 Stern NSRDS-$$SRC OCR (PAGE_OCR_BACKEND=$$BACKEND_EFF)…"; \
	docker compose run --rm \
		-e PAGE_OCR_BACKEND=$$BACKEND_EFF \
		-e PAGE_OCR_ENGINE=$(or $(ENGINE),$(PAGE_OCR_ENGINE),$(PAGE_OCR_ENGINE_DEFAULT)) \
		-e PAGE_OCR_MODEL=$(or $(MODEL),$(PAGE_OCR_MODEL),$(PAGE_OCR_MODEL_DEFAULT)) \
		-e PAGE_OCR_QUANT=$(or $(QUANT),$(PAGE_OCR_QUANT),$(PAGE_OCR_QUANT_DEFAULT)) \
		-e PAGE_OCR_MODAL_APP=$(or $(PAGE_OCR_MODAL_APP),$(PAGE_OCR_MODAL_APP_DEFAULT)) \
		-e PAGE_OCR_MODAL_CLASS=$(or $(PAGE_OCR_MODAL_CLASS),$(PAGE_OCR_MODAL_CLASS_DEFAULT)) \
		-e PAGE_OCR_MODAL_GPU=$(or $(PAGE_OCR_MODAL_GPU),$(PAGE_OCR_MODAL_GPU_DEFAULT)) \
		$$MOUNT \
		python python src/scripts/stern_nsrds_ocr.py \
		--source $$SRC \
		--pdf "$$PDF_CTR" \
		--report-dir /app/tmp/sources/chemical-kinetics/salt-decomposition \
		$(if $(PAGE),$(foreach p,$(PAGE),--page $(p))) \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FORCE),--force); \
	echo "✅ → tmp/sources/chemical-kinetics/salt-decomposition/OCR/nsrds-$$SRC/"

stern-nsrds-ocr-smoke: ## Smoke one Stern page (default SOURCE=30 PAGE=23 CaCO3 table)
	@$(MAKE) stern-nsrds-ocr SOURCE=$(or $(SOURCE),30) BACKEND=$(or $(BACKEND),local) \
		PAGE=$(or $(PAGE),23) QUANT=$(QUANT) FORCE=$(FORCE)

stern-nsrds-list-missing: ## Print missing OCR pages [SOURCE=30]
	@SRC="$(or $(SOURCE),$(STERN_SOURCE))"; \
	docker compose run --rm python python src/scripts/stern_nsrds_list_missing_ocr.py \
		--source $$SRC --write-selections

stern-nsrds-ocr-missing: ## OCR only missing pages [SOURCE=30] [BACKEND=local]
	@SRC="$(or $(SOURCE),$(STERN_SOURCE))"; \
	echo "🧪 Stern NSRDS-$$SRC OCR missing…"; \
	MISSING=$$(docker compose run --rm python python src/scripts/stern_nsrds_list_missing_ocr.py \
		--source $$SRC --write-selections); \
	if [ -z "$$MISSING" ]; then echo "✅ nothing missing"; exit 0; fi; \
	echo "missing count: $$(echo $$MISSING | wc -w)"; \
	$(MAKE) stern-nsrds-ocr SOURCE=$$SRC BACKEND=$(or $(BACKEND),local) PAGE="$$MISSING"

stern-nsrds-build: ## Build Stern dataset + stern-equilibrium.json [SOURCE=7|30|all]
	@SRC="$(or $(SOURCE),all)"; \
	echo "🧪 Stern NSRDS dataset build (SOURCE=$$SRC)…"; \
	docker compose run --rm python python src/scripts/stern_nsrds_build.py --source $$SRC; \
	echo "✅ → shared/processed/stern-nsrds*/"

stern-nsrds-test: ## Unit tests for Stern OCR selections + equilibrium interpolate / parser
	@docker compose run --rm python python -m pytest /app/tests/stern_nsrds/ /app/tests/decomposition_estimation/test_equilibrium_td.py -q
