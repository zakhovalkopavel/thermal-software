# Images of shared/processed (not in git): one archive to move them between machines
# Script: scripts/processed-images.sh · Docs: docs/scripts/PROCESSED_IMAGES.md
# Runs as the container user, who owns the render folders, then hands the pages to the caller.
IMAGES_COLLECT_RUN := docker compose run --rm --no-deps source-extractor sh -c '\
	python -m source_extract.review.draft_page_collector phase-diagrams aqueous-phase-diagrams && \
	chown -R "$$1" /app/shared/processed/phase-diagrams/pages /app/shared/processed/aqueous-phase-diagrams/pages' \
	sh "$$(id -u):$$(id -g)"

.PHONY: images-collect images-pack images-restore

images-collect: ## Store the page image of every diagram on the review screens in shared/processed
	@$(IMAGES_COLLECT_RUN)

images-pack: images-collect ## Collect, then pack all images of shared/processed into tmp/processed-images/
	@./scripts/processed-images.sh pack

images-restore: ## Put the images back from the newest archive under tmp/ (or ARCHIVE=path)
	@./scripts/processed-images.sh restore $(if $(ARCHIVE),"$(ARCHIVE)")
