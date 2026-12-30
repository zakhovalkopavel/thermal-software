# Heat-treatment / quench source pool OCR (Modal Surya via page-ocr)
# Sources: tmp/sources/<topic>/<group>/ (untracked)
# Output:  tmp/sources/<topic>/<group>/OCR/<source-id>/
# Spec:    docs/plans/HEAT_TREATMENT_DATA.md, docs/scripts/OCR_POLICY.md

.PHONY: heat-treatment-ocr-list heat-treatment-ocr-job heat-treatment-ocr-next \
	heat-treatment-ocr-priority heat-treatment-build heat-treatment-test \
	boiling-ocr boiling-ocr-list \
	heat-treatment-formula-report heat-treatment-zemaitis-pages \
	heat-treatment-zemaitis-ocr heat-treatment-zemaitis-datasets \
	heat-treatment-laliberte-density heat-treatment-laliberte-dataset \
	heat-treatment-laliberte-figshare \
	heat-treatment-solution-pages heat-treatment-solution-ocr \
	heat-treatment-solution-datasets \
	solution-data-build solution-data-test

PAGE_OCR_BACKEND_DEFAULT := modal
PAGE_OCR_ENGINE_DEFAULT := surya
PAGE_OCR_MODEL_DEFAULT := datalab-to/surya-ocr-2.5-gguf
PAGE_OCR_QUANT_DEFAULT := q8
PAGE_OCR_MODAL_APP_DEFAULT := page-ocr
PAGE_OCR_MODAL_CLASS_DEFAULT := PageOcr
PAGE_OCR_MODAL_GPU_DEFAULT := T4

# Mount untracked pool into the python container (not in compose.yml by default).
HT_OCR_VOLUMES := -v $(CURDIR)/tmp/sources:/app/tmp/sources \
	-v $(CURDIR)/tmp/reports/python:/app/reports

define HT_OCR_ENV
	-e PAGE_OCR_BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT)) \
	-e PAGE_OCR_ENGINE=$(or $(ENGINE),$(PAGE_OCR_ENGINE),$(PAGE_OCR_ENGINE_DEFAULT)) \
	-e PAGE_OCR_MODEL=$(or $(MODEL),$(PAGE_OCR_MODEL),$(PAGE_OCR_MODEL_DEFAULT)) \
	-e PAGE_OCR_QUANT=$(or $(QUANT),$(PAGE_OCR_QUANT),$(PAGE_OCR_QUANT_DEFAULT)) \
	-e PAGE_OCR_MODAL_APP=$(or $(PAGE_OCR_MODAL_APP),$(PAGE_OCR_MODAL_APP_DEFAULT)) \
	-e PAGE_OCR_MODAL_CLASS=$(or $(PAGE_OCR_MODAL_CLASS),$(PAGE_OCR_MODAL_CLASS_DEFAULT)) \
	-e PAGE_OCR_MODAL_GPU=$(or $(PAGE_OCR_MODAL_GPU),$(PAGE_OCR_MODAL_GPU_DEFAULT))
endef

define HT_OCR_MODAL_GUARD
	BACKEND_EFF="$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))"; \
	if [ "$$BACKEND_EFF" = "modal" ]; then \
		if [ -z "$$MODAL_TOKEN_ID" ] || [ -z "$$MODAL_TOKEN_SECRET" ]; then \
			set -a; [ -f .env ] && . ./.env; set +a; \
		fi; \
		if [ -z "$$MODAL_TOKEN_ID" ] || [ -z "$$MODAL_TOKEN_SECRET" ]; then \
			echo "❌ BACKEND=modal needs MODAL_TOKEN_ID and MODAL_TOKEN_SECRET in .env. Deploy once: make page-ocr-deploy-surya" >&2; \
			exit 1; \
		fi; \
	fi
endef

heat-treatment-ocr-list: ## List quench/salt OCR jobs + completion status
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) python \
		python src/scripts/heat_treatment_ocr_run.py --list

