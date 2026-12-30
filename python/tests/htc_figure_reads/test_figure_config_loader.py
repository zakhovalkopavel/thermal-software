"""HTC adapter rejects an unknown RefKey."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from htc_figure_reads.htc_figure_config_loader import HtcFigureConfigLoader

from synthetic_figure import write_synthetic_page


def test_loader_reads_series_and_ticks(tmp_path: Path) -> None:
    page = tmp_path / "page.png"
    raw = write_synthetic_page(page)
    path = tmp_path / "config.json"
    path.write_text(json.dumps(raw))
    config = HtcFigureConfigLoader().load(path)
    assert config.figure_id == "synthetic-fig"
    assert config.ref_key == "Tolubinsky1980"
    assert len(config.series) == 3
    assert config.x_ticks[0].value == 0.1


def test_loader_rejects_unknown_ref(tmp_path: Path) -> None:
    page = tmp_path / "page.png"
    raw = write_synthetic_page(page)
    raw["ref"] = "NotARealRef"
    path = tmp_path / "config.json"
    path.write_text(json.dumps(raw))
    with pytest.raises(ValueError):
        HtcFigureConfigLoader().load(path)
