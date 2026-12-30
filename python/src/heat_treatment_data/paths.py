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
    """Non-OCR heat-treatment reports (page maps, formula indexes, density extracts)."""
    root = root or repo_root()
    if (root / "reports").is_dir() and not (root / "tmp" / "reports" / "python").is_dir():
        return root / "reports" / "heat-treatment"
    return root / "tmp" / "reports" / "python" / "heat-treatment"


def processed_dir(root: Path | None = None) -> Path:
    root = root or repo_root()
    return root / "shared" / "processed" / "heat-treatment"


def solution_density_dir(root: Path | None = None) -> Path:
    """Laliberté density files: ``shared/processed/solution/density/<formula>.json``."""
    root = root or repo_root()
    return root / "shared" / "processed" / "solution" / "density"


def solution_source_dir(source: str, root: Path | None = None) -> Path:
    """One directory per literature source: ``shared/processed/solution/<source>/``."""
    root = root or repo_root()
    return root / "shared" / "processed" / "solution" / source


def ocr_job_dir(job_id: str, root: Path | None = None) -> Path:
    from heat_treatment_ocr.paths import ocr_job_dir as source_ocr_job_dir

    return source_ocr_job_dir(job_id, root)