heat-treatment-ocr-job: ## OCR one catalog job [JOB=a1-conde] [BACKEND=modal] [PAGE=] [FORCE=1]
	@test -n "$(JOB)" || (echo "Usage: make heat-treatment-ocr-job JOB=a1-conde BACKEND=modal"; exit 1)
	@$(HT_OCR_MODAL_GUARD)
	@echo "🧪 Heat-treatment OCR job=$(JOB) BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))…"
	@docker compose run --rm --no-deps $(HT_OCR_ENV) $(HT_OCR_VOLUMES) python \
		python src/scripts/heat_treatment_ocr_run.py \
		--job $(JOB) \
		$(if $(PAGE),$(foreach p,$(PAGE),--page $(p))) \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FORCE),--force)
	@echo "✅ → tmp/sources/<topic>/<group>/OCR/<source-id>/"

heat-treatment-ocr-next: ## OCR the next incomplete PRIORITY_ORDER job [BACKEND=modal]
	@$(HT_OCR_MODAL_GUARD)
	@echo "🧪 Heat-treatment OCR --next BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))…"
	@docker compose run --rm --no-deps $(HT_OCR_ENV) $(HT_OCR_VOLUMES) python \
		python src/scripts/heat_treatment_ocr_run.py --next \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FORCE),--force)

heat-treatment-ocr-priority: ## OCR all PRIORITY_ORDER jobs sequentially [BACKEND=modal]
	@$(HT_OCR_MODAL_GUARD)
	@echo "🧪 Heat-treatment OCR --priority BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))…"
	@docker compose run --rm --no-deps $(HT_OCR_ENV) $(HT_OCR_VOLUMES) python \
		python src/scripts/heat_treatment_ocr_run.py --priority \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FORCE),--force)
	@echo "✅ → tmp/reports/python/heat-treatment/"

boiling-ocr-list: ## Boiling papers of the OCR batch: pages read and pages left
	@docker compose run --rm --no-deps -T $(HT_OCR_VOLUMES) python \
		python src/scripts/heat_treatment_ocr_run.py --batch boiling --list

# Always local Surya, whatever .env says; stop with Ctrl+C, run again to continue.
boiling-ocr: BACKEND := local
boiling-ocr: ENGINE := surya
boiling-ocr: MODEL := $(PAGE_OCR_MODEL_DEFAULT)
boiling-ocr: ## Local Surya OCR of the selected boiling papers, resumable [QUANT=q8] [DPI=300]
	@echo "🧪 Boiling papers OCR, local Surya…"
	@docker compose run --rm --no-deps $(HT_OCR_ENV) $(HT_OCR_VOLUMES) python \
		python src/scripts/heat_treatment_ocr_run.py --batch boiling \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI))
	@echo "✅ → tmp/sources/<topic>/<group>/OCR/<source-id>/"

heat-treatment-build: ## Promote clean OCR tables → shared/processed/heat-treatment/
	@echo "🧪 Heat-treatment dataset build…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) \
		-v $(CURDIR)/shared:/app/shared \
		python python src/scripts/build_heat_treatment_data.py
	@echo "✅ → shared/processed/heat-treatment/"

heat-treatment-test: ## Unit tests for heat-treatment OCR catalog + dataset parsers
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) python \
		python -m pytest /app/tests/heat_treatment_ocr/ /app/tests/heat_treatment_data/ -q

heat-treatment-laliberte-density: ## Text-layer extract of the Laliberté–Cooper 2004 density SI
	@echo "🧪 Laliberté–Cooper density text-layer extract…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) python \
		python src/scripts/extract_laliberte_density.py
	@echo "✅ → tmp/reports/python/heat-treatment/u2-laliberte-density/"

heat-treatment-laliberte-figshare: ## Laliberté 2009 figshare workbooks → solution/laliberte2009
	@echo "🧪 Laliberté 2009 aqueous workbooks…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) \
		-v $(CURDIR)/shared:/app/shared \
		python python src/scripts/extract_laliberte_figshare.py
	@echo "✅ → shared/processed/solution/laliberte2009/"

heat-treatment-laliberte-dataset: ## One density dataset per solute from the text-layer extract
	@echo "🧪 Laliberté density datasets…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) \
		-v $(CURDIR)/shared:/app/shared \
		python python src/scripts/promote_laliberte_density.py
	@echo "✅ → shared/processed/solution/density/"

