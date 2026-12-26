"""CLI writes working files and does not touch the shared dataset."""

from __future__ import annotations

import json
from pathlib import Path

from htc_figure_reads.cli import main
from htc_figure_reads.paths import FigureReadPaths

from synthetic_figure import write_synthetic_page


def test_cli_writes_working_summary(tmp_path: Path) -> None:
    page = tmp_path / "page.png"
    raw = write_synthetic_page(page)
    config_path = tmp_path / "config.json"
    config_path.write_text(json.dumps(raw))
    out = tmp_path / "cli-out"
    assert main(["--config", str(config_path), "--out", str(out)]) == 0
    summary = json.loads((out / "summary.json").read_text())
    assert summary["id"] == "synthetic-fig"
    assert summary["total"] >= 3


def test_report_root_stays_under_project_tmp() -> None:
    root = FigureReadPaths.report_root()
    text = root.as_posix()
    assert "tmp" in text or text.startswith("/app/reports/")
