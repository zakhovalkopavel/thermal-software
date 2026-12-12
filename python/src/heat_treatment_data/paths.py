"""Paths for heat-treatment processed datasets and OCR dumps.

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

from pathlib import Path


def repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def ocr_report_dir(root: Path | None = None) -> Path:
    """OCR dumps under tmp/reports/python/heat-treatment/ (container: /app/reports/…)."""
    root = root or repo_root()
    if (root / "reports").is_dir() and not (root / "tmp" / "reports" / "python").is_dir():
        return root / "reports" / "heat-treatment"
    return root / "tmp" / "reports" / "python" / "heat-treatment"


def processed_dir(root: Path | None = None) -> Path:
    root = root or repo_root()
    return root / "shared" / "processed" / "heat-treatment"


def ocr_job_dir(job_id: str, root: Path | None = None) -> Path:
    return ocr_report_dir(root) / job_id / "ocr"