heat-treatment-formula-report: ## Index <math> formulas from draft OCR → source-formulas.{md,json}
	@echo "🧪 Heat-treatment source formula index…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) python \
		python src/scripts/heat_treatment_formula_report.py \
		$(if $(JOB),$(foreach j,$(JOB),--job $(j)))
	@echo "✅ → tmp/reports/python/heat-treatment/source-formulas.md"

heat-treatment-zemaitis-pages: ## pdftotext page map: Zemaitis formulas ↔ data tables
	@echo "🧪 Zemaitis formula/data page map (pdftotext, not a dataset)…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) python \
		python src/scripts/zemaitis_page_map.py
	@echo "✅ → tmp/reports/python/heat-treatment/zemaitis-1986/page-map.md"

heat-treatment-zemaitis-ocr: ## Surya OCR of Zemaitis ocrPages [BACKEND=modal] [PAGE=204] [FORCE=1]
	@$(HT_OCR_MODAL_GUARD)
	@echo "🧪 Zemaitis Surya OCR BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))…"
	@docker compose run --rm --no-deps $(HT_OCR_ENV) $(HT_OCR_VOLUMES) python \
		python src/scripts/zemaitis_page_ocr.py \
		$(if $(PAGE),$(foreach p,$(PAGE),--page $(p))) \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FORCE),--force)
	@echo "✅ → tmp/sources/solutions/electrolyte-thermodynamics/OCR/zemaitis-1986/"

heat-treatment-zemaitis-datasets: ## Zemaitis formula list + parameter datasets from Surya dumps
	@echo "🧪 Zemaitis formulas and parameter datasets…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) \
		-v $(CURDIR)/shared:/app/shared \
		python python src/scripts/zemaitis_datasets.py
	@echo "✅ → zemaitis-1986/formulas.md and shared/processed/solution/zemaitis1986/"

heat-treatment-solution-pages: ## Tesseract page map for Aseyev and Matubayasi (not a dataset)
	@echo "🧪 Solution handbook page map (Tesseract orientation, not a dataset)…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) python \
		python src/scripts/solution_page_map.py
	@echo "✅ → tmp/reports/python/heat-treatment/solution-ocr/page-map.md"

heat-treatment-solution-ocr: ## Surya one solution step [STEP=coefficients] [BACKEND=modal] [PAGE=67] [FORCE=1]
	@test -n "$(STEP)" || (echo "Usage: make heat-treatment-solution-ocr STEP=coefficients BACKEND=modal"; exit 1)
	@$(HT_OCR_MODAL_GUARD)
	@echo "🧪 Solution Surya OCR STEP=$(STEP) BACKEND=$(or $(BACKEND),$(PAGE_OCR_BACKEND),$(PAGE_OCR_BACKEND_DEFAULT))…"
	@docker compose run --rm --no-deps $(HT_OCR_ENV) $(HT_OCR_VOLUMES) python \
		python src/scripts/solution_page_ocr.py \
		--step $(STEP) \
		$(if $(PAGE),$(foreach p,$(PAGE),--page $(p))) \
		$(if $(QUANT),--quant $(QUANT)) \
		$(if $(DPI),--dpi $(DPI)) \
		$(if $(FORCE),--force)
	@echo "✅ → tmp/sources/solutions/<group>/OCR/<source-id>/"

heat-treatment-solution-datasets: ## Datasets from Surya dumps for one step [STEP=coefficients]
	@test -n "$(STEP)" || (echo "Usage: make heat-treatment-solution-datasets STEP=coefficients"; exit 1)
	@echo "🧪 Solution datasets STEP=$(STEP)…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) \
		-v $(CURDIR)/shared:/app/shared \
		python python src/scripts/solution_datasets.py \
		--step $(STEP)
	@echo "✅ → shared/processed/solution/ (only when every mapped Surya page is present)"

solution-data-build: ## Compound-centric solution-data + compound-data solutionData links
	@echo "🧪 Solution-data dataset build…"
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) \
		-v $(CURDIR)/shared:/app/shared \
		python python src/scripts/build_solution_data.py
	@echo "✅ → shared/processed/solution-data/ (+ compound-data links)"

solution-data-test: ## Unit tests for solution-data build and linker
	@docker compose run --rm --no-deps $(HT_OCR_VOLUMES) \
		-v $(CURDIR)/shared:/app/shared \
		python python -m pytest /app/tests/solution_data/ -q
