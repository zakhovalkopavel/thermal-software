# Aqueous salt–water binaries (Kirgintsev handbook) — same binary pipeline as melts.
# Dataset: shared/processed/aqueous-phase-diagrams/
# Work:    tmp/reports/python/heat-treatment/aqueous-diagrams/
# Spec:    docs/scripts/heat-treatment/AQUEOUS_PHASE_DIAGRAMS.md
#
# Review in SE: Diagrams → toggle "Water–salt" (adapter aqueous-phase-diagrams).
# Mineral melts stay on "Minerals" (adapter phase-diagrams). Do not hijack SE_DATASET_ROOT.

APD_DATASET := /app/shared/processed/aqueous-phase-diagrams
APD_WORK    := /app/reports/heat-treatment/aqueous-diagrams

APD_PY := docker compose run --rm --no-deps \
	-v $(CURDIR)/tmp/sources:/app/tmp/sources:ro \
	-v $(CURDIR)/tmp/reports/python:/app/reports \
	-v $(CURDIR)/shared:/app/shared \
	-v $(CURDIR)/python/src:/app/src \
	python python -c

.PHONY: apd-calibrate apd-extract apd-promote apd-validate apd-se-review

apd-calibrate: ## Calibrate aqueous binary: SYSTEM=h2o-mgcl2
	@test -n "$(SYSTEM)" || (echo "usage: make apd-calibrate SYSTEM=h2o-mgcl2"; exit 2)
	@$(APD_PY) "from phase_diagrams.cli.main import main; raise SystemExit(main(['--dataset','$(APD_DATASET)','--work-dir','$(APD_WORK)','calibrate','$(SYSTEM)']))"

apd-extract: ## Extract liquidus grid slices → candidates/: SYSTEM=h2o-mgcl2
	@test -n "$(SYSTEM)" || (echo "usage: make apd-extract SYSTEM=h2o-mgcl2"; exit 2)
	@$(APD_PY) "from phase_diagrams.cli.main import main; raise SystemExit(main(['--dataset','$(APD_DATASET)','--work-dir','$(APD_WORK)','extract','$(SYSTEM)']))"

apd-promote: ## Promote candidate → systems/ after SE review: SYSTEM=h2o-mgcl2
	@test -n "$(SYSTEM)" || (echo "usage: make apd-promote SYSTEM=h2o-mgcl2"; exit 2)
	@$(APD_PY) "from phase_diagrams.cli.main import main; raise SystemExit(main(['--dataset','$(APD_DATASET)','--work-dir','$(APD_WORK)','promote','$(SYSTEM)']))"

apd-validate: ## Validate aqueous-phase-diagrams dataset
	@$(APD_PY) "from phase_diagrams.cli.main import main; raise SystemExit(main(['--dataset','$(APD_DATASET)','--work-dir','$(APD_WORK)','validate']))"

apd-se-review: ## Restart SE with both mineral + aqueous adapters (Diagrams UI toggle)
	@echo "Restarting source-extractor (minerals + water–salt adapters)…"
	@docker compose up -d source-extractor
	@echo "✅ /source-extractor/ → Diagrams: toggle Minerals | Water–salt"
	@echo "   Analyze and Confirm require admin login (/admin)."
