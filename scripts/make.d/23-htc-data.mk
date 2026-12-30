# htc-data — measured heat-transfer data grouped by fluid
# Source:  shared/processed/heat-transfer/ + shared/sources/htc-data-map.json
# Output:  shared/processed/htc-data/
# Spec:    docs/scripts/HTC_DATA.md

.PHONY: htc-data-build htc-data-check htc-data-test

htc-data-build: ## Group measured HTC data by fluid → shared/processed/htc-data/
	@docker compose run --rm python python -m htc_data build

htc-data-check: ## Fail when shared/processed/htc-data/ differs from its sources
	@docker compose run --rm python python -m htc_data check

htc-data-test: ## Run htc_data unit tests (in python container)
	@docker compose run --rm python python -m pytest /app/tests/htc_data/ -q
