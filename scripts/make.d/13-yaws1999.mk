# Yaws Chemical Properties Handbook (1999) → one JSON per table
# Source: tmp/sources/physical-properties/yaws/Chemical properties handbook (Yaws 1999).djvu
# Dataset: shared/processed/yaws1999/tables/<Slug>_(table_<id>).json + index.json
# Dumps/debug: tmp/reports/python/yaws1999/pages/, …/debug/
# OCR: vendor/page-ocr (PAGE_OCR_*). Deploy: make page-ocr-deploy-* (21-page-ocr.mk)
# Spec: docs/scripts/YAWS1999_PARSER_SPEC.md

.PHONY: yaws1999-parse yaws1999-rebuild yaws1999-ocr-smoke yaws1999-test

# BACKEND=local|modal overrides PAGE_OCR_BACKEND for this run only (leave .env unchanged).
# PAGE=37 (or PAGE="37 38") limits OCR to those DjVu pages; other span pages resume dumps.
yaws1999-parse: ## OCR+parse Yaws 1999 [TABLE=] [PAGE=] [BACKEND=local|modal] [QUANT=q8|bf16] [DPI=400] [FORCE=1] [NO_REPLACE=1]
	@docker compose run --rm \
		$(if $(BACKEND),-e PAGE_OCR_BACKEND=$(BACKEND)) \
		python python src/scripts/parse_yaws1999.py \
		$(if $(TABLE),$(foreach t,$(TABLE),--table $(t))) \
		$(if $(PAGE),$(foreach p,$(PAGE),--page $(p))) \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FIRST),--first $(FIRST)) \
		$(if $(LAST),--last $(LAST)) \
		$(if $(FORCE),--force) \
		$(if $(NO_REPLACE),--no-replace)

yaws1999-rebuild: ## Rebuild dataset JSON from page dumps (no OCR) [TABLE=]
	@docker compose run --rm python python src/scripts/rebuild_yaws1999.py \
		$(if $(TABLE),$(foreach t,$(TABLE),--table $(t))) \
		$(if $(FIRST),--first $(FIRST)) \
		$(if $(LAST),--last $(LAST))

# BACKEND=local|modal overrides PAGE_OCR_BACKEND for one smoke call (default local).
yaws1999-ocr-smoke: ## Smoke one Yaws page via page-ocr adapter [BACKEND=local|modal] [PAGE=] [QUANT=]
	@docker compose run --rm \
		-e PAGE_OCR_BACKEND=$(or $(BACKEND),local) \
		python python src/scripts/smoke_yaws1999_ocr.py \
		$(if $(PAGE),--page $(PAGE)) \
		$(if $(QUANT),--quant $(QUANT))

yaws1999-test: ## Run Yaws 1999 parser unit tests
	@echo "Running Yaws 1999 parser tests…"
	@docker compose run --rm python python -m pytest /app/tests/yaws1999/ -q
