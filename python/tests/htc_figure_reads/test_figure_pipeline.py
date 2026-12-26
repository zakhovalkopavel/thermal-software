"""HTC adapter refuses to write the shared heat-transfer dataset."""

from __future__ import annotations

import json
from pathlib import Path

from htc_figure_reads.htc_figure_config_loader import HtcFigureConfigLoader
from htc_figure_reads.htc_figure_pipeline import HtcFigurePipeline
from source_extract.diagrams.markers.review_status import ReviewStatus

from synthetic_figure import write_synthetic_page


def test_adapter_runs_the_marker_reader(tmp_path: Path) -> None:
    page = tmp_path / "page.png"
    raw = write_synthetic_page(page)
    config_path = tmp_path / "config.json"
    config_path.write_text(json.dumps(raw))
    config = HtcFigureConfigLoader().load(config_path)
    out = tmp_path / "work"
    result = HtcFigurePipeline().run(config, out)
    kept = [
        mark
        for mark in result.marks
        if mark.status in (ReviewStatus.AUTO_KEEP, ReviewStatus.REVIEW)
    ]
    assert kept
    assert (out / "candidates.json").is_file()


def test_pipeline_refuses_shared_dataset_output(tmp_path: Path) -> None:
    page = tmp_path / "page.png"
    raw = write_synthetic_page(page)
    config_path = tmp_path / "config.json"
    config_path.write_text(json.dumps(raw))
    config = HtcFigureConfigLoader().load(config_path)
    try:
        HtcFigurePipeline().run(config, Path("/app/shared/processed/heat-transfer/nope"))
    except ValueError as error:
        assert "tmp reports" in str(error)
    else:
        raise AssertionError("shared dataset write must be refused")
